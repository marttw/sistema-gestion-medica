// Which database the integration tests use. They empty its tables before
// every test, so it must never be the development (or any real) database.
//
// - TEST_DATABASE_URL, if set, is used as is (e.g. in CI).
// - Otherwise it is DATABASE_URL with "_test" added to the database name:
//   medical_app_dev -> medical_app_dev_test, in the same PostgreSQL server.
//
// Either way the name must end in "_test", or the tests refuse to run.
export function resolveTestDatabaseUrl(env: {
  DATABASE_URL?: string;
  TEST_DATABASE_URL?: string;
}): string {
  const source = env.TEST_DATABASE_URL ?? env.DATABASE_URL;
  if (!source) {
    throw new Error(
      "Set DATABASE_URL (or TEST_DATABASE_URL) to run the integration tests. See .env.example.",
    );
  }

  const url = new URL(source);
  const name = databaseName(url);
  if (!env.TEST_DATABASE_URL && !name.endsWith("_test")) {
    url.pathname = `/${name}_test`;
  }

  assertTestDatabase(url.toString());
  return url.toString();
}

// Safety net, also checked right before tables are emptied.
export function assertTestDatabase(connectionString: string): void {
  const name = databaseName(new URL(connectionString));
  if (!name.endsWith("_test")) {
    throw new Error(
      `Refusing to use database "${name}" for tests: its name must end in "_test".`,
    );
  }
}

export function databaseName(url: URL): string {
  return decodeURIComponent(url.pathname.replace(/^\//, ""));
}
