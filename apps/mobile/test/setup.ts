import { afterEach, vi } from "vitest";
import { resetNative } from "./stubs/react-native";
import { unmountAll } from "./render";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
vi.stubGlobal("__DEV__", false);

afterEach(async () => {
  await unmountAll();
  resetNative();
  vi.restoreAllMocks();
});
