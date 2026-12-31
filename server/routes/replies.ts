import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { audioSeconds } from "../audio.js";
import { newId } from "../cards/make.js";
import { config } from "../config.js";
import { transcribe } from "../connectors/deepgram.js";
import type { Reply, Store } from "../db/index.js";
import { sendFile } from "../files.js";
import { sampleFolder } from "../paths.js";
import { decide } from "../listen/verdict.js";
import { isOwner, visitorOf } from "../session.js";
import { dayOf, localDay } from "../time.js";
import type { Work } from "./context.js";

/** The connector takes 32 MB, and its upstream gives up after 120 seconds. */
const MOST_BYTES = 32 * 1024 * 1024;
const MOST_SECONDS = 30 * 60;
const HOUR = 3_600_000;

export const sampleIds = ["a", "b"] as const;
function sampleFile(id: string): string | null {
  const path = fileURLToPath(new URL(`${id}.m4a`, sampleFolder));
  return existsSync(path) ? path : null;
}

async function listen(store: Store, reply: Reply): Promise<void> {
  const speaks = (reply.recipientId && store.recipients.get(reply.recipientId)?.speaks) || "en";
  const [year = 0, month = 1, day = 1] = reply.day.split("-").map(Number);
  try {
    const heard = await transcribe(store, new Uint8Array(await readFile(reply.file)), reply.mime, speaks);
    store.replies.heard(reply.id, decide(heard, dayOf(year, month, day), speaks));
  } catch (error) {
    store.replies.fail(reply.id);
    throw error;
  }
}

/** Keeps the sound only if it is sound, and short enough. */
async function keepAudio(bytes: Uint8Array, id: string): Promise<string | null> {
  const folder = join(config.dataDir, "replies");
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const file = join(folder, id);
  await writeFile(file, bytes, { mode: 0o600 });
  const seconds = await audioSeconds(file);
  if (seconds !== null && seconds <= MOST_SECONDS) return file;
  await rm(file, { force: true });
  return null;
}

/** What the first bytes say it is, for a phone that sends a file without its type. A browser won't play an unknown one. */
function typeInside(bytes: Uint8Array): string {
  const text = String.fromCharCode(...bytes.subarray(0, 12));
  if (text.startsWith("OggS")) return "audio/ogg";
  if (text.slice(4, 8) === "ftyp") return "audio/mp4";
  if (text.startsWith("RIFF")) return "audio/wav";
  if (text.startsWith("#!AMR")) return "audio/amr";
  if (text.startsWith("\x1a\x45\xdf\xa3")) return "audio/webm";
  if (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xf6) === 0xf0) return "audio/aac";
  if (text.startsWith("ID3") || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0)) return "audio/mpeg";
  return "application/octet-stream";
}
const soundType = (type: string | undefined, bytes: Uint8Array) => (type && /^(audio|video)\/[\w.+-]+$/.test(type.split(";")[0] ?? "") ? (type.split(";")[0] ?? "") : typeInside(bytes));

export function sampleRoutes({ store }: Work): Hono {
  const app = new Hono();
  app.get("/samples/:id/audio", (c) => {
    const file = sampleIds.find((id) => id === c.req.param("id")) ? sampleFile(c.req.param("id")) : null;
    return file ? sendFile(c, file, "audio/mp4") : c.json({ error: "gone" }, 404);
  });
  app.post("/samples/:id/listen", async (c) => {
    const id = sampleIds.find((one) => one === c.req.param("id"));
    const file = id ? sampleFile(id) : null;
    if (!file) return c.json({ error: "gone" }, 404);
    if (!store.limits.take(`listen:${visitorOf(c)}`, 20, HOUR) || !store.limits.take("listen:all", 400, 24 * HOUR)) return c.json({ error: "limit" }, 429);
    try {
      const heard = await transcribe(store, new Uint8Array(await readFile(file)), "audio/mp4", "en");
      return c.json(decide(heard, localDay(config.senderTimezone), "en"));
    } catch (error) {
      console.error("sample", id, error instanceof Error ? error.message : error);
      return c.json({ error: "down" }, 502);
    }
  });
  return app;
}

export function replyRoutes({ store, later }: Work): Hono {
  const app = new Hono();
  for (const path of ["/replies", "/replies/*"]) {
    app.use(path, async (c, next) => (isOwner(c) ? next() : c.json({ error: "locked_out" }, 401)));
  }

  const view = (reply: Reply) => {
    const person = reply.recipientId ? store.recipients.get(reply.recipientId) : null;
    return { id: reply.id, status: reply.status, result: reply.result, done: reply.done, createdAt: reply.createdAt, person: person ? { id: person.id, calledName: person.calledName, phone: person.phone } : null };
  };
  const start = (reply: Reply) => { store.replies.listening(reply.id); later(listen(store, reply)); };

  app.post("/replies", bodyLimit({ maxSize: MOST_BYTES, onError: (c) => c.json({ error: "too_long" }, 413) }), async (c) => {
    const person = store.recipients.get(c.req.query("person") ?? "");
    if (!person) return c.json({ error: "person" }, 400);
    if (c.req.query("consent") !== "yes") return c.json({ error: "consent" }, 400);
    const id = newId();
    const shared = c.req.query("shared");
    let file: string | null;
    let mime: string;
    if (shared) {
      const kept = store.replies.get(shared);
      if (!kept || kept.recipientId !== null) return c.json({ error: "gone" }, 404);
      file = await keepAudio(new Uint8Array(await readFile(kept.file)), id);
      mime = kept.mime;
      if (file) { await rm(kept.file, { force: true }); store.replies.remove(kept.id); }
    } else {
      const bytes = new Uint8Array(await c.req.arrayBuffer());
      file = await keepAudio(bytes, id);
      mime = soundType(c.req.header("content-type"), bytes);
    }
    if (!file) return c.json({ error: "too_long" }, 413);
    store.replies.create({ id, recipientId: person.id, file, mime, day: localDay(person.city.timezone).iso });
    const reply = store.replies.get(id);
    if (!reply) return c.json({ error: "down" }, 500);
    start(reply);
    return c.json({ id }, 201);
  });
  app.get("/replies/:id", (c) => {
    const reply = store.replies.get(c.req.param("id"));
    return reply ? c.json(view(reply)) : c.json({ error: "gone" }, 404);
  });
  app.get("/replies/:id/audio", (c) => {
    const reply = store.replies.get(c.req.param("id"));
    return reply ? sendFile(c, reply.file, reply.mime) : c.json({ error: "gone" }, 404);
  });
  app.post("/replies/:id/again", (c) => {
    const reply = store.replies.get(c.req.param("id"));
    if (!reply) return c.json({ error: "gone" }, 404);
    // A shared note nobody was picked for has no consent yet.
    if (reply.recipientId === null) return c.json({ error: "consent" }, 400);
    if (reply.status === "failed") start(reply);
    return c.json({ ok: true });
  });
  app.post("/replies/:id/done", (c) => {
    store.replies.done(c.req.param("id"));
    return c.json({ ok: true });
  });
  return app;
}

/** Where an Android phone's share sheet posts a voice note. It waits here until the sender picks the person. */
export function shareTarget({ store }: Work): Hono {
  const app = new Hono();
  app.post("/reply/share", bodyLimit({ maxSize: MOST_BYTES, onError: (c) => c.redirect("/reply/new", 303) }), async (c) => {
    if (!isOwner(c)) return c.redirect("/unlock", 303);
    const note = (await c.req.parseBody())["note"];
    if (!(note instanceof File)) return c.redirect("/reply/new", 303);
    const id = newId();
    const bytes = new Uint8Array(await note.arrayBuffer());
    const file = await keepAudio(bytes, id);
    if (!file) return c.redirect("/reply/new", 303);
    store.replies.create({ id, recipientId: null, file, mime: soundType(note.type, bytes), day: localDay(config.senderTimezone).iso });
    store.replies.fail(id);
    return c.redirect(`/reply/new?shared=${id}`, 303);
  });
  return app;
}
