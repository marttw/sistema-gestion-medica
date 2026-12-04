import { Skeleton } from "@/components/ui/skeleton";

import { patientsHref } from "../list-url";
import { getMyPatients } from "../queries";
import type { PatientListParams } from "../schemas/patient-schema";
import type { PatientStatus } from "../types";
import { PatientCards } from "./patient-cards";
import { toPatientDisplay } from "./patient-display";
import { PatientPagination } from "./patient-pagination";
import {
  InactivePatientsEmpty,
  NoSearchResults,
  PageOutOfRange,
  PatientsEmpty,
} from "./patients-empty";
import { PatientsTable } from "./patients-table";

// Server Component: the query runs on the server and only HTML reaches the
// browser. If the query fails, the error bubbles up to the nearest
// error.tsx boundary.
export async function PatientList({ params }: { params: PatientListParams }) {
  const { status, q } = params;
  const { patients, total, page, pageCount, pageSize } = await getMyPatients(params);

  if (total === 0) {
    if (q !== "") return <NoSearchResults query={q} clearHref={patientsHref({ status })} />;
    return status === "active" ? <PatientsEmpty /> : <InactivePatientsEmpty />;
  }
  // e.g. page=9 from an old link, after patients were deactivated.
  if (patients.length === 0) {
    return <PageOutOfRange lastPageHref={patientsHref({ status, q, page: pageCount })} />;
  }

  const today = new Date();
  const rows = patients.map((patient) => toPatientDisplay(patient, today));
  const first = (page - 1) * pageSize + 1;
  const last = first + patients.length - 1;

  return (
    <div className="flex flex-col gap-3">
      {/* role="status": screen readers announce the new count after a search. */}
      <p role="status" className="text-sm text-muted-foreground">
        {countLabel({ first, last, total, status })}
      </p>
      {/* Same data, two layouts: a table on desktop, cards on mobile. */}
      <div className="hidden md:block">
        <PatientsTable patients={rows} />
      </div>
      <div className="md:hidden">
        <PatientCards patients={rows} />
      </div>
      <PatientPagination status={status} q={q} page={page} pageCount={pageCount} />
    </div>
  );
}

// "8 pacientes" / "Mostrando 11–20 de 37 pacientes" / "1 paciente inactivo"
function countLabel({
  first,
  last,
  total,
  status,
}: {
  first: number;
  last: number;
  total: number;
  status: PatientStatus;
}): string {
  const noun = total === 1 ? "paciente" : "pacientes";
  const suffix = status === "inactive" ? (total === 1 ? " inactivo" : " inactivos") : "";
  if (first === 1 && last === total) return `${total} ${noun}${suffix}`;
  return `Mostrando ${first}–${last} de ${total} ${noun}${suffix}`;
}

export function PatientListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando pacientes">
      <Skeleton className="h-4 w-24" />
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-14 w-full" />
      ))}
    </div>
  );
}
