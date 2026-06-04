# Receipt Renamer & Expense Draft Assistant

영수증 사진을 한 번에 업로드한 뒤 OCR/Calendar 결과를 바탕으로 파일명을 자동 생성하고, 비용처리용 표와 입력 초안을 다운로드하는 웹 앱입니다.

2차 버전은 Mock 모드를 유지하면서 실제 OpenAI Vision/OCR API와 Google Calendar read-only OAuth 연동 구조를 추가했습니다.

## 설치 방법

```bash
npm install
```

## 실행 방법

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## 외부 접속용 배포

회사 내부망에 서버를 열기 어렵다면 Vercel 같은 외부 호스팅에 배포하는 방식을 권장합니다.

사용자는 일반 웹페이지처럼 접속하지만, OpenAI API Key와 Google OAuth 처리는 서버 쪽에서 안전하게 처리됩니다.

자세한 배포 절차는 `DEPLOY.md`를 참고하세요.

## 환경 변수

`.env.example`을 참고해 `.env.local`을 만듭니다.

```bash
USE_MOCK_MODE=true
NEXT_PUBLIC_BASE_URL=http://localhost:3000
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/google/callback
```

## Mock/API 모드 전환

- `USE_MOCK_MODE=true`: 실제 API를 호출하지 않고 Mock OCR/Calendar 데이터를 사용합니다.
- `USE_MOCK_MODE=false`: OpenAI Vision OCR을 호출하고, Google OAuth 연결이 되어 있으면 Calendar 일정을 조회합니다.
- Google Calendar가 연결되지 않았거나 인증에 실패하면 해당 행은 `캘린더 미연동` 또는 `실패` 상태로 남기고 OCR 결과 처리는 계속합니다.

## Google Calendar OAuth 설정

Google Cloud Console에서 OAuth Client를 만들고 아래 리다이렉트 URI를 등록합니다.

```text
http://localhost:3000/api/google/callback
```

앱은 Google Calendar read-only scope만 사용합니다.

```text
https://www.googleapis.com/auth/calendar.readonly
```

캘린더 일정을 수정하거나 삭제하는 기능은 없습니다.

## 주요 기능

- JPG, JPEG, PNG, HEIC 이미지 최대 50장 업로드
- 드래그 앤 드롭 및 파일 선택 업로드
- 이미지 미리보기
- 파일별 처리 상태 표시
- 결과 필터: 전체, 확인 필요, OCR 실패, 캘린더 매칭 없음, 확정
- 전체 확정 처리
- 실패한 파일만 다시 처리
- 전체 재분석
- 원본 이미지 모달 확인
- 다운로드 전 검수 모달과 파일명 미리보기
- Mock 모드와 실제 API 모드 전환
- OpenAI Vision 기반 OCR JSON 추출
- Google Calendar read-only OAuth 연결
- 영수증 사용일자 기준 같은 날 일정 조회
- 사용시간이 있으면 전후 4시간 일정 우선 후보 처리
- 날짜/시간/제목/장소/설명 기반 캘린더 유사도 매칭
- OCR 실패/Calendar 실패를 행 단위로 표시
- CSV/XLSX/변경 파일명 기준 이미지 ZIP 다운로드

## 실제 사용자 사용 가이드

### 1. 영수증 사진 업로드 방법

첫 화면의 업로드 영역에 영수증 사진을 끌어다 놓거나 `파일 선택` 버튼을 눌러 이미지를 선택합니다.

- 한 번에 최대 50장까지 업로드할 수 있습니다.
- 지원 파일은 JPG, JPEG, PNG, HEIC입니다.
- 업로드 후 화면 아래에 이미지 미리보기가 표시됩니다.

### 2. 분석 결과 확인 방법

업로드가 끝나면 `분석 시작`을 누릅니다. 각 파일은 개별적으로 처리되며 상태가 순서대로 바뀝니다.

- `대기 중`: 아직 분석 전입니다.
- `분석 중`: 현재 처리 중입니다.
- `완료`: OCR과 캘린더 매칭이 안정적으로 끝났습니다.
- `확인 필요`: 일부 값이 불확실합니다.
- `OCR 실패`: 이미지를 읽지 못했습니다.

분석이 끝나면 결과 테이블에서 사용일자, 사용시간, 가맹점명, 금액, 결제수단, 주소, 캘린더 일정, 비용처리 초안을 확인합니다.

### 3. 수정이 필요한 경우

결과 테이블의 입력칸을 바로 수정하면 됩니다.

- 날짜, 가맹점명, 금액, 캘린더 일정명을 바꾸면 변경 파일명이 다시 생성됩니다.
- 일정명이나 유사도를 바꾸면 비용처리 초안도 다시 정리됩니다.
- `원본 보기` 버튼을 누르면 원본 이미지를 보면서 OCR 값을 확인할 수 있습니다.
- 확인 상태는 `확인 필요`, `확정`, `수정 필요`, `OCR 실패`, `캘린더 매칭 없음` 중 하나로 직접 바꿀 수 있습니다.

### 4. 캘린더 매칭이 안 된 경우

필터에서 `캘린더 매칭 없음`을 누르면 관련 항목만 볼 수 있습니다.

캘린더 일정이 실제로 없거나 매칭이 애매하면 다음 중 하나로 처리합니다.

- 직접 관련 일정을 입력합니다.
- 비용처리 초안에 `[확인 필요]` 표시를 유지합니다.
- 확인 상태를 `캘린더 매칭 없음` 또는 `수정 필요`로 둡니다.

### 5. CSV/XLSX 다운로드 방법

결과 검토가 끝나면 다운로드 영역에서 `CSV 다운로드` 또는 `XLSX 다운로드`를 누릅니다.

다운로드 전 검수 모달에서 아래 항목을 알려줍니다.

- 확인 또는 수정이 필요한 항목
- OCR 실패 항목
- 캘린더 매칭 없음 항목
- 변경 파일명이 비어 있거나 파일명 규칙에 맞지 않는 항목

경고가 있어도 사용자가 원하면 `그래도 다운로드`를 눌러 파일을 받을 수 있습니다.

### 6. ZIP 다운로드 방법

`이미지 ZIP 다운로드`를 누르면 변경 파일명 기준으로 원본 이미지가 ZIP 파일에 담깁니다.

다운로드 전에 새 파일명 목록이 표시됩니다. 같은 파일명이 생기면 `_01`, `_02`가 자동으로 붙습니다.

### 7. Mock 모드와 실제 API 모드 차이

- Mock 모드: 실제 OCR/API를 호출하지 않고 예시 데이터로 전체 흐름을 테스트합니다.
- 실제 API 모드: OpenAI Vision으로 영수증 이미지를 분석하고, Google Calendar가 연결되어 있으면 같은 날 일정을 조회해 매칭합니다.

실제 API 모드는 `.env.local`에서 `USE_MOCK_MODE=false`로 설정해야 합니다.

### 8. 보안 주의사항

- `OPENAI_API_KEY`, `GOOGLE_CLIENT_SECRET`은 브라우저에 노출되면 안 됩니다.
- 실제 API 키는 `.env.local`에만 저장하고 Git에 올리지 마세요.
- Google Calendar는 read-only 권한만 사용합니다.
- 이 앱은 캘린더 일정을 수정하거나 삭제하지 않습니다.
- 영수증에는 개인정보나 결제 정보가 포함될 수 있으므로, 운영 배포 시 접근 권한과 저장 정책을 별도로 정해야 합니다.

## 주요 폴더 구조

```text
src/app
  page.tsx                       메인 화면과 전체 흐름
  api/analyze/route.ts           파일 분석 API
  api/google/auth/route.ts       Google OAuth 시작
  api/google/callback/route.ts   Google OAuth 콜백
  api/google/status/route.ts     Mock 모드/Calendar 연결 상태
  api/google/logout/route.ts     Calendar 연결 해제

src/components
  UploadZone.tsx                 업로드와 미리보기
  ProcessingStatusList.tsx       파일별 처리 상태
  ResultsTable.tsx               결과 검토 및 수정 테이블
  DownloadPanel.tsx              CSV/XLSX/ZIP 다운로드 버튼

src/lib
  analyzeReceipt.ts              Mock/API 분석 오케스트레이션
  ocrClient.ts                   OpenAI Vision OCR 연동
  googleOAuth.ts                 Google OAuth helper
  googleCalendar.ts              Calendar read-only 조회
  calendarMatching.ts            캘린더 유사도 매칭
  mockOcr.ts                     Mock OCR 생성
  mockCalendar.ts                Mock Calendar 매칭
  filename.ts                    파일명 생성과 중복 처리
  expenseDraft.ts                비용처리 내용 초안 생성
  downloadCsv.ts                 CSV 다운로드
  downloadXlsx.ts                XLSX 다운로드
  downloadZip.ts                 이미지 ZIP 다운로드
  exportRows.ts                  다운로드용 표 데이터 변환

src/types
  receipt.ts                     영수증 데이터 타입
```

## 예외 처리 기준

- OCR 실패 시 행을 삭제하지 않고 `OCR 실패` 상태로 남깁니다.
- API 응답 JSON 파싱 실패 시 해당 행은 `확인 필요` 또는 `OCR 실패`로 표시합니다.
- Calendar 인증 실패 또는 미연동 상태는 전체 분석을 막지 않습니다.
- 50장 중 일부 파일이 실패해도 나머지 파일 분석은 계속됩니다.

## 향후 개선 위치

- OCR 모델, 프롬프트, JSON 스키마 조정: `src/lib/ocrClient.ts`
- Calendar 후보 조회 범위 조정: `src/lib/googleCalendar.ts`
- 유사도 점수 기준 개선: `src/lib/calendarMatching.ts`
- 비용처리 문구 정책 개선: `src/lib/expenseDraft.ts`
