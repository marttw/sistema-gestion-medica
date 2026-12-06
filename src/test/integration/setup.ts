import { afterAll, beforeEach, inject, vi } from "vitest";

import { assertTestDatabase } from "./database-url";
import { signOut } from "./session";

// Runs before every integration test file.

// 1. Point the app's Prisma client at the test database (created and
//    migrated by global-setup.ts). It must happen before @/lib/db is first
//    imported, which is why db is only imported dynamically below.
process.env.DATABASE_URL = inject("databaseUrl");

// 2. Replace only what needs a running Next.js server: the session (cookies)
//    and the page cache. Server Actions, validation, the repository, Prisma
//    and PostgreSQL are the real ones.
vi.mock("@/features/auth/session", async () => {
  const { fakeRequireSession } = await import("./session");
  return { requireSession: fakeRequireSession };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// 3. Every test starts with an empty database and nobody signed in, so tests
//    never depend on each other or on the order they run in.
beforeEach(async () => {
  assertTestDatabase(process.env.DATABASE_URL!);
  const { db } = await import("@/lib/db");
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE "patient", "session", "account", "verification", "user" CASCADE',
  );
  signOut();
});

afterAll(async () => {
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
