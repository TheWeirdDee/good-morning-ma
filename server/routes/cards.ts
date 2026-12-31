import { existsSync } from "node:fs";
import { join } from "node:path";
import { Hono } from "hono";
import { z } from "zod";
import { isStyleId, styleIds } from "../../card/spec.js";
import { cardFolder, makeCard, newId, paintCard } from "../cards/make.js";
import { config } from "../config.js";
import { personName, place, type Place } from "../db/schema.js";
import { findCity } from "../facts/geocode.js";
import { sendFile } from "../files.js";
import { SourceError } from "../net.js";
import { isOwner, visitorOf } from "../session.js";
import { localDay } from "../time.js";
import { mayOpen, viewCard, type Work } from "./context.js";

const HOUR = 3_600_000;
const ask = z.object({ name: z.string(), city: z.string().trim().min(2).max(60), place: place.nullish(), style: z.enum(styleIds).nullish() });
const types = { "card.mp4": "video/mp4", "card.gif": "image/gif", "card.png": "image/png" } as const;
const isFile = (name: string): name is keyof typeof types => name in types;

export function cardRoutes({ store, later }: Work): Hono {
  const app = new Hono();

  app.post("/cards", async (c) => {
    const body = ask.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "bad_request" }, 400);
    const name = personName.safeParse(body.data.name);
    if (!name.success) return c.json({ error: "name" }, 400);
    const visitor = visitorOf(c);
    // Looking a city up is cheap but not free, so it has its own, wider allowance.
    if (!store.limits.take(`city:${visitor}`, 60, HOUR)) return c.json({ error: "limit" }, 429);

    let home: Place;
    let cityMs: number;
    try {
      const found = await findCity(body.data.city);
      cityMs = found.ms;
      if (found.data.kind === "none") return c.json({ error: "city" }, 404);
      // The browser may only point at one of these. Its own words for a place never reach a card.
      const places = found.data.kind === "one" ? [found.data.place] : found.data.places;
      const { place: asked } = body.data;
      const chosen = asked ? places.find((p) => p.lat === asked.lat && p.lon === asked.lon) : found.data.kind === "one" ? places[0] : undefined;
      if (!chosen) return c.json({ pick: places });
      home = chosen;
    } catch (error) {
      if (error instanceof SourceError) return c.json({ error: "down" }, 502);
      throw error;
    }
    if (!store.limits.take(`cards:${visitor}`, 6, HOUR) || !store.limits.take("cards:all", 300, 24 * HOUR)) return c.json({ error: "limit" }, 429);

    const id = newId();
    const day = localDay(home.timezone);
    const runId = store.runs.start("visitor", null);
    store.cards.create({ id, recipientId: null, calledName: name.data, place: home, day: day.iso, origin: "visitor", runId, steps: { city: cityMs }, token: newId() });
    later(makeCard(store, { id, calledName: name.data, place: home, origin: "visitor", runId, recipient: null, day, style: body.data.style ?? null, personNumber: null }).then(
      () => { store.runs.end(runId, 0, 1, null); },
      (error: unknown) => { store.cards.fail(id, "paint"); store.runs.end(runId, 1, 0, "the card didn't finish"); throw error; },
    ));
    return c.json({ id }, 201);
  });

  app.get("/cards/:id", (c) => {
    const card = store.cards.get(c.req.param("id"));
    if (!card || !mayOpen(c, card)) return c.json({ error: "gone" }, 404);
    return c.json(viewCard(card));
  });

  app.post("/cards/:id/style", async (c) => {
    const card = store.cards.get(c.req.param("id"));
    if (!card || !mayOpen(c, card)) return c.json({ error: "gone" }, 404);
    const body = z.object({ style: z.enum(styleIds) }).safeParse(await c.req.json().catch(() => null));
    if (!body.success || !card.spec) return c.json({ error: "bad_request" }, 400);
    const { style } = body.data;
    if (card.spec.style !== style) {
      const ready = existsSync(join(cardFolder(card.id), style, "card.gif"));
      if (!ready && !isOwner(c) && !store.limits.take(`style:${visitorOf(c)}`, 60, HOUR)) return c.json({ error: "limit" }, 429);
      store.cards.restyle(card.id, { ...card.spec, style });
      // Same spec, same pixels: a style already painted for this card is still right.
      if (ready) store.cards.made(card.id, style);
      else later(paintCard(store, card.id));
    }
    const next = store.cards.get(card.id);
    return next ? c.json(viewCard(next)) : c.json({ error: "gone" }, 404);
  });

  app.post("/cards/:id/mark", async (c) => {
    const card = store.cards.get(c.req.param("id"));
    if (!card || card.recipientId === null || !mayOpen(c, card)) return c.json({ error: "gone" }, 404);
    const body = z.object({ status: z.enum(["ready", "sent", "skipped"]) }).safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "bad_request" }, 400);
    store.cards.mark(card.id, body.data.status);
    const next = store.cards.get(card.id);
    return next ? c.json(viewCard(next)) : c.json({ error: "gone" }, 404);
  });

  app.get("/cards/:id/:style/:file", (c) => {
    const { id, style, file } = c.req.param();
    const card = store.cards.get(id);
    if (!card || !mayOpen(c, card) || !isStyleId(style) || !isFile(file)) return c.json({ error: "gone" }, 404);
    return sendFile(c, join(cardFolder(card.id), style, file), types[file]);
  });

  app.get("/site", (c) => {
    const last = store.runs.lastDaily();
    return c.json({ cardsMade: store.cards.made_ever(), day: localDay(config.senderTimezone).long, lastRun: last ? last.started_at : null });
  });

  return app;
}
