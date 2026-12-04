import "server-only";

import { findPatientByDocumentNumber } from "../repository";
import {
  DUPLICATE_DNI_MESSAGE,
  INACTIVE_DUPLICATE_DNI_MESSAGE,
  type PatientActionResult,
} from "./patient-action-result";

// The answer to a duplicate DNI, shared by create and update. The DNI is
// unique per doctor among active AND inactive patients (one DNI, one person,
// one record). When the other patient is inactive, the doctor should
// reactivate it instead, so the result links to it.
export async function duplicateDniResult(
  doctorId: string,
  documentNumber: string,
): Promise<PatientActionResult> {
  const existing = await findPatientByDocumentNumber(doctorId, documentNumber);

  if (existing?.deactivatedAt) {
    return {
      ok: false,
      fieldErrors: { documentNumber: INACTIVE_DUPLICATE_DNI_MESSAGE },
      inactivePatientId: existing.id,
    };
  }
  return { ok: false, fieldErrors: { documentNumber: DUPLICATE_DNI_MESSAGE } };
}
