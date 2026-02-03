import type {
  OrderFutureRowStatus,
  OrderFutureRowPositionSide,
  OrderFutureRowType,
} from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getOrderFutureRowStatus(
  statusStr?: string
): OrderFutureRowStatus {
  if (
    statusStr === "FILLED" ||
    statusStr === "CANCELED" ||
    statusStr === "EXPIRED"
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

export function getOrderFutureRowPositionSide(
  positionSideStr?: string
): OrderFutureRowPositionSide {
  if (positionSideStr === "BOTH" || positionSideStr === "LONG") {
    return positionSideStr;
  }

  console.warn(
    `Unknown position side: ${sanitizeForLog(
      positionSideStr || "undefined"
    )}, using 'BOTH' as default`
  );
  return "BOTH";
}

export function getOrderFutureRowType(typeStr?: string): OrderFutureRowType {
  if (
    typeStr === "LIMIT" ||
    typeStr === "MARKET" ||
    typeStr === "STOP_MARKET" ||
    typeStr === "STOP"
  ) {
    return typeStr;
  }

  console.warn(
    `Unknown order type: ${sanitizeForLog(
      typeStr || "undefined"
    )}, using 'LIMIT' as default`
  );
  return "LIMIT";
}
