import { plainMath } from "@random-knowledge/shared/math";
import { Pressable, StyleSheet, Text } from "react-native";
import { radius, useTheme } from "../lib/theme";

/** One answer of a multiple-choice question; `state` colours it once answered. */
export function OptionButton({ text, onPress, disabled = false, state = "idle" }: { text: string; onPress: () => void; disabled?: boolean; state?: "idle" | "correct" | "incorrect" }) {
  const theme = useTheme();
  const colors = { idle: [theme.surface, theme.border], correct: [theme.correct, theme.accent], incorrect: [theme.incorrect, theme.rust] }[state];
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.option, { backgroundColor: colors[0], borderColor: colors[1] }]}>
      <Text style={{ color: theme.fg, fontSize: 14.5 }}>{plainMath(text)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ option: { borderRadius: radius.sm, borderWidth: 2, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 } });
