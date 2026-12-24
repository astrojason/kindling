import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => JSON.parse(readFileSync(resolve(__dirname, "../../../..", path), "utf8"));

describe("mobile Firebase packages", () => {
  // Two copies of @firebase/app means Auth registers in one and the app is created in the other:
  // "Component auth has not been registered yet" at launch, leaving the app stuck on its splash.
  it("pins @firebase/auth to the exact version the installed firebase package ships", () => {
    const shipped = read("node_modules/firebase/package.json").dependencies["@firebase/auth"];
    expect(read("apps/mobile/package.json").dependencies["@firebase/auth"]).toBe(shipped);
  });

  it.each(["app", "component", "auth"])("installs a single version of @firebase/%s", (name) => {
    const packages: Record<string, { version: string }> = read("package-lock.json").packages;
    const versions = Object.entries(packages)
      .filter(([path]) => path.endsWith(`node_modules/@firebase/${name}`))
      .map(([, pkg]) => pkg.version);
    expect([...new Set(versions)]).toHaveLength(1);
  });
});
