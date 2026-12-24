import type { ReactNode } from "react";

export const SafeAreaProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
export const SafeAreaView = ({ children }: { children: ReactNode }) => <div>{children}</div>;
export const useSafeAreaInsets = () => ({ top: 0, bottom: 34, left: 0, right: 0 });
