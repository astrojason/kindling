import { ActivityIndicator, Switch, Text, View } from "react-native";
import { useLoadedValue, useSave } from "../../hooks/useLoadedValue";
import { getPreReviewEnabled, setPreReviewEnabled } from "../../lib/firestore";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { SaveResult } from "./SettingParts";

function PreReviewSwitch({ uid, enabled, onSaved }: { uid: string; enabled: boolean; onSaved: (enabled: boolean) => void }) {
  const theme = useTheme();
  const { saving, saved, error, save } = useSave("the pre-review setting");

  const toggle = (next: boolean) =>
    save(async () => {
      await setPreReviewEnabled(uid, next);
      onSaved(next);
    }, next ? "Pre-review turned on." : "Pre-review turned off.");

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.fgStrong, fontSize: 16, fontWeight: "800", marginBottom: 4 }}>Pre-review</Text>
          <Text style={{ color: theme.fgMuted, fontSize: 12 }}>Answer a couple of quick questions before reading. Even a wrong guess gets you thinking before you find the answer.</Text>
        </View>
        {saving ? <ActivityIndicator /> : <Switch accessibilityLabel="Pre-review" value={enabled} onValueChange={(next) => void toggle(next)} />}
      </View>
      <SaveResult saved={saved} error={error} />
    </View>
  );
}

/** The pre-review switch: answer a couple of guess-first questions before each lesson. Saves on toggle, with progress, a confirmation or the full error. */
export function PreReviewSetting({ uid }: { uid: string }) {
  const { loaded, setValue } = useLoadedValue(uid, () => getPreReviewEnabled(uid), "the pre-review setting");
  if (!loaded) return <LoadingView text="Loading pre-review" />;
  if (loaded.value === undefined) return <ErrorBox message={loaded.error ?? "Could not load this setting."} />;
  return <PreReviewSwitch uid={uid} enabled={loaded.value} onSaved={setValue} />;
}
