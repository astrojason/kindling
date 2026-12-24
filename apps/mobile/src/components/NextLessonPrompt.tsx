import { StyleSheet, Text, View } from "react-native";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import { upNext } from "@random-knowledge/shared/plan-summary";
import { radius, useTheme } from "../lib/theme";
import { LoadingView } from "./LoadingView";
import { Button } from "./ui";

/** After a lesson: the next ready lesson of today's plan, or a spinner while the next one is still being made. */
export function NextLessonPrompt({ plan, currentKey, onOpen }: { plan: PlanItem[]; currentKey: string; onOpen: (key: string) => void }) {
  const theme = useTheme();
  const { next, waiting } = upNext(plan, currentKey);
  if (!next && !waiting) return null;
  return (
    <View style={[styles.box, { backgroundColor: theme.accentSoft }]}>
      <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "800" }}>{next ? "Keep going with today’s plan" : "Your next lesson is being prepared…"}</Text>
      {next ? <Button title={`Next lesson: ${next.title}`} onPress={() => onOpen(next.key)} /> : <LoadingView text="Preparing" />}
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: radius.md, padding: 16, marginBottom: 16, alignItems: "center", gap: 10 } });
