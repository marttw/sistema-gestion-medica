import { beforeEach, describe, expect, it } from "vitest";

import type { CurrentUser } from "@/features/auth/session";
import { db } from "@/lib/db";
import {
  createDoctor,
  createPatient,
  findStoredPatient,
  patientFormInput,
} from "@/test/integration/factories";
import { signInAs } from "@/test/integration/session";

import { deactivatePatient, reactivatePatient } from "./actions/change-patient-status";
import { createPatient as createPatientAction } from "./actions/create-patient";
import { updatePatient } from "./actions/update-patient";
import { getMyPatient, getMyPatients } from "./queries";

// Isolation between doctors, written from the attacker's side: Ana is signed
// in and knows the id of one of Bruno's patients (it could leak through a
// shared link or a log). Every server entry point must behave as if that
// patient did not exist, and Bruno's data must stay exactly as it was.

describe("access control between doctors (integration)", () => {
  let ana: CurrentUser;
  let bruno: CurrentUser;
  let brunosActive: Awaited<ReturnType<typeof createPatient>>;
  let brunosInactive: Awaited<ReturnType<typeof createPatient>>;

  beforeEach(async () => {
    ana = await createDoctor({ name: "Dra. Ana Pérez" });
    bruno = await createDoctor({ name: "Dr. Bruno Díaz" });
    brunosActive = await createPatient(bruno, {
      firstName: "Elena",
      lastName: "Torres",
      documentNumber: "29333444",
    });
    brunosInactive = await createPatient(bruno, {
      firstName: "Raúl",
      lastName: "Torres",
      documentNumber: "29333555",
      deactivatedAt: new Date("2026-11-20T12:00:00.000Z"),
    });
    await createPatient(ana, { firstName: "Lucía", lastName: "Fernández" });
    signInAs(ana);
  });

  it("does not show another doctor's patient", async () => {
    expect(await getMyPatient(brunosActive.id)).toBeNull();
    expect(await getMyPatient(brunosInactive.id)).toBeNull();
  });

  it("never lists or finds another doctor's patients", async () => {
    for (const status of ["active", "inactive"] as const) {
      for (const q of ["", "torres", "elena", "29333"]) {
        const page = await getMyPatients({ status, q, page: 1 });
        const doctorIds = await db.patient.findMany({
          where: { id: { in: page.patients.map((p) => p.id) } },
          select: { doctorId: true },
        });
        expect(doctorIds.every((p) => p.doctorId === ana.id)).toBe(true);
        if (q !== "") expect(page.total).toBe(0);
      }
    }
  });

  it("does not edit another doctor's patient", async () => {
    const before = await findStoredPatient(brunosActive.id);

    const result = await updatePatient(
      brunosActive.id,
      patientFormInput({ firstName: "Hackeado", documentNumber: "29333444" }),
    );

    expect(result).toMatchObject({ ok: false });
    expect(await findStoredPatient(brunosActive.id)).toEqual(before);
  });

  it("does not deactivate or reactivate another doctor's patient", async () => {
    expect(await deactivatePatient(brunosActive.id)).toMatchObject({ ok: false });
    expect(await reactivatePatient(brunosInactive.id)).toMatchObject({ ok: false });

    expect((await findStoredPatient(brunosActive.id)).deactivatedAt).toBeNull();
    expect((await findStoredPatient(brunosInactive.id)).deactivatedAt).toEqual(
      new Date("2026-11-20T12:00:00.000Z"),
    );
  });

  // The duplicate-DNI answer must not reveal that another doctor has a
  // patient with that DNI (and certainly not link to it).
  it("does not reveal another doctor's patients through the DNI check", async () => {
    const result = await createPatientAction(
      patientFormInput({ documentNumber: "29.333.555" }), // Bruno's inactive patient
    );

    expect(result).toEqual({ ok: true });
  });

  it("leaves the other doctor's data untouched", async () => {
    const before = await db.patient.findMany({ where: { doctorId: bruno.id }, orderBy: { id: "asc" } });

    await updatePatient(brunosActive.id, patientFormInput());
    await deactivatePatient(brunosActive.id);
    await reactivatePatient(brunosInactive.id);

    const after = await db.patient.findMany({ where: { doctorId: bruno.id }, orderBy: { id: "asc" } });
    expect(after).toEqual(before);
  });
});

// The last line of defense is the database itself: even if the code tried,
// PostgreSQL rejects a second patient with the same DNI for one doctor.
describe("database constraints (integration)", () => {
  it("enforces one DNI per doctor", async () => {
    const ana = await createDoctor();
    await createPatient(ana, { documentNumber: "30111222" });

    await expect(createPatient(ana, { documentNumber: "30111222" })).rejects.toMatchObject({
      code: "P2002",
    });
  });

  it("does not delete a doctor who still has patients", async () => {
    const ana = await createDoctor();
    await createPatient(ana);

    await expect(db.user.delete({ where: { id: ana.id } })).rejects.toThrow();
    expect(await db.patient.count()).toBe(1);
  });
});
