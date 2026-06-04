import { google } from "googleapis";
import type { NextRequest } from "next/server";
import { getBaseUrl } from "./serverConfig";

export const googleCalendarScope = "https://www.googleapis.com/auth/calendar.readonly";
export const googleTokenCookieName = "receipt_google_tokens";

export function getGoogleOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || `${getBaseUrl()}/api/google/callback`,
  );
}

export function getGoogleAuthUrl() {
  const client = getGoogleOAuthClient();

  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [googleCalendarScope],
  });
}

export function encodeGoogleTokens(tokens: unknown) {
  return Buffer.from(JSON.stringify(tokens)).toString("base64url");
}

export function decodeGoogleTokens(value: string | undefined) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function getGoogleTokensFromRequest(request: NextRequest) {
  return decodeGoogleTokens(request.cookies.get(googleTokenCookieName)?.value);
}

