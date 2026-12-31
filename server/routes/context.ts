import type { Context } from "hono";
import type { Card, Store } from "../db/index.js";
import { isStuck } from "../cards/make.js";
import type { StyleId } from "../../card/spec.js";
import { isOwner, same } from "../session.js";
import { localTime } from "../time.js";
import { config } from "../config.js";

/** A visitor's card is open to anyone with its link. A family card needs the cookie or its own token. */
export function mayOpen(c: Context, card: Card): boolean {
  if (card.recipientId === null || isOwner(c)) return true;
  const token = c.req.query("k");
  return token !== undefined && same(token, card.token);
}

export interface CardView {
  id: string; status: Card["status"]; calledName: string; city: string; place: string; timezone: string; day: string;
  steps: Card["steps"]; spec: Card["spec"]; facts: Card["facts"]; painted: string | null;
  madeAt: string | null; sentAt: string | null; family: boolean; weatherAt: string | null;
}

export function viewCard(card: Card): CardView {
  const { place } = card;
  const time = (iso: string | null) => (iso ? localTime(config.senderTimezone, iso) : null);
  const weather = card.facts.find((f) => f.kind === "weather");
  return {
    id: card.id, status: card.recipientId !== null && isStuck(card) ? "failed" : card.status, calledName: card.calledName, city: place.name,
    place: [place.name, place.admin1, place.country].filter((part, i, all) => part && all.indexOf(part) === i).join(", "),
    timezone: place.timezone, day: card.day, steps: card.steps, spec: card.spec, facts: card.facts, painted: card.painted,
    madeAt: time(card.madeAt), sentAt: time(card.sentAt), family: card.recipientId !== null,
    weatherAt: weather?.fetchedAt ? localTime(place.timezone, weather.fetchedAt, true) : null,
  };
}

export interface Work {
  store: Store;
  /** Runs on after the answer has gone. Failures are logged, never thrown. */
  later(work: Promise<unknown>): void;
}

export const isPainted = (card: Card, style: StyleId) => card.painted === style;
