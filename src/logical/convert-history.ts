import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { FileNotFoundError } from "../errors.js";
import type { CsvRow, ConvertRow } from "../types.js";
import { getAssetName } from "../crypto/info.js";
import { getUsdEurRate } from "../usd-eur.js";
import { config } from "../config.js";
import { readConvertHistoryFile } from "../csv/convert-history.js";
import { appendCsvRows } from "../csv/result.js";
import { getCryptoPrice } from "../crypto/price.js";

async function transformConvertRowToCsvRow(row: ConvertRow): Promise<CsvRow[]> {
  const assets: {
    from: string;
    to: string;
  } = {
    from: row.sell.replaceAll(/[0-9.,\s]/g, ""),
    to: row.buy.replaceAll(/[0-9.,\s]/g, ""),
  };

  const usdAssets = config.usdAssets;
  const eurAssets = config.eurAssets;

  // console.log("Transforming convert row:", row);
  if (
    (usdAssets.includes(assets.to) && eurAssets.includes(assets.from)) ||
    (eurAssets.includes(assets.to) && usdAssets.includes(assets.from)) ||
    (usdAssets.includes(assets.to) && usdAssets.includes(assets.from)) ||
    (eurAssets.includes(assets.to) && eurAssets.includes(assets.from))
  ) {
    return [];
  } else if (usdAssets.includes(assets.from)) {
    const exchangeRate = await getUsdEurRate(row.date);
    const securityName = await getAssetName(assets.to);
    const amountBuy = Number.parseFloat(row.buy);
    const amountSell = Number.parseFloat(row.sell);
    const valueInEur = amountSell * exchangeRate;

    return [
      {
        date: row.date,
        type: "Achat",
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amountBuy.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.to,
        securityName: securityName[0] ?? assets.to,
        note: `Converted from ${assets.from} to ${assets.to}`,
      },
    ];
  } else if (eurAssets.includes(assets.from)) {
    const exchangeRate = await getUsdEurRate(row.date);
    const securityName = await getAssetName(assets.to);
    const amountBuy = Number.parseFloat(row.buy);
    const amountSell = Number.parseFloat(row.sell);
    const valueInEur = amountSell;

    return [
      {
        date: row.date,
        type: "Achat",
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amountBuy.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.to,
        securityName: securityName[0] ?? assets.to,
        note: `Converted from ${assets.from} to ${assets.to}`,
      },
    ];
  } else if (usdAssets.includes(assets.to)) {
    const exchangeRate = await getUsdEurRate(row.date);
    const securityName = await getAssetName(assets.from);
    const amountBuy = Number.parseFloat(row.buy);
    const amountSell = Number.parseFloat(row.sell);
    const valueInEur = amountBuy * exchangeRate * -1;

    return [
      {
        date: row.date,
        type: "Vente",
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amountSell.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.from,
        securityName: securityName[0] ?? assets.from,
        note: `Converted from ${assets.from} to ${assets.to}`,
      },
    ];
  } else if (eurAssets.includes(assets.to)) {
    const exchangeRate = await getUsdEurRate(row.date);
    const securityName = await getAssetName(assets.from);
    const amountBuy = Number.parseFloat(row.buy);
    const amountSell = Number.parseFloat(row.sell);
    const valueInEur = amountBuy * -1;

    return [
      {
        date: row.date,
        type: "Vente",
        value: valueInEur.toString().replace(".", ","),
        currency: "EUR",
        grossAmount: "",
        grossAmountInCurrency: "USD",
        exchangeRate: exchangeRate.toString().replace(".", ","),
        fees: "0",
        taxes: "0",
        shares: amountSell.toString().replace(".", ","),
        isin: "",
        wkn: "",
        symbol: assets.from,
        securityName: securityName[0] ?? assets.from,
        note: `Converted from ${assets.from} to ${assets.to}`,
      },
    ];
  } else {
    const exchangeRate = await getUsdEurRate(row.date);

    const securityNameFrom = await getAssetName(assets.from);
    const securityNameTo = await getAssetName(assets.to);

    const fromPrice = (await getCryptoPrice(assets.from, row.date)) ?? 0;
    const toPrice = (await getCryptoPrice(assets.to, row.date)) ?? 0;

    const fromAmount = Number.parseFloat(row.sell);
    const toAmount = Number.parseFloat(row.buy);

    const fromPriceTotal = fromPrice * fromAmount;
    const toPriceTotal = toPrice * toAmount;

    const fromValueInEur = fromPriceTotal * exchangeRate * -1;
    const toValueInEur = toPriceTotal * exchangeRate;

    return [
      {
        date: row.date,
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
        note: `Converted from ${assets.from} to ${assets.to} - Sale part`,
      },

      // Purchase of the "to" currency
      {
        date: row.date,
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
        note: `Converted from ${assets.from} to ${assets.to} - Purchase part`,
      },
    ];
  }
}

async function readAndAppendConvertHistoryFile(
  filePath: string
): Promise<void> {
  const orderRows = await readConvertHistoryFile(filePath);
  const csvRows = await Promise.all(
    orderRows
      .filter((row) => row.status === "Successful")
      .map(transformConvertRowToCsvRow)
  ).then((arrays) => arrays.flat());

  appendCsvRows(csvRows);
}

export async function readConvertHistoryFiles(): Promise<void> {
  if (!existsSync(config.csvConvertHistoryDir)) {
    throw new FileNotFoundError(config.csvConvertHistoryDir);
  }

  const files = readdirSync(config.csvConvertHistoryDir).filter((f) =>
    f.endsWith(".csv")
  );

  if (files.length === 0) {
    console.warn(`No CSV files found in ${config.csvConvertHistoryDir}`);
    return;
  }

  let processedFiles = 0;
  let failedFiles = 0;

  for (const file of files) {
    const filePath = join(config.csvConvertHistoryDir, file);
    try {
      await readAndAppendConvertHistoryFile(filePath);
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
