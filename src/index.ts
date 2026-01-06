import { readBuyCryptoHistoryFiles } from "./logical/buy-crypto-history.js";
import { cacheCoins } from "./crypto/info.js";
import { generateCsvHeader } from "./csv/result.js";
import { readDepositFiatHistoryFiles } from "./logical/deposit-fiat-history.js";
import { readOrderSpotHistoryFiles } from "./logical/order-spot-history.js";
import { config } from "dotenv";

config({ path: [".env.local", ".env"] });

async function main(): Promise<void> {
  try {
    console.log("Caching cryptocurrency data...");
    await cacheCoins();

    console.log(
      "Starting Binance to Portfolio Performance conversion..."
    );

    generateCsvHeader();
    await readOrderSpotHistoryFiles();
    await readDepositFiatHistoryFiles();
    await readBuyCryptoHistoryFiles();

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
