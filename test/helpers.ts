import type { Market } from "../src/types.js";

/** 1 USD = 0.5 EUR, and only the given USD prices are known. */
export const fakeMarket = (prices: Record<string, number> = {}): Market => ({
  usdEurRate: async () => 0.5,
  usdPrice: async (asset) => prices[asset] ?? null,
});

export const DATE = new Date("2024-01-31T12:00:00Z");
