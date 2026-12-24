import { Pressable, Text, type StyleProp, type ViewStyle } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTheme } from "../lib/theme";
import { TABS, type Tab } from "./tabs";

interface Props {
  active: Tab;
  onChange: (tab: Tab) => void;
  iconSize: number;
  labelWeight: "700" | "800";
  itemStyle: (selected: boolean) => StyleProp<ViewStyle>;
}

/** The tabs themselves, for the phone's bottom bar and the tablet's side column. */
export function NavTabs({ active, onChange, iconSize, labelWeight, itemStyle }: Props) {
  const theme = useTheme();
  return TABS.map((tab) => {
    const selected = tab.key === active;
    const color = selected ? theme.accent : theme.fgMuted;
    return (
      <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => onChange(tab.key)} style={itemStyle(selected)}>
        <SymbolView name={tab.icon} size={iconSize} tintColor={color} />
        <Text style={{ color, fontSize: 11, fontWeight: labelWeight }}>{tab.label}</Text>
      </Pressable>
    );
  });
}
