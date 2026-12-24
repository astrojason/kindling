import Link from "next/link";
import type { ReactNode } from "react";
import { DeepLinks } from "@/components/lesson/DeepLinks";
import { DiagramView } from "@/components/lesson/DiagramView";
import { ExplainBack } from "@/components/lesson/ExplainBack";
import { FlameIcon } from "@/components/lesson/Header";
import { HeaderMenu } from "@/components/lesson/HeaderMenu";
import { LessonGame } from "@/components/lesson/LessonGame";
import { LessonParagraphs, LessonSources } from "@/components/lesson/LessonBody";
import { LessonSteps } from "@/components/lesson/LessonSteps";
import { NextLessonPrompt } from "@/components/lesson/NextLessonPrompt";
import { PlanList } from "@/components/lesson/PlanList";
import { PreReviewView } from "@/components/lesson/PreReviewView";
import { QuizReview } from "@/components/lesson/QuizReview";
import { QuizView } from "@/components/lesson/QuizView";
import { ReadAloudButton } from "@/components/lesson/ReadAloudButton";
import { ResultsSummary } from "@/components/lesson/ResultsSummary";
import { StreakStatus } from "@/components/lesson/StreakStatus";
import { TopicPreference } from "@/components/lesson/TopicPreference";
import { SignOutButton } from "@/components/nav/SignOutButton";
import { ShareLessonButton } from "@/components/share/ShareButton";
import { CATEGORIES } from "@/lib/categories";
import { formatDateLabel } from "@/lib/date";
import type { useDailyLesson } from "@/lib/useDailyLesson";

type LessonState = ReturnType<typeof useDailyLesson>;
const PHASES = ["prereview", "lesson", "quiz", "done"];
const sidePanel = "border-t border-border pt-5";

/** "Lesson 1 of 3 · Nature · 4 min": where the lesson sits in today's plan. */
function kickerFor(lesson: NonNullable<LessonState["lesson"]>, plan: LessonState["plan"], lessonKey: string): string {
  const item = plan.find((entry) => entry.key === lessonKey);
  const place = plan.length > 1 && item ? `Lesson ${item.slot} of ${plan.length}` : null;
  const minutes = item?.minutes ? `${item.minutes} min` : null;
  return [place, CATEGORIES[lesson.category], minutes].filter(Boolean).join(" · ");
}

type Menu = { show: boolean; categoryCount: number; onEdit: () => void };

function DesktopBar({ date, streakCount, menu, showBack }: { date: string; streakCount: number; menu: Menu; showBack: boolean }) {
  return (
    <header className="flex h-16 flex-none items-center justify-between border-b border-border bg-surface px-12">
      <div className="flex items-baseline gap-4">
        {showBack && <Link href="/" className="text-sm font-extrabold text-accent hover:underline">‹ Today</Link>}
        <span className="text-xl font-black text-fg-strong">Kindling</span>
        <span className="text-sm font-bold text-fg-muted">{formatDateLabel(date)}</span>
      </div>
      <div className="flex items-center gap-5 text-sm font-extrabold text-fg-strong">
        {streakCount > 0 && (
          <span className="flex items-center gap-1.5" aria-label={`${streakCount} day streak`}>
            <FlameIcon className="size-4 text-gold" />{streakCount} day streak
          </span>
        )}
        <HeaderMenu showCategoriesSetting={menu.show} categoryCount={menu.categoryCount} onEditCategories={menu.onEdit} />
        <SignOutButton />
      </div>
    </header>
  );
}

/**
 * A lesson on a desktop: Today's header bar, a banner with the lesson's title and where the reader is in it, then the
 * lesson in a wide reading column with the diagram, sources, streak and the rest of today's plan beside it.
 * `content` replaces the lesson while it is loading, failed or being picked (categories); the phone layout is in `DailyLesson`.
 */
export function DesktopLesson({ state, uid, streakCount, content, title, menu, showBack }: {
  state: LessonState;
  uid?: string;
  streakCount: number;
  content: ReactNode;
  title?: string;
  menu: Menu;
  showBack: boolean;
}) {
  const { phase, lesson, plan, lessonKey, date } = state;
  const reading = !content && lesson && PHASES.includes(phase) ? lesson : null;

  return (
    <div className="flex min-h-screen flex-col">
      <DesktopBar date={date} streakCount={streakCount} menu={menu} showBack={showBack} />

      <section aria-label="Lesson" className="flex flex-none flex-col gap-4 bg-gradient-to-b from-hero-from to-hero-to px-12 pb-9 pt-10 text-hero-fg">
        <p className="text-sm font-black uppercase tracking-[0.08em] opacity-80">{reading ? kickerFor(reading, plan, lessonKey) : "Today’s lesson"}</p>
        <h1 className="max-w-[26ch] text-[44px] font-black leading-[1.06] tracking-[-0.015em] text-pretty">{title ?? reading?.title ?? "Today’s lesson"}</h1>
        {reading && <LessonSteps phase={phase} />}
      </section>

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_360px]">
        <div className="px-12 py-9">
          <div className="max-w-[70ch]">{content ?? (reading ? <ReadingMain state={state} uid={uid} /> : null)}</div>
        </div>
        <aside aria-label="Beside the lesson" className="flex flex-col gap-6 border-l border-border bg-surface px-8 py-9">
          {reading && <ReadingAside state={state} />}
          <PlanList plan={plan} currentKey={lessonKey} />
        </aside>
      </div>
    </div>
  );
}

function ReadingMain({ state, uid }: { state: LessonState; uid?: string }) {
  const { phase, lesson, lessonKey, progress, quiz, preReview, plan, actions } = state;
  if (!lesson) return null;
  if (phase === "prereview") return <PreReviewView lesson={lesson} preReview={preReview} onAnswer={actions.answerPreReview} onSkip={actions.skipPreReview} />;
  if (phase === "quiz") return <QuizView lesson={lesson} quiz={quiz} onSelect={actions.selectOption} onNext={actions.nextQuestion} />;
  if (phase === "lesson") {
    return (
      <>
        <ReadAloudButton lesson={lesson} />
        <LessonParagraphs lesson={lesson} className="mb-8 font-heading text-[19px] font-medium leading-[1.75] text-fg" />
        <div className="flex items-center gap-5 border-t border-border pt-6">
          <button type="button" onClick={actions.startQuiz} className="rounded-button bg-accent px-7 py-3.5 text-base font-black text-accent-fg transition-opacity hover:opacity-85">
            Take the quiz
          </button>
          <ShareLessonButton lesson={lesson} date={lessonKey} />
        </div>
      </>
    );
  }
  if (!progress) return null;
  return (
    <>
      <NextLessonPrompt plan={plan} currentKey={lessonKey} />
      <ResultsSummary lesson={lesson} progress={progress} earnedXp={state.earnedXp} rewardError={state.rewardError} size="desktop" />
      <LessonGame uid={uid} lesson={lesson} date={lessonKey} progress={progress} />
      {progress.answers && <QuizReview lesson={lesson} answers={progress.answers} />}
      <details className="mt-8 border-t border-border pt-5">
        <summary className="cursor-pointer text-sm font-extrabold text-accent">Read the lesson again</summary>
        <LessonParagraphs lesson={lesson} className="mt-4 font-heading text-[17px] font-medium leading-[1.7] text-fg" />
      </details>
    </>
  );
}

function ReadingAside({ state }: { state: LessonState }) {
  const { phase, lesson, lessonKey, streak, date, actions } = state;
  if (!lesson || phase === "prereview" || phase === "quiz") return null;
  return (
    <>
      {phase === "done" && (
        <>
          <ExplainBack lesson={lesson} />
          <TopicPreference category={lesson.category} align="start" onMore={() => actions.adjustWeight(lesson.category, 4)} onLess={() => actions.adjustWeight(lesson.category, -4)} />
          <div className={sidePanel}><ShareLessonButton lesson={lesson} date={lessonKey} /></div>
        </>
      )}
      {phase === "lesson" && lesson.diagram && <DiagramView diagram={lesson.diagram} />}
      <div className={sidePanel}><DeepLinks lesson={lesson} /></div>
      <LessonSources lesson={lesson} className={sidePanel} />
      <StreakStatus streak={streak} date={date} />
    </>
  );
}
