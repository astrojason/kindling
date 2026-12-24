import { plainMath } from "@random-knowledge/shared/math";
import { StyleSheet, Text } from "react-native";
import { useTheme } from "../lib/theme";

/** "Question 1 of 3" and the question itself. */
export function QuestionHeading({ index, total, question }: { index: number; total: number; question: string }) {
  const theme = useTheme();
  return (
    <>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 6 }}>Question {index + 1} of {total}</Text>
      <Text style={[styles.question, { color: theme.fgStrong }]}>{plainMath(question)}</Text>
    </>
  );
}

const styles = StyleSheet.create({ question: { fontSize: 17, fontWeight: "600", marginBottom: 14 } });
