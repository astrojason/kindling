import type { ReactNode } from "react";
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

/** Today's picks and what to say when there are none. They depend on the notes too, so nothing is chosen until those have loaded (or failed). */
function useTodaysReview(uid: string) {
  const { data, error, loading } = useProgressData(uid);
  const { notes, error: notesError } = useNotes(uid);
  if (!data || !(notes || notesError)) return { loading: loading || !!data, error, notesError, review: null, emptyMessage: null };
  const review = dailyReview({ cards: data.cards, notes: notes ?? [] });
  const emptyMessage = reviewEmptyMessage({ totalCards: data.cards.length, dueCards: review.cards.length, totalNotes: notes?.length ?? 0, dueNotes: review.notes.length, limitReached: review.limitReached });
  return { loading, error, notesError, review, emptyMessage };
}

export function ReviewScreen({ onOpenNote }: { onOpenNote: (id: string) => void }) {
  const theme = useTheme();
  const tablet = useIsTablet();
  const { user } = useAuth();
  const { loading, error, notesError, review, emptyMessage } = useTodaysReview(user?.uid ?? "");

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Card>
        <Text style={[styles.title, { color: theme.fgStrong }]}>Review</Text>
        {loading && <LoadingView text="Loading your reviews" />}
        {error && <ErrorBox message={error} />}
        <ReviewBody
          tablet={tablet}
          empty={emptyMessage && <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 24 }}>{emptyMessage}</Text>}
          notes={review && <DueNotes due={review.notes} error={notesError} onOpen={onOpenNote} />}
          session={user && !!review?.cards.length && <ReviewSession uid={user.uid} today={todayStr()} cards={review.cards} />}
        />
      </Card>
    </ScrollView>
  );
}

/** A phone stacks notes, the empty message and the cards; a tablet puts cards and notes side by side under the message. */
function ReviewBody({ tablet, empty, notes, session }: { tablet: boolean; empty: ReactNode; notes: ReactNode; session: ReactNode }) {
  if (!tablet) return <>{notes}{empty}{session}</>;
  return (
    <>
      {empty}
      <View style={styles.columns}>
        <View style={styles.sessionColumn}>{session}</View>
        <View style={styles.notesColumn}>{notes}</View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: 24 },
  sessionColumn: { flex: 3 },
  notesColumn: { flex: 2 },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 16 },
});
