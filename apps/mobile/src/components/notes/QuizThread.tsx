import { StyleSheet, Text, View } from "react-native";
import type { NoteMessage } from "@random-knowledge/shared/notes";
import { parseSessionReply } from "@random-knowledge/shared/session-protocol";
import { radius, useTheme } from "../../lib/theme";
import { MarkdownBody } from "./MarkdownBody";

/** The conversation so far, with the reply being streamed at the end. */
export function QuizThread({ messages, streaming, streamText }: { messages: NoteMessage[]; streaming: boolean; streamText: string }) {
  const theme = useTheme();
  return (
    <View style={styles.thread}>
      {messages.map((m, i) =>
        m.role === "assistant" ? (
          <View key={i} style={[styles.coach, { backgroundColor: theme.accentSoft }]}><MarkdownBody>{m.content}</MarkdownBody></View>
        ) : (
          <Text key={i} style={[styles.user, { color: theme.fg, borderColor: theme.border }]}>{m.content}</Text>
        ),
      )}
      {streaming && (
        <View style={[styles.coach, { backgroundColor: theme.accentSoft }]}>
          {streamText ? <MarkdownBody>{parseSessionReply(streamText).display}</MarkdownBody> : <Text style={{ color: theme.fgMuted }}>Thinking…</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thread: { gap: 10, marginTop: 14 },
  coach: { borderRadius: radius.sm, padding: 12 },
  user: { borderWidth: 1, borderRadius: radius.sm, padding: 12, marginLeft: 28, fontSize: 15 },
});
