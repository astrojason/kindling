"use client";

import { DoneView } from "@/components/lesson/DoneView";
import { ErrorView } from "@/components/lesson/ErrorView";
import { LessonView } from "@/components/lesson/LessonView";
import { LoadingView } from "@/components/lesson/LoadingView";
import { NextLessonPrompt } from "@/components/lesson/NextLessonPrompt";
import { PreReviewView } from "@/components/lesson/PreReviewView";
import { QuizView } from "@/components/lesson/QuizView";
import type { useDailyLesson } from "@/lib/useDailyLesson";

export type LessonState = ReturnType<typeof useDailyLesson>;

/** The body of the lesson screen for the current phase: loading, error, pre-review, lesson, quiz or results. */
export function LessonPhase({ state, uid }: { state: LessonState; uid?: string }) {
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
