import * as XLSX from "xlsx";

export const countXlsxRows = async (file: File): Promise<number> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return 0;
  }
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];
  return rows
    .slice(1)
    .filter((row) =>
      row.some((cell) => cell !== null && String(cell).trim() !== ""),
    ).length;
};

const countHtmlTableRows = async (file: File): Promise<number> => {
  const text = await file.text();
  const rowMatches = text.match(/<tr[\s>]/gi);
  if (!rowMatches) {
    return 0;
  }
  return Math.max(0, rowMatches.length - 1);
};

export const countTableRows = async (file: File): Promise<number> => {
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith(".xls") ||
    lower.endsWith(".html") ||
    lower.endsWith(".htm")
  ) {
    return countHtmlTableRows(file);
  }
  return countXlsxRows(file);
};
