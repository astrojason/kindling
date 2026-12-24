import { View } from "react-native";
import { phaseBody, type PhaseViews } from "@random-knowledge/shared/phase-body";
import type { useDailyLesson } from "../hooks/useDailyLesson";
import { DoneView } from "./DoneView";
import { ErrorView } from "./ErrorView";
import { LessonView } from "./LessonView";
import { LoadingView } from "./LoadingView";
import { NextLessonPrompt } from "./NextLessonPrompt";
import { PreReviewView } from "./PreReviewView";
import { QuizView } from "./QuizView";

const VIEWS: Omit<PhaseViews, "results"> = { Loading: LoadingView, Error: ErrorView, PreReview: PreReviewView, Lesson: LessonView, Quiz: QuizView };

/** The body of the lesson screen for the current phase: loading, error, pre-review, lesson, quiz or results. */
export function LessonPhase({ state, uid }: { state: ReturnType<typeof useDailyLesson>; uid?: string }) {
  return phaseBody(
    {
      ...VIEWS,
      results: (props) => (
        <View>
          <NextLessonPrompt plan={state.plan} currentKey={props.date} onOpen={(key) => void state.actions.openLesson(key)} />
          <DoneView {...props} uid={uid} />
        </View>
      ),
    },
    state
  );
}
