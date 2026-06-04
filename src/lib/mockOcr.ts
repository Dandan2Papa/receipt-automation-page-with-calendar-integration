import type { MockOcrResult } from "@/types/receipt";

const samples: MockOcrResult[] = [
  {
    date: "2026-06-01",
    time: "13:20",
    merchantName: "스타벅스",
    amount: 6500,
    paymentMethod: "카드",
    address: "서울 강남구",
    rawText: "Mock OCR text",
    confidence: "high",
    needsReview: false,
  },
  {
    date: "2026-06-02",
    time: "08:45",
    merchantName: "파리바게뜨",
    amount: 12800,
    paymentMethod: "카드",
    address: "서울 중구",
    rawText: "Mock OCR text",
    confidence: "medium",
    needsReview: true,
  },
  {
    date: "2026-06-03",
    time: "19:10",
    merchantName: "우래옥",
    amount: 86000,
    paymentMethod: "카드",
    address: "서울 중구 창경궁로",
    rawText: "Mock OCR text",
    confidence: "high",
    needsReview: false,
  },
  {
    date: "2026-06-04",
    time: "12:05",
    merchantName: "김밥천국",
    amount: 9500,
    paymentMethod: "카드",
    address: "서울 마포구",
    rawText: "Mock OCR text",
    confidence: "low",
    needsReview: true,
  },
];

export function generateMockOcrResult(index: number): MockOcrResult {
  const sample = samples[index % samples.length];

  return {
    ...sample,
    rawText: `${sample.rawText} #${index + 1}`,
  };
}
