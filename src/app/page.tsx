"use client";

import { useEffect, useMemo, useState } from "react";
import { DownloadPanel } from "@/components/DownloadPanel";
import { ProcessingStatusList } from "@/components/ProcessingStatusList";
import { ResultsTable } from "@/components/ResultsTable";
import { UploadZone } from "@/components/UploadZone";
import { createExpenseDraft } from "@/lib/expenseDraft";
import { generateFileName, regenerateFileNames } from "@/lib/filename";
import type { AnalyzeReceiptResult, ReceiptRow } from "@/types/receipt";

const maxFiles = 50;
const allowedExtensions = new Set(["jpg", "jpeg", "png", "heic"]);
const autoNameFields: Array<keyof ReceiptRow> = [
  "date",
  "merchantName",
  "amount",
  "matchedEventTitle",
];
const autoDraftFields: Array<keyof ReceiptRow> = [
  "date",
  "merchantName",
  "matchedEventTitle",
  "similarity",
];

type AppStatus = {
  useMockMode: boolean;
  calendarConnected: boolean;
};

type ResultFilter = "전체" | "확인 필요" | "OCR 실패" | "캘린더 매칭 없음" | "확정";

export default function Home() {
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  const [notice, setNotice] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [filter, setFilter] = useState<ResultFilter>("전체");
  const [previewRow, setPreviewRow] = useState<ReceiptRow | null>(null);
  const [appStatus, setAppStatus] = useState<AppStatus>({
    useMockMode: true,
    calendarConnected: false,
  });

  const files = useMemo(() => rows.map((row) => row.file), [rows]);
  const previews = useMemo(() => rows.map((row) => row.previewUrl), [rows]);
  const analyzedRows = useMemo(
    () => rows.filter((row) => row.generatedFileName || row.ocrStatus === "실패"),
    [rows],
  );
  const filteredRows = useMemo(
    () => analyzedRows.filter((row) => matchesFilter(row, filter)),
    [analyzedRows, filter],
  );
  const counts = useMemo(() => getFilterCounts(analyzedRows), [analyzedRows]);

  useEffect(() => {
    void refreshStatus();
  }, []);

  async function refreshStatus() {
    try {
      const response = await fetch("/api/google/status");
      const data = (await response.json()) as AppStatus;
      setAppStatus(data);
    } catch {
      setNotice("앱 상태를 확인하지 못했습니다. Mock 흐름은 계속 사용할 수 있습니다.");
    }
  }

  function handleFilesSelected(nextFiles: File[]) {
    const validFiles = nextFiles.filter((file) => {
      const extension = getExtension(file.name);
      return allowedExtensions.has(extension);
    });

    if (validFiles.length !== nextFiles.length) {
      setNotice("지원하지 않는 확장자는 제외했습니다. JPG, JPEG, PNG, HEIC만 업로드할 수 있습니다.");
    } else {
      setNotice("");
    }

    const mergedFiles = [...files, ...validFiles].slice(0, maxFiles);

    if (files.length + validFiles.length > maxFiles) {
      setNotice("최대 50장까지만 업로드할 수 있어 초과 파일은 제외했습니다.");
    }

    cleanupPreviewUrls(rows);
    setRows(mergedFiles.map(createPendingRow));
  }

  async function handleStartAnalysis() {
    await analyzeRows(rows.map((row) => row.id));
  }

  async function analyzeRows(targetIds: string[]) {
    if (targetIds.length === 0 || isAnalyzing) {
      return;
    }

    setIsAnalyzing(true);
    setNotice(
      appStatus.useMockMode
        ? "Mock 모드로 분석 중입니다."
        : "실제 OCR/API 모드로 분석 중입니다. 파일별 실패가 있어도 나머지는 계속 처리합니다.",
    );

    const targetSet = new Set(targetIds);
    setRows((currentRows) =>
      currentRows.map((row) =>
        targetSet.has(row.id)
          ? { ...row, status: "분석 중", ocrStatus: "대기", apiErrorMessage: "" }
          : row,
      ),
    );

    try {
      const snapshot = rows
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => targetSet.has(row.id));

      for (const { row, index } of snapshot) {
        const result = await analyzeSingleRow(row, index);

        setRows((currentRows) =>
          regenerateFileNames(
            currentRows.map((currentRow) =>
              currentRow.id === row.id ? applyAnalysisResult(currentRow, result) : currentRow,
            ),
          ),
        );

        await yieldToBrowser();
      }

      setNotice("분석이 완료되었습니다. 표에서 내용을 수정한 뒤 다운로드할 수 있습니다.");
      await refreshStatus();
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function analyzeSingleRow(row: ReceiptRow, index: number) {
    try {
      const formData = new FormData();
      formData.append("files", row.file);
      formData.append("startIndex", String(index));

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("분석 요청 실패");
      }

      const data = (await response.json()) as { results: AnalyzeReceiptResult[] };
      return data.results[0];
    } catch {
      return buildClientFailureResult();
    }
  }

  function handleRowChange<K extends keyof ReceiptRow>(
    id: string,
    field: K,
    value: ReceiptRow[K],
  ) {
    setRows((currentRows) => {
      const updatedRows = currentRows.map((row) => {
        if (row.id !== id) {
          return row;
        }

        const updatedRow = { ...row, [field]: value };

        if (autoDraftFields.includes(field)) {
          updatedRow.expenseDraft = createExpenseDraft({
            date: updatedRow.date,
            merchantName: updatedRow.merchantName,
            eventTitle: updatedRow.matchedEventTitle,
            similarity: updatedRow.similarity,
          });
        }

        return updatedRow;
      });

      if (autoNameFields.includes(field)) {
        return regenerateFileNames(updatedRows);
      }

      return updatedRows;
    });
  }

  function markAllConfirmed() {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.generatedFileName || row.ocrStatus === "실패"
          ? { ...row, reviewStatus: "확정", status: "완료" }
          : row,
      ),
    );
  }

  const failedIds = rows
    .filter((row) => row.ocrStatus === "실패" || row.status === "실패" || row.status === "OCR 실패")
    .map((row) => row.id);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-3 border-b border-slate-300 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              {appStatus.useMockMode ? "Mock mode" : "API mode"}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-normal text-slate-950">
              Receipt Renamer & Expense Draft Assistant
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              영수증 이미지를 올리면 OCR과 Calendar 매칭 결과로 파일명을 만들고,
              비용처리용 표와 입력 초안을 다운로드할 수 있습니다.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Metric label="업로드" value={`${rows.length}/50`} />
            <Metric label="분석 완료" value={`${analyzedRows.length}`} />
            <Metric label="확인 필요" value={`${counts["확인 필요"]}`} />
          </div>
        </header>

        <section className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3">
          <div className="text-sm text-slate-700">
            <span className="font-semibold">Calendar:</span>{" "}
            {appStatus.useMockMode
              ? "Mock 모드"
              : appStatus.calendarConnected
                ? "Google Calendar 연결됨"
                : "Google Calendar 미연동"}
          </div>
          <div className="flex flex-wrap gap-2">
            {!appStatus.useMockMode ? (
              <>
                <a
                  className="inline-flex h-9 items-center bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800"
                  href="/api/google/auth"
                >
                  Google Calendar 연결
                </a>
                <button
                  type="button"
                  className="inline-flex h-9 items-center border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  onClick={async () => {
                    await fetch("/api/google/logout", { method: "POST" });
                    await refreshStatus();
                  }}
                >
                  연결 해제
                </button>
              </>
            ) : null}
          </div>
        </section>

        {notice ? (
          <div className="border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
            {notice}
          </div>
        ) : null}

        <UploadZone
          files={files}
          previews={previews}
          onFilesSelected={handleFilesSelected}
          onStartAnalysis={handleStartAnalysis}
          canStart={rows.length > 0 && !isAnalyzing}
        />

        <ProcessingStatusList rows={rows} />

        {analyzedRows.length > 0 ? (
          <ReviewControls
            filter={filter}
            counts={counts}
            isAnalyzing={isAnalyzing}
            failedCount={failedIds.length}
            onFilterChange={setFilter}
            onConfirmAll={markAllConfirmed}
            onRetryFailed={() => void analyzeRows(failedIds)}
            onReanalyzeAll={() => void analyzeRows(rows.map((row) => row.id))}
          />
        ) : null}

        <ResultsTable
          rows={filteredRows}
          onChange={handleRowChange}
          onRegenerateNames={() => setRows((currentRows) => regenerateFileNames(currentRows))}
          onPreviewImage={setPreviewRow}
        />
        <DownloadPanel rows={analyzedRows} />
      </div>

      {previewRow ? (
        <ImagePreviewModal row={previewRow} onClose={() => setPreviewRow(null)} />
      ) : null}
    </main>
  );
}

function ReviewControls({
  filter,
  counts,
  failedCount,
  isAnalyzing,
  onFilterChange,
  onConfirmAll,
  onRetryFailed,
  onReanalyzeAll,
}: {
  filter: ResultFilter;
  counts: Record<ResultFilter, number>;
  failedCount: number;
  isAnalyzing: boolean;
  onFilterChange: (filter: ResultFilter) => void;
  onConfirmAll: () => void;
  onRetryFailed: () => void;
  onReanalyzeAll: () => void;
}) {
  const filters: ResultFilter[] = ["전체", "확인 필요", "OCR 실패", "캘린더 매칭 없음", "확정"];

  return (
    <section className="border border-slate-200 bg-white px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              className={`h-9 border px-3 text-sm font-semibold ${
                filter === item
                  ? "border-slate-950 bg-slate-950 text-white"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              }`}
              onClick={() => onFilterChange(item)}
            >
              {item} {counts[item]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="h-9 border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            onClick={() => onFilterChange("확인 필요")}
          >
            확인 필요만 보기
          </button>
          <button
            type="button"
            className="h-9 border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            onClick={() => onFilterChange("캘린더 매칭 없음")}
          >
            캘린더 매칭 없음만 보기
          </button>
          <button
            type="button"
            className="h-9 bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800"
            onClick={onConfirmAll}
          >
            전체 확정 처리
          </button>
          <button
            type="button"
            className="h-9 bg-amber-600 px-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:bg-slate-300"
            onClick={onRetryFailed}
            disabled={failedCount === 0 || isAnalyzing}
          >
            실패한 파일만 다시 처리
          </button>
          <button
            type="button"
            className="h-9 bg-teal-600 px-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300"
            onClick={onReanalyzeAll}
            disabled={isAnalyzing}
          >
            전체 재분석
          </button>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-24 border border-slate-300 bg-white px-3 py-2">
      <div className="text-lg font-bold text-slate-950">{value}</div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
    </div>
  );
}

function ImagePreviewModal({ row, onClose }: { row: ReceiptRow; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4">
      <div className="w-full max-w-3xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">원본 이미지</h3>
            <p className="mt-1 text-sm text-slate-500">{row.originalFileName}</p>
          </div>
          <button
            type="button"
            className="h-9 border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            onClick={onClose}
          >
            닫기
          </button>
        </div>
        <div className="max-h-[72vh] overflow-auto bg-slate-100 p-4">
          {row.originalFileName.toLowerCase().endsWith(".heic") ? (
            <div className="flex min-h-80 items-center justify-center text-sm text-slate-600">
              HEIC 파일은 브라우저 미리보기가 제한될 수 있습니다.
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.previewUrl}
              alt={row.originalFileName}
              className="mx-auto max-h-[68vh] max-w-full object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function createPendingRow(file: File, index: number): ReceiptRow {
  return {
    id: `${file.name}-${file.lastModified}-${index}`,
    file,
    previewUrl: URL.createObjectURL(file),
    originalFileName: file.name,
    originalExtension: getExtension(file.name),
    generatedFileName: "",
    date: "",
    time: "",
    merchantName: "",
    amount: "",
    paymentMethod: "알수없음",
    address: "",
    rawText: "",
    confidence: "medium",
    needsReview: false,
    matchedEventTitle: "",
    matchedEventStart: "",
    matchedEventEnd: "",
    matchedEventLocation: "",
    similarity: "none",
    calendarReason: "",
    expenseDraft: "",
    reviewStatus: "확인 필요",
    status: "대기 중",
    ocrStatus: "대기",
    calendarStatus: "미조회",
    apiErrorMessage: "",
    sourceMode: "mock",
  };
}

function applyAnalysisResult(row: ReceiptRow, result: AnalyzeReceiptResult | undefined): ReceiptRow {
  if (!result) {
    return {
      ...row,
      status: "실패",
      ocrStatus: "실패",
      reviewStatus: "OCR 실패",
      apiErrorMessage: "분석 결과가 누락되었습니다. 해당 영수증은 수동 확인이 필요합니다.",
    };
  }

  const nextRow: ReceiptRow = {
    ...row,
    ...result,
  };

  return {
    ...nextRow,
    generatedFileName:
      result.ocrStatus === "성공" ? generateFileName(nextRow) : `FAILED_${row.originalFileName}`,
  };
}

function buildClientFailureResult(): AnalyzeReceiptResult {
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
    calendarReason: "분석 실패로 캘린더 매칭을 건너뜀",
    expenseDraft: "[확인 필요] 사용일자 미확인 사용처 미확인 사용 건. 관련 일정 확인 필요",
    reviewStatus: "OCR 실패",
    status: "OCR 실패",
    ocrStatus: "실패",
    calendarStatus: "미조회",
    apiErrorMessage: "분석 중 문제가 발생했습니다. 해당 영수증은 수동 확인이 필요합니다.",
    sourceMode: "api",
  };
}

function matchesFilter(row: ReceiptRow, filter: ResultFilter) {
  if (filter === "전체") {
    return true;
  }

  if (filter === "확인 필요") {
    return row.reviewStatus === "확인 필요" || row.reviewStatus === "수정 필요";
  }

  if (filter === "OCR 실패") {
    return row.reviewStatus === "OCR 실패" || row.ocrStatus === "실패";
  }

  if (filter === "캘린더 매칭 없음") {
    return row.reviewStatus === "캘린더 매칭 없음" || row.calendarStatus === "매칭 없음";
  }

  return row.reviewStatus === "확정";
}

function getFilterCounts(receiptRows: ReceiptRow[]): Record<ResultFilter, number> {
  const filters: ResultFilter[] = ["전체", "확인 필요", "OCR 실패", "캘린더 매칭 없음", "확정"];

  return filters.reduce(
    (acc, item) => ({
      ...acc,
      [item]: receiptRows.filter((row) => matchesFilter(row, item)).length,
    }),
    {} as Record<ResultFilter, number>,
  );
}

function getExtension(filename: string) {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

function cleanupPreviewUrls(receiptRows: ReceiptRow[]) {
  receiptRows.forEach((row) => {
    if (row.previewUrl) {
      URL.revokeObjectURL(row.previewUrl);
    }
  });
}

function yieldToBrowser() {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}
