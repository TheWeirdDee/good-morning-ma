// The morning run: node dist/server/jobs/daily.js [--scheduled]
import { rm } from "node:fs/promises";
import { registerFonts } from "../../card/node.js";
import { makeFor, morningOf, removeCard } from "../cards/make.js";
import { config } from "../config.js";
import { ping } from "../connectors/pushover.js";
import { openStore } from "../db/index.js";
import { fontFolder } from "../paths.js";
import { sleepDrift } from "../drift.js";
import { isNear } from "../time.js";

// The same command fired by hand at another hour is recorded as a manual run.
const scheduled = process.argv.includes("--scheduled") && isNear(config.senderTimezone, config.wakeTime, 15);
const store = openStore(config.dataDir);

// If the clock gap grew since the last request, the Sprite slept and this run woke it.
const before = Number(store.kept.get("sleep_drift") ?? "NaN");
const drift = sleepDrift();
const woke = Number.isNaN(before) ? null : Math.abs(drift - before) > 2000;
store.kept.set("sleep_drift", String(drift));

const runId = store.runs.start(scheduled ? "scheduled" : "manual", woke);
registerFonts(fontFolder);

let made = 0;
const problems = new Set<string>();
for (const person of store.recipients.all()) {
  try {
    const card = await makeFor(store, person, scheduled ? "scheduled" : "manual", runId, morningOf(person.city.timezone));
    if (card.status === "making" || card.status === "failed") throw new Error("another run is still making it");
    made++;
    const key = `pinged:${card.id}`;
    if (store.kept.get(key) || card.status !== "ready") continue;
    // Marked first, so a run that is started twice can't message twice.
    store.kept.set(key, new Date().toISOString());
    try {
      await ping(store, card);
    } catch (error) {
      console.error("message failed:", error instanceof Error ? error.message : error);
      problems.add("the message to your phone didn't go through.");
    }
  } catch (error) {
    console.error("card failed:", error instanceof Error ? error.message : error);
    problems.add("a card couldn't be painted.");
  }
}

const dayAgo = new Date(Date.now() - 24 * 3_600_000).toISOString();
for (const card of store.cards.oldVisitorCards(dayAgo)) await removeCard(store, card.id);
for (const note of store.replies.unclaimed(dayAgo)) { await rm(note.file, { force: true }); store.replies.remove(note.id); }

const exitCode = problems.size ? 1 : 0;
store.runs.end(runId, exitCode, made, problems.size ? [...problems].join(" ") : null);
store.close();
console.log(`cards: ${made}, exit: ${exitCode}`);
process.exitCode = exitCode;
