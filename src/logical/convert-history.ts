import type { ConvertRow, CsvRow, Market } from "../types.js";
import { exchangeToCsvRows } from "./trade.js";

export function convertToCsvRows(
  row: ConvertRow,
  market: Market,
): Promise<CsvRow[]> {
  return exchangeToCsvRows(
    row.sell,
    row.buy,
    row.date,
    `Converted from ${row.sell.asset} to ${row.buy.asset}`,
    market,
  );
}
