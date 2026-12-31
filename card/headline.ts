import type { Headline, Overlay } from "./spec.js";

export interface HeadlineDay { month: number; day: number; weekday: string }

/** First match wins. */
export function chooseHeadline(today: HeadlineDay, born: { day: number; month: number } | null): Headline {
  if (born && born.day === today.day && born.month === today.month) return "Happy Birthday";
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
