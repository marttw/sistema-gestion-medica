import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Three kinds of tests, each with the environment it needs (see README, "Tests"):
//
// - unit:        *.test.ts             Node, dependencies mocked. Fast.
// - components:  *.test.tsx            jsdom (a simulated browser) + Testing Library.
// - integration: *.integration.test.ts Real Server Actions against a real
//                                      PostgreSQL test database (needs Docker).
//
// pnpm test runs unit + components; pnpm test:integration and pnpm test:all
// add the integration tests.
export default defineConfig({
  resolve: {
    // Resolve the "@/..." alias from tsconfig.json.
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["src/test/setup-dom.ts"],
        },
      },
      {
        extends: true,
        resolve: {
          alias: {
            // "server-only" throws outside React Server Components. These
            // tests run the server code directly, so use its no-op version.
            "server-only": fileURLToPath(
              new URL("node_modules/server-only/empty.js", import.meta.url),
            ),
          },
        },
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.integration.test.ts"],
          globalSetup: ["src/test/integration/global-setup.ts"],
          setupFiles: ["src/test/integration/setup.ts"],
          // All files share one database and empty it before each test:
          // run them one at a time.
          fileParallelism: false,
          // A real database is slower than a mock.
          testTimeout: 15_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
