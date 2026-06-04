import type { ReceiptRow } from "@/types/receipt";

type FilenameSource = Pick<
  ReceiptRow,
  | "date"
  | "merchantName"
  | "amount"
  | "matchedEventTitle"
  | "originalExtension"
>;

const maxFileNameLength = 80;

export function generateFileName(source: FilenameSource) {
  const date = source.date ? source.date.replaceAll("-", "") : "UNKNOWN_DATE";
  const merchant = sanitizePart(source.merchantName, 20) || "UNKNOWN_MERCHANT";
  const amount =
    source.amount === "" || source.amount === undefined
      ? "UNKNOWN_AMOUNT"
      : String(source.amount);
  const event = sanitizePart(source.matchedEventTitle, 25) || "NO_CALENDAR";
  const extension = normalizeExtension(source.originalExtension);
  const body = truncateToLength(`${date}_${merchant}_${amount}_${event}`, maxFileNameLength - extension.length - 1);

  return `${body}.${extension}`;
}

export function regenerateFileNames(rows: ReceiptRow[]) {
  const counts = new Map<string, number>();

  return rows.map((row) => {
    const baseName = generateFileName(row);
    const dotIndex = baseName.lastIndexOf(".");
    const name = baseName.slice(0, dotIndex);
    const extension = baseName.slice(dotIndex);
    const count = counts.get(baseName) ?? 0;

    counts.set(baseName, count + 1);

    if (count === 0) {
      return { ...row, generatedFileName: baseName };
    }

    const suffix = `_${String(count).padStart(2, "0")}`;
    const maxBodyLength = maxFileNameLength - extension.length - suffix.length;

    return {
      ...row,
      generatedFileName: `${truncateToLength(name, maxBodyLength)}${suffix}${extension}`,
    };
  });
}

export function sanitizePart(value: string, maxLength = 80) {
  const normalized = value
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^\p{L}\p{N}_]/gu, "")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return truncateToLength(normalized, maxLength);
}

export function validateFileName(filename: string) {
  if (!filename.trim()) {
    return "변경 파일명이 비어 있습니다.";
  }

  if (filename.length > maxFileNameLength) {
    return "파일명이 80자를 넘습니다.";
  }

  if (!/^[\p{L}\p{N}_.]+$/u.test(filename)) {
    return "파일명에는 한글, 영문, 숫자, 언더스코어만 사용하는 것이 안전합니다.";
  }

  if (!filename.includes(".")) {
    return "파일 확장자가 없습니다.";
  }

  return "";
}

function truncateToLength(value: string, maxLength: number) {
  return Array.from(value).slice(0, Math.max(1, maxLength)).join("");
}

function normalizeExtension(extension: string) {
  const clean = extension.replace(".", "").toLowerCase();

  if (clean === "jpeg") {
    return "jpg";
  }

  return clean || "jpg";
}

