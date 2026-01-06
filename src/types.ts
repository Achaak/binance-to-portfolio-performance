export type CsvRowType = "Achat" | "Vente" | "Dépôt";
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

export interface OrderFutureRow {
  uid: string;
  time: Date;
  orderNo: string;
  symbol: string;
  type: string;
  side: string;
  positionSide: string;
  price: string;
  averagePrice: string;
  amount: string;
  executedAmount: string;
  executedQuoteAmount: string;
  stopPrice: string;
  status: string;
  clientOrderId: string;
  timeInForce: string;
  activatePrice: string;
  priceRate: string;
  workingType: string;
  priceProtect: string;
  updateTime: Date;
}
