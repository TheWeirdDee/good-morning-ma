export interface Day {
  /** 2026-12-31 */
  iso: string;
  year: number;
  month: number;
  day: number;
  weekday: string;
  /** Thursday, 31 December 2026 */
  long: string;
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

const two = (n: number) => String(n).padStart(2, "0");

export function dayOf(year: number, month: number, day: number): Day {
  const date = new Date(Date.UTC(year, month - 1, day));
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const weekday = weekdays[date.getUTCDay()] ?? weekdays[0];
  return { iso: `${y}-${two(m)}-${two(d)}`, year: y, month: m, day: d, weekday, long: `${weekday}, ${d} ${months[m - 1] ?? ""} ${y}` };
}

export function localDay(timezone: string, now: Date = new Date()): Day {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return dayOf(read("year"), read("month"), read("day"));
}

export const plusDays = (day: Day, count: number): Day => dayOf(day.year, day.month, day.day + count);

/** 06:00, or 06:00:04 with seconds. */
export function localTime(timezone: string, iso: string, seconds = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...(seconds ? { second: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Whether a local clock reads within `minutes` of a time like 06:00. */
export function isNear(timezone: string, time: string, minutes: number, now: Date = new Date()): boolean {
  const minuteOf = (clock: string) => { const [h = 0, m = 0] = clock.split(":").map(Number); return h * 60 + m; };
  const apart = Math.abs(minuteOf(localTime(timezone, now.toISOString())) - minuteOf(time));
  return Math.min(apart, 1440 - apart) <= minutes;
}
