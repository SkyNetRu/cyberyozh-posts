import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // Logic tests run in Node; component tests (*.test.tsx) opt into jsdom.
    environment: "node",
    restoreMocks: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
