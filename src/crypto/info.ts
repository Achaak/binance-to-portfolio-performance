import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

type Coin = {
  id: string;
  symbol: string;
  name: string;
};

type CacheData = {
  coins: Coin[];
  timestamp: number;
};

const CACHE_FILE = join(process.cwd(), "cache", "coins-info-cache.json");
const ONE_DAY = 24 * 60 * 60 * 1000;

let memoryCache: Coin[] | null = null;

export async function getAssetName(symbol: string) {
  const cache: CacheData = JSON.parse(await readFile(CACHE_FILE, "utf8"));

  return (
    cache.coins
      .filter((c) => c.symbol.toLowerCase() === symbol.toLowerCase())
      .sort((a, b) => a.id.length - b.id.length)
      .map((c) => c.name)[0] ?? symbol
  );
}

export async function getAssetsBySymbol(symbol: string) {
  if (!memoryCache) {
    await cacheCoins();
  }

  const lowerSymbol = symbol.toLowerCase();
  const coins = memoryCache!.map((c) => c.symbol.toLowerCase());

  let fromSymbol = symbol;
  let toSymbol = symbol;

  for (let i = lowerSymbol.length - 3; i >= 3; i--) {
    const prefix = lowerSymbol.slice(0, i);
    const suffix = lowerSymbol.slice(i);

    if (coins.includes(prefix) && coins.includes(suffix)) {
      fromSymbol = suffix;
      toSymbol = prefix;
      break;
    }
  }

  return { from: fromSymbol.toUpperCase(), to: toSymbol.toUpperCase() };
}

export async function cacheCoins() {
  if (existsSync(CACHE_FILE)) {
    console.log("Using cached coin data");
    const cache: CacheData = JSON.parse(await readFile(CACHE_FILE, "utf8"));
    if (Date.now() - cache.timestamp < ONE_DAY) {
      memoryCache = cache.coins;
    } else {
      memoryCache = await fetchCoins();
      await writeFile(
        CACHE_FILE,
        JSON.stringify({ coins: memoryCache, timestamp: Date.now() }),
      );
    }
  } else {
    console.log("Fetching coin data from API");
    memoryCache = await fetchCoins();
    await writeFile(
      CACHE_FILE,
      JSON.stringify({ coins: memoryCache, timestamp: Date.now() }),
    );
  }
}

async function fetchCoins(): Promise<Coin[]> {
  const res = await fetch("https://api.coingecko.com/api/v3/coins/list");
  if (!res.ok) {
    throw new Error(`Failed to fetch coins: ${res.status} ${res.statusText}`);
  }
  return await res.json();
}
