import type { Similarity } from "@/types/receipt";

type ExpenseDraftInput = {
  date: string;
  merchantName: string;
  eventTitle: string;
  similarity: Similarity;
};

export function createExpenseDraft(input: ExpenseDraftInput) {
  const dateText = formatKoreanDate(input.date);
  const eventTitle = truncate(input.eventTitle.trim(), 28);
  const merchantName = input.merchantName.trim() || "사용처 미확인";

  if (eventTitle && input.similarity !== "none") {
    const prefix = input.similarity === "low" ? "[확인 필요] " : "";
    return `${prefix}${dateText} ${eventTitle} 관련 업무 수행 비용`;
  }

  return `[확인 필요] ${dateText} ${truncate(merchantName, 20)} 사용 건. 관련 일정 확인 필요`;
}

export function formatKoreanDate(date: string) {
  if (!date) {
    return "사용일자 미확인";
  }

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return `${parsed.getFullYear()}년 ${parsed.getMonth() + 1}월 ${parsed.getDate()}일`;
}

function truncate(value: string, maxLength: number) {
  return Array.from(value).slice(0, maxLength).join("");
}
