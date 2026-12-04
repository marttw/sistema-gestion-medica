import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { NewPatientButton } from "@/features/patients/components/new-patient-button";
import {
  PatientList,
  PatientListSkeleton,
} from "@/features/patients/components/patient-list";
import { PatientSearch } from "@/features/patients/components/patient-search";
import { PatientStatusTabs } from "@/features/patients/components/patient-status-tabs";
import { patientListParamsSchema } from "@/features/patients/schemas/patient-schema";

export const metadata: Metadata = {
  title: "Pacientes",
};

export default function PatientsPage({ searchParams }: PageProps<"/patients">) {
  return (
    <div className="flex flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Pacientes
          </h1>
          <p className="text-muted-foreground">
            Datos administrativos de tus pacientes.
          </p>
        </div>
        <NewPatientButton />
      </div>
      {/* searchParams, the session and the database are request-time data:
          they are read inside Suspense, after the static shell. */}
      <Suspense fallback={<PatientsContentSkeleton />}>
        <PatientsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PatientsContent({
  searchParams,
}: Pick<PageProps<"/patients">, "searchParams">) {
  // ?status=inactive&q=gomez&page=2, validated: invalid values fall back to
  // the defaults (active, no search, page 1).
  const params = patientListParamsSchema.parse(await searchParams);

  return (
    <div className="flex flex-col gap-4">
      {/* Search and status filter: stacked on mobile, side by side on desktop. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PatientSearch status={params.status} query={params.q} />
        <PatientStatusTabs current={params.status} q={params.q} />
      </div>
      <PatientList params={params} />
    </div>
  );
}

function PatientsContentSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Skeleton className="h-8 w-full sm:max-w-sm" />
        <Skeleton className="h-10 w-48" />
      </div>
      <PatientListSkeleton />
    </div>
  );
}
