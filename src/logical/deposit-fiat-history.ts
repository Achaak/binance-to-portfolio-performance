import { existsSync, readdirSync } from "node:fs";
import { config } from "../config.js";
import { FileNotFoundError } from "../errors.js";
import { join } from "node:path";
import type { CsvRow, DepositFiatRow } from "../types.js";
import { readDepositFiatHistoryFile } from "../csv/deposit-fiat-history.js";
import { appendCsvRows } from "../csv/result.js";

async function transformDepositFiatRowToCsvRow(
  row: DepositFiatRow
): Promise<CsvRow> {
  return {
    date: row.date,
    type: "Dépôt",
    value: (Number.parseFloat(row.depositAmount) - Number.parseFloat(row.fee))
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

async function readAndAppendDepositFiatHistoryFile(
  filePath: string
): Promise<void> {
  const orderRows = await readDepositFiatHistoryFile(filePath);
  const csvRows = await Promise.all(
    orderRows
      .filter((row) => row.status === "Successful")
      .map(transformDepositFiatRowToCsvRow)
  );

  appendCsvRows(csvRows);
}

export async function readDepositFiatHistoryFiles(): Promise<void> {
  if (!existsSync(config.csvDepositFiatHistoryDir)) {
    throw new FileNotFoundError(config.csvDepositFiatHistoryDir);
  }

  const files = readdirSync(config.csvDepositFiatHistoryDir).filter((f) =>
    f.endsWith(".csv")
  );

  if (files.length === 0) {
    console.warn(`No CSV files found in ${config.csvDepositFiatHistoryDir}`);
    return;
  }

  let processedFiles = 0;
  let failedFiles = 0;

  for (const file of files) {
    const filePath = join(config.csvDepositFiatHistoryDir, file);
    try {
      await readAndAppendDepositFiatHistoryFile(filePath);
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
