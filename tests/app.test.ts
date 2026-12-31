import { createHmac } from "node:crypto";
import { rmSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { registerFonts } from "../card/node.js";
import { createApp } from "../server/app.js";
import { config } from "../server/config.js";
import { openStore, type Store } from "../server/db/index.js";
import type { RecipientInput } from "../server/db/schema.js";
import { fontFolder } from "../server/paths.js";
import { localDay } from "../server/time.js";

const lagos = { name: "Lagos", admin1: "Lagos", country: "Nigeria", lat: 6.45, lon: 3.39, timezone: "Africa/Lagos" };
const mummy = { calledName: "Mummy", city: lagos, signOff: "From your daughter, Divine", club: null, flower: "rose", verseList: "kjv", speaks: "en", phone: "+234 800 000 0000", born: null, birthdays: [] } satisfies RecipientInput;
const visitorKey = `cards:${createHmac("sha256", "test-session-secret").update("local").digest("base64url").slice(0, 22)}`;
let store: Store;
let app: ReturnType<typeof createApp>;
let weatherUp = true;
const sent: { url: string; body: string }[] = [];

function outside(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)));
  sent.push({ url, body: typeof init?.body === "string" ? init.body : "" });
  if (url.includes("geocoding-api")) return json({ results: [{ name: "Lagos", latitude: 6.45, longitude: 3.39, timezone: "Africa/Lagos", admin1: "Lagos", country: "Nigeria", population: 15_000_000 }] });
  if (url.includes("api.open-meteo")) {
    if (!weatherUp) return Promise.reject(new TypeError("fetch failed", { cause: { code: "EAI_AGAIN" } }));
    return json({ timezone: "Africa/Lagos", current: { temperature_2m: 29, weather_code: 0 }, daily: { time: [localDay("Africa/Lagos").iso], weather_code: [0], temperature_2m_max: [31], precipitation_probability_max: [5] } });
  }
  if (url.endsWith("/list")) return json({ connections: ["gemini", "deepgram", "pushover"].map((provider) => ({ provider, gateway_base_url: `http://gateway/${provider}` })) });
  if (url.includes("generateContent")) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ greeting: "I hope this card finds you smiling this morning." }) }] } }] });
  return Promise.reject(new TypeError("unexpected", { cause: { code: "ENOTFOUND" } }));
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const field = async (res: Response, name: string): Promise<unknown> => {
  const body: unknown = await res.json();
  return typeof body === "object" && body !== null ? Object.entries(body).find(([key]) => key === name)?.[1] : undefined;
};
async function unlock(): Promise<Record<string, string>> {
  const res = await post("/api/owner/unlock", { key: "test-owner-key" });
  return { cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}
async function settled(id: string) {
  await vi.waitFor(() => { expect(store.cards.get(id)?.painted).not.toBeNull(); }, { timeout: 40_000, interval: 100 });
  const card = store.cards.get(id);
  if (!card?.spec) throw new Error("no card");
  return { ...card, spec: card.spec };
}

beforeAll(() => { registerFonts(fontFolder); });
beforeEach(() => { store = openStore(null); app = createApp("./web", store); weatherUp = true; sent.length = 0; vi.stubGlobal("fetch", outside); });
afterEach(() => { vi.unstubAllGlobals(); });
afterAll(() => { rmSync(config.dataDir, { recursive: true, force: true }); });

describe("a visitor", () => {
  it("makes a card from a name and a city, and gets all three files", async () => {
    const res = await post("/api/cards", { name: "Mummy", city: "Lagos" });
    expect(res.status).toBe(201);
    const id = String(await field(res, "id"));
    const card = await settled(id);
    expect(card.spec.ribbon).toEqual([localDay("Africa/Lagos").long, "Lagos today: 31° and sunny"]);
    expect(card.spec.greeting).toBe("I hope this card finds you smiling this morning.");
    for (const [file, type] of [["card.mp4", "video/mp4"], ["card.gif", "image/gif"], ["card.png", "image/png"]] as const) {
      const got = await app.request(`/api/cards/${id}/${card.spec.style}/${file}`);
      expect(got.headers.get("content-type")).toBe(type);
      expect((await got.arrayBuffer()).byteLength).toBeGreaterThan(20_000);
    }
    const part = await app.request(`/api/cards/${id}/${card.spec.style}/card.mp4`, { headers: { range: "bytes=0-99" } });
    expect(part.status).toBe(206);
    expect((await part.arrayBuffer()).byteLength).toBe(100);
    expect(store.cards.made_ever()).toBe(1);
  });

  it("gets a card without the weather line when the source is down, and the proof page says so", async () => {
    weatherUp = false;
    const id = String(await field(await post("/api/cards", { name: "Mummy", place: lagos, city: "Lagos" }), "id"));
    const card = await settled(id);
    expect(card.spec.ribbon).toEqual([localDay("Africa/Lagos").long]);
    expect(store.runs.failures(5)).toMatchObject([{ kind: "weather", status: "failed", note: "Could not resolve host: api.open-meteo.com" }]);
    expect(sent.find((s) => s.url.includes("generateContent"))?.body).not.toContain("Weather today");
  });

  it("is stopped at the seventh card in an hour", async () => {
    for (let i = 0; i < 6; i++) store.limits.take(visitorKey, 6, 3_600_000);
    const res = await post("/api/cards", { name: "Mummy", place: lagos, city: "Lagos" });
    expect(res.status).toBe(429);
  });

  it.each(["Mum2", "", "x".repeat(25), "<b>"])("can't use the name %o", async (name) => {
    expect(await field(await post("/api/cards", { name, city: "Lagos" }), "error")).toBe("name");
  });

  it("sees no names or cities on the proof page", async () => {
    store.recipients.save("p1", mummy);
    const { cookie = "" } = await unlock();
    const made = String(await field(await post("/api/owner/people/p1/card", {}, { cookie }), "id"));
    await settled(made);
    const text = await (await app.request("/api/proof")).text();
    expect(text).not.toMatch(/Mummy|Divine|"Lagos/);
    expect(text).toContain('"person":1');
  });
});

describe("the owner's pages", () => {
  it.each(["/today", "/people", "/people/new", "/people/x", "/history", "/reply/new", "/reply/x"])("%s goes to /unlock without the cookie", async (path) => {
    const res = await app.request(path);
    expect([res.status, res.headers.get("location")]).toEqual([302, "/unlock"]);
  });
  it.each(["/", "/c/x", "/reply/sample/a", "/reply/sample/b", "/styles", "/proof", "/unlock", "/send/x"])("%s is open", async (path) => {
    expect((await app.request(path)).status).toBe(200);
  });
  it.each(["/api/owner/people", "/api/owner/today", "/api/owner/history", "/api/replies/x", "/api/replies/x/audio"])("%s answers 401", async (path) => {
    expect((await app.request(path)).status).toBe(401);
  });
  it("refuses a forged cookie", async () => {
    const res = await app.request("/api/owner/people", { headers: { cookie: "gmm_owner=9999999999.forged" } });
    expect(res.status).toBe(401);
  });
  it("opens with the key, and locks after five wrong ones", async () => {
    expect((await app.request("/today", { headers: await unlock() })).status).toBe(200);
    for (let i = 0; i < 5; i++) expect((await post("/api/owner/unlock", { key: "no" })).status).toBe(401);
    expect((await post("/api/owner/unlock", { key: "test-owner-key" })).status).toBe(429);
  });
  it("refuses a request sent from another site", async () => {
    const headers = { ...(await unlock()), origin: "https://elsewhere.example", host: "localhost" };
    expect((await post("/api/owner/people", mummy, headers)).status).toBe(403);
  });
  it("asks for consent before listening", async () => {
    store.recipients.save("p1", mummy);
    const res = await app.request("/api/replies?person=p1", { method: "POST", headers: await unlock(), body: new Uint8Array(10) });
    expect(await field(res, "error")).toBe("consent");
  });
});

it("a card's link opens only its own card", async () => {
  store.recipients.save("p1", mummy);
  const make = (id: string, day: string, token: string) => { store.cards.create({ id, recipientId: "p1", calledName: "Mummy", place: lagos, day, origin: "scheduled", runId: null, steps: {}, token }); };
  make("one", "2026-12-30", "token-one");
  make("two", "2026-12-31", "token-two");
  const status = async (path: string) => (await app.request(path)).status;
  expect(await status("/api/cards/one?k=token-one")).toBe(200);
  expect(await status("/api/cards/two?k=token-one")).toBe(404);
  expect(await status("/api/cards/one")).toBe(404);
  expect(await status("/api/owner/people?k=token-one")).toBe(401);
});

it("answers unknown API paths with 404", async () => { expect((await app.request("/api/nope")).status).toBe(404); });
