import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import * as XLSX from 'xlsx';
import { summarizeCatalogueSource, type SourceRow } from './catalogue-source';

async function main() {
  const file = process.argv[2];
  if (!file) {
    throw new Error(
      'Usage: pnpm --filter api catalogue:audit -- <catalogue.csv|xlsx>',
    );
  }
  const workbook = XLSX.read(await readFile(resolve(file)), {
    type: 'buffer',
    cellDates: false,
    raw: true,
  });
  if (!workbook.SheetNames.length)
    throw new Error('The workbook has no sheets');
  const sheets = workbook.SheetNames.map((name) => {
    const rows = XLSX.utils.sheet_to_json<SourceRow>(workbook.Sheets[name], {
      defval: '',
      raw: false,
    });
    return { name, ...summarizeCatalogueSource(rows) };
  });
  process.stdout.write(
    JSON.stringify(
      {
        note: 'References and licence labels are supplied values, not independent verification.',
        importerSheet: workbook.SheetNames[0],
        sheets,
      },
      null,
      2,
    ) + '\n',
  );
  if (sheets.some((sheet) => sheet.rowsWithIssues > 0)) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(
    (error instanceof Error ? error.message : String(error)) + '\n',
  );
  process.exitCode = 1;
});
