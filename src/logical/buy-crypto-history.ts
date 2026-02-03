import { existsSync, readdirSync } from "node:fs";
import { config } from "../config.js";
import { FileNotFoundError } from "../errors.js";
import { join } from "node:path";
import { appendCsvRows } from "../csv/result.js";
import type { CsvRow, BuyCryptoRow } from "../types.js";
import { readBuyCryptoHistoryFile } from "../csv/buy-crypto-history.js";

async function transformBuyCryptoRowToCsvRow(
  row: BuyCryptoRow
): Promise<CsvRow> {
  return {
    date: row.date,
    type: "Dépôt",
    value: (Number.parseFloat(row.spendAmount) - Number.parseFloat(row.fee))
      .toString()
      .replace(".", ","),
    currency: "EUR",
    grossAmount: "",
    grossAmountInCurrency: "",
    exchangeRate: "",
    fees: "",
    taxes: "",
    shares: "",
    isin: "",
    wkn: "",
    symbol: "",
    securityName: "",
    note: `Transaction No: ${row.transactionId}`,
  };
}

async function readAndAppendBuyCryptoHistoryFile(
  filePath: string
): Promise<void> {
  const orderRows = await readBuyCryptoHistoryFile(filePath);
  const csvRows = await Promise.all(
    orderRows
      .filter((row) => row.status === "Successful")
      .map(transformBuyCryptoRowToCsvRow)
  );

  appendCsvRows(csvRows);
}

export async function readBuyCryptoHistoryFiles(): Promise<void> {
  if (!existsSync(config.csvBuyCryptoHistoryDir)) {
    throw new FileNotFoundError(config.csvBuyCryptoHistoryDir);
  }

  const files = readdirSync(config.csvBuyCryptoHistoryDir).filter((f) =>
    f.endsWith(".csv")
  );

  if (files.length === 0) {
    console.warn(`No CSV files found in ${config.csvBuyCryptoHistoryDir}`);
    return;
  }

  let processedFiles = 0;
  let failedFiles = 0;

  for (const file of files) {
    const filePath = join(config.csvBuyCryptoHistoryDir, file);
    try {
      await readAndAppendBuyCryptoHistoryFile(filePath);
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
