import {
  cleanCsvDateField,
  cleanCsvField,
  parseCsvLine,
  validateFilePath,
} from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import { getDepositFiatRowStatus } from "../validation/deposit-fiat-history.js";
import type { DepositFiatRow } from "../types.js";
import { readFile } from "node:fs/promises";

export async function readDepositFiatHistoryFile(
  filePath: string
): Promise<DepositFiatRow[]> {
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
      method,
      depositAmount,
      receiveAmount,
      fee,
      status,
      transactionId,
    ] = parts;

    return {
      date: cleanCsvDateField(date),
      method: cleanCsvField(method),
      depositAmount: cleanCsvField(depositAmount),
      receiveAmount: cleanCsvField(receiveAmount),
      fee: cleanCsvField(fee),
      status: getDepositFiatRowStatus(status),
      transactionId: cleanCsvField(transactionId),
    };
  });
}
