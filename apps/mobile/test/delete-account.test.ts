import { expect, it, vi } from "vitest";
import { deleteAccount } from "../src/lib/deleteAccount";
import { Alert } from "./stubs/react-native";

const signOut = vi.fn();
vi.mock("@react-native-google-signin/google-signin", () => ({ GoogleSignin: { signOut: () => signOut() } }));
vi.mock("@firebase/auth", () => ({ deleteUser: vi.fn(), reauthenticateWithCredential: vi.fn(), revokeAccessToken: vi.fn(), EmailAuthProvider: { credential: vi.fn() } }));
vi.mock("../src/lib/firebase", () => ({ auth: {} }));
vi.mock("../src/lib/appleSignIn", () => ({ requestAppleCredential: vi.fn() }));
vi.mock("../src/lib/googleSignIn", () => ({ requestGoogleCredential: vi.fn(async () => ({})) }));
vi.mock("../src/lib/firestore", () => ({ deleteAccountData: vi.fn() }));

it("says when the account was deleted but Google could not be signed out", async () => {
  signOut.mockRejectedValue(new Error("play services missing"));
  await expect(deleteAccount({ uid: "u1", providerData: [{ providerId: "google.com" }] } as never)).resolves.toBe(true);
  expect(Alert.alert).toHaveBeenCalledWith("Account deleted", "Google sign-out failed: play services missing");
});
