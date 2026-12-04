import { describe, expect, it } from "vitest";

import { patientsHref } from "./list-url";

describe("patientsHref", () => {
  it("leaves default values out of the URL", () => {
    expect(patientsHref({})).toBe("/patients");
    expect(patientsHref({ status: "active", q: "  ", page: 1 })).toBe("/patients");
  });

  it("combines status, search and page", () => {
    expect(patientsHref({ status: "inactive", q: "gomez", page: 2 })).toBe(
      "/patients?status=inactive&q=gomez&page=2",
    );
  });

  it("encodes the search text", () => {
    expect(patientsHref({ q: "Núñez & co" })).toBe("/patients?q=N%C3%BA%C3%B1ez+%26+co");
  });
});
