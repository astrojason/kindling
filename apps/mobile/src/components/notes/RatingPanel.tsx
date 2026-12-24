import { Pressable, StyleSheet, Text, View } from "react-native";
import { RATING_LABELS } from "@random-knowledge/shared/session-protocol";
import { radius, useTheme } from "../../lib/theme";
import { Button } from "../ui";

function RatingChip({ value, label, selected, onPress }: { value: number; label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  const background = selected ? theme.accent : "transparent";
  const border = selected ? theme.accent : theme.border;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rate ${value} ${label}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: background, borderColor: border }]}
    >
      <Text style={{ color: selected ? theme.accentFg : theme.fgMuted, fontSize: 12, fontWeight: "700" }}>{value} · {label}</Text>
    </Pressable>
  );
}

interface RatingPanelProps {
  rating: number | null;
  saving: boolean;
  streaming: boolean;
  onChoose: (rating: number) => void;
  onSave: (rating: number) => void;
}

/** Asks how well the note was recalled; `rating` is the chosen one, or the coach's suggestion until one is chosen. */
export function RatingPanel({ rating, saving, streaming, onChoose, onSave }: RatingPanelProps) {
  const theme = useTheme();
  return (
    <View style={[styles.rating, { borderColor: theme.border }]}>
      <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800", marginBottom: 10 }}>How well did you recall it?</Text>
      <View style={styles.chips}>
        {RATING_LABELS.map((label, i) => (
          <RatingChip key={label} value={i + 1} label={label} selected={rating === i + 1} onPress={() => onChoose(i + 1)} />
        ))}
      </View>
      <Button title={saving ? "Saving…" : "Save rating"} onPress={() => rating !== null && onSave(rating)} disabled={saving || rating === null || streaming} />
    </View>
  );
}

const styles = StyleSheet.create({
  rating: { borderWidth: 1, borderRadius: radius.sm, padding: 14, marginTop: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
});
