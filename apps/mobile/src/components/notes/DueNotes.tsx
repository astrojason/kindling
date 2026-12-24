import { Text, View } from "react-native";
import type { Note } from "@random-knowledge/shared/notes";
import { dueLabel } from "@random-knowledge/shared/notes-view";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { NoteRow } from "./NoteRow";

/** The notes picked for today's review, each opening the note; nothing at all when there are none. */
export function DueNotes({ due, error, onOpen }: { due: Note[]; error: string | null; onOpen: (id: string) => void }) {
  const theme = useTheme();
  if (error) return <ErrorBox message={error} />;
  if (due.length === 0) return null;

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800", marginBottom: 8 }}>{due.length} {due.length === 1 ? "note" : "notes"} to recall</Text>
      {due.map((n) => (
        <NoteRow key={n.id} note={n} onOpen={onOpen}>
          <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 3 }}>{dueLabel(n.next_review_at)}</Text>
        </NoteRow>
      ))}
    </View>
  );
}
