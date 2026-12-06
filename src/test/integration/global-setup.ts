import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

import { config } from "dotenv";
import { Client } from "pg";
import type { TestProject } from "vitest/node";

import { databaseName, resolveTestDatabaseUrl } from "./database-url";

// Runs once, before all the integration tests (in the main Vitest process):
// 1. works out the test database URL (see database-url.ts),
// 2. creates that database if it does not exist yet,
// 3. applies the same migrations as production (prisma migrate deploy),
// 4. hands the URL to the test files (provide -> inject, in setup.ts).
export default async function setup(project: TestProject) {
  // Local runs read DATABASE_URL from .env; in CI it comes from the
  // environment. quiet: no dotenv banner in the test output.
  config({ quiet: true });
  const url = resolveTestDatabaseUrl({
    DATABASE_URL: process.env.DATABASE_URL,
    TEST_DATABASE_URL: process.env.TEST_DATABASE_URL,
  });

  await createDatabaseIfMissing(url);
  migrate(url);

  project.provide("databaseUrl", url);
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

async function createDatabaseIfMissing(url: string) {
  const name = databaseName(new URL(url));
  // CREATE DATABASE has to run while connected to another database.
  const admin = new URL(url);
  admin.pathname = "/postgres";
  admin.search = "";

  const client = new Client({ connectionString: admin.toString() });
  try {
    await client.connect();
  } catch (error) {
    throw new Error(
      "Cannot reach PostgreSQL for the integration tests. Is the database running (docker compose up -d)?",
      { cause: error },
    );
  }
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [
      name,
    ]);
    if (rowCount === 0) {
      // Identifiers cannot be query parameters: quote it by hand. The new
      // database copies the server defaults, including the ICU es-AR locale
      // from docker-compose.yml, so ORDER BY behaves as in development.
      await client.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
    }
  } finally {
    await client.end();
  }
}

// The Prisma CLI, run with this same Node (works the same on Windows and
// Linux, no shell involved). Output is shown only if it fails.
function migrate(url: string) {
  const prismaCli = createRequire(import.meta.url).resolve("prisma/build/index.js");
  try {
    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
      env: { ...process.env, DATABASE_URL: url },
      stdio: "pipe",
    });
  } catch (error) {
    const output = (error as { stdout?: Buffer; stderr?: Buffer }) ?? {};
    throw new Error(
      `prisma migrate deploy failed on the test database:\n${output.stdout ?? ""}${output.stderr ?? ""}`,
      { cause: error },
    );
  }
}
