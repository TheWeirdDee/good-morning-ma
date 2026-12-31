import { currencies } from "../../content/lexicon.js";
import type { ReplyResult } from "../db/schema.js";
import { plain, sentences } from "./text.js";

const small: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const scales: Record<string, number> = { hundred: 100, k: 1000, thousand: 1000, million: 1_000_000 };
const numberWord = Object.keys(small).join("|");
const scaleWord = Object.keys(scales).join("|");
const signs = "₦$£€";
const currencyWords = currencies.flatMap((c) => c.words).filter((w) => /^[a-z]/.test(w)).join("|");
const number = `(?:\\d[\\d,]*(?:\\.\\d+)?|(?:${numberWord}|a)(?=[\\s-])(?:[\\s-]+(?:and\\s+)?(?:${numberWord}|hundred|thousand))*)`;
const pattern = new RegExp(`(?<![\\p{L}\\p{N}])([${signs}]|n(?=\\d))?\\s*(${number})\\s*(${scaleWord})?(?![\\p{L}\\p{N}])(?:\\s+(?:of\\s+)?(${currencyWords})(?![\\p{L}]))?`, "gu");

/** "20,000", "twenty thousand" and "two hundred and fifty" all become a number. */
export function readNumber(text: string): number | null {
  if (/^\d/.test(text)) {
    const value = Number(text.replace(/,/g, ""));
    return Number.isFinite(value) ? value : null;
  }
  let total = 0;
  let group = 0;
  for (const word of text.split(/[\s-]+/)) {
    if (word === "and") continue;
    if (word === "a") { group = 1; continue; }
    const scale = scales[word];
    if (scale === 100) group = (group || 1) * 100;
    else if (scale) { total += (group || 1) * scale; group = 0; }
    else {
      const value = small[word];
      if (value === undefined) return null;
      group += value;
    }
  }
  return total + group || null;
}

const nameOf = (mark: string | undefined) => (mark === "n" ? "naira" : currencies.find((c) => mark !== undefined && c.words.includes(mark))?.name);

/** A number beside a currency, or beside "k", "thousand" or "million". */
export function findAmounts(transcript: string): ReplyResult["amounts"] {
  return sentences(transcript).flatMap((sentence) => [...plain(sentence).matchAll(pattern)].flatMap((match) => {
    const [, sign, digits = "", scale, word] = match;
    const currency = nameOf(sign) ?? nameOf(word);
    const big = scale ? scales[scale] : undefined;
    const spelled = /\b(hundred|thousand)\b/.test(digits);
    if (!currency && !big && !spelled) return [];
    // "A thousand times" and "one in a million" are blessings, not money.
    if (!currency && (/^(a|one)$/.test(digits.trim()) || /^a\s/.test(digits))) return [];
    const base = readNumber(digits);
    if (base === null) return [];
    return [{ value: (base * (big ?? 1)).toLocaleString("en-GB"), currency: currency ?? "", sentence }];
  }));
}
