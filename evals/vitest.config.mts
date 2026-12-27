import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import base from "../vitest.config.mts";

export default defineConfig({
  ...base,
  root: fileURLToPath(new URL("..", import.meta.url)),
  test: { include: ["evals/**/*.eval.ts"], testTimeout: 280_000, maxConcurrency: 3 },
});
