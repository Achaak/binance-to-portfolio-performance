import {
  cleanCsvDateField,
  cleanCsvField,
  parseCsvLine,
  validateFilePath,
} from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import {
  getOrderSpotRowType,
  getOrderSpotRowSide,
  getOrderSpotRowStatus,
} from "../validation/order-spot-history.js";
import type { OrderSpotRow } from "../types.js";
import { readFile } from "node:fs/promises";

export async function readOrderSpotHistoryFile(
  filePath: string
): Promise<OrderSpotRow[]> {
  const resolvedPath = validateFilePath(filePath);
  const content = await readFile(resolvedPath, "utf-8");
  const lines = content
    .split("\n")
    .slice(1)
    .filter((line) => line.trim() && !line.startsWith('"Date(UTC)"'));

  return lines.map((line, index) => {
    const parts = parseCsvLine(line);
    if (parts.length < 12) {
      throw new InvalidCsvFormatError(line, index + 2);
    }

    const [
      date,
      orderNo,
      pair,
      type,
      side,
      orderPrice,
      orderAmount,
      time,
      executed,
      averagePrice,
      tradingTotal,
      status,
    ] = parts;

    return {
      date: cleanCsvDateField(date),
      orderNo: cleanCsvField(orderNo),
      pair: cleanCsvField(pair),
      type: getOrderSpotRowType(cleanCsvField(type)),
      side: getOrderSpotRowSide(cleanCsvField(side)),
      orderPrice: cleanCsvField(orderPrice),
      orderAmount: cleanCsvField(orderAmount),
      time: cleanCsvDateField(time),
      executed: cleanCsvField(executed),
      averagePrice: cleanCsvField(averagePrice),
      tradingTotal: cleanCsvField(tradingTotal),
      status: getOrderSpotRowStatus(status),
    };
  });
}
