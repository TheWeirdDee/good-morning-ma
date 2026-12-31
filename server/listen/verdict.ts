import { copy } from "../../content/copy.js";
import { askPhrases, callMe, concerns, gladWords, greetingWords, harmless, heavy, neutral, urgent } from "../../content/lexicon.js";
import type { ReplyResult } from "../db/schema.js";
import type { Day } from "../time.js";
import { findAmounts } from "./amounts.js";
import { findDates } from "./dates.js";
import { find, has, plain, sentences, without } from "./text.js";

/** The reason to call her, or null. */
export function findConcern(transcript: string): string | null {
  const heard = without(transcript, harmless);
  for (const concern of concerns) {
    if (concern.words.some((word) => has(heard, word))) {
      return concern.thing ? copy.call.mentioned(concern.thing) : copy.call.notWell;
    }
  }
  if (callMe.some((phrase) => has(heard, phrase))) return copy.call.askedToCall;
  return urgent.some((word) => has(heard, word)) ? copy.call.urgent : null;
}

const hears = (text: string, phrases: readonly string[]) => phrases.some((phrase) => has(text, phrase));

/**
 * She said something glad, beyond "good morning", and nothing the rules can't
 * place. "Thank you. It is on my neck now." has a sentence no list knows, so it isn't fine.
 */
function isWell(transcript: string): boolean {
  const all = sentences(transcript);
  const calm = all.every((sentence) => !hears(without(sentence, harmless), heavy) && hears(sentence, [...gladWords, ...greetingWords, ...neutral, ...harmless]));
  return calm && all.some((sentence) => hears(without(sentence, [...harmless, ...greetingWords]), gladWords));
}

export function findAsks(transcript: string): ReplyResult["asks"] {
  return sentences(transcript).flatMap((sentence) => {
    const first = askPhrases.map((phrase) => find(sentence, phrase)).filter((at) => at >= 0).sort((a, b) => a - b)[0];
    if (first === undefined) return [];
    const text = sentence.slice(first).replace(/^please\s+/i, "").replace(/[.!?]+$/, "");
    return [{ text: text.charAt(0).toUpperCase() + text.slice(1), sentence }];
  });
}

export interface Heard { transcript: string; confidence: number; listenMs: number }

/**
 * Code decides, in this order: a worry is Call, a poor recording is Unsure,
 * anything she asked for is Asked, and a note that is glad throughout is Well. The rest is Unsure:
 * silence from a word list is no proof that she is fine. The words are English,
 * so any other language is Unsure and the sender listens for themselves.
 */
export function decide(heard: Heard, noteDay: Day, language: "en" | "yo" | "ha" | "sw"): ReplyResult {
  const { transcript, confidence, listenMs } = heard;
  const nothing = { reason: null, transcript, confidence, asks: [], dates: [], amounts: [], listenMs };
  if (language !== "en") return { ...nothing, verdict: "unsure" };
  const found = { transcript, confidence, listenMs, asks: findAsks(transcript), dates: findDates(transcript, noteDay), amounts: findAmounts(transcript) };
  const reason = findConcern(transcript);
  if (reason) return { ...found, reason, verdict: "call" };
  if (!plain(transcript).trim() || confidence < 0.6) return { ...found, reason: null, verdict: "unsure" };
  // "I am happy today" and "we went last Sunday" aren't requests, so only a day still to come counts.
  const asked = found.asks.length > 0 || found.amounts.length > 0 || found.dates.some((d) => d.iso > noteDay.iso);
  return { ...found, reason: null, verdict: asked ? "asked" : isWell(transcript) ? "well" : "unsure" };
}
