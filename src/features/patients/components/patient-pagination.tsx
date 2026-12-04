import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

import { patientsHref } from "../list-url";
import type { PatientStatus } from "../types";

// Previous / next links. They keep the status and the search, and only
// change the page. Links (not buttons): each page has its own URL, so it can
// be shared, reloaded and reached with "Back". Hidden when everything fits
// in one page.
export function PatientPagination({
  status,
  q,
  page,
  pageCount,
}: {
  status: PatientStatus;
  q: string;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const hasPrevious = page > 1;
  const hasNext = page < pageCount;

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3">
      <PageLink
        href={hasPrevious ? patientsHref({ status, q, page: page - 1 }) : null}
        label="Anterior"
        icon="previous"
      />
      <p className="text-sm text-muted-foreground tabular-nums">
        Página {Math.min(page, pageCount)} de {pageCount}
      </p>
      <PageLink
        href={hasNext ? patientsHref({ status, q, page: page + 1 }) : null}
        label="Siguiente"
        icon="next"
      />
    </nav>
  );
}

function PageLink({
  href,
  label,
  icon,
}: {
  href: string | null;
  label: string;
  icon: "previous" | "next";
}) {
  const content = (
    <>
      {icon === "previous" && <ChevronLeft aria-hidden="true" />}
      {label}
      {icon === "next" && <ChevronRight aria-hidden="true" />}
    </>
  );
  const className = buttonVariants({ variant: "outline" });

  // On the first or last page the link is not rendered as a link at all
  // (a link that goes nowhere confuses screen readers), only shown disabled.
  if (!href) {
    return (
      <span aria-disabled="true" className={`${className} pointer-events-none opacity-50`}>
        {content}
      </span>
    );
  }
  return (
    <Link href={href} className={className}>
      {content}
    </Link>
  );
}
