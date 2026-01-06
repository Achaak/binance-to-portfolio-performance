export class FileNotFoundError extends Error {
  constructor(filePath: string) {
    super(`File not found: ${filePath}`);
    this.name = "FileNotFoundError";
  }
}

export class InvalidCsvFormatError extends Error {
  constructor(line: string, lineNumber?: number) {
    const lineInfo = lineNumber ? ` (line ${lineNumber})` : "";
    super(`Invalid CSV line format${lineInfo}: ${line.substring(0, 100)}`);
    this.name = "InvalidCsvFormatError";
  }
}
