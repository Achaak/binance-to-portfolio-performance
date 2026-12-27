import type { Amount } from "./types.js";

export function escapeCsvField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replaceAll('"', '""')}"`;
  }
  return field;
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  let i = 0;
  while (i < line.length) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 2; // Skip both quotes
      } else {
        inQuotes = !inQuotes;
        i++;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
      i++;
    } else {
      current += char;
      i++;
    }
  }

  result.push(current.trim());
  return result;
}

/** Parses "2024-01-31 12:00:00" or "2024-01-31T12:00" at the given UTC offset. */
export function parseDate(text: string, offsetHours = 0): Date {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(text);
  if (!match) {
    throw new Error(`Invalid date: "${text}"`);
  }
  const [year, month, day, hours, minutes, seconds] = match
    .slice(1)
    .map((part) => Number(part ?? 0)) as [
    number, number, number, number, number, number,
  ];
  return new Date(
    Date.UTC(year, month - 1, day, hours, minutes, seconds) -
      offsetHours * 3_600_000,
  );
}

export function parseNumber(text: string): number {
  const cleaned = text.replaceAll(",", "");
  const value = Number(cleaned);
  if (cleaned === "" || !Number.isFinite(value)) {
    throw new Error(`Invalid number: "${text}"`);
  }
  return value;
}

/** Parses "0.337LTC" or "59.99 USDT". */
export function parseAmount(text: string): Amount {
  const match = /^([\d.,]+)\s*(\S+)$/.exec(text);
  if (!match) {
    throw new Error(`Invalid amount: "${text}"`);
  }
  return { value: parseNumber(match[1]!), asset: match[2]! };
}

export function oneOf<T extends string>(
  value: string,
  allowed: readonly T[],
  label: string,
): T {
  if (!allowed.includes(value as T)) {
    throw new Error(`Unknown ${label}: "${value}"`);
  }
  return value as T;
}

/** French decimal format, never in exponent notation. */
export function formatNumber(value: number): string {
  return value
    .toFixed(8)
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}
