import { Pressable, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { planRowStatus, type PlanItem } from "@random-knowledge/shared/lesson-plan";
import { planItemTitle, planSummary } from "@random-knowledge/shared/plan-summary";
import { useTheme, type Palette } from "../../lib/theme";

/** The status word's colour: done, failed, up next, or waiting. */
function statusColor(theme: Palette, item: PlanItem, isNext: boolean): string {
  if (item.done) return theme.success;
  if (item.status === "error") return theme.rust;
  return isNext ? theme.accent : theme.fgMuted;
}

function PlanCell({ item, isNext, onOpen }: { item: PlanItem; isNext: boolean; onOpen: (key: string) => void }) {
  const theme = useTheme();
  const openable = item.status === "ready" && !item.done;
  return (
    <Pressable accessibilityRole="button" disabled={!openable} onPress={() => onOpen(item.key)} style={[styles.planCell, { borderColor: theme.border, backgroundColor: isNext ? theme.accentSoft : "transparent" }]}>
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <Text style={{ color: theme.accent, fontSize: 13, fontWeight: "900" }}>0{item.slot} · {item.category ? CATEGORIES[item.category] : `Lesson ${item.slot}`}</Text>
        <Text style={{ color: statusColor(theme, item, isNext), fontSize: 13, fontWeight: "900" }}>{planRowStatus(item)}</Text>
      </View>
      <Text style={{ color: openable ? theme.fgStrong : theme.fgMuted, fontSize: 18, fontWeight: "800", marginTop: 6 }}>{planItemTitle(item)}</Text>
      {item.error && <Text style={{ color: theme.rust, fontSize: 13, marginTop: 4 }}>{item.error}</Text>}
    </Pressable>
  );
}

export function TabletPlanStrip({ plan, onOpen }: { plan: PlanItem[]; onOpen: (key: string) => void }) {
  const theme = useTheme();
  const { next } = planSummary(plan);
  return (
    <View style={[styles.strip, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {plan.map((item) => <PlanCell key={item.key} item={item} isNext={item === next} onOpen={onOpen} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", borderBottomWidth: 1 },
  planCell: { flex: 1, borderRightWidth: 1, paddingHorizontal: 32, paddingTop: 22, paddingBottom: 24 },
  row: { flexDirection: "row", alignItems: "center" },
});
