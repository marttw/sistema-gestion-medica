import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

import type { PatientFormData } from "./schemas/patient-schema";
import { buildSearchText, searchWhere } from "./search";
import type { PatientDetail, PatientListItem, PatientStatus } from "./types";

// Only the administrative columns the list shows (never doctorId).
// `satisfies` checks the shape against Prisma's types without widening it.
const patientSelect = {
  id: true,
  firstName: true,
  lastName: true,
  documentNumber: true,
  birthDate: true,
  phone: true,
  email: true,
  healthInsurance: true,
  insuranceNumber: true,
} satisfies Prisma.PatientSelect;

// The detail also shows when the patient was last modified and whether it
// is inactive.
const patientDetailSelect = {
  ...patientSelect,
  updatedAt: true,
  deactivatedAt: true,
} satisfies Prisma.PatientSelect;

// Persistence only: no session, no business rules. It trusts the doctorId it
// receives, so it must only be called from code that took that id from the
// authenticated session (see queries.ts), never from user input.
//
// One page of the doctor's patients that match the filters, plus how many
// match in total (to paginate). Filtering, ordering and paging all happen in
// PostgreSQL: only the requested page travels to the server (and the page's
// HTML to the browser), never the doctor's whole list.
export async function findPatientsByDoctor(
  doctorId: string,
  filter: { status: PatientStatus; terms: string[] },
  page: { skip: number; take: number },
): Promise<{ patients: PatientListItem[]; total: number }> {
  // doctorId is always part of the WHERE; the search only narrows it further.
  const where: Prisma.PatientWhereInput = {
    doctorId,
    deactivatedAt: statusFilter[filter.status],
    ...searchWhere(filter.terms),
  };

  // Both queries in one transaction, so the total matches the page even if
  // a patient is created or deactivated at the same moment.
  const [patients, total] = await db.$transaction([
    db.patient.findMany({
      where,
      select: patientSelect,
      // id breaks ties (two "Gómez, Juan"): without it, PostgreSQL may return
      // equal rows in any order, and a patient could repeat or vanish
      // between pages.
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
      skip: page.skip,
      take: page.take,
    }),
    db.patient.count({ where }),
  ]);
  return { patients, total };
}

// Soft delete: deactivatedAt is null for active patients and holds the
// deactivation date for inactive ones.
const statusFilter = {
  active: null,
  inactive: { not: null },
} satisfies Record<PatientStatus, Prisma.PatientWhereInput["deactivatedAt"]>;

// One patient, only if it belongs to the given doctor. Both conditions go in
// the same WHERE, so another doctor's patient and a missing one look the same
// (null): there is no separate ownership check that could be forgotten, and
// no way to learn that an id exists in someone else's account.
export async function findPatientForDoctor(
  doctorId: string,
  patientId: string,
): Promise<PatientDetail | null> {
  return db.patient.findFirst({
    where: { id: patientId, doctorId },
    select: patientDetailSelect,
  });
}

// Updates a patient only if it belongs to the given doctor and is active;
// returns false when no row matched (missing, another doctor's or inactive:
// the same answer for all). An inactive patient must be reactivated first.
// Ownership and the write are one atomic statement, with no "read, check,
// then write" gap. Prisma sets updatedAt (@updatedAt) automatically.
// Throws DuplicateDocumentNumberError when the new DNI belongs to another of
// the doctor's patients. Keeping its own DNI is not a conflict (same row).
export async function updatePatientForDoctor(
  doctorId: string,
  patientId: string,
  data: PatientFormData,
): Promise<boolean> {
  try {
    const { count } = await db.patient.updateMany({
      where: { id: patientId, doctorId, deactivatedAt: null },
      data: { ...data, searchText: buildSearchText(data.firstName, data.lastName) },
    });
    return count > 0;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateDocumentNumberError();
    }
    throw error;
  }
}

// Soft delete: marks the doctor's patient as inactive; the row and its data
// stay in the database. Returns false when no row matched: missing, another
// doctor's, or already inactive. Requiring `deactivatedAt: null` keeps the
// original deactivation date if it runs twice (double click, two tabs).
export async function deactivatePatientForDoctor(
  doctorId: string,
  patientId: string,
): Promise<boolean> {
  const { count } = await db.patient.updateMany({
    where: { id: patientId, doctorId, deactivatedAt: null },
    data: { deactivatedAt: new Date() },
  });
  return count > 0;
}

// Undoes the soft delete. Returns false when no row matched: missing,
// another doctor's, or already active. It cannot hit the DNI unique
// constraint: that rule includes inactive patients, so while this one was
// inactive no other patient of the doctor could take its DNI.
export async function reactivatePatientForDoctor(
  doctorId: string,
  patientId: string,
): Promise<boolean> {
  const { count } = await db.patient.updateMany({
    where: { id: patientId, doctorId, deactivatedAt: { not: null } },
    data: { deactivatedAt: null },
  });
  return count > 0;
}

// The doctor's patient with this DNI (active or not), to explain a duplicate
// DNI: if it is inactive, the doctor should reactivate it, not register the
// same person again.
export async function findPatientByDocumentNumber(
  doctorId: string,
  documentNumber: string,
): Promise<{ id: string; deactivatedAt: Date | null } | null> {
  return db.patient.findUnique({
    where: { doctorId_documentNumber: { doctorId, documentNumber } },
    select: { id: true, deactivatedAt: true },
  });
}

// Inserts a patient for the given doctor. The doctorId must come from the
// session. Throws DuplicateDocumentNumberError when the doctor already has a
// patient with that DNI: the database's unique constraint decides, so two
// simultaneous requests cannot both succeed.
export async function insertPatient(
  doctorId: string,
  data: PatientFormData,
): Promise<{ id: string }> {
  try {
    return await db.patient.create({
      data: {
        ...data,
        searchText: buildSearchText(data.firstName, data.lastName),
        doctorId,
      },
      select: { id: true },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateDocumentNumberError();
    }
    throw error;
  }
}

export class DuplicateDocumentNumberError extends Error {
  constructor() {
    super("The doctor already has a patient with this document number.");
    this.name = "DuplicateDocumentNumberError";
  }
}

// P2002: "Unique constraint failed". On the patient table the only unique
// constraints are the primary key (generated, never repeats) and
// (doctorId, documentNumber).
function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
