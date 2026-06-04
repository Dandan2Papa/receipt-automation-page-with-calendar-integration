"use client";

import { AlertTriangle, Archive, FileDown, Sheet, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReceiptRow } from "@/types/receipt";
import { downloadCsv } from "@/lib/downloadCsv";
import { downloadRenamedImagesZip } from "@/lib/downloadZip";
import { downloadXlsx } from "@/lib/downloadXlsx";
import { validateFileName } from "@/lib/filename";

type DownloadPanelProps = {
  rows: ReceiptRow[];
};

type DownloadType = "csv" | "xlsx" | "zip";

export function DownloadPanel({ rows }: DownloadPanelProps) {
  const [pendingDownload, setPendingDownload] = useState<DownloadType | null>(null);
  const disabled = rows.length === 0;
  const issues = useMemo(() => getDownloadIssues(rows), [rows]);
  const fileNameIssues = useMemo(() => getFileNameIssues(rows), [rows]);

  if (rows.length === 0) {
    return null;
  }

  function startDownload(type: DownloadType) {
    setPendingDownload(type);
  }

  function continueDownload() {
    if (!pendingDownload) {
      return;
    }

    if (pendingDownload === "csv") {
      downloadCsv(rows);
    }

    if (pendingDownload === "xlsx") {
      downloadXlsx(rows);
    }

    if (pendingDownload === "zip") {
      void downloadRenamedImagesZip(rows);
    }

    setPendingDownload(null);
  }

  return (
    <section className="border border-slate-200 bg-white px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">다운로드</h2>
          <p className="mt-1 text-sm text-slate-500">다운로드 전 검수 단계에서 문제 항목과 새 파일명을 확인합니다.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <DownloadButton label="CSV 다운로드" icon="csv" onClick={() => startDownload("csv")} disabled={disabled} />
          <DownloadButton label="XLSX 다운로드" icon="xlsx" onClick={() => startDownload("xlsx")} disabled={disabled} />
          <DownloadButton label="이미지 ZIP 다운로드" icon="zip" onClick={() => startDownload("zip")} disabled={disabled} />
        </div>
      </div>

      {pendingDownload ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4">
          <div className="max-h-[86vh] w-full max-w-3xl overflow-hidden border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-950">다운로드 전 검수</h3>
                <p className="mt-1 text-sm text-slate-500">문제가 있어도 계속 다운로드할 수 있습니다.</p>
              </div>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center border border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setPendingDownload(null)}
                aria-label="닫기"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[60vh] space-y-5 overflow-y-auto px-5 py-4">
              <div className="border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-700" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-amber-950">
                      {issues.length + fileNameIssues.length > 0
                        ? "확인할 항목이 있습니다."
                        : "큰 문제는 발견되지 않았습니다."}
                    </p>
                    <ul className="mt-2 space-y-1 text-sm text-amber-900">
                      {[...issues, ...fileNameIssues].map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                      {issues.length + fileNameIssues.length === 0 ? (
                        <li>검수 후 바로 다운로드해도 좋습니다.</li>
                      ) : null}
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-slate-950">새 파일명 미리보기</h4>
                <div className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto border border-slate-200">
                  {rows.map((row) => (
                    <div key={row.id} className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[1fr_1.4fr]">
                      <span className="truncate text-slate-500">{row.originalFileName}</span>
                      <span className="truncate font-medium text-slate-900">{row.generatedFileName || "파일명 없음"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                className="h-10 border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                onClick={() => setPendingDownload(null)}
              >
                취소
              </button>
              <button
                type="button"
                className="h-10 bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                onClick={continueDownload}
              >
                그래도 다운로드
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function DownloadButton({
  label,
  icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: DownloadType;
  onClick: () => void;
  disabled: boolean;
}) {
  const Icon = icon === "csv" ? FileDown : icon === "xlsx" ? Sheet : Archive;
  const className =
    icon === "csv"
      ? "bg-slate-950 hover:bg-slate-800"
      : icon === "xlsx"
        ? "bg-emerald-700 hover:bg-emerald-800"
        : "bg-teal-600 hover:bg-teal-700";

  return (
    <button
      type="button"
      className={`inline-flex h-10 items-center gap-2 px-3 text-sm font-semibold text-white disabled:bg-slate-300 ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}

function getDownloadIssues(rows: ReceiptRow[]) {
  const issues: string[] = [];
  const needsReviewCount = rows.filter((row) => row.reviewStatus === "확인 필요" || row.reviewStatus === "수정 필요").length;
  const ocrFailedCount = rows.filter((row) => row.ocrStatus === "실패" || row.reviewStatus === "OCR 실패").length;
  const noCalendarCount = rows.filter((row) => row.calendarStatus === "매칭 없음" || row.reviewStatus === "캘린더 매칭 없음").length;
  const emptyFileNameCount = rows.filter((row) => !row.generatedFileName.trim()).length;

  if (needsReviewCount > 0) {
    issues.push(`확인 또는 수정이 필요한 항목 ${needsReviewCount}개`);
  }

  if (ocrFailedCount > 0) {
    issues.push(`OCR 실패 항목 ${ocrFailedCount}개`);
  }

  if (noCalendarCount > 0) {
    issues.push(`캘린더 매칭 없음 항목 ${noCalendarCount}개`);
  }

  if (emptyFileNameCount > 0) {
    issues.push(`변경 파일명이 비어 있는 항목 ${emptyFileNameCount}개`);
  }

  return issues;
}

function getFileNameIssues(rows: ReceiptRow[]) {
  return rows
    .map((row) => {
      const issue = validateFileName(row.generatedFileName);
      return issue ? `${row.originalFileName}: ${issue}` : "";
    })
    .filter(Boolean);
}

