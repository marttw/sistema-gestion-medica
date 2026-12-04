"use client";

import { LoaderCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/components/ui/input";

import { patientsHref } from "../list-url";
import { toSearchTerms } from "../search";
import type { PatientStatus } from "../types";

const DEBOUNCE_MS = 300;

// What actually gets searched: "Gómez " and "gomez" are the same search.
const searchKey = (value: string) => toSearchTerms(value).join(" ");

// Search box. It only changes the URL (?q=...): the server reads it, filters
// in PostgreSQL and renders the matching page. Nothing is filtered here.
//
// Avoiding unnecessary queries:
// - Debounce: it waits until the doctor stops typing for 300 ms.
// - It skips the navigation when the search did not really change.
// - router.replace instead of push: no history entry per keystroke.
// - A new search goes back to page 1 (the URL is built without `page`).
//
// It is also a plain GET form: Enter works before the JavaScript loads.
export function PatientSearch({
  status,
  query,
}: {
  status: PatientStatus;
  // The search in the current URL.
  query: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(query);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The search this box last sent (or found in the URL). State, not a ref:
  // it is also read while rendering, below.
  const [sentKey, setSentKey] = useState(() => searchKey(query));

  // The URL can change from elsewhere (e.g. "Limpiar búsqueda"). If it is
  // not the search this box sent, show it. Adjusting state while rendering
  // is React's recommended pattern for "reset when a prop changes".
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    if (searchKey(query) !== sentKey) {
      setSentKey(searchKey(query));
      setValue(query);
    }
  }

  // A pending debounce must not fire after leaving the page.
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    clearTimeout(timer.current);
    const key = searchKey(text);
    if (key === sentKey) return;
    setSentKey(key);
    startTransition(() => router.replace(patientsHref({ status, q: text })));
  }

  return (
    <form
      role="search"
      action="/patients"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        search(value);
      }}
      className="w-full sm:max-w-sm"
    >
      {/* Keeps the status filter when the form is submitted without JS. */}
      {status !== "active" && <input type="hidden" name="status" value={status} />}
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          name="q"
          value={value}
          onChange={(event) => {
            const text = event.target.value;
            setValue(text);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => search(text), DEBOUNCE_MS);
          }}
          maxLength={100}
          placeholder="Buscar por nombre, apellido o DNI"
          aria-label="Buscar pacientes por nombre, apellido o DNI"
          autoComplete="off"
          className="pr-8 pl-8"
        />
        {isPending && (
          <LoaderCircle
            aria-label="Buscando"
            className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
          />
        )}
      </div>
    </form>
  );
}
