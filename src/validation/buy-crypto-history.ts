import type { BuyCryptoRowStatus } from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getBuyCryptoRowStatus(statusStr?: string): BuyCryptoRowStatus {
  if (
    statusStr === "Successful" ||
    statusStr === "Pending" ||
    statusStr === "Failed"
  ) {
    return statusStr;
  }

  console.warn(
    `Unknown order status: ${sanitizeForLog(
      statusStr || "undefined"
    )}, using 'Failed' as default`
  );
  return "Failed";
}
