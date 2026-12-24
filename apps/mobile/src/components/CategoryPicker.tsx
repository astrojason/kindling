import type { CategoryPickerProps } from "@random-knowledge/shared/view-props";
import { useCategorySelection } from "@random-knowledge/shared/hooks/use-category-selection";
import { useState, type Dispatch, type SetStateAction } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { CATEGORIES, CATEGORY_KEYS, matchCategories, type CategoryKey } from "@random-knowledge/shared/categories";
import { radius, useTheme } from "../lib/theme";
import { Button, LinkText } from "./ui";

export function CategoryPicker({ selectedCategories, onSave, onCancel, editing = Boolean(onCancel), compact = false, filterable = false }: CategoryPickerProps<CategoryKey> & {
  /** A filter box above the list; Select all / Clear all then act on the categories it shows. */
  filterable?: boolean;
}) {
  const theme = useTheme();
  const { selected, setSelected, saving, error, save } = useCategorySelection(selectedCategories, onSave);
  const [filter, setFilter] = useState("");
  const shown = matchCategories(filter);

  function toggle(key: CategoryKey) {
    setSelected((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  }

  return (
    <View style={compact ? undefined : [styles.container, { borderColor: theme.border }]}>
      <Heading editing={editing} compact={compact} />
      {filterable && <FilterBox value={filter} onChange={setFilter} />}
      <SelectLinks filter={filter} shown={shown} onChange={setSelected} />
      {shown.map((key) => <CategoryRow key={key} category={key} selected={selected.includes(key)} onPress={() => toggle(key)} />)}
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 8 }}>
        {selected.length ? `${selected.length} of ${CATEGORY_KEYS.length} selected` : "Choose at least one category to continue."}
      </Text>
      {error && <Text style={{ color: theme.rust, fontSize: 14, marginTop: 8 }}>{error}</Text>}
      <View style={styles.actions}>
        <Button title={saveLabel(saving, editing)} onPress={save} disabled={saving || !selected.length} />
        {onCancel && (
          <View style={{ marginTop: 10 }}>
            <LinkText title="Cancel" onPress={onCancel} />
          </View>
        )}
      </View>
    </View>
  );
}

function saveLabel(saving: boolean, editing: boolean): string {
  if (saving) return "Saving…";
  return editing ? "Save categories" : "Start learning";
}

function Heading({ editing, compact }: { editing: boolean; compact: boolean }) {
  const theme = useTheme();
  return (
    <>
      <Text style={[styles.title, compact && styles.compactTitle, { color: theme.fgStrong }]}>What would you like to learn?</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 13, marginTop: 8, marginBottom: 14 }}>
        Choose at least one category.{" "}
        {editing ? "Changes apply to future lessons; today’s lesson stays the same." : "Your daily lessons will come from your selections. You can change them anytime."}
      </Text>
    </>
  );
}

function FilterBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const theme = useTheme();
  return (
    <TextInput
      accessibilityLabel="Filter categories"
      value={value}
      onChangeText={onChange}
      placeholder="Filter categories…"
      placeholderTextColor={theme.fgMuted}
      autoCorrect={false}
      clearButtonMode="while-editing"
      style={[styles.filter, { color: theme.fg, borderColor: theme.border, backgroundColor: theme.bg }]}
    />
  );
}

/** Select all / Clear all, acting only on the categories a filter shows. */
function SelectLinks({ filter, shown, onChange }: { filter: string; shown: CategoryKey[]; onChange: Dispatch<SetStateAction<CategoryKey[]>> }) {
  const theme = useTheme();
  const filtering = shown.length !== CATEGORY_KEYS.length;
  return (
    <>
      <View style={styles.linkRow}>
        <LinkText title={filtering ? "Select shown" : "Select all"} onPress={() => onChange((current) => CATEGORY_KEYS.filter((k) => current.includes(k) || shown.includes(k)))} />
        <LinkText title={filtering ? "Clear shown" : "Clear all"} onPress={() => onChange((current) => current.filter((k) => !shown.includes(k)))} />
      </View>
      {filtering && !shown.length && <Text style={{ color: theme.fgMuted, fontSize: 13, marginBottom: 8 }}>No category matches “{filter.trim()}”.</Text>}
    </>
  );
}

function CategoryRow({ category, selected, onPress }: { category: CategoryKey; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={[styles.row, { borderColor: selected ? theme.accent : theme.border, backgroundColor: selected ? theme.accentSoft : "transparent" }]}>
      <View style={[styles.checkbox, { borderColor: selected ? theme.accent : theme.fgMuted, backgroundColor: selected ? theme.accent : "transparent" }]}>
        {selected && <Text style={{ color: theme.accentFg, fontSize: 11, fontWeight: "700" }}>{"✓"}</Text>}
      </View>
      <Text style={{ color: selected ? theme.accent : theme.fgMuted, fontSize: 14, flex: 1 }}>{CATEGORIES[category]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: 1, paddingBottom: 20, marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "700" },
  compactTitle: { fontSize: 16, fontWeight: "800" },
  filter: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 12 },
  linkRow: { flexDirection: "row", gap: 16, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.sm, borderWidth: 1, padding: 12, marginBottom: 8 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  actions: { marginTop: 12 },
});
