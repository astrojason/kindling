import type { NoteMessage } from "./notes";

interface ChatChunk {
  error?: string;
  choices?: Array<{ delta?: { content?: string } }>;
}

/** The part of a streaming response body this needs, so the web's fetch and the mobile app's streaming fetch both fit. */
export interface ChunkReader {
  read(): Promise<{ done: boolean; value?: Uint8Array }>;
}

/** The text one server-sent-event line adds ("" for a line that carries nothing), or null at the end of the stream. */
function parseLine(line: string): string | null {
  if (!line.startsWith("data: ")) return "";
  const payload = line.slice(6).trim();
  if (payload === "[DONE]") return null;

  let chunk: ChatChunk;
  try {
    chunk = JSON.parse(payload);
  } catch {
    throw new Error(`Malformed chunk in the chat stream: ${payload.slice(0, 120)}`);
  }
  if (chunk.error) throw new Error(chunk.error);
  return chunk.choices?.[0]?.delta?.content ?? "";
}

/** The stream's lines, as they arrive. Throws if the connection ends first. */
async function* readLines(reader: ChunkReader): AsyncGenerator<string, never> {
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) throw new Error("The chat stream ended unexpectedly before it finished.");
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    yield* lines;
  }
}

/**
 * Reads a /api/notes/chat server-sent-event stream to the end and returns the whole reply, calling `onText` with
 * the text so far. Nothing is swallowed: an error event from the server, a malformed chunk, or a connection that
 * drops before the stream finishes all throw with the reason.
 */
export async function readChatStream(reader: ChunkReader, onText: (textSoFar: string) => void): Promise<string> {
  let text = "";
  for await (const line of readLines(reader)) {
    const delta = parseLine(line);
    if (delta === null) break;
    if (delta) {
      text += delta;
      onText(text);
    }
  }
  return text;
}

/** The part of a fetch response this needs, so the web's fetch and the mobile app's streaming fetch both fit. */
export interface ChatResponse {
  ok: boolean;
  status: number;
  body: { getReader(): ChunkReader } | null;
  json(): Promise<{ error?: string }>;
}

export type ChatFetch = (url: string, init: { method: "POST"; headers: Record<string, string>; body: string }) => Promise<ChatResponse>;

/**
 * Streams one recall-coach turn from `${baseUrl}/api/notes/chat` as the signed-in user and returns the whole
 * reply, calling `onText` with the text so far. A non-OK response throws the server's message; see
 * readChatStream for the rest. `baseUrl` is "" on the web and the site's address in the mobile app.
 */
export async function streamChatWith(
  fetchImpl: ChatFetch,
  baseUrl: string,
  {
    token,
    noteContext,
    messages,
    onText,
    followUp = false,
  }: {
    token: string;
    noteContext: { what_it_said: string; why_it_matters: string; application: string };
    messages: NoteMessage[];
    onText: (textSoFar: string) => void;
    /** A question after the closing assessment: answered, not quizzed or rated. */
    followUp?: boolean;
  },
): Promise<string> {
  const res = await fetchImpl(`${baseUrl}/api/notes/chat`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ noteContext, messages, ...(followUp && { followUp: true }) }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  if (!res.body) throw new Error("The chat response had no response body.");
  return readChatStream(res.body.getReader(), onText);
}
