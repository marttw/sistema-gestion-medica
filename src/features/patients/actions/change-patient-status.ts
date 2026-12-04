"use server";

import { revalidatePath } from "next/cache";

import { requireSession } from "@/features/auth/session";

import {
  deactivatePatientForDoctor,
  reactivatePatientForDoctor,
} from "../repository";
import { patientIdSchema } from "../schemas/patient-schema";

export type PatientStatusResult = { ok: true } | { ok: false; error: string };

// Soft delete and its undo. The id comes from the browser, so it is checked
// like any other input; ownership and the current state are enforced by the
// UPDATE itself (see the repository).

export async function deactivatePatient(patientId: unknown): Promise<PatientStatusResult> {
  return changeStatus(patientId, {
    change: deactivatePatientForDoctor,
    // No row changed: missing, another doctor's or already inactive. The
    // message fits all three without revealing which one it was.
    notFound:
      "Este paciente no figura entre tus pacientes activos. Actualizá la página para ver su estado.",
    unexpected: "No pudimos dar de baja al paciente. Intentá nuevamente.",
  });
}

export async function reactivatePatient(patientId: unknown): Promise<PatientStatusResult> {
  return changeStatus(patientId, {
    change: reactivatePatientForDoctor,
    notFound:
      "Este paciente no figura entre tus pacientes inactivos. Actualizá la página para ver su estado.",
    unexpected: "No pudimos reactivar al paciente. Intentá nuevamente.",
  });
}

// Shared steps. Not exported: a "use server" file exposes every exported
// async function as an endpoint.
async function changeStatus(
  patientId: unknown,
  {
    change,
    notFound,
    unexpected,
  }: {
    change: (doctorId: string, patientId: string) => Promise<boolean>;
    notFound: string;
    unexpected: string;
  },
): Promise<PatientStatusResult> {
  // 1. Authorization: the doctor comes from the session.
  const doctor = await requireSession();

  // 2. A malformed id cannot match any patient.
  const id = patientIdSchema.safeParse(patientId);
  if (!id.success) return { ok: false, error: notFound };

  // 3. Only the doctor's patient, and only from the expected state.
  try {
    const changed = await change(doctor.id, id.data);
    if (!changed) return { ok: false, error: notFound };
  } catch (error) {
    console.error("Failed to change patient status", error);
    return { ok: false, error: unexpected };
  }

  // 4. The patient moves between the active and inactive lists.
  revalidatePath("/patients");
  revalidatePath(`/patients/${id.data}`);
  return { ok: true };
}
