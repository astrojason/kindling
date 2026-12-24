import { Text } from "react-native";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";

/** What a save says afterwards: the confirmation, or the full error. */
export function SaveResult({ saved, error }: { saved: string | null; error: string | null }) {
  const theme = useTheme();
  return (
    <>
      {saved && <Text accessibilityRole="alert" style={{ color: theme.success, fontSize: 13, fontWeight: "700", marginTop: 8 }}>{saved}</Text>}
      {error && <ErrorBox message={error} />}
    </>
  );
}
