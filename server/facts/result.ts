import { z } from "zod";
import type { Fact } from "../../card/spec.js";
import { copy } from "../../content/copy.js";
import type { Store } from "../db/index.js";
import { getJson, SourceError } from "../net.js";
import { localDay, localTime, plusDays, type Day } from "../time.js";

const HOST = "https://www.thesportsdb.com/api/v1/json/123";
const SOURCE = "TheSportsDB";
const teams = z.object({ teams: z.array(z.object({ idTeam: z.string(), strTeam: z.string(), strSport: z.string() })).nullable() });
export const lastEvents = z.object({
  results: z.array(z.object({
    strHomeTeam: z.string(), strAwayTeam: z.string(), idHomeTeam: z.string(), idAwayTeam: z.string(),
    intHomeScore: z.string().nullable(), intAwayScore: z.string().nullable(),
    strStatus: z.string().nullable(), strTimestamp: z.string().nullable(),
  })).nullable(),
});
type Event = NonNullable<z.infer<typeof lastEvents>["results"]>[number];

const finished = new Set(["FT", "AET", "PEN", "Match Finished"]);
const score = (text: string | null) => (text !== null && /^\d{1,2}$/.test(text) ? Number(text) : null);

/** The line for a match her club finished yesterday, or why there isn't one. */
export function checkResult(event: Event | undefined, teamId: string, today: Day, timezone: string): { line: string } | { none: string } | { failed: string } {
  if (!event) return { none: "no recent match listed" };
  if (event.idHomeTeam !== teamId && event.idAwayTeam !== teamId) return { failed: "the match isn't her club's" };
  const start = event.strTimestamp ? new Date(`${event.strTimestamp.replace(/(Z|[+-]00:00)$/, "")}Z`) : null;
  if (!start || Number.isNaN(start.getTime())) return { failed: "the match has no date" };
  if (localDay(timezone, start).iso !== plusDays(today, -1).iso) return { none: "no match yesterday" };
  if (!finished.has(event.strStatus ?? "")) return { none: "the match hasn't finished" };
  const home = score(event.intHomeScore);
  const away = score(event.intAwayScore);
  if (home === null || away === null) return { failed: "a score is missing" };
  return { line: copy.onCard.result(event.strHomeTeam, home, away, event.strAwayTeam, Number(localTime(timezone, start.toISOString()).slice(0, 2)) >= 17) };
}

export async function resultFact(store: Store, club: string | null, today: Day, timezone: string): Promise<Fact> {
  const base = { kind: "result", source: SOURCE, line: null, fetchedAt: null, latencyMs: null, note: null } as const;
  if (!club) return { ...base, status: "off", note: "no club chosen" };
  try {
    const key = `team:${club.toLowerCase()}`;
    let id = store.kept.get(key);
    if (!id) {
      const url = new URL(`${HOST}/searchteams.php`);
      url.search = new URLSearchParams({ t: club }).toString();
      const got = await getJson(url, teams);
      id = got.data.teams?.find((t) => t.strSport === "Soccer" && t.strTeam.toLowerCase() === club.toLowerCase())?.idTeam ?? null;
      if (!id) return { ...base, status: "failed", fetchedAt: got.at, latencyMs: got.ms, note: "the club wasn't found" };
      store.kept.set(key, id);
    }
    const got = await getJson(new URL(`${HOST}/eventslast.php?id=${encodeURIComponent(id)}`), lastEvents);
    const checked = checkResult(got.data.results?.[0], id, today, timezone);
    const when = { fetchedAt: got.at, latencyMs: got.ms };
    if ("line" in checked) return { ...base, ...when, status: "checked", line: checked.line };
    if ("none" in checked) return { ...base, ...when, status: "none", note: checked.none };
    return { ...base, ...when, status: "failed", note: checked.failed };
  } catch (error) {
    if (error instanceof SourceError) return { ...base, status: "failed", fetchedAt: new Date().toISOString(), latencyMs: error.ms, note: error.message };
    throw error;
  }
}
