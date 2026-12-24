import { beforeEach, describe, expect, it, vi } from "vitest";
import { user } from "./fixtures";
import { render } from "./render";
import { setWindow } from "./stubs/react-native";

const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const access = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const splash = vi.hoisted(() => ({ preventAutoHideAsync: vi.fn(async () => {}), hideAsync: vi.fn(async () => {}) }));

vi.mock("../src/lib/auth-context", () => ({ useAuth: () => auth.value, AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("../src/hooks/useAccessStatus", () => ({ useAccessStatus: () => access.value }));
vi.mock("../src/lib/adminAlerts", () => ({ configureAdminAlerts: () => () => {} }));
vi.mock("expo-splash-screen", () => splash);
vi.mock("expo-status-bar", () => ({ StatusBar: () => null }));
vi.mock("../src/screens/SignInScreen", () => ({ SignInScreen: () => <>sign-in screen</> }));
vi.mock("../src/screens/AccessPendingScreen", () => ({ AccessPendingScreen: ({ status }: { status: string }) => <>{status} screen</> }));
vi.mock("../src/screens/DailyLessonScreen", () => ({
  DailyLessonScreen: (props: { onFlowChange: (value: boolean) => void; onOpenReview: () => void; onOpenNote: (id: string) => void }) => (
    <>
      today page
      <button type="button" onClick={() => props.onFlowChange(true)}>read</button>
      <button type="button" onClick={props.onOpenReview}>to review</button>
      <button type="button" onClick={() => props.onOpenNote("n1")}>to note</button>
    </>
  ),
}));
vi.mock("../src/screens/ExploreScreen", () => ({ ExploreScreen: () => <>explore page</> }));
vi.mock("../src/screens/NotesScreen", () => ({ NotesScreen: ({ initialRoute }: { initialRoute?: { id: string } }) => <>notes page {initialRoute?.id}</> }));
vi.mock("../src/screens/ReviewScreen", () => ({ ReviewScreen: () => <>review page</> }));
vi.mock("../src/screens/ProfileScreen", () => ({ ProfileScreen: ({ onDataReset }: { onDataReset: () => void }) => <button type="button" onClick={onDataReset}>profile page</button> }));

const { default: App } = await import("../App");
const { MainScreen } = await import("../src/screens/MainScreen");

beforeEach(() => {
  vi.clearAllMocks();
  auth.value = { user, claims: null, loading: false, error: null };
  access.value = { status: "granted", loading: false, error: null };
});

describe("app start", () => {
  it.each([
    [null, "granted", "sign-in screen"],
    [user, "pending", "pending screen"],
    [user, "revoked", "revoked screen"],
    [user, "granted", "today page"],
  ])("shows the right screen", async (signedIn, status, expected) => {
    auth.value = { ...auth.value, user: signedIn };
    access.value = { status, loading: false, error: null };
    const view = await render(<App />);
    expect(view.text()).toContain(expected);
    expect(splash.hideAsync).toHaveBeenCalled();
  });

  it("holds the splash while starting, then shows a spinner", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      auth.value = { ...auth.value, loading: true, error: "network down" };
      const container = document.body.appendChild(document.createElement("div"));
      const { createRoot } = await import("react-dom/client");
      const { act } = await import("react");
      const root = createRoot(container);
      await act(async () => root.render(<App />));
      expect(container.textContent).toContain("network down");
      expect(splash.hideAsync).not.toHaveBeenCalled();
      await act(async () => vi.advanceTimersByTime(6000));
      expect(splash.hideAsync).toHaveBeenCalled();
      expect(container.textContent).toContain("Loading");
      await act(async () => root.unmount());
      container.remove();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("main screen", () => {
  it.each([[390, 844], [1024, 768]])("switches tabs at %ix%i", async (width, height) => {
    setWindow(width, height);
    const view = await render(<MainScreen />);
    await view.press("Explore");
    expect(view.text()).toContain("explore page");
    await view.press("Notes");
    expect(view.text()).toContain("notes page");
    await view.press("to review");
    expect(view.text()).toContain("review page");
    await view.press("to note");
    expect(view.text()).toContain("notes page n1");
    await view.press("Profile");
    await view.press("profile page");
    await view.press("Today");
    expect(view.find("Explore")).toBeDefined();
    await view.press("read");
    expect(view.find("Explore")).toBeUndefined();
  });
});
