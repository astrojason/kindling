import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { requestJson } from "../../lib/api";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";

/** An article's categories as chips, each with a × that takes it off this article after a confirmation. Mirrors the web's ArticleCategories. */
export function ArticleCategories({ articleId, title, categories, getToken, onRemoved }: { articleId: number; title: string; categories: string[]; getToken: () => Promise<string>; onRemoved: (category: string, notice: string) => void }) {
  const theme = useTheme();
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(category: string) {
    setRemoving(category);
    setError(null);
    try {
      await requestJson("/api/discover/remove-category", await getToken(), { method: "POST", body: JSON.stringify({ articleId, name: category }) });
      onRemoved(category, `Took “${category}” off “${title}”.`);
    } catch (err) {
      console.error("Failed to take a category off an article", err);
      setError(`Could not remove “${category}”: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setRemoving(null);
    }
  }

  function confirm(category: string) {
    Alert.alert("Take this category off the article?", `“${title}” will no longer be in the category “${category}” in your articles library (articles.astrojason.com). The article and the category both stay.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove category", style: "destructive", onPress: () => void remove(category) },
    ]);
  }

  if (categories.length === 0) return null;
  return (
    <View>
      <View style={styles.chips}>
        {categories.map((category) => (
          <View key={category} style={[styles.chip, { borderColor: theme.border }]}>
            <Text style={{ color: theme.fgMuted, fontSize: 11, fontWeight: "700" }}>{category}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${category} from this article`} hitSlop={8} disabled={removing !== null} onPress={() => confirm(category)}>
              <Text style={{ color: theme.fgMuted, fontSize: 13, fontWeight: "800" }}>{removing === category ? "…" : "×"}</Text>
            </Pressable>
          </View>
        ))}
      </View>
      {removing && <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 4 }}>Removing “{removing}”…</Text>}
      {error && <ErrorBox message={error} />}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: radius.pill, paddingLeft: 10, paddingRight: 8, paddingVertical: 3 },
});
