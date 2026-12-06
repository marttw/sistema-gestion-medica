import { beforeEach, describe, expect, it } from "vitest";

import type { CurrentUser } from "@/features/auth/session";
import { createDoctor, createPatient } from "@/test/integration/factories";
import { signInAs } from "@/test/integration/session";

import { getMyPatients, PATIENTS_PAGE_SIZE } from "./queries";
import type { PatientStatus } from "./types";

// Search, status filter, ordering and pagination, run by PostgreSQL itself.
// The unit tests check the Prisma filter we build; these check that
// PostgreSQL answers it the way the doctor expects.

const names = async (params: { status?: PatientStatus; q?: string; page?: number }) =>
  (
    await getMyPatients({ status: params.status ?? "active", q: params.q ?? "", page: params.page ?? 1 })
  ).patients.map((p) => `${p.firstName} ${p.lastName}`);

describe("getMyPatients (integration)", () => {
  let ana: CurrentUser;

  beforeEach(async () => {
    ana = await createDoctor({ name: "Dra. Ana Pérez" });
    signInAs(ana);
  });

  describe("search", () => {
    beforeEach(async () => {
      await createPatient(ana, { firstName: "Lucía", lastName: "Fernández", documentNumber: "30111222" });
      await createPatient(ana, { firstName: "Carla", lastName: "Núñez", documentNumber: "35444555" });
      await createPatient(ana, { firstName: "Juan", lastName: "Gómez", documentNumber: "27888333" });
      await createPatient(ana, { firstName: "Juan", lastName: "Gómez", documentNumber: "44999444" });
      await createPatient(ana, { firstName: "Martín", lastName: "Agüero", documentNumber: "31222333" });
    });

    it.each([
      ["without accents", "nunez", ["Carla Núñez"]],
      ["with accents and capitals", "NÚÑEZ", ["Carla Núñez"]],
      ["with diaeresis", "aguero", ["Martín Agüero"]],
      ["by part of the name", "fern", ["Lucía Fernández"]],
      ["every word must match", "lucia fern", ["Lucía Fernández"]],
      ["words in any order", "gomez juan", ["Juan Gómez", "Juan Gómez"]],
      ["by DNI with dots", "30.111", ["Lucía Fernández"]],
      ["by the start of the DNI only", "111222", []],
      ["no match", "zapata", []],
      ["LIKE wildcards are plain text", "%", ["Martín Agüero", "Lucía Fernández", "Juan Gómez", "Juan Gómez", "Carla Núñez"]],
    ])("%s: %j", async (_case, q, expected) => {
      expect(await names({ q })).toEqual(expected);
    });

    it("tells namesakes apart by DNI", async () => {
      expect(await names({ q: "gomez 44999" })).toEqual(["Juan Gómez"]);
    });
  });

  describe("status filter", () => {
    beforeEach(async () => {
      await createPatient(ana, { firstName: "Activa", lastName: "Torres" });
      await createPatient(ana, { firstName: "Inactivo", lastName: "Torres", deactivatedAt: new Date() });
      await createPatient(ana, { firstName: "Inactiva", lastName: "Benítez", deactivatedAt: new Date() });
    });

    it("lists only active patients by default", async () => {
      expect(await names({})).toEqual(["Activa Torres"]);
    });

    it("lists only inactive patients when asked", async () => {
      expect(await names({ status: "inactive" })).toEqual(["Inactiva Benítez", "Inactivo Torres"]);
    });

    it("combines status and search", async () => {
      expect(await names({ status: "inactive", q: "torres" })).toEqual(["Inactivo Torres"]);
      expect(await names({ status: "active", q: "benitez" })).toEqual([]);
    });
  });

  // Ordering comes from PostgreSQL's collation (ICU es-AR): accents do not
  // push names to the end, as a plain byte comparison would.
  it("sorts by last name, then first name, the Spanish way", async () => {
    for (const [firstName, lastName] of [
      ["Zoe", "Álvarez"],
      ["Ana", "Zapata"],
      ["Martín", "Agüero"],
      ["Bruno", "Álvarez"],
      ["Ñato", "Núñez"],
      ["Nora", "Nuñez"],
    ]) {
      await createPatient(ana, { firstName, lastName });
    }

    expect(await names({})).toEqual([
      "Martín Agüero",
      "Bruno Álvarez",
      "Zoe Álvarez",
      "Nora Nuñez",
      "Ñato Núñez",
      "Ana Zapata",
    ]);
  });

  describe("pagination", () => {
    const TOTAL = PATIENTS_PAGE_SIZE * 2 + 3; // 23: pages of 10, 10 and 3

    beforeEach(async () => {
      // Same name for everyone: only the id breaks the tie, so this also
      // checks the order is stable when names repeat.
      for (let i = 0; i < TOTAL; i++) {
        await createPatient(ana, { firstName: "Juan", lastName: "Pérez" });
      }
    });

    it("splits the list into pages without repeating or skipping anyone", async () => {
      const pages = await Promise.all(
        [1, 2, 3].map((page) => getMyPatients({ status: "active", q: "", page })),
      );

      expect(pages.map((p) => p.patients.length)).toEqual([10, 10, 3]);
      expect(pages.every((p) => p.total === TOTAL && p.pageCount === 3)).toBe(true);
      const ids = pages.flatMap((p) => p.patients.map((patient) => patient.id));
      expect(new Set(ids).size).toBe(TOTAL);
    });

    it("returns the same page twice in a row", async () => {
      const first = await getMyPatients({ status: "active", q: "", page: 2 });
      const second = await getMyPatients({ status: "active", q: "", page: 2 });
      expect(second.patients).toEqual(first.patients);
    });

    it("returns an empty page past the end, with the real page count", async () => {
      const page = await getMyPatients({ status: "active", q: "", page: 99 });
      expect(page).toMatchObject({ patients: [], total: TOTAL, page: 99, pageCount: 3 });
    });
  });

  it("reports one page when there are no patients", async () => {
    expect(await getMyPatients({ status: "active", q: "", page: 1 })).toMatchObject({
      patients: [],
      total: 0,
      pageCount: 1,
    });
  });
});
