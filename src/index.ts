import { readBuyCryptoHistoryFiles } from "./logical/buy-crypto-history.js";
import { cacheCoins } from "./crypto/info.js";
import { appendCsvRows, generateCsvHeader } from "./csv/result.js";
import { readDepositFiatHistoryFiles } from "./logical/deposit-fiat-history.js";
import { readOrderSpotHistoryFiles } from "./logical/order-spot-history.js";
import { readOrderFutureHistoryFiles } from "./logical/order-future-history.js";
import { readConvertHistoryFiles } from "./logical/convert-history.js";
import { readDefaultFile } from "./csv/default.js";
import { config as appConfig } from "./config.js";
import { config } from "dotenv";

config({ path: [".env.local", ".env"] });

async function main(): Promise<void> {
  try {
    console.log("Caching cryptocurrency data...");
    await cacheCoins();

    console.log("Starting Binance to Portfolio Performance conversion...");

    await generateCsvHeader();

    const defaultRows = await readDefaultFile(appConfig.csvDefaultFilePath);
    await appendCsvRows(defaultRows);

    await readOrderSpotHistoryFiles();
    await readDepositFiatHistoryFiles();
    await readBuyCryptoHistoryFiles();
    await readOrderFutureHistoryFiles();
    await readConvertHistoryFiles();

    console.log("Conversion completed successfully!");
  } catch (error) {
    console.error(
      "Error during conversion:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exit(1);
  }
}

await main();
