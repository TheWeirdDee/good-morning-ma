import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env["PORT"] ?? 8080);

serve({ fetch: createApp("./dist/web").fetch, port, hostname: "0.0.0.0" }, (info) => {
  console.log(`listening on ${info.address}:${info.port}`);
});
