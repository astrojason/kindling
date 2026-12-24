"use client";

import { phaseBody, type PhaseViews } from "@random-knowledge/shared/phase-body";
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
  const views: Omit<PhaseViews, "results"> = { Loading: LoadingView, Error: ErrorView, PreReview: PreReviewView, Lesson: LessonView, Quiz: QuizView };
  return phaseBody(
    {
      ...views,
      results: (props) => (
        <>
          <NextLessonPrompt plan={state.plan} currentKey={props.date} />
          <DoneView {...props} uid={uid} />
        </>
      ),
    },
    state
  );
}
