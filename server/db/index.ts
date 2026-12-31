import { mkdirSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { z } from "zod";
import type { CardSpec, Fact } from "../../card/spec.js";
import { cardSpec, cardStatus, fact, place, recipientInput, replyResult, steps, type CardStatus, type Place, type Recipient, type RecipientInput, type ReplyResult, type Steps } from "./schema.js";

const tables = `
  create table if not exists recipients (id text primary key, data text not null, created_at text not null);
  create table if not exists cards (
    id text primary key, recipient_id text references recipients(id) on delete cascade, called_name text not null,
    place text not null, day text not null, origin text not null, run_id integer, status text not null,
    spec text, facts text not null default '[]', steps text not null default '{}', token text not null,
    painted text, repaints integer not null default 0, error text, created_at text not null, made_at text, sent_at text
  );
  create unique index if not exists one_card_a_day on cards(recipient_id, day) where recipient_id is not null;
  create table if not exists replies (
    id text primary key, recipient_id text references recipients(id) on delete cascade, status text not null,
    file text not null, mime text not null, day text not null, result text, error text, done integer not null default 0, created_at text not null
  );
  create table if not exists runs (
    id integer primary key autoincrement, kind text not null, started_at text not null, ended_at text,
    exit_code integer, woke integer, cards integer not null default 0, note text
  );
  create table if not exists run_facts (
    id integer primary key autoincrement, run_id integer not null references runs(id) on delete cascade, person integer,
    at text not null, kind text not null, source text not null, status text not null, latency_ms integer, note text
  );
  create table if not exists connector_calls (
    id integer primary key autoincrement, at text not null, connector text not null, path text not null, status integer, ms integer not null, note text
  );
  create table if not exists demo_limits (key text primary key, count integer not null, resets_at integer not null);
  create table if not exists facts_kept (key text primary key, value text not null);
`;

/** The automation stops a run after five minutes. */
export const RUN_LIMIT_MS = 6 * 60_000;

export type Origin = "visitor" | "scheduled" | "manual";
export type RunKind = Origin;

const json = <T>(schema: z.ZodType<T>) => z.string().transform((text, ctx): T => {
  const parsed = schema.safeParse(JSON.parse(text));
  if (parsed.success) return parsed.data;
  ctx.addIssue({ code: "custom", message: parsed.error.message });
  return z.NEVER;
});

const cardRow = z.object({
  id: z.string(), recipient_id: z.string().nullable(), called_name: z.string(), place: json(place), day: z.string(),
  origin: z.enum(["visitor", "scheduled", "manual"]), run_id: z.number().nullable(), status: cardStatus,
  spec: json(cardSpec).nullable(), facts: json(z.array(fact)), steps: json(steps), token: z.string(),
  painted: z.string().nullable(), repaints: z.number(), error: z.string().nullable(),
  created_at: z.string(), made_at: z.string().nullable(), sent_at: z.string().nullable(),
});
export interface Card {
  id: string; recipientId: string | null; calledName: string; place: Place; day: string; origin: Origin;
  runId: number | null; status: CardStatus; spec: CardSpec | null; facts: Fact[]; steps: Steps; token: string;
  /** The style whose files are on disk, once they are. */
  painted: string | null; repaints: number; error: string | null; createdAt: string; madeAt: string | null; sentAt: string | null;
}
const toCard = (row: unknown): Card => {
  const r = cardRow.parse(row);
  return {
    id: r.id, recipientId: r.recipient_id, calledName: r.called_name, place: r.place, day: r.day, origin: r.origin, runId: r.run_id,
    status: r.status, spec: r.spec, facts: r.facts, steps: r.steps, token: r.token, painted: r.painted, repaints: r.repaints,
    error: r.error, createdAt: r.created_at, madeAt: r.made_at, sentAt: r.sent_at,
  };
};

const replyRow = z.object({
  id: z.string(), recipient_id: z.string().nullable(), status: z.enum(["listening", "heard", "failed"]), file: z.string(), mime: z.string(),
  day: z.string(), result: json(replyResult).nullable(), done: z.number(), created_at: z.string(),
});
export interface Reply {
  id: string; recipientId: string | null; status: "listening" | "heard" | "failed"; file: string; mime: string;
  day: string; result: ReplyResult | null; done: boolean; createdAt: string;
}
const toReply = (row: unknown): Reply => {
  const r = replyRow.parse(row);
  return { id: r.id, recipientId: r.recipient_id, status: r.status, file: r.file, mime: r.mime, day: r.day, result: r.result, done: r.done === 1, createdAt: r.created_at };
};

const runRow = z.object({
  id: z.number(), kind: z.enum(["visitor", "scheduled", "manual"]), started_at: z.string(), ended_at: z.string().nullable(),
  exit_code: z.number().nullable(), woke: z.number().nullable(), cards: z.number(), note: z.string().nullable(),
});
export type Run = z.infer<typeof runRow>;
const runFactRow = z.object({
  run_id: z.number(), person: z.number().nullable(), at: z.string(), kind: fact.shape.kind, source: z.string(),
  status: fact.shape.status, latency_ms: z.number().nullable(), note: z.string().nullable(), run_kind: z.enum(["visitor", "scheduled", "manual"]),
});
export type RunFact = z.infer<typeof runFactRow>;
const callRow = z.object({ at: z.string(), connector: z.string(), path: z.string(), status: z.number().nullable(), ms: z.number(), note: z.string().nullable() });
export type ConnectorCall = z.infer<typeof callRow>;
const numberRow = z.object({ n: z.number() });

export type Store = ReturnType<typeof openStore>;

/** Opens the one database file. The server and the daily job each open it. */
export function openStore(dataDir: string | null) {
  if (dataDir) mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const db = new Database(dataDir ? join(dataDir, "good-morning.db") : ":memory:");
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");
  db.exec(tables);
  const now = () => new Date().toISOString();

  const kept = {
    get(key: string): string | null {
      const row = z.object({ value: z.string() }).optional().parse(db.prepare("select value from facts_kept where key = ?").get(key));
      return row?.value ?? null;
    },
    set(key: string, value: string) {
      db.prepare("insert into facts_kept values (?, ?) on conflict(key) do update set value = excluded.value").run(key, value);
    },
  };

  const recipients = {
    all(): Recipient[] {
      return z.array(z.object({ id: z.string(), data: json(recipientInput) })).parse(db.prepare("select id, data from recipients order by created_at, id").all()).map((r) => ({ id: r.id, ...r.data }));
    },
    get(id: string): Recipient | null {
      return recipients.all().find((r) => r.id === id) ?? null;
    },
    save(id: string, data: RecipientInput) {
      db.prepare("insert into recipients values (?, ?, ?) on conflict(id) do update set data = excluded.data").run(id, JSON.stringify(data), now());
    },
    remove(id: string) {
      db.prepare("delete from recipients where id = ?").run(id);
    },
  };

  const list = (sql: string, ...args: (string | number)[]) => db.prepare(sql).all(...args).map(toCard);
  const cards = {
    get(id: string): Card | null {
      const row = db.prepare("select * from cards where id = ?").get(id);
      return row === undefined ? null : toCard(row);
    },
    create(card: Pick<Card, "id" | "recipientId" | "calledName" | "place" | "day" | "origin" | "runId" | "steps" | "token">) {
      db.prepare(`insert into cards (id, recipient_id, called_name, place, day, origin, run_id, status, steps, token, created_at)
        values (?, ?, ?, ?, ?, ?, ?, 'making', ?, ?, ?)`).run(card.id, card.recipientId, card.calledName, JSON.stringify(card.place), card.day, card.origin, card.runId, JSON.stringify(card.steps), card.token, now());
    },
    step(id: string, name: keyof Steps, ms: number) {
      db.prepare("update cards set steps = json_set(steps, '$.' || ?, ?) where id = ?").run(name, ms, id);
    },
    setSpec(id: string, spec: CardSpec, facts: readonly Fact[]) {
      db.prepare("update cards set spec = ?, facts = ? where id = ?").run(JSON.stringify(spec), JSON.stringify(facts), id);
    },
    restyle(id: string, spec: CardSpec) {
      db.prepare("update cards set spec = ?, painted = null, repaints = repaints + 1 where id = ?").run(JSON.stringify(spec), id);
    },
    /** Counts the card the first time it is made. */
    made(id: string, style: string) {
      const first = db.prepare("update cards set status = 'ready', made_at = ?, error = null where id = ? and status in ('making', 'failed')").run(now(), id).changes;
      db.prepare("update cards set painted = ? where id = ? and json_extract(spec, '$.style') = ?").run(style, id, style);
      if (first) kept.set("cards_made", String(cards.made_ever() + 1));
    },
    made_ever: () => Number(kept.get("cards_made") ?? "0"),
    fail(id: string, why: string) {
      db.prepare("update cards set status = 'failed', error = ? where id = ? and status = 'making'").run(why, id);
    },
    mark(id: string, status: "ready" | "sent" | "skipped") {
      db.prepare("update cards set status = ?, sent_at = ? where id = ? and status in ('ready', 'sent', 'skipped')").run(status, status === "sent" ? now() : null, id);
    },
    remove(id: string) {
      db.prepare("delete from cards where id = ?").run(id);
    },
    of: (recipientId: string) => list("select * from cards where recipient_id = ? order by day desc", recipientId),
    on: (recipientId: string, day: string) => list("select * from cards where recipient_id = ? and day = ?", recipientId, day)[0] ?? null,
    oldVisitorCards: (before: string) => list("select * from cards where recipient_id is null and created_at < ?", before),
    stuck: () => list("select * from cards where status = 'making' or (painted is null and spec is not null)"),
  };

  const replies = {
    get(id: string): Reply | null {
      const row = db.prepare("select * from replies where id = ?").get(id);
      return row === undefined ? null : toReply(row);
    },
    create(reply: Pick<Reply, "id" | "recipientId" | "file" | "mime" | "day">) {
      db.prepare("insert into replies (id, recipient_id, status, file, mime, day, created_at) values (?, ?, 'listening', ?, ?, ?, ?)").run(reply.id, reply.recipientId, reply.file, reply.mime, reply.day, now());
    },
    heard(id: string, result: ReplyResult) {
      db.prepare("update replies set status = 'heard', result = ? where id = ?").run(JSON.stringify(result), id);
    },
    listening(id: string) {
      db.prepare("update replies set status = 'listening' where id = ?").run(id);
    },
    fail(id: string) {
      db.prepare("update replies set status = 'failed' where id = ?").run(id);
    },
    done(id: string) {
      db.prepare("update replies set done = 1 where id = ?").run(id);
    },
    of: (recipientId: string) => db.prepare("select * from replies where recipient_id = ? order by created_at desc").all(recipientId).map(toReply),
    remove(id: string) {
      db.prepare("delete from replies where id = ?").run(id);
    },
    /** Notes shared from a phone that nobody was picked for. */
    unclaimed: (before: string) => db.prepare("select * from replies where recipient_id is null and created_at < ?").all(before).map(toReply),
    failUnheard() {
      db.prepare("update replies set status = 'failed' where status = 'listening'").run();
    },
  };

  const runs = {
    start(kind: RunKind, woke: boolean | null): number {
      return Number(db.prepare("insert into runs (kind, started_at, woke) values (?, ?, ?)").run(kind, now(), woke === null ? null : Number(woke)).lastInsertRowid);
    },
    end(id: number, exitCode: number, made: number, note: string | null) {
      db.prepare("update runs set ended_at = ?, exit_code = ?, cards = ?, note = ? where id = ?").run(now(), exitCode, made, note, id);
    },
    facts(runId: number, person: number | null, facts: readonly Fact[]) {
      const add = db.prepare("insert into run_facts (run_id, person, at, kind, source, status, latency_ms, note) values (?, ?, ?, ?, ?, ?, ?, ?)");
      db.transaction(() => {
        for (const f of facts) add.run(runId, person, f.fetchedAt ?? now(), f.kind, f.source, f.status, f.latencyMs, f.note);
      })();
    },
    scheduled: (limit: number) => z.array(runRow).parse(db.prepare("select * from runs where kind = 'scheduled' order by id desc limit ?").all(limit)),
    /** The last scheduled run that ended, or that was cut off before it could say so. */
    lastDaily: () => runRow.optional().parse(db.prepare("select * from runs where kind = 'scheduled' and (ended_at is not null or started_at < ?) order by id desc limit 1").get(new Date(Date.now() - RUN_LIMIT_MS).toISOString())) ?? null,
    lastFacts: (limit: number) => z.array(runFactRow).parse(db.prepare(`select f.*, r.kind as run_kind from run_facts f join runs r on r.id = f.run_id
      where f.run_id in (select id from runs order by id desc limit ?) order by f.run_id desc, f.id`).all(limit)),
    failures: (limit: number) => z.array(runFactRow).parse(db.prepare("select f.*, r.kind as run_kind from run_facts f join runs r on r.id = f.run_id where f.status = 'failed' order by f.id desc limit ?").all(limit)),
  };

  const calls = {
    add(call: Omit<ConnectorCall, "at">) {
      db.prepare("insert into connector_calls (at, connector, path, status, ms, note) values (?, ?, ?, ?, ?, ?)").run(now(), call.connector, call.path, call.status, call.ms, call.note);
    },
    last: (limit: number) => z.array(callRow).parse(db.prepare("select * from connector_calls order by id desc limit ?").all(limit)),
  };

  const limits = {
    /** Takes one from the allowance. False when there is none left. */
    take(key: string, allowed: number, windowMs: number, at = Date.now()): boolean {
      return db.transaction(() => {
        db.prepare("delete from demo_limits where resets_at <= ?").run(at);
        const row = z.object({ count: z.number() }).optional().parse(db.prepare("select count from demo_limits where key = ?").get(key));
        if (row && row.count >= allowed) return false;
        db.prepare("insert into demo_limits values (?, 1, ?) on conflict(key) do update set count = count + 1").run(key, at + windowMs);
        return true;
      })();
    },
    used(key: string, at = Date.now()): number {
      return numberRow.optional().parse(db.prepare("select count as n from demo_limits where key = ? and resets_at > ?").get(key, at))?.n ?? 0;
    },
    clear(key: string) {
      db.prepare("delete from demo_limits where key = ?").run(key);
    },
  };

  return { kept, recipients, cards, replies, runs, calls, limits, close: () => db.close() };
}
