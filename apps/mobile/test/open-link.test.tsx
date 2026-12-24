import { afterEach, describe, expect, it, vi } from "vitest";
import { DeepLinks } from "../src/components/DeepLinks";
import { lesson } from "./fixtures";
import { flush, render } from "./render";
import { Alert, Linking } from "./stubs/react-native";

afterEach(() => vi.restoreAllMocks());

describe("links that cannot be opened", () => {
  it("say so, with the address and the reason", async () => {
    Linking.openURL.mockRejectedValue(new Error("no browser"));
    const screen = await render(<DeepLinks lesson={{ ...lesson, wikiQuery: "tides", youtubeQuery: "" }} />);
    await screen.press("Go deeper on Wikipedia");
    await flush();
    expect(Alert.alert).toHaveBeenCalledWith("Couldn't open the link", "https://en.wikipedia.org/w/index.php?search=tides\n\nno browser");
  });

  it("is the only way the app opens a link, apart from screens that show the failure in place", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const src = join(import.meta.dirname, "../src");
    const direct = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && readFileSync(join(src, file), "utf8").includes("Linking.openURL("))
      .sort();
    expect(direct).toEqual(["components/discover/ArticleCard.tsx", "lib/openLink.ts", "screens/ProfileScreen.tsx"]);
  });
});
