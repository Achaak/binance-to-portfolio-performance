import type { CsvRowType } from "../types.js";
import { sanitizeForLog } from "../utils.js";

export function getDefaultRowType(typeStr?: string): CsvRowType {
  if (
    typeStr === "Achat" ||
    typeStr === "Vente" ||
    typeStr === "Distribution (Entrante)" ||
    typeStr === "Distribution (Sortante)"
  ) {
    return typeStr;
  }

  console.warn(
    `Unknown row type: ${sanitizeForLog(
      typeStr || "undefined"
    )}, using 'Achat' as default`
  );
  return "Achat";
}
