import { z } from "zod";
import type { Place } from "../db/schema.js";
import { getJson, type Answer } from "../net.js";
import { isTimezone } from "../time.js";

const HOST = "https://geocoding-api.open-meteo.com/v1/search";
const answer = z.object({
  results: z.array(z.object({
    name: z.string(), latitude: z.number(), longitude: z.number(), timezone: z.string().optional(),
    admin1: z.string().optional(), country: z.string().optional(), population: z.number().optional(),
  })).optional(),
});

export type Found = { kind: "one"; place: Place } | { kind: "several"; places: Place[] } | { kind: "none" };

/** Letters only, no case and no accents, so "ìbàdàn" finds Ibadan. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]+/gu, " ").trim();

/**
 * One place when only one fits, or when the first is a real city and at least
 * ten times bigger than any other with the same name. Otherwise a pick list.
 */
export function choosePlace(query: string, results: NonNullable<z.infer<typeof answer>["results"]>): Found {
  const usable = results.flatMap((r) => r.timezone && isTimezone(r.timezone)
    ? [{ population: r.population ?? 0, place: { name: r.name, admin1: r.admin1 ?? "", country: r.country ?? "", lat: r.latitude, lon: r.longitude, timezone: r.timezone } satisfies Place }]
    : []);
  const [first, ...rest] = usable;
  if (!first) return { kind: "none" };
  const exact = plain(first.place.name) === plain(query);
  const biggest = Math.max(0, ...rest.map((r) => r.population));
  if (!rest.length || (exact && first.population >= 50_000 && first.population >= biggest * 10)) return { kind: "one", place: first.place };
  return { kind: "several", places: usable.slice(0, 5).map((r) => r.place) };
}

export async function findCity(query: string): Promise<Answer<Found>> {
  const url = new URL(HOST);
  url.search = new URLSearchParams({ name: query, count: "5", language: "en", format: "json" }).toString();
  const found = await getJson(url, answer);
  return { ...found, data: choosePlace(query, found.data.results ?? []) };
}
