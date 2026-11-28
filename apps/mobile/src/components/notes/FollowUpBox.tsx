import { useState } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { Button } from "../ui";
import { Field } from "./Field";

export type FollowUpState = { kind: "checking" } | { kind: "on" } | { kind: "off" } | { kind: "error"; message: string };

/** After the closing assessment: ask the coach about the note, while enough of today's tokens remain. Mirrors the web's FollowUpBox. */
export function FollowUpBox({ state, busy, onAsk }: { state: FollowUpState; busy: boolean; onAsk: (question: string) => Promise<boolean> }) {
  const theme = useTheme();
  const [text, setText] = useState("");

  async function ask() {
    const question = text.trim();
    if (!question || busy) return;
    setText("");
    // A failed question comes back to the box, so it is not lost.
    if (!(await onAsk(question))) setText(question);
  }

  if (state.kind === "checking") return <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 14 }}>Checking whether follow-up questions are available…</Text>;
  if (state.kind === "error") return <View style={{ marginTop: 14 }}><ErrorBox message={`Could not check whether follow-up questions are available: ${state.message}`} /></View>;
  if (state.kind === "off") return <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 14 }}>Follow-up questions are paused for today: the token budget is nearly used up, and the rest is kept for lessons.</Text>;
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: theme.fgStrong, fontSize: 14, fontWeight: "800", marginBottom: 6 }}>Still curious? Ask a follow-up</Text>
      <Field label="Follow-up question" value={text} onChangeText={setText} editable={!busy} multiline placeholder="Ask about anything in the assessment…" />
      <Button title={busy ? "Thinking…" : "Ask"} variant="secondary" onPress={() => void ask()} disabled={busy || !text.trim()} />
    </View>
  );
}
