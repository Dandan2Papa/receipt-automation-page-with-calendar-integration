import { NextResponse } from "next/server";
import { getGoogleAuthUrl } from "@/lib/googleOAuth";

export async function GET() {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.json(
      { error: "Google OAuth 환경변수가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  return NextResponse.redirect(getGoogleAuthUrl());
}

