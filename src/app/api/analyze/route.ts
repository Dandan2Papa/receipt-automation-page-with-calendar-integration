import { NextRequest, NextResponse } from "next/server";
import { analyzeReceipt } from "@/lib/analyzeReceipt";
import { getGoogleTokensFromRequest } from "@/lib/googleOAuth";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const files = formData.getAll("files").filter((value): value is File => value instanceof File);
  const startIndex = Number(formData.get("startIndex") ?? 0);
  const googleTokens = getGoogleTokensFromRequest(request);

  if (files.length === 0) {
    return NextResponse.json({ error: "분석할 파일이 없습니다." }, { status: 400 });
  }

  const results = await Promise.all(
    files.map(async (file, index) => {
      try {
        return await analyzeReceipt({ file, index: startIndex + index, googleTokens });
      } catch {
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
          calendarReason: "분석 중 예외 발생",
          expenseDraft: "[확인 필요] 사용일자 미확인 사용처 미확인 사용 건. 관련 일정 확인 필요",
          reviewStatus: "OCR 실패",
          status: "실패",
          ocrStatus: "실패",
          calendarStatus: "미조회",
          apiErrorMessage: "분석 중 문제가 발생했습니다. 해당 영수증은 수동 확인이 필요합니다.",
          sourceMode: "api",
        };
      }
    }),
  );

  return NextResponse.json({ results });
}
