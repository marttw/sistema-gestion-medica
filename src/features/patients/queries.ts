import "server-only";

import { requireSession } from "@/features/auth/session";

import { findPatientForDoctor, findPatientsByDoctor } from "./repository";
import { patientIdSchema, type PatientListParams } from "./schemas/patient-schema";
import { toSearchTerms } from "./search";
import type { PatientDetail, PatientListItem } from "./types";

export const PATIENTS_PAGE_SIZE = 10;

export type PatientPage = {
  patients: PatientListItem[];
  // Patients that match the filters, across all pages.
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

// Entry points for the UI. They take no doctor id on purpose: the doctor is
// always the one in the authenticated session, so there is no way to ask
// for another doctor's patients.

// One page of the doctor's patients, filtered by status and search text.
// A page past the end (page=99) simply comes back empty, with the real
// pageCount, so the UI can offer a way back.
export async function getMyPatients({
  status,
  q,
  page,
}: PatientListParams): Promise<PatientPage> {
  const doctor = await requireSession();
  const { patients, total } = await findPatientsByDoctor(
    doctor.id,
    { status, terms: toSearchTerms(q) },
    { skip: (page - 1) * PATIENTS_PAGE_SIZE, take: PATIENTS_PAGE_SIZE },
  );
  return {
    patients,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PATIENTS_PAGE_SIZE)),
    pageSize: PATIENTS_PAGE_SIZE,
  };
}

// One of the session doctor's patients, or null when the id is not a UUID,
// the patient does not exist, or it belongs to another doctor. The three
// cases are deliberately indistinguishable to the caller (and the browser).
export async function getMyPatient(
  patientId: string,
): Promise<PatientDetail | null> {
  const doctor = await requireSession();
  if (!patientIdSchema.safeParse(patientId).success) return null;
  return findPatientForDoctor(doctor.id, patientId);
}
