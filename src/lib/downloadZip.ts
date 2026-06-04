import { saveAs } from "file-saver";
import JSZip from "jszip";
import type { ReceiptRow } from "@/types/receipt";

export async function downloadRenamedImagesZip(rows: ReceiptRow[]) {
  const zip = new JSZip();

  rows.forEach((row) => {
    zip.file(row.generatedFileName, row.file);
  });

  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, "renamed-receipts.zip");
}

