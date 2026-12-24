import { describe, expect, it, vi } from "vitest";
import { TabletHero } from "../src/components/today/TabletHero";
import { TabletPlanStrip } from "../src/components/today/TabletPlanStrip";
import { TabletReviewColumns } from "../src/components/today/TabletReviewColumns";
import { PlanHero } from "../src/components/today/PlanHero";
import { StreakStatus } from "../src/components/StreakStatus";
import { note, plan, planItem, stats, streak, today } from "./fixtures";
import { render } from "./render";
import { setWindow } from "./stubs/react-native";

describe("tablet hero", () => {
  it("shows the next lesson, the goal and a retry for a failed one", async () => {
    const onStart = vi.fn();
    const onRetry = vi.fn();
    const view = await render(<TabletHero plan={plan} stats={stats} date={today} onStart={onStart} onRetry={onRetry} />);
    expect(view.text()).toContain("LESSON 2 OF 4 · ");
    expect(view.text()).toContain("Volcanoes");
    expect(view.text()).toContain("/ 10 min today");
    await view.press("Continue today’s plan");
    await view.press("Try preparing the rest again");
    expect(onStart).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("congratulates once everything is done, without a goal card to fill", async () => {
    const view = await render(<TabletHero plan={[planItem({ done: true })]} stats={null} date={today} onStart={vi.fn()} onRetry={vi.fn()} />);
    expect(view.text()).toContain("You showed up today");
    expect(view.text()).toContain("/ 0 min today");
    expect(view.get("Review today’s lessons")).toHaveProperty("disabled", true);
  });
});

describe("plan lists", () => {
  it("opens only lessons that are ready and unread, in the tablet strip", async () => {
    const onOpen = vi.fn();
    const view = await render(<TabletPlanStrip plan={plan} onOpen={onOpen} />);
    expect(view.text()).toContain("Getting this lesson ready");
    expect(view.text()).toContain("Could not prepare this lesson");
    expect(view.text()).toContain("Model was busy");
    expect(view.get("Tides")).toHaveProperty("disabled", true);
    await view.press("Volcanoes");
    expect(onOpen).toHaveBeenCalledWith(plan[1].key);
  });

  it("shows each lesson's state on the phone, with a spinner while one is made", async () => {
    const onOpen = vi.fn();
    const view = await render(<PlanHero plan={plan} onOpen={onOpen} onRetry={vi.fn()} onStart={vi.fn()} />);
    expect(view.text()).toContain("4 lessons · 1 of 4 done");
    expect(view.text()).toContain("✓");
    expect(view.container.querySelector("[role=progressbar]")).not.toBeNull();
    await view.press("Tides");
    expect(onOpen).toHaveBeenCalledWith(plan[0].key);
    expect(view.find("Try preparing the rest again")).toBeDefined();
  });
});

describe("tablet review columns", () => {
  const props = { reviewHint: "cards due", due: [note()], upcoming: [note({ id: "n2", title: "Interleaving" })], notesError: null };

  it("offers a review and opens notes", async () => {
    setWindow(820, 1180);
    const onOpenReview = vi.fn();
    const onOpenNote = vi.fn();
    const view = await render(<TabletReviewColumns {...props} reviewCount={2} onOpenReview={onOpenReview} onOpenNote={onOpenNote} />);
    expect(view.text()).toContain("1 NOTE TO RECALL");
    await view.press("Start review");
    await view.press("Interleaving");
    expect(onOpenReview).toHaveBeenCalledOnce();
    expect(onOpenNote).toHaveBeenCalledWith("n2");
  });

  it("says it is loading until the count is known, and shows why notes failed", async () => {
    setWindow(1180, 820);
    const view = await render(<TabletReviewColumns {...props} due={[]} reviewCount={null} notesError="offline" onOpenReview={vi.fn()} onOpenNote={vi.fn()} />);
    expect(view.text()).toContain("Loading…");
    expect(view.text()).toContain("Could not load your notes for review: offline");
    expect(view.find("Start review")).toBeUndefined();
  });
});

describe("streak", () => {
  it("counts the days and explains the rule on request", async () => {
    const view = await render(<StreakStatus streak={streak} date={today} />);
    expect(view.text()).toContain("3 days in your streak");
    expect(view.text()).toContain("Personal best: 9");
    await view.press("+ Don’t miss twice");
    expect(view.text()).toContain("Two missed days in a row reset your streak");
  });

  it("warns when a day was missed", async () => {
    const view = await render(<StreakStatus streak={{ streak: 1, longest: 0, lastDate: "2020-01-01" }} date="2020-01-03" />);
    expect(view.text()).toContain("Missed yesterday?");
  });
});
