"use client";

import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import type { ReactNode } from "react";
import type { Note } from "@random-knowledge/shared/notes";
import { NotesPane } from "@/components/notes/NotesPane";
import { LoadState } from "@/components/share/PageFrame";
import { useAuth } from "@/lib/auth-context";
import { getNote } from "@/lib/notes-firestore";
import { useLoad } from "@/lib/useLoad";

type Render = (note: Note, user: User) => ReactNode;

function LoadedNote({ user, id, view, children }: { user: User; id: string; view: string; children: Render }) {
  const state = useLoad(`${view}-${user.uid}-${id}`, async () => {
    const note = await getNote(user.uid, id);
    return note && !note.deleted_at ? note : null;
  });
  return <LoadState state={state} notFound="That note isn't in your notes.">{(note) => children(note, user)}</LoadState>;
}

/** A page about the note named in the URL; `view` keeps each page's load separate. */
export function NoteRoute({ view, children }: { view: string; children: Render }) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  return (
    <NotesPane>{user && <LoadedNote user={user} id={id} view={view}>{children}</LoadedNote>}</NotesPane>
  );
}
