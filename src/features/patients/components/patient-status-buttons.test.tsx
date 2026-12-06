import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DeactivatePatientButton, ReactivatePatientButton } from "./patient-status-buttons";

// The Server Actions and the toasts are mocks: these tests are about what
// the doctor sees and which action runs, not about the database.

const { deactivatePatient, reactivatePatient, toast } = vi.hoisted(() => ({
  deactivatePatient: vi.fn(),
  reactivatePatient: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("../actions/change-patient-status", () => ({ deactivatePatient, reactivatePatient }));
vi.mock("sonner", () => ({ toast }));

const PATIENT = { patientId: "0190f5a4-0000-7000-8000-000000000001", patientName: "Lucía Fernández" };

afterEach(() => {
  vi.clearAllMocks();
});

async function openDialog() {
  const user = userEvent.setup();
  render(<DeactivatePatientButton {...PATIENT} />);
  await user.click(screen.getByRole("button", { name: "Dar de baja" }));
  const dialog = await screen.findByRole("alertdialog", {
    name: "¿Dar de baja a Lucía Fernández?",
  });
  return { user, dialog };
}

describe("DeactivatePatientButton", () => {
  it("asks for confirmation before deactivating", async () => {
    const { dialog } = await openDialog();

    expect(dialog).toHaveTextContent("Sus datos se conservan");
    expect(deactivatePatient).not.toHaveBeenCalled();
  });

  it("does nothing when the doctor cancels", async () => {
    const { user } = await openDialog();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deactivatePatient).not.toHaveBeenCalled();
  });

  it("deactivates on confirm and offers to undo", async () => {
    deactivatePatient.mockResolvedValue({ ok: true });
    reactivatePatient.mockResolvedValue({ ok: true });
    const { user, dialog } = await openDialog();

    await user.click(within(dialog).getByRole("button", { name: "Dar de baja" }));

    expect(deactivatePatient).toHaveBeenCalledWith(PATIENT.patientId);
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalled());
    const [title, options] = toast.success.mock.calls[0];
    expect(title).toBe("Paciente dado de baja");

    // "Deshacer" in the toast reactivates the same patient.
    options.action.onClick();
    expect(reactivatePatient).toHaveBeenCalledWith(PATIENT.patientId);
  });

  it("shows the server's error", async () => {
    deactivatePatient.mockResolvedValue({ ok: false, error: "Este paciente no figura…" });
    const { user, dialog } = await openDialog();

    await user.click(within(dialog).getByRole("button", { name: "Dar de baja" }));

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("Este paciente no figura…"));
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("ReactivatePatientButton", () => {
  it("reactivates without asking", async () => {
    reactivatePatient.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<ReactivatePatientButton {...PATIENT} />);

    await user.click(screen.getByRole("button", { name: "Reactivar" }));

    expect(reactivatePatient).toHaveBeenCalledWith(PATIENT.patientId);
    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Paciente reactivado", expect.anything()),
    );
  });
});

