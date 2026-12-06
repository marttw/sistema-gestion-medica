import { describe, expect, it } from "vitest";

import { createDoctor, createPatient, findStoredPatient } from "@/test/integration/factories";
import { signInAs, signOut } from "@/test/integration/session";

import { getMyPatient, getMyPatients } from "../queries";
import { deactivatePatient, reactivatePatient } from "./change-patient-status";

const NOT_ACTIVE = {
  ok: false,
  error:
    "Este paciente no figura entre tus pacientes activos. Actualizá la página para ver su estado.",
};
const NOT_INACTIVE = {
  ok: false,
  error:
    "Este paciente no figura entre tus pacientes inactivos. Actualizá la página para ver su estado.",
};

const listIds = async (status: "active" | "inactive") =>
  (await getMyPatients({ status, q: "", page: 1 })).patients.map((p) => p.id);

describe("deactivatePatient / reactivatePatient (integration)", () => {
  it("moves the patient from the active list to the inactive one, keeping its data", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { lastName: "Benítez", phone: "+5491155550101" });
    signInAs(ana);

    expect(await deactivatePatient(patient.id)).toEqual({ ok: true });

    expect(await listIds("active")).not.toContain(patient.id);
    expect(await listIds("inactive")).toEqual([patient.id]);
    // Soft delete: the row and its data are still there.
    const stored = await findStoredPatient(patient.id);
    expect(stored.deactivatedAt).toBeInstanceOf(Date);
    expect(stored).toMatchObject({ lastName: "Benítez", phone: "+5491155550101" });
    // The detail page still shows it (as inactive).
    expect((await getMyPatient(patient.id))?.deactivatedAt).toBeInstanceOf(Date);
  });

  it("reactivates it (the toast's 'Deshacer')", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { deactivatedAt: new Date() });
    signInAs(ana);

    expect(await reactivatePatient(patient.id)).toEqual({ ok: true });

    expect((await findStoredPatient(patient.id)).deactivatedAt).toBeNull();
    expect(await listIds("active")).toEqual([patient.id]);
    expect(await listIds("inactive")).toEqual([]);
  });

  // Two tabs, or a double click: the second request finds nothing to change.
  it("only changes the status from the expected one", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana);
    signInAs(ana);

    await deactivatePatient(patient.id);
    const firstDeactivation = (await findStoredPatient(patient.id)).deactivatedAt;

    expect(await deactivatePatient(patient.id)).toEqual(NOT_ACTIVE);
    // The original date is kept, not overwritten.
    expect((await findStoredPatient(patient.id)).deactivatedAt).toEqual(firstDeactivation);

    await reactivatePatient(patient.id);
    expect(await reactivatePatient(patient.id)).toEqual(NOT_INACTIVE);
  });

  it("answers 'not found' for an id that is not a patient", async () => {
    signInAs(await createDoctor());
    expect(await deactivatePatient("no-es-un-uuid")).toEqual(NOT_ACTIVE);
    expect(await reactivatePatient("0190f5a4-0000-7000-8000-000000000000")).toEqual(NOT_INACTIVE);
  });

  it("redirects to login without a session and changes nothing", async () => {
    const patient = await createPatient(await createDoctor());
    signOut();

    await expect(deactivatePatient(patient.id)).rejects.toThrow("NEXT_REDIRECT");
    expect((await findStoredPatient(patient.id)).deactivatedAt).toBeNull();
  });
});
