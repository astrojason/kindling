import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { stepWpm } from "@random-knowledge/shared/rsvp";
import { getSpeedReadWpm, setSpeedReadWpm } from "../../lib/firestore";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { Button } from "../ui";

/** The speed the speed reader starts at. Saves on each step, with progress, a confirmation or the full error. */
export function SpeedReadSetting({ uid }: { uid: string }) {
  const theme = useTheme();
  const [loaded, setLoaded] = useState<{ wpm?: number; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSpeedReadWpm(uid)
      .then((wpm) => {
        if (!cancelled) setLoaded({ wpm });
      })
      .catch((err) => {
        console.error("Failed to load the reading speed", err);
        if (!cancelled) setLoaded({ error: err instanceof Error ? err.message : String(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (!loaded) return <LoadingView text="Loading reading speed" />;
  if (loaded.wpm === undefined) return <ErrorBox message={loaded.error ?? "Could not load this setting."} />;
  const wpm = loaded.wpm;

  async function save(next: number) {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      await setSpeedReadWpm(uid, next);
      setLoaded({ wpm: next });
      setSaved(`Speed reading set to ${next} WPM.`);
    } catch (err) {
      console.error("Failed to save the reading speed", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View>
      <Text style={{ color: theme.fgStrong, fontSize: 16, fontWeight: "800", marginBottom: 4 }}>Speed reading speed</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 8 }}>Words per minute the speed reader starts at.</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Button title="−" variant="secondary" onPress={() => void save(stepWpm(wpm, -1))} disabled={saving} />
        <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800", minWidth: 90, textAlign: "center" }}>{wpm} WPM</Text>
        <Button title="+" variant="secondary" onPress={() => void save(stepWpm(wpm, 1))} disabled={saving} />
        {saving && <ActivityIndicator />}
      </View>
      {saved && <Text accessibilityRole="alert" style={{ color: theme.success, fontSize: 13, fontWeight: "700", marginTop: 8 }}>{saved}</Text>}
      {error && <ErrorBox message={error} />}
    </View>
  );
}
