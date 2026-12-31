import type { z } from "zod";

export interface Answer<T> { data: T; ms: number; at: string }

/** A failure with words fit for the proof page. */
export class SourceError extends Error {
  constructor(message: string, readonly ms: number, readonly status: number | null = null) {
    super(message);
  }
}

const hasCode = (value: unknown): value is { code: string } =>
  typeof value === "object" && value !== null && "code" in value && typeof value.code === "string";

export function explain(error: unknown, host: string): string {
  if (error instanceof Error && error.name === "TimeoutError") return "the source took too long";
  const cause = error instanceof Error ? error.cause : null;
  if (hasCode(cause) && (cause.code === "EAI_AGAIN" || cause.code === "ENOTFOUND")) {
    return `Could not resolve host: ${host}`;
  }
  if (hasCode(cause)) return `could not connect to ${host}: ${cause.code}`;
  return `no usable answer from ${host}`;
}

export async function getJson<T>(url: URL, schema: z.ZodType<T>, timeoutMs = 6000): Promise<Answer<T>> {
  const start = performance.now();
  const at = new Date().toISOString();
  const elapsed = () => Math.round(performance.now() - start);
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new SourceError(`${url.host} answered ${response.status}`, elapsed(), response.status);
    body = await response.json();
  } catch (error) {
    if (error instanceof SourceError) throw error;
    throw new SourceError(explain(error, url.host), elapsed());
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new SourceError(`${url.host} sent an answer in the wrong shape`, elapsed(), response.status);
  return { data: parsed.data, ms: elapsed(), at };
}
