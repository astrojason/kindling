import type { Firestore } from "firebase/firestore";
import { collection, doc, getDoc, getDocs, runTransaction, setDoc } from "firebase/firestore";
import { fromFirestoreLesson, toFirestoreLesson } from "../lesson-storage";
import type { DailyProgress, HistoryEntry, Lesson, ReviewCard, StreakData } from "../types";
import { baseDate } from "../lesson-plan";
import { newReviewCards } from "../srs";
import { advanceStreak } from "../streak";

const DEFAULT_STREAK: StreakData = { streak: 0, longest: 0, lastDate: null };

export function createLessonApi(db: Firestore) {
  const api = {
    async getHistory(uid: string): Promise<HistoryEntry[]> {
      const snap = await getDoc(doc(db, "users", uid, "meta", "history"));
      return snap.exists() ? (snap.data().entries as HistoryEntry[]) : [];
    },

    async appendHistory(
      uid: string,
      entry: HistoryEntry,
      existing: HistoryEntry[]
    ): Promise<HistoryEntry[]> {
      const next = [...existing, entry].slice(-60);
      await setDoc(doc(db, "users", uid, "meta", "history"), { entries: next });
      return next;
    },

    async getLesson(uid: string, date: string): Promise<Lesson | null> {
      const snap = await getDoc(doc(db, "users", uid, "lessons", date));
      return snap.exists() ? fromFirestoreLesson(snap.data() as Parameters<typeof fromFirestoreLesson>[0]) : null;
    },

    async setLesson(uid: string, date: string, lesson: Lesson): Promise<void> {
      await setDoc(doc(db, "users", uid, "lessons", date), toFirestoreLesson(lesson));
    },

    async getProgress(uid: string, date: string): Promise<DailyProgress | null> {
      const snap = await getDoc(doc(db, "users", uid, "progress", date));
      return snap.exists() ? (snap.data() as DailyProgress) : null;
    },

    /** Saves a completed quiz and its streak together, once per lesson across tabs/retries. `date` is the lesson key (a plain date, or `date~2` for a later lesson of the day); the streak counts the day it falls on. */
    async completeDailyLesson(uid: string, date: string, progress: DailyProgress): Promise<{
      streak: StreakData;
      progress: DailyProgress;
    }> {
      if (!progress.done) throw new Error("Finish the quiz before updating your streak.");
      const streakRef = doc(db, "users", uid, "meta", "streak");
      const progressRef = doc(db, "users", uid, "progress", date);
      return runTransaction(db, async (transaction) => {
        const streakSnap = await transaction.get(streakRef);
        const progressSnap = await transaction.get(progressRef);
        const current = streakSnap.exists() ? streakSnap.data() as StreakData : DEFAULT_STREAK;
        const saved = progressSnap.exists() ? progressSnap.data() as DailyProgress : null;
        if (saved?.done) return { streak: current, progress: saved };
        const next = advanceStreak(current, baseDate(date));
        transaction.set(streakRef, next);
        transaction.set(progressRef, progress);
        return { streak: next, progress };
      });
    },

    /** Marks today's bonus game as played so its points are only awarded once. */
    async markGamePlayed(uid: string, date: string): Promise<void> {
      await setDoc(doc(db, "users", uid, "progress", date), { gamePlayed: true }, { merge: true });
    },

    async getReviewCards(uid: string): Promise<ReviewCard[]> {
      const snap = await getDocs(collection(db, "users", uid, "reviewCards"));
      return snap.docs.map((d) => d.data() as ReviewCard);
    },

    /** Schedules a finished lesson's quiz questions for review, leaving cards that already exist (and their progress) alone. */
    async addReviewCards(uid: string, lesson: Lesson, lessonDate: string): Promise<void> {
      for (const card of newReviewCards(lesson, lessonDate)) {
        const ref = doc(db, "users", uid, "reviewCards", card.id);
        if (!(await getDoc(ref)).exists()) await setDoc(ref, card);
      }
    },

    async saveReviewCard(uid: string, card: ReviewCard): Promise<void> {
      await setDoc(doc(db, "users", uid, "reviewCards", card.id), card);
    },
  };
  return api;
}
