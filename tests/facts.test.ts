import { describe, expect, it, vi, afterEach } from "vitest";
import { chooseHeadline, chooseOverlay } from "../card/headline.js";
import { seeded } from "../card/random.js";
import { greetings } from "../content/greetings.js";
import { choosePlace } from "../server/facts/geocode.js";
import { fixedGreeting, flatten, greetingFact, rejectGreeting, relationIn } from "../server/facts/greeting.js";
import { checkResult, resultFact } from "../server/facts/result.js";
import { checkWeather, weatherFact, weatherLine } from "../server/facts/weather.js";
import { chooseStyle, chooseVerse, verseLists } from "../server/cards/choose.js";
import { openStore } from "../server/db/index.js";
import { recipientInput } from "../server/db/schema.js";
import { dayOf, localDay, plusDays } from "../server/time.js";

afterEach(() => { vi.unstubAllGlobals(); });
const lagos = { name: "Lagos", admin1: "Lagos", country: "Nigeria", lat: 6.45, lon: 3.39, timezone: "Africa/Lagos" };

describe("the headline", () => {
  const born = { day: 1, month: 1 };
  it.each([
    [dayOf(2027, 1, 1), born, "Happy Birthday"], [dayOf(2027, 1, 1), null, "Happy New Year"],
    [dayOf(2027, 2, 1), null, "Happy New Month"], [dayOf(2026, 11, 1), null, "Happy New Month"],
    [dayOf(2027, 1, 3), null, "Happy Sunday"], [dayOf(2027, 1, 4), null, "Happy New Week"],
    [dayOf(2026, 12, 31), null, "Good Morning"], [dayOf(2027, 1, 3), { day: 3, month: 1 }, "Happy Birthday"],
  ] as const)("%o", (day, birthday, headline) => { expect(chooseHeadline(day, birthday)).toBe(headline); });
  it("adds balloons for any birthday and fireworks for New Year", () => {
    expect(chooseOverlay("Happy Birthday", false)).toBe("balloons");
    expect(chooseOverlay("Good Morning", true)).toBe("balloons");
    expect(chooseOverlay("Happy New Year", false)).toBe("fireworks");
    expect(chooseOverlay("Happy Sunday", false)).toBe("none");
  });
});

describe("weather", () => {
  const data = (time: string, code: number | null, max: number | null, rain: number) => ({
    timezone: "Africa/Lagos", current: { temperature_2m: 29, weather_code: 0 },
    daily: { time: [time], weather_code: [code], temperature_2m_max: [max], precipitation_probability_max: [rain] },
  });
  it("writes the line", () => {
    const sunny = checkWeather(data("2026-12-31", 0, 31.4, 10), "2026-12-31");
    if (typeof sunny === "string") throw new Error(sunny);
    expect(weatherLine("Lagos", sunny)).toBe("Lagos today: 31° and sunny");
    const wet = checkWeather(data("2026-12-31", 80, 31.4, 61), "2026-12-31");
    if (typeof wet === "string") throw new Error(wet);
    expect(weatherLine("Lagos", wet)).toBe("Lagos today: 31° and light rain, carry your umbrella");
  });
  it.each([[data("2026-12-30", 0, 31, 0)], [data("2026-12-31", 42, 31, 0)], [data("2026-12-31", 0, 400, 0)], [data("2026-12-31", null, 31, 0)], [data("2026-12-31", 0, null, 0)]])("rejects a stale, unknown or impossible one", (bad) => {
    expect(typeof checkWeather(bad, "2026-12-31")).toBe("string");
  });
  it("fails without a line when the host can't be reached", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("fetch failed", { cause: { code: "EAI_AGAIN" } })));
    const { fact, weather } = await weatherFact(lagos, "2026-12-31");
    expect(weather).toBeNull();
    expect(fact).toMatchObject({ status: "failed", line: null, note: "Could not resolve host: api.open-meteo.com" });
  });
});

describe("last night's result", () => {
  const event = { strHomeTeam: "Arsenal", strAwayTeam: "Chelsea", idHomeTeam: "1", idAwayTeam: "2", intHomeScore: "2", intAwayScore: "1", strStatus: "FT", strTimestamp: "2026-12-30T20:00:00" };
  const check = (change: Partial<typeof event>, team = "1") => checkResult({ ...event, ...change }, team, dayOf(2026, 12, 31), "Africa/Lagos");
  it("is drawn when her club finished yesterday", () => { expect(check({})).toEqual({ line: "Arsenal 2 - 1 Chelsea last night" }); });
  it("is none for an older match, an unfinished one, or no match", () => {
    expect(check({ strTimestamp: "2026-12-20T16:30:00" })).toHaveProperty("none");
    expect(check({ strStatus: "2H" })).toHaveProperty("none");
    expect(checkResult(undefined, "1", dayOf(2026, 12, 31), "Africa/Lagos")).toHaveProperty("none");
  });
  it("fails for another club's match or a missing score", () => {
    expect(check({}, "9")).toHaveProperty("failed");
    expect(check({ intHomeScore: "" })).toHaveProperty("failed");
  });
  it("is off with no club", async () => {
    expect((await resultFact(openStore(null), null, dayOf(2026, 12, 31), "Africa/Lagos")).status).toBe("off");
  });
});

describe("the greeting", () => {
  it.each([
    ["Too short.", "160"], ["You are my number 1 mother in the world.", "digit"], ["Visit www.example.com for a lovely day.", "link"],
    ["Have a lovely day my dear mother 🌹", "emoji"], ["Have a lovely day #blessed my mother", "hashtag"],
    ["Have a <b>lovely</b> day my dear mother.", "plain punctuation"], [`${"May your day be sweet. ".repeat(9)}`, "160"],
    ["Good morning Mummy, I love you so much.", "twice"], ["Happy new year, Mummy. I love you so much.", "twice"], ["Have a cosy day today, my dear mother.", "cosy"], ["Sending you so much love from all of us.", "us"], ["I hope the rain is gentle on you today.", "rain"],
  ])("rejects %s", (text, why) => { expect(rejectGreeting(text, [])).toContain(why); });
  it("rejects a repeat whatever its case and punctuation", () => {
    expect(rejectGreeting("May your day be sweet, Mummy!", ["may your day be sweet mummy"])).toContain("repeat");
    expect(rejectGreeting("May your day be sweet, Mummy!", Array.from({ length: 31 }, (_, i) => (i === 30 ? "may your day be sweet mummy" : "x")))).toBeNull();
  });
  it("has a fixed list that passes its own checks, longer than the memory of 30", () => {
    for (const greeting of greetings) expect(rejectGreeting(greeting, []), greeting).toBeNull();
    expect(new Set(greetings.map(flatten)).size).toBeGreaterThan(30);
  });
  it("falls back to the fixed list when the model's line fails twice", async () => {
    const replies = [{ connections: [{ provider: "gemini", gateway_base_url: "http://gateway" }] }];
    const fetched = vi.fn((url: string | URL) => Promise.resolve(new Response(JSON.stringify(
      String(url).endsWith("/list") ? replies[0] : { candidates: [{ content: { parts: [{ text: JSON.stringify({ greeting: "Good morning number 1 mother of the year!" }) }] } }] },
    ))));
    vi.stubGlobal("fetch", fetched);
    const store = openStore(null);
    const { fact, text } = await greetingFact(store, { calledName: "Mummy", headline: "Good Morning", relation: null }, [], seeded(1));
    expect(greetings).toContain(text);
    expect(fact).toMatchObject({ status: "failed", source: "fixed list" });
    expect(store.calls.last(10)).toHaveLength(2);
  });
  it("tells the model only the family word of the sign-off", () => {
    expect(relationIn("From your daughter, Divine")).toBe("daughter");
    expect(relationIn("Love, Divine")).toBeNull();
  });
});

it("repeats nothing over 60 mornings", () => {
  const random = seeded(99);
  let day = dayOf(2027, 1, 1);
  const verses: string[] = [];
  const said: string[] = [];
  let style: ReturnType<typeof chooseStyle> | null = null;
  const list = verseLists.proverbs;
  for (let morning = 0; morning < 60; morning++, day = plusDays(day, 1)) {
    const next = chooseStyle(day.weekday, "rose", style, random);
    expect(next).not.toBe(style);
    if (day.weekday === "Sunday") expect(next).toBe("royal-blessing");
    style = next;
    const verse = chooseVerse(list, verses, random).text;
    expect(verses.slice(Math.floor(morning / list.length) * list.length)).not.toContain(verse);
    verses.push(verse);
    const greeting = fixedGreeting(said, random);
    expect(said.slice(0, 30)).not.toContain(greeting);
    said.unshift(greeting);
  }
});

describe("choosing the city", () => {
  const row = (admin1: string, population?: number) => ({ name: "Ibadan", latitude: 7, longitude: 3, timezone: "Africa/Lagos", admin1, country: "Nigeria", ...(population ? { population } : {}) });
  it("takes a far bigger city at once", () => { expect(choosePlace("ibadan", [row("Oyo", 3_649_000), row("Niger")]).kind).toBe("one"); });
  it("asks when sizes are close, unknown, or the name isn't the one typed", () => {
    expect(choosePlace("Ibadan", [row("Oyo", 300_000), row("Niger", 90_000)]).kind).toBe("several");
    expect(choosePlace("Ibadan", [row("Oyo"), row("Niger")]).kind).toBe("several");
    expect(choosePlace("Iba", [row("Oyo", 3_649_000), row("Niger")]).kind).toBe("several");
  });
  it("leaves out airports, and uses the part after a comma", () => {
    const at = (country: string, country_code: string, feature_code: string, population: number) => ({ name: "London", latitude: population, longitude: 0, timezone: "Europe/London", country, country_code, feature_code, population });
    const all = [at("Canada", "CA", "PPL", 400_000), at("United Kingdom", "GB", "PPLC", 8_900_000), at("United Kingdom", "GB", "AIRP", 0)];
    expect(choosePlace("London, UK", all)).toMatchObject({ kind: "one", place: { country: "United Kingdom" } });
    expect(choosePlace("London", all)).toMatchObject({ kind: "several", places: [{ country: "Canada" }, { country: "United Kingdom" }] });
  });
  it("never answers with a town outside the region asked for", () => {
    const at = (name: string, admin1: string, country: string, country_code: string, population: number) => ({ name, latitude: population, longitude: 0, timezone: "Europe/London", admin1, country, country_code, feature_code: "PPL", population });
    expect(choosePlace("London, Nigeria", [at("London", "England", "United Kingdom", "GB", 8_900_000)]).kind).toBe("several");
    const vienna = [at("Vienna", "State of Vienna", "Austria", "AT", 1_700_000), at("Vienna", "Virginia", "United States", "US", 16_000)];
    for (const region of ["US", "USA", "United States", "Virginia"]) expect(choosePlace(`Vienna, ${region}`, vienna), region).toMatchObject({ kind: "one", place: { admin1: "Virginia" } });
    for (const region of ["Oyo", "Oyo State", "Nigeria", "NG", "Oyo, Nigeria"]) expect(choosePlace(`Ibadan, ${region}`, [at("Ibadan", "Oyo State", "Nigeria", "NG", 3_649_000)]).kind, region).toBe("one");
  });
  it("says none", () => { expect(choosePlace("Xyz", []).kind).toBe("none"); });
});

describe("the store", () => {
  it("lets six through and stops the seventh, until the hour is up", () => {
    const store = openStore(null);
    for (let i = 0; i < 6; i++) expect(store.limits.take("v", 6, 3_600_000, 1000)).toBe(true);
    expect(store.limits.take("v", 6, 3_600_000, 2000)).toBe(false);
    expect(store.limits.take("v", 6, 3_600_000, 3_601_001)).toBe(true);
  });
  it("keeps a recipient and refuses an impossible birthday or a name with digits", () => {
    const data = { calledName: "Mummy", city: lagos, signOff: "From your daughter, Divine", club: "", flower: "rose", verseList: "kjv", speaks: "en", phone: null, born: null, birthdays: [] };
    const store = openStore(null);
    store.recipients.save("a", recipientInput.parse(data));
    expect(store.recipients.get("a")).toMatchObject({ calledName: "Mummy", club: null });
    expect(recipientInput.safeParse({ ...data, born: { day: 31, month: 2 } }).success).toBe(false);
    expect(recipientInput.safeParse({ ...data, calledName: "Mum2" }).success).toBe(false);
    expect(recipientInput.safeParse({ ...data, calledName: "Ìyá Ṣẹ́gun" }).success).toBe(true);
  });
  it("knows the local day", () => { expect(localDay("Africa/Lagos", new Date("2026-12-31T23:30:00Z")).long).toBe("Friday, 1 January 2027"); });
});
