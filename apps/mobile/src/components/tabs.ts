import type { SFSymbol } from "expo-symbols";

export type Tab = "today" | "explore" | "notes" | "review" | "profile";

export const TABS: { key: Tab; label: string; icon: SFSymbol }[] = [
  { key: "today", label: "Today", icon: "sun.max.fill" },
  { key: "explore", label: "Explore", icon: "safari" },
  { key: "notes", label: "Notes", icon: "note.text" },
  { key: "review", label: "Review", icon: "rectangle.stack" },
  { key: "profile", label: "Profile", icon: "person.fill" },
];
