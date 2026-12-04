import { FileSearch, SearchX, UserCheck, Users } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

import { NewPatientButton } from "./new-patient-button";

// No active patients. The doctor may still have inactive ones (see the
// "Inactivos" filter), so the title does not say "no patients at all".
export function PatientsEmpty() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Users aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No tenés pacientes activos</EmptyTitle>
        <EmptyDescription>
          Registrá un paciente para empezar a administrar sus datos.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <NewPatientButton />
      </EmptyContent>
    </Empty>
  );
}

export function InactivePatientsEmpty() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UserCheck aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No tenés pacientes inactivos</EmptyTitle>
        <EmptyDescription>
          Cuando des de baja a un paciente, vas a poder consultarlo y
          reactivarlo desde acá.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

// A search with no matches (within the current status).
export function NoSearchResults({ query, clearHref }: { query: string; clearHref: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchX aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No encontramos pacientes para «{query}»</EmptyTitle>
        <EmptyDescription>
          Probá con otra parte del nombre o del apellido, o con los primeros
          dígitos del DNI.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link href={clearHref} className={buttonVariants({ variant: "outline" })}>
          Limpiar búsqueda
        </Link>
      </EmptyContent>
    </Empty>
  );
}

// A page number past the last page (an old link, or typed by hand).
export function PageOutOfRange({ lastPageHref }: { lastPageHref: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileSearch aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Esta página no tiene pacientes</EmptyTitle>
        <EmptyDescription>
          Puede que el listado haya cambiado desde que abriste el enlace.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link href={lastPageHref} className={buttonVariants({ variant: "outline" })}>
          Ir a la última página
        </Link>
      </EmptyContent>
    </Empty>
  );
}
