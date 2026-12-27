import { config } from "../config.js";
import type { Amount, CsvRow, LedgerRow, Market } from "../types.js";
import { accountRow } from "./account.js";
import { securityRow } from "./trade.js";

const DAY = 24 * 60 * 60 * 1000;
const NOTE = "Binance statement";
// Portfolio Performance rejects purchases and inbound deliveries of 0.00.
const MIN_VALUE = 0.01;

/** Small, frequent movements: one row per month, asset and label. */
const MONTHLY: Record<string, string> = {
  "Simple Earn Flexible Interest": "Earn interest",
  "Simple Earn Flexible Airdrop": "Earn rewards",
  "BNB Vault Rewards": "BNB Vault rewards",
  "Earn - Airdrop Distribution": "Airdrop",
  "HODLer Airdrops Distribution": "Airdrop",
  "Launchpool Airdrop - System Distribution": "Airdrop",
  "Launchpool Airdrop - User Claim Distribution": "Airdrop",
  "Airdrop Assets": "Airdrop",
  Distribution: "Other",
  "Cashback Voucher": "Other",
  "Asset Recovery": "Other",
  "Referee Commission": "Other",
  "Insurance Fund Refund": "Other",
  Fee: "Trading fees",
  "Transaction Fee": "Trading fees",
  "Funding Fee": "Funding fees",
};

/** Exchanges described only by the rows sharing one timestamp. */
const TRADES = [
  "Transaction Buy",
  "Transaction Spend",
  "Transaction Sold",
  "Transaction Revenue",
];
const SMALL_ASSETS = "Small Assets Exchange BNB";
const DIRECT_PURCHASE = "Transaction Related";

const EARN = ["Simple Earn Flexible Subscription", "Simple Earn Flexible Redemption"];

/** Already in the other exports, or moved without changing what is owned. */
const IGNORED = [
  ...TRADES,
  "Buy",
  "Sell",
  "Binance Convert",
  "Buy Crypto With Fiat",
  "Fiat Deposit",
  "Realized Profit and Loss",
  "Deposit",
  "Withdraw",
  "Inter-Wallet Transfer",
  "Transfer Between Spot and Strategy",
  "Transfer Between Spot and UM Futures",
];

const isEur = (asset: string) => config.eurAssets.includes(asset);
const isCash = (asset: string) => isEur(asset) || config.usdAssets.includes(asset);

interface Bucket extends Amount {
  date: Date;
  label: string;
}

/**
 * Rows for what only the complete statement shows: fees, interest, airdrops,
 * trading bots, small assets swept into BNB and direct card purchases.
 */
export async function ledgerToCsvRows(
  ledger: LedgerRow[],
  market: Market,
): Promise<CsvRow[]> {
  const result: CsvRow[] = [];
  const buckets = new Map<string, Bucket>();
  const earnBalances = new Map<string, number>();
  const groups = new Map<string, LedgerRow[]>();
  let month = "";

  const flush = async (key: string) => {
    const bucket = buckets.get(key);
    // Less than a cent: wait for more.
    if (!bucket || (isCash(bucket.asset) && Math.abs(bucket.value) < MIN_VALUE)) {
      return;
    }
    buckets.delete(key);
    result.push(await bucketToCsvRow(bucket, market));
  };
  const add = (label: string, { date, asset, change }: LedgerRow) => {
    const key = `${asset} ${label}`;
    const value = (buckets.get(key)?.value ?? 0) + change;
    buckets.set(key, { date, label, asset, value });
  };

  for (const row of ledger.toSorted((a, b) => a.date.getTime() - b.date.getTime())) {
    const { account, operation, asset, change } = row;
    const rowMonth = row.date.toISOString().slice(0, 7);
    if (rowMonth !== month) {
      month = rowMonth;
      for (const key of [...buckets.keys()]) await flush(key);
    }

    const label = MONTHLY[operation];
    if (label) {
      add(label, row);
      continue;
    }

    if (EARN.includes(operation)) {
      // Interest added inside Earn is never listed: it only shows when more is
      // redeemed than was subscribed.
      if (account === "Earn") {
        const balance = (earnBalances.get(asset) ?? 0) + change;
        earnBalances.set(asset, Math.max(balance, 0));
        if (balance < -1e-9) {
          add("Earn interest", { ...row, change: -balance });
        }
      }
      continue;
    }

    // Coins must be received before they leave.
    if (change < 0) {
      for (const [key, bucket] of [...buckets]) {
        if (bucket.asset === asset && bucket.value > 0) await flush(key);
      }
    }

    const isBotTrade = account === "Strategy" && TRADES.includes(operation);
    if (isBotTrade || operation === SMALL_ASSETS || operation === DIRECT_PURCHASE) {
      const kind = isBotTrade ? "bot" : operation;
      const key = `${kind} ${row.date.toISOString()}`;
      groups.set(key, [...(groups.get(key) ?? []), row]);
    } else if (!IGNORED.includes(operation)) {
      throw new Error(`Unknown operation in the statement: "${operation}"`);
    }
  }
  for (const key of [...buckets.keys()]) await flush(key);

  for (const rows of groups.values()) {
    const operation = rows[0]!.operation;
    if (operation === SMALL_ASSETS) {
      result.push(...(await smallAssetsToCsvRows(rows, market)));
    } else if (operation === DIRECT_PURCHASE) {
      result.push(...(await directPurchaseToCsvRows(rows, market)));
    } else {
      result.push(...(await botTradesToCsvRows(rows, market)));
    }
  }
  return result;
}

const cashInEur = (value: number, asset: string, rate: number) =>
  isEur(asset) ? value : value * rate;

async function bucketToCsvRow(
  { date, label, asset, value }: Bucket,
  market: Market,
): Promise<CsvRow> {
  const rate = await market.usdEurRate(date);
  const note = `${NOTE}: ${label}`;

  if (isCash(asset)) {
    const isInterest = label === "Funding fees";
    const type =
      value > 0 ? "Intérêts" : isInterest ? "Frais d'Intérêts" : "Frais";
    const eur = Math.max(Math.abs(cashInEur(value, asset, rate)), MIN_VALUE);
    return accountRow(date, type, eur, `${note} (${asset})`);
  }
  if (value < 0) {
    // Fees paid in coins: these coins are lost, so they leave for nothing.
    return securityRow("Vente", { value: -value, asset }, 0, rate, date, note);
  }

  // Airdrops are often distributed shortly before the coin is listed.
  const price = await market.usdPrice(asset, date, 30 * DAY);
  if (price === null) {
    console.warn(`No price for ${value} ${asset} received: counted as 0.01 EUR`);
  }
  return securityRow(
    "Distribution (Entrante)",
    { value, asset },
    Math.max(value * (price ?? 0) * rate, MIN_VALUE),
    rate,
    date,
    note,
  );
}

/** Small balances swept together: BNB costs what they were worth. */
async function smallAssetsToCsvRows(
  rows: LedgerRow[],
  market: Market,
): Promise<CsvRow[]> {
  const date = rows[0]!.date;
  const note = `${NOTE}: small assets to BNB`;
  const rate = await market.usdEurRate(date);
  const bnb = rows
    .filter((row) => row.change > 0)
    .reduce((sum, row) => sum + row.change, 0);

  const result: CsvRow[] = [];
  let cost = 0;
  for (const { asset, change } of rows.filter((row) => row.change < 0)) {
    if (isCash(asset)) {
      cost += cashInEur(-change, asset, rate);
      continue;
    }
    const price = await market.usdPrice(asset, date);
    if (price === null) {
      throw new Error(`No price for ${asset} on ${date.toISOString()} (${note})`);
    }
    const value = -change * price * rate;
    cost += value;
    result.push(securityRow("Vente", { value: -change, asset }, value, rate, date, note));
  }
  result.push(
    securityRow(
      "Achat",
      { value: bnb, asset: "BNB" },
      Math.max(cost, MIN_VALUE),
      rate,
      date,
      note,
    ),
  );
  return result;
}

/** Coins bought straight from a card: the money never appears elsewhere. */
async function directPurchaseToCsvRows(
  rows: LedgerRow[],
  market: Market,
): Promise<CsvRow[]> {
  const paid = rows.find((row) => row.change < 0);
  const bought = rows.find((row) => row.change > 0);
  if (rows.length !== 2 || !paid || !bought || !isEur(paid.asset) || isCash(bought.asset)) {
    throw new Error(
      `Unsupported direct purchase on ${rows[0]!.date.toISOString()}`,
    );
  }
  const { date } = paid;
  const note = `${NOTE}: direct purchase`;
  return [
    accountRow(date, "Dépôt", -paid.change, note),
    securityRow(
      "Achat",
      { value: bought.change, asset: bought.asset },
      -paid.change,
      await market.usdEurRate(date),
      date,
      note,
    ),
  ];
}

/**
 * Bot orders filled in the same second are listed unpaired, so each coin
 * amount is matched with the cash amount closest to its market value.
 */
async function botTradesToCsvRows(
  rows: LedgerRow[],
  market: Market,
): Promise<CsvRow[]> {
  const date = rows[0]!.date;
  const rate = await market.usdEurRate(date);
  const result: CsvRow[] = [];

  for (const [coinOperation, cashOperation, type] of [
    ["Transaction Buy", "Transaction Spend", "Achat"],
    ["Transaction Sold", "Transaction Revenue", "Vente"],
  ] as const) {
    const coins = rows.filter((row) => row.operation === coinOperation);
    const cash = rows.filter((row) => row.operation === cashOperation);
    if (
      coins.length !== cash.length ||
      coins.some((row) => isCash(row.asset)) ||
      cash.some((row) => !isCash(row.asset))
    ) {
      throw new Error(`Unsupported bot trade on ${date.toISOString()}`);
    }
    for (const { asset, change } of coins) {
      let index = 0;
      if (cash.length > 1) {
        const price = await market.usdPrice(asset, date);
        if (price === null) {
          throw new Error(`No price for ${asset} on ${date.toISOString()}`);
        }
        const gaps = cash.map((row) =>
          Math.abs(Math.abs(row.change) - Math.abs(change) * price),
        );
        index = gaps.indexOf(Math.min(...gaps));
      }
      const [match] = cash.splice(index, 1);
      result.push(
        securityRow(
          type,
          { value: Math.abs(change), asset },
          cashInEur(Math.abs(match!.change), match!.asset, rate),
          rate,
          date,
          `${NOTE}: trading bot`,
        ),
      );
    }
  }
  return result;
}
