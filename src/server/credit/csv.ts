/** Excel ilə uyğun CSV (UTF-8 BOM, ";" ayırıcı). */

export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Formula injection: Excel bu simvollarla başlayan xananı düstur kimi icra edə bilər
  if (/^[\t\r\n]/.test(s) || /^\s*[=+\-@＝＋－＠]/.test(s)) s = `'${s}`;
  // Excel-in siyahı ayırıcısı "," olanda xana vergüldən bölünür
  s = s.replace(/(,\s*)([=+\-@＝＋－＠])/g, "$1'$2");
  return /[";\r\n\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return "﻿" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

/** 125050 → "1250,50" */
export function csvMoney(qepik: number): string {
  return (qepik / 100).toFixed(2).replace(".", ",");
}
