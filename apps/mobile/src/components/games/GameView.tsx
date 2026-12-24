import type { GameViewProps } from "@random-knowledge/shared/view-props";
import { useGameResult } from "@random-knowledge/shared/hooks/use-game-result";
import { StyleSheet, Text, View } from "react-native";
import type { Game } from "@random-knowledge/shared/games";
import * as store from "../../lib/firestore";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { Button } from "../ui";
import { OrderGame } from "./OrderGame";
import { PairsGame } from "./PairsGame";
import { TrueFalseGame } from "./TrueFalseGame";

const TITLES: Record<Game["kind"], string> = { pairs: "Match pairs", order: "Put in order", trueFalse: "True or false" };

/** The bonus mini-game after a lesson: play once, then points and time are saved with visible progress and errors. */
export function GameView({ uid, date, game, played, onPlayed }: GameViewProps) {
  const theme = useTheme();
  const { phase, error, result, start, finish } = useGameResult(store, { uid, date, played, onPlayed });
  const seed = `${date}-${game.kind}`;

  return (
    <View style={[styles.box, { backgroundColor: theme.accentSoft }]}>
      <Text style={{ color: theme.fgStrong, fontSize: 18, fontWeight: "800", marginBottom: 6 }}>Bonus game: {TITLES[game.kind]}</Text>
      {phase === "idle" && (
        <>
          <Text style={{ color: theme.fgMuted, fontSize: 14, marginBottom: 12 }}>A quick round for bonus points.</Text>
          <Button title="Play" onPress={start} />
        </>
      )}
      {phase === "playing" && game.kind === "pairs" && <PairsGame pairs={game.pairs} seed={seed} onFinish={finish} />}
      {phase === "playing" && game.kind === "order" && <OrderGame prompt={game.prompt} items={game.items} seed={seed} onFinish={finish} />}
      {phase === "playing" && game.kind === "trueFalse" && <TrueFalseGame statements={game.statements} onFinish={finish} />}
      {phase === "saving" && <Text style={{ color: theme.fgMuted, fontWeight: "700" }}>Saving your points…</Text>}
      {phase === "done" && <Text style={{ color: theme.success, fontWeight: "700" }}>{result}</Text>}
      {error && <ErrorBox message={error} />}
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: radius.md, padding: 18, marginVertical: 16 } });
