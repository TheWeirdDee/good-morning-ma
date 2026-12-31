import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import type { Context } from "hono";

/** Sends a file, or the part asked for. iPhones only play audio and video served in ranges. */
export async function sendFile(c: Context, path: string, type: string, headers: Record<string, string> = {}): Promise<Response> {
  const size = await stat(path).then((s) => s.size, () => null);
  if (size === null) return c.json({ error: "not_found" }, 404);
  const base = { "content-type": type, "accept-ranges": "bytes", "cache-control": "private, no-cache", ...headers };
  const range = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("range") ?? "");
  const read = (start: number, end: number) => new Response(Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream, {
    status: range ? 206 : 200,
    headers: { ...base, "content-length": String(end - start + 1), ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) },
  });
  if (size === 0) return new Response(null, { headers: base });
  if (!range || (range[1] === "" && range[2] === "")) return read(0, size - 1);
  const start = range[1] === "" ? Math.max(0, size - Number(range[2])) : Number(range[1]);
  const end = range[1] === "" || range[2] === "" ? size - 1 : Math.min(Number(range[2]), size - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  return read(start, end);
}
