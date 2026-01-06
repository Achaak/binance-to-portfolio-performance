import type {
  OrderSpotRowType,
  OrderSpotRowSide,
  OrderSpotRowStatus,
} from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getOrderSpotRowType(typeStr?: string): OrderSpotRowType {
  if (typeStr === "Limit" || typeStr === "Market" || typeStr === "Stop-Limit") {
    return typeStr;
  }

  console.warn(
    `Unknown order type: ${sanitizeForLog(
      typeStr || "undefined"
    )}, using 'Market' as default`
  );
  return "Market";
}

export function getOrderSpotRowSide(sideStr?: string): OrderSpotRowSide {
  if (sideStr === "BUY" || sideStr === "SELL") {
    return sideStr;
  }

  console.warn(
    `Unknown order side: ${sanitizeForLog(
      sideStr || "undefined"
    )}, using 'BUY' as default`
  );
  return "BUY";
}

export function getOrderSpotRowStatus(statusStr?: string): OrderSpotRowStatus {
  if (
    statusStr === "FILLED" ||
    statusStr === "CANCELED" ||
    statusStr === "NEW"
  ) {
    return statusStr;
  }

  console.warn(
    `Unknown order status: ${sanitizeForLog(
      statusStr || "undefined"
    )}, using 'FILLED' as default`
  );
  return "FILLED";
}
