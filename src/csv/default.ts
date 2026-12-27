import { ACCOUNT_TYPES, PORTFOLIO_TYPES, type CsvRow } from "../types.js";
import { oneOf } from "../utils.js";
import { parseCsv } from "./read.js";

/** Manual entries, already in the output format. */
export const parseDefault = (content: string, filePath: string) =>
  parseCsv<CsvRow>(content, filePath, (record) => ({
    date: record.date("Date"),
    type: oneOf(
      record.get("Type"),
      [...PORTFOLIO_TYPES, ...ACCOUNT_TYPES],
      "transaction type",
    ),
    value: record.get("Valeur"),
    currency: record.get("Devise de l'opération"),
    grossAmount: record.get("Montant brut"),
    grossAmountInCurrency: record.get("Montant brut en devise"),
    exchangeRate: record.get("Taux de change"),
    fees: record.get("Frais"),
    taxes: record.get("Impôts / Taxes"),
    shares: record.get("Parts"),
    isin: record.get("ISIN"),
    wkn: record.get("WKN"),
    symbol: record.get("Symbole boursier"),
    securityName: record.get("Nom du titre"),
    note: record.get("Note"),
  }));
