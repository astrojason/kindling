import { beforeEach, describe, expect, it, vi } from "vitest";
import { stats, streak, user } from "./fixtures";
import { flush, render } from "./render";
import { Alert, Linking, pressAlert } from "./stubs/react-native";

const store = vi.hoisted(() => ({
  getStats: vi.fn(),
  getStreak: vi.fn(),
  setGoalMinutes: vi.fn(),
  getPreReviewEnabled: vi.fn(),
  setPreReviewEnabled: vi.fn(),
  getSpeedReadWpm: vi.fn(),
  setSpeedReadWpm: vi.fn(),
  getSelectedCategories: vi.fn(),
  setSelectedCategories: vi.fn(),
  resetAllUserData: vi.fn(),
  deleteAccountData: vi.fn(),
  setPushToken: vi.fn(),
}));
const settings = vi.hoisted(() => ({ getNoteSettings: vi.fn(), updateNoteSettings: vi.fn() }));
const api = vi.hoisted(() => ({ requestJson: vi.fn() }));
const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const firebaseAuth = vi.hoisted(() => ({
  EmailAuthProvider: { credential: vi.fn(() => "email-credential") },
  deleteUser: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  revokeAccessToken: vi.fn(),
}));
const google = vi.hoisted(() => ({ signOut: vi.fn(async () => {}) }));
const appleSheet = vi.hoisted(() => ({ requestAppleCredential: vi.fn() }));
const googleSheet = vi.hoisted(() => ({ requestGoogleCredential: vi.fn() }));
const notifications = vi.hoisted(() => ({ getPermissionsAsync: vi.fn(), requestPermissionsAsync: vi.fn(), getExpoPushTokenAsync: vi.fn() }));
const constants = vi.hoisted(() => ({ default: { expoConfig: { extra: { eas: { projectId: "p1" } } } as unknown } }));

vi.mock("../src/lib/firestore", () => store);
vi.mock("../src/lib/notes-firestore", () => settings);
vi.mock("../src/lib/api", () => api);
vi.mock("../src/lib/auth-context", () => ({ useAuth: () => auth.value }));
vi.mock("../src/lib/firebase", () => ({ auth: {} }));
vi.mock("../src/lib/appleSignIn", () => appleSheet);
vi.mock("../src/lib/googleSignIn", () => googleSheet);
vi.mock("@firebase/auth", () => firebaseAuth);
vi.mock("@react-native-google-signin/google-signin", () => ({ GoogleSignin: google }));
vi.mock("expo-notifications", () => notifications);
vi.mock("expo-constants", () => constants);
vi.mock("expo-apple-authentication", () => ({
  AppleAuthenticationButton: ({ onPress }: { onPress: () => void }) => <button type="button" onClick={onPress}>Sign in with Apple</button>,
  AppleAuthenticationButtonType: {},
  AppleAuthenticationButtonStyle: {},
}));
vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "https://app.example");

const { ProfileScreen } = await import("../src/screens/ProfileScreen");
const { SignInScreen } = await import("../src/screens/SignInScreen");
const { EmailSignInScreen } = await import("../src/screens/EmailSignInScreen");
const { AccessPendingScreen } = await import("../src/screens/AccessPendingScreen");
const { ResetDataLink } = await import("../src/components/ResetDataLink");
const { DeleteAccountLink } = await import("../src/components/DeleteAccountLink");
const { KeywordSuggestions } = await import("../src/components/settings/KeywordSuggestions");
const { deleteAccount, needsPasswordToDelete } = await import("../src/lib/deleteAccount");
const { registerPushToken } = await import("../src/lib/pushToken");

const accountOf = (providerId: string) => ({ ...user, providerData: [{ providerId }] }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  auth.value = { user, claims: { admin: true }, error: null, signOut: vi.fn(), signIn: vi.fn(), signInApple: vi.fn(), signInEmail: vi.fn() };
  store.getStats.mockResolvedValue(stats);
  store.getStreak.mockResolvedValue(streak);
  store.getPreReviewEnabled.mockResolvedValue(false);
  store.getSpeedReadWpm.mockResolvedValue(300);
  store.getSelectedCategories.mockResolvedValue(null);
  settings.getNoteSettings.mockResolvedValue({ articlesAppUid: "art", interestKeywords: ["sea"] });
  api.requestJson.mockResolvedValue({ categories: ["ocean science"] });
  appleSheet.requestAppleCredential.mockResolvedValue({ credential: "apple", authorizationCode: "code" });
  googleSheet.requestGoogleCredential.mockResolvedValue("google");
});

describe("profile", () => {
  it("shows the level, streak and version, and saves a new daily goal", async () => {
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    expect(view.text()).toContain("Ada");
    expect(view.text()).toContain("120 points");
    expect(view.text()).toContain("Personal best");
    await view.press("20 min");
    expect(store.setGoalMinutes).toHaveBeenCalledWith("u1", 20);
    expect(view.text()).toContain("Daily goal saved: 20 minutes.");
  });

  it("opens the support links, including access management for an admin", async () => {
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    await view.press("Manage access");
    await view.press("Support");
    expect(Linking.openURL).toHaveBeenCalledWith("https://app.example/admin/access");
    Linking.openURL.mockRejectedValueOnce(new Error("no browser"));
    await view.press("Privacy policy");
    expect(view.text()).toContain("no browser");
  });

  it("reports failures to load, save and sign out", async () => {
    store.getStats.mockRejectedValueOnce(new Error("denied"));
    const failed = await render(<ProfileScreen onDataReset={vi.fn()} />);
    expect(failed.text()).toContain("denied");

    store.setGoalMinutes.mockRejectedValueOnce(new Error("quota"));
    auth.value = { ...auth.value, claims: null, signOut: vi.fn().mockRejectedValue(new Error("stuck")) };
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    expect(view.find("Manage access")).toBeUndefined();
    await view.press("15 min");
    expect(view.text()).toContain("quota");
    await view.press("Sign out");
    expect(view.text()).toContain("stuck");
  });

  it("reloads after the data is reset", async () => {
    const onDataReset = vi.fn();
    const view = await render(<ProfileScreen onDataReset={onDataReset} />);
    await view.press("Reset my data");
    pressAlert("Reset my data");
    await flush();
    expect(onDataReset).toHaveBeenCalledOnce();
    expect(store.getStats).toHaveBeenCalledTimes(2);
  });
});

describe("settings", () => {
  it("toggles pre-review and steps the reading speed", async () => {
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    await view.press("Pre-review");
    expect(store.setPreReviewEnabled).toHaveBeenCalledWith("u1", true);
    expect(view.text()).toContain("Pre-review turned on.");
    await view.press("+");
    await view.press("−");
    expect(store.setSpeedReadWpm).toHaveBeenCalledTimes(2);
  });

  it("edits the lesson categories in a sheet", async () => {
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    expect(view.text()).toContain("All categories");
    await view.press("All categories");
    await view.type("Filter categories", "psych");
    await view.press("Clear shown");
    await view.type("Filter categories", "zzz");
    expect(view.text()).toContain("No category matches “zzz”.");
    await view.type("Filter categories", "");
    await view.press("Save categories");
    expect(store.setSelectedCategories).toHaveBeenCalledOnce();
    expect(view.text()).toContain("Categories saved for future lessons.");
    expect(view.text()).toContain(" categories");
  });

  it("adds and removes Discover keywords, including a suggested one", async () => {
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    await view.type("Add a keyword", "moon");
    await view.press("Add");
    await view.press("Remove keyword sea");
    await view.press("Add keyword ocean science");
    await view.press("Save");
    expect(settings.updateNoteSettings).toHaveBeenCalledWith("u1", { articlesAppUid: "art", interestKeywords: ["moon", "ocean science"] });
  });

  it("says why each setting could not load", async () => {
    store.getPreReviewEnabled.mockRejectedValue(new Error("pre broke"));
    store.getSpeedReadWpm.mockRejectedValue(new Error("speed broke"));
    store.getSelectedCategories.mockRejectedValue(new Error("categories broke"));
    settings.getNoteSettings.mockRejectedValue(new Error("discover broke"));
    const view = await render(<ProfileScreen onDataReset={vi.fn()} />);
    for (const message of ["pre broke", "speed broke", "categories broke", "discover broke"]) expect(view.text()).toContain(message);
  });

  it("explains missing or unreadable keyword suggestions", async () => {
    const getToken = vi.fn(async () => "t");
    const none = await render(<KeywordSuggestions savedAccount={null} getToken={getToken} keywords={[]} draft="" onPick={vi.fn()} />);
    expect(none.text()).toContain("Save your articles account");
    api.requestJson.mockRejectedValueOnce(new Error("503"));
    const failed = await render(<KeywordSuggestions savedAccount="a" getToken={getToken} keywords={[]} draft="" onPick={vi.fn()} />);
    expect(failed.text()).toContain("Could not load your categories: 503");
    const empty = await render(<KeywordSuggestions savedAccount="a" getToken={getToken} keywords={["ocean science"]} draft="" onPick={vi.fn()} />);
    expect(empty.text()).toBe("");
  });
});

describe("reset and delete", () => {
  it("resets only after confirming, and shows a failure", async () => {
    store.resetAllUserData.mockRejectedValueOnce(new Error("offline"));
    const view = await render(<ResetDataLink uid="u1" onReset={vi.fn()} />);
    await view.press("Reset my data");
    expect(store.resetAllUserData).not.toHaveBeenCalled();
    pressAlert("Reset my data");
    await flush();
    expect(view.text()).toContain("offline");
  });

  it("asks for confirmation before deleting the account and shows a failure", async () => {
    store.deleteAccountData.mockRejectedValueOnce(new Error("offline"));
    const view = await render(<DeleteAccountLink />);
    await view.press("Delete account");
    pressAlert("Delete account");
    await flush();
    expect(view.text()).toContain("offline");
  });

  it("asks a password account for its password first", async () => {
    const prompt = vi.fn();
    Object.assign(Alert, { prompt });
    auth.value = { user: accountOf("password") };
    const view = await render(<DeleteAccountLink />);
    await view.press("Delete account");
    pressAlert("Delete account");
    expect(prompt).toHaveBeenCalledOnce();
    prompt.mock.calls[0][2][1].onPress("pw");
    await flush();
    expect(firebaseAuth.deleteUser).toHaveBeenCalledOnce();
  });

  it("offers nothing when signed out", async () => {
    auth.value = { user: null };
    expect((await render(<DeleteAccountLink />)).text()).toBe("");
  });

  it("re-authenticates the way the account signs in before touching data", async () => {
    await expect(deleteAccount(accountOf("apple.com"))).resolves.toBe(true);
    expect(firebaseAuth.revokeAccessToken).toHaveBeenCalledWith({}, "code");
    await expect(deleteAccount(accountOf("google.com"))).resolves.toBe(true);
    await expect(deleteAccount(accountOf("password"), "pw")).resolves.toBe(true);
    expect(needsPasswordToDelete(accountOf("password"))).toBe(true);
    await expect(deleteAccount(accountOf("password"))).rejects.toThrow("Enter your password");
    await expect(deleteAccount(accountOf("github.com"))).rejects.toThrow("isn't supported");
  });

  it("leaves everything alone when the sheet is cancelled", async () => {
    appleSheet.requestAppleCredential.mockResolvedValue(null);
    googleSheet.requestGoogleCredential.mockResolvedValue(null);
    await expect(deleteAccount(accountOf("apple.com"))).resolves.toBe(false);
    await expect(deleteAccount(accountOf("google.com"))).resolves.toBe(false);
    expect(store.deleteAccountData).not.toHaveBeenCalled();
  });
});

describe("push token", () => {
  it("registers once permission is given", async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ status: "undetermined" });
    notifications.requestPermissionsAsync.mockResolvedValue({ status: "granted" });
    notifications.getExpoPushTokenAsync.mockResolvedValue({ data: "tok" });
    await registerPushToken("u1");
    expect(store.setPushToken).toHaveBeenCalledWith("u1", "tok", "ios");
  });

  it("does nothing when refused, and fails without a project id", async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ status: "denied" });
    notifications.requestPermissionsAsync.mockResolvedValue({ status: "denied" });
    await registerPushToken("u1");
    expect(store.setPushToken).not.toHaveBeenCalled();
    notifications.getPermissionsAsync.mockResolvedValue({ status: "granted" });
    constants.default.expoConfig = null;
    await expect(registerPushToken("u1")).rejects.toThrow("projectId");
  });
});

describe("signing in", () => {
  it("offers Apple, Google and email, and the legal pages", async () => {
    auth.value = { ...auth.value, error: "cancelled by provider" };
    const view = await render(<SignInScreen />);
    expect(view.text()).toContain("cancelled by provider");
    await view.press("Sign in with Apple");
    await view.press("Sign in with Google");
    await view.press("Terms of Service");
    await view.press("Privacy Policy");
    expect(auth.value.signIn).toHaveBeenCalledOnce();
    expect(auth.value.signInApple).toHaveBeenCalledOnce();
    await view.press("Sign in with email");
    await view.press("Back to sign-in options");
    expect(view.text()).toContain("invite-only");
  });

  it("signs in with an email and password", async () => {
    auth.value = { ...auth.value, error: "wrong password" };
    const view = await render(<EmailSignInScreen onBack={vi.fn()} />);
    expect(view.get("Sign in")).toHaveProperty("disabled", true);
    await view.type("Email", "a@example.com");
    await view.type("Password", "pw");
    await view.press("Sign in");
    expect(auth.value.signInEmail).toHaveBeenCalledWith("a@example.com", "pw");
    expect(view.text()).toContain("wrong password");
  });

  it.each([["pending", "Access requested"], ["revoked", "Access revoked"]] as const)("explains a %s account", async (status, heading) => {
    const view = await render(<AccessPendingScreen status={status} />);
    expect(view.text()).toContain(heading);
    await view.press("Sign out");
    expect(auth.value.signOut).toHaveBeenCalledOnce();
  });
});
