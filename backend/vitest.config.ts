import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Run in Node.js environment — not jsdom (which is for browser testing)
    environment: "node",

    // Where to find test files
    include: ["src/**/*.test.ts"],

    // Show each test name in output, not just a summary
    reporter: "verbose",

    // 10 second timeout per test
    // If a test takes longer, it's probably waiting on a real network call
    // meaning a mock is missing
    testTimeout: 10000,

    // Make describe/it/expect available without importing them in every file
    globals: true,
  },
});
