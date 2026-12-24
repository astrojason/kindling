import { ActivityIndicator, Text, View } from "react-native";
import { stepWpm } from "@random-knowledge/shared/rsvp";
import { useLoadedValue, useSave } from "../../hooks/useLoadedValue";
import { getSpeedReadWpm, setSpeedReadWpm } from "../../lib/firestore";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { Button } from "../ui";
import { SaveResult } from "./SettingParts";

function SpeedStepper({ uid, wpm, onSaved }: { uid: string; wpm: number; onSaved: (wpm: number) => void }) {
  const theme = useTheme();
  const { saving, saved, error, save } = useSave("the reading speed");

  const step = (direction: 1 | -1) => {
    const next = stepWpm(wpm, direction);
    void save(async () => {
      await setSpeedReadWpm(uid, next);
      onSaved(next);
    }, `Speed reading set to ${next} WPM.`);
  };

  return (
    <View>
      <Text style={{ color: theme.fgStrong, fontSize: 16, fontWeight: "800", marginBottom: 4 }}>Speed reading speed</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 8 }}>Words per minute the speed reader starts at.</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Button title="−" variant="secondary" onPress={() => step(-1)} disabled={saving} />
        <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800", minWidth: 90, textAlign: "center" }}>{wpm} WPM</Text>
        <Button title="+" variant="secondary" onPress={() => step(1)} disabled={saving} />
        {saving && <ActivityIndicator />}
      </View>
      <SaveResult saved={saved} error={error} />
    </View>
  );
}

/** The speed the speed reader starts at. Saves on each step, with progress, a confirmation or the full error. */
export function SpeedReadSetting({ uid }: { uid: string }) {
  const { loaded, setValue } = useLoadedValue(uid, () => getSpeedReadWpm(uid), "the reading speed");
  if (!loaded) return <LoadingView text="Loading reading speed" />;
  if (loaded.value === undefined) return <ErrorBox message={loaded.error ?? "Could not load this setting."} />;
  return <SpeedStepper uid={uid} wpm={loaded.value} onSaved={setValue} />;
}
