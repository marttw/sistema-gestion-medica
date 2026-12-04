import { afterEach, describe, expect, it, vi } from "vitest";

const { requireSession, deactivatePatientForDoctor, reactivatePatientForDoctor, revalidatePath } =
  vi.hoisted(() => ({
    requireSession: vi.fn(),
    deactivatePatientForDoctor: vi.fn(),
    reactivatePatientForDoctor: vi.fn(),
    revalidatePath: vi.fn(),
  }));

vi.mock("@/features/auth/session", () => ({ requireSession }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("../repository", () => ({ deactivatePatientForDoctor, reactivatePatientForDoctor }));

import { deactivatePatient, reactivatePatient } from "./change-patient-status";

const doctorAna = { id: "doctor-ana", name: "Dra. Ana Pérez", email: "medica@example.com" };
const patientId = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("deactivatePatient", () => {
  it("deactivates the session doctor's patient and refreshes both screens", async () => {
    requireSession.mockResolvedValue(doctorAna);
    deactivatePatientForDoctor.mockResolvedValue(true);

    await expect(deactivatePatient(patientId)).resolves.toEqual({ ok: true });

    expect(deactivatePatientForDoctor).toHaveBeenCalledWith("doctor-ana", patientId);
    expect(revalidatePath).toHaveBeenCalledWith("/patients");
    expect(revalidatePath).toHaveBeenCalledWith(`/patients/${patientId}`);
  });

  it("cannot deactivate another doctor's patient: the change is scoped to the session doctor", async () => {
    // The id belongs to Bruno: asked with Ana's id, no row matches.
    requireSession.mockResolvedValue(doctorAna);
    deactivatePatientForDoctor.mockResolvedValue(false);

    const result = await deactivatePatient(patientId);

    expect(result).toEqual({
      ok: false,
      error: "Este paciente no figura entre tus pacientes activos. Actualizá la página para ver su estado.",
    });
    expect(deactivatePatientForDoctor).toHaveBeenCalledWith("doctor-ana", patientId);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["abc", "", 42, null, { id: patientId }])(
    "rejects an invalid id (%j) without touching the database",
    async (invalidId) => {
      requireSession.mockResolvedValue(doctorAna);

      await expect(deactivatePatient(invalidId)).resolves.toMatchObject({ ok: false });
      expect(deactivatePatientForDoctor).not.toHaveBeenCalled();
    },
  );

  it("does nothing without a session", async () => {
    requireSession.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(deactivatePatient(patientId)).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(deactivatePatientForDoctor).not.toHaveBeenCalled();
  });

  it("returns a generic error when the database fails, without its details", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    requireSession.mockResolvedValue(doctorAna);
    deactivatePatientForDoctor.mockRejectedValue(new Error("connect ECONNREFUSED 127.0.0.1:5432"));

    const result = await deactivatePatient(patientId);

    expect(result).toEqual({
      ok: false,
      error: "No pudimos dar de baja al paciente. Intentá nuevamente.",
    });
    expect(JSON.stringify(result)).not.toContain("ECONNREFUSED");
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("reactivatePatient", () => {
  it("reactivates the session doctor's patient and refreshes both screens", async () => {
    requireSession.mockResolvedValue(doctorAna);
    reactivatePatientForDoctor.mockResolvedValue(true);

    await expect(reactivatePatient(patientId)).resolves.toEqual({ ok: true });

    expect(reactivatePatientForDoctor).toHaveBeenCalledWith("doctor-ana", patientId);
    expect(revalidatePath).toHaveBeenCalledWith("/patients");
    expect(revalidatePath).toHaveBeenCalledWith(`/patients/${patientId}`);
  });

  it("answers with an error when no inactive patient of the doctor matches", async () => {
    requireSession.mockResolvedValue(doctorAna);
    reactivatePatientForDoctor.mockResolvedValue(false);

    await expect(reactivatePatient(patientId)).resolves.toEqual({
      ok: false,
      error: "Este paciente no figura entre tus pacientes inactivos. Actualizá la página para ver su estado.",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects an invalid id without touching the database", async () => {
    requireSession.mockResolvedValue(doctorAna);

    await expect(reactivatePatient("abc")).resolves.toMatchObject({ ok: false });
    expect(reactivatePatientForDoctor).not.toHaveBeenCalled();
  });

  it("does nothing without a session", async () => {
    requireSession.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(reactivatePatient(patientId)).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(reactivatePatientForDoctor).not.toHaveBeenCalled();
  });
});
