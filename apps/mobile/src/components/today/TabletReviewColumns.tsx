import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import type { Note } from "@random-knowledge/shared/notes";
import { dueDateLabel, dueLabel } from "@random-knowledge/shared/notes-view";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";

function NoteRow({ note, due, onOpen }: { note: Note; due: boolean; onOpen: (id: string) => void }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={() => onOpen(note.id)} style={[styles.noteRow, { borderColor: theme.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.accent, fontSize: 11, fontWeight: "900", letterSpacing: 0.5 }}>{note.tag.toUpperCase()}</Text>
        <Text numberOfLines={1} style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "700" }}>{note.title}</Text>
      </View>
      <Text style={{ color: due ? theme.rust : theme.fgMuted, fontSize: 12 }}>{(due ? dueLabel : dueDateLabel)(note.next_review_at)}</Text>
    </Pressable>
  );
}

export function TabletReviewColumns({ reviewCount, reviewHint, due, upcoming, notesError, onOpenReview, onOpenNote }: { reviewCount: number | null; reviewHint: string; due: Note[]; upcoming: Note[]; notesError: string | null; onOpenReview: () => void; onOpenNote: (id: string) => void }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const portrait = width < height;
  return (
    <View style={[styles.columns, portrait && styles.columnsPortrait]}>
      {/* In portrait there is only room for two columns: review and the notes to recall stack in the first, and coming up fills the second. */}
      <View style={portrait ? styles.stackColumn : styles.contents}>
        <View style={[styles.column, { borderColor: theme.border }, portrait && { borderRightWidth: 0, borderBottomWidth: 1 }]}>
          <Text style={[styles.label, { color: theme.fgMuted }]}>REVIEW</Text>
          {reviewCount === null ? <Text style={{ color: theme.fgMuted }}>Loading…</Text> : (
            <View style={[styles.row, { alignItems: "baseline", gap: 10 }]}>
              <Text style={{ color: theme.fgStrong, fontSize: 40, fontWeight: "900" }}>{reviewCount}</Text>
              <Text style={{ color: theme.fgMuted, fontSize: 15, flexShrink: 1 }}>{reviewHint}</Text>
            </View>
          )}
          {reviewCount ? (
            <Pressable accessibilityRole="button" onPress={onOpenReview} style={[styles.reviewButton, { backgroundColor: theme.accent }]}>
              <Text style={{ color: theme.accentFg, fontSize: 14, fontWeight: "800" }}>Start review</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={[styles.column, { borderColor: theme.border }, portrait && { borderRightWidth: 0 }]}>
          <Text style={[styles.label, { color: theme.fgMuted }]}>{due.length} {due.length === 1 ? "NOTE" : "NOTES"} TO RECALL</Text>
          {notesError && <ErrorBox message={`Could not load your notes for review: ${notesError}`} />}
          {due.map((n) => <NoteRow key={n.id} note={n} due onOpen={onOpenNote} />)}
        </View>
      </View>
      <View style={[styles.column, { borderColor: theme.border, borderRightWidth: 0 }, portrait && { borderLeftWidth: 1 }]}>
        <Text style={[styles.label, { color: theme.fgMuted }]}>COMING UP FOR REVIEW</Text>
        {upcoming.map((n) => <NoteRow key={n.id} note={n} due={false} onOpen={onOpenNote} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", alignItems: "flex-start" },
  columnsPortrait: { alignItems: "stretch" },
  stackColumn: { flex: 1 },
  contents: { flex: 2, flexDirection: "row" },
  column: { flex: 1, borderRightWidth: 1, paddingHorizontal: 32, paddingVertical: 26, gap: 10 },
  label: { fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  row: { flexDirection: "row", alignItems: "center" },
  reviewButton: { alignSelf: "flex-start", borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 20 },
  noteRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
});
