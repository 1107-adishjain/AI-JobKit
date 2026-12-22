import { defineConfig } from "vitest/config";

// Unit tests are hermetic: no network, no Supabase, no Gemini, no Stripe.
// `server-only` throws outside Next.js, so it is aliased to an empty module.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": new URL("./tests/setup/empty.ts", import.meta.url).pathname },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
