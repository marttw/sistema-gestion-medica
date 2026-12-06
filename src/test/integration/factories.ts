import { randomUUID } from "node:crypto";

import type { CurrentUser } from "@/features/auth/session";
import { buildSearchText } from "@/features/patients/search";
import { db } from "@/lib/db";

// Factories: create the rows a test needs, with fictitious defaults, so each
// test only spells out what matters to it:
//
//   const ana = await createDoctor({ name: "Dra. Ana Pérez" });
//   await createPatient(ana, { lastName: "Gómez", deactivatedAt: new Date() });
//
// They write straight to the database (not through the code under test),
// so a bug in the app cannot hide behind the test data.

let sequence = 0;
const next = () => ++sequence;

export async function createDoctor(
  overrides: Partial<Pick<CurrentUser, "name" | "email">> = {},
): Promise<CurrentUser> {
  const n = next();
  return db.user.create({
    data: {
      id: randomUUID(),
      name: overrides.name ?? `Dra. Médica ${n}`,
      email: overrides.email ?? `medica${n}@example.com`,
      emailVerified: true,
    },
    select: { id: true, name: true, email: true },
  });
}

type PatientOverrides = Partial<{
  firstName: string;
  lastName: string;
  documentNumber: string;
  birthDate: Date;
  phone: string | null;
  email: string | null;
  healthInsurance: string | null;
  insuranceNumber: string | null;
  deactivatedAt: Date | null;
}>;

export async function createPatient(doctor: { id: string }, overrides: PatientOverrides = {}) {
  const n = next();
  const firstName = overrides.firstName ?? "Paciente";
  const lastName = overrides.lastName ?? `Prueba ${n}`;
  return db.patient.create({
    data: {
      firstName,
      lastName,
      // Unique per call: 40000001, 40000002, ...
      documentNumber: overrides.documentNumber ?? String(40_000_000 + n),
      birthDate: overrides.birthDate ?? new Date("1980-01-01T00:00:00.000Z"),
      phone: overrides.phone ?? null,
      email: overrides.email ?? null,
      healthInsurance: overrides.healthInsurance ?? null,
      insuranceNumber: overrides.insuranceNumber ?? null,
      deactivatedAt: overrides.deactivatedAt ?? null,
      searchText: buildSearchText(firstName, lastName),
      doctorId: doctor.id,
    },
  });
}

// The patient as stored, to check what an action really wrote.
export function findStoredPatient(id: string) {
  return db.patient.findUniqueOrThrow({ where: { id } });
}

// Raw form values, as the browser sends them (strings, DNI with dots).
export function patientFormInput(overrides: Record<string, string> = {}) {
  return {
    firstName: "Lucía",
    lastName: "Fernández",
    documentNumber: "30.111.222",
    birthDate: "1983-05-14",
    phone: "",
    email: "",
    healthInsurance: "",
    insuranceNumber: "",
    ...overrides,
  };
}
