/** Splits on sentence ends, but not inside "20,000.50" or after "Dr." */
export function sentences(transcript: string): string[] {
  return transcript.replace(/\s+/g, " ").split(/(?<=[.!?])(?<!\b(?:Mr|Mrs|Dr|St)\.)\s+/).map((s) => s.trim()).filter(Boolean);
}

export const plain = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Where a whole word or phrase starts, or -1. "weak" doesn't match "weakly" or "week". */
export function find(text: string, phrase: string): number {
  return plain(text).search(new RegExp(`(?<![\\p{L}\\p{N}])${escaped(phrase).replace(/ /g, "\\s+")}(?![\\p{L}\\p{N}])`, "u"));
}

export const has = (text: string, phrase: string) => find(text, phrase) >= 0;
