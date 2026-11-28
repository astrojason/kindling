import type { NoteMessage } from "@random-knowledge/shared/notes";
import { streamChatWith } from "@random-knowledge/shared/chat-stream-reader";
import { requestJson } from "@/lib/api-client";

/** Streams one recall-coach turn from /api/notes/chat as the signed-in user; see streamChatWith. */
export function streamChat(args: {
  token: string;
  noteContext: { what_it_said: string; why_it_matters: string; application: string };
  messages: NoteMessage[];
  onText: (textSoFar: string) => void;
  followUp?: boolean;
}): Promise<string> {
  return streamChatWith((url, init) => fetch(url, init), "", args);
}

/** Whether follow-up questions are on offer after a quiz (enough of today's tokens left); throws the server's reason otherwise. */
export async function followUpsAvailable(token: string): Promise<boolean> {
  const data = (await requestJson("/api/notes/chat", token)) as { followUps?: unknown };
  return data.followUps === true;
}
