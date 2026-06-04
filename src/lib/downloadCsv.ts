import type { ReceiptRow } from "@/types/receipt";
import { exportHeaders, rowsToExportObjects } from "./exportRows";

export function downloadCsv(rows: ReceiptRow[]) {
  const exportRows = rowsToExportObjects(rows);
  const csv = [
    exportHeaders.join(","),
    ...exportRows.map((row) =>
      exportHeaders.map((header) => escapeCsv(row[header as keyof typeof row])).join(","),
    ),
  ].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  triggerDownload(blob, "expense-draft.csv");
}

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

