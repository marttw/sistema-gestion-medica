import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PatientSearch } from "./patient-search";

// The search box only changes the URL. The router is a mock, and time is
// fake: the test moves the clock forward instead of waiting 300 real ms.
//
// fireEvent instead of user-event: what matters here is timing, and
// user-event waits on real timers after each interaction (it would hang
// with a fake clock). fireEvent is synchronous: nothing happens in between
// unless the test advances the clock.

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const DEBOUNCE_MS = 300;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  replace.mockClear();
});

function renderSearch(props: { status?: "active" | "inactive"; query?: string } = {}) {
  const view = render(<PatientSearch status={props.status ?? "active"} query={props.query ?? ""} />);
  const input = screen.getByRole("searchbox", { name: /Buscar pacientes/ });

  // Types `text` one character at a time after what is already there,
  // with no time passing between keystrokes.
  const type = (text: string) => {
    for (const char of text) {
      fireEvent.change(input, { target: { value: (input as HTMLInputElement).value + char } });
    }
  };
  const clear = () => fireEvent.change(input, { target: { value: "" } });
  const pressEnter = () => fireEvent.submit(input.closest("form")!);

  return { ...view, input, type, clear, pressEnter };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("PatientSearch", () => {
  it("searches once, after the doctor stops typing", async () => {
    const { type } = renderSearch();

    type("gomez");
    expect(replace).not.toHaveBeenCalled();

    await wait(DEBOUNCE_MS);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/patients?q=gomez");
  });

  it("does not search while the doctor keeps typing", async () => {
    const { type } = renderSearch();

    type("go");
    await wait(DEBOUNCE_MS - 50);
    type("mez");
    await wait(DEBOUNCE_MS - 50);
    expect(replace).not.toHaveBeenCalled();

    await wait(50);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/patients?q=gomez");
  });

  it("keeps the status filter and goes back to page 1", async () => {
    const { type } = renderSearch({ status: "inactive" });

    type("torres");
    await wait(DEBOUNCE_MS);

    expect(replace).toHaveBeenCalledWith("/patients?status=inactive&q=torres");
  });

  // "Gómez " and "gomez" are the same search: no new query to the server.
  it("does not search again when the search did not really change", async () => {
    const { clear, type } = renderSearch({ query: "gomez" });

    clear();
    type("Gómez ");
    await wait(DEBOUNCE_MS);

    expect(replace).not.toHaveBeenCalled();
  });

  it("searches right away on Enter", async () => {
    const { type, pressEnter } = renderSearch();

    type("nunez");
    pressEnter();

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/patients?q=nunez");
    // The pending debounce was cancelled: no second navigation.
    await wait(DEBOUNCE_MS);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("clears the search", async () => {
    const { clear } = renderSearch({ query: "gomez" });

    clear();
    await wait(DEBOUNCE_MS);

    expect(replace).toHaveBeenCalledWith("/patients");
  });

  it("shows a search changed elsewhere (e.g. 'Limpiar búsqueda')", () => {
    const { rerender, input } = renderSearch({ query: "gomez" });
    expect(input).toHaveValue("gomez");

    rerender(<PatientSearch status="active" query="" />);

    expect(input).toHaveValue("");
  });

  it("does not navigate after leaving the page", async () => {
    const { type, unmount } = renderSearch();

    type("gomez");
    unmount();
    await wait(DEBOUNCE_MS);

    expect(replace).not.toHaveBeenCalled();
  });
});
