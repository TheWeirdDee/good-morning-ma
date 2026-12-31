import type { CardSpec, Fact, FactKind, FactStatus, StyleId } from "../../card/spec.js";
import type { CardStatus, Place, Recipient, RecipientInput, ReplyResult, Steps } from "../../server/db/schema.js";

export type { CardStatus, Place, Recipient, RecipientInput, ReplyResult, Steps };

export interface CardView {
  id: string; status: CardStatus; calledName: string; city: string; place: string; timezone: string; day: string; steps: Steps;
  spec: CardSpec | null; facts: Fact[]; painted: StyleId | null; madeAt: string | null; sentAt: string | null; family: boolean; weatherAt: string | null;
}
export interface Site { cardsMade: number; day: string; lastRun: string | null }
export interface Today { wakeTime: string; failure: string | null; people: { person: Recipient; card: CardView | null }[] }
export interface ReplyView {
  id: string; status: "listening" | "heard" | "failed"; result: ReplyResult | null; done: boolean; createdAt: string;
  person: { id: string; calledName: string; phone: string | null } | null;
}
export interface ProofFact { run: number; runKind: "visitor" | "scheduled" | "manual"; person: number | null; at: string; kind: FactKind; source: string; status: FactStatus; latencyMs: number | null; note: string | null }
export interface Proof {
  scheduled: { startedAt: string; endedAt: string | null; exitCode: number | null; woke: boolean | null; cards: number; note: string | null }[];
  facts: ProofFact[]; failures: ProofFact[];
  calls: { at: string; connector: string; path: string; status: number | null; ms: number; note: string | null }[];
  egress: { domain?: string; include?: string; action?: string }[]; egressLive: boolean; commit: string | null;
}

export type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

export async function call<T>(path: string, init: { method?: string; json?: unknown; body?: Blob } = {}): Promise<Result<T>> {
  try {
    const headers: Record<string, string> = init.json !== undefined ? { "content-type": "application/json" } : init.body?.type ? { "content-type": init.body.type } : {};
    const response = await fetch(path, {
      method: init.method ?? (init.json !== undefined || init.body ? "POST" : "GET"), headers,
      ...(init.json !== undefined ? { body: JSON.stringify(init.json) } : init.body ? { body: init.body } : {}),
    });
    const body: T & { error?: string } = await response.json();
    if (response.ok) return { ok: true, data: body };
    if (body.error === "locked_out") window.location.assign("/unlock");
    return { ok: false, status: response.status, error: body.error ?? "down" };
  } catch {
    return { ok: false, status: 0, error: "down" };
  }
}

export const cardFile = (card: Pick<CardView, "id">, style: StyleId, file: "card.mp4" | "card.gif" | "card.png", token: string | null) =>
  `/api/cards/${card.id}/${style}/${file}${token ? `?k=${encodeURIComponent(token)}` : ""}`;
