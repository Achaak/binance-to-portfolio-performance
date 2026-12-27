import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeRealizedPnl,
  orderFuturesToCsvRows,
} from "../src/logical/order-future-history.js";
import type { OrderFutureRow, Side } from "../src/types.js";
import { DATE, fakeMarket } from "./helpers.js";

/** Orders given as [side, quantity, price], one second apart. */
const orders = (
  list: [Side, number, number][],
  symbol = "ETHUSDT",
  positionSide = "BOTH",
): OrderFutureRow[] =>
  list.map(([side, executedAmount, averagePrice], i) => ({
    date: new Date(DATE.getTime() + i * 1000),
    orderNo: String(i),
    symbol,
    side,
    positionSide,
    averagePrice,
    executedAmount,
  }));
const pnl = (list: [Side, number, number][]) =>
  computeRealizedPnl(orders(list)).realized.map((r) => [r.direction, r.pnl]);

test("long and short positions", () => {
  assert.deepEqual(pnl([["BUY", 2, 100], ["SELL", 2, 110]]), [["LONG", 20]]);
  assert.deepEqual(pnl([["SELL", 2, 100], ["BUY", 2, 110]]), [["SHORT", -20]]);
});

test("averages entries and supports partial closes", () => {
  assert.deepEqual(
    pnl([["BUY", 1, 100], ["BUY", 1, 200], ["SELL", 1, 160], ["SELL", 1, 140]]),
    [["LONG", 10], ["LONG", -10]],
  );
});

test("an order larger than the position reverses it", () => {
  assert.deepEqual(
    pnl([["BUY", 1, 100], ["SELL", 3, 120], ["BUY", 2, 110]]),
    [["LONG", 20], ["SHORT", 20]],
  );
});

test("orders are processed chronologically and hedge sides kept apart", () => {
  const long = orders([["BUY", 1, 100], ["SELL", 1, 150]], "ETHUSDT", "LONG");
  const short = orders([["SELL", 1, 100]], "ETHUSDT", "SHORT");
  const result = computeRealizedPnl([...short, ...long.toReversed()]);
  assert.deepEqual(result.realized.map((r) => r.pnl), [50]);
  assert.deepEqual(result.openPositions, ["ETHUSDT SHORT"]);
});

test("results are account rows in EUR, without any holding", async () => {
  const rows = await orderFuturesToCsvRows(
    orders([["BUY", 1, 100], ["SELL", 1, 120], ["BUY", 1, 100], ["SELL", 1, 90]]),
    fakeMarket(),
  );
  assert.deepEqual(
    rows.map((r) => [r.type, r.value, r.symbol, r.shares]),
    [["Intérêts", "10", "", ""], ["Frais d'Intérêts", "5", "", ""]],
  );
});

test("contracts not settled in dollars are refused", async () => {
  await assert.rejects(
    orderFuturesToCsvRows(
      orders([["BUY", 1, 1], ["SELL", 1, 2]], "BTCUSD_PERP"),
      fakeMarket(),
    ),
    /Unsupported futures contract/,
  );
});
