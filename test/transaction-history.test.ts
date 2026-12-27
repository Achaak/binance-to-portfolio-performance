import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLedger } from "../src/csv/binance.js";
import { ledgerToCsvRows } from "../src/logical/transaction-history.js";
import type { LedgerRow } from "../src/types.js";
import { fakeMarket } from "./helpers.js";

type Line = [day: string, account: string, operation: string, asset: string, change: number];

const run = async (lines: Line[], prices: Record<string, number> = {}) => {
  const ledger: LedgerRow[] = lines.map(([day, account, operation, asset, change]) => ({
    date: new Date(`${day}T12:00:00Z`), account, operation, asset, change,
  }));
  const rows = await ledgerToCsvRows(ledger, fakeMarket(prices));
  return rows.map((r) => [
    r.date.toISOString().slice(0, 10), r.type, r.symbol, r.shares, r.value,
  ]);
};

test("statement: reads the French export", () => {
  const rows = parseLedger(
    "\uFEFFIdentifiant utilisateur,Durée,Compte,Opération,Jeton,Change,Remarque\n" +
      "1,2024-01-31 13:00:00,Spot,Fee,BTC,-0.00000426,\n",
    "releve(UTC+1).csv",
  );
  assert.deepEqual(rows, [
    {
      date: new Date("2024-01-31T12:00:00Z"),
      account: "Spot",
      operation: "Fee",
      asset: "BTC",
      change: -0.00000426,
    },
  ]);
});

test("statement: interest and fees are grouped by month", async () => {
  const rows = await run(
    [
      ["2024-01-01", "Spot", "Simple Earn Flexible Interest", "BTC", 1],
      ["2024-01-02", "Spot", "Simple Earn Flexible Interest", "BTC", 2],
      ["2024-01-03", "Spot", "Transaction Fee", "BTC", -0.5],
      ["2024-01-04", "Spot", "Transaction Fee", "USDC", -4],
      ["2024-02-01", "Spot", "Simple Earn Flexible Interest", "USDC", 6],
      ["2024-02-02", "USD-M Futures", "Funding Fee", "USDT", -8],
    ],
    { BTC: 100 },
  );
  assert.deepEqual(rows, [
    ["2024-01-02", "Distribution (Entrante)", "BTC", "3", "150"],
    ["2024-01-03", "Vente", "BTC", "0,5", "0"],
    ["2024-01-04", "Frais", "", "", "2"],
    ["2024-02-01", "Intérêts", "", "", "3"],
    ["2024-02-02", "Frais d'Intérêts", "", "", "4"],
  ]);
});

test("statement: rewards are received before the coins leave", async () => {
  const rows = await run(
    [
      ["2024-01-01", "Spot", "BNB Vault Rewards", "SEI", 10],
      ["2024-01-05", "Spot", "Small Assets Exchange BNB", "SEI", -10],
      ["2024-01-05", "Spot", "Small Assets Exchange BNB", "USDT", -2],
      ["2024-01-05", "Spot", "Small Assets Exchange BNB", "BNB", 0.01],
      ["2024-01-05", "Spot", "Small Assets Exchange BNB", "BNB", 0.02],
      ["2024-01-09", "Spot", "BNB Vault Rewards", "SEI", 1],
    ],
    { SEI: 1 },
  );
  assert.deepEqual(rows, [
    ["2024-01-01", "Distribution (Entrante)", "SEI", "10", "5"],
    ["2024-01-09", "Distribution (Entrante)", "SEI", "1", "0,5"],
    ["2024-01-05", "Vente", "SEI", "10", "5"],
    ["2024-01-05", "Achat", "BNB", "0,03", "6"],
  ]);
});

test("statement: interest hidden in Earn redemptions is counted once", async () => {
  const rows = await run([
    ["2024-01-01", "Earn", "Simple Earn Flexible Subscription", "USDC", 100],
    ["2024-01-01", "Spot", "Simple Earn Flexible Subscription", "USDC", -100],
    ["2024-01-02", "Earn", "Simple Earn Flexible Redemption", "USDC", -60],
    ["2024-01-03", "Earn", "Simple Earn Flexible Redemption", "USDC", -44],
    ["2024-01-03", "Spot", "Simple Earn Flexible Redemption", "USDC", 44],
  ]);
  assert.deepEqual(rows, [["2024-01-03", "Intérêts", "", "", "2"]]);
});

test("statement: bot fills are paired by market value", async () => {
  const rows = await run(
    [
      ["2024-01-01", "Strategy", "Transaction Buy", "BTC", 1],
      ["2024-01-01", "Strategy", "Transaction Spend", "USDT", -20],
      ["2024-01-01", "Strategy", "Transaction Buy", "ETH", 1],
      ["2024-01-01", "Strategy", "Transaction Spend", "USDT", -101],
      ["2024-01-01", "Spot", "Transaction Buy", "BTC", 5],
    ],
    { BTC: 100, ETH: 21 },
  );
  assert.deepEqual(rows, [
    ["2024-01-01", "Achat", "BTC", "1", "50,5"],
    ["2024-01-01", "Achat", "ETH", "1", "10"],
  ]);
});

test("statement: a direct purchase is a deposit and a buy", async () => {
  const rows = await run([
    ["2024-01-01", "Spot", "Transaction Related", "EUR", -490.5],
    ["2024-01-01", "Spot", "Transaction Related", "BNB", 1.25],
    ["2024-01-01", "Spot", "Deposit", "EUR", 490.5],
  ]);
  assert.deepEqual(rows, [
    ["2024-01-01", "Dépôt", "", "", "490,5"],
    ["2024-01-01", "Achat", "BNB", "1,25", "490,5"],
  ]);
});

test("statement: an unknown operation is an error", async () => {
  await assert.rejects(
    run([["2024-01-01", "Spot", "Mystery", "BTC", 1]]),
    /Unknown operation in the statement: "Mystery"/,
  );
});
