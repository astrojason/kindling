import { describe, expect, it, vi } from "vitest";
import { beforeEach } from "vitest";
import { card, lesson, today, user } from "./fixtures";
import { flush, render } from "./render";
import { Linking, Share } from "./stubs/react-native";

const store = vi.hoisted(() => ({ addStats: vi.fn(), markGamePlayed: vi.fn(), saveReviewCard: vi.fn(), createShare: vi.fn() }));
const auth = vi.hoisted(() => ({ value: { user: null as unknown } }));
vi.mock("../src/lib/firestore", () => store);
vi.mock("../src/lib/auth-context", () => ({ useAuth: () => auth.value }));
vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "https://app.example");

const { QuizView } = await import("../src/components/QuizView");
const { QuizReview } = await import("../src/components/QuizReview");
const { DeepLinks } = await import("../src/components/DeepLinks");
const { DoneView } = await import("../src/components/DoneView");
const { ReviewSession } = await import("../src/components/ReviewSession");
const { ShareLessonButton } = await import("../src/components/ShareLessonButton");
const { GameView } = await import("../src/components/games/GameView");
const { TrueFalseGame } = await import("../src/components/games/TrueFalseGame");
const { NextLessonPrompt } = await import("../src/components/NextLessonPrompt");
const { Button, Card } = await import("../src/components/ui");

beforeEach(() => {
  vi.clearAllMocks();
  auth.value = { user };
});

describe("quiz", () => {
  it("takes an answer, then explains it", async () => {
    const onSelect = vi.fn();
    const onNext = vi.fn();
    const view = await render(<QuizView lesson={lesson} quiz={{ qIndex: 0, correct: 0, selected: null, answers: [] }} onSelect={onSelect} onNext={onNext} />);
    await view.press("I don't remember");
    await view.press("Because");
    expect(onSelect.mock.calls).toEqual([[-1], [0]]);
    await view.rerender(<QuizView lesson={lesson} quiz={{ qIndex: 0, correct: 0, selected: -1, answers: [] }} onSelect={onSelect} onNext={onNext} />);
    expect(view.text()).toContain("that's honest");
    await view.press("Continue");
    expect(onNext).toHaveBeenCalledOnce();
  });

  it("reviews the answers given", async () => {
    const view = await render(<QuizReview lesson={lesson} answers={[-1]} />);
    expect(view.text()).toContain("You said you didn't remember.");
    expect(view.text()).toContain("It is so.");
  });
});

describe("after the lesson", () => {
  it("links out to read and watch more", async () => {
    const view = await render(<DeepLinks lesson={lesson} />);
    await view.press("Go deeper on Wikipedia");
    await view.press("Find a YouTube explainer");
    expect(Linking.openURL.mock.calls).toEqual([["https://en.wikipedia.org/w/index.php?search=Tide"], ["https://www.youtube.com/results?search_query=tides%20explained"]]);
    const none = await render(<DeepLinks lesson={{ ...lesson, wikiQuery: "", youtubeQuery: "" }} />);
    expect(none.text()).toBe("");
  });

  it("shows the score, points and a reward failure", async () => {
    const view = await render(<DoneView lesson={lesson} date={today} progress={{ done: true, correct: 1, total: 1, answers: [0] }} uid="u1" earnedXp={15} rewardError="Points were not saved" onMore={vi.fn()} onLess={vi.fn()} />);
    expect(view.text()).toContain("1 of 1 today");
    expect(view.text()).toContain("+15 points");
    expect(view.text()).toContain("Points were not saved");
    expect(view.text()).toContain("Your answers");
  });

  it("shares a link to the lesson, and says why it could not", async () => {
    store.createShare.mockResolvedValueOnce("abc").mockRejectedValueOnce(new Error("quota"));
    const view = await render(<ShareLessonButton lesson={lesson} date={today} />);
    await view.press("Share this lesson");
    expect(Share.share).toHaveBeenCalledWith(expect.objectContaining({ url: expect.stringContaining("abc") }));
    await view.press("Share this lesson");
    expect(view.text()).toContain("quota");
  });

  it("offers no share button to a signed-out reader", async () => {
    auth.value = { user: null };
    const view = await render(<ShareLessonButton lesson={lesson} date={today} />);
    expect(view.text()).toBe("");
  });

  it("points to the next lesson, or says it is on its way", async () => {
    const onOpen = vi.fn();
    const view = await render(<NextLessonPrompt plan={[{ slot: 2, key: "k2", status: "ready", done: false, title: "Volcanoes" }]} currentKey={today} onOpen={onOpen} />);
    await view.press("Next lesson: Volcanoes");
    expect(onOpen).toHaveBeenCalledWith("k2");
    await view.rerender(<NextLessonPrompt plan={[{ slot: 2, key: "k2", status: "queued", done: false }]} currentKey={today} onOpen={onOpen} />);
    expect(view.text()).toContain("being prepared");
    await view.rerender(<NextLessonPrompt plan={[]} currentKey={today} onOpen={onOpen} />);
    expect(view.text()).toBe("");
  });
});

describe("review cards", () => {
  it("reveals, rates and reports what was earned", async () => {
    const view = await render(<ReviewSession uid="u1" today={today} cards={[card]} />);
    await view.press("Show answer");
    await view.press("Good");
    expect(store.saveReviewCard).toHaveBeenCalledOnce();
    expect(view.text()).toContain("All caught up");
    expect(view.text()).toContain("You reviewed 1 card");
  });

  it("keeps the card and shows the error when saving fails", async () => {
    store.saveReviewCard.mockRejectedValueOnce(new Error("offline"));
    const view = await render(<ReviewSession uid="u1" today={today} cards={[card]} />);
    await view.press("Show answer");
    await view.press("Again");
    expect(view.text()).toContain("offline");
    expect(view.text()).toContain("Card 1 of 1");
  });
});

describe("mini-games", () => {
  const statements = [{ statement: "The moon pulls", isTrue: true }, { statement: "Tides are daily", isTrue: false }];

  it("counts wrong answers and finishes after the last statement", async () => {
    const onFinish = vi.fn();
    const view = await render(<TrueFalseGame statements={statements} onFinish={onFinish} />);
    await view.press("False");
    expect(view.text()).toContain("Not quite — that statement is true.");
    await view.press("Next");
    await view.press("False");
    expect(view.text()).toContain("Correct");
    await view.press("Finish");
    expect(onFinish).toHaveBeenCalledWith(1);
  });

  it("is played once and then saves the points", async () => {
    const onPlayed = vi.fn();
    const view = await render(<GameView uid="u1" date={today} game={{ kind: "trueFalse", statements: statements.slice(0, 1) }} played={false} onPlayed={onPlayed} />);
    await view.press("Play");
    await view.press("True");
    await view.press("Finish");
    await flush();
    expect(store.markGamePlayed).toHaveBeenCalledWith("u1", today);
    expect(view.text()).toContain("points");
    expect(onPlayed).toHaveBeenCalledOnce();
  });

  it("starts each kind of game, and remembers one already played", async () => {
    const pairs = await render(<GameView uid="u1" date={today} game={{ kind: "pairs", pairs: [{ term: "Ebb", meaning: "out" }] }} played={false} onPlayed={vi.fn()} />);
    await pairs.press("Play");
    expect(pairs.text()).toContain("Ebb");
    const order = await render(<GameView uid="u1" date={today} game={{ kind: "order", prompt: "Sort the phases", items: ["new", "full"] }} played={false} onPlayed={vi.fn()} />);
    await order.press("Play");
    expect(order.text()).toContain("Sort the phases");
    const done = await render(<GameView uid="u1" date={today} game={{ kind: "trueFalse", statements }} played onPlayed={vi.fn()} />);
    expect(done.text()).toContain("You played today’s game.");
  });
});

describe("shared controls", () => {
  it("presses buttons and lays out cards", async () => {
    const onPress = vi.fn();
    const view = await render(<Card><Button title="Go" variant="secondary" onPress={onPress} /></Card>);
    await view.press("Go");
    expect(onPress).toHaveBeenCalledOnce();
  });
});
