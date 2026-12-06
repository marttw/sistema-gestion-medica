import { describe, expect, it } from "vitest";

import {
  createDoctor,
  createPatient,
  findStoredPatient,
  patientFormInput,
} from "@/test/integration/factories";
import { signInAs, signOut } from "@/test/integration/session";

import { getMyPatients } from "../queries";
import { DUPLICATE_DNI_MESSAGE } from "./patient-action-result";
import { updatePatient } from "./update-patient";

const NOT_FOUND = {
  ok: false,
  error:
    "No encontramos este paciente entre tus pacientes activos. Puede que lo hayas dado de baja.",
};

describe("updatePatient (integration)", () => {
  it("saves the changes, normalized", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { firstName: "Lucia", lastName: "Fernandez" });
    signInAs(ana);

    const result = await updatePatient(
      patient.id,
      patientFormInput({
        firstName: "Lucía",
        lastName: "Fernández",
        documentNumber: "30.999.888",
        healthInsurance: "OSDE",
        insuranceNumber: "123-456",
      }),
    );

    expect(result).toEqual({ ok: true });
    expect(await findStoredPatient(patient.id)).toMatchObject({
      firstName: "Lucía",
      lastName: "Fernández",
      documentNumber: "30999888",
      healthInsurance: "OSDE",
      insuranceNumber: "123-456",
      doctorId: ana.id,
    });
  });

  // searchText is derived data: if an edit forgot to refresh it, the
  // patient would be found by the old name and not by the new one.
  it("keeps the search in sync with the new name", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { firstName: "Carla", lastName: "Gomez" });
    signInAs(ana);

    await updatePatient(patient.id, patientFormInput({ firstName: "Carla", lastName: "Núñez" }));

    const search = (q: string) => getMyPatients({ status: "active", q, page: 1 });
    expect((await search("nunez")).total).toBe(1);
    expect((await search("gomez")).total).toBe(0);
  });

  it("rejects a DNI used by another of the doctor's patients", async () => {
    const ana = await createDoctor();
    await createPatient(ana, { documentNumber: "30111222" });
    const patient = await createPatient(ana, { documentNumber: "28555666" });
    signInAs(ana);

    const result = await updatePatient(
      patient.id,
      patientFormInput({ documentNumber: "30.111.222" }),
    );

    expect(result).toEqual({ ok: false, fieldErrors: { documentNumber: DUPLICATE_DNI_MESSAGE } });
    expect((await findStoredPatient(patient.id)).documentNumber).toBe("28555666");
  });

  it("does not edit an inactive patient", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { lastName: "Benítez", deactivatedAt: new Date() });
    signInAs(ana);

    const result = await updatePatient(patient.id, patientFormInput({ lastName: "Otro" }));

    expect(result).toEqual(NOT_FOUND);
    expect((await findStoredPatient(patient.id)).lastName).toBe("Benítez");
  });

  it.each(["no-es-un-uuid", "0190f5a4-0000-7000-8000-000000000000", 42, null])(
    "answers 'not found' for the id %j",
    async (id) => {
      signInAs(await createDoctor());
      expect(await updatePatient(id, patientFormInput())).toEqual(NOT_FOUND);
    },
  );

  it("redirects to login without a session and changes nothing", async () => {
    const ana = await createDoctor();
    const patient = await createPatient(ana, { lastName: "Original" });
    signOut();

    await expect(
      updatePatient(patient.id, patientFormInput({ lastName: "Cambiado" })),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect((await findStoredPatient(patient.id)).lastName).toBe("Original");
  });
});
