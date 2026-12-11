import { test } from "node:test";
import assert from "node:assert/strict";
import type { StreamEvent } from "@/types";
import { readEvents } from "./stream";

function responseFrom(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body);
}

test("readEvents joins lines split across chunks and skips bad lines", async () => {
  const res = responseFrom([
    '{"type":"status","searchQuery":"a"}\n{"type":"del',
    'ta","content":"hi"}\n\nnot json\n{"type":"done"}',
  ]);
  const events: StreamEvent[] = [];
  for await (const event of readEvents(res)) events.push(event);
  assert.deepEqual(events, [
    { type: "status", searchQuery: "a" },
    { type: "delta", content: "hi" },
    { type: "done" },
  ]);
});
