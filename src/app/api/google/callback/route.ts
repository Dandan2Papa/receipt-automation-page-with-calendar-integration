import { NextRequest, NextResponse } from "next/server";
import {
  encodeGoogleTokens,
  getGoogleOAuthClient,
  googleTokenCookieName,
} from "@/lib/googleOAuth";
import { getBaseUrl } from "@/lib/serverConfig";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${getBaseUrl()}?calendar=missing_code`);
  }

  try {
    const client = getGoogleOAuthClient();
    const { tokens } = await client.getToken(code);
    const response = NextResponse.redirect(`${getBaseUrl()}?calendar=connected`);
    response.cookies.set(googleTokenCookieName, encodeGoogleTokens(tokens), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch {
    return NextResponse.redirect(`${getBaseUrl()}?calendar=failed`);
  }
}

