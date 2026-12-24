import { readChatStream } from "@random-knowledge/shared/chat-stream-reader";
import { expect, it } from "vitest";

it("keeps reading when a reply's own text is the end marker", async () => {
  const chunks = [`data: ${JSON.stringify({ choices: [{ delta: { content: "[DONE]" } }] })}\n`, "data: [DONE]\n"];
  const reader = { read: async () => ({ done: false, value: new TextEncoder().encode(chunks.shift()) }) };
  await expect(readChatStream(reader, () => {})).resolves.toBe("[DONE]");
});
