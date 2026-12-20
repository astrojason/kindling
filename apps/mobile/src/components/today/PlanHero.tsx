import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";

function rowStatus(item: PlanItem): string {
  if (item.status === "ready") return item.done ? "Done" : `${item.minutes} min`;
  if (item.status === "error") return "Failed";
  return item.status === "generating" ? "Preparing…" : "Queued";
}

/** Today's plan as a hero card: each lesson, a retry when preparing failed, and the start button. */
export function PlanHero({ plan, onOpen, onRetry, onStart }: { plan: PlanItem[]; onOpen: (key: string) => void; onRetry: () => void; onStart: () => void }) {
  const theme = useTheme();
  const doneCount = plan.filter((item) => item.done).length;
  const totalMinutes = plan.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const next = plan.find((item) => item.status === "ready" && !item.done);
  const failed = plan.some((item) => item.status === "error");
  const preparing = plan.some((item) => item.status === "queued" || item.status === "generating");
  return (
    <View style={[styles.hero, { backgroundColor: theme.heroFrom }]}>
        <View style={[styles.heroGlow, { backgroundColor: theme.heroTo }]} />
        <Text style={[styles.heroLabel, { color: theme.heroFg }]}>TODAY’S PLAN</Text>
        <Text style={[styles.heroMeta, { color: theme.heroFg }]}>
          ~{totalMinutes} min · {plan.length} {plan.length === 1 ? "lesson" : "lessons"} · {doneCount} of {plan.length} done
        </Text>
        {plan.map((item) => (
          <View key={item.key} style={styles.planItem}>
            <Pressable
              accessibilityRole="button"
              disabled={item.status !== "ready"}
              onPress={() => onOpen(item.key)}
              style={[styles.lessonRow, { backgroundColor: theme.surface, opacity: item.done ? 0.75 : 1 }]}
            >
              <View style={[styles.lessonIcon, { backgroundColor: theme.accentSoft }]}>
                <Text style={{ color: theme.accent, fontSize: 15, fontWeight: "800" }}>{item.done ? "✓" : item.slot}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "700" }}>{item.category ? CATEGORIES[item.category] : `Lesson ${item.slot}`}</Text>
                <Text numberOfLines={1} style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800" }}>
                  {item.title ?? (item.status === "error" ? "Could not prepare this lesson" : "Getting this lesson ready")}
                </Text>
              </View>
              {item.status === "generating" && <ActivityIndicator color={theme.accent} />}
              <Text style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "600" }}>{rowStatus(item)}</Text>
            </Pressable>
            {item.error && <ErrorBox message={item.error} />}
          </View>
        ))}
        {failed && (
          <Pressable accessibilityRole="button" onPress={onRetry} style={[styles.retry, { borderColor: theme.heroFg }]}>
            <Text style={{ color: theme.heroFg, fontWeight: "800" }}>Try preparing the rest again</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={!next}
          onPress={onStart}
          style={[styles.startButton, { backgroundColor: theme.surface, opacity: next || preparing ? 1 : 0.8 }]}
        >
          <Text style={{ color: theme.accent, fontSize: 18, fontWeight: "800" }}>
            {next ? (doneCount > 0 ? "Continue today’s plan" : "Start today’s plan") : preparing ? "Preparing your lessons…" : "Review today’s lessons"}
          </Text>
        </Pressable>
      </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { borderRadius: radius.lg, padding: 20, overflow: "hidden" },
  heroGlow: { position: "absolute", right: -50, bottom: -60, width: 220, height: 220, borderRadius: 110, opacity: 0.55 },
  heroLabel: { fontSize: 12, fontWeight: "800", letterSpacing: 1, opacity: 0.85 },
  heroMeta: { fontSize: 14, marginTop: 4, marginBottom: 14, opacity: 0.9 },
  planItem: { marginBottom: 8 },
  retry: { borderWidth: 2, borderRadius: radius.md, paddingVertical: 12, alignItems: "center", marginBottom: 12 },
  lessonRow: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.md, padding: 12 },
  lessonIcon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  startButton: { borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 8 },
});
