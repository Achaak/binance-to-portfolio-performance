import type { DepositFiatRowStatus } from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getDepositFiatRowStatus(
  statusStr?: string
): DepositFiatRowStatus {
  if (
    statusStr === "Successful" ||
    statusStr === "Pending" ||
    statusStr === "Failed" ||
    statusStr === "Expired"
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

export function isValidDate(dateStr: string): boolean {
  const date = new Date(dateStr);
  return !Number.isNaN(date.getTime());
}

export function isValidNumber(numStr: string): boolean {
  const num = Number.parseFloat(numStr);
  return !Number.isNaN(num) && Number.isFinite(num);
}
