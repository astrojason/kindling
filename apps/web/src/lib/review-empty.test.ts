import { describe, expect, it } from "vitest";
import { reviewEmptyMessage } from "./review-empty";

describe("reviewEmptyMessage", () => {
  it("says today's reviews are done once the daily limit is reached", () => {
    expect(reviewEmptyMessage({ totalCards: 20, dueCards: 0, totalNotes: 0, dueNotes: 0, limitReached: true })).toBe("You've done today's reviews. Come back tomorrow.");
  });

  it("says nothing when anything is due", () => {
    expect(reviewEmptyMessage({ totalCards: 5, dueCards: 1, totalNotes: 3, dueNotes: 0, limitReached: false })).toBeNull();
    expect(reviewEmptyMessage({ totalCards: 0, dueCards: 0, totalNotes: 3, dueNotes: 2, limitReached: false })).toBeNull();
  });

  it("invites a first lesson or note when the user has neither cards nor notes", () => {
    expect(reviewEmptyMessage({ totalCards: 0, dueCards: 0, totalNotes: 0, dueNotes: 0, limitReached: false })).toBe("Finish a lesson and its quiz, or capture a note, to unlock reviews.");
  });

  it("says to come back later when there are cards or notes but none are due", () => {
    expect(reviewEmptyMessage({ totalCards: 4, dueCards: 0, totalNotes: 0, dueNotes: 0, limitReached: false })).toBe("Nothing is due right now. Come back later.");
    expect(reviewEmptyMessage({ totalCards: 0, dueCards: 0, totalNotes: 2, dueNotes: 0, limitReached: false })).toBe("Nothing is due right now. Come back later.");
  });
});
