import type { User } from "firebase/auth";
import { useState } from "react";
import { CATEGORY_KEYS, defaultWeights, type CategoryKey, type Weights } from "../categories";
import type { LessonStore } from "./types";

/** The reader's topics and how often each should come up. */
export function usePreferences(store: LessonStore, user: User | null) {
  const [weights, setWeights] = useState<Weights>(defaultWeights());
  const [selectedCategories, setSelectedCategories] = useState<CategoryKey[]>(CATEGORY_KEYS);

  /** Throws when saving fails (and keeps the old weight) so the results screen can show the error. */
  async function adjustWeight(category: CategoryKey, delta: number) {
    if (!user) throw new Error("Sign in to save your preference.");
    const next = { ...weights, [category]: Math.min(Math.max((weights[category] || 10) + delta, 2), 40) };
    try {
      await store.setWeights(user.uid, next);
    } catch (err) {
      console.error("Failed to save weight adjustment:", err);
      throw err;
    }
    setWeights(next);
  }

  async function persistCategories(categories: CategoryKey[]) {
    if (!user) throw new Error("Sign in to save your categories.");
    await store.setSelectedCategories(user.uid, categories);
    setSelectedCategories(categories);
  }

  return { weights, setWeights, selectedCategories, setSelectedCategories, adjustWeight, persistCategories };
}
