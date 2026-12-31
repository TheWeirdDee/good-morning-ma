import type { ReplyResult } from "../db/schema.js";
import { dayOf, months, plusDays, type Day } from "../time.js";
import { plain, sentences } from "./text.js";

const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const monthNames = months.map((m) => m.toLowerCase());
const monthWord = monthNames.join("|");
const real = (year: number, month: number, day: number): Day | null => {
  const found = dayOf(year, month, day);
  return found.day === day && found.month === month ? found : null;
};
/** The next time this day of the month comes round, counting today. */
function nextNumbered(day: number, today: Day): Day | null {
  for (let ahead = 0; ahead < 12; ahead++) {
    const month = ((today.month - 1 + ahead) % 12) + 1;
    const found = real(today.year + Math.floor((today.month - 1 + ahead) / 12), month, day);
    if (found && found.iso >= today.iso) return found;
  }
  return null;
}
const nextIn = (month: number, day: number, today: Day): Day | null => {
  const found = real(today.year, month, day);
  return found && found.iso < today.iso ? real(today.year + 1, month, day) : found;
};

/** "We went on Sunday" is the Sunday just gone. */
const isOver = (before: string) => /\b(went|was|were|came|saw|did|had|visited|attended|since)\b/.test(before) && !/\b(will|would|hope|hoping|want|wanted|can|should|please|is|are|supposed)\b/.test(before);

const rules: readonly { pattern: RegExp; day: (match: RegExpMatchArray, today: Day) => Day | null }[] = [
  { pattern: /\bday after tomorrow\b/g, day: (_, today) => plusDays(today, 2) },
  { pattern: /(?<!day after )\btomorrow\b/g, day: (_, today) => plusDays(today, 1) },
  { pattern: /\b(?:today|tonight)\b/g, day: (_, today) => today },
  { pattern: /\bnext week\b/g, day: (_, today) => plusDays(today, 7) },
  {
    pattern: new RegExp(`\\b(last |next )?(${weekdays.join("|")})\\b`, "g"),
    day: (match, today) => {
      const wanted = weekdays.indexOf(match[2] ?? "");
      const now = weekdays.indexOf(today.weekday.toLowerCase());
      if (match[1] === "last " || (!match[1] && isOver((match.input ?? "").slice(0, match.index)))) return plusDays(today, -(((now - wanted + 6) % 7) + 1));
      return plusDays(today, ((wanted - now + 6) % 7) + 1);
    },
  },
  {
    pattern: new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${monthWord})\\b`, "g"),
    day: (match, today) => nextIn(monthNames.indexOf(match[2] ?? "") + 1, Number(match[1]), today),
  },
  {
    pattern: new RegExp(`\\b(${monthWord}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!,?\\d)`, "g"),
    day: (match, today) => nextIn(monthNames.indexOf(match[1] ?? "") + 1, Number(match[2]), today),
  },
  {
    pattern: new RegExp(`\\b(?:on |by |before )?the (\\d{1,2})(?:st|nd|rd|th)\\b(?! of (?:${monthWord})| (?:${monthWord}))`, "g"),
    day: (match, today) => nextNumbered(Number(match[1]), today),
  },
];

/** Dates she named, worked out from the day the note was sent. "Yesterday" is over, so it isn't listed. */
export function findDates(transcript: string, noteDay: Day): ReplyResult["dates"] {
  return sentences(transcript).flatMap((sentence) => {
    const seen = new Map<string, number>();
    for (const rule of rules) {
      for (const match of plain(sentence).matchAll(rule.pattern)) {
        const day = rule.day(match, noteDay);
        if (day && !seen.has(day.iso)) seen.set(day.iso, match.index);
      }
    }
    return [...seen].sort((a, b) => a[1] - b[1]).map(([iso]) => ({ iso, sentence }));
  });
}
