import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { NewPatientButton } from "@/features/patients/components/new-patient-button";
import {
  PatientList,
  PatientListSkeleton,
} from "@/features/patients/components/patient-list";
import { PatientStatusTabs } from "@/features/patients/components/patient-status-tabs";
import { patientStatusSchema } from "@/features/patients/schemas/patient-schema";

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
  // ?status=inactive shows the inactive patients; anything else, the active.
  const status = patientStatusSchema.parse((await searchParams).status);

  return (
    <div className="flex flex-col gap-4">
      <PatientStatusTabs current={status} />
      <PatientList status={status} />
    </div>
  );
}

function PatientsContentSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-10 w-48" />
      <PatientListSkeleton />
    </div>
  );
}
