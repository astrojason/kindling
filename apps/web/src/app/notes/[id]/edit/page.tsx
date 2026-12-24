"use client";

import { EditNote } from "@/components/notes/EditNote";
import { NoteRoute } from "@/components/notes/NoteRoute";

export default function EditNoteRoute() {
  return <NoteRoute view="note-edit">{(note, user) => <EditNote uid={user.uid} note={note} />}</NoteRoute>;
}
