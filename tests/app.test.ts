import { describe, expect, it } from "vitest";
import { createApp } from "../server/app.js";

describe("server", () => {
  const app = createApp("./web");

  it("answers the health check", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("returns 404 for an unknown API path instead of the page", async () => {
    expect((await app.request("/api/nope")).status).toBe(404);
  });

  it("serves the page for any other path", async () => {
    const res = await app.request("/styles");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('id="root"');
  });
});
