/** initializeAuth throws if it runs twice against one app; only that failure falls back to the existing instance. */
export function initializeOrReuseAuth<T>(initialize: () => T, reuse: () => T): T {
  try {
    return initialize();
  } catch (err) {
    if ((err as { code?: string }).code !== "auth/already-initialized") throw err;
    return reuse();
  }
}
