import { config } from "../config.js";
import { getAssetName } from "../crypto/names.js";
import type { Amount, CsvRow, Market } from "../types.js";
import { formatNumber } from "../utils.js";

const isUsd = (asset: string) => config.usdAssets.includes(asset);
const isEur = (asset: string) => config.eurAssets.includes(asset);
const isCash = (asset: string) => isUsd(asset) || isEur(asset);

export function securityRow(
  type: CsvRow["type"],
  crypto: Amount,
  valueInEur: number,
  rate: number,
  date: Date,
  note: string,
): CsvRow {
  return {
    date,
    type,
    value: formatNumber(valueInEur),
    currency: "EUR",
    grossAmount: "",
    grossAmountInCurrency: "USD",
    exchangeRate: formatNumber(rate),
    fees: "0",
    taxes: "0",
    shares: formatNumber(crypto.value),
    isin: "",
    wkn: "",
    symbol: crypto.asset,
    securityName: getAssetName(crypto.asset),
    note,
  };
}

/** Rows for exchanging `sold` against `bought`. Cash-to-cash gives none. */
export async function exchangeToCsvRows(
  sold: Amount,
  bought: Amount,
  date: Date,
  note: string,
  market: Market,
): Promise<CsvRow[]> {
  if (isCash(sold.asset) && isCash(bought.asset)) {
    return [];
  }

  const rate = await market.usdEurRate(date);
  const cashInEur = ({ value, asset }: Amount) =>
    isEur(asset) ? value : value * rate;

  if (isCash(sold.asset)) {
    return [securityRow("Achat", bought, cashInEur(sold), rate, date, note)];
  }
  if (isCash(bought.asset)) {
    return [securityRow("Vente", sold, cashInEur(bought), rate, date, note)];
  }

  // Both legs share one value: what was sold is worth what was bought.
  let valueInEur: number | null = null;
  for (const { value, asset } of [sold, bought]) {
    const price = await market.usdPrice(asset, date);
    if (price !== null) {
      valueInEur = value * price * rate;
      break;
    }
  }
  if (valueInEur === null) {
    throw new Error(
      `No price for ${sold.asset} or ${bought.asset} on ${date.toISOString()} (${note})`,
    );
  }
  return [
    securityRow("Vente", sold, valueInEur, rate, date, `${note} - Sale part`),
    securityRow("Achat", bought, valueInEur, rate, date, `${note} - Purchase part`),
  ];
}
