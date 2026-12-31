import { z } from "zod";
import { expected } from "../../content/lexicon.js";
import type { Store } from "../db/index.js";
import type { Heard } from "../listen/verdict.js";
import { callConnector } from "./gateway.js";

const answer = z.object({
  results: z.object({
    channels: z.array(z.object({
      alternatives: z.array(z.object({ transcript: z.string(), words: z.array(z.object({ confidence: z.number() })).default([]) })).min(1),
    })).min(1),
  }),
});

/**
 * Deepgram's own overall figure said 1.0 for a note it had partly misheard, so
 * confidence here is the mean of the words'.
 */
export async function transcribe(store: Store, audio: Uint8Array<ArrayBuffer>, mime: string, language: "en" | "yo" | "ha" | "sw"): Promise<Heard> {
  const query = new URLSearchParams({ model: "nova-3", smart_format: "true", language });
  if (language === "en") for (const word of expected) query.append("keyterm", word);
  const got = await callConnector(store, "deepgram", "/v1/listen", `?${query.toString()}`, { body: audio, type: mime, timeoutMs: 125_000 });
  const best = answer.parse(got.body).results.channels[0]?.alternatives[0];
  const words = best?.words ?? [];
  const confidence = words.length ? words.reduce((sum, w) => sum + w.confidence, 0) / words.length : 0;
  return { transcript: best?.transcript ?? "", confidence, listenMs: got.ms };
}
