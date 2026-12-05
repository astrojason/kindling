import { todayStr } from "./date";
import { baseDate } from "./lesson-plan";
import type { Note } from "./notes";
import { BOX_DAYS, dueCards } from "./srs";
import { dueNotes } from "./notes-view";
import type { ReviewCard } from "./types";

/** The most reviews asked for in one day, lesson cards and notes together. */
export const DAILY_REVIEW_LIMIT = 5;

/** Material learned exactly this many days back is brought up again first: the spaced-repetition ladder. */
export const N_BACK_DAYS: readonly number[] = BOX_DAYS.slice(1);

const DAY_MS = 86_400_000;

interface Candidate {
  id: string;
  /** The lesson or note it comes from, so one lesson's questions don't fill the whole day. */
  source: string;
  /** Days since it was learned, and whether that is one of `N_BACK_DAYS`. */
  age: number;
  nBack: boolean;
  /** How late it is relative to its own interval: a day late matters more at 1 day than at 60. */
  lateness: number;
  due: string;
  item: { card: ReviewCard } | { note: Note };
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

function candidate(id: string, source: string, learned: string, due: string, intervalDays: number, today: string, item: Candidate["item"]): Candidate {
  const age = daysBetween(learned, today);
  return { id, source, due, item, age, nBack: N_BACK_DAYS.includes(age), lateness: (daysBetween(due, today) + 1) / (intervalDays + 1) };
}

/** n-back material (nearest first) and the rest (latest first), taking turns so a backlog still shrinks. */
function rank(candidates: Candidate[]): Candidate[] {
  const byLateness = (a: Candidate, b: Candidate) => b.lateness - a.lateness || a.due.localeCompare(b.due) || a.id.localeCompare(b.id);
  const back = candidates.filter((c) => c.nBack).sort((a, b) => a.age - b.age || byLateness(a, b));
  const rest = candidates.filter((c) => !c.nBack).sort(byLateness);
  return Array.from({ length: Math.max(back.length, rest.length) }, (_, i) => [back[i], rest[i]]).flat().filter((c): c is Candidate => !!c);
}

/** Reorders so every source gets one turn before any source gets a second. */
function interleave(ranked: Candidate[]): Candidate[] {
  const seen = new Map<string, number>();
  return ranked
    .map((c) => {
      const turn = seen.get(c.source) ?? 0;
      seen.set(c.source, turn + 1);
      return { c, turn };
    })
    .sort((a, b) => a.turn - b.turn)
    .map(({ c }) => c);
}

/**
 * Today's reviews: at most `DAILY_REVIEW_LIMIT` of what is due, less whatever has already been reviewed today.
 * The rest stays due and competes again tomorrow.
 */
export function dailyReview({ cards, notes, now = new Date(), timeZone }: { cards: ReviewCard[]; notes: Note[]; now?: Date; timeZone?: string }): { cards: ReviewCard[]; notes: Note[]; limitReached: boolean } {
  const day = (date: Date) => todayStr(timeZone, date);
  const today = day(now);
  const done = cards.filter((c) => c.reviewedOn === today).length + notes.filter((n) => n.last_reviewed_at && day(n.last_reviewed_at.toDate()) === today).length;
  const slots = Math.max(DAILY_REVIEW_LIMIT - done, 0);

  const candidates = [
    ...dueCards(cards, today).map((card) => candidate(card.id, `lesson:${card.lessonDate}`, baseDate(card.lessonDate), card.due, BOX_DAYS[card.box], today, { card })),
    ...dueNotes(notes, now).map((note) => candidate(note.id, `note:${note.id}`, day(note.created_at.toDate()), day(note.next_review_at.toDate()), note.interval_days, today, { note })),
  ];
  const chosen = interleave(rank(candidates)).slice(0, slots);

  return {
    cards: chosen.flatMap((c) => ("card" in c.item ? [c.item.card] : [])),
    notes: chosen.flatMap((c) => ("note" in c.item ? [c.item.note] : [])),
    limitReached: slots === 0,
  };
}
