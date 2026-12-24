import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CreateNoteInput } from "@random-knowledge/shared/notes";
import { useNoteForm } from "@random-knowledge/shared/hooks/use-note-form";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { Button } from "../ui";
import { Field } from "./Field";

/** Create or edit a note. Everything but the source link is required; saving shows progress and any failure in full. */
export function NoteForm({
  initial,
  existingTags = [],
  submitLabel = "Save note",
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CreateNoteInput>;
  existingTags?: string[];
  submitLabel?: string;
  onSubmit: (input: CreateNoteInput) => Promise<void>;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const { values, set, busy, error, submit } = useNoteForm(initial, onSubmit);

  return (
    <View>
      <Field label="Title" value={values.title} onChangeText={set("title")} placeholder="Note title…" />
      <Field label="What did it say?" hint="Markdown" value={values.what_it_said} onChangeText={set("what_it_said")} multiline />
      <Field label="Why does it matter?" hint="Markdown" value={values.why_it_matters} onChangeText={set("why_it_matters")} multiline />
      <Field label="How would you explain it?" hint="Markdown" value={values.application} onChangeText={set("application")} multiline />
      {existingTags.length > 0 && (
        <View style={styles.chips}>
          {existingTags.map((t) => (
            <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: values.tag === t }} onPress={() => set("tag")(t)} style={[styles.chip, { backgroundColor: values.tag === t ? theme.accent : "transparent", borderColor: values.tag === t ? theme.accent : theme.border }]}>
              <Text style={{ color: values.tag === t ? theme.accentFg : theme.fgMuted, fontSize: 12, fontWeight: "700" }}>{t}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Field label="Tag" value={values.tag} onChangeText={set("tag")} placeholder="Enter a tag…" autoCapitalize="none" />
      <Field label="Source" hint="optional" value={values.source_url} onChangeText={set("source_url")} placeholder="https://…" autoCapitalize="none" keyboardType="url" />

      {error && <ErrorBox message={error} />}
      <View style={styles.actions}>
        <Button title={busy ? "Saving…" : submitLabel} onPress={() => void submit()} disabled={busy} />
        <Button title="Cancel" variant="secondary" onPress={onCancel} disabled={busy} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  actions: { gap: 10, marginTop: 16 },
});
