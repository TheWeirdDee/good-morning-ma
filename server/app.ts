import { readFile } from "node:fs/promises";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";

/** `webRoot` is the built client, relative to the working directory. */
export function createApp(webRoot: string): Hono {
  const app = new Hono();
  app.use(secureHeaders());
  app.get("/api/health", (c) => c.json({ ok: true }));
  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  app.use("/*", serveStatic({ root: webRoot }));
  app.get("*", async (c) => c.html(await readFile(`${webRoot}/index.html`, "utf8")));
  return app;
}
