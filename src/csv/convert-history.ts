import {
  cleanCsvDateField,
  cleanCsvField,
  parseCsvLine,
  validateFilePath,
} from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import type { ConvertRow } from "../types.js";
import {
  getConvertRowStatus,
  getConvertRowType,
} from "../validation/convert-history.js";
import { readFile } from "node:fs/promises";

export async function readConvertHistoryFile(
  filePath: string
): Promise<ConvertRow[]> {
  const resolvedPath = validateFilePath(filePath);
  const content = await readFile(resolvedPath, "utf-8");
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
      wallet,
      pair,
      type,
      sell,
      buy,
      price,
      inversePrice,
      dateUpdated,
      status,
    ] = parts;

    return {
      date: cleanCsvDateField(date),
      wallet: cleanCsvField(wallet),
      pair: cleanCsvField(pair),
      type: getConvertRowType(cleanCsvField(type)),
      sell: cleanCsvField(sell),
      buy: cleanCsvField(buy),
      price: cleanCsvField(price),
      inversePrice: cleanCsvField(inversePrice),
      dateUpdated: cleanCsvDateField(dateUpdated),
      status: getConvertRowStatus(cleanCsvField(status)),
    };
  });
}
