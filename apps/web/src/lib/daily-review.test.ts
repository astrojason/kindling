import { describe, expect, it } from "vitest";
import { DAILY_REVIEW_LIMIT, dailyReview } from "@random-knowledge/shared/daily-review";
import type { Note } from "@random-knowledge/shared/notes";
import { addDays } from "@random-knowledge/shared/srs";
import type { ReviewCard } from "@random-knowledge/shared/types";

const TODAY = "2026-12-05";
const TZ = "UTC";
const NOW = new Date(`${TODAY}T12:00:00Z`);
const ago = (days: number) => addDays(TODAY, -days);
const stamp = (date: string) => ({ toDate: () => new Date(`${date}T08:00:00Z`) }) as unknown as Note["created_at"];

function card(id: string, over: Partial<ReviewCard> = {}): ReviewCard {
  return { id, lessonDate: ago(20), lessonTitle: "T", category: "nature", question: "Q", options: ["a", "b"], correctIndex: 0, explanation: "E", box: 1, due: ago(2), ...over };
}

function note(id: string, over: Partial<Note> = {}): Note {
  return { id, title: id, tag: "t", source_url: null, what_it_said: "", why_it_matters: "", application: "", created_at: stamp(ago(20)), next_review_at: stamp(ago(2)), last_reviewed_at: null, interval_days: 1, easiness_factor: 2.5, session_count: 0, last_rating: null, deleted_at: null, ...over };
}

const pick = (cards: ReviewCard[], notes: Note[] = []) => dailyReview({ cards, notes, now: NOW, timeZone: TZ });
const ids = (r: ReturnType<typeof dailyReview>) => [...r.cards, ...r.notes].map((x) => x.id);
const backlog = (n: number) => Array.from({ length: n }, (_, i) => card(`c${i}`, { lessonDate: ago(40 + i) }));

describe("dailyReview", () => {
  it("offers at most five of a large backlog, cards and notes together", () => {
    const result = pick(backlog(20), [note("n1"), note("n2"), note("n3")]);
    expect(DAILY_REVIEW_LIMIT).toBe(5);
    expect(result.cards.length + result.notes.length).toBe(5);
    expect(result.limitReached).toBe(false);
  });

  it("shares the five between notes and cards, so a card backlog can't crowd notes out", () => {
    const cards = [1, 3, 7, 14, 30].map((n) => card(`c${n}`, { lessonDate: ago(n), due: TODAY }));
    const result = pick(cards, [note("n1"), note("n2"), note("n3")]);
    expect([result.notes.length, result.cards.length]).toEqual([3, 2]);
  });

  it("gives one kind the slots the other can't fill", () => {
    const result = pick(backlog(20), [note("n1")]);
    expect([result.notes.length, result.cards.length]).toEqual([1, 4]);
  });

  it("keeps the shares even across the day, counting what was already reviewed", () => {
    const reviewed = ["d1", "d2"].map((id) => note(id, { last_reviewed_at: stamp(TODAY), next_review_at: stamp(addDays(TODAY, 6)) }));
    const result = pick(backlog(20), [...reviewed, note("n1"), note("n2")]);
    expect([result.notes.length, result.cards.length]).toEqual([1, 2]);
  });

  it("counts what was already reviewed today against the five", () => {
    const done = [card("d1", { reviewedOn: TODAY, due: addDays(TODAY, 3) }), card("d2", { reviewedOn: TODAY, due: addDays(TODAY, 3) })];
    const reviewedNote = note("dn", { last_reviewed_at: stamp(TODAY), next_review_at: stamp(addDays(TODAY, 6)) });
    const result = pick([...done, ...backlog(20)], [reviewedNote]);
    expect(result.cards.length + result.notes.length).toBe(2);
  });

  it("offers nothing once five have been reviewed today, and starts again tomorrow", () => {
    const done = Array.from({ length: 5 }, (_, i) => card(`d${i}`, { reviewedOn: TODAY, due: addDays(TODAY, 3) }));
    const cards = [...done, ...backlog(20)];
    expect(pick(cards, [note("n1")])).toMatchObject({ cards: [], notes: [], limitReached: true });
    expect(ids(dailyReview({ cards, notes: [], now: new Date(`${addDays(TODAY, 1)}T12:00:00Z`), timeZone: TZ }))).toHaveLength(5);
  });

  it("judges today in the given time zone", () => {
    const reviewed = note("dn", { last_reviewed_at: { toDate: () => new Date("2026-12-06T03:00:00Z") } as Note["created_at"], next_review_at: stamp(addDays(TODAY, 6)) });
    const result = dailyReview({ cards: backlog(20), notes: [reviewed], now: new Date("2026-12-06T04:00:00Z"), timeZone: "America/Los_Angeles" });
    expect(result.cards).toHaveLength(4);
  });

  it("never offers anything that is not due", () => {
    expect(ids(pick([card("later", { due: addDays(TODAY, 1) })], [note("n", { next_review_at: stamp(addDays(TODAY, 1)) })]))).toEqual([]);
  });

  it("takes turns between material learned n days back and the most overdue of the rest", () => {
    const nBack = [1, 3, 7, 14].map((n) => card(`back${n}`, { lessonDate: ago(n), due: TODAY }));
    const overdue = [30, 20, 10].map((n) => card(`late${n}`, { lessonDate: ago(41 + n), due: ago(n) }));
    expect(pick([...overdue, ...nBack]).cards.map((c) => c.id)).toEqual(["back1", "late30", "back3", "late20", "back7"]);
  });

  it("ranks overdue material by how late it is for its interval", () => {
    const young = card("young", { lessonDate: ago(50), box: 1, due: ago(4) });
    const old = card("old", { lessonDate: ago(90), box: 6, due: ago(10) });
    expect(pick([old, young]).cards.map((c) => c.id)).toEqual(["young", "old"]);
  });

  it("spreads the five across different lessons before repeating one", () => {
    const same = [0, 1, 2, 3, 4].map((i) => card(`a${i}`, { lessonDate: ago(50), due: ago(30) }));
    const others = [card("b", { lessonDate: ago(51) }), card("c", { lessonDate: ago(52) })];
    expect(pick([...same, ...others]).cards.map((c) => c.id)).toEqual(["a0", "b", "c", "a1", "a2"]);
  });
});
