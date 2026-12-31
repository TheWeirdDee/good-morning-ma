import { expect, test } from "vitest";
import { isNear } from "../server/time.js";

test("a run counts as scheduled only around the wake time", () => {
  const near = (iso: string, time = "06:00") => isNear("Africa/Lagos", time, 15, new Date(iso));
  expect(near("2027-01-01T05:00:02Z")).toBe(true);
  expect(near("2027-01-01T05:14:59Z")).toBe(true);
  expect(near("2026-12-31T18:30:00Z")).toBe(false);
  expect(near("2026-12-31T22:58:00Z", "00:05")).toBe(true);
});
