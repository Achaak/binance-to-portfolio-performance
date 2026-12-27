import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Not "crypto-price-cache.json": that older cache holds next-day prices.
const CACHE_FILE = join(process.cwd(), "cache", "crypto-minute-price-cache.json");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

let memoryCache: Record<string, number> | null = null;

/**
 * USDT price of an asset at the minute of the trade, or else its first price
 * within `maxDelay`.
 */
export async function getCryptoPrice(
  asset: string,
  date: Date,
  maxDelay = HOUR,
): Promise<number | null> {
  memoryCache ??= existsSync(CACHE_FILE)
    ? (JSON.parse(await readFile(CACHE_FILE, "utf8")) as Record<string, number>)
    : {};

  const startTime = Math.floor(date.getTime() / MINUTE) * MINUTE;
  const cacheKey =
    `${asset}-${new Date(startTime).toISOString()}` +
    (maxDelay === HOUR ? "" : `+${maxDelay / HOUR}h`);
  const cached = memoryCache[cacheKey];
  if (cached !== undefined) {
    return cached;
  }

  const price = await fetchCryptoPrice(asset, startTime, maxDelay);
  if (price !== null) {
    memoryCache[cacheKey] = price;
    await writeFile(CACHE_FILE, JSON.stringify(memoryCache));
  }
  return price;
}

async function fetchCryptoPrice(
  asset: string,
  startTime: number,
  maxDelay: number,
): Promise<number | null> {
  // First candle from that minute on: by default, tolerates a short halt.
  const url = `https://api.binance.com/api/v3/klines?symbol=${asset}USDT&interval=1m&limit=1&startTime=${startTime}&endTime=${startTime + maxDelay - 1}`;
  const res = await fetch(url);
  if (res.status === 400) {
    return null; // Binance does not know this pair
  }
  if (!res.ok) {
    throw new Error(
      `Failed to fetch ${asset} price: ${res.status} ${res.statusText}`,
    );
  }

  const candles = (await res.json()) as [number, string, string, string, string][];
  return candles[0] ? Number(candles[0][4]) : null; // Close price
}
