import { describe, expect, it } from "vitest";

import { assertTestDatabase, resolveTestDatabaseUrl } from "./database-url";

const DEV_URL = "postgresql://user:secret@localhost:5432/medical_app_dev?schema=public";

describe("resolveTestDatabaseUrl", () => {
  it("adds _test to the development database name", () => {
    expect(resolveTestDatabaseUrl({ DATABASE_URL: DEV_URL })).toBe(
      "postgresql://user:secret@localhost:5432/medical_app_dev_test?schema=public",
    );
  });

  it("keeps a name that already ends in _test", () => {
    const url = "postgresql://user:secret@localhost:5432/medical_app_test";
    expect(resolveTestDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it("prefers TEST_DATABASE_URL", () => {
    const url = "postgresql://ci:ci@db:5432/ci_test";
    expect(resolveTestDatabaseUrl({ DATABASE_URL: DEV_URL, TEST_DATABASE_URL: url })).toBe(url);
  });

  // The tests empty every table: pointing them at a real database by mistake
  // must fail before anything is deleted.
  it("refuses a TEST_DATABASE_URL that is not a test database", () => {
    expect(() =>
      resolveTestDatabaseUrl({ DATABASE_URL: DEV_URL, TEST_DATABASE_URL: DEV_URL }),
    ).toThrow(/must end in "_test"/);
  });

  it("fails clearly without any URL", () => {
    expect(() => resolveTestDatabaseUrl({})).toThrow(/DATABASE_URL/);
  });
});

describe("assertTestDatabase", () => {
  it("accepts only databases whose name ends in _test", () => {
    expect(() => assertTestDatabase("postgresql://u:p@h/app_test")).not.toThrow();
    expect(() => assertTestDatabase("postgresql://u:p@h/app_testing")).toThrow();
    expect(() => assertTestDatabase(DEV_URL)).toThrow();
  });
});
