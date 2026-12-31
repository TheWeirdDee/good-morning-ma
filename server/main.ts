import { serve } from "@hono/node-server";
import { registerFonts } from "../card/node.js";
import { createApp } from "./app.js";
import { paintCard } from "./cards/make.js";
import { config } from "./config.js";
import { openStore } from "./db/index.js";
import { fontFolder } from "./paths.js";

registerFonts(fontFolder);
const store = openStore(config.dataDir);

// Finish what a restart interrupted.
store.replies.failUnheard();
for (const card of store.cards.stuck()) {
  if (card.spec) paintCard(store, card.id).catch((error: unknown) => { console.error("repaint failed:", error instanceof Error ? error.message : error); });
  else store.cards.fail(card.id, "restarted");
}

const server = serve({ fetch: createApp("./dist/web", store).fetch, port: config.port, hostname: "0.0.0.0" }, (info) => {
  console.log(`listening on ${info.address}:${info.port}`);
});
process.on("SIGTERM", () => { server.close(() => { store.close(); process.exit(0); }); });
