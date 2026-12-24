"use client";

import { AccessGate } from "@/components/AccessGate";
import { LoadingView } from "@/components/lesson/LoadingView";
import { ReviewColumns } from "@/components/review/ReviewColumns";
import { LoadState, PageFrame } from "@/components/share/PageFrame";
import { useAuth } from "@/lib/auth-context";
import { useNotes } from "@/lib/useNotes";
import { useProgressData } from "@/lib/useProgressData";

function Review({ uid }: { uid: string }) {
  const state = useProgressData(uid);
  const { notes, error: notesError } = useNotes(uid);
  return (
    <LoadState state={state} notFound="Could not load your review cards.">
      {({ cards }) => {
        // Today's picks depend on the notes too, so wait for them (or their failure) before choosing.
        if (!notes && !notesError) return <LoadingView text="Loading your reviews" />;
        return <ReviewColumns uid={uid} cards={cards} notes={notes ?? []} notesError={notesError} />;
      }}
    </LoadState>
  );
}

export default function ReviewPage() {
  const { user } = useAuth();
  return (
    <AccessGate>
      <PageFrame panels title="Review">{user && <Review uid={user.uid} />}</PageFrame>
    </AccessGate>
  );
}
