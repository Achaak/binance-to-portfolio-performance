import { resolve } from "node:path";
import { config } from "./config.js";
import { FileNotFoundError } from "./errors.js";
import { existsSync } from "node:fs";

export function sanitizeForLog(input: string): string {
  return input
    .replaceAll("\r", " ")
    .replaceAll("\n", " ")
    .substring(0, config.maxLogLength);
}

export function cleanCsvField(field: string | undefined): string {
  return field?.replaceAll('"', "") ?? "";
}

export function cleanCsvDateField(field: string | undefined): Date {
  return new Date(cleanCsvField(field));
}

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

export function validateFilePath(filePath: string): string {
  const resolvedPath = resolve(filePath);

  if (!existsSync(resolvedPath)) {
    throw new FileNotFoundError(filePath);
  }

  return resolvedPath;
}
