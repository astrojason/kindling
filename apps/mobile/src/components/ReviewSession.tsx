import { plainMath } from "@random-knowledge/shared/math";
import { useCardReview } from "@random-knowledge/shared/hooks/use-card-review";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import type { ReviewCard, ReviewRating } from "@random-knowledge/shared/types";
import * as store from "../lib/firestore";
import { radius, useTheme } from "../lib/theme";
import { ErrorBox } from "./ErrorBox";
import { Button } from "./ui";

const RATINGS: { rating: ReviewRating; label: string }[] = [
  { rating: "again", label: "Again" },
  { rating: "hard", label: "Hard" },
  { rating: "good", label: "Good" },
  { rating: "easy", label: "Easy" },
];

/** Works through the due cards: think, show the answer, rate it. Each rating saves the card's new schedule and the points. */
export function ReviewSession({ uid, today, cards }: { uid: string; today: string; cards: ReviewCard[] }) {
  const theme = useTheme();
  const { card, position, total, revealed, reveal, saving, error, earned, rate } = useCardReview(store, { uid, today, cards });

  if (!card) {
    return (
      <View style={styles.done}>
        <Text style={{ color: theme.fgStrong, fontSize: 24, fontWeight: "800", marginBottom: 4 }}>All caught up</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 14 }}>You reviewed {total} {total === 1 ? "card" : "cards"} and earned {earned} points.</Text>
      </View>
    );
  }

  return (
    <View>
      <Text style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "700", marginBottom: 4 }}>Card {position} of {total} · {CATEGORIES[card.category]}</Text>
      <Text style={{ color: theme.fgStrong, fontSize: 20, fontWeight: "800", marginBottom: 16 }}>{plainMath(card.question)}</Text>
      {!revealed ? (
        <Button title="Show answer" onPress={reveal} />
      ) : (
        <>
          <Text style={[styles.answer, { backgroundColor: theme.correct, borderColor: theme.success, color: theme.fgStrong }]}>{plainMath(card.options[card.correctIndex])}</Text>
          <Text style={{ color: theme.fgMuted, fontSize: 14, fontStyle: "italic", lineHeight: 20, marginBottom: 16 }}>{plainMath(card.explanation)}</Text>
          <Text style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "700", marginBottom: 8 }}>How well did you know it?</Text>
          <View style={styles.ratings}>
            {RATINGS.map(({ rating, label }) => (
              <Pressable
                key={rating}
                accessibilityRole="button"
                disabled={saving !== null}
                onPress={() => void rate(rating)}
                style={[styles.rating, { backgroundColor: rating === "easy" ? theme.accent : rating === "again" ? theme.rustSoft : theme.accentSoft, opacity: saving !== null ? 0.6 : 1 }]}
              >
                <Text style={{ color: rating === "easy" ? theme.accentFg : rating === "again" ? theme.rust : theme.accent, fontWeight: "800", fontSize: 13 }}>
                  {saving === rating ? "Saving…" : label}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {error && <ErrorBox message={error} />}
    </View>
  );
}

const styles = StyleSheet.create({
  done: { alignItems: "center", paddingVertical: 40 },
  answer: { borderWidth: 2, borderRadius: radius.sm, padding: 14, fontSize: 15, fontWeight: "700", marginBottom: 8, overflow: "hidden" },
  ratings: { flexDirection: "row", gap: 8 },
  rating: { flex: 1, borderRadius: radius.sm, paddingVertical: 13, alignItems: "center" },
});
