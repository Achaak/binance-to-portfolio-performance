import { existsSync } from "node:fs";
import { cleanCsvDateField, cleanCsvField, parseCsvLine } from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import type { CsvRow } from "../types.js";
import { getDefaultRowType } from "../validation/default.js";
import { readFile } from "node:fs/promises";

export async function readDefaultFile(filePath: string): Promise<CsvRow[]> {
  if (!existsSync(filePath)) {
    return [];
  }

  const content = await readFile(filePath, "utf-8");
  const lines = content
    .split("\n")
    .slice(1)
    .filter((line) => line.trim() && !line.startsWith('"Date(UTC)"'));

  return lines.map((line, index) => {
    const parts = parseCsvLine(line);
    if (parts.length < 7) {
      throw new InvalidCsvFormatError(line, index + 2);
    }

    const [
      date,
      type,
      value,
      currency,
      grossAmount,
      grossAmountInCurrency,
      exchangeRate,
      fees,
      taxes,
      shares,
      isin,
      wkn,
      symbol,
      securityName,
      note,
    ] = parts;

    return {
      date: cleanCsvDateField(date),
      type: getDefaultRowType(type),
      value: cleanCsvField(value),
      currency: cleanCsvField(currency),
      grossAmount: cleanCsvField(grossAmount),
      grossAmountInCurrency: cleanCsvField(grossAmountInCurrency),
      exchangeRate: cleanCsvField(exchangeRate),
      fees: cleanCsvField(fees),
      taxes: cleanCsvField(taxes),
      shares: cleanCsvField(shares),
      isin: cleanCsvField(isin),
      wkn: cleanCsvField(wkn),
      symbol: cleanCsvField(symbol),
      securityName: cleanCsvField(securityName),
      note: cleanCsvField(note),
    };
  });
}
