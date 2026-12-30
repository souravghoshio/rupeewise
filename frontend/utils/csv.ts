/** Text that starts like a formula would be run by a spreadsheet, so it gets a quote in front. */
const FORMULA = /^[=+\-@\t\r]/;

export function toCsv(table: string[][]): string {
  const cell = (text: string) => {
    const safe = FORMULA.test(text) ? `'${text}` : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  // The mark at the start tells Excel that the file is UTF-8.
  return `﻿${table.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
