import { UserCheck, Users } from "lucide-react";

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
