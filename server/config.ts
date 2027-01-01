import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { z } from "zod";

if (existsSync(".env")) loadEnvFile(".env");

const optional = z.string().trim().transform((value) => value || null).nullish().transform((value) => value ?? null);

const env = z.object({
  PORT: z.coerce.number().int().default(8080),
  DATA_DIR: z.string().default("data"),
  PUBLIC_URL: z.string().trim().default("http://localhost:8080"),
  SENDER_TZ: z.string().trim().transform((zone) => zone || "Africa/Lagos").default("Africa/Lagos"),
  WAKE_TIME: z.string().regex(/^\d\d:\d\d$/).default("06:00"),
  OWNER_KEY: optional,
  SESSION_SECRET: optional,
  PUSHOVER_USER_KEY: optional,
}).parse(process.env);

export const config = {
  port: env.PORT,
  dataDir: resolve(env.DATA_DIR),
  publicUrl: env.PUBLIC_URL.replace(/\/+$/, ""),
  senderTimezone: env.SENDER_TZ,
  wakeTime: env.WAKE_TIME,
  /** With no key set, nobody can open the owner pages. */
  ownerKey: env.OWNER_KEY,
  /** Without one in .env, sessions end when the process does. */
  sessionSecret: env.SESSION_SECRET ?? randomBytes(32).toString("base64url"),
  pushoverUser: env.PUSHOVER_USER_KEY,
  /** This address exists only inside the Sprite, and it answers on http alone. */
  gateway: "http://sprite.internal/v1/gateway", // NOSONAR
} as const;
