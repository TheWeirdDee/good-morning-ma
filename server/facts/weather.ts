import { z } from "zod";
import type { Fact } from "../../card/spec.js";
import { copy } from "../../content/copy.js";
import { umbrellaAbove, weatherWords } from "../../content/weather-words.js";
import type { Place } from "../db/schema.js";
import { getJson, SourceError } from "../net.js";

const HOST = "https://api.open-meteo.com/v1/forecast";
const SOURCE = "Open-Meteo";
export const forecast = z.object({
  timezone: z.string(),
  current: z.object({ temperature_2m: z.number(), weather_code: z.number() }),
  daily: z.object({
    time: z.array(z.string()), weather_code: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()), precipitation_probability_max: z.array(z.number().nullable()),
  }),
});

export interface Weather { degrees: number; words: string; umbrella: boolean }

/** The day's weather, or the reason it can't go on a card. */
export function checkWeather(data: z.infer<typeof forecast>, day: string): Weather | string {
  const at = data.daily.time.indexOf(day);
  if (at < 0) return `the forecast is for ${data.daily.time[0] ?? "no day"}, not ${day}`;
  const degrees = data.daily.temperature_2m_max[at];
  const code = data.daily.weather_code[at];
  if (degrees == null || degrees < -70 || degrees > 60) return "the temperature is out of range";
  const words = code == null ? undefined : weatherWords.get(code);
  if (!words) return "the weather code isn't on the list";
  return { degrees: Math.round(degrees), words, umbrella: (data.daily.precipitation_probability_max[at] ?? 0) > umbrellaAbove };
}

export function weatherLine(city: string, weather: Weather): string {
  const line = copy.onCard.weather(city, weather.degrees, weather.words);
  return weather.umbrella ? `${line}, ${copy.onCard.umbrella}` : line;
}

export async function weatherFact(place: Place, day: string): Promise<{ fact: Fact; weather: Weather | null }> {
  const url = new URL(HOST);
  url.search = new URLSearchParams({
    latitude: String(place.lat), longitude: String(place.lon), current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,precipitation_probability_max", timezone: "auto", forecast_days: "2",
  }).toString();
  const failed = (note: string, latencyMs: number | null, fetchedAt: string | null): { fact: Fact; weather: null } =>
    ({ weather: null, fact: { kind: "weather", status: "failed", line: null, source: SOURCE, fetchedAt, latencyMs, note } });
  try {
    const got = await getJson(url, forecast);
    const weather = checkWeather(got.data, day);
    if (typeof weather === "string") return failed(weather, got.ms, got.at);
    return { weather, fact: { kind: "weather", status: "checked", line: weatherLine(place.name, weather), source: SOURCE, fetchedAt: got.at, latencyMs: got.ms, note: null } };
  } catch (error) {
    if (error instanceof SourceError) return failed(error.message, error.ms, new Date().toISOString());
    throw error;
  }
}
