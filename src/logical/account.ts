import type { CsvRow, FiatRow } from "../types.js";
import { formatNumber } from "../utils.js";

/** A cash movement in EUR, without any security. */
export function accountRow(
  date: Date,
  type: CsvRow["type"],
  value: number,
  note: string,
): CsvRow {
  return {
    date,
    type,
    value: formatNumber(value),
    currency: "EUR",
    grossAmount: "",
    grossAmountInCurrency: "",
    exchangeRate: "",
    fees: "",
    taxes: "",
    shares: "",
    isin: "",
    wkn: "",
    symbol: "",
    securityName: "",
    note,
  };
}

export const fiatToCsvRow = (row: FiatRow): CsvRow =>
  accountRow(
    row.date,
    "Dépôt",
    row.value,
    `Transaction No: ${row.transactionId}`,
  );
