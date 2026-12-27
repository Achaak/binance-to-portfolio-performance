import assert from "node:assert/strict";
import { test } from "node:test";
import {
  latestOrders,
  parseBuyCrypto,
  parseConvert,
  parseDepositFiat,
  parseOrderSpot,
} from "../src/csv/binance.js";
import { parseDefault } from "../src/csv/default.js";
import { mergeFiles } from "../src/csv/read.js";
import { toCsv } from "../src/csv/result.js";
import { config } from "../src/config.js";
import { accountRow } from "../src/logical/account.js";
import { formatNumber, parseDate } from "../src/utils.js";
import { DATE } from "./helpers.js";

const SPOT_HEADER =
  '\uFEFF"Date(UTC)","OrderNo","Pair","Type","Side","Order Price","Order Amount","Time","Executed","Average Price","Trading total","Status"';
const spotLine = (pair: string, executed: string, total: string, status: string) =>
  `"2024-01-30 10:00:00","1","${pair}","Limit","BUY","1","9${executed}","2024-01-31 12:00:00","${executed}","1","${total}","${status}"`;
const spot = (...lines: string[]) =>
  parseOrderSpot([SPOT_HEADER, ...lines].join("\r\n"), "spot.csv");

test("spot: uses the execution time, in UTC", () => {
  const [row] = spot(spotLine("LTCUSDT", "0.5LTC", "50USDT", "FILLED"));
  assert.deepEqual(row?.date, DATE);
  assert.deepEqual(row?.executed, { value: 0.5, asset: "LTC" });
});

test("spot: keeps partial executions and ignores untouched orders", () => {
  const rows = spot(
    spotLine("LTCUSDT", "0.5LTC", "50USDT", "CANCELED"),
    spotLine("LTCUSDT", "0LTC", "0USDT", "CANCELED"),
  );
  assert.equal(rows.length, 1);
});

test("spot: handles assets starting with a digit and thousands separators", () => {
  const [row] = spot(spotLine("1INCHUSDT", "1,0001INCH", "2,500.5USDT", "FILLED"));
  assert.deepEqual(row?.executed, { value: 1000, asset: "1INCH" });
  assert.equal(row?.total.value, 2500.5);
});

const FRENCH_SPOT =
  "\uFEFFDurée,Numéro de commande,Paire,Type¹,Côté,Prix de l'ordre,Montant de la commande,Durée,Exécuté²,Prix moyen,Trading total³,Statut\n" +
  "2024-01-30 11:00:00,1,LTCUSDT,Limit,BUY,1,0.5LTC,2024-01-31 13:00:00,0.5LTC,1,50USDT,FILLED\n";

test("spot: the French export equals the English one, zone from file name", () => {
  assert.deepEqual(
    parseOrderSpot(FRENCH_SPOT, "ordres(UTC+1)-part1.csv"),
    spot(spotLine("LTCUSDT", "0.5LTC", "50USDT", "FILLED")),
  );
  assert.throws(() => parseOrderSpot(FRENCH_SPOT, "ordres.csv"), /time zone/);
});

test("spot: an order open in an old export is completed by a newer one", () => {
  const open = spot(spotLine("LTCUSDT", "0LTC", "0USDT", "NEW"));
  const partial = spot(spotLine("LTCUSDT", "0.2LTC", "20USDT", "PARTIALLY_FILLED"));
  const filled = spot(spotLine("LTCUSDT", "0.5LTC", "50USDT", "FILLED"));
  assert.deepEqual(latestOrders([...open, ...filled, ...partial, ...filled]), filled);
});

test("an unknown status is an error that names the file and line", () => {
  assert.throws(
    () => spot("", spotLine("LTCUSDT", "1LTC", "1USDT", "WEIRD")),
    /spot\.csv:3: Unknown order status: "WEIRD"/,
  );
});

test("a missing column is an error", () => {
  assert.throws(
    () => parseConvert("Date,Sell\n2024-01-31 12:00:00,1 BTC", "c.csv"),
    /Missing column "Status"/,
  );
});

test("deposits: net of fees, honouring the offset in the header", () => {
  const rows = parseDepositFiat(
    "Date(UTC+1),Method,Deposit Amount,Receive Amount,Fee,Status,Transaction ID\n" +
      "2024-01-31 13:00:00,Card,100.00 EUR,98.00 EUR,2.00 EUR,Successful,T1\n" +
      "2024-01-31 13:00:00,Card,100.00 EUR,98.00 EUR,2.00 EUR,Failed,T2\n",
    "d.csv",
  );
  assert.deepEqual(rows, [{ date: DATE, value: 98, transactionId: "T1" }]);
});

test("card purchases: refuses a crypto that is not cash-like", () => {
  assert.throws(
    () =>
      parseBuyCrypto(
        "Date(UTC+1),Method,Spend Amount,Receive Amount,Fee,Price,Status,Transaction ID\n" +
          "2024-01-31 13:00:00,Card,100 EUR,0.01 BTC,2 EUR,1,Successful,T1",
        "b.csv",
      ),
    /not supported/,
  );
});

test("default file: accepts account types and refuses unknown ones", () => {
  const header = config.csvHeader.join(",");
  const parse = (type: string) =>
    parseDefault(`${header}\n2024-01-31T12:00,${type},"1,5",EUR,,,,,,,,,,,`, "x.csv");
  assert.equal(parse("Dépôt")[0]?.type, "Dépôt");
  assert.throws(() => parse("Depot"), /Unknown transaction type/);
});

test("merge: drops overlaps between files, keeps repeats within one", () => {
  const a = { id: "a" };
  const b = { id: "b" };
  assert.deepEqual(mergeFiles([[a, a, b], [b, a]]), [a, a, b]);
});

test("output: sorted, in UTC, without blank lines", () => {
  const later = new Date(DATE.getTime() + 1000);
  const csv = toCsv([
    accountRow(later, "Dépôt", 1.5, "b"),
    accountRow(DATE, "Dépôt", 2, "a"),
  ]);
  const lines = csv.split("\n");
  assert.equal(lines.length, 4);
  assert.match(lines[1]!, /^2024-01-31 12:00:00,Dépôt,2,EUR,.*,a$/);
  assert.match(lines[2]!, /^2024-01-31 12:00:01,Dépôt,"1,5",EUR,.*,b$/);
});

test("numbers and dates", () => {
  assert.equal(formatNumber(0.0000001), "0,0000001");
  assert.equal(formatNumber(100), "100");
  assert.throws(() => parseDate("31/01/2024"), /Invalid date/);
});
