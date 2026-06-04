import OpenAI from "openai";
import type { OcrResult } from "@/types/receipt";
import { getOpenAiModel } from "./serverConfig";

const receiptSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "date",
    "time",
    "merchantName",
    "amount",
    "paymentMethod",
    "address",
    "rawText",
    "confidence",
    "needsReview",
  ],
  properties: {
    date: { type: ["string", "null"], description: "YYYY-MM-DD" },
    time: { type: ["string", "null"], description: "HH:mm" },
    merchantName: { type: ["string", "null"] },
    amount: { type: ["number", "null"] },
    paymentMethod: {
      type: "string",
      enum: ["카드", "현금", "기타", "알수없음"],
    },
    address: { type: ["string", "null"] },
    rawText: { type: "string" },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    needsReview: { type: "boolean" },
  },
} as const;

export async function analyzeReceiptImageWithOpenAi(file: File): Promise<OcrResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY가 설정되지 않았습니다.");
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const imageUrl = await fileToDataUrl(file);

  const response = await openai.responses.create({
    model: getOpenAiModel(),
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: [
              "한국어 영수증 이미지를 분석해라.",
              "날짜, 시간, 가맹점명, 결제금액, 결제수단, 주소 또는 지점명을 추출해라.",
              "금액은 합계, 승인금액, 카드결제금액 중 실제 결제 금액으로 보이는 값을 사용한다.",
              "불확실한 값은 추정하지 말고 null로 둔다.",
              "반드시 JSON만 반환한다.",
              "OCR 결과가 불확실하면 confidence를 medium 또는 low로 설정하고 needsReview를 true로 둔다.",
            ].join("\n"),
          },
          {
            type: "input_image",
            image_url: imageUrl,
            detail: "high",
          },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "receipt_ocr_result",
        strict: true,
        schema: receiptSchema,
      },
    },
  });

  try {
    const parsed = JSON.parse(response.output_text) as OcrResult;
    return normalizeOcrResult(parsed);
  } catch {
    throw new Error("OCR API 응답을 JSON으로 해석하지 못했습니다.");
  }
}

function normalizeOcrResult(result: OcrResult): OcrResult {
  const hasRequiredBusinessField = Boolean(result.date || result.merchantName || result.amount);
  const needsReview = result.needsReview || !hasRequiredBusinessField || result.confidence !== "high";

  return {
    date: result.date,
    time: result.time,
    merchantName: result.merchantName,
    amount: result.amount,
    paymentMethod: result.paymentMethod || "알수없음",
    address: result.address,
    rawText: result.rawText || "",
    confidence: result.confidence || "low",
    needsReview,
  };
}

async function fileToDataUrl(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || "image/jpeg";

  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

