import Link from "next/link";

import { cn } from "@/lib/utils";

import type { PatientStatus } from "../types";

const TABS: { status: PatientStatus; label: string; href: string }[] = [
  { status: "active", label: "Activos", href: "/patients" },
  { status: "inactive", label: "Inactivos", href: "/patients?status=inactive" },
];

// Active / inactive filter. Each option is a link: the filter lives in the
// URL, so it survives a reload, can be shared and works with "Back". The
// list is filtered on the server.
export function PatientStatusTabs({ current }: { current: PatientStatus }) {
  return (
    <nav aria-label="Estado de los pacientes">
      <ul className="inline-flex rounded-lg bg-muted p-1">
        {TABS.map((tab) => {
          const isCurrent = tab.status === current;
          return (
            <li key={tab.status}>
              <Link
                href={tab.href}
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
