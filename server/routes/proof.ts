import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { Hono } from "hono";
import { z } from "zod";
import { copy } from "../../content/copy.js";
import { RUN_LIMIT_MS, type RunFact } from "../db/index.js";
import type { Work } from "./context.js";

const run = promisify(execFile);
const policy = z.object({ rules: z.array(z.object({ domain: z.string().optional(), include: z.string().optional(), action: z.string().optional() })) });
type Rules = z.infer<typeof policy>["rules"];
let read: { at: number; rules: Rules; live: boolean } | null = null;

/** The rules in force, asked of the Sprite itself. A Sprite can read its policy but not change it. */
async function egress(): Promise<{ rules: Rules; live: boolean }> {
  if (read && Date.now() - read.at < 60_000) return read;
  try {
    const { stdout } = await run("sprite-env", ["policy", "network", "get"], { timeout: 5000 });
    read = { at: Date.now(), rules: policy.parse(JSON.parse(stdout)).rules, live: true };
  } catch {
    read = { at: Date.now(), rules: policy.parse(JSON.parse(await readFile("scripts/egress-policy.json", "utf8"))).rules, live: false };
  }
  return read;
}

const show = (f: RunFact) => ({ run: f.run_id, runKind: f.run_kind, person: f.person, at: f.at, kind: f.kind, source: f.source, status: f.status, latencyMs: f.latency_ms, note: f.note });

export function proofRoutes({ store }: Work): Hono {
  const app = new Hono();
  app.get("/proof", async (c) => {
    const { rules, live } = await egress();
    return c.json({
      scheduled: store.runs.scheduled(14).map((r) => ({
        startedAt: r.started_at, endedAt: r.ended_at, exitCode: r.exit_code, woke: r.woke === null ? null : r.woke === 1, cards: r.cards,
        note: r.note ?? (!r.ended_at && Date.now() - Date.parse(r.started_at) > RUN_LIMIT_MS ? copy.today.cutOff : null),
      })),
      facts: store.runs.lastFacts(30).map(show),
      failures: store.runs.failures(20).map(show),
      calls: store.calls.last(40),
      egress: rules, egressLive: live,
      commit: await readFile("COMMIT", "utf8").then((text) => text.trim(), () => null),
    });
  });
  return app;
}
