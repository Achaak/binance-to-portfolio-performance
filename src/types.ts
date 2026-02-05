export type CsvRowType =
  | "Achat"
  | "Vente"
  | "Dépôt"
  | "Distribution (Entrante)"
  | "Distribution (Sortante)";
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

export type OrderSpotRowSide = "BUY" | "SELL";
export type OrderSpotRowType = "Limit" | "Market" | "Stop-Limit";
export type OrderSpotRowStatus = "FILLED" | "CANCELED" | "NEW";

export interface OrderSpotRow {
  date: Date;
  orderNo: string;
  pair: string;
  type: OrderSpotRowType;
  side: OrderSpotRowSide;
  orderPrice: string;
  orderAmount: string;
  time: Date;
  executed: string;
  averagePrice: string;
  tradingTotal: string;
  status: OrderSpotRowStatus;
}

export type DepositFiatRowStatus =
  | "Successful"
  | "Pending"
  | "Failed"
  | "Expired";
export interface DepositFiatRow {
  date: Date;
  method: string;
  depositAmount: string;
  receiveAmount: string;
  fee: string;
  status: DepositFiatRowStatus;
  transactionId: string;
}

export type BuyCryptoRowStatus = "Successful" | "Pending" | "Failed";
export interface BuyCryptoRow {
  date: Date;
  method: string;
  spendAmount: string;
  receiveAmount: string;
  fee: string;
  status: BuyCryptoRowStatus;
  transactionId: string;
}

export type OrderFutureRowStatus = "FILLED" | "CANCELED" | "EXPIRED";
export type OrderFutureRowPositionSide = "BOTH" | "LONG";
export type OrderFutureRowType = "LIMIT" | "MARKET" | "STOP_MARKET" | "STOP";
export type OrderFutureRowSide = "BUY" | "SELL";
export interface OrderFutureRow {
  uid: string;
  time: Date;
  orderNo: string;
  symbol: string;
  type: OrderFutureRowType;
  side: OrderFutureRowSide;
  positionSide: OrderFutureRowPositionSide;
  price: string;
  averagePrice: string;
  amount: string;
  executedAmount: string;
  executedQuoteAmount: string;
  stopPrice: string;
  status: OrderFutureRowStatus;
  clientOrderId: string;
  timeInForce: string;
  activatePrice: string;
  priceRate: string;
  workingType: string;
  priceProtect: string;
  updateTime: Date;
}

export type ConvertRowType = "Instant";
export type ConvertRowStatus = "Successful";
export interface ConvertRow {
  date: Date;
  wallet: string;
  pair: string;
  type: ConvertRowType;
  sell: string;
  buy: string;
  price: string;
  inversePrice: string;
  dateUpdated: Date;
  status: ConvertRowStatus;
}
