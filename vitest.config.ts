import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      exclude: [
        "**/*.test.*",
        "**/*.d.ts",
        "**/node_modules/**",
        "**/dist/**",
        "**/peer/**",
        "**/esnext/**",
        "**/standalone/**",
      ],
      include: ["lib/**/*"],
    },
    restoreMocks: true,
    snapshotFormat: {
      printBasicPrototype: true,
    },
  },
});
