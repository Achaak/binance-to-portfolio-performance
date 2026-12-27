import assert from "node:assert/strict";
import { test } from "node:test";
import { getAssetName } from "../src/crypto/names.js";
import { convertToCsvRows } from "../src/logical/convert-history.js";
import { orderSpotToCsvRows } from "../src/logical/order-spot-history.js";
import type { Amount, CsvRow, Side } from "../src/types.js";
import { DATE, fakeMarket } from "./helpers.js";

const amount = (value: number, asset: string): Amount => ({ value, asset });
const brief = (rows: CsvRow[]) =>
  rows.map((r) => [r.type, r.symbol, r.shares, r.value]);
const spot = (side: Side, executed: Amount, total: Amount, prices = {}) =>
  orderSpotToCsvRows(
    { date: DATE, orderNo: "1", side, executed, total },
    fakeMarket(prices),
  );

test("trades against dollars and euros", async () => {
  const btc = amount(2, "BTC");
  assert.deepEqual(brief(await spot("BUY", btc, amount(100, "USDT"))), [
    ["Achat", "BTC", "2", "50"],
  ]);
  assert.deepEqual(brief(await spot("SELL", btc, amount(100, "EUR"))), [
    ["Vente", "BTC", "2", "100"],
  ]);
});

test("selling a crypto for another one sells the base asset", async () => {
  const rows = await spot("SELL", amount(10, "EGLD"), amount(1, "ETH"), {
    EGLD: 200,
    ETH: 2100,
  });
  assert.deepEqual(brief(rows), [
    ["Vente", "EGLD", "10", "1000"],
    ["Achat", "ETH", "1", "1000"],
  ]);
});

test("buying a crypto with another one sells the quote asset", async () => {
  const rows = await spot("BUY", amount(10, "EGLD"), amount(1, "ETH"), {
    ETH: 2000,
  });
  assert.deepEqual(brief(rows), [
    ["Vente", "ETH", "1", "1000"],
    ["Achat", "EGLD", "10", "1000"],
  ]);
});

test("conversions: crypto to cash is a sale, cash to cash is ignored", async () => {
  const convert = (sell: Amount, buy: Amount) =>
    convertToCsvRows({ date: DATE, sell, buy }, fakeMarket());
  assert.deepEqual(brief(await convert(amount(1, "BNB"), amount(300, "USDT"))), [
    ["Vente", "BNB", "1", "150"],
  ]);
  assert.deepEqual(await convert(amount(1, "EUR"), amount(2, "USDT")), []);
});

test("an unknown price is an error, never a zero value", async () => {
  await assert.rejects(
    spot("SELL", amount(1, "AAA"), amount(1, "BBB")),
    /No price for AAA or BBB/,
  );
});

test("asset names", () => {
  assert.equal(getAssetName("BTC"), "Bitcoin");
  assert.equal(getAssetName("NOPE"), "NOPE");
});
