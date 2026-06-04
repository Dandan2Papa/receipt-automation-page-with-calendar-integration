import { NextRequest, NextResponse } from "next/server";
import { getGoogleTokensFromRequest } from "@/lib/googleOAuth";
import { isMockMode } from "@/lib/serverConfig";

export async function GET(request: NextRequest) {
  return NextResponse.json({
    useMockMode: isMockMode(),
    calendarConnected: Boolean(getGoogleTokensFromRequest(request)),
  });
}
