export type ProcessingStatus =
  | "대기 중"
  | "분석 중"
  | "완료"
  | "확인 필요"
  | "OCR 실패"
  | "실패";

export type Confidence = "high" | "medium" | "low";
export type Similarity = "high" | "medium" | "low" | "none";
export type ReviewStatus =
  | "확인 필요"
  | "확정"
  | "수정 필요"
  | "OCR 실패"
  | "캘린더 매칭 없음";
export type OcrStatus = "대기" | "성공" | "실패";
export type CalendarStatus = "미조회" | "매칭됨" | "매칭 없음" | "캘린더 미연동" | "실패";
export type PaymentMethod = "카드" | "현금" | "기타" | "알수없음";

export type OcrResult = {
  date: string | null;
  time: string | null;
  merchantName: string | null;
  amount: number | null;
  paymentMethod: PaymentMethod;
  address: string | null;
  rawText: string;
  confidence: Confidence;
  needsReview: boolean;
};

export type MockOcrResult = {
  date: string;
  time: string;
  merchantName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  address: string;
  rawText: string;
  confidence: Confidence;
  needsReview: boolean;
};

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  location: string;
  description: string;
};

export type CalendarMatch = {
  matchedEventTitle: string;
  matchedEventStart: string;
  matchedEventEnd: string;
  matchedEventLocation: string;
  similarity: Similarity;
  reason: string;
};

export type MockCalendarMatch = CalendarMatch;

export type AnalyzeReceiptResult = {
  date: string;
  time: string;
  merchantName: string;
  amount: number | "";
  paymentMethod: PaymentMethod;
  address: string;
  rawText: string;
  confidence: Confidence;
  needsReview: boolean;
  matchedEventTitle: string;
  matchedEventStart: string;
  matchedEventEnd: string;
  matchedEventLocation: string;
  similarity: Similarity;
  calendarReason: string;
  expenseDraft: string;
  reviewStatus: ReviewStatus;
  status: ProcessingStatus;
  ocrStatus: OcrStatus;
  calendarStatus: CalendarStatus;
  apiErrorMessage: string;
  sourceMode: "mock" | "api";
};

export type ReceiptRow = {
  id: string;
  file: File;
  previewUrl: string;
  originalFileName: string;
  originalExtension: string;
  generatedFileName: string;
  date: string;
  time: string;
  merchantName: string;
  amount: number | "";
  paymentMethod: PaymentMethod;
  address: string;
  rawText: string;
  confidence: Confidence;
  needsReview: boolean;
  matchedEventTitle: string;
  matchedEventStart: string;
  matchedEventEnd: string;
  matchedEventLocation: string;
  similarity: Similarity;
  calendarReason: string;
  expenseDraft: string;
  reviewStatus: ReviewStatus;
  status: ProcessingStatus;
  ocrStatus: OcrStatus;
  calendarStatus: CalendarStatus;
  apiErrorMessage: string;
  sourceMode: "mock" | "api";
};
