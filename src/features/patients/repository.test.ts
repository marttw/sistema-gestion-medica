import { afterEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";

const { findMany, findFirst, findUnique, create, updateMany, count } = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  db: {
    patient: { findMany, findFirst, findUnique, create, updateMany, count },
    // Array form: runs the given queries together and returns their results.
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  },
}));

import {
  DuplicateDocumentNumberError,
  findPatientByDocumentNumber,
  findPatientForDoctor,
  findPatientsByDoctor,
  deactivatePatientForDoctor,
  insertPatient,
  reactivatePatientForDoctor,
  updatePatientForDoctor,
} from "./repository";

const patientData = {
  firstName: "Lucía",
  lastName: "Fernández",
  documentNumber: "30111222",
  birthDate: new Date("1983-05-14T00:00:00.000Z"),
  phone: null,
  email: null,
  healthInsurance: null,
  insuranceNumber: null,
};

describe("insertPatient", () => {
  it("creates the patient linked to the given doctor", async () => {
    create.mockResolvedValue({ id: "p1" });

    await expect(insertPatient("doctor-ana", patientData)).resolves.toEqual({ id: "p1" });
    expect(create).toHaveBeenCalledWith({
      data: { ...patientData, searchText: "lucia fernandez", doctorId: "doctor-ana" },
      select: { id: true },
    });
  });

  it("turns a unique constraint violation into DuplicateDocumentNumberError", async () => {
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    await expect(insertPatient("doctor-ana", patientData)).rejects.toBeInstanceOf(
      DuplicateDocumentNumberError,
    );
  });

  it("rethrows any other database error unchanged", async () => {
    const failure = new Error("connection refused");
    create.mockRejectedValue(failure);

    await expect(insertPatient("doctor-ana", patientData)).rejects.toBe(failure);
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("findPatientsByDoctor", () => {
  const firstPage = { skip: 0, take: 10 };
  const list = (filter: { status: "active" | "inactive"; terms: string[] }, page = firstPage) => {
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(0);
    return findPatientsByDoctor("doctor-ana", filter, page);
  };

  it("lists one page of the doctor's active patients in a deterministic order", async () => {
    await list({ status: "active", terms: [] });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { doctorId: "doctor-ana", deactivatedAt: null },
        // id breaks ties, so equal names never swap places between pages.
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
        skip: 0,
        take: 10,
      }),
    );
  });

  it("lists the doctor's inactive patients", async () => {
    await list({ status: "inactive", terms: [] });

    expect(findMany.mock.calls[0][0].where).toEqual({
      doctorId: "doctor-ana",
      deactivatedAt: { not: null },
    });
  });

  it("combines the status filter and the search", async () => {
    await list({ status: "inactive", terms: ["gomez"] });

    expect(findMany.mock.calls[0][0].where).toEqual({
      doctorId: "doctor-ana",
      deactivatedAt: { not: null },
      AND: [{ OR: [{ searchText: { contains: "gomez" } }] }],
    });
  });

  it("always restricts the search to the doctor (data isolation)", async () => {
    await list({ status: "active", terms: ["30111", "lucia"] });

    expect(findMany.mock.calls[0][0].where.doctorId).toBe("doctor-ana");
    expect(count.mock.calls[0][0].where.doctorId).toBe("doctor-ana");
  });

  it("counts with the same filters as the page, and returns both", async () => {
    findMany.mockResolvedValue([{ id: "p11" }]);
    count.mockResolvedValue(11);

    const result = await findPatientsByDoctor(
      "doctor-ana",
      { status: "active", terms: ["gomez"] },
      { skip: 10, take: 10 },
    );

    expect(result).toEqual({ patients: [{ id: "p11" }], total: 11 });
    expect(count).toHaveBeenCalledWith({ where: findMany.mock.calls[0][0].where });
    expect(findMany.mock.calls[0][0]).toMatchObject({ skip: 10, take: 10 });
  });

  it("selects only the list fields (never the doctor, timestamps or searchText)", async () => {
    await list({ status: "active", terms: [] });

    const { select } = findMany.mock.calls[0][0];
    expect(Object.keys(select).sort()).toEqual([
      "birthDate",
      "documentNumber",
      "email",
      "firstName",
      "healthInsurance",
      "id",
      "insuranceNumber",
      "lastName",
      "phone",
    ]);
  });
});

describe("findPatientForDoctor", () => {
  const patientId = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

  it("filters by patient id AND doctor in the same query", async () => {
    findFirst.mockResolvedValue(null);

    await findPatientForDoctor("doctor-ana", patientId);

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: patientId, doctorId: "doctor-ana" } }),
    );
  });

  it("returns null when the patient is missing or belongs to another doctor", async () => {
    findFirst.mockResolvedValue(null);

    await expect(findPatientForDoctor("doctor-ana", patientId)).resolves.toBeNull();
  });

  it("selects the list fields plus updatedAt and deactivatedAt (never the doctor)", async () => {
    findFirst.mockResolvedValue(null);
    findMany.mockResolvedValue([]);

    count.mockResolvedValue(0);

    await findPatientForDoctor("doctor-ana", patientId);
    await findPatientsByDoctor("doctor-ana", { status: "active", terms: [] }, { skip: 0, take: 10 });

    expect(findFirst.mock.calls[0][0].select).toEqual({
      ...findMany.mock.calls[0][0].select,
      updatedAt: true,
      deactivatedAt: true,
    });
    expect(findFirst.mock.calls[0][0].select).not.toHaveProperty("doctorId");
  });
});

describe("updatePatientForDoctor", () => {
  const patientId = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

  it("updates only the doctor's active patient with that id", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await expect(updatePatientForDoctor("doctor-ana", patientId, patientData)).resolves.toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: patientId, doctorId: "doctor-ana", deactivatedAt: null },
      data: { ...patientData, searchText: "lucia fernandez" },
    });
  });

  it("never writes the doctor: data has no doctorId", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await updatePatientForDoctor("doctor-ana", patientId, patientData);

    expect(updateMany.mock.calls[0][0].data).not.toHaveProperty("doctorId");
  });

  it("returns false when no row matched (missing, another doctor's or inactive)", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(updatePatientForDoctor("doctor-ana", patientId, patientData)).resolves.toBe(false);
  });

  it("turns a unique constraint violation into DuplicateDocumentNumberError", async () => {
    updateMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    await expect(
      updatePatientForDoctor("doctor-ana", patientId, patientData),
    ).rejects.toBeInstanceOf(DuplicateDocumentNumberError);
  });

  it("rethrows any other database error unchanged", async () => {
    const failure = new Error("connection refused");
    updateMany.mockRejectedValue(failure);

    await expect(updatePatientForDoctor("doctor-ana", patientId, patientData)).rejects.toBe(failure);
  });
});

describe("deactivatePatientForDoctor", () => {
  const patientId = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

  afterEach(() => {
    vi.useRealTimers();
  });

  it("marks only the doctor's active patient as inactive, with the current date", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-23T15:00:00.000Z") });
    updateMany.mockResolvedValue({ count: 1 });

    await expect(deactivatePatientForDoctor("doctor-ana", patientId)).resolves.toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: patientId, doctorId: "doctor-ana", deactivatedAt: null },
      data: { deactivatedAt: new Date("2026-11-23T15:00:00.000Z") },
    });
  });

  it("is a soft delete: it never deletes rows or touches other fields", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await deactivatePatientForDoctor("doctor-ana", patientId);

    expect(Object.keys(updateMany.mock.calls[0][0].data)).toEqual(["deactivatedAt"]);
  });

  it("returns false when no row matched (missing, another doctor's or already inactive)", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(deactivatePatientForDoctor("doctor-ana", patientId)).resolves.toBe(false);
  });
});

describe("reactivatePatientForDoctor", () => {
  const patientId = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

  it("clears the deactivation date of the doctor's inactive patient", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await expect(reactivatePatientForDoctor("doctor-ana", patientId)).resolves.toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: patientId, doctorId: "doctor-ana", deactivatedAt: { not: null } },
      data: { deactivatedAt: null },
    });
  });

  it("returns false when no row matched (missing, another doctor's or already active)", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(reactivatePatientForDoctor("doctor-ana", patientId)).resolves.toBe(false);
  });
});

describe("findPatientByDocumentNumber", () => {
  it("looks the DNI up among the doctor's patients, active or not", async () => {
    findUnique.mockResolvedValue({ id: "p1", deactivatedAt: null });

    await expect(findPatientByDocumentNumber("doctor-ana", "30111222")).resolves.toEqual({
      id: "p1",
      deactivatedAt: null,
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { doctorId_documentNumber: { doctorId: "doctor-ana", documentNumber: "30111222" } },
      select: { id: true, deactivatedAt: true },
    });
  });
});
