import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { rm } from "node:fs/promises";
import { chooseHeadline, chooseOverlay, isBirthday } from "../../card/headline.js";
import { seeded, seedFrom } from "../../card/random.js";
import { renderCard } from "../../card/render.js";
import type { CardSpec, Fact, StyleId } from "../../card/spec.js";
import { copy } from "../../content/copy.js";
import { config } from "../config.js";
import type { Card, Origin, Store } from "../db/index.js";
import type { Place, Recipient } from "../db/schema.js";
import { greetingFact, relationIn } from "../facts/greeting.js";
import { resultFact } from "../facts/result.js";
import { weatherFact } from "../facts/weather.js";
import { localDay, localTime, plusDays, type Day } from "../time.js";
import { chooseStyle, chooseVerse, verseLists } from "./choose.js";

export const newId = () => randomBytes(12).toString("base64url");
export const cardFolder = (id: string) => join(config.dataDir, "cards", id);

export interface CardAsk {
  id: string;
  calledName: string;
  place: Place;
  origin: Origin;
  runId: number;
  /** Null for a visitor's card. */
  recipient: Recipient | null;
  day: Day;
  style: StyleId | null;
  /** Which person this is on the proof page, or null for a visitor. */
  personNumber: number | null;
}

// Two cards at a time, so a burst of visitors queues instead of crawling.
let painting = 0;
const waiting: (() => void)[] = [];
async function withBrush<T>(work: () => Promise<T>): Promise<T> {
  if (painting >= 2) await new Promise<void>((go) => { waiting.push(go); });
  else painting++;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else painting--;
  }
}

const underWay = new Map<string, Promise<number>>();

/** Paint what the card says now. One paint per card at a time: style changes made meanwhile are picked up when it ends. */
export function paintCard(store: Store, id: string): Promise<number> {
  const running = underWay.get(id);
  if (running) return running;
  const work = withBrush(async () => {
    const start = performance.now();
    for (let spec = store.cards.get(id)?.spec; spec; ) {
      const { style } = spec;
      if (!existsSync(join(cardFolder(id), style, "card.gif"))) await renderCard(spec, join(cardFolder(id), style));
      store.cards.made(id, style);
      spec = store.cards.get(id)?.spec;
      if (spec?.style === style) break;
    }
    return Math.round(performance.now() - start);
  }).finally(() => { underWay.delete(id); });
  underWay.set(id, work);
  return work;
}

export async function makeCard(store: Store, ask: CardAsk): Promise<Card> {
  const { id, recipient, day, place } = ask;
  const random = seeded(seedFrom(id));
  const past = recipient ? store.cards.of(recipient.id).filter((c) => c.id !== id && c.day < day.iso) : [];
  const born = recipient?.born ?? null;
  const headline = chooseHeadline(day, born);

  const family = recipient?.birthdays.find((b) => isBirthday(b, day));
  const plain = { fetchedAt: null, latencyMs: null, note: null } as const;
  const dateFact: Fact = { ...plain, kind: "date", status: "checked", line: day.long, source: "code", note: place.timezone };
  const birthdayFact: Fact = !recipient?.birthdays.length
    ? { ...plain, kind: "birthday", status: "off", line: null, source: "code" }
    : family
      ? { ...plain, kind: "birthday", status: "checked", line: copy.onCard.birthday(family.name), source: "code" }
      : { ...plain, kind: "birthday", status: "none", line: null, source: "code" };

  const [{ fact: weather }, result] = await Promise.all([
    weatherFact(place, day.iso).then((got) => { store.cards.step(id, "weather", got.fact.latencyMs ?? 0); return got; }),
    resultFact(store, recipient?.club ?? null, day, place.timezone),
  ]);
  const { fact: greeting, text } = await greetingFact(
    store, { calledName: ask.calledName, headline, relation: relationIn(recipient?.signOff ?? null) },
    past.flatMap((c) => (c.spec ? [c.spec.greeting] : [])).slice(0, 30), random,
  );
  store.cards.step(id, "greeting", greeting.latencyMs ?? 0);

  const verse = chooseVerse(verseLists[recipient?.verseList ?? "kjv"], past.flatMap((c) => (c.spec?.verse ? [c.spec.verse.text] : [])), random);
  const verseFact: Fact = { ...plain, kind: "verse", status: "checked", line: verse.reference ?? verse.text, source: "fixed list" };

  const facts = [dateFact, weather, result, birthdayFact, greeting, verseFact];
  const drawn = [dateFact, weather, result, birthdayFact];
  const spec: CardSpec = {
    id, seed: seedFrom(id), headline, calledName: ask.calledName, greeting: text, verse,
    style: ask.style ?? chooseStyle(day.weekday, recipient?.flower ?? "other", past[0]?.spec?.style ?? null, random),
    ribbon: drawn.flatMap((f) => (f.status === "checked" && f.line ? [f.line] : [])),
    signOff: recipient?.signOff ?? null, overlay: chooseOverlay(headline, family !== undefined),
  };
  store.cards.setSpec(id, spec, facts);
  store.runs.facts(ask.runId, ask.personNumber, facts.filter((f) => f.status !== "off"));
  store.cards.step(id, "paint", await paintCard(store, id));
  const card = store.cards.get(id);
  if (!card) throw new Error("the card was removed while it was being made");
  return card;
}

/** The morning a card made now is for. Where it is already afternoon, that is tomorrow's. */
export function morningOf(timezone: string, now: Date = new Date()): Day {
  const today = localDay(timezone, now);
  return Number(localTime(timezone, now.toISOString()).slice(0, 2)) >= 15 ? plusDays(today, 1) : today;
}

const STUCK_MS = 3 * 60_000;
/** A card whose run was killed half way never finishes by itself. */
export const isStuck = (card: Card, now = Date.now()) => card.status === "making" && now - Date.parse(card.createdAt) > STUCK_MS;

/** Makes one person's card for a day, replacing a failed or abandoned one. A finished one is kept. */
export async function makeFor(store: Store, recipient: Recipient, origin: Origin, runId: number, day: Day = localDay(recipient.city.timezone)): Promise<Card> {
  const existing = store.cards.on(recipient.id, day.iso);
  if (existing && existing.status !== "failed" && !isStuck(existing)) return existing;
  // The old row goes and the new one comes before anything waits, so a caller always finds one.
  if (existing) store.cards.remove(existing.id);
  const id = newId();
  store.cards.create({ id, recipientId: recipient.id, calledName: recipient.calledName, place: recipient.city, day: day.iso, origin, runId, steps: {}, token: randomBytes(24).toString("base64url") });
  if (existing) await rm(cardFolder(existing.id), { recursive: true, force: true });
  const personNumber = store.recipients.all().findIndex((r) => r.id === recipient.id) + 1;
  try {
    return await makeCard(store, { id, calledName: recipient.calledName, place: recipient.city, origin, runId, recipient, day, style: null, personNumber });
  } catch (error) {
    store.cards.fail(id, error instanceof Error ? error.message : "unknown");
    throw error;
  }
}

export async function removeCard(store: Store, id: string): Promise<void> {
  store.cards.remove(id);
  await rm(cardFolder(id), { recursive: true, force: true });
}
