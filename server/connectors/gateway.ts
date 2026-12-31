import { z } from "zod";
import { config } from "../config.js";
import type { Store } from "../db/index.js";
import { explain } from "../net.js";

export type Connector = "gemini" | "deepgram" | "pushover";

const listing = z.object({ connections: z.array(z.object({ provider: z.string(), gateway_base_url: z.string() })) });
const found = new Map<string, string>();

/** Asks the gateway which connectors this Sprite may use. No key ever reaches the Sprite. */
async function baseUrl(connector: Connector): Promise<string> {
  const known = found.get(connector);
  if (known) return known;
  const response = await fetch(`${config.gateway}/list`, { signal: AbortSignal.timeout(5000) });
  for (const c of listing.parse(await response.json()).connections) found.set(c.provider, c.gateway_base_url);
  const base = found.get(connector);
  if (!base) throw new Error(`no ${connector} connector is granted to this Sprite`);
  return base;
}

export class ConnectorError extends Error {
  constructor(message: string, readonly status: number | null, readonly ms: number) {
    super(message);
  }
}

export interface ConnectorAnswer { body: unknown; ms: number }

/** One call through the gateway, written down for the proof page whatever happens. */
export async function callConnector(
  store: Store, connector: Connector, path: string, query: string,
  init: { body: string | Uint8Array<ArrayBuffer>; type: string; timeoutMs: number },
): Promise<ConnectorAnswer> {
  const start = performance.now();
  let status: number | null = null;
  let note: string | null = null;
  const elapsed = () => Math.round(performance.now() - start);
  try {
    const base = await baseUrl(connector);
    const response = await fetch(`${base}${path}${query}`, {
      method: "POST", headers: { "content-type": init.type }, body: init.body, signal: AbortSignal.timeout(init.timeoutMs),
    });
    status = response.status;
    const text = await response.text();
    if (!response.ok) {
      note = `answered ${status}`;
      throw new ConnectorError(note, status, elapsed());
    }
    return { body: JSON.parse(text), ms: elapsed() };
  } catch (error) {
    if (error instanceof ConnectorError) throw error;
    note = explain(error, "the connector gateway");
    throw new ConnectorError(note, status, elapsed());
  } finally {
    store.calls.add({ connector, path, status, ms: elapsed(), note });
  }
}
