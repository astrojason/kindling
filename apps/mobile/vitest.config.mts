import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Component and hook tests for the app's own behaviour. The native modules are replaced by DOM
 * stand-ins (test/stubs) and rendered with react-dom, so no simulator is needed.
 */
export default defineConfig({
  resolve: {
    alias: {
      "react-native-safe-area-context": path.resolve(import.meta.dirname, "./test/stubs/safe-area-context.tsx"),
      "react-native-markdown-display": path.resolve(import.meta.dirname, "./test/stubs/markdown-display.tsx"),
      "react-native": path.resolve(import.meta.dirname, "./test/stubs/react-native.tsx"),
      "expo-symbols": path.resolve(import.meta.dirname, "./test/stubs/expo-symbols.tsx"),
    },
    dedupe: ["react", "react-dom"],
  },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["test/setup.ts"],
  },
});
