import { writeFileSync, existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { sanitizeForLog, escapeCsvField } from "../utils.js";
import { config } from "../config.js";
import type { CsvRow } from "../types.js";

function formatDate(date: Date): string {
  const pad = (n: number): string => n.toString().padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
      date.getSeconds()
    )}`
  );
}

export async function generateCsvHeader(): Promise<void> {
  const header = config.csvHeader.join(",");
  await writeFile(config.outputFile, header + "\n");
  console.log(`Created empty CSV file ${config.outputFile}`);
}

export async function appendCsvRows(rows: CsvRow[]) {
  try {
    let existingContent = "";
    if (existsSync(config.outputFile)) {
      existingContent = await readFile(config.outputFile, "utf-8");
    }

    const csvRows = rows.map((row) => {
      const fields = [
        formatDate(row.date),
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
      ];
      return fields.map(escapeCsvField).join(",");
    });

    const newContent =
      existingContent.trimEnd() + "\n" + csvRows.join("\n") + "\n";
    writeFileSync(config.outputFile, newContent);
    console.log(
      `Added ${sanitizeForLog(
        rows.length.toString()
      )} rows to file ${sanitizeForLog(config.outputFile)}`
    );
  } catch (error) {
    console.error(
      "Error adding CSV rows:",
      error instanceof Error ? error.message : "Unknown error"
    );
    throw error;
  }
}
