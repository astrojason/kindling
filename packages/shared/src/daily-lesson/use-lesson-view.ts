import { useCallback, useState } from "react";
import { advanceQuiz, initialQuizState, selectAnswer } from "../quiz";
import type { DailyProgress, Lesson } from "../types";
import type { Phase } from "./types";

/** The lesson on screen and how far the reader is through it: guess-first questions, reading, quiz, results. */
export function useLessonView() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<DailyProgress | null>(null);
  const [quiz, setQuiz] = useState(initialQuizState);
  /** Which guess-first question is showing, when pre-review is on and the lesson has them. */
  const [preReview, setPreReview] = useState({ qIndex: 0 });

  const showLesson = useCallback((next: Lesson, saved: DailyProgress | null, preReviewOn: boolean) => {
    setLesson(next);
    setProgress(saved);
    setQuiz(initialQuizState);
    setPreReview({ qIndex: 0 });
    // Lessons saved before pre-review existed (or whose questions were dropped) have none to ask, so they open on the lesson.
    const guessFirst = preReviewOn && !!next.preQuiz?.length;
    setPhase(saved?.done ? "done" : guessFirst ? "prereview" : "lesson");
  }, []);

  function answerPreReview() {
    if (!lesson?.preQuiz) return;
    if (preReview.qIndex + 1 < lesson.preQuiz.length) setPreReview({ qIndex: preReview.qIndex + 1 });
    else setPhase("lesson");
  }

  function startQuiz() {
    setQuiz(initialQuizState);
    setPhase("quiz");
  }

  function selectOption(index: number) {
    if (!lesson) return;
    setQuiz((q) => selectAnswer(q, index, lesson.quiz[q.qIndex].correctIndex));
  }

  /** Moves to the next question; true once the last one has been answered. */
  function advance(): boolean {
    if (!lesson) return false;
    const advanced = advanceQuiz(quiz, lesson.quiz.length);
    if (advanced === "complete") return true;
    setQuiz(advanced);
    return false;
  }

  return {
    phase, setPhase, lesson, setLesson, progress, setProgress, quiz, preReview, showLesson, advance,
    steps: { answerPreReview, skipPreReview: () => setPhase("lesson"), startQuiz, selectOption },
  };
}
