import type { ReceiptRow } from "@/types/receipt";

export const exportHeaders = [
  "원본 파일명",
  "변경 파일명",
  "OCR 상태",
  "사용일자",
  "사용시간",
  "가맹점명",
  "금액",
  "결제수단",
  "주소/지점",
  "OCR 신뢰도",
  "캘린더 상태",
  "매칭 캘린더 일정",
  "일정 시간",
  "유사도",
  "비용처리 내용 초안",
  "확인 상태",
  "API 오류 메시지",
  "분석 모드",
];

export function rowsToExportObjects(rows: ReceiptRow[]) {
  return rows.map((row) => ({
    "원본 파일명": row.originalFileName,
    "변경 파일명": row.generatedFileName,
    "OCR 상태": row.ocrStatus,
    사용일자: row.date,
    사용시간: row.time,
    가맹점명: row.merchantName,
    금액: row.amount,
    결제수단: row.paymentMethod,
    "주소/지점": row.address,
    "OCR 신뢰도": row.confidence,
    "캘린더 상태": row.calendarStatus,
    "매칭 캘린더 일정": row.matchedEventTitle,
    "일정 시간": `${row.matchedEventStart} - ${row.matchedEventEnd}`,
    유사도: row.similarity,
    "비용처리 내용 초안": row.expenseDraft,
    "확인 상태": row.reviewStatus,
    "API 오류 메시지": row.apiErrorMessage,
    "분석 모드": row.sourceMode,
  }));
}

