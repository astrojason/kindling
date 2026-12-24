import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import type { Note } from "@random-knowledge/shared/notes";
import { radius, useTheme } from "../../lib/theme";

/** One note in a list: its tag and title over whatever the list says about it. */
export function NoteRow({ note, onOpen, children }: { note: Note; onOpen: (id: string) => void; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={() => onOpen(note.id)} style={[styles.row, { borderColor: theme.border }]}>
      <Text style={{ color: theme.accent, fontSize: 11, fontWeight: "800", letterSpacing: 0.5 }}>{note.tag.toUpperCase()}</Text>
      <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "700", marginTop: 2 }}>{note.title}</Text>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({ row: { borderWidth: 1, borderRadius: radius.sm, padding: 14, marginBottom: 10 } });
