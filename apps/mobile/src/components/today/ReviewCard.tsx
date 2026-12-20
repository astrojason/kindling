import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, useTheme } from "../../lib/theme";

/** How many reviews are due today, with a button to start them. */
export function ReviewCard({ count, hint, onOpenReview }: { count: number; hint: string | undefined; onOpenReview: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={[styles.dueBadge, { backgroundColor: theme.accentSoft }]}>
        <Text style={{ color: theme.accent, fontSize: 18, fontWeight: "800" }}>{count}</Text>
      </View>
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, { color: theme.fgStrong }]}>Review</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 14 }}>
          {hint}
        </Text>
      </View>
      {count > 0 ? (
        <Pressable accessibilityRole="button" onPress={onOpenReview} style={[styles.pill, { backgroundColor: theme.accent }]}>
          <Text style={{ color: theme.accentFg, fontWeight: "800" }}>Start</Text>
        </Pressable>
      ) : (
        <View style={[styles.pill, { backgroundColor: theme.accentSoft }]}>
          <Text style={{ color: theme.fgMuted, fontWeight: "800" }}>Done</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: radius.md, padding: 18 },
  cardTitle: { fontSize: 17, fontWeight: "800" },
  dueBadge: { width: 48, height: 48, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  pill: { borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 10 },
});
