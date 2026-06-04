"use client";

import { FileImage, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

type UploadZoneProps = {
  files: File[];
  previews: string[];
  onFilesSelected: (files: File[]) => void;
  onStartAnalysis: () => void;
  canStart: boolean;
};

const acceptedExtensions = [".jpg", ".jpeg", ".png", ".heic"];

export function UploadZone({
  files,
  previews,
  onFilesSelected,
  onStartAnalysis,
  canStart,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFiles(fileList: FileList | null) {
    if (!fileList) {
      return;
    }

    onFilesSelected(Array.from(fileList));
  }

  return (
    <section className="space-y-4">
      <div
        className={`flex min-h-56 flex-col items-center justify-center border border-dashed px-6 py-8 text-center transition ${
          isDragging
            ? "border-teal-500 bg-teal-50"
            : "border-slate-300 bg-white hover:border-slate-400"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
      >
        <UploadCloud className="mb-4 h-9 w-9 text-teal-600" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-slate-950">영수증 이미지 업로드</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
          JPG, JPEG, PNG, HEIC 파일을 최대 50장까지 한 번에 올릴 수 있습니다.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            onClick={() => inputRef.current?.click()}
          >
            <FileImage className="h-4 w-4" aria-hidden="true" />
            파일 선택
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            onClick={onStartAnalysis}
            disabled={!canStart}
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            분석 시작
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={acceptedExtensions.join(",")}
          className="sr-only"
          onChange={(event) => handleFiles(event.target.files)}
        />
      </div>

      {files.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {files.map((file, index) => (
            <div key={`${file.name}-${file.lastModified}`} className="border border-slate-200 bg-white p-3">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100">
                {previews[index] && !file.name.toLowerCase().endsWith(".heic") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previews[index]}
                    alt={file.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FileImage className="h-10 w-10 text-slate-400" aria-hidden="true" />
                )}
              </div>
              <p className="mt-2 truncate text-sm font-medium text-slate-900">{file.name}</p>
              <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

