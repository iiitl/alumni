/** A value for one CSV cell; `null` and `undefined` become an empty cell. */
export type CsvCell = string | number | null | undefined;

/**
 * One CSV cell. Quoted when it holds a comma, quote or line break. Text that
 * starts like a formula (=, +, -, @, tab, carriage return) gets a leading
 * apostrophe, so a spreadsheet shows it instead of running it.
 */
export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Rows as CSV text, lines ending in CRLF, with a byte order mark so Excel
 * reads it as UTF-8 (names and the ₹ sign).
 */
export function toCsv(rows: CsvCell[][]): string {
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
