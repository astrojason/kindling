import { Pressable, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { planRowStatus, type PlanItem } from "@random-knowledge/shared/lesson-plan";
import { useTheme } from "../../lib/theme";

export function TabletPlanStrip({ plan, onOpen }: { plan: PlanItem[]; onOpen: (key: string) => void }) {
  const theme = useTheme();
  const next = plan.find((item) => item.status === "ready" && !item.done);
  return (
    <View style={[styles.strip, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {plan.map((item) => {
        const isNext = item === next;
        const openable = item.status === "ready" && !item.done;
        return (
          <Pressable key={item.key} accessibilityRole="button" disabled={!openable} onPress={() => onOpen(item.key)} style={[styles.planCell, { borderColor: theme.border, backgroundColor: isNext ? theme.accentSoft : "transparent" }]}>
            <View style={[styles.row, { justifyContent: "space-between" }]}>
              <Text style={{ color: theme.accent, fontSize: 13, fontWeight: "900" }}>0{item.slot} · {item.category ? CATEGORIES[item.category] : `Lesson ${item.slot}`}</Text>
              <Text style={{ color: item.done ? theme.success : item.status === "error" ? theme.rust : isNext ? theme.accent : theme.fgMuted, fontSize: 13, fontWeight: "900" }}>{planRowStatus(item)}</Text>
            </View>
            <Text style={{ color: item.done || item.status !== "ready" ? theme.fgMuted : theme.fgStrong, fontSize: 18, fontWeight: "800", marginTop: 6 }}>
              {item.title ?? (item.status === "error" ? "Could not prepare this lesson" : "Getting this lesson ready")}
            </Text>
            {item.error && <Text style={{ color: theme.rust, fontSize: 13, marginTop: 4 }}>{item.error}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", borderBottomWidth: 1 },
  planCell: { flex: 1, borderRightWidth: 1, paddingHorizontal: 32, paddingTop: 22, paddingBottom: 24 },
  row: { flexDirection: "row", alignItems: "center" },
});
