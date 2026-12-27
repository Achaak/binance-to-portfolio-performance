import type { CsvRow, Market, OrderSpotRow } from "../types.js";
import { exchangeToCsvRows } from "./trade.js";

export function orderSpotToCsvRows(
  row: OrderSpotRow,
  market: Market,
): Promise<CsvRow[]> {
  const [sold, bought] =
    row.side === "BUY" ? [row.total, row.executed] : [row.executed, row.total];
  return exchangeToCsvRows(
    sold,
    bought,
    row.date,
    `Order spot No: ${row.orderNo}`,
    market,
  );
}
