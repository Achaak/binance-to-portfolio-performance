import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { FileNotFoundError } from "../errors.js";
import type { CsvRow, OrderSpotRow } from "../types.js";
import { getAssetName } from "../crypto/info.js";
import { getUsdEurRate } from "../usd-eur.js";
import { config } from "../config.js";
import { readOrderSpotHistoryFile } from "../csv/order-spot-history.js";
import { appendCsvRows } from "../csv/result.js";
import { getCryptoPrice } from "../crypto/price.js";

async function transformOrderSpotRowToCsvRow(
  row: OrderSpotRow
): Promise<CsvRow[]> {
  const assets: {
    from: string;
    to: string;
  } = {
    from: row.tradingTotal.replaceAll(/[0-9.,]/g, ""),
    to: row.orderAmount.replaceAll(/[0-9.,]/g, ""),
  };

  const exchangeRate = await getUsdEurRate(row.date);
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
      Number.parseFloat(row.tradingTotal) *
      exchangeRate *
      (type === "Achat" ? 1 : -1);
    const amount = Number.parseFloat(row.orderAmount);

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
        securityName: securityName[0] ?? assets.to,
        note: `Order No: ${row.orderNo}`,
      },
    ];
  } else if (eurAssets.includes(assets.from)) {
    const securityName = await getAssetName(assets.to);
    const amount = Number.parseFloat(row.orderAmount);

    return [
      {
        date: row.time,
        type,
        value: row.tradingTotal.replace(".", ","),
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
        securityName: securityName[0] ?? assets.to,
        note: `Order No: ${row.orderNo}`,
      },
    ];
  } else if (usdAssets.includes(assets.to)) {
    const securityName = await getAssetName(assets.from);
    const valueInEur = Number.parseFloat(row.orderAmount) * exchangeRate * -1;
    const amount = Number.parseFloat(row.tradingTotal);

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
        securityName: securityName[0] ?? assets.from,
        note: `Order No: ${row.orderNo}`,
      },
    ];
  } else if (eurAssets.includes(assets.to)) {
    const securityName = await getAssetName(assets.from);
    const valueInEur = Number.parseFloat(row.orderAmount) * -1;
    const amount = Number.parseFloat(row.tradingTotal);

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
        securityName: securityName[0] ?? assets.from,
        note: `Order No: ${row.orderNo}`,
      },
    ];
  } else {
    const securityNameFrom = await getAssetName(assets.from);
    const securityNameTo = await getAssetName(assets.to);

    const fromPrice = (await getCryptoPrice(assets.from, row.date)) ?? 0;
    const toPrice = (await getCryptoPrice(assets.to, row.date)) ?? 0;

    const fromAmount = Number.parseFloat(row.tradingTotal);
    const toAmount = Number.parseFloat(row.orderAmount);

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
        note: `Order No: ${row.orderNo} - Sale of the "from" currency`,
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
        note: `Order No: ${row.orderNo} - Purchase of the "to" currency`,
      },
    ];
  }
}

async function readAndAppendOrderSpotHistoryFile(
  filePath: string
): Promise<void> {
  const orderRows = await readOrderSpotHistoryFile(filePath);
  const csvRows = await Promise.all(
    orderRows
      .filter((row) => row.status === "FILLED")
      .map(transformOrderSpotRowToCsvRow)
  ).then((arrays) => arrays.flat());

  appendCsvRows(csvRows);
}

export async function readOrderSpotHistoryFiles(): Promise<void> {
  if (!existsSync(config.csvOrderSpotHistoryDir)) {
    throw new FileNotFoundError(config.csvOrderSpotHistoryDir);
  }

  const files = readdirSync(config.csvOrderSpotHistoryDir).filter((f) =>
    f.endsWith(".csv")
  );

  if (files.length === 0) {
    console.warn(`No CSV files found in ${config.csvOrderSpotHistoryDir}`);
    return;
  }

  let processedFiles = 0;
  let failedFiles = 0;

  for (const file of files) {
    const filePath = join(config.csvOrderSpotHistoryDir, file);
    try {
      await readAndAppendOrderSpotHistoryFile(filePath);
      processedFiles++;
    } catch (error) {
      console.error(
        `Failed to process file ${file}:`,
        error instanceof Error ? error.message : "Unknown error"
      );
      failedFiles++;
    }
  }

  console.log(
    `Processing completed: ${processedFiles} files processed successfully, ${failedFiles} failures`
  );
}
