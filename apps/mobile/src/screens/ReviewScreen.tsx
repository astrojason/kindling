import { ScrollView, StyleSheet, Text, View } from "react-native";
import { todayStr } from "@random-knowledge/shared/date";
import { dailyReview } from "@random-knowledge/shared/daily-review";
import { reviewEmptyMessage } from "@random-knowledge/shared/review-empty";
import { ErrorBox } from "../components/ErrorBox";
import { LoadingView } from "../components/LoadingView";
import { DueNotes } from "../components/notes/DueNotes";
import { ReviewSession } from "../components/ReviewSession";
import { Card } from "../components/ui";
import { useNotes } from "../hooks/useNotes";
import { useProgressData } from "../hooks/useProgressData";
import { useAuth } from "../lib/auth-context";
import { useIsTablet } from "../lib/layout";
import { useTheme } from "../lib/theme";

export function ReviewScreen({ onOpenNote }: { onOpenNote: (id: string) => void }) {
  const theme = useTheme();
  const tablet = useIsTablet();
  const { user } = useAuth();
  const { data, error, loading } = useProgressData(user?.uid ?? "");
  const { notes, error: notesError } = useNotes(user?.uid ?? "");
  const today = todayStr();
  // Today's picks depend on the notes too, so nothing is chosen until they have loaded (or failed).
  const ready = !!data && !!(notes || notesError);
  const review = ready ? dailyReview({ cards: data.cards, notes: notes ?? [] }) : null;
  const emptyMessage = review && data ? reviewEmptyMessage({ totalCards: data.cards.length, dueCards: review.cards.length, totalNotes: notes?.length ?? 0, dueNotes: review.notes.length, limitReached: review.limitReached }) : null;

  const notesBlock = review && <DueNotes due={review.notes} error={notesError} onOpen={onOpenNote} />;
  const emptyBlock = emptyMessage && <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 24 }}>{emptyMessage}</Text>;
  const sessionBlock = user && review && review.cards.length > 0 && <ReviewSession uid={user.uid} today={today} cards={review.cards} />;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Card>
        <Text style={[styles.title, { color: theme.fgStrong }]}>Review</Text>
        {(loading || (data && !ready)) && <LoadingView text="Loading your reviews" />}
        {error && <ErrorBox message={error} />}
        {tablet ? (
          <>
            {emptyBlock}
            <View style={styles.columns}>
            <View style={styles.sessionColumn}>{sessionBlock}</View>
            <View style={styles.notesColumn}>{notesBlock}</View>
            </View>
          </>
        ) : (
          <>
            {notesBlock}
            {emptyBlock}
            {sessionBlock}
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: 24 },
  sessionColumn: { flex: 3 },
  notesColumn: { flex: 2 },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 16 },
});
