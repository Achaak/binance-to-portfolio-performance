import type {
  ConvertRow,
  FiatRow,
  LedgerRow,
  OrderFutureRow,
  OrderSpotRow,
  Side,
} from "../types.js";
import { config } from "../config.js";
import { oneOf, parseAmount, parseNumber } from "../utils.js";
import { type CsvRecord, parseCsv } from "./read.js";

const SIDES: readonly Side[] = ["BUY", "SELL"];
const ORDER_STATUSES = [
  "NEW",
  "PARTIALLY_FILLED",
  "FILLED",
  "CANCELED",
  "EXPIRED",
  "REJECTED",
] as const;
const PAYMENT_STATUSES = ["Successful", "Pending", "Failed", "Expired"] as const;

const isSuccessful = (record: CsvRecord): boolean =>
  oneOf(record.get("Status"), PAYMENT_STATUSES, "status") === "Successful";

const FRENCH_SPOT_HEADER =
  "Durée,Numéro de commande,Paire,Type¹,Côté,Prix de l'ordre,Montant de la commande,Durée,Exécuté²,Prix moyen,Trading total³,Statut";

const FRENCH_LEDGER_HEADER =
  "Identifiant utilisateur,Durée,Compte,Opération,Jeton,Change,Remarque";

/**
 * French exports give their time zone only in the file name, such as
 * "...(UTC+1)-part1-of1.csv". Their header is replaced by English names, where
 * "{zone}" stands for that time zone.
 */
function toEnglishHeader(
  content: string,
  filePath: string,
  french: string,
  english: string,
): string {
  const text = content.replace(/^\uFEFF/, "").normalize("NFC");
  if (!text.startsWith(french) || text.trim() === french) {
    return content;
  }
  const zone = /\(UTC(?:[+-]\d+)?\)/.exec(filePath)?.[0];
  if (!zone) {
    throw new Error(
      `${filePath}: keep the time zone, such as "(UTC+1)", in the file name`,
    );
  }
  return english.replaceAll("{zone}", zone) + text.slice(french.length);
}

/**
 * An order still open in an older export may be executed in a newer one, so
 * each order is kept once, in its most executed state.
 */
export function latestOrders(rows: OrderSpotRow[]): OrderSpotRow[] {
  const latest = new Map<string, OrderSpotRow>();
  for (const row of rows) {
    const key = `${row.orderNo} ${row.executed.asset} ${row.total.asset}`;
    const known = latest.get(key);
    if (!known || row.executed.value > known.executed.value) {
      latest.set(key, row);
    }
  }
  return [...latest.values()];
}

export const parseOrderSpot = (content: string, filePath: string) =>
  parseCsv<OrderSpotRow>(
    toEnglishHeader(
      content,
      filePath,
      FRENCH_SPOT_HEADER,
      "Date{zone},OrderNo,Pair,Type,Side,Order Price,Order Amount,Time{zone},Executed,Average Price,Trading total,Status",
    ),
    filePath,
    (record) => {
      oneOf(record.get("Status"), ORDER_STATUSES, "order status");
      const pair = record.get("Pair");
      const total = parseAmount(record.get("Trading total"));

      // Read the base asset from the pair: "101INCH" alone would be ambiguous.
      if (!pair.endsWith(total.asset)) {
        throw new Error(`Pair ${pair} does not match total in ${total.asset}`);
      }
      const base = pair.slice(0, -total.asset.length);
      const executedText = record.get("Executed");
      if (!executedText.endsWith(base)) {
        throw new Error(`Pair ${pair} does not match amount ${executedText}`);
      }
      const executed = parseNumber(executedText.slice(0, -base.length).trim());

      // A cancelled order can still be partially executed.
      if (executed === 0) {
        return null;
      }
      return {
        date: record.date("Time"),
        orderNo: record.get("OrderNo"),
        side: oneOf(record.get("Side"), SIDES, "order side"),
        executed: { value: executed, asset: base },
        total,
      };
    },
  );

export const parseLedger = (content: string, filePath: string) =>
  parseCsv<LedgerRow>(
    toEnglishHeader(
      content,
      filePath,
      FRENCH_LEDGER_HEADER,
      "User ID,Date{zone},Account,Operation,Coin,Change,Remark",
    ),
    filePath,
    (record) => ({
      date: record.date("Date"),
      account: record.get("Account"),
      operation: record.get("Operation"),
      asset: record.get("Coin"),
      change: parseNumber(record.get("Change")),
    }),
  );

export const parseOrderFuture = (content: string, filePath: string) =>
  parseCsv<OrderFutureRow>(content, filePath, (record) => {
    oneOf(record.get("Status"), ORDER_STATUSES, "order status");
    const executedAmount = parseNumber(record.get("Executed Amount"));
    if (executedAmount === 0) {
      return null;
    }
    return {
      date: record.date("Update Time"),
      orderNo: record.get("Order No"),
      symbol: record.get("Symbol"),
      side: oneOf(record.get("Side"), SIDES, "order side"),
      positionSide: oneOf(
        record.get("Position Side"),
        ["BOTH", "LONG", "SHORT"],
        "position side",
      ),
      averagePrice: parseNumber(record.get("Average Price")),
      executedAmount,
    };
  });

export const parseConvert = (content: string, filePath: string) =>
  parseCsv<ConvertRow>(content, filePath, (record) =>
    isSuccessful(record)
      ? {
          date: record.date("Date"),
          sell: parseAmount(record.get("Sell")),
          buy: parseAmount(record.get("Buy")),
        }
      : null,
  );

function parseEur(text: string): number {
  const { value, asset } = parseAmount(text);
  if (!config.eurAssets.includes(asset)) {
    throw new Error(`Unsupported currency: "${asset}"`);
  }
  return value;
}

export const parseDepositFiat = (content: string, filePath: string) =>
  parseCsv<FiatRow>(content, filePath, (record) =>
    isSuccessful(record)
      ? {
          date: record.date("Date"),
          value:
            parseEur(record.get("Deposit Amount")) -
            parseEur(record.get("Fee")),
          transactionId: record.get("Transaction ID"),
        }
      : null,
  );

export const parseBuyCrypto = (content: string, filePath: string) =>
  parseCsv<FiatRow>(content, filePath, (record) => {
    if (!isSuccessful(record)) {
      return null;
    }
    // Stablecoins count as cash, so buying one is a plain deposit.
    const { asset } = parseAmount(record.get("Receive Amount"));
    if (!config.usdAssets.includes(asset)) {
      throw new Error(`Card purchase of ${asset} is not supported yet`);
    }
    return {
      date: record.date("Date"),
      value:
        parseEur(record.get("Spend Amount")) - parseEur(record.get("Fee")),
      transactionId: record.get("Transaction ID"),
    };
  });
