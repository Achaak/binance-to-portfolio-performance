import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { FileNotFoundError } from "../errors.js";
import type { CsvRow, OrderFutureRow } from "../types.js";
import { getAssetName, getAssetsBySymbol } from "../crypto/info.js";
import { getUsdEurRate } from "../usd-eur.js";
import { config } from "../config.js";
import { readOrderFutureHistoryFile } from "../csv/order-future-history.js";
import { appendCsvRows } from "../csv/result.js";
import { getCryptoPrice } from "../crypto/price.js";

async function transformOrderFutureRowToCsvRow(
  row: OrderFutureRow,
): Promise<CsvRow[]> {
  const assets = await getAssetsBySymbol(row.symbol);

  const exchangeRate = await getUsdEurRate(row.time);
  const type = row.side === "BUY" ? "Achat" : "Vente";

  const usdAssets = config.usdAssets;
  const eurAssets = config.eurAssets;

  if (
    (usdAssets.includes(assets.to) && eurAssets.includes(assets.from)) ||
    (eurAssets.includes(assets.to) && usdAssets.includes(assets.from)) ||
    (usdAssets.includes(assets.to) && usdAssets.includes(assets.from)) ||
    (eurAssets.includes(assets.to) && eurAssets.includes(assets.from))
  ) {
    return [];
  } else if (usdAssets.includes(assets.from)) {
    const securityName = await getAssetName(assets.to);
    const valueInEur =
      Number.parseFloat(row.averagePrice) *
      exchangeRate *
      (type === "Achat" ? 1 : -1);
    const amount = Number.parseFloat(row.executedAmount);

    return [
      {
        date: row.time,
        type,
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.to,
        securityName,
        note: `Order future No: ${row.orderNo}`,
      },
    ];
  } else if (eurAssets.includes(assets.from)) {
    const securityName = await getAssetName(assets.to);
    const amount = Number.parseFloat(row.executedAmount);
    const value = Number.parseFloat(row.averagePrice);

    return [
      {
        date: row.time,
        type,
        value: value.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "EUR",
        exchangeRate: "1",
        fees: "0",
        taxes: "0",
        shares: amount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.to,
        securityName,
        note: `Order future No: ${row.orderNo}`,
      },
    ];
  } else if (usdAssets.includes(assets.to)) {
    const securityName = await getAssetName(assets.from);
    const valueInEur =
      Number.parseFloat(row.executedAmount) * exchangeRate * -1;
    const amount = Number.parseFloat(row.averagePrice);

    return [
      {
        date: row.time,
        type,
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.from,
        securityName,
        note: `Order future No: ${row.orderNo}`,
      },
    ];
  } else if (eurAssets.includes(assets.to)) {
    const securityName = await getAssetName(assets.from);
    const valueInEur = Number.parseFloat(row.executedAmount) * -1;
    const amount = Number.parseFloat(row.averagePrice);

    return [
      {
        date: row.time,
        type,
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.from,
        securityName,
        note: `Order future No: ${row.orderNo}`,
      },
    ];
  } else {
    const securityNameFrom = await getAssetName(assets.from);
    const securityNameTo = await getAssetName(assets.to);

    const fromPrice = (await getCryptoPrice(assets.from, row.time)) ?? 0;
    const toPrice = (await getCryptoPrice(assets.to, row.time)) ?? 0;

    const fromAmount = Number.parseFloat(row.averagePrice);
    const toAmount = Number.parseFloat(row.executedAmount);

    const fromPriceTotal = fromPrice * fromAmount;
    const toPriceTotal = toPrice * toAmount;

    const fromValueInEur =
      fromPriceTotal * exchangeRate * (type === "Achat" ? 1 : -1);
    const toValueInEur =
      toPriceTotal * exchangeRate * (type === "Achat" ? 1 : -1);

    // Sale of the "from" currency
    return [
      {
        date: row.time,
        type: "Vente",
        value: fromValueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: fromAmount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.from,
        securityName: securityNameFrom[0] ?? assets.from,
        note: `Order future No: ${row.orderNo} - Sale of the "from" currency`,
      },

      // Purchase of the "to" currency
      {
        date: row.time,
        type: "Achat",
        value: toValueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: toAmount.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.to,
        securityName: securityNameTo[0] ?? assets.to,
        note: `Order future No: ${row.orderNo} - Purchase of the "to" currency`,
      },
    ];
  }
}

async function readAndAppendOrderFutureHistoryFile(
  filePath: string,
): Promise<void> {
  const orderRows = await readOrderFutureHistoryFile(filePath);
  const csvRows = await Promise.all(
    orderRows
      .filter((row) => row.status === "FILLED")
      .map(transformOrderFutureRowToCsvRow),
  ).then((arrays) => arrays.flat());

  appendCsvRows(csvRows);
}

export async function readOrderFutureHistoryFiles(): Promise<void> {
  if (!existsSync(config.csvOrderFutureHistoryDir)) {
    throw new FileNotFoundError(config.csvOrderFutureHistoryDir);
  }

  const files = readdirSync(config.csvOrderFutureHistoryDir).filter((f) =>
    f.endsWith(".csv"),
  );

  if (files.length === 0) {
    console.warn(`No CSV files found in ${config.csvOrderFutureHistoryDir}`);
    return;
  }

  let processedFiles = 0;
  let failedFiles = 0;

  for (const file of files) {
    const filePath = join(config.csvOrderFutureHistoryDir, file);
    try {
      await readAndAppendOrderFutureHistoryFile(filePath);
      processedFiles++;
    } catch (error) {
      console.error(
        `Failed to process file ${file}:`,
        error instanceof Error ? error.message : "Unknown error",
      );
      failedFiles++;
    }
  }

  console.log(
    `Processing completed: ${processedFiles} files processed successfully, ${failedFiles} failures`,
  );
}
