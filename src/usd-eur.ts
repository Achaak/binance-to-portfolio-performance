import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

type ExchangeRateData = {
  date: string;
  rates: { EUR: number };
};

const CACHE_FILE = join(process.cwd(), "cache", "usd-eur-cache.json");

let memoryCache: Record<string, number> | null = null;

export async function getUsdEurRate(date: Date): Promise<number> {
  memoryCache ??= await loadCache();

  const dateKey = date.toISOString().substring(0, 10);
  if (memoryCache[dateKey]) {
    return memoryCache[dateKey];
  }

  const rate = await fetchUsdEurRate(dateKey);
  memoryCache[dateKey] = rate;
  await saveCache();

  return rate;
}

async function loadCache(): Promise<Record<string, number>> {
  return existsSync(CACHE_FILE)
    ? JSON.parse(await readFile(CACHE_FILE, "utf8"))
    : {};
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

  const data = (await res.json()) as ExchangeRateData;
  return data.rates.EUR;
}
