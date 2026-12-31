import { z } from "zod";
import { styleIds, headlines } from "../../card/spec.js";
import { isTimezone } from "../time.js";

export const place = z.object({
  name: z.string().min(1).max(80),
  admin1: z.string().max(80),
  country: z.string().max(80),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  timezone: z.string().refine(isTimezone),
});
export type Place = z.infer<typeof place>;

/** Letters, spaces, full stops, hyphens and apostrophes, in any script. */
export const personName = z.string().trim().min(1).max(24).regex(/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u);
const day = z.number().int().min(1).max(31);
const month = z.number().int().min(1).max(12);
const realDate = (d: { day: number; month: number }) => new Date(Date.UTC(2024, d.month - 1, d.day)).getUTCDate() === d.day;

export const recipientInput = z.object({
  calledName: personName,
  city: place,
  signOff: z.string().trim().min(1).max(60),
  club: z.string().trim().max(60).nullable().transform((v) => v || null),
  flower: z.enum(["rose", "sunflower", "daisy", "lily", "pansy", "other"]),
  verseList: z.enum(["kjv", "proverbs", "blessing"]),
  speaks: z.enum(["en", "yo", "ha", "sw"]),
  phone: z.string().trim().regex(/^\+?[\d ()-]{5,24}$/).nullable(),
  /** Her own birthday, which turns the headline to Happy Birthday. */
  born: z.object({ day, month }).refine(realDate).nullable(),
  birthdays: z.array(z.object({ name: personName, day, month }).refine(realDate)).max(40),
});
export type RecipientInput = z.infer<typeof recipientInput>;
export type Recipient = RecipientInput & { id: string };

const verse = z.object({ text: z.string(), reference: z.string().nullable() });
export const cardSpec = z.object({
  id: z.string(), seed: z.number(), style: z.enum(styleIds), headline: z.enum(headlines),
  calledName: z.string(), greeting: z.string(), ribbon: z.array(z.string()), verse: verse.nullable(),
  signOff: z.string().nullable(), overlay: z.enum(["none", "balloons", "fireworks"]),
});
export const fact = z.object({
  kind: z.enum(["date", "weather", "result", "birthday", "verse", "greeting"]),
  status: z.enum(["checked", "failed", "none", "off"]),
  line: z.string().nullable(), source: z.string(), fetchedAt: z.string().nullable(),
  latencyMs: z.number().nullable(), note: z.string().nullable(),
});

export const stepNames = ["city", "weather", "greeting", "paint"] as const;
export const steps = z.partialRecord(z.enum(stepNames), z.number());
export type Steps = z.infer<typeof steps>;

export const cardStatus = z.enum(["making", "ready", "sent", "skipped", "failed"]);
export type CardStatus = z.infer<typeof cardStatus>;

export const replyResult = z.object({
  verdict: z.enum(["well", "asked", "call", "unsure"]),
  reason: z.string().nullable(),
  transcript: z.string(),
  confidence: z.number(),
  asks: z.array(z.object({ text: z.string(), sentence: z.string() })),
  dates: z.array(z.object({ iso: z.string(), sentence: z.string() })),
  amounts: z.array(z.object({ value: z.string(), currency: z.string(), sentence: z.string() })),
  listenMs: z.number(),
});
export type ReplyResult = z.infer<typeof replyResult>;
export type ReplyVerdict = ReplyResult["verdict"];
