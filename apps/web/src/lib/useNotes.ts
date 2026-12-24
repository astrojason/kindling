"use client";

import { useNotes as useSharedNotes } from "@random-knowledge/shared/hooks/use-notes";
import { subscribeToNotes } from "@/lib/notes-firestore";

export const useNotes = (uid: string) => useSharedNotes(subscribeToNotes, uid);
