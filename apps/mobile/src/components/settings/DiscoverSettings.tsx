import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { addKeyword } from "@random-knowledge/shared/notes-input";
import { useLoadedValue, useSave } from "../../hooks/useLoadedValue";
import { getNoteSettings, updateNoteSettings } from "../../lib/notes-firestore";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { Field } from "../notes/Field";
import { Button } from "../ui";
import { KeywordSuggestions } from "./KeywordSuggestions";
import { SaveResult } from "./SettingParts";

type Settings = { articlesAppUid: string | null; interestKeywords: string[] };

/** Which articles account Discover reads, and the keywords that pick which unread articles to suggest. */
export function DiscoverSettings({ uid, getToken }: { uid: string; getToken: () => Promise<string> }) {
  const { loaded } = useLoadedValue<Settings>(uid, () => getNoteSettings(uid), "the Discover settings");
  if (!loaded) return <LoadingView text="Loading Discover settings" />;
  if (!loaded.value) return <ErrorBox message={loaded.error ?? "Could not load the Discover settings."} />;
  return <DiscoverForm uid={uid} getToken={getToken} initial={loaded.value} />;
}

function DiscoverForm({ uid, getToken, initial }: { uid: string; getToken: () => Promise<string>; initial: Settings }) {
  const theme = useTheme();
  const [articlesAppUid, setArticlesAppUid] = useState(initial.articlesAppUid ?? "");
  const [keywords, setKeywords] = useState(initial.interestKeywords);
  const [draft, setDraft] = useState("");
  const { saving, saved, error, save: runSave } = useSave("the Discover settings");
  // Suggestions come from the saved account, so they follow the field only once it is saved.
  const [savedAccount, setSavedAccount] = useState(initial.articlesAppUid);

  function add(keyword = draft) {
    setKeywords(addKeyword(keywords, keyword));
    setDraft("");
  }

  const save = () =>
    runSave(async () => {
      const account = articlesAppUid.trim() || null;
      await updateNoteSettings(uid, { articlesAppUid: account, interestKeywords: keywords });
      setSavedAccount(account);
    }, "Discover settings saved.");

  return (
    <View>
      <Text style={{ color: theme.fgStrong, fontSize: 16, fontWeight: "800", marginBottom: 4 }}>Discover</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 12 }}>Suggests unread articles from your articles library that match your keywords, ready to turn into notes.</Text>
      <Field label="Articles account" value={articlesAppUid} onChangeText={setArticlesAppUid} placeholder="Your uid in the articles app" autoCapitalize="none" autoCorrect={false} />
      <Text style={[styles.label, { color: theme.accent }]}>INTEREST KEYWORDS</Text>
      <View style={styles.chips}>
        {keywords.map((k) => (
          <View key={k} style={[styles.chip, { backgroundColor: theme.accentSoft }]}>
            <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "700" }}>{k}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove keyword ${k}`} onPress={() => setKeywords(keywords.filter((x) => x !== k))} hitSlop={8}>
              <Text style={{ color: theme.fgMuted, fontSize: 12 }}>✕</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Field label="Add a keyword" value={draft} onChangeText={setDraft} onSubmitEditing={() => add()} returnKeyType="done" autoCapitalize="none" />
      <KeywordSuggestions savedAccount={savedAccount} getToken={getToken} keywords={keywords} draft={draft} onPick={add} />
      <View style={{ gap: 10 }}>
        <Button title="Add" variant="secondary" onPress={() => add()} />
        <Button title={saving ? "Saving…" : "Save"} onPress={() => void save()} disabled={saving} />
      </View>
      <SaveResult saved={saved} error={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: "800", letterSpacing: 0.6, marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
});
