import { plainMath } from "@random-knowledge/shared/math";
import { useOrderGame } from "@random-knowledge/shared/hooks/use-order-game";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, useTheme } from "../../lib/theme";

/** Tap the items in their correct order; a wrong tap resets the order and adds a miss. */
export function OrderGame({ prompt, items, seed, onFinish }: { prompt: string; items: string[]; seed: string; onFinish: (misses: number) => void }) {
  const theme = useTheme();
  const { shuffled, position: placeOf, pick, wrongTap } = useOrderGame(items, seed, onFinish);

  return (
    <View>
      <Text style={{ color: theme.fgStrong, fontSize: 18, fontWeight: "800", marginBottom: 4 }}>{plainMath(prompt)}</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 14, marginBottom: 10 }}>Tap the items in the right order, first to last.</Text>
      {shuffled.map((item) => {
        const position = placeOf(item);
        return (
          <Pressable
            key={item}
            disabled={position >= 0}
            onPress={() => pick(item)}
            style={[styles.item, { backgroundColor: position >= 0 ? theme.correct : theme.surfaceRaised, borderColor: position >= 0 ? theme.success : theme.border }]}
          >
            <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "800" }}>{position >= 0 ? position + 1 : ""}</Text>
            </View>
            <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "700", flex: 1 }}>{plainMath(item)}</Text>
          </Pressable>
        );
      })}
      {wrongTap && <Text accessibilityRole="alert" style={{ color: theme.rust, fontSize: 14, fontWeight: "700", marginTop: 6 }}>Not that one — the order reset. Try again.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.sm, borderWidth: 2, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 8 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
