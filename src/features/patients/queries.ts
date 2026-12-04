import "server-only";

import { requireSession } from "@/features/auth/session";

import { findPatientForDoctor, findPatientsByDoctor } from "./repository";
import { patientIdSchema } from "./schemas/patient-schema";
import type { PatientDetail, PatientListItem, PatientStatus } from "./types";

// Entry points for the UI. They take no doctor id on purpose: the doctor is
// always the one in the authenticated session, so there is no way to ask
// for another doctor's patients. Active patients unless asked otherwise.
export async function getMyPatients(
  status: PatientStatus = "active",
): Promise<PatientListItem[]> {
  const doctor = await requireSession();
  return findPatientsByDoctor(doctor.id, status);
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
