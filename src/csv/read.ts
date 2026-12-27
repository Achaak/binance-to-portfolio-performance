import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { FileNotFoundError, InvalidCsvFormatError } from "../errors.js";
import { parseCsvLine, parseDate } from "../utils.js";

export interface CsvRecord {
  /** Raw value of a column; throws when the column does not exist. */
  get(column: string): string;
  /** Date column, honouring the offset in headers such as "Date(UTC+1)". */
  date(column: string): Date;
}

/**
 * Parses CSV text and maps every record. Errors name the file and line.
 * `map` returns null to ignore a record.
 */
export function parseCsv<T>(
  content: string,
  filePath: string,
  map: (record: CsvRecord) => T | null,
): T[] {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = parseCsvLine(lines[0] ?? "");
  const result: T[] = [];

  // "Date" matches "Date", "Date(UTC)" and "Date(UTC+1)".
  const findColumn = (column: string): number => {
    const index = header.findIndex(
      (name) => name.replace(/\(UTC[^)]*\)$/, "") === column,
    );
    if (index === -1) {
      throw new Error(`Missing column "${column}"`);
    }
    return index;
  };

  lines.forEach((line, lineIndex) => {
    if (lineIndex === 0 || !line.trim()) {
      return;
    }
    try {
      const parts = parseCsvLine(line);
      if (parts.length !== header.length) {
        throw new Error(
          `Expected ${header.length} columns, found ${parts.length}`,
        );
      }
      const get = (column: string) => parts[findColumn(column)]!;
      const mapped = map({
        get,
        date: (column) => {
          const offset = /\(UTC([+-]\d+)\)$/.exec(header[findColumn(column)]!);
          return parseDate(get(column), offset ? Number(offset[1]) : 0);
        },
      });
      if (mapped !== null) {
        result.push(mapped);
      }
    } catch (error) {
      throw new InvalidCsvFormatError(
        error instanceof Error ? error.message : String(error),
        filePath,
        lineIndex + 1,
      );
    }
  });

  return result;
}

/**
 * Merges exports whose periods may overlap. A row present in several files is
 * kept once, but rows repeated inside a single file are genuine and all kept.
 */
export function mergeFiles<T>(files: T[][]): T[] {
  const kept = new Map<string, number>();
  const result: T[] = [];

  for (const rows of files) {
    const seen = new Map<string, number>();
    for (const row of rows) {
      const key = JSON.stringify(row);
      const count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      if (count > (kept.get(key) ?? 0)) {
        kept.set(key, count);
        result.push(row);
      }
    }
  }

  return result;
}

export async function readCsvDir<T>(
  dir: string,
  parse: (content: string, filePath: string) => T[],
): Promise<T[]> {
  if (!existsSync(dir)) {
    throw new FileNotFoundError(dir);
  }

  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".csv"))
    .sort();
  const rows = mergeFiles(
    await Promise.all(
      files.map(async (file) => {
        const filePath = join(dir, file);
        return parse(await readFile(filePath, "utf8"), filePath);
      }),
    ),
  );
  console.log(`${dir}: ${rows.length} rows from ${files.length} files`);
  return rows;
}
