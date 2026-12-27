export const PORTFOLIO_TYPES = [
  "Achat",
  "Vente",
  "Distribution (Entrante)",
  "Distribution (Sortante)",
] as const;
export const ACCOUNT_TYPES = [
  "Dépôt",
  "Retrait",
  "Intérêts",
  "Frais d'Intérêts",
  "Frais",
] as const;

export type CsvRowType =
  | (typeof PORTFOLIO_TYPES)[number]
  | (typeof ACCOUNT_TYPES)[number];

export interface CsvRow {
  date: Date;
  type: CsvRowType;
  value: string;
  currency: string;
  grossAmount: string;
  grossAmountInCurrency: string;
  exchangeRate: string;
  fees: string;
  taxes: string;
  shares: string;
  isin: string;
  wkn: string;
  symbol: string;
  securityName: string;
  note: string;
}

export type Side = "BUY" | "SELL";

export interface Amount {
  value: number;
  asset: string;
}

export interface OrderSpotRow {
  date: Date;
  orderNo: string;
  side: Side;
  executed: Amount;
  total: Amount;
}

export interface OrderFutureRow {
  date: Date;
  orderNo: string;
  symbol: string;
  side: Side;
  positionSide: string;
  averagePrice: number;
  executedAmount: number;
}

export interface ConvertRow {
  date: Date;
  sell: Amount;
  buy: Amount;
}

/** One line of the complete transaction history. */
export interface LedgerRow {
  date: Date;
  account: string;
  operation: string;
  asset: string;
  /** Signed amount. */
  change: number;
}

/** Card/bank deposit, or a card purchase of a stablecoin. */
export interface FiatRow {
  date: Date;
  /** Net of fees. */
  value: number;
  transactionId: string;
}

/** Market data needed to value trades in EUR. */
export interface Market {
  usdEurRate(date: Date): Promise<number>;
  /**
   * USD price of an asset at that moment, or null when unknown. With
   * `maxDelay` (ms), falls back to its first price within that delay.
   */
  usdPrice(asset: string, date: Date, maxDelay?: number): Promise<number | null>;
}
