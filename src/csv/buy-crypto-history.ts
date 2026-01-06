import { readFileSync } from "node:fs";
import {
  cleanCsvDateField,
  cleanCsvField,
  parseCsvLine,
  validateFilePath,
} from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import type { BuyCryptoRow } from "../types.js";
import { getBuyCryptoRowStatus } from "../validation/buy-crypto-history.js";

export function readBuyCryptoHistoryFile(filePath: string): BuyCryptoRow[] {
  const resolvedPath = validateFilePath(filePath);
  const content = readFileSync(resolvedPath, "utf-8");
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
      method,
      spendAmount,
      receiveAmount,
      fee,
      price,
      status,
      transactionId,
    ] = parts;

    return {
      date: cleanCsvDateField(date),
      method: cleanCsvField(method),
      spendAmount: cleanCsvField(spendAmount),
      receiveAmount: cleanCsvField(receiveAmount),
      fee: cleanCsvField(fee),
      price: cleanCsvField(price),
      status: getBuyCryptoRowStatus(status),
      transactionId: cleanCsvField(transactionId),
    };
  });
}
