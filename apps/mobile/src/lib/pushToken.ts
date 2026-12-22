import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { setPushToken } from "./firestore";

/**
 * Requests notification permission and registers this device's Expo push token.
 * Returns silently when permission is denied (expected user choice). Throws on
 * configuration errors or unexpected failures so callers can surface them.
 */
export async function registerPushToken(uid: string): Promise<void> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  const status = existing === "granted" ? existing : (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error("EAS projectId is not configured in app.json.");

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await setPushToken(uid, token, Platform.OS === "ios" ? "ios" : "android");
}
