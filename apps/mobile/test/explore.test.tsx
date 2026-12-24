import { beforeEach, describe, expect, it, vi } from "vitest";
import { lesson, today, user } from "./fixtures";
import { flush, render } from "./render";
import { Linking, pressAlert, setWindow } from "./stubs/react-native";

const store = vi.hoisted(() => ({ getHistory: vi.fn(), getLesson: vi.fn(), getProgress: vi.fn(), addStats: vi.fn() }));
const api = vi.hoisted(() => ({ requestJson: vi.fn() }));
const notes = vi.hoisted(() => ({ createNote: vi.fn(async () => "n5"), incrementNotesStats: vi.fn() }));
const explore = vi.hoisted(() => ({ opened: vi.fn() }));
vi.mock("../src/lib/firestore", () => store);
vi.mock("../src/lib/api", () => api);
vi.mock("../src/lib/notes-firestore", () => notes);
vi.mock("../src/lib/auth-context", () => ({ useAuth: () => ({ user }) }));
vi.mock("../src/hooks/useExploreTime", () => ({ useExploreTime: () => explore.opened }));

const { ExploreScreen } = await import("../src/screens/ExploreScreen");
const { PastLessons } = await import("../src/components/explore/PastLessons");
const { DiscoverFeed } = await import("../src/components/discover/DiscoverFeed");
const { ArticleCard } = await import("../src/components/discover/ArticleCard");

const article = { id: 7, title: "Deep currents", url: "https://example.com/c", readingTime: 6, summary: "Water moves.", keywords: ["sea"], categories: ["ocean"], content: "", createdAt: 0 };
const entry = { date: "2026-02-01", title: "Tides", category: "psychology" };

beforeEach(() => {
  vi.clearAllMocks();
  store.getHistory.mockResolvedValue([entry]);
  store.getLesson.mockResolvedValue(lesson);
  store.getProgress.mockResolvedValue({ done: true, correct: 1, total: 1, answers: [0] });
  api.requestJson.mockImplementation(async (path: string) => {
    if (path === "/api/explore") return { hasArticles: false };
    if (path.startsWith("/api/discover/feed")) return { articles: [article], categories: ["ocean"], content: "", createdAt: 0 };
    if (path === "/api/discover/ingest") return { content: "Full text" };
    return {};
  });
});

describe("explore", () => {
  it("shows past lessons without an articles account", async () => {
    const view = await render(<ExploreScreen onOpenNote={vi.fn()} />);
    expect(view.text()).toContain("Your past lessons");
  });

  it("shows the feed with one", async () => {
    api.requestJson.mockImplementation(async (path: string) => (path === "/api/explore" ? { hasArticles: true } : { articles: [], categories: [] }));
    const view = await render(<ExploreScreen onOpenNote={vi.fn()} />);
    expect(view.text()).toContain("No unread articles match");
  });

  it("says why the account could not be checked", async () => {
    api.requestJson.mockRejectedValue(new Error("503"));
    const view = await render(<ExploreScreen onOpenNote={vi.fn()} />);
    expect(view.text()).toContain("Could not check for your articles account: 503");
  });
});

describe("past lessons", () => {
  it("opens one with its answers and goes back", async () => {
    const view = await render(<PastLessons />);
    await view.press("Tides");
    expect(view.text()).toContain("The moon pulls.");
    expect(view.text()).toContain("Your answers");
    await view.press("‹ Explore");
    expect(view.text()).toContain("Your past lessons");
  });

  it("keeps the list beside the lesson on a tablet", async () => {
    setWindow(1024, 768);
    const view = await render(<PastLessons />);
    expect(view.text()).toContain("Choose a lesson on the left");
    await view.press("Tides");
    expect(view.text()).toContain("The moon pulls.");
    expect(view.text()).toContain("Your past lessons");
  });

  it("reports a lesson that is gone, an empty history and a failed load", async () => {
    store.getLesson.mockResolvedValueOnce(null);
    const view = await render(<PastLessons />);
    await view.press("Tides");
    expect(view.text()).toContain("That lesson isn't in your history.");
    store.getHistory.mockResolvedValueOnce([]);
    expect((await render(<PastLessons />)).text()).toContain("will build up here");
    store.getHistory.mockRejectedValueOnce(new Error("denied"));
    expect((await render(<PastLessons />)).text()).toContain("denied");
  });
});

describe("discover feed", () => {
  const feed = () => <DiscoverFeed uid="u1" getToken={user.getIdToken} onBack={vi.fn()} onSaved={vi.fn()} />;

  it("searches and filters", async () => {
    const view = await render(feed());
    expect(view.text()).toContain("Deep currents");
    await view.type("Search articles", " tide ");
    await view.press("Search");
    expect(api.requestJson).toHaveBeenLastCalledWith("/api/discover/feed?search=tide", "token");
    await view.press("ocean");
    expect(api.requestJson).toHaveBeenLastCalledWith("/api/discover/feed?search=tide&category=ocean", "token");
    await view.press("All categories");
  });

  it("drops an article that is skipped, or taken off the category being shown", async () => {
    const view = await render(feed());
    await view.press("ocean");
    await view.press("Remove ocean from this article");
    pressAlert("Remove category");
    await flush();
    expect(view.text()).toContain("Took “ocean” off “Deep currents”.");
    expect(view.text()).toContain("No unread articles match");
  });

  it("removes a deleted article and says so", async () => {
    const view = await render(feed());
    await view.press("Delete");
    pressAlert("Delete article");
    await flush();
    expect(view.text()).toContain("Deleted “Deep currents” from your articles library.");
    expect(view.text()).toContain("No unread articles match");
  });

  it("shows a failed load", async () => {
    api.requestJson.mockRejectedValue(new Error("boom"));
    const view = await render(feed());
    expect(view.text()).toContain("boom");
  });
});

describe("article card", () => {
  const props = () => ({ article, uid: "u1", getToken: user.getIdToken, onDone: vi.fn(), onSaved: vi.fn(), onOpenArticle: vi.fn(), onDeleted: vi.fn(), onCategoryRemoved: vi.fn() });

  it("opens the article and marks it read", async () => {
    const actions = props();
    const view = await render(<ArticleCard {...actions} />);
    await view.press("Deep currents");
    expect(actions.onOpenArticle).toHaveBeenCalledOnce();
    expect(Linking.openURL).toHaveBeenCalledWith(article.url);
    await view.press("Mark as read");
    expect(actions.onDone).toHaveBeenCalledWith(7);
  });

  it("says when the article cannot be opened", async () => {
    Linking.openURL.mockRejectedValueOnce(new Error("no browser"));
    const view = await render(<ArticleCard {...props()} />);
    await view.press("Deep currents");
    expect(view.text()).toContain("Could not open the article: no browser");
  });

  it("drafts a note from the article and saves it", async () => {
    const actions = props();
    const view = await render(<ArticleCard {...actions} />);
    await view.press("Make a note");
    expect((view.get("What did it say?") as HTMLInputElement).value).toBe("Full text");
    await view.type("Why does it matter?", "Y");
    await view.type("How would you explain it?", "A");
    await view.type("Tag", today);
    await view.press("Save note");
    expect(actions.onSaved).toHaveBeenCalledWith("n5", "Note saved.");
  });

  it("can be skipped, and keeps an article whose delete fails", async () => {
    const actions = { ...props(), article: { ...article, readingTime: 0, summary: "", keywords: [] } };
    api.requestJson.mockRejectedValue(new Error("403"));
    const view = await render(<ArticleCard {...actions} />);
    await view.press("Delete");
    pressAlert("Delete article");
    await flush();
    expect(view.text()).toContain("Could not delete the article: 403");
    expect(actions.onDeleted).not.toHaveBeenCalled();
    await view.press("Skip");
    expect(actions.onDone).toHaveBeenCalledWith(7);
  });
});
