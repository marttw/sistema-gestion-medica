import { redirect } from "next/navigation";

import type { CurrentUser } from "@/features/auth/session";

// Who is "logged in" during an integration test. setup.ts replaces the real
// requireSession (which reads the session cookie through Better Auth) with
// fakeRequireSession, so a test can act as any doctor:
//
//   signInAs(ana);
//   await createPatient(input); // saved for Ana
//
// Logging in itself is covered by the auth tests; here only the outcome
// (which doctor the server sees) matters.

let current: CurrentUser | null = null;

export function signInAs(doctor: CurrentUser): void {
  current = doctor;
}

export function signOut(): void {
  current = null;
}

// Same contract as the real one: the doctor, or a redirect to /login
// (Next.js' redirect() throws a NEXT_REDIRECT error, which aborts the action).
export async function fakeRequireSession(): Promise<CurrentUser> {
  if (!current) redirect("/login");
  return current;
}
