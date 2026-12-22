import { StyleSheet, Text, View } from "react-native";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import { upcomingNotes } from "@random-knowledge/shared/notes-view";
import { getStreakStatus } from "@random-knowledge/shared/streak";
import type { StatsData, StreakData } from "@random-knowledge/shared/types";
import { goalFraction, levelFor, minutesOn, weekDays } from "@random-knowledge/shared/xp";
import { useTodayReview } from "../hooks/useTodayReview";
import { useIsTablet } from "../lib/layout";
import { radius, useTheme } from "../lib/theme";
import { ErrorBox } from "./ErrorBox";
import { TabletToday } from "./TabletToday";
import { PlanHero } from "./today/PlanHero";
import { ReviewCard } from "./today/ReviewCard";
import { DueNotes } from "./notes/DueNotes";
import { GoalRing } from "./GoalRing";
import { LoadingView } from "./LoadingView";
import { useAppBadge } from "../hooks/useAppBadge";

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** The Today tab: greeting, streak and points, daily goal, today's lesson, review and shortcuts. */
export function TodayHome({
  uid, date, plan, streak, refreshKey, onStart, onOpen, onRetry, onOpenReview, onOpenNote,
}: {
  uid: string;
  date: string;
  plan: PlanItem[];
  streak: StreakData;
  /** Changes whenever the tab is shown again, so goal and points edited elsewhere are re-read. */
  refreshKey: number;
  onStart: () => void;
  onOpen: (key: string) => void;
  onRetry: () => void;
  onOpenReview: () => void;
  onOpenNote: (id: string) => void;
}) {
  const theme = useTheme();
  const tablet = useIsTablet();
  const [badgeError, setBadgeError] = useState<string | null>(null);
  const { progress, stats, notes, notesError, review, dueToday, dueCount, reviewReady } = useTodayReview(uid, refreshKey);
  const next = plan.find((item) => item.status === "ready" && !item.done);
  useAppBadge(uid, notes, !!next, setBadgeError);

  if (tablet) {
    const now = new Date();
    return (
      <View style={styles.stack}>
        {badgeError && <ErrorBox message={`Badge update failed: ${badgeError}`} />}
        <TabletToday
          date={date} plan={plan} streakCount={getStreakStatus(streak, date).count} stats={stats ?? null}
          reviewCount={reviewReady ? dueCount : null} reviewHint={review?.hint ?? ""}
          due={dueToday} upcoming={notes ? upcomingNotes(notes, now).slice(0, 8) : []}
          notesError={notesError} onStart={onStart} onOpen={onOpen} onRetry={onRetry} onOpenReview={onOpenReview} onOpenNote={onOpenNote}
        />
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={[styles.greeting, { color: theme.fgMuted }]}>Ready for today’s spark?</Text>
          <Text style={[styles.appName, { color: theme.fgStrong }]}>Kindling</Text>
        </View>
        <Chip icon="flame.fill" tint={theme.gold} value={getStreakStatus(streak, date).count} label="day streak" />
        <Chip icon="star.fill" tint={theme.accent} value={stats?.xp ?? 0} label={`points, level ${levelFor(stats?.xp ?? 0)}`} />
      </View>

      {progress.loading && <LoadingView text="Loading your progress" />}
      {progress.error && <ErrorBox message={progress.error} />}
      {badgeError && <ErrorBox message={`Badge update failed: ${badgeError}`} />}
      <View style={styles.stack}>
      <View style={styles.stack}>
      {stats && <GoalCard stats={stats} date={date} />}

      <PlanHero plan={plan} onOpen={onOpen} onRetry={onRetry} onStart={onStart} />
      </View>

      <View style={styles.stack}>
      {/* Judge "nothing due" only once the notes have loaded (or failed), so it never flashes while they are still coming. */}
      {reviewReady && <ReviewCard count={dueCount} hint={review?.hint} onOpenReview={onOpenReview} />}
      <DueNotes due={dueToday} error={notesError ? `Could not load your notes for review: ${notesError}` : null} onOpen={onOpenNote} />
      </View>
      </View>
    </View>
  );
}

function Chip({ icon, tint, value, label }: { icon: "flame.fill" | "star.fill"; tint: string; value: number; label: string }) {
  const theme = useTheme();
  return (
    <View accessibilityLabel={`${value} ${label}`} style={[styles.chip, { backgroundColor: theme.surface }]}>
      <SymbolView name={icon} size={14} tintColor={tint} />
      <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "800" }}>{value}</Text>
    </View>
  );
}

function GoalCard({ stats, date }: { stats: StatsData; date: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <GoalRing minutes={minutesOn(stats, date)} fraction={goalFraction(stats, date)} />
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, { color: theme.fgStrong }]}>Daily goal</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 14, marginBottom: 10 }}>{minutesOn(stats, date)} of {stats.goalMinutes} minutes today</Text>
        <View style={styles.week}>
          {weekDays(date).map((day, i) => {
            const learned = (stats.seconds[day] ?? 0) > 0;
            const today = day === date;
            return (
              <View
                key={day}
                style={[styles.dayDot, { backgroundColor: learned ? theme.accent : theme.accentSoft, borderColor: today && !learned ? theme.accent : "transparent" }]}
              >
                <Text style={{ color: learned ? theme.accentFg : today ? theme.accent : theme.fgMuted, fontSize: 11, fontWeight: "800" }}>{WEEKDAY_LETTERS[i]}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  greeting: { fontSize: 13, fontWeight: "600" },
  appName: { fontSize: 26, fontWeight: "800" },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  card: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: radius.md, padding: 18 },
  cardTitle: { fontSize: 17, fontWeight: "800" },
  week: { flexDirection: "row", gap: 5 },
  dayDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
