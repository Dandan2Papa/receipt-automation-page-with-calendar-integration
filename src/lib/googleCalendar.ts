import { google } from "googleapis";
import type { CalendarEvent, OcrResult } from "@/types/receipt";
import { getGoogleOAuthClient } from "./googleOAuth";

export async function getCalendarEventsForReceipt(
  ocr: OcrResult,
  tokens: unknown,
): Promise<CalendarEvent[]> {
  if (!ocr.date) {
    return [];
  }

  const auth = getGoogleOAuthClient();
  auth.setCredentials(tokens as Parameters<typeof auth.setCredentials>[0]);

  const calendar = google.calendar({ version: "v3", auth });
  const timeMin = new Date(`${ocr.date}T00:00:00`).toISOString();
  const timeMax = new Date(`${ocr.date}T23:59:59`).toISOString();
  const response = await calendar.events.list({
    calendarId: "primary",
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 50,
  });

  const events = (response.data.items ?? []).map((event) => ({
    id: event.id ?? "",
    title: event.summary ?? "제목 없는 일정",
    start: normalizeGoogleDateTime(event.start?.dateTime ?? event.start?.date ?? ""),
    end: normalizeGoogleDateTime(event.end?.dateTime ?? event.end?.date ?? ""),
    location: event.location ?? "",
    description: event.description ?? "",
  }));

  if (!ocr.time) {
    return events;
  }

  const preferred = events.filter((event) => isWithinFourHours(ocr.date, ocr.time, event));

  return preferred.length > 0 ? preferred : events;
}

function normalizeGoogleDateTime(value: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value.length === 10 ? `${value} 00:00` : value;
  }

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");

  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function isWithinFourHours(date: string | null, time: string | null, event: CalendarEvent) {
  if (!date || !time || !event.start) {
    return false;
  }

  const receiptMs = new Date(`${date}T${time}:00`).getTime();
  const startMs = new Date(event.start.replace(" ", "T")).getTime();
  const endMs = new Date(event.end.replace(" ", "T")).getTime();

  if ([receiptMs, startMs, endMs].some(Number.isNaN)) {
    return false;
  }

  const fourHours = 4 * 60 * 60 * 1000;

  return receiptMs >= startMs - fourHours && receiptMs <= endMs + fourHours;
}

