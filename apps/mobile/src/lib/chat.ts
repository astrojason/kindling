import { fetch as streamingFetch } from "expo/fetch";
import { streamChatWith } from "@random-knowledge/shared/chat-stream-reader";
import type { NoteMessage } from "@random-knowledge/shared/notes";
import { API_BASE_URL, requestJson } from "./api";

/**
 * Streams one recall-coach turn from the site's /api/notes/chat as the signed-in user. React Native's own
 * fetch cannot stream a response, so this uses Expo's; see streamChatWith.
 */
export async function streamChat(args: {
  token: string;
  noteContext: { what_it_said: string; why_it_matters: string; application: string };
  messages: NoteMessage[];
  onText: (textSoFar: string) => void;
  /** A question after the closing assessment: answered, not quizzed or rated. */
  followUp?: boolean;
}): Promise<string> {
  if (!API_BASE_URL) throw new Error("EXPO_PUBLIC_API_BASE_URL is not set.");
  return streamChatWith(streamingFetch, API_BASE_URL, args);
}

/** Whether follow-up questions are on offer after a quiz (enough of today's tokens left); throws the server's reason otherwise. */
export async function followUpsAvailable(token: string): Promise<boolean> {
  const data = (await requestJson("/api/notes/chat", token)) as { followUps?: unknown };
  return data.followUps === true;
}
