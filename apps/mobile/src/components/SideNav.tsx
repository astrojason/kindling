import { StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { radius, useTheme } from "../lib/theme";
import { NavTabs } from "./NavTabs";
import type { Tab } from "./tabs";

const SIDE_NAV_WIDTH = 76;

/** The tablet's navigation: a fixed column on the left in place of the bottom tab bar. */
export function SideNav({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.nav, { backgroundColor: theme.surface, borderColor: theme.border }]} accessibilityRole="tablist">
      <SymbolView name="flame.fill" size={26} tintColor={theme.gold} style={styles.brand} />
      <NavTabs active={active} onChange={onChange} iconSize={22} labelWeight="800" itemStyle={(selected) => [styles.item, { backgroundColor: selected ? theme.accentSoft : "transparent" }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { width: SIDE_NAV_WIDTH, borderRightWidth: 1, alignItems: "center", paddingTop: 26, paddingBottom: 20, gap: 6 },
  brand: { width: 26, height: 26, marginBottom: 20 },
  item: { width: 60, alignItems: "center", gap: 3, borderRadius: radius.sm, paddingVertical: 9 },
});
