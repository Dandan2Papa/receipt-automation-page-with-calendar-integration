import type { ReceiptRow } from "@/types/receipt";
import { utils, writeFile } from "xlsx";
import { rowsToExportObjects } from "./exportRows";

export function downloadXlsx(rows: ReceiptRow[]) {
  const worksheet = utils.json_to_sheet(rowsToExportObjects(rows));
  const workbook = utils.book_new();

  utils.book_append_sheet(workbook, worksheet, "Expense Draft");
  writeFile(workbook, "expense-draft.xlsx");
}

