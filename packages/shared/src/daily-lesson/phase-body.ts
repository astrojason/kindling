import { createElement, type ComponentType, type ReactElement } from "react";
import type { DailyProgress, Lesson } from "../types";
import { preReviewProps, quizProps, resultsProps, waitingText } from "./phase-props";
import type { useDailyLesson } from "./use-daily-lesson";

type State = ReturnType<typeof useDailyLesson>;

/** A platform's own view for each phase of the lesson screen. */
export interface PhaseViews {
  Loading: ComponentType<{ text: string }>;
  Error: ComponentType<{ message: string; onRetry: () => void }>;
  PreReview: ComponentType<ReturnType<typeof preReviewProps>>;
  Lesson: ComponentType<{ lesson: Lesson; date: string; onStartQuiz: State["actions"]["startQuiz"] }>;
  Quiz: ComponentType<ReturnType<typeof quizProps>>;
  /** A function rather than a component, so a platform can wrap its results view without remounting it on every render. */
  results: (props: ReturnType<typeof resultsProps> & { progress: DailyProgress }) => ReactElement;
}

function loadedLesson(views: PhaseViews, lesson: Lesson, state: State): ReactElement | null {
  const { phase, lessonKey, progress, actions } = state;
  if (phase === "prereview") return createElement(views.PreReview, preReviewProps(lesson, state));
  if (phase === "lesson") return createElement(views.Lesson, { lesson, date: lessonKey, onStartQuiz: actions.startQuiz });
  if (phase === "quiz") return createElement(views.Quiz, quizProps(lesson, state));
  if (phase !== "done" || !progress) return null;
  return views.results({ ...resultsProps(lesson, state), progress });
}

/** The body of the lesson screen for the current phase: loading, error, pre-review, lesson, quiz or results. */
export function phaseBody(views: PhaseViews, state: State): ReactElement | null {
  const { phase, errorMessage, lesson, actions } = state;
  const waiting = waitingText(phase);
  if (waiting) return createElement(views.Loading, { text: waiting });
  if (phase === "error") return createElement(views.Error, { message: errorMessage ?? "Unknown error", onRetry: actions.retry });
  if (phase === "categories" || !lesson) return null;
  return loadedLesson(views, lesson, state);
}
