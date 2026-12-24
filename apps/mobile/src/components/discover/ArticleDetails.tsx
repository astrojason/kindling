import { StyleSheet, Text, View } from "react-native";
import { radius, useTheme } from "../../lib/theme";

/** A suggested article's summary and keywords. */
export function ArticleDetails({ summary, keywords }: { summary: string | null | undefined; keywords: string[] }) {
  const theme = useTheme();
  return (
    <>
      {summary ? <Text style={{ color: theme.fg, fontSize: 14, marginTop: 8 }}>{summary}</Text> : null}
      {keywords.length > 0 && (
        <View style={styles.chips}>
          {keywords.map((k) => <Text key={k} style={[styles.chip, { backgroundColor: theme.accentSoft, color: theme.accent }]}>{k}</Text>)}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, fontSize: 11, fontWeight: "700", overflow: "hidden" },
});
