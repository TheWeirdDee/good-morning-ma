import { hrtime } from "node:process";

/**
 * Wall clock minus monotonic clock, in milliseconds. The monotonic clock stops
 * while the Sprite sleeps, so this number grows by exactly the time asleep.
 */
export const sleepDrift = () => Date.now() - Number(hrtime.bigint() / 1_000_000n);
