import { Pressable, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import type { StatsData } from "@random-knowledge/shared/types";
import { minutesOn, weekDays } from "@random-knowledge/shared/xp";
import { radius, useTheme } from "../../lib/theme";

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const heroMuted = "rgba(255,255,255,0.8)";

export function TabletHero({ plan, stats, date, onStart, onRetry }: { plan: PlanItem[]; stats: StatsData | null; date: string; onStart: () => void; onRetry: () => void }) {
  const theme = useTheme();
  const next = plan.find((item) => item.status === "ready" && !item.done);
  const doneCount = plan.filter((item) => item.done).length;
  const failed = plan.some((item) => item.status === "error");
  const preparing = plan.some((item) => item.status === "queued" || item.status === "generating");
  const allDone = !next && !preparing && !failed && plan.length > 0;
  const minutes = stats ? minutesOn(stats, date) : 0;
  const goal = stats?.goalMinutes ?? 0;
  const ctaLabel = next ? (doneCount > 0 ? "Continue today’s plan" : "Start today’s plan") : preparing ? "Preparing your lessons…" : "Review today’s lessons";
  return (
    <View style={[styles.hero, { backgroundColor: theme.heroFrom }]}>
      <View style={styles.heroMain}>
        <Text style={{ color: heroMuted, fontSize: 14, fontWeight: "800" }}>Ready for today’s spark?</Text>
        {next && (
          <>
            <Text style={{ color: heroMuted, fontSize: 13, fontWeight: "900", letterSpacing: 1, marginTop: 14 }}>
              {`LESSON ${next.slot} OF ${plan.length}${next.category ? ` · ${CATEGORIES[next.category].toUpperCase()}` : ""}${next.minutes ? ` · ${next.minutes} MIN` : ""}`}
            </Text>
            <Text style={styles.heroTitle}>{next.title}</Text>
          </>
        )}
        {allDone && <Text style={[styles.heroTitle, { fontSize: 32 }]}>You showed up today. Come back tomorrow for another discovery.</Text>}
        <View style={[styles.row, { gap: 12, marginTop: 20 }]}>
          <Pressable accessibilityRole="button" disabled={!next} onPress={onStart} style={[styles.cta, { backgroundColor: "#ffffff", opacity: next || preparing ? 1 : 0.8 }]}>
            <Text style={{ color: theme.heroTo, fontSize: 16, fontWeight: "900" }}>{ctaLabel}</Text>
          </Pressable>
          {failed && (
            <Pressable accessibilityRole="button" onPress={onRetry} style={[styles.cta, { borderWidth: 1, borderColor: "rgba(255,255,255,0.55)" }]}>
              <Text style={{ color: "#ffffff", fontSize: 15, fontWeight: "800" }}>Try preparing the rest again</Text>
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.goal}>
        <Text style={{ color: heroMuted, fontSize: 12, fontWeight: "900", letterSpacing: 1 }}>DAILY GOAL</Text>
        <View style={[styles.row, { alignItems: "baseline", gap: 6, marginTop: 10 }]}>
          <Text style={{ color: "#ffffff", fontSize: 44, fontWeight: "900" }}>{minutes}</Text>
          <Text style={{ color: heroMuted, fontSize: 15, fontWeight: "700" }}>/ {goal} min today</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${goal ? Math.min(100, (minutes / goal) * 100) : 0}%` }]} />
        </View>
        <View style={[styles.row, { gap: 4 }]}>
          {stats && weekDays(date).map((day, i) => {
            const learned = (stats.seconds[day] ?? 0) > 0;
            return (
              <View key={day} style={[styles.day, { backgroundColor: learned ? "#ffffff" : "rgba(255,255,255,0.14)", borderColor: day === date ? "#ffffff" : "transparent" }]}>
                <Text style={{ color: learned ? theme.heroTo : heroMuted, fontSize: 12, fontWeight: "900" }}>{WEEKDAY_LETTERS[i]}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", paddingHorizontal: 32, paddingTop: 36, paddingBottom: 32, gap: 40 },
  heroMain: { flex: 1 },
  heroTitle: { color: "#ffffff", fontSize: 44, fontWeight: "900", lineHeight: 48, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center" },
  cta: { borderRadius: radius.sm, paddingVertical: 14, paddingHorizontal: 26 },
  goal: { width: 260, paddingLeft: 28, borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.22)", justifyContent: "flex-end", gap: 12 },
  track: { height: 5, backgroundColor: "rgba(255,255,255,0.2)" },
  fill: { height: 5, backgroundColor: "#ffffff" },
  day: { flex: 1, alignItems: "center", paddingVertical: 5, borderRadius: 2, borderWidth: 2 },
});
