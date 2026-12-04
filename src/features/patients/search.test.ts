import { describe, expect, it } from "vitest";

import { buildSearchText, normalizeSearchText, searchWhere, toSearchTerms } from "./search";

describe("normalizeSearchText", () => {
  it.each([
    ["Lucía", "lucia"],
    ["NÚÑEZ", "nunez"],
    ["Agüero", "aguero"],
    ["  Juan   Carlos ", "juan carlos"],
    ["O'Connor-Díaz", "o'connor-diaz"],
  ])("%j -> %j", (input, expected) => {
    expect(normalizeSearchText(input)).toBe(expected);
  });
});

describe("buildSearchText", () => {
  it("stores first and last name, normalized", () => {
    expect(buildSearchText("Juan Carlos", "López")).toBe("juan carlos lopez");
  });
});

describe("toSearchTerms", () => {
  it.each([
    ["gomez", ["gomez"]],
    ["  Lucía  FERN ", ["lucia", "fern"]],
    ["30.111.222", ["30111222"]],
    ["30 111", ["30", "111"]],
    ["%_", []],
    ["   ", []],
    ["a%b", ["a", "b"]],
    ["uno dos tres cuatro cinco seis", ["uno", "dos", "tres", "cuatro", "cinco"]],
  ])("%j -> %j", (query, expected) => {
    expect(toSearchTerms(query)).toEqual(expected);
  });

  // The same function normalizes what is stored and what is typed, so a
  // search written with or without accents finds the same patient.
  it.each(["nuñez", "NUNEZ", "Núñez", "nu"])("%j matches the stored 'Núñez'", (query) => {
    const stored = buildSearchText("Carla", "Núñez");
    expect(toSearchTerms(query).every((term) => stored.includes(term))).toBe(true);
  });
});

describe("searchWhere", () => {
  it("adds no condition without terms", () => {
    expect(searchWhere([])).toEqual({});
  });

  it("matches a word against the name", () => {
    expect(searchWhere(["gomez"])).toEqual({
      AND: [{ OR: [{ searchText: { contains: "gomez" } }] }],
    });
  });

  it("matches a number against the name or the beginning of the DNI", () => {
    expect(searchWhere(["30111"])).toEqual({
      AND: [
        {
          OR: [
            { searchText: { contains: "30111" } },
            { documentNumber: { startsWith: "30111" } },
          ],
        },
      ],
    });
  });

  it("requires every term (AND)", () => {
    const where = searchWhere(["lucia", "fern"]);
    expect(where.AND).toHaveLength(2);
  });
});
