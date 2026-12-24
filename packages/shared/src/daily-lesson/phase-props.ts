import type { Lesson } from "../types";
import type { useDailyLesson } from "./use-daily-lesson";

type State = ReturnType<typeof useDailyLesson>;

/** The props each phase of the lesson screen takes, the same on web and mobile. */
export const preReviewProps = (lesson: Lesson, { preReview, actions }: State) => ({ lesson, preReview, onAnswer: actions.answerPreReview, onSkip: actions.skipPreReview });

export const quizProps = (lesson: Lesson, { quiz, actions }: State) => ({ lesson, quiz, onSelect: actions.selectOption, onNext: actions.nextQuestion });

export const resultsProps = (lesson: Lesson, { lessonKey, earnedXp, rewardError, actions }: State) => ({
  lesson,
  date: lessonKey,
  earnedXp,
  rewardError,
  onMore: () => actions.adjustWeight(lesson.category, 4),
  onLess: () => actions.adjustWeight(lesson.category, -4),
});

/** What to say while the lesson is not there yet, or null once it is. */
export function waitingText(phase: State["phase"]): string | null {
  if (phase === "loading") return "Setting things up";
  return phase === "generating" ? "Researching and checking today’s lesson" : null;
}
