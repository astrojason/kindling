import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CATEGORIES, type CategoryKey } from "@random-knowledge/shared/categories";
import { useTheme } from "../lib/theme";
import { ErrorBox } from "./ErrorBox";
import { Button } from "./ui";

type Choice = "more" | "less";

/** "More like this, or less?" on a finished lesson. */
export function TopicPreference({ category, onMore, onLess }: { category: CategoryKey; onMore: () => Promise<void>; onLess: () => Promise<void> }) {
  const theme = useTheme();
  const [saving, setSaving] = useState<Choice | null>(null);
  const [saved, setSaved] = useState<Choice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const name = CATEGORIES[category];

  async function choose(choice: Choice) {
    setSaving(choice);
    setError(null);
    try {
      await (choice === "more" ? onMore : onLess)();
      setSaved(choice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save your preference.");
    } finally {
      setSaving(null);
    }
  }

  const label = (choice: Choice, idle: string) => (saving === choice ? "Saving…" : saved === choice ? "Got it" : idle);
  const disabled = (choice: Choice) => saving !== null || saved === choice;

  return (
    <>
      <Text style={[styles.question, { color: theme.fgMuted }]}>Want more like this, or less?</Text>
      <View style={styles.row}>
        <Button title={label("less", `Less ${name}`)} variant="secondary" disabled={disabled("less")} onPress={() => choose("less")} />
        <Button title={label("more", `More ${name}`)} disabled={disabled("more")} onPress={() => choose("more")} />
      </View>
      {error && <ErrorBox message={error} />}
    </>
  );
}

const styles = StyleSheet.create({
  question: { fontSize: 13, marginBottom: 10 },
  row: { alignSelf: "stretch", gap: 10 },
});
