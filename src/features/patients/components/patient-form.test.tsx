import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { PatientActionResult } from "../actions/patient-action-result";
import { emptyPatientForm, type PatientFormInput } from "../schemas/patient-schema";
import { PatientForm } from "./patient-form";

// The form as the doctor uses it: fields found by their visible label,
// typed into, submitted with the button. The Server Action is a mock, so
// each test decides what "the server" answers.

function renderForm({
  action = vi.fn<(input: PatientFormInput) => Promise<PatientActionResult>>(),
  onSuccess = vi.fn(),
  defaultValues = emptyPatientForm,
} = {}) {
  render(
    <PatientForm
      defaultValues={defaultValues}
      action={action}
      onSuccess={onSuccess}
      submitLabel="Guardar paciente"
      cancelHref="/patients"
    />,
  );
  return { action, onSuccess, user: userEvent.setup() };
}

const field = (label: RegExp) => screen.getByLabelText(label);
const submit = () => screen.getByRole("button", { name: "Guardar paciente" });

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(field(/^Nombre/), "Lucía");
  await user.type(field(/^Apellido/), "Fernández");
  await user.type(field(/^DNI/), "30.111.222");
  await user.type(field(/^Fecha de nacimiento/), "1983-05-14");
}

describe("PatientForm", () => {
  it("shows what is missing and does not call the server", async () => {
    const { action, user } = renderForm();

    await user.click(submit());

    expect(await screen.findByText("Ingresá el nombre.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá el apellido.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá el DNI.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá la fecha de nacimiento.")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("links each error to its field for screen readers", async () => {
    const { user } = renderForm();

    await fillRequired(user);
    await user.clear(field(/^DNI/));
    await user.type(field(/^DNI/), "123");
    await user.type(field(/^Correo electrónico/), "no-es-un-mail");
    await user.click(submit());

    const dni = field(/^DNI/);
    expect(await screen.findByText("Ingresá un DNI válido (7 u 8 dígitos).")).toBeInTheDocument();
    expect(dni).toHaveAttribute("aria-invalid", "true");
    expect(dni).toHaveAccessibleDescription("Ingresá un DNI válido (7 u 8 dígitos).");
    expect(field(/^Correo electrónico/)).toHaveAccessibleDescription(
      "Ingresá un correo electrónico válido.",
    );
  });

  it("sends the values as typed and reports success", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    const { onSuccess, user } = renderForm({ action });

    await fillRequired(user);
    await user.type(field(/^Teléfono/), "11 15-5555-0101");
    await user.click(submit());

    const expected = {
      ...emptyPatientForm,
      firstName: "Lucía",
      lastName: "Fernández",
      documentNumber: "30.111.222",
      birthDate: "1983-05-14",
      phone: "11 15-5555-0101",
    };
    // Raw strings: the server validates and normalizes them again.
    expect(action).toHaveBeenCalledWith(expected);
    expect(onSuccess).toHaveBeenCalledWith(expected);
  });

  it("shows the server's field errors and links to the inactive patient", async () => {
    const action = vi.fn().mockResolvedValue({
      ok: false,
      fieldErrors: { documentNumber: "Ya tenés un paciente inactivo con este DNI." },
      inactivePatientId: "0190f5a4-0000-7000-8000-000000000001",
    });
    const { onSuccess, user } = renderForm({ action });

    await fillRequired(user);
    await user.click(submit());

    expect(
      await screen.findByText("Ya tenés un paciente inactivo con este DNI."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver paciente inactivo" })).toHaveAttribute(
      "href",
      "/patients/0190f5a4-0000-7000-8000-000000000001",
    );
    // The field with the error gets the focus.
    expect(field(/^DNI/)).toHaveFocus();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows a general server error", async () => {
    const action = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "No pudimos registrar al paciente." });
    const { user } = renderForm({ action });

    await fillRequired(user);
    await user.click(submit());

    expect(await screen.findByText("No pudimos registrar al paciente.")).toBeInTheDocument();
  });

  it("disables the button while saving, so it cannot be sent twice", async () => {
    let finish!: (result: PatientActionResult) => void;
    const action = vi.fn(() => new Promise<PatientActionResult>((resolve) => (finish = resolve)));
    const { user } = renderForm({ action });

    await fillRequired(user);
    await user.click(submit());

    const saving = await screen.findByRole("button", { name: "Guardando…" });
    expect(saving).toBeDisabled();
    await user.click(saving);
    expect(action).toHaveBeenCalledTimes(1);

    finish({ ok: true });
    expect(await screen.findByRole("button", { name: "Guardar paciente" })).toBeEnabled();
  });

  it("starts with the patient's data when editing", () => {
    renderForm({
      defaultValues: {
        ...emptyPatientForm,
        firstName: "Carla",
        lastName: "Núñez",
        documentNumber: "35.444.555",
      },
    });

    expect(field(/^Nombre/)).toHaveValue("Carla");
    expect(field(/^Apellido/)).toHaveValue("Núñez");
    expect(field(/^DNI/)).toHaveValue("35.444.555");
  });
});
