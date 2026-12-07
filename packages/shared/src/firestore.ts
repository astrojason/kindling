import type { Firestore } from "firebase/firestore";
import { DEFAULT_WPM } from "./rsvp";
import { collection, deleteDoc, doc, getDoc, getDocs, increment, limit, orderBy, query, runTransaction, setDoc, startAfter, updateDoc } from "firebase/firestore";
import { CATEGORY_KEYS, defaultWeights, type CategoryKey, type Weights } from "./categories";
import type { AccessRequest } from "./auth-guard";
import { todayStr } from "./date";
import { fromFirestoreLesson, toFirestoreLesson } from "./lesson-storage";
import type { CronRunLogEntry, DailyProgress, GenerationLogEntry, HistoryEntry, Lesson, PushToken, ReviewCard, SharedLesson, StashEntry, StatsData, StreakData } from "./types";
import { baseDate } from "./lesson-plan";
import { newReviewCards } from "./srs";
import { DEFAULT_STATS } from "./xp";
import { advanceStreak } from "./streak";

const DEFAULT_STREAK: StreakData = { streak: 0, longest: 0, lastDate: null };

/**
 * Binds every Firestore helper to a specific `db` instance so each app
 * (web, mobile) can initialize Firebase its own way while sharing this
 * read/write logic.
 */
export function createFirestoreApi(db: Firestore) {
  async function getStreak(uid: string): Promise<StreakData> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "streak"));
    return snap.exists() ? (snap.data() as StreakData) : DEFAULT_STREAK;
  }

  async function getWeights(uid: string): Promise<Weights> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "weights"));
    // Older accounts retain their preferences and get normal weights for new categories.
    return { ...defaultWeights(), ...(snap.exists() ? (snap.data() as Partial<Weights>) : {}) };
  }

  async function setWeights(uid: string, weights: Weights): Promise<void> {
    await setDoc(doc(db, "users", uid, "meta", "weights"), weights);
  }

  /** Registers (or refreshes) the device that should get a badge-only push when today's lesson is ready. */
  async function setPushToken(uid: string, token: string, platform: PushToken["platform"]): Promise<void> {
    const data: PushToken = { token, platform, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, "users", uid, "meta", "pushToken"), data);
  }

  /** Whether the reader wants a short guess-first quiz before each lesson. Off until they turn it on. */
  async function getPreReviewEnabled(uid: string): Promise<boolean> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "settings"));
    return snap.exists() && snap.data().preReview === true;
  }

  async function setPreReviewEnabled(uid: string, enabled: boolean): Promise<void> {
    await setDoc(doc(db, "users", uid, "meta", "settings"), { preReview: enabled }, { merge: true });
  }

  /** The speed the speed reader starts at, in words per minute. */
  async function getSpeedReadWpm(uid: string): Promise<number> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "settings"));
    return (snap.exists() ? (snap.data().speedReadWpm as number | undefined) : undefined) ?? DEFAULT_WPM;
  }

  async function setSpeedReadWpm(uid: string, wpm: number): Promise<void> {
    await setDoc(doc(db, "users", uid, "meta", "settings"), { speedReadWpm: wpm }, { merge: true });
  }

  /** Points, learning time per day and the daily goal. New users start at zero with the default goal. */
  async function getStats(uid: string): Promise<StatsData> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "stats"));
    if (!snap.exists()) return DEFAULT_STATS;
    const data = snap.data() as Partial<StatsData>;
    return { xp: data.xp ?? 0, goalMinutes: data.goalMinutes ?? DEFAULT_STATS.goalMinutes, seconds: data.seconds ?? {} };
  }

  /** Adds points and seconds of learning time to `date` with atomic increments, so two tabs never overwrite each other. */
  async function addStats(uid: string, date: string, add: { xp?: number; seconds?: number }): Promise<void> {
    await setDoc(
      doc(db, "users", uid, "meta", "stats"),
      { xp: increment(add.xp ?? 0), seconds: { [date]: increment(add.seconds ?? 0) } },
      { merge: true },
    );
  }

  async function setGoalMinutes(uid: string, minutes: number): Promise<void> {
    await setDoc(doc(db, "users", uid, "meta", "stats"), { goalMinutes: minutes }, { merge: true });
  }

  /** Marks today's bonus game as played so its points are only awarded once. */
  async function markGamePlayed(uid: string, date: string): Promise<void> {
    await setDoc(doc(db, "users", uid, "progress", date), { gamePlayed: true }, { merge: true });
  }

  async function getReviewCards(uid: string): Promise<ReviewCard[]> {
    const snap = await getDocs(collection(db, "users", uid, "reviewCards"));
    return snap.docs.map((d) => d.data() as ReviewCard);
  }

  /** Schedules a finished lesson's quiz questions for review, leaving cards that already exist (and their progress) alone. */
  async function addReviewCards(uid: string, lesson: Lesson, lessonDate: string): Promise<void> {
    for (const card of newReviewCards(lesson, lessonDate)) {
      const ref = doc(db, "users", uid, "reviewCards", card.id);
      if (!(await getDoc(ref)).exists()) await setDoc(ref, card);
    }
  }

  async function saveReviewCard(uid: string, card: ReviewCard): Promise<void> {
    await setDoc(doc(db, "users", uid, "reviewCards", card.id), card);
  }

  async function getSelectedCategories(uid: string): Promise<CategoryKey[] | null> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "categories"));
    const saved: unknown = snap.exists() ? snap.data().selected : null;
    if (!Array.isArray(saved)) return null;
    const selected = CATEGORY_KEYS.filter((key) => saved.includes(key));
    return selected.length ? selected : null;
  }

  async function setSelectedCategories(uid: string, categories: CategoryKey[]): Promise<void> {
    const selected = CATEGORY_KEYS.filter((key) => categories.includes(key));
    if (!selected.length) throw new Error("Choose at least one category.");
    await setDoc(doc(db, "users", uid, "meta", "categories"), { selected });
  }

  async function getHistory(uid: string): Promise<HistoryEntry[]> {
    const snap = await getDoc(doc(db, "users", uid, "meta", "history"));
    return snap.exists() ? (snap.data().entries as HistoryEntry[]) : [];
  }

  async function appendHistory(
    uid: string,
    entry: HistoryEntry,
    existing: HistoryEntry[]
  ): Promise<HistoryEntry[]> {
    const next = [...existing, entry].slice(-60);
    await setDoc(doc(db, "users", uid, "meta", "history"), { entries: next });
    return next;
  }

  async function getLesson(uid: string, date: string): Promise<Lesson | null> {
    const snap = await getDoc(doc(db, "users", uid, "lessons", date));
    return snap.exists() ? fromFirestoreLesson(snap.data() as Parameters<typeof fromFirestoreLesson>[0]) : null;
  }

  async function setLesson(uid: string, date: string, lesson: Lesson): Promise<void> {
    await setDoc(doc(db, "users", uid, "lessons", date), toFirestoreLesson(lesson));
  }

  async function getProgress(uid: string, date: string): Promise<DailyProgress | null> {
    const snap = await getDoc(doc(db, "users", uid, "progress", date));
    return snap.exists() ? (snap.data() as DailyProgress) : null;
  }

  /** Saves a completed quiz and its streak together, once per lesson across tabs/retries. `date` is the lesson key (a plain date, or `date~2` for a later lesson of the day); the streak counts the day it falls on. */
  async function completeDailyLesson(uid: string, date: string, progress: DailyProgress): Promise<{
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
  }

  /** Upserts the caller's own accessRequests/{uid} doc; throttled to one write per calendar day. */
  async function recordAccessRequest(user: {
    uid: string;
    email: string | null;
    displayName: string | null;
  }): Promise<void> {
    const ref = doc(db, "accessRequests", user.uid);
    const snap = await getDoc(ref);
    const today = todayStr();
    if (!snap.exists()) {
      const request: AccessRequest = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        status: "pending",
        firstSeenAt: today,
        lastSeenAt: today,
      };
      await setDoc(ref, request);
      return;
    }
    const existing = snap.data() as AccessRequest;
    if (existing.lastSeenAt === today) return;
    await updateDoc(ref, { lastSeenAt: today, email: user.email, displayName: user.displayName });
  }

  async function getAccessRequest(uid: string): Promise<AccessRequest | null> {
    const snap = await getDoc(doc(db, "accessRequests", uid));
    return snap.exists() ? (snap.data() as AccessRequest) : null;
  }

  /** Superadmin-only (enforced by firestore.rules): lists every access request. */
  async function listAccessRequests(): Promise<AccessRequest[]> {
    const snap = await getDocs(collection(db, "accessRequests"));
    return snap.docs.map((d) => d.data() as AccessRequest);
  }

  /** Superadmin-only (enforced by firestore.rules). */
  async function grantAccess(uid: string, grantedBy: string): Promise<void> {
    await updateDoc(doc(db, "accessRequests", uid), {
      status: "granted",
      grantedAt: todayStr(),
      grantedBy,
    });
  }

  /** Superadmin-only (enforced by firestore.rules). Off pauses nightly and on-demand generation: the user keeps seeing their last lesson. */
  async function setAutoGeneration(uid: string, enabled: boolean): Promise<void> {
    await updateDoc(doc(db, "accessRequests", uid), { autoGeneration: enabled });
  }

  /** Superadmin-only (enforced by firestore.rules). */
  async function revokeAccess(uid: string): Promise<void> {
    await updateDoc(doc(db, "accessRequests", uid), {
      status: "revoked",
      revokedAt: todayStr(),
    });
  }

  /** Newest first; `after` is the `createdAt` of the last entry of the previous page. */
  async function listNewestFirst<T>(name: string, max: number, after: string | null): Promise<T[]> {
    const cursor = after ? [startAfter(after)] : [];
    const snap = await getDocs(query(collection(db, name), orderBy("createdAt", "desc"), ...cursor, limit(max)));
    return snap.docs.map((d) => d.data() as T);
  }

  /** Superadmin-only (enforced by firestore.rules). Most recent generations first, one page at a time. */
  async function listGenerationLog(max = 50, after: string | null = null): Promise<GenerationLogEntry[]> {
    return listNewestFirst<GenerationLogEntry>("generationLog", max, after);
  }

  /** Superadmin-only (enforced by firestore.rules). Most recent cron runs first, one page at a time. */
  async function listCronRunLog(max = 50, after: string | null = null): Promise<CronRunLogEntry[]> {
    return listNewestFirst<CronRunLogEntry>("cronRunLog", max, after);
  }

  /** Snapshots a lesson to shares/{id} (once per lesson date) and returns the id used in its share link. */
  async function createShare(
    owner: { uid: string; displayName: string | null },
    date: string,
    lesson: Lesson
  ): Promise<string> {
    const pointerRef = doc(db, "users", owner.uid, "shares", date);
    const pointer = await getDoc(pointerRef);
    if (pointer.exists()) return pointer.data().shareId as string;

    const shareRef = doc(collection(db, "shares"));
    await setDoc(doc(db, "shares", shareRef.id), {
      ownerUid: owner.uid,
      ownerName: owner.displayName,
      date,
      title: lesson.title,
      category: lesson.category,
      createdAt: new Date().toISOString(),
      lesson: toFirestoreLesson(lesson),
    });
    await setDoc(pointerRef, { shareId: shareRef.id });
    return shareRef.id;
  }

  /** Readable only by accounts with app access (enforced by firestore.rules). */
  async function getShare(id: string): Promise<SharedLesson | null> {
    const snap = await getDoc(doc(db, "shares", id));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<SharedLesson, "id" | "lesson"> & { lesson: Parameters<typeof fromFirestoreLesson>[0] };
    return {
      id,
      ownerName: data.ownerName,
      title: data.title,
      category: data.category,
      createdAt: data.createdAt,
      lesson: fromFirestoreLesson(data.lesson),
    };
  }

  /** Saves a copy of a shared lesson so it stays readable even if the share is later removed. */
  async function addToStash(uid: string, share: SharedLesson): Promise<void> {
    await setDoc(doc(db, "users", uid, "stash", share.id), {
      savedAt: new Date().toISOString(),
      sharedBy: share.ownerName,
      title: share.title,
      category: share.category,
      lesson: toFirestoreLesson(share.lesson),
    });
  }

  function toStashEntry(id: string, data: Record<string, unknown>): StashEntry {
    return {
      id,
      savedAt: data.savedAt as string,
      sharedBy: (data.sharedBy as string | null) ?? null,
      title: data.title as string,
      category: data.category as StashEntry["category"],
      lesson: fromFirestoreLesson(data.lesson as Parameters<typeof fromFirestoreLesson>[0]),
    };
  }

  async function getStashEntry(uid: string, id: string): Promise<StashEntry | null> {
    const snap = await getDoc(doc(db, "users", uid, "stash", id));
    return snap.exists() ? toStashEntry(id, snap.data()) : null;
  }

  /** Newest saved first. */
  async function getStash(uid: string): Promise<StashEntry[]> {
    const snap = await getDocs(collection(db, "users", uid, "stash"));
    return snap.docs.map((d) => toStashEntry(d.id, d.data())).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }

  async function removeFromStash(uid: string, id: string): Promise<void> {
    await deleteDoc(doc(db, "users", uid, "stash", id));
  }

  /** Deletes every document under users/{uid} — streak, weights, history, lessons, progress, stash, share pointers (the shares/ snapshots friends already opened stay). */
  async function resetAllUserData(uid: string): Promise<void> {
    const metaDocs = ["streak", "weights", "history", "categories", "stats"].map((id) => doc(db, "users", uid, "meta", id));
    const [lessonDocs, progressDocs, stashDocs, shareDocs, cardDocs] = await Promise.all(
      ["lessons", "progress", "stash", "shares", "reviewCards"].map((name) => getDocs(collection(db, "users", uid, name)))
    );
    await Promise.all([
      ...metaDocs.map((d) => deleteDoc(d)),
      ...[lessonDocs, progressDocs, stashDocs, shareDocs, cardDocs].flatMap((snap) => snap.docs.map((d) => deleteDoc(d.ref))),
    ]);
  }

  /**
   * Deletes everything stored about a user: the shares/ snapshots they created (not just the pointers to
   * them), all of users/{uid}, and their access request last, so a failure part-way can be retried.
   */
  async function deleteAccountData(uid: string): Promise<void> {
    const pointers = await getDocs(collection(db, "users", uid, "shares"));
    await Promise.all(pointers.docs.map((d) => deleteDoc(doc(db, "shares", d.data().shareId as string))));
    await resetAllUserData(uid);
    await deleteDoc(doc(db, "users", uid, "meta", "pushToken"));
    await deleteDoc(doc(db, "users", uid, "meta", "settings"));
    await deleteDoc(doc(db, "accessRequests", uid));
  }

  return {
    getStreak,
    getWeights,
    setWeights,
    setPushToken,
    getPreReviewEnabled,
    setPreReviewEnabled,
    getSpeedReadWpm,
    setSpeedReadWpm,
    getStats,
    addStats,
    setGoalMinutes,
    markGamePlayed,
    getReviewCards,
    addReviewCards,
    saveReviewCard,
    getSelectedCategories,
    setSelectedCategories,
    getHistory,
    appendHistory,
    getLesson,
    setLesson,
    getProgress,
    completeDailyLesson,
    recordAccessRequest,
    getAccessRequest,
    listAccessRequests,
    grantAccess,
    revokeAccess,
    setAutoGeneration,
    listGenerationLog,
    listCronRunLog,
    createShare,
    getShare,
    addToStash,
    getStashEntry,
    getStash,
    removeFromStash,
    resetAllUserData,
    deleteAccountData,
  };
}

export type FirestoreApi = ReturnType<typeof createFirestoreApi>;
