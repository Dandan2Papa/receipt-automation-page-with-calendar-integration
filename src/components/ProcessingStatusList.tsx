"use client";

import type { ReceiptRow } from "@/types/receipt";

type ProcessingStatusListProps = {
  rows: ReceiptRow[];
};

const statusStyles: Record<ReceiptRow["status"], string> = {
  "대기 중": "bg-slate-100 text-slate-700",
  "분석 중": "bg-amber-100 text-amber-800",
  완료: "bg-emerald-100 text-emerald-800",
  "확인 필요": "bg-orange-100 text-orange-800",
  "OCR 실패": "bg-red-100 text-red-800",
  실패: "bg-red-100 text-red-800",
};

export function ProcessingStatusList({ rows }: ProcessingStatusListProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-950">처리 상태</h2>
        <span className="text-sm text-slate-500">{rows.length}개 파일</span>
      </div>
      <div className="divide-y divide-slate-100">
        {rows.map((row) => (
          <div key={row.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <span className="block truncate text-sm font-medium text-slate-800">{row.originalFileName}</span>
              {row.apiErrorMessage ? (
                <span className="mt-1 block text-xs text-red-700">{row.apiErrorMessage}</span>
              ) : null}
            </div>
            <span
              className={`inline-flex h-7 w-fit items-center px-2.5 text-xs font-semibold ${statusStyles[row.status]}`}
            >
              {row.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

