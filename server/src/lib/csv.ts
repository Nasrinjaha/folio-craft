// CSV for downloads (docs/security.md#escaping-user-generated-content). RFC 4180 quoting, plus
// formula safety: a spreadsheet must never run a stored value as a formula.

const BOM = '\uFEFF';
const NEEDS_QUOTES = /[",\r\n]/;
// = + - @ start a formula in Excel, LibreOffice and Google Sheets; tab and CR can hide one.
const FORMULA_START = /^[=+\-@\t\r]/;

export type CsvValue = string | number | boolean | null;

function cell(value: CsvValue): string {
  let text = value === null ? '' : String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * A CSV document: a header row, then one row per entry, CRLF line ends. Starts with a UTF-8 byte
 * order mark so Excel reads non-ASCII text correctly.
 */
export function toCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  const lines = [header, ...rows].map((row) => row.map(cell).join(','));
  return `${BOM}${lines.join('\r\n')}\r\n`;
}
