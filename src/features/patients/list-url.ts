import type { PatientStatus } from "./types";

// Builds the list's URLs from its parameters. Shared by the status tabs, the
// search box and the pagination so they all produce the same URLs, and
// default values are left out: /patients, not /patients?status=active&page=1.
export function patientsHref({
  status = "active",
  q = "",
  page = 1,
}: {
  status?: PatientStatus;
  q?: string;
  page?: number;
}): string {
  const params = new URLSearchParams();
  if (status !== "active") params.set("status", status);
  if (q.trim() !== "") params.set("q", q.trim());
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/patients?${query}` : "/patients";
}
