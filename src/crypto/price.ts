import { readFileSync, existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const CACHE_FILE = join(process.cwd(), "cache", "crypto-price-cache.json");

let memoryCache: Record<string, number> = {};

export async function getCryptoPrice(
  coinId: string,
  date: Date
): Promise<number | null> {
  await loadCache();

  const cacheKey = `${coinId}-${date.toISOString()}`;
  if (memoryCache[cacheKey]) {
    return memoryCache[cacheKey];
  }

  const price = await fetchCryptoPrice(coinId, date);
  if (price !== null) {
    memoryCache[cacheKey] = price;
    await saveCache();
  }

  return price;
}

async function loadCache() {
  if (existsSync(CACHE_FILE)) {
    memoryCache = JSON.parse(readFileSync(CACHE_FILE, "utf8"));
  }
}

async function saveCache() {
  await writeFile(CACHE_FILE, JSON.stringify(memoryCache));
}

async function fetchCryptoPrice(
  coinId: string,
  date: Date
): Promise<number | null> {
  const startTime = date.getTime();
  const endTime = startTime + 24 * 60 * 60 * 1000 - 1;

  const symbol = coinId.toUpperCase() + "USDT";
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1d&startTime=${startTime}&endTime=${endTime}`;

  console.log(url);
  const res = await fetch(url);
  if (!res.ok) {
    console.error(
      `Failed to fetch price for ${coinId} on ${date}: ${res.status} ${res.statusText}`
    );
    return null;
  }

  const data = await res.json();
  if (data.length === 0) {
    console.error(`No price data found for ${coinId} on ${date}`);
    return null;
  }

  const price = Number.parseFloat(data[0][4]); // Closing price is at index 4
  return price;
}
