import Link from "next/link";

import { cn } from "@/lib/utils";

import { patientsHref } from "../list-url";
import type { PatientStatus } from "../types";

const TABS: { status: PatientStatus; label: string }[] = [
  { status: "active", label: "Activos" },
  { status: "inactive", label: "Inactivos" },
];

// Active / inactive filter. Each option is a link: the filter lives in the
// URL, so it survives a reload, can be shared and works with "Back". The
// list is filtered on the server. Changing the status keeps the search and
// goes back to page 1.
export function PatientStatusTabs({
  current,
  q,
}: {
  current: PatientStatus;
  q: string;
}) {
  return (
    <nav aria-label="Estado de los pacientes">
      <ul className="inline-flex rounded-lg bg-muted p-1">
        {TABS.map((tab) => {
          const isCurrent = tab.status === current;
          return (
            <li key={tab.status}>
              <Link
                href={patientsHref({ status: tab.status, q })}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                  isCurrent && "bg-background text-foreground shadow-sm",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
