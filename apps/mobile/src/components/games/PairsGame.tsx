import { plainMath } from "@random-knowledge/shared/math";
import { usePairsGame, type PairState } from "@random-knowledge/shared/hooks/use-pairs-game";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { MatchPair } from "@random-knowledge/shared/types";
import { radius, useTheme } from "../../lib/theme";

/** Match 4 terms to their meanings: pick one of each; a wrong pair flashes and counts as a miss. */
export function PairsGame({ pairs, seed, onFinish }: { pairs: MatchPair[]; seed: string; onFinish: (misses: number) => void }) {
  const theme = useTheme();
  const { meanings, hasTerm, pickTerm, pickMeaning, termState, meaningState, summary } = usePairsGame(pairs, seed, onFinish);

  function box(state: PairState) {
    const colors = {
      done: [theme.correct, theme.success],
      selected: [theme.accentSoft, theme.accent],
      wrong: [theme.incorrect, theme.rust],
      idle: [theme.surfaceRaised, theme.border],
    }[state];
    return [styles.box, { backgroundColor: colors[0], borderColor: colors[1] }];
  }

  return (
    <View>
      <Text style={{ color: theme.fgMuted, fontSize: 14, marginBottom: 10 }}>Tap a term, then its meaning.</Text>
      <View style={styles.columns}>
        <View style={styles.column}>
          {pairs.map((p) => (
            <Pressable key={p.term} disabled={termState(p.term) === "done"} onPress={() => pickTerm(p.term)} style={box(termState(p.term))}>
              <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "700" }}>{plainMath(p.term)}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.column}>
          {meanings.map((m) => (
            <Pressable key={m} disabled={meaningState(m) === "done" || !hasTerm} onPress={() => pickMeaning(m)} style={box(meaningState(m))}>
              <Text style={{ color: theme.fg, fontSize: 14 }}>{plainMath(m)}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 10 }}>
        {summary}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", gap: 12 },
  column: { flex: 1, gap: 8 },
  box: { borderRadius: radius.sm, borderWidth: 2, paddingVertical: 12, paddingHorizontal: 12 },
});
