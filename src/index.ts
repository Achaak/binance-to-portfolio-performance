import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { config } from "./config.js";
import { getCryptoPrice } from "./crypto/price.js";
import {
  latestOrders,
  parseBuyCrypto,
  parseConvert,
  parseDepositFiat,
  parseLedger,
  parseOrderFuture,
  parseOrderSpot,
} from "./csv/binance.js";
import { parseDefault } from "./csv/default.js";
import { readCsvDir } from "./csv/read.js";
import { writeResults } from "./csv/result.js";
import { fiatToCsvRow } from "./logical/account.js";
import { convertToCsvRows } from "./logical/convert-history.js";
import { orderFuturesToCsvRows } from "./logical/order-future-history.js";
import { orderSpotToCsvRows } from "./logical/order-spot-history.js";
import { ledgerToCsvRows } from "./logical/transaction-history.js";
import type { CsvRow, Market } from "./types.js";
import { getUsdEurRate } from "./usd-eur.js";

const market: Market = { usdEurRate: getUsdEurRate, usdPrice: getCryptoPrice };

async function main(): Promise<void> {
  const rows: CsvRow[] = [];

  if (existsSync(config.csvDefaultFilePath)) {
    const content = await readFile(config.csvDefaultFilePath, "utf8");
    rows.push(...parseDefault(content, config.csvDefaultFilePath));
  }

  const spot = latestOrders(
    await readCsvDir(config.csvOrderSpotHistoryDir, parseOrderSpot),
  );
  const converts = await readCsvDir(config.csvConvertHistoryDir, parseConvert);
  const futures = await readCsvDir(
    config.csvOrderFutureHistoryDir,
    parseOrderFuture,
  );
  const deposits = await readCsvDir(
    config.csvDepositFiatHistoryDir,
    parseDepositFiat,
  );
  const purchases = await readCsvDir(
    config.csvBuyCryptoHistoryDir,
    parseBuyCrypto,
  );

  const ledger = await readCsvDir(config.csvTransactionHistoryDir, parseLedger);

  // One at a time, to stay gentle with the public price APIs.
  for (const row of spot) {
    rows.push(...(await orderSpotToCsvRows(row, market)));
  }
  for (const row of converts) {
    rows.push(...(await convertToCsvRows(row, market)));
  }
  rows.push(...(await orderFuturesToCsvRows(futures, market)));
  rows.push(...[...deposits, ...purchases].map(fiatToCsvRow));

  rows.push(...(await ledgerToCsvRows(ledger, market)));

  // Written last, so that an error never leaves a partial result.
  await writeResults(rows);
}

try {
  await main();
} catch (error) {
  console.error(
    "Conversion failed, no result written:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
