import type { Prisma } from "@/generated/prisma/client";

// Patient search. The same normalization runs when a patient is saved (it
// fills the searchText column) and when the doctor searches, so both sides
// always compare like with like: "Lucía Núñez" is stored as "lucia nunez",
// and typing "LUCIA nuñez" searches for "lucia" and "nunez".

const MAX_TERMS = 5;

// Lowercase, without accents (á -> a, ñ -> n, ü -> u) and with single spaces.
// NFD splits "á" into "a" + a combining accent mark (\p{M}), which is removed.
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// The value stored in Patient.searchText.
export function buildSearchText(firstName: string, lastName: string): string {
  return normalizeSearchText(`${firstName} ${lastName}`);
}

// What the doctor typed, as normalized search terms. Only letters, digits,
// apostrophes and hyphens are kept: names never need anything else, and it
// rules out LIKE wildcards (% and _). Dots are dropped so "30.111" -> "30111".
// Returns [] when nothing searchable is left (e.g. "   " or "%%").
export function toSearchTerms(query: string): string[] {
  return normalizeSearchText(query.replace(/\./g, ""))
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(" ")
    .filter(Boolean)
    .slice(0, MAX_TERMS);
}

// Prisma filter for the terms. Every term must match (AND), and each term
// may match the name (anywhere in "first last") or, if it is a number, the
// beginning of the DNI. "lucia fern" -> Lucía Fernández; "30111" -> DNI
// 30.111.222. No terms -> no filter.
export function searchWhere(terms: string[]): Prisma.PatientWhereInput {
  if (terms.length === 0) return {};
  return {
    AND: terms.map((term) => ({
      OR: [
        { searchText: { contains: term } },
        ...(/^\d+$/.test(term) ? [{ documentNumber: { startsWith: term } }] : []),
      ],
    })),
  };
}
