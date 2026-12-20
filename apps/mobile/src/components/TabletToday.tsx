import { View } from "react-native";
import { useTheme } from "../lib/theme";
import { TabletHeader } from "./today/TabletHeader";
import { TabletHero } from "./today/TabletHero";
import { TabletPlanStrip } from "./today/TabletPlanStrip";
import { TabletReviewColumns } from "./today/TabletReviewColumns";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import type { Note } from "@random-knowledge/shared/notes";
import type { StatsData } from "@random-knowledge/shared/types";

/**
 * The Today screen on a tablet: a header bar, the next lesson as a full-width hero beside the daily goal, today's plan
 * as a strip, and review, notes to recall and what is coming up in three columns (the same layout as the web desktop).
 */
export function TabletToday({
  date, plan, streakCount, stats, reviewCount, reviewHint, due, upcoming, notesError, onStart, onOpen, onRetry, onOpenReview, onOpenNote,
}: {
  date: string;
  plan: PlanItem[];
  streakCount: number;
  stats: StatsData | null;
  reviewCount: number | null;
  reviewHint: string;
  due: Note[];
  upcoming: Note[];
  notesError: string | null;
  onStart: () => void;
  onOpen: (key: string) => void;
  onRetry: () => void;
  onOpenReview: () => void;
  onOpenNote: (id: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme.bg }}>
      <TabletHeader date={date} streakCount={streakCount} xp={stats?.xp ?? 0} />
      <TabletHero plan={plan} stats={stats} date={date} onStart={onStart} onRetry={onRetry} />
      <TabletPlanStrip plan={plan} onOpen={onOpen} />
      <TabletReviewColumns reviewCount={reviewCount} reviewHint={reviewHint} due={due} upcoming={upcoming} notesError={notesError} onOpenReview={onOpenReview} onOpenNote={onOpenNote} />
    </View>
  );
}
