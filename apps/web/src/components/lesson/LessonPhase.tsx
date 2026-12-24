"use client";

import { DoneView } from "@/components/lesson/DoneView";
import { ErrorView } from "@/components/lesson/ErrorView";
import { LessonView } from "@/components/lesson/LessonView";
import { LoadingView } from "@/components/lesson/LoadingView";
import { NextLessonPrompt } from "@/components/lesson/NextLessonPrompt";
import { PreReviewView } from "@/components/lesson/PreReviewView";
import { QuizView } from "@/components/lesson/QuizView";
import { preReviewProps, quizProps, resultsProps } from "@random-knowledge/shared/phase-props";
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
  const { phase, lessonKey: date, lesson, progress, actions } = state;
  if (!lesson) return null;
  if (phase === "prereview") return <PreReviewView {...preReviewProps(lesson, state)} />;
  if (phase === "lesson") return <LessonView lesson={lesson} date={date} onStartQuiz={actions.startQuiz} />;
  if (phase === "quiz") return <QuizView {...quizProps(lesson, state)} />;
  if (phase !== "done" || !progress) return null;
  return (
    <>
      <NextLessonPrompt plan={state.plan} currentKey={date} />
      <DoneView {...resultsProps(lesson, state)} progress={progress} uid={uid} />
    </>
  );
}
