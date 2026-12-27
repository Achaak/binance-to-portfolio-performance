import { config } from "../config.js";
import type { CsvRow, Market, OrderFutureRow } from "../types.js";
import { accountRow } from "./account.js";

export interface RealizedPnl {
  date: Date;
  symbol: string;
  orderNo: string;
  direction: "LONG" | "SHORT";
  /** In the quote asset, before trading and funding fees. */
  pnl: number;
}

const EPSILON = 1e-9;

/**
 * Futures are contracts, not holdings: only the profit or loss realized when a
 * position is reduced matters. Positions are tracked at their average price.
 */
export function computeRealizedPnl(orders: OrderFutureRow[]): {
  realized: RealizedPnl[];
  openPositions: string[];
} {
  // Signed quantity: positive when long, negative when short.
  const positions = new Map<string, { quantity: number; price: number }>();
  const realized: RealizedPnl[] = [];

  const sorted = orders.toSorted((a, b) => a.date.getTime() - b.date.getTime());
  for (const order of sorted) {
    const key = `${order.symbol} ${order.positionSide}`;
    const position = positions.get(key) ?? { quantity: 0, price: 0 };
    positions.set(key, position);

    const change = order.executedAmount * (order.side === "BUY" ? 1 : -1);
    const isReducing = position.quantity * change < 0;

    if (isReducing) {
      const direction = Math.sign(position.quantity);
      const closed = Math.min(Math.abs(change), Math.abs(position.quantity));
      realized.push({
        date: order.date,
        symbol: order.symbol,
        orderNo: order.orderNo,
        direction: direction > 0 ? "LONG" : "SHORT",
        pnl: closed * (order.averagePrice - position.price) * direction,
      });
      if (Math.abs(change) > Math.abs(position.quantity) + EPSILON) {
        position.price = order.averagePrice; // Reversed: the rest is a new position
      }
    } else {
      const previous = Math.abs(position.quantity);
      const added = Math.abs(change);
      position.price =
        (position.price * previous + order.averagePrice * added) /
        (previous + added);
    }

    position.quantity += change;
    if (Math.abs(position.quantity) < EPSILON) {
      position.quantity = 0;
    }
  }

  return {
    realized,
    openPositions: [...positions]
      .filter(([, position]) => position.quantity !== 0)
      .map(([key]) => key),
  };
}

export async function orderFuturesToCsvRows(
  orders: OrderFutureRow[],
  market: Market,
): Promise<CsvRow[]> {
  const { realized, openPositions } = computeRealizedPnl(orders);
  if (openPositions.length > 0) {
    console.warn(
      `Futures positions still open, or missing exports: ${openPositions.join(", ")}`,
    );
  }

  const rows: CsvRow[] = [];
  for (const { date, symbol, orderNo, direction, pnl } of realized) {
    // Delivery contracts look like "BTCUSDT_210625".
    const pair = symbol.split("_")[0]!;
    if (!config.usdAssets.some((asset) => pair.endsWith(asset))) {
      throw new Error(`Unsupported futures contract: ${symbol}`);
    }

    const pnlInEur = pnl * (await market.usdEurRate(date));
    if (Math.abs(pnlInEur) < 0.005) {
      continue; // Portfolio Performance rejects zero amounts
    }
    rows.push(
      accountRow(
        date,
        pnlInEur > 0 ? "Intérêts" : "Frais d'Intérêts",
        Math.abs(pnlInEur),
        `Futures ${symbol} ${direction} - Order future No: ${orderNo}`,
      ),
    );
  }
  return rows;
}
