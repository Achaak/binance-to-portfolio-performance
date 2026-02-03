import type { ConvertRowStatus, ConvertRowType } from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getConvertRowStatus(statusStr?: string): ConvertRowStatus {
  if (statusStr === "Successful") {
    return statusStr;
  }

  console.warn(
    `Unknown order status: ${sanitizeForLog(
      statusStr || "undefined"
    )}, using 'Successful' as default`
  );
  return "Successful";
}

export function getConvertRowType(typeStr?: string): ConvertRowType {
  if (typeStr === "Instant") {
    return typeStr;
  }

  console.warn(
    `Unknown convert type: ${sanitizeForLog(
      typeStr || "undefined"
    )}, using 'Instant' as default`
  );
  return "Instant";
}
