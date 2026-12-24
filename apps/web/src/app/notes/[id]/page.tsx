"use client";

import { NoteDetail } from "@/components/notes/NoteDetail";
import { NoteRoute } from "@/components/notes/NoteRoute";

export default function NotePage() {
  return <NoteRoute view="note">{(note, user) => <NoteDetail uid={user.uid} note={note} />}</NoteRoute>;
}
