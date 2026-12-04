// Data migration (SIS-19): fills Patient.searchText for existing patients.
//
//   pnpm db:backfill-search-text --dry-run   # show what would change
//   pnpm db:backfill-search-text             # apply
//
// The migration that added the column could not compute it: the value comes
// from buildSearchText (lowercase, no accents), which lives in TypeScript so
// that saving and searching share one normalization. New and edited patients
// get it from the repository; this script covers the rows that existed
// before. Idempotent: rows already up to date are left alone. All updates
// run in one transaction.
import "dotenv/config";

import { buildSearchText } from "@/features/patients/search";
import { db } from "@/lib/db";

const dryRun = process.argv.includes("--dry-run");

async function main() {
  const patients = await db.patient.findMany({
    select: { id: true, firstName: true, lastName: true, searchText: true },
  });

  const updates = patients
    .map((patient) => ({
      id: patient.id,
      from: patient.searchText,
      to: buildSearchText(patient.firstName, patient.lastName),
    }))
    .filter(({ from, to }) => from !== to);

  console.log(`Pacientes: ${patients.length}`);
  console.log(`  Ya actualizados: ${patients.length - updates.length}`);
  console.log(`  A actualizar:    ${updates.length}`);
  for (const { from, to } of updates) console.log(`    "${from}"  →  "${to}"`);

  if (dryRun) {
    console.log("\n--dry-run: no se modificó ningún dato.");
    return;
  }
  if (updates.length === 0) {
    console.log("\nNada para actualizar.");
    return;
  }

  await db.$transaction(
    updates.map(({ id, to }) =>
      db.patient.update({ where: { id }, data: { searchText: to } }),
    ),
  );
  console.log(`\nActualizados: ${updates.length}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
