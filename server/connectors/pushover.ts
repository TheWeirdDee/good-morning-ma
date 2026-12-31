import { z } from "zod";
import { copy } from "../../content/copy.js";
import { config } from "../config.js";
import type { Card, Store } from "../db/index.js";
import { dayOf } from "../time.js";
import { callConnector } from "./gateway.js";

const accepted = z.object({ status: z.literal(1) });

export const sendLink = (card: Card) => `${config.publicUrl}/send/${card.id}?k=${card.token}`;

export function pingText(card: Card): { title: string; message: string } {
  const [year = 0, month = 1, day = 1] = card.day.split("-").map(Number);
  const line = card.facts.find((f) => f.kind === "weather" && f.status === "checked")?.line ?? null;
  return { title: copy.ping.title(card.calledName), message: copy.ping.message(dayOf(year, month, day).weekday, line?.replace(" today: ", ": ") ?? null) };
}

/** Tells the sender a card is ready. One try only: every request shares the gateway's address. */
export async function ping(store: Store, card: Card): Promise<void> {
  if (!config.pushoverUser) throw new Error("PUSHOVER_USER_KEY isn't set");
  const body = new URLSearchParams({ user: config.pushoverUser, ...pingText(card), url: sendLink(card), url_title: copy.ping.urlTitle }).toString();
  const got = await callConnector(store, "pushover", "/1/messages.json", "", { body, type: "application/x-www-form-urlencoded", timeoutMs: 15_000 });
  accepted.parse(got.body);
}
