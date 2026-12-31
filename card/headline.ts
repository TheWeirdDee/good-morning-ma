import type { Headline, Overlay } from "./spec.js";

export interface HeadlineDay { year: number; month: number; day: number; weekday: string }

/** Someone born on 29 February is greeted on the 28th in a year without one. */
export function isBirthday(born: { day: number; month: number }, today: { year: number; month: number; day: number }): boolean {
  const leap = new Date(Date.UTC(today.year, 1, 29)).getUTCDate() === 29;
  const day = born.month === 2 && born.day === 29 && !leap ? 28 : born.day;
  return born.month === today.month && day === today.day;
}

/** First match wins. */
export function chooseHeadline(today: HeadlineDay, born: { day: number; month: number } | null): Headline {
  if (born && isBirthday(born, today)) return "Happy Birthday";
  if (today.day === 1 && today.month === 1) return "Happy New Year";
  if (today.day === 1) return "Happy New Month";
  if (today.weekday === "Sunday") return "Happy Sunday";
  if (today.weekday === "Monday") return "Happy New Week";
  return "Good Morning";
}

export function chooseOverlay(headline: Headline, familyBirthday: boolean): Overlay {
  if (headline === "Happy Birthday" || familyBirthday) return "balloons";
  return headline === "Happy New Year" ? "fireworks" : "none";
}
