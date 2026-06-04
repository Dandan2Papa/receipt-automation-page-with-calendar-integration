# 외부 접속용 배포 가이드

회사 내부망에 서버를 열지 않고 외부에서 접속하려면 Vercel 같은 Next.js 호스팅 서비스를 사용하는 것이 가장 간단합니다.

이 앱은 업로드 화면만 있는 정적 페이지가 아니라 아래 기능이 있어서 서버 기능이 필요합니다.

- OpenAI Vision/OCR API 호출
- Google Calendar OAuth 콜백
- Google Calendar read-only 일정 조회
- API Key를 브라우저에 노출하지 않는 서버 처리

따라서 GitHub에 코드를 올리고 Vercel에 연결하는 방식을 권장합니다.

## 권장 배포 방식

1. GitHub에 이 프로젝트를 올립니다.
2. Vercel에서 `New Project`를 누릅니다.
3. GitHub 저장소를 선택합니다.
4. Framework는 `Next.js`로 자동 인식됩니다.
5. 환경변수를 설정합니다.
6. Deploy를 누릅니다.

## Vercel 환경변수

Mock 모드로 먼저 배포하려면 아래처럼 설정합니다.

```text
USE_MOCK_MODE=true
NEXT_PUBLIC_BASE_URL=https://배포된주소.vercel.app
```

실제 OCR/API 모드로 배포하려면 아래 값을 모두 설정합니다.

```text
USE_MOCK_MODE=false
NEXT_PUBLIC_BASE_URL=https://배포된주소.vercel.app
OPENAI_API_KEY=실제 OpenAI API Key
OPENAI_MODEL=gpt-4o-mini
GOOGLE_CLIENT_ID=Google OAuth Client ID
GOOGLE_CLIENT_SECRET=Google OAuth Client Secret
GOOGLE_REDIRECT_URI=https://배포된주소.vercel.app/api/google/callback
```

## Google OAuth 설정

Google Cloud Console의 OAuth Client 설정에서 승인된 리디렉션 URI에 아래 주소를 추가합니다.

```text
https://배포된주소.vercel.app/api/google/callback
```

로컬 테스트도 계속 하려면 아래 주소도 함께 유지합니다.

```text
http://localhost:3000/api/google/callback
```

## 보안 주의사항

- `OPENAI_API_KEY`, `GOOGLE_CLIENT_SECRET`은 절대 화면 코드에 넣지 않습니다.
- Vercel의 Environment Variables에만 저장합니다.
- GitHub에 `.env.local`을 올리지 않습니다.
- 실제 영수증에는 개인정보와 결제 정보가 있을 수 있으므로, 배포 URL을 공개적으로 공유하지 않는 것이 좋습니다.

## 정적 웹페이지로만 만들 수 있나?

Mock 모드만 쓴다면 정적 페이지처럼 만들 수 있습니다.

하지만 실제 OCR과 Google Calendar를 쓰려면 API Key 보호와 OAuth 처리가 필요해서 서버 기능이 필요합니다. Vercel에 배포하면 사용자는 그냥 웹페이지처럼 접속하지만, 내부적으로는 안전하게 서버 기능이 같이 동작합니다.

