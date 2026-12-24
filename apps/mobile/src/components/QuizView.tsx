import { plainMath } from "@random-knowledge/shared/math";
import { Pressable, Text, View } from "react-native";
import { answerState, DONT_REMEMBER, type QuizState } from "@random-knowledge/shared/quiz";
import type { Lesson } from "@random-knowledge/shared/types";
import { useTheme } from "../lib/theme";
import { OptionButton } from "./OptionButton";
import { QuestionHeading } from "./QuestionHeading";
import { Button } from "./ui";

export function QuizView({
  lesson,
  quiz,
  onSelect,
  onNext,
}: {
  lesson: Lesson;
  quiz: QuizState;
  onSelect: (index: number) => void;
  onNext: () => void;
}) {
  const theme = useTheme();
  const q = lesson.quiz[quiz.qIndex];
  const answered = quiz.selected !== null;

  return (
    <View>
      <QuestionHeading index={quiz.qIndex} total={lesson.quiz.length} question={q.question} />
      <View style={{ marginBottom: 4 }}>
        {q.options.map((option, i) => (
          <OptionButton key={i} text={option} disabled={answered} state={answerState(quiz.selected, i, q.correctIndex)} onPress={() => onSelect(i)} />
        ))}
      </View>
      {!answered && (
        <Pressable onPress={() => onSelect(DONT_REMEMBER)} style={{ marginBottom: 4 }}>
          <Text style={{ color: theme.fgMuted, fontSize: 13, textDecorationLine: "underline" }}>
            I don&apos;t remember
          </Text>
        </Pressable>
      )}
      {answered && quiz.selected === DONT_REMEMBER && (
        <Text style={{ color: theme.fgMuted, fontSize: 13, marginBottom: 4 }}>
          You said you didn&apos;t remember — that&apos;s honest, and now you know.
        </Text>
      )}
      {answered && (
        <>
          <Text style={{ color: theme.fgMuted, fontSize: 13, fontStyle: "italic", lineHeight: 19, marginTop: 8 }}>
            {plainMath(q.explanation)}
          </Text>
          <View style={{ marginTop: 18 }}>
            <Button title="Continue" onPress={onNext} />
          </View>
        </>
      )}
    </View>
  );
}
