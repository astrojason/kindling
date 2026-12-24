import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../lib/theme";
import { NavTabs } from "./NavTabs";
import type { Tab } from "./tabs";

/** The bottom tab bar shown on every signed-in screen outside a lesson. It fills the home-indicator strip but only keeps part of its height as padding: the indicator sits low in it. */
export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: Math.max(bottom - 14, 4) }]} accessibilityRole="tablist">
      <NavTabs active={active} onChange={onChange} iconSize={24} labelWeight="700" itemStyle={() => styles.tab} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: 1, paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: "center", gap: 3, paddingVertical: 4 },
});
