"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/lesson/Card";
import { CategoryPicker } from "@/components/lesson/CategoryPicker";
import { DesktopLesson } from "@/components/lesson/DesktopLesson";
import { DoneView } from "@/components/lesson/DoneView";
import { ErrorView } from "@/components/lesson/ErrorView";
import { Header } from "@/components/lesson/Header";
import { LessonView } from "@/components/lesson/LessonView";
import { LoadingView } from "@/components/lesson/LoadingView";
import { NextLessonPrompt } from "@/components/lesson/NextLessonPrompt";
import { PreReviewView } from "@/components/lesson/PreReviewView";
import { QuizView } from "@/components/lesson/QuizView";
import { AppColumn } from "@/components/nav/AppColumn";
import { TabBar } from "@/components/nav/TabBar";
import { TodayHome } from "@/components/today/TodayHome";
import { StreakStatus } from "@/components/lesson/StreakStatus";
import { useAuth } from "@/lib/auth-context";
import { lessonHref, lessonRoute, type LessonRoute } from "@/lib/lesson-route";
import { getStreakStatus } from "@/lib/streak";
import { useDailyLesson } from "@/lib/useDailyLesson";
import { useIsDesktop } from "@/lib/useIsDesktop";

type LessonState = ReturnType<typeof useDailyLesson>;

/**
 * The Today tab. Without `?lesson=` in the URL it is the Today home; with it, that lesson of today's plan (so each
 * lesson can be linked to, reloaded and reached with Back). A lesson from another day goes to its saved page.
 */
export function DailyLesson() {
  const { user } = useAuth();
  const state = useDailyLesson(user);
  const { phase, date, lesson, streak, selectedCategories, actions } = state;
  const router = useRouter();
  const route = lessonRoute(useSearchParams().get("lesson"), { phase, date, plan: state.plan, currentKey: state.lessonKey });
  const desktop = useIsDesktop();
  const [editingCategories, setEditingCategories] = useState(false);
  const toast = useToast();
  useLessonRoute(route, actions.openLesson, router);

  const canEditCategories = SETTINGS_PHASES.includes(phase);
  const showHome = route.kind === "home" && !!user && !!lesson && HOME_PHASES.includes(phase);
  const showBack = route.kind !== "home" && phase !== "quiz";
  const streakCount = getStreakStatus(streak, date).count;

  const picker = showCategoryPicker(phase, editingCategories) && (
    <CategoryPicker
      key={phase === "categories" ? "initial" : "edit"}
      selectedCategories={selectedCategories}
      onSave={async (categories) => {
        await actions.saveCategories(categories);
        setEditingCategories(false);
        toast("Categories saved for future lessons.");
      }}
      onCancel={phase === "categories" ? undefined : () => setEditingCategories(false)}
    />
  );
  const notice = routeNotice(route, actions.retryPlan);

  if (showHome) {
    return (
      <>
        <AppColumn bleed={!editingCategories}>
          {editingCategories ? <Card>{picker}</Card> : (
            <TodayHome
              uid={user.uid} date={date} plan={state.plan} streak={streak}
              onStart={() => {
                const next = state.plan.find((item) => item.status === "ready" && !item.done);
                if (next) router.push(lessonHref(next.key));
              }}
              onOpen={(key) => router.push(lessonHref(key))}
              onRetry={actions.retryPlan}
            />
          )}
        </AppColumn>
        <TabBar />
      </>
    );
  }

  if (desktop) {
    return (
      <AppColumn sidebar={false} bleed>
        <DesktopLesson
          state={state} uid={user?.uid} streakCount={streakCount} showBack={showBack}
          content={picker || notice || (LESSON_PHASES.includes(phase) ? null : <LessonPhase state={state} uid={user?.uid} />)}
          title={picker ? (phase === "categories" ? "What would you like to learn?" : "Your topics") : undefined}
          menu={{ show: canEditCategories && !editingCategories, categoryCount: selectedCategories.length, onEdit: () => setEditingCategories(true) }}
        />
      </AppColumn>
    );
  }

  return (
    <AppColumn sidebar={false} reading>
      <Card>
        <Header
          date={date}
          streakCount={streakCount}
          category={lesson?.category}
          showCategoriesSetting={canEditCategories && !editingCategories}
          categoryCount={selectedCategories.length}
          onEditCategories={() => setEditingCategories(true)}
          onBack={showBack ? () => router.push("/") : undefined}
        />

        {picker}

        {notice ?? <LessonPhase state={state} uid={user?.uid} />}

        {!notice && (phase === "lesson" || phase === "done") && (
          <div className="mt-6">
            <StreakStatus streak={streak} date={date} />
          </div>
        )}
      </Card>
    </AppColumn>
  );
}

/** Opens the lesson the URL names once it is ready, and sends a lesson from another day to its saved page. */
function useLessonRoute(route: LessonRoute, openLesson: (key: string) => Promise<void>, router: ReturnType<typeof useRouter>) {
  const opening = useRef<string | null>(null);
  const key = "key" in route ? route.key : null;
  useEffect(() => {
    if (route.kind === "past" && key) router.replace(`/lesson/${encodeURIComponent(key)}`);
    if (route.kind === "open" && key && opening.current !== key) {
      opening.current = key;
      void openLesson(key).finally(() => {
        opening.current = null;
      });
    }
  }, [route.kind, key, openLesson, router]);
}

/** What stands in for the lesson while the URL's lesson opens, is still being made, failed, or isn't in today's plan. */
function routeNotice(route: LessonRoute, onRetry: () => void): ReactNode {
  if (route.kind === "open" || route.kind === "past") return <LoadingView text="Opening the lesson" />;
  if (route.kind === "preparing") return <LoadingView text="Getting this lesson ready" />;
  if (route.kind === "failed") return <ErrorView message={route.error} onRetry={onRetry} />;
  if (route.kind === "missing") {
    return (
      <p className="py-12 text-center text-sm text-fg-muted">
        That lesson isn&apos;t part of today&apos;s plan. <Link href="/" className="font-bold text-accent underline underline-offset-2">Back to Today</Link>
      </p>
    );
  }
  return null;
}

const HOME_PHASES: string[] = ["prereview", "lesson", "done"];
const LESSON_PHASES: string[] = ["prereview", "lesson", "quiz", "done"];

function LessonPhase({ state, uid }: { state: LessonState; uid?: string }) {
  const { phase, errorMessage, actions } = state;
  if (phase === "loading") return <LoadingView text="Setting things up" />;
  if (phase === "generating") return <LoadingView text="Researching and checking today’s lesson" />;
  if (phase === "error") return <ErrorView message={errorMessage ?? "Unknown error"} onRetry={actions.retry} />;
  if (phase === "categories") return null;
  return <LoadedLesson state={state} uid={uid} />;
}

function LoadedLesson({ state, uid }: { state: LessonState; uid?: string }) {
  const { phase, lessonKey: date, lesson, progress, quiz, preReview, actions } = state;
  if (!lesson) return null;
  if (phase === "prereview") return <PreReviewView lesson={lesson} preReview={preReview} onAnswer={actions.answerPreReview} onSkip={actions.skipPreReview} />;
  if (phase === "lesson") return <LessonView lesson={lesson} date={date} onStartQuiz={actions.startQuiz} />;
  if (phase === "quiz") return <QuizView lesson={lesson} quiz={quiz} onSelect={actions.selectOption} onNext={actions.nextQuestion} />;
  if (phase !== "done" || !progress) return null;
  return (
    <>
      <NextLessonPrompt plan={state.plan} currentKey={date} />
      <DoneView lesson={lesson} date={date} progress={progress} uid={uid} earnedXp={state.earnedXp} rewardError={state.rewardError}
        onMore={() => actions.adjustWeight(lesson.category, 4)}
        onLess={() => actions.adjustWeight(lesson.category, -4)} />
    </>
  );
}

const SETTINGS_PHASES: string[] = ["prereview", "lesson", "quiz", "done"];

function showCategoryPicker(phase: string, editing: boolean): boolean {
  return phase === "categories" || (SETTINGS_PHASES.includes(phase) && editing);
}
