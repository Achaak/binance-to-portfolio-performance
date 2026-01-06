import { readFileSync } from "node:fs";
import {
  cleanCsvDateField,
  cleanCsvField,
  parseCsvLine,
  validateFilePath,
} from "../utils.js";
import { InvalidCsvFormatError } from "../errors.js";
import type { OrderFutureRow } from "../types.js";

export function readOrderFutureHistoryFile(filePath: string): OrderFutureRow[] {
  const resolvedPath = validateFilePath(filePath);
  const content = readFileSync(resolvedPath, "utf-8");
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
      uid,
      time,
      orderNo,
      symbol,
      type,
      side,
      positionSide,
      price,
      averagePrice,
      amount,
      executedAmount,
      executedQuoteAmount,
      stopPrice,
      status,
      clientOrderId,
      timeInForce,
      activatePrice,
      priceRate,
      workingType,
      priceProtect,
      updateTime,
    ] = parts;

    return {
      uid: cleanCsvField(uid),
      time: cleanCsvDateField(time),
      orderNo: cleanCsvField(orderNo),
      symbol: cleanCsvField(symbol),
      type: cleanCsvField(type),
      side: cleanCsvField(side),
      positionSide: cleanCsvField(positionSide),
      price: cleanCsvField(price),
      averagePrice: cleanCsvField(averagePrice),
      amount: cleanCsvField(amount),
      executedAmount: cleanCsvField(executedAmount),
      executedQuoteAmount: cleanCsvField(executedQuoteAmount),
      stopPrice: cleanCsvField(stopPrice),
      status: cleanCsvField(status),
      clientOrderId: cleanCsvField(clientOrderId),
      timeInForce: cleanCsvField(timeInForce),
      activatePrice: cleanCsvField(activatePrice),
      priceRate: cleanCsvField(priceRate),
      workingType: cleanCsvField(workingType),
      priceProtect: cleanCsvField(priceProtect),
      updateTime: cleanCsvDateField(updateTime),
    };
  });
}
