export class FileNotFoundError extends Error {
  constructor(filePath: string) {
    super(`File not found: ${filePath}`);
    this.name = "FileNotFoundError";
  }
}

export class InvalidCsvFormatError extends Error {
  constructor(message: string, filePath: string, lineNumber?: number) {
    super(`${filePath}${lineNumber ? `:${lineNumber}` : ""}: ${message}`);
    this.name = "InvalidCsvFormatError";
  }
}
