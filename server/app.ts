import { readFile } from "node:fs/promises";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { compress } from "hono/compress";
import { secureHeaders } from "hono/secure-headers";
import { config } from "./config.js";
import type { Store } from "./db/index.js";
import { cardRoutes } from "./routes/cards.js";
import type { Work } from "./routes/context.js";
import { ownerRoutes } from "./routes/owner.js";
import { proofRoutes } from "./routes/proof.js";
import { replyRoutes, sampleRoutes, shareTarget } from "./routes/replies.js";
import { isOwner } from "./session.js";
import { sleepDrift } from "./drift.js";

/** Pages only the owner may open. The sample replies and /send have their own rules. */
const ownerPage = (path: string) => /^\/(today|people|history)(\/|$)/.test(path) || (/^\/reply(\/|$)/.test(path) && !/^\/reply\/sample\/[ab]\/?$/.test(path));

const hostOf = (origin: string) => { try { return new URL(origin).host; } catch { return null; } };

/** `webRoot` is the built client, relative to the working directory. */
export function createApp(webRoot: string, store: Store): Hono {
  const app = new Hono();
  const work: Work = {
    store,
    later(promise) {
      promise.catch((error: unknown) => { console.error("background work failed:", error instanceof Error ? error.message : error); });
    },
  };

  app.use(secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'self'"], imgSrc: ["'self'", "blob:", "data:"], mediaSrc: ["'self'", "blob:"], styleSrc: ["'self'", "'unsafe-inline'"], frameAncestors: ["'none'"], baseUri: ["'none'"], objectSrc: ["'none'"] },
    // A card's link holds its token, so it never leaves in a Referer header.
    referrerPolicy: "no-referrer",
  }));
  let drift = Number(store.kept.get("sleep_drift") ?? "NaN");
  app.use(async (_, next) => {
    // Remember the clock gap while awake. The daily job compares it to see whether it did the waking.
    const now = sleepDrift();
    if (!(Math.abs(now - drift) < 2000)) { drift = now; store.kept.set("sleep_drift", String(now)); }
    await next();
  });
  app.use(async (c, next) => {
    // A form on another site can't act with the owner's cookie.
    const origin = c.req.header("origin");
    if (c.req.method !== "GET" && c.req.method !== "HEAD" && c.req.path.startsWith("/api/") && origin && hostOf(origin) !== c.req.header("host")) {
      return c.json({ error: "origin" }, 403);
    }
    return next();
  });
  app.use("/api/*", async (c, next) => (c.req.path === "/api/replies" ? next() : bodyLimit({ maxSize: 64 * 1024 })(c, next)));
  app.use(compress());

  app.get("/api/health", (c) => c.json({ ok: true }));
  app.route("/api", cardRoutes(work));
  app.route("/api", sampleRoutes(work));
  app.route("/api", proofRoutes(work));
  app.route("/api/owner", ownerRoutes(work));
  app.route("/api", replyRoutes(work));
  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  app.route("/", shareTarget(work));

  app.use(async (c, next) => (c.req.method === "GET" && ownerPage(c.req.path) && !isOwner(c) ? c.redirect("/unlock") : next()));
  app.use("/assets/*", async (c, next) => { await next(); if (c.res.ok) c.header("cache-control", "public, max-age=31536000, immutable"); });
  // Every page is the same document with the site's address filled in, the home page included.
  const page = async (c: Context) => {
    c.header("cache-control", "no-cache");
    return c.html((await readFile(`${webRoot}/index.html`, "utf8")).replaceAll("%PUBLIC_URL%", config.publicUrl));
  };
  app.get("/", page);
  app.get("/index.html", page);
  app.use("/*", serveStatic({ root: webRoot }));
  app.get("*", page);
  app.onError((error, c) => {
    console.error(c.req.method, c.req.path.replace(/\/[\w-]{16,}/g, "/…"), error.message);
    return c.json({ error: "down" }, 500);
  });
  return app;
}
