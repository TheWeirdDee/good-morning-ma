import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 60_000,
    env: {
      DATA_DIR: join(tmpdir(), `good-morning-ma-test-${process.pid}`),
      OWNER_KEY: "test-owner-key", SESSION_SECRET: "test-session-secret", PUSHOVER_USER_KEY: "test-user", PUBLIC_URL: "http://localhost",
    },
  },
});
