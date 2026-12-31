import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseHeadline } from "../card/headline.js";
import { createApp } from "../server/app.js";
import { isStuck, morningOf } from "../server/cards/make.js";
import { openStore, type Store } from "../server/db/index.js";
import { network } from "../server/session.js";
import { dayOf } from "../server/time.js";

const lagos = { name: "Lagos", admin1: "Lagos", country: "Nigeria", lat: 6.45, lon: 3.39, timezone: "Africa/Lagos" };
let store: Store;
let app: ReturnType<typeof createApp>;
const post = (path: string, body: unknown, headers: Record<string, string> = {}) => app.request(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
  store = openStore(null);
  app = createApp("./web", store);
  vi.stubGlobal("fetch", (url: string | URL) => String(url).includes("geocoding")
    ? Promise.resolve(new Response(JSON.stringify({ results: [{ ...lagos, latitude: lagos.lat, longitude: lagos.lon, population: 15_000_000 }] })))
    : Promise.reject(new TypeError("offline", { cause: { code: "ENOTFOUND" } })));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("found by an outside reader", () => {
  it("fills in the site's address on the home page, for link previews", async () => {
    for (const path of ["/", "/index.html", "/styles"]) expect(await (await app.request(path)).text(), path).not.toContain("%PUBLIC_URL%");
  });
  it("never puts a visitor's own words for a place on a card", async () => {
    const res = await post("/api/cards", { name: "Mummy", city: "Lagos", place: { ...lagos, name: "Your son was arrested", lat: 1, lon: 1 } });
    expect(await res.json()).toEqual({ pick: [lagos] });
    const { id } = await (await post("/api/cards", { name: "Mummy", city: "Lagos", place: { ...lagos, name: "Your son was arrested" } })).json() as { id: string };
    expect(store.cards.get(id)?.place).toEqual(lagos);
  });
  it("counts unlock tries that are sent together", async () => {
    const tries = await Promise.all(Array.from({ length: 12 }, () => post("/api/owner/unlock", { key: "no" })));
    expect(tries.filter((r) => r.status === 401)).toHaveLength(5);
  });
  it("answers a null origin with 403", async () => { expect((await post("/api/cards", {}, { origin: "null", host: "localhost" })).status).toBe(403); });
  it("sees a card whose run was killed", () => {
    store.cards.create({ id: "x", recipientId: null, calledName: "Mummy", place: lagos, day: "2027-01-01", origin: "scheduled", runId: null, steps: {}, token: "t" });
    const card = store.cards.get("x");
    if (!card) throw new Error("no card");
    expect(isStuck(card)).toBe(false);
    expect(isStuck(card, Date.now() + 4 * 60_000)).toBe(true);
  });
  it.each([["Africa/Lagos", "2027-01-01"], ["America/Chicago", "2027-01-01"], ["America/Los_Angeles", "2027-01-01"], ["America/New_York", "2027-01-01"], ["Asia/Tokyo", "2027-01-01"]])("at 06:00 in Lagos on New Year's Day, %s gets the card for %s", (zone, day) => {
    expect(morningOf(zone, new Date("2027-01-01T05:00:00Z")).iso).toBe(day);
  });
  it("counts one home's IPv6 addresses as one visitor", () => {
    expect(network("2a01:db8:1:1::1")).toBe(network("2a01:0db8:1:1:ffff::2"));
    expect(network("2a01:db8:1:1::1")).not.toBe(network("2a01:db8:1:2::1"));
    expect(network("::1")).toBe("0:0:0:0");
    expect(network("203.0.113.9")).toBe("203.0.113.9");
  });
  it("greets a leap day birthday every year", () => {
    const born = { day: 29, month: 2 };
    expect(chooseHeadline(dayOf(2027, 2, 28), born)).toBe("Happy Birthday");
    expect(chooseHeadline(dayOf(2028, 2, 28), born)).not.toBe("Happy Birthday");
    expect(chooseHeadline(dayOf(2028, 2, 29), born)).toBe("Happy Birthday");
  });
});
