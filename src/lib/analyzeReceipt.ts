import type {
  AnalyzeReceiptResult,
  CalendarMatch,
  OcrResult,
  PaymentMethod,
} from "@/types/receipt";
import { createExpenseDraft } from "./expenseDraft";
import { generateMockCalendarMatch } from "./mockCalendar";
import { generateMockOcrResult } from "./mockOcr";
import { isMockMode } from "./serverConfig";
import { analyzeReceiptImageWithOpenAi } from "./ocrClient";
import { getCalendarEventsForReceipt } from "./googleCalendar";
import { matchCalendarEvent } from "./calendarMatching";

type AnalyzeReceiptOptions = {
  file: File;
  index: number;
  googleTokens: unknown;
};

export async function analyzeReceipt({
  file,
  index,
  googleTokens,
}: AnalyzeReceiptOptions): Promise<AnalyzeReceiptResult> {
  if (isMockMode()) {
    return analyzeWithMock(index);
  }

  let ocr: OcrResult;
  const errors: string[] = [];

  try {
    ocr = await analyzeReceiptImageWithOpenAi(file);
  } catch (error) {
    return buildFailureResult(getErrorMessage(error), "api");
  }

  let calendarMatch: CalendarMatch = noCalendarMatch("캘린더 미연동");
  let calendarStatus: AnalyzeReceiptResult["calendarStatus"] = "캘린더 미연동";

  if (googleTokens) {
    try {
      const events = await getCalendarEventsForReceipt(ocr, googleTokens);
      calendarMatch = matchCalendarEvent(ocr, events);
      calendarStatus = calendarMatch.similarity === "none" ? "매칭 없음" : "매칭됨";
    } catch (error) {
      errors.push(getCalendarErrorMessage(error));
      calendarMatch = noCalendarMatch("캘린더 조회 실패");
      calendarStatus = "실패";
    }
  }

  return buildSuccessResult({
    ocr,
    calendarMatch,
    calendarStatus,
    errors,
    sourceMode: "api",
  });
}

function analyzeWithMock(index: number): AnalyzeReceiptResult {
  const mockOcr = generateMockOcrResult(index);
  const mockCalendar = generateMockCalendarMatch(index);

  return buildSuccessResult({
    ocr: {
      ...mockOcr,
      date: mockOcr.date,
      time: mockOcr.time,
      merchantName: mockOcr.merchantName,
      amount: mockOcr.amount,
      address: mockOcr.address,
      paymentMethod: mockOcr.paymentMethod,
    },
    calendarMatch: mockCalendar,
    calendarStatus: "매칭됨",
    errors: [],
    sourceMode: "mock",
  });
}

function buildSuccessResult({
  ocr,
  calendarMatch,
  calendarStatus,
  errors,
  sourceMode,
}: {
  ocr: OcrResult;
  calendarMatch: CalendarMatch;
  calendarStatus: AnalyzeReceiptResult["calendarStatus"];
  errors: string[];
  sourceMode: "mock" | "api";
}): AnalyzeReceiptResult {
  const date = ocr.date ?? "";
  const merchantName = ocr.merchantName ?? "";
  const amount = ocr.amount ?? "";
  const needsReview =
    ocr.needsReview ||
    ocr.confidence !== "high" ||
    calendarMatch.similarity === "low" ||
    calendarMatch.similarity === "none" ||
    errors.length > 0;
  const expenseDraft = createExpenseDraft({
    date,
    merchantName,
    eventTitle: calendarMatch.matchedEventTitle,
    similarity: calendarMatch.similarity,
  });

  return {
    date,
    time: ocr.time ?? "",
    merchantName,
    amount,
    paymentMethod: normalizePaymentMethod(ocr.paymentMethod),
    address: ocr.address ?? "",
    rawText: ocr.rawText,
    confidence: ocr.confidence,
    needsReview,
    matchedEventTitle: calendarMatch.matchedEventTitle,
    matchedEventStart: calendarMatch.matchedEventStart,
    matchedEventEnd: calendarMatch.matchedEventEnd,
    matchedEventLocation: calendarMatch.matchedEventLocation,
    similarity: calendarMatch.similarity,
    calendarReason: calendarMatch.reason,
    expenseDraft,
    reviewStatus: getReviewStatus(needsReview, calendarMatch.similarity, "성공"),
    status: needsReview ? "확인 필요" : "완료",
    ocrStatus: "성공",
    calendarStatus,
    apiErrorMessage: errors.join(" / "),
    sourceMode,
  };
}

function buildFailureResult(message: string, sourceMode: "mock" | "api"): AnalyzeReceiptResult {
  return {
    date: "",
    time: "",
    merchantName: "",
    amount: "",
    paymentMethod: "알수없음",
    address: "",
    rawText: "",
    confidence: "low",
    needsReview: true,
    matchedEventTitle: "",
    matchedEventStart: "",
    matchedEventEnd: "",
    matchedEventLocation: "",
    similarity: "none",
    calendarReason: "OCR 실패로 캘린더 매칭을 건너뜀",
    expenseDraft: "[확인 필요] 사용일자 미확인 사용처 미확인 사용 건. 관련 일정 확인 필요",
    reviewStatus: "OCR 실패",
    status: "OCR 실패",
    ocrStatus: "실패",
    calendarStatus: "미조회",
    apiErrorMessage: message,
    sourceMode,
  };
}

function noCalendarMatch(reason: string): CalendarMatch {
  return {
    matchedEventTitle: "",
    matchedEventStart: "",
    matchedEventEnd: "",
    matchedEventLocation: "",
    similarity: "none",
    reason,
  };
}

function normalizePaymentMethod(value: string): PaymentMethod {
  if (value === "카드" || value === "현금" || value === "기타" || value === "알수없음") {
    return value;
  }

  return "알수없음";
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.includes("OPENAI_API_KEY")) {
    return "OCR API 키가 설정되지 않았습니다. Mock 모드로 전환하거나 환경변수를 확인해 주세요.";
  }

  if (error instanceof Error && error.message.includes("JSON")) {
    return "OCR 결과를 읽는 중 문제가 발생했습니다. 해당 영수증은 수동 확인이 필요합니다.";
  }

  return "OCR 분석 중 문제가 발생했습니다. 해당 영수증은 수동 확인이 필요합니다.";
}

function getCalendarErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.toLowerCase().includes("invalid")) {
    return "Google Calendar 인증을 다시 확인해 주세요. 캘린더 매칭은 건너뛰었습니다.";
  }

  return "캘린더 일정을 조회하는 중 문제가 발생했습니다. 해당 항목은 수동 확인이 필요합니다.";
}

function getReviewStatus(
  needsReview: boolean,
  similarity: AnalyzeReceiptResult["similarity"],
  ocrStatus: AnalyzeReceiptResult["ocrStatus"],
): AnalyzeReceiptResult["reviewStatus"] {
  if (ocrStatus === "실패") {
    return "OCR 실패";
  }

  if (similarity === "none") {
    return "캘린더 매칭 없음";
  }

  return needsReview ? "확인 필요" : "확정";
}
