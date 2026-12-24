import { Alert, Linking } from "react-native";

/** Opens a link outside the app; if the device can't, says which link and why. */
export async function openLink(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch (err) {
    console.error(`Could not open ${url}`, err);
    Alert.alert("Couldn't open the link", `${url}\n\n${err instanceof Error ? err.message : String(err)}`);
  }
}
