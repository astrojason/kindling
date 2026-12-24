/** A note's three written fields, in the order they are read. */
export const NOTE_SECTIONS = [
  { field: "what_it_said", title: "What did it say?" },
  { field: "why_it_matters", title: "Why does it matter?" },
  { field: "application", title: "How would you explain it?" },
] as const;
