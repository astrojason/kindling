import { NextResponse } from "next/server";
import OpenAI from "openai";
import { refreshBadge } from "@/lib/badge-push";
import { authorizeCron } from "@/lib/cron-auth";
import { pickCategory } from "@/lib/categories";
import { todayStr } from "@/lib/date";
import { getDailyGenerationContextAdmin, listGrantedUserIds, listPausedUserIds, listPrivilegedUserIds, logCronRunAdmin, logGenerationAdmin, saveDailyLessonAdmin } from "@/lib/firebase-admin";
import { attachLessonAudio } from "@/lib/lesson-audio";
import { generateSourcedLesson } from "@/lib/lesson-generation";
import { isOutOfCredits } from "@/lib/openai-errors";
import { DAILY_TOKEN_LIMIT, getTokensUsedToday, reportTokensUsed, TokenTrackerError } from "@/lib/token-budget";
import type { CronRunResult, Lesson } from "@/lib/types";

export const dynamic = "force-dynamic";

const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";
const OPENAI_RESEARCH_MODEL = process.env.OPENAI_RESEARCH_MODEL || "gpt-6-luna";
const MAX_ATTEMPTS_PER_USER = 3;

/** Something outside any one user's lesson (OpenAI credits, the token tracker) stopped the whole run. */
class RunStopped extends Error {}

// Constructed lazily (not at module load) since OPENAI_API_KEY is only
// available at runtime, not during the build's page-data collection step.
let openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!openai) openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openai;
}

/** Throws TokenTrackerError when usage can't be read: an unenforceable budget stops the run rather than being assumed unspent. */
async function tokenLimitReached(): Promise<boolean> {
  return (await getTokensUsedToday()) >= DAILY_TOKEN_LIMIT;
}

/**
 * Sets the mobile app's icon badge to what awaits the user (today's lesson plus due reviews), so it's
 * visible without opening the app. Best-effort: no registered device, or a failed lookup or push
 * (e.g. a stale token), never fails the run itself.
 */
async function notifyMobileBadge(uid: string, date: string): Promise<void> {
  try {
    await refreshBadge(uid, date);
  } catch (err) {
    console.error(`Failed to badge the app for ${uid}`, err);
  }
}

type GenerationContext = Awaited<ReturnType<typeof getDailyGenerationContextAdmin>>;

/** Generates, saves and logs one user's lesson, retrying a failed attempt; `result` is absent when the run hit the token limit first. */
async function generateForUser(uid: string, date: string, context: GenerationContext): Promise<{ result?: CronRunResult; stoppedForTokenLimit: boolean }> {
  const recentCats = context.history.slice(-2).map((entry) => entry.category);
  const category = pickCategory(context.weights, recentCats, context.selectedCategories);
  const recentTitles = context.history.slice(-12).map((entry) => entry.title);

  let generated: Lesson | null = null;
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_USER; attempt++) {
    if (await tokenLimitReached()) return { stoppedForTokenLimit: true };
    try {
      const lesson = await generateSourcedLesson(getOpenAI(), {
        category,
        recentTitles,
        model: OPENAI_MODEL,
        researchModel: OPENAI_RESEARCH_MODEL,
        onTokens: reportTokensUsed,
      });
      generated = { category, ...lesson };
      break;
    } catch (err) {
      // Retrying (or moving on to the next user) can't help until someone adds credits.
      if (isOutOfCredits(err)) throw new RunStopped(`OpenAI has no credits remaining: ${(err as Error).message}`);
      lastError = err;
      console.error(`Daily-lesson cron: attempt ${attempt} failed for user ${uid}`, err);
    }
  }

  if (!generated) return { result: { uid, status: "failed", error: lastError instanceof Error ? lastError.message : "Unknown error" }, stoppedForTokenLimit: false };
  generated = await attachLessonAudio(`lesson-audio/${uid}/${date}.mp3`, generated);
  await saveDailyLessonAdmin(uid, date, generated, context.history);
  await logGenerationAdmin(uid, generated.title, "auto").catch((err) => console.error(`Failed to log lesson generation for ${uid}`, err));
  return { result: { uid, status: "generated" }, stoppedForTokenLimit: false };
}

/**
 * Pre-generates today's lesson for every user with granted access (and every superadmin), so it's
 * ready before they open the app, and badges the mobile app's icon (lesson plus due reviews) for
 * anyone with a registered device. Retries a user's generation (the research
 * + draft + source-review pipeline can fail transiently, e.g. a rejected
 * draft) up to MAX_ATTEMPTS_PER_USER times, but the whole run stops early
 * once the shared daily token budget is exhausted.
 *
 * Runs on the server with no per-user browser session, so "today" is
 * resolved in UTC rather than each user's local timezone (unlike the
 * client, which keys lessons off the browser's local date) — pre-generation
 * is best-effort, so a boundary mismatch just means a wasted generation,
 * never a wrong lesson served to a user.
 */
export async function POST(request: Request) {
  const denied = authorizeCron(request, "the daily-lesson cron");
  if (denied) return denied;

  const date = todayStr("UTC");
  const [granted, superadmins, pausedUids] = await Promise.all([
    listGrantedUserIds(),
    listPrivilegedUserIds(),
    listPausedUserIds().then((ids) => new Set(ids)),
  ]);
  const uids = [...new Set([...granted, ...superadmins])];
  const results: CronRunResult[] = [];
  let stoppedForTokenLimit = false;

  let stopReason: string | null = null;

  try {
    for (const uid of uids) {
      if (pausedUids.has(uid)) {
        results.push({ uid, status: "auto-generation-off" });
        continue;
      }

      if (await tokenLimitReached()) {
        stoppedForTokenLimit = true;
        break;
      }

      const context = await getDailyGenerationContextAdmin(uid, date);
      if (context.existingLesson) {
        results.push({ uid, status: "already-had-lesson" });
        continue;
      }

      const outcome = await generateForUser(uid, date, context);
      if (outcome.result) results.push(outcome.result);
      if (outcome.stoppedForTokenLimit) {
        stoppedForTokenLimit = true;
        break;
      }
    }
  } catch (err) {
    if (!(err instanceof TokenTrackerError || err instanceof RunStopped)) throw err;
    console.error("Daily-lesson cron: quitting the run", err);
    stopReason = err.message;
  }

  // Everyone, not just users who got a new lesson: reviews fall due and earlier runs may have generated the lesson already.
  await Promise.all(uids.map((uid) => notifyMobileBadge(uid, date)));

  await logCronRunAdmin(date, stoppedForTokenLimit, results, stopReason ?? undefined).catch((err) => console.error("Failed to log the cron run", err));

  // A non-2xx response shows the quit as a failed attempt in Cloud Scheduler's logs.
  if (stopReason) return NextResponse.json({ date, error: stopReason, stoppedForTokenLimit, results }, { status: 503 });
  return NextResponse.json({ date, stoppedForTokenLimit, results });
}
