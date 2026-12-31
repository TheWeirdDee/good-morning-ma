import { Hono } from "hono";
import { z } from "zod";
import { isStuck, makeFor, morningOf, newId, removeCard } from "../cards/make.js";
import { config } from "../config.js";
import { copy } from "../../content/copy.js";
import { recipientInput, type Recipient } from "../db/schema.js";
import { findCity } from "../facts/geocode.js";
import { SourceError } from "../net.js";
import { isOwner, openSession, same, visitorOf } from "../session.js";
import { localDay, plusDays } from "../time.js";
import { viewCard, type Work } from "./context.js";
import { rm } from "node:fs/promises";

const LOCK_MS = 15 * 60_000;

export function ownerRoutes({ store, later }: Work): Hono {
  const app = new Hono();

  app.post("/unlock", async (c) => {
    const key = `unlock:${visitorOf(c)}`;
    const body = z.object({ key: z.string().max(200) }).safeParse(await c.req.json().catch(() => null));
    // Each try is taken before the key is compared, so tries sent together still count.
    if (!store.limits.take(key, 5, LOCK_MS)) return c.json({ error: "locked" }, 429);
    if (!body.success || !config.ownerKey || !same(body.data.key.trim(), config.ownerKey)) {
      return c.json({ error: "wrong" }, 401);
    }
    store.limits.clear(key);
    openSession(c);
    return c.json({ ok: true });
  });

  app.use("*", async (c, next) => (isOwner(c) ? next() : c.json({ error: "locked_out" }, 401)));

  /** The card /today shows for a person: tomorrow's once it is made, otherwise today's. */
  const showing = ({ id, city: { timezone } }: Recipient) => store.cards.on(id, morningOf(timezone).iso) ?? store.cards.on(id, localDay(timezone).iso);

  app.get("/today", (c) => {
    const last = store.runs.lastDaily();
    const today = localDay(config.senderTimezone).iso;
    const failed = last && last.exit_code !== 0 && localDay(config.senderTimezone, new Date(last.started_at)).iso === today;
    return c.json({
      wakeTime: config.wakeTime,
      failure: failed ? (last.note ?? (last.ended_at ? "" : copy.today.cutOff)) : null,
      people: store.recipients.all().map((person) => {
        const card = showing(person);
        return { person, card: card ? viewCard(card) : null };
      }),
    });
  });

  const makeNow = (person: Recipient, early: boolean) => {
    const today = localDay(person.city.timezone);
    const tomorrow = plusDays(today, 1);
    // Making a failed card again makes that card, even when it was for tomorrow.
    const shown = showing(person);
    const again = shown !== null && shown.day === tomorrow.iso && (shown.status === "failed" || isStuck(shown));
    const day = early || again ? tomorrow : today;
    const runId = store.runs.start("manual", null);
    later(makeFor(store, person, "manual", runId, day).then(
      () => { store.runs.end(runId, 0, 1, null); },
      (error: unknown) => { store.runs.end(runId, 1, 0, "the card didn't finish"); throw error; },
    ));
    // makeFor writes the card row before its first wait, so it is already there.
    return store.cards.on(person.id, day.iso);
  };
  app.post("/people/:id/card", (c) => {
    const person = store.recipients.get(c.req.param("id"));
    if (!person) return c.json({ error: "gone" }, 404);
    const card = makeNow(person, c.req.query("early") === "1");
    return card ? c.json(viewCard(card), 201) : c.json({ error: "down" }, 500);
  });

  app.get("/cities", async (c) => {
    const query = z.string().trim().min(2).max(60).safeParse(c.req.query("q"));
    if (!query.success) return c.json({ error: "city" }, 404);
    try {
      const { data } = await findCity(query.data);
      if (data.kind === "none") return c.json({ error: "city" }, 404);
      return c.json({ places: data.kind === "one" ? [data.place] : data.places });
    } catch (error) {
      if (error instanceof SourceError) return c.json({ error: "down" }, 502);
      throw error;
    }
  });

  app.get("/people", (c) => c.json(store.recipients.all().map((person) => {
    const last = store.cards.of(person.id)[0];
    return { person, last: last ? viewCard(last) : null };
  })));
  app.get("/people/:id", (c) => {
    const person = store.recipients.get(c.req.param("id"));
    return person ? c.json(person) : c.json({ error: "gone" }, 404);
  });
  app.post("/people", async (c) => {
    const body = recipientInput.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "bad_request", fields: body.error.issues.map((i) => i.path.join(".")) }, 400);
    const id = newId();
    store.recipients.save(id, body.data);
    return c.json({ id }, 201);
  });
  app.put("/people/:id", async (c) => {
    const id = c.req.param("id");
    if (!store.recipients.get(id)) return c.json({ error: "gone" }, 404);
    const body = recipientInput.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "bad_request", fields: body.error.issues.map((i) => i.path.join(".")) }, 400);
    store.recipients.save(id, body.data);
    return c.json({ id });
  });
  app.delete("/people/:id", async (c) => {
    const id = c.req.param("id");
    for (const card of store.cards.of(id)) await removeCard(store, card.id);
    for (const reply of store.replies.of(id)) await rm(reply.file, { force: true });
    store.recipients.remove(id);
    return c.json({ ok: true });
  });

  app.get("/history", (c) => c.json(store.recipients.all().map((person) => ({
    id: person.id, calledName: person.calledName, cards: store.cards.of(person.id).map(viewCard),
  }))));

  return app;
}
