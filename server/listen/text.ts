/** Splits on sentence ends, but not inside "20,000.50" or after "Dr." */
export function sentences(transcript: string): string[] {
  return transcript.replace(/\s+/g, " ").split(/(?<=[.!?])(?<!\b(?:Mr|Mrs|Dr|St)\.)\s+/).map((s) => s.trim()).filter(Boolean);
}

export const plain = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'");

const compiled = new Map<string, RegExp>();
function whole(phrase: string): RegExp {
  let made = compiled.get(phrase);
  if (!made) compiled.set(phrase, (made = new RegExp(`(?<![\\p{L}\\p{N}])(?:${phrase})(?![\\p{L}\\p{N}])`, "gu")));
  return made;
}

/** Takes phrases out of a text, leaving a comma so the words around them don't join up. */
export const without = (text: string, phrases: readonly string[]) => phrases.reduce((left, phrase) => left.replace(whole(phrase), ","), plain(text).replace(/\s+/g, " "));

/** Where a whole word or phrase from the word lists starts, or -1. "weak" doesn't match "weakly" or "week". */
export function find(text: string, phrase: string): number {
  return plain(text).search(whole(phrase));
}

export const has = (text: string, phrase: string) => find(text, phrase) >= 0;
