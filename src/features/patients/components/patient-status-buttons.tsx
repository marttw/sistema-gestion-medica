"use client";

import { RotateCcw, UserMinus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { deactivatePatient, reactivatePatient } from "../actions/change-patient-status";

// The actions run on the server (Server Actions). After a success, their
// revalidatePath makes Next.js re-render the current page, so the detail
// switches between "active" and "inactive" without a manual refresh.

// Soft delete, with confirmation: an AlertDialog does not close when clicking
// outside, so the doctor has to choose "Cancelar" or "Dar de baja".
export function DeactivatePatientButton({
  patientId,
  patientName,
}: {
  patientId: string;
  patientName: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await deactivatePatient(patientId);
      setOpen(false);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Paciente dado de baja", {
        description: `${patientName} ya no figura entre tus pacientes activos.`,
        // Nothing was deleted, so undoing is just reactivating.
        action: {
          label: "Deshacer",
          onClick: () => void reactivate(patientId, patientName),
        },
      });
    });
  }

  return (
    // While the action runs, the dialog cannot be dismissed.
    <AlertDialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        <UserMinus aria-hidden="true" />
        Dar de baja
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Dar de baja a {patientName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Dejará de aparecer en tu listado de pacientes activos. Sus datos se
            conservan y podés reactivarlo cuando quieras desde el filtro
            Inactivos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm} disabled={isPending}>
            {isPending ? "Dando de baja…" : "Dar de baja"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Reactivation needs no confirmation: it is harmless and easy to undo.
export function ReactivatePatientButton({
  patientId,
  patientName,
}: {
  patientId: string;
  patientName: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() => startTransition(() => reactivate(patientId, patientName))}
    >
      <RotateCcw aria-hidden="true" />
      {isPending ? "Reactivando…" : "Reactivar"}
    </Button>
  );
}

async function reactivate(patientId: string, patientName: string) {
  const result = await reactivatePatient(patientId);
  if (!result.ok) {
    toast.error(result.error);
    return;
  }
  toast.success("Paciente reactivado", {
    description: `${patientName} vuelve a figurar entre tus pacientes activos.`,
  });
}
