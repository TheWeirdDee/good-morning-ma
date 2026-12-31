import { describe, expect, it } from "vitest";
import { matchRoute } from "../web/src/router.js";

describe("matchRoute", () => {
  it.each([
    ["/", "home"], ["/c/abc", "card"], ["/reply/sample/a", "sampleReply"],
    ["/reply/sample/b", "sampleReply"], ["/unlock", "unlock"], ["/today", "today"],
    ["/send/abc", "send"], ["/people", "people"], ["/people/new", "personNew"],
    ["/people/7", "person"], ["/history", "history"], ["/reply/new", "replyNew"],
    ["/reply/7", "reply"], ["/styles", "styles"], ["/proof", "proof"], ["/today/", "today"],
  ])("%s is %s", (path, name) => {
    expect(matchRoute(path)?.name).toBe(name);
  });

  it("reads the parameter", () => {
    expect(matchRoute("/c/a%20b")?.params).toEqual({ id: "a b" });
  });

  it.each(["/nope", "/reply/sample/c", "/c", "/c/%E0%A4%A"])("%s has no page", (path) => {
    expect(matchRoute(path)).toBeNull();
  });
});
