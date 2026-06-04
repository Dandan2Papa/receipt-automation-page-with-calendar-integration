"use client";

import { Eye, RefreshCw } from "lucide-react";
import type {
  CalendarStatus,
  Confidence,
  OcrStatus,
  PaymentMethod,
  ReceiptRow,
  ReviewStatus,
  Similarity,
} from "@/types/receipt";

type ResultsTableProps = {
  rows: ReceiptRow[];
  onChange: <K extends keyof ReceiptRow>(
    id: string,
    field: K,
    value: ReceiptRow[K],
  ) => void;
  onRegenerateNames: () => void;
  onPreviewImage: (row: ReceiptRow) => void;
};

const inputClass =
  "h-9 min-w-32 border border-slate-200 bg-white px-2 text-sm text-slate-900 outline-none focus:border-teal-500";
const selectClass =
  "h-9 min-w-28 border border-slate-200 bg-white px-2 text-sm text-slate-900 outline-none focus:border-teal-500";

export function ResultsTable({
  rows,
  onChange,
  onRegenerateNames,
  onPreviewImage,
}: ResultsTableProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">결과 검토 테이블</h2>
          <p className="mt-1 text-sm text-slate-500">원본 이미지를 확인하면서 OCR 결과와 확인 상태를 바로 수정할 수 있습니다.</p>
        </div>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          onClick={onRegenerateNames}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          파일명 다시 생성
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[2420px] border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              {[
                "원본",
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
              ].map((header) => (
                <th key={header} className="border-b border-slate-200 px-3 py-3">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id} className="align-top hover:bg-slate-50/70">
                <td className="px-3 py-3">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1 border border-slate-300 px-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    onClick={() => onPreviewImage(row)}
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    보기
                  </button>
                </td>
                <td className="px-3 py-3">
                  <div className="max-w-44 truncate font-medium text-slate-800">{row.originalFileName}</div>
                </td>
                <td className="px-3 py-3">
                  <input
                    className={`${inputClass} w-72`}
                    value={row.generatedFileName}
                    onChange={(event) => onChange(row.id, "generatedFileName", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<OcrStatus>
                    value={row.ocrStatus}
                    options={["대기", "성공", "실패"]}
                    onChange={(value) => onChange(row.id, "ocrStatus", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className={inputClass}
                    type="date"
                    value={row.date}
                    onChange={(event) => onChange(row.id, "date", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className="h-9 w-24 border border-slate-200 bg-white px-2 text-sm text-slate-900 outline-none focus:border-teal-500"
                    type="time"
                    value={row.time}
                    onChange={(event) => onChange(row.id, "time", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className={inputClass}
                    value={row.merchantName}
                    onChange={(event) => onChange(row.id, "merchantName", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className="h-9 w-28 border border-slate-200 bg-white px-2 text-sm text-slate-900 outline-none focus:border-teal-500"
                    type="number"
                    value={row.amount}
                    onChange={(event) =>
                      onChange(
                        row.id,
                        "amount",
                        event.target.value === "" ? "" : Number(event.target.value),
                      )
                    }
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<PaymentMethod>
                    value={row.paymentMethod}
                    options={["카드", "현금", "기타", "알수없음"]}
                    onChange={(value) => onChange(row.id, "paymentMethod", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className={`${inputClass} w-44`}
                    value={row.address}
                    onChange={(event) => onChange(row.id, "address", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<Confidence>
                    value={row.confidence}
                    options={["high", "medium", "low"]}
                    onChange={(value) => onChange(row.id, "confidence", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<CalendarStatus>
                    value={row.calendarStatus}
                    options={["미조회", "매칭됨", "매칭 없음", "캘린더 미연동", "실패"]}
                    onChange={(value) => onChange(row.id, "calendarStatus", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    className={`${inputClass} w-64`}
                    value={row.matchedEventTitle}
                    onChange={(event) => onChange(row.id, "matchedEventTitle", event.target.value)}
                  />
                  {row.calendarReason ? (
                    <p className="mt-1 w-64 text-xs leading-5 text-slate-500">{row.calendarReason}</p>
                  ) : null}
                </td>
                <td className="px-3 py-3">
                  <div className="grid gap-2">
                    <input
                      className={`${inputClass} w-40`}
                      value={row.matchedEventStart}
                      onChange={(event) => onChange(row.id, "matchedEventStart", event.target.value)}
                    />
                    <input
                      className={`${inputClass} w-40`}
                      value={row.matchedEventEnd}
                      onChange={(event) => onChange(row.id, "matchedEventEnd", event.target.value)}
                    />
                  </div>
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<Similarity>
                    value={row.similarity}
                    options={["high", "medium", "low", "none"]}
                    onChange={(value) => onChange(row.id, "similarity", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <textarea
                    className="min-h-20 w-80 resize-y border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900 outline-none focus:border-teal-500"
                    value={row.expenseDraft}
                    onChange={(event) => onChange(row.id, "expenseDraft", event.target.value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusSelect<ReviewStatus>
                    value={row.reviewStatus}
                    options={["확인 필요", "확정", "수정 필요", "OCR 실패", "캘린더 매칭 없음"]}
                    onChange={(value) => onChange(row.id, "reviewStatus", value)}
                  />
                </td>
                <td className="px-3 py-3">
                  <textarea
                    className="min-h-20 w-72 resize-y border border-slate-200 bg-white px-2 py-2 text-sm text-red-800 outline-none focus:border-teal-500"
                    value={row.apiErrorMessage}
                    onChange={(event) => onChange(row.id, "apiErrorMessage", event.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatusSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: T[];
  onChange: (value: T) => void;
}) {
  return (
    <select
      className={selectClass}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

