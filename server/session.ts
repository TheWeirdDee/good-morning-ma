import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { config } from "./config.js";

const COOKIE = "gmm_owner";
const DAYS_30 = 30 * 24 * 3600;
const digest = (text: string) => createHash("sha256").update(text).digest();
/** Compares hashes, so neither the length nor the first wrong letter shows in the timing. */
export const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// The owner key is part of the signature, so changing it signs everyone out.
const sign = (expires: string) => createHmac("sha256", config.sessionSecret).update(`${expires}.${config.ownerKey ?? ""}`).digest("base64url");

export function openSession(c: Context): void {
  const expires = String(Math.floor(Date.now() / 1000) + DAYS_30);
  setCookie(c, COOKIE, `${expires}.${sign(expires)}`, { httpOnly: true, secure: config.publicUrl.startsWith("https:"), sameSite: "Lax", path: "/", maxAge: DAYS_30 });
}

export function isOwner(c: Context): boolean {
  if (!config.ownerKey) return false;
  const [expires, signature] = (getCookie(c, COOKIE) ?? "").split(".");
  return !!expires && !!signature && /^\d+$/.test(expires) && Number(expires) * 1000 > Date.now() && same(signature, sign(expires));
}

/** One home gets a whole block of IPv6 addresses, so those count as one visitor. */
export function network(address: string): string {
  if (!address.includes(":") || address.includes(".")) return address;
  const [head = "", tail] = address.split("::");
  const front = head.split(":").filter(Boolean);
  const back = tail?.split(":").filter(Boolean) ?? [];
  const groups = tail === undefined ? front : [...front, ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  return groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")).join(":");
}

/** Fly sets fly-client-ip itself and drops one a visitor sends. Only a keyed hash is kept. */
export function visitorOf(c: Context): string {
  const address = network(c.req.header("fly-client-ip") ?? "local");
  return createHmac("sha256", config.sessionSecret).update(address).digest("base64url").slice(0, 22);
}
