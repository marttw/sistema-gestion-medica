import { describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { createDoctor, createPatient, patientFormInput } from "@/test/integration/factories";
import { signInAs, signOut } from "@/test/integration/session";

import {
  DUPLICATE_DNI_MESSAGE,
  INACTIVE_DUPLICATE_DNI_MESSAGE,
} from "./patient-action-result";
import { createPatient as createPatientAction } from "./create-patient";

// Patient creation, end to end on the server: the real Server Action,
// validation, repository and PostgreSQL. Only the session is simulated.

describe("createPatient (integration)", () => {
  it("stores the normalized patient for the signed-in doctor", async () => {
    const ana = await createDoctor({ name: "Dra. Ana Pérez" });
    signInAs(ana);

    const result = await createPatientAction(
      patientFormInput({
        firstName: "  Lucía ",
        lastName: "Núñez",
        documentNumber: "30.111.222",
        phone: "11 15-5555-0101",
        email: "Lucia@Example.com",
      }),
    );

    expect(result).toEqual({ ok: true });
    const stored = await db.patient.findMany({ where: { doctorId: ana.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      firstName: "Lucía",
      lastName: "Núñez",
      documentNumber: "30111222",
      birthDate: new Date("1983-05-14T00:00:00.000Z"),
      phone: "+5491155550101",
      email: "lucia@example.com",
      healthInsurance: null,
      searchText: "lucia nunez",
      deactivatedAt: null,
    });
  });

  it("ignores a doctorId sent by the browser", async () => {
    const ana = await createDoctor();
    const bruno = await createDoctor();
    signInAs(ana);

    await createPatientAction({ ...patientFormInput(), doctorId: bruno.id });

    expect(await db.patient.count({ where: { doctorId: bruno.id } })).toBe(0);
    expect(await db.patient.count({ where: { doctorId: ana.id } })).toBe(1);
  });

  it("rejects invalid data without saving anything", async () => {
    signInAs(await createDoctor());

    const result = await createPatientAction(
      patientFormInput({ documentNumber: "123", email: "no-es-un-mail" }),
    );

    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        documentNumber: "Ingresá un DNI válido (7 u 8 dígitos).",
        email: "Ingresá un correo electrónico válido.",
      },
    });
    expect(await db.patient.count()).toBe(0);
  });

  it("does not register the same DNI twice for a doctor", async () => {
    const ana = await createDoctor();
    await createPatient(ana, { documentNumber: "30111222" });
    signInAs(ana);

    const result = await createPatientAction(patientFormInput({ documentNumber: "30.111.222" }));

    expect(result).toEqual({
      ok: false,
      fieldErrors: { documentNumber: DUPLICATE_DNI_MESSAGE },
    });
    expect(await db.patient.count()).toBe(1);
  });

  it("points to the inactive patient when the DNI belongs to one", async () => {
    const ana = await createDoctor();
    const inactive = await createPatient(ana, {
      documentNumber: "30111222",
      deactivatedAt: new Date(),
    });
    signInAs(ana);

    const result = await createPatientAction(patientFormInput({ documentNumber: "30111222" }));

    expect(result).toEqual({
      ok: false,
      fieldErrors: { documentNumber: INACTIVE_DUPLICATE_DNI_MESSAGE },
      inactivePatientId: inactive.id,
    });
  });

  // The DNI is unique per doctor, not globally: two doctors can treat the
  // same person, each with their own record.
  it("allows the same DNI for a different doctor", async () => {
    const ana = await createDoctor();
    const bruno = await createDoctor();
    await createPatient(bruno, { documentNumber: "30111222" });
    signInAs(ana);

    const result = await createPatientAction(patientFormInput({ documentNumber: "30111222" }));

    expect(result).toEqual({ ok: true });
    expect(await db.patient.count({ where: { documentNumber: "30111222" } })).toBe(2);
  });

  it("redirects to login without a session and saves nothing", async () => {
    signOut();

    await expect(createPatientAction(patientFormInput())).rejects.toThrow("NEXT_REDIRECT");
    expect(await db.patient.count()).toBe(0);
  });
});
