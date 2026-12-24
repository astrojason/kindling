import { beforeEach, describe, expect, it, vi } from "vitest";
import { card, lesson, note, plan, stats, streak, today, user } from "./fixtures";
import { flush, render } from "./render";
import { emitAppState, setWindow } from "./stubs/react-native";

const progress = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const lists = vi.hoisted(() => ({ notes: null as unknown[] | null, error: null as string | null }));
const daily = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const access = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const badge = vi.hoisted(() => ({ setBadgeCountAsync: vi.fn() }));
const store = vi.hoisted(() => ({ getReviewCards: vi.fn(), saveReviewCard: vi.fn(), addStats: vi.fn(), createShare: vi.fn() }));
const splash = vi.hoisted(() => ({ preventAutoHideAsync: vi.fn(async () => {}), hideAsync: vi.fn(async () => {}) }));

vi.mock("../src/hooks/useProgressData", () => ({ useProgressData: () => progress.value }));
vi.mock("../src/hooks/useNotes", () => ({ useNotes: () => lists }));
vi.mock("../src/hooks/useDailyLesson", () => ({ useDailyLesson: () => daily.value }));
vi.mock("../src/hooks/useAccessStatus", () => ({ useAccessStatus: () => access.value }));
vi.mock("../src/lib/auth-context", () => ({ useAuth: () => auth.value, AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("../src/lib/firestore", () => store);
vi.mock("../src/lib/adminAlerts", () => ({ configureAdminAlerts: () => () => {} }));
vi.mock("../src/lib/deleteAccount", () => ({ deleteAccount: vi.fn(), needsPasswordToDelete: vi.fn() }));
vi.mock("expo-notifications", () => badge);
vi.mock("expo-splash-screen", () => splash);
vi.mock("expo-status-bar", () => ({ StatusBar: () => null }));

const { ReviewScreen } = await import("../src/screens/ReviewScreen");
const { DailyLessonScreen } = await import("../src/screens/DailyLessonScreen");
const { TodayHome } = await import("../src/components/TodayHome");
const { useAppBadge } = await import("../src/hooks/useAppBadge");
const { useTodayReview } = await import("../src/hooks/useTodayReview");

const loaded = { data: { stats, cards: [card] }, error: null, loading: false };

beforeEach(() => {
  vi.clearAllMocks();
  auth.value = { user, signOut: vi.fn(), loading: false, claims: null, error: null };
  progress.value = loaded;
  lists.notes = [note()];
  lists.error = null;
  store.getReviewCards.mockResolvedValue([card]);
  daily.value = {
    phase: "prereview",
    date: today,
    lesson: { ...lesson, preQuiz: lesson.quiz },
    streak,
    selectedCategories: ["psychology"],
    plan,
    lessonKey: today,
    progress: null,
    quiz: { qIndex: 0, correct: 0, selected: null },
    preReview: { qIndex: 0 },
    errorMessage: null,
    rewardError: null,
    earnedXp: null,
    actions: { retry: vi.fn(), retryPlan: vi.fn(), openLesson: vi.fn(async () => {}), saveCategories: vi.fn(async () => {}), answerPreReview: vi.fn(), skipPreReview: vi.fn(), startQuiz: vi.fn(), selectOption: vi.fn(), nextQuestion: vi.fn(), adjustWeight: vi.fn() },
  };
});

const actions = () => (daily.value as { actions: Record<string, ReturnType<typeof vi.fn>> }).actions;

describe("review screen", () => {
  it("shows due notes and cards, in one column or two", async () => {
    const onOpenNote = vi.fn();
    const view = await render(<ReviewScreen onOpenNote={onOpenNote} />);
    expect(view.text()).toContain("1 note to recall");
    expect(view.text()).toContain("Card 1 of 1");
    await view.press("Spacing effect");
    expect(onOpenNote).toHaveBeenCalledWith("n1");
    setWindow(1024, 768);
    const wide = await render(<ReviewScreen onOpenNote={onOpenNote} />);
    expect(wide.text()).toContain("Card 1 of 1");
  });

  it("waits for the data, then says when there is nothing to review", async () => {
    progress.value = { data: null, error: null, loading: true };
    const waiting = await render(<ReviewScreen onOpenNote={vi.fn()} />);
    expect(waiting.text()).toContain("Loading your reviews");
    progress.value = { data: { stats, cards: [] }, error: null, loading: false };
    lists.notes = [];
    const empty = await render(<ReviewScreen onOpenNote={vi.fn()} />);
    expect(empty.text()).not.toContain("Loading your reviews");
    expect(empty.text().length).toBeGreaterThan("Review".length);
  });

  it("shows why progress could not load", async () => {
    progress.value = { data: null, error: "denied", loading: false };
    expect((await render(<ReviewScreen onOpenNote={vi.fn()} />)).text()).toContain("denied");
  });
});

const home = () => ({ uid: "u1", date: today, plan, streak, refreshKey: 0, onStart: vi.fn(), onOpen: vi.fn(), onRetry: vi.fn(), onOpenReview: vi.fn(), onOpenNote: vi.fn() });

describe("today", () => {
  it("shows streak, points, goal, plan and review on a phone", async () => {
    const view = await render(<TodayHome {...home()} />);
    expect(view.text()).toContain("Kindling");
    expect(view.text()).toContain("4 of 10 minutes today");
    expect(view.text()).toContain("1 note to recall");
    expect(badge.setBadgeCountAsync).toHaveBeenCalledWith(3);
  });

  it("uses the wide layout on a tablet, and reports a badge failure in both", async () => {
    badge.setBadgeCountAsync.mockRejectedValue(new Error("not allowed"));
    const phone = await render(<TodayHome {...home()} />);
    expect(phone.text()).toContain("Badge update failed: not allowed");
    setWindow(1024, 768);
    const tablet = await render(<TodayHome {...home()} />);
    expect(tablet.text()).toContain("DAILY GOAL");
    expect(tablet.text()).toContain("Badge update failed: not allowed");
  });

  it("shows loading and errors instead of numbers", async () => {
    progress.value = { data: null, error: "denied", loading: true };
    lists.notes = null;
    lists.error = "offline";
    const view = await render(<TodayHome {...home()} />);
    expect(view.text()).toContain("Loading your progress");
    expect(view.text()).toContain("denied");
    expect(view.text()).toContain("Could not load your notes for review: offline");
    setWindow(1024, 768);
    expect((await render(<TodayHome {...home()} />)).text()).toContain("Loading…");
  });

  it("counts the review only once notes have arrived", async () => {
    lists.notes = null;
    function Probe() {
      const state = useTodayReview("u1", 0);
      return <>{`${state.reviewReady} ${state.dueToday.length}`}</>;
    }
    expect((await render(<Probe />)).text()).toBe("false 0");
  });

  it("updates the badge again when the app is left", async () => {
    function Probe({ notes }: { notes: ReturnType<typeof note>[] | null }) {
      useAppBadge("u1", notes, false);
      return null;
    }
    const view = await render(<Probe notes={null} />);
    expect(badge.setBadgeCountAsync).not.toHaveBeenCalled();
    await view.rerender(<Probe notes={[]} />);
    emitAppState("background");
    await flush();
    expect(badge.setBadgeCountAsync).toHaveBeenCalledTimes(2);
    store.getReviewCards.mockRejectedValue(new Error("offline"));
    emitAppState("background");
    await flush();
  });
});

describe("daily lesson screen", () => {
  const props = () => ({ onFlowChange: vi.fn(), onOpenReview: vi.fn(), onOpenNote: vi.fn(), refreshKey: 1 });

  it("starts today's plan from the home screen and comes back to it", async () => {
    const screen = props();
    const view = await render(<DailyLessonScreen {...screen} />);
    expect(actions().retryPlan).toHaveBeenCalled();
    await view.press("Continue today’s plan");
    expect(actions().openLesson).toHaveBeenCalledWith(plan[1].key);
    expect(screen.onFlowChange).toHaveBeenLastCalledWith(true);
    expect(view.text()).toContain("Today’s lesson: ");
    await view.press("‹ Today");
    expect(screen.onFlowChange).toHaveBeenLastCalledWith(false);
    await view.press("Volcanoes");
    await view.press("Sign out");
    expect(auth.value.signOut).toHaveBeenCalledOnce();
  });

  it("changes categories from the menu and confirms", async () => {
    const view = await render(<DailyLessonScreen {...props()} />);
    await view.press("Continue today’s plan");
    await view.press("Open menu");
    await view.press("My categories (1)");
    await view.press("Cancel");
    await view.press("Open menu");
    await view.press("My categories (1)");
    await view.press("Save categories");
    expect(actions().saveCategories).toHaveBeenCalledWith(["psychology"]);
    expect(view.find("Save categories")).toBeUndefined();
  });

  it("asks a new account for categories, without the home screen", async () => {
    daily.value = { ...daily.value, phase: "categories", lesson: null };
    const view = await render(<DailyLessonScreen {...props()} />);
    expect(view.text()).toContain("What would you like to learn?");
    expect(view.find("Cancel")).toBeUndefined();
  });

  it("shows the streak under a finished lesson", async () => {
    daily.value = { ...daily.value, phase: "done", progress: { done: true, correct: 1, total: 1 } };
    const view = await render(<DailyLessonScreen {...props()} />);
    await view.press("Continue today’s plan");
    expect(view.text()).toContain("days in your streak");
    expect(view.text()).toContain("Keep going with today’s plan");
  });
});
