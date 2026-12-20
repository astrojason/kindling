import { StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { formatDateLabel } from "@random-knowledge/shared/date";
import { levelFor } from "@random-knowledge/shared/xp";
import { useTheme } from "../../lib/theme";

export function TabletHeader({ date, streakCount, xp }: { date: string; streakCount: number; xp: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.row}>
        <Text style={{ color: theme.fgStrong, fontSize: 20, fontWeight: "900" }}>Kindling</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 14, fontWeight: "700", marginLeft: 12 }}>{formatDateLabel(date)}</Text>
      </View>
      <View style={styles.row}>
        <View accessibilityLabel={`${streakCount} day streak`} style={[styles.row, { gap: 6, marginRight: 20 }]}>
          <SymbolView name="flame.fill" size={15} tintColor={theme.gold} />
          <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "800" }}>{streakCount} day streak</Text>
        </View>
        <View accessibilityLabel={`${xp} points, level ${levelFor(xp)}`} style={[styles.row, { gap: 6 }]}>
          <SymbolView name="star.fill" size={15} tintColor={theme.accent} />
          <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "800" }}>{xp.toLocaleString()} XP · Level {levelFor(xp)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 64, paddingHorizontal: 32, borderBottomWidth: 1 },
  row: { flexDirection: "row", alignItems: "center" },
});
