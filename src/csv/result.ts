import { writeFile } from "node:fs/promises";
import { config } from "../config.js";
import { ACCOUNT_TYPES, type CsvRow } from "../types.js";
import { escapeCsvField } from "../utils.js";

const isAccountRow = (row: CsvRow): boolean =>
  (ACCOUNT_TYPES as readonly string[]).includes(row.type);

export function toCsv(rows: CsvRow[]): string {
  const lines = rows
    .toSorted((a, b) => a.date.getTime() - b.date.getTime())
    .map((row) =>
      [
        row.date.toISOString().slice(0, 19).replace("T", " "), // UTC
        row.type,
        row.value,
        row.currency,
        row.grossAmount,
        row.grossAmountInCurrency,
        row.exchangeRate,
        row.fees,
        row.taxes,
        row.shares,
        row.isin,
        row.wkn,
        row.symbol,
        row.securityName,
        row.note,
      ]
        .map(escapeCsvField)
        .join(","),
    );
  return [config.csvHeader.join(","), ...lines].join("\n") + "\n";
}

export async function writeResults(rows: CsvRow[]): Promise<void> {
  const outputs = [
    [config.portfolioOutputFile, rows.filter((row) => !isAccountRow(row))],
    [config.accountOutputFile, rows.filter(isAccountRow)],
  ] as const;
  for (const [file, fileRows] of outputs) {
    await writeFile(file, toCsv(fileRows));
    console.log(`Wrote ${fileRows.length} rows to ${file}`);
  }
}
