import { z } from "zod";
import type { Place } from "../db/schema.js";
import { getJson, type Answer } from "../net.js";
import { isTimezone } from "../time.js";

const HOST = "https://geocoding-api.open-meteo.com/v1/search";
const answer = z.object({
  results: z.array(z.object({
    name: z.string(), latitude: z.number(), longitude: z.number(), timezone: z.string().optional(),
    admin1: z.string().optional(), country: z.string().optional(), country_code: z.string().optional(), feature_code: z.string().optional(), population: z.number().optional(),
  })).optional(),
});

export type Found = { kind: "one"; place: Place } | { kind: "several"; places: Place[] } | { kind: "none" };

/** Letters only, no case and no accents, so "ìbàdàn" finds Ibadan. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]+/gu, " ").trim();

/** People say UK and USA. The source says United Kingdom, GB and US. */
const shortNames: Record<string, string> = { uk: "gb", usa: "us", uae: "ae", england: "gb", scotland: "gb", wales: "gb" };

/** Whole words only: "us" is the United States, not part of "Austria". "Oyo State" also finds "Oyo". */
function isIn(region: string, part: string | undefined): boolean {
  const name = plain(part ?? "");
  if (!name) return false;
  return name === region || name === shortNames[region] || (region.length > 2 && ` ${name} `.includes(` ${region} `)) || (name.length > 2 && ` ${region} `.includes(` ${name} `));
}

/** "London, UK" is a town and where it is. */
export function splitQuery(query: string): { town: string; region: string } {
  const [town = "", ...rest] = query.split(",");
  return { town: town.trim(), region: plain(rest.join(" ")) };
}

/**
 * One place when only one fits, or when the first is a real city and at least
 * ten times bigger than any other with the same name. Otherwise a pick list,
 * and always one when no town is in the region asked for.
 */
export function choosePlace(query: string, results: NonNullable<z.infer<typeof answer>["results"]>): Found {
  const { town, region } = splitQuery(query);
  // Airports and stations share a city's name. Towns are PPL codes.
  const towns = results.filter((r) => !r.feature_code || r.feature_code.startsWith("PPL"));
  const near = towns.filter((r) => [r.admin1, r.country, r.country_code].some((part) => isIn(region, part)));
  const usable = (region && near.length ? near : towns).flatMap((r) => r.timezone && isTimezone(r.timezone)
    ? [{ population: r.population ?? 0, place: { name: r.name, admin1: r.admin1 ?? "", country: r.country ?? "", lat: r.latitude, lon: r.longitude, timezone: r.timezone } satisfies Place }]
    : []);
  const [first, ...rest] = usable;
  if (!first) return { kind: "none" };
  const exact = plain(first.place.name) === plain(town);
  const biggest = Math.max(0, ...rest.map((r) => r.population));
  if (region && !near.length) return { kind: "several", places: usable.slice(0, 5).map((r) => r.place) };
  if (!rest.length || (exact && first.population >= 50_000 && first.population >= biggest * 10)) return { kind: "one", place: first.place };
  return { kind: "several", places: usable.slice(0, 5).map((r) => r.place) };
}

export async function findCity(query: string): Promise<Answer<Found>> {
  const got = await search(query);
  // "Abuja FCT" isn't a name the source knows, but "Abuja" is.
  const words = query.trim().split(/\s+/);
  return got.data.kind === "none" && !query.includes(",") && words.length > 1 ? search(`${words.slice(0, -1).join(" ")}, ${words.at(-1) ?? ""}`) : got;
}

async function search(query: string): Promise<Answer<Found>> {
  const url = new URL(HOST);
  url.search = new URLSearchParams({ name: splitQuery(query).town, count: "10", language: "en", format: "json" }).toString();
  const found = await getJson(url, answer);
  return { ...found, data: choosePlace(query, found.data.results ?? []) };
}
