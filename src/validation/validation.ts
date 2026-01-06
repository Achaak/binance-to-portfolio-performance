export function isValidDate(dateStr: string): boolean {
  const date = new Date(dateStr);
  return !Number.isNaN(date.getTime());
}

export function isValidNumber(numStr: string): boolean {
  const num = Number.parseFloat(numStr);
  return !Number.isNaN(num) && Number.isFinite(num);
}
