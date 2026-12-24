import { describe, expect, it } from "vitest";
import { initializeOrReuseAuth } from "@random-knowledge/shared/auth-init";

const failWith = (code: string | undefined, message: string) => () => {
  throw Object.assign(new Error(message), { code });
};

describe("initializeOrReuseAuth", () => {
  it("returns the newly initialized instance", () => {
    expect(initializeOrReuseAuth(() => "new", () => "existing")).toBe("new");
  });

  it("reuses the instance when auth is already initialized (Fast Refresh)", () => {
    expect(initializeOrReuseAuth(failWith("auth/already-initialized", "again"), () => "existing")).toBe("existing");
  });

  it("rethrows any other failure instead of hiding it", () => {
    const init = failWith(undefined, "Component auth has not been registered yet");
    expect(() => initializeOrReuseAuth(init, () => "existing")).toThrow("has not been registered");
  });
});
