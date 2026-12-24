import type { Firestore } from "firebase/firestore";
import { DEFAULT_WPM } from "../rsvp";
import { doc, getDoc, increment, setDoc } from "firebase/firestore";
import { CATEGORY_KEYS, defaultWeights, type CategoryKey, type Weights } from "../categories";
import type { PushToken, StatsData, StreakData } from "../types";
import { DEFAULT_STATS } from "../xp";

const DEFAULT_STREAK: StreakData = { streak: 0, longest: 0, lastDate: null };

export function createProfileApi(db: Firestore) {
  const api = {
    async getStreak(uid: string): Promise<StreakData> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "streak"));
      return snap.exists() ? (snap.data() as StreakData) : DEFAULT_STREAK;
    },

    async getWeights(uid: string): Promise<Weights> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "weights"));
      // Older accounts retain their preferences and get normal weights for new categories.
      return { ...defaultWeights(), ...(snap.exists() ? (snap.data() as Partial<Weights>) : {}) };
    },

    async setWeights(uid: string, weights: Weights): Promise<void> {
      await setDoc(doc(db, "users", uid, "meta", "weights"), weights);
    },

    /** Registers (or refreshes) the device that should get a badge-only push when today's lesson is ready. */
    async setPushToken(uid: string, token: string, platform: PushToken["platform"]): Promise<void> {
      const data: PushToken = { token, platform, updatedAt: new Date().toISOString() };
      await setDoc(doc(db, "users", uid, "meta", "pushToken"), data);
    },

    /** Whether the reader wants a short guess-first quiz before each lesson. Off until they turn it on. */
    async getPreReviewEnabled(uid: string): Promise<boolean> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "settings"));
      return snap.exists() && snap.data().preReview === true;
    },

    async setPreReviewEnabled(uid: string, enabled: boolean): Promise<void> {
      await setDoc(doc(db, "users", uid, "meta", "settings"), { preReview: enabled }, { merge: true });
    },

    /** The speed the speed reader starts at, in words per minute. */
    async getSpeedReadWpm(uid: string): Promise<number> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "settings"));
      return (snap.exists() ? (snap.data().speedReadWpm as number | undefined) : undefined) ?? DEFAULT_WPM;
    },

    async setSpeedReadWpm(uid: string, wpm: number): Promise<void> {
      await setDoc(doc(db, "users", uid, "meta", "settings"), { speedReadWpm: wpm }, { merge: true });
    },

    /** Points, learning time per day and the daily goal. New users start at zero with the default goal. */
    async getStats(uid: string): Promise<StatsData> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "stats"));
      if (!snap.exists()) return DEFAULT_STATS;
      const data = snap.data() as Partial<StatsData>;
      return { xp: data.xp ?? 0, goalMinutes: data.goalMinutes ?? DEFAULT_STATS.goalMinutes, seconds: data.seconds ?? {} };
    },

    /** Adds points and seconds of learning time to `date` with atomic increments, so two tabs never overwrite each other. */
    async addStats(uid: string, date: string, add: { xp?: number; seconds?: number }): Promise<void> {
      await setDoc(
        doc(db, "users", uid, "meta", "stats"),
        { xp: increment(add.xp ?? 0), seconds: { [date]: increment(add.seconds ?? 0) } },
        { merge: true },
      );
    },

    async setGoalMinutes(uid: string, minutes: number): Promise<void> {
      await setDoc(doc(db, "users", uid, "meta", "stats"), { goalMinutes: minutes }, { merge: true });
    },

    async getSelectedCategories(uid: string): Promise<CategoryKey[] | null> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "categories"));
      const saved: unknown = snap.exists() ? snap.data().selected : null;
      if (!Array.isArray(saved)) return null;
      const selected = CATEGORY_KEYS.filter((key) => saved.includes(key));
      return selected.length ? selected : null;
    },

    async setSelectedCategories(uid: string, categories: CategoryKey[]): Promise<void> {
      const selected = CATEGORY_KEYS.filter((key) => categories.includes(key));
      if (!selected.length) throw new Error("Choose at least one category.");
      await setDoc(doc(db, "users", uid, "meta", "categories"), { selected });
    },
  };
  return api;
}
