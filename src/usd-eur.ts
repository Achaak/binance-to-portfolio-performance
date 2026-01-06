import { readFileSync, existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

type ExchangeRateData = {
  date: string;
  rates: { EUR: number };
};

const CACHE_FILE = join(process.cwd(), "cache", "usd-eur-cache.json");

let memoryCache: Record<string, number> = {};

export async function getUsdEurRate(date: Date): Promise<number> {
  await loadCache();

  const dateKey = date.toISOString().substring(0, 10);
  if (memoryCache[dateKey]) {
    return memoryCache[dateKey];
  }

  const rate = await fetchUsdEurRate(dateKey);
  memoryCache[dateKey] = rate;
  await saveCache();

  return rate;
}

async function loadCache() {
  if (existsSync(CACHE_FILE)) {
    memoryCache = JSON.parse(readFileSync(CACHE_FILE, "utf8"));
  }
}

async function saveCache() {
  await writeFile(CACHE_FILE, JSON.stringify(memoryCache));
}

async function fetchUsdEurRate(date: string): Promise<number> {
  const res = await fetch(
    `https://api.frankfurter.app/${date}?from=USD&to=EUR`
  );

  if (!res.ok) {
    throw new Error(
      `Failed to fetch USD/EUR rate: ${res.status} ${res.statusText}`
    );
  }

  const data: ExchangeRateData = await res.json();
  return data.rates.EUR;
}
