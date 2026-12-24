"use client";

import { QuizSession } from "@/components/notes/QuizSession";
import { NoteRoute } from "@/components/notes/NoteRoute";

export default function QuizSessionRoute() {
  return <NoteRoute view="note-session">{(note, user) => <QuizSession uid={user.uid} note={note} getToken={() => user.getIdToken()} />}</NoteRoute>;
}
