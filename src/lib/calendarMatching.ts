import type { CalendarEvent, CalendarMatch, OcrResult, Similarity } from "@/types/receipt";

export function matchCalendarEvent(ocr: OcrResult, events: CalendarEvent[]): CalendarMatch {
  if (!events.length || !ocr.date) {
    return noMatch("매칭할 일정 없음");
  }

  const scored = events
    .map((event) => ({ event, score: scoreEvent(ocr, event), reason: buildReason(ocr, event) }))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];

  if (!best || best.score < 2) {
    return noMatch("같은 날짜 일정은 있으나 직접적인 연관성이 약함");
  }

  return {
    matchedEventTitle: best.event.title,
    matchedEventStart: best.event.start,
    matchedEventEnd: best.event.end,
    matchedEventLocation: best.event.location,
    similarity: scoreToSimilarity(best.score),
    reason: best.reason,
  };
}

function scoreEvent(ocr: OcrResult, event: CalendarEvent) {
  let score = 0;

  if (ocr.date && event.start.startsWith(ocr.date)) {
    score += 2;
  }

  const minutes = getTimeDistanceMinutes(ocr.date, ocr.time, event.start, event.end);
  if (minutes !== null) {
    if (minutes <= 60) {
      score += 3;
    } else if (minutes <= 240) {
      score += 2;
    } else {
      score += 1;
    }
  }

  const textToCompare = `${event.title} ${event.location} ${event.description}`;
  const merchantScore = overlapScore(ocr.merchantName ?? "", textToCompare);
  const addressScore = overlapScore(ocr.address ?? "", textToCompare);

  score += merchantScore;
  score += addressScore;

  return score;
}

function buildReason(ocr: OcrResult, event: CalendarEvent) {
  const parts: string[] = [];

  if (ocr.date && event.start.startsWith(ocr.date)) {
    parts.push("날짜가 같음");
  }

  const minutes = getTimeDistanceMinutes(ocr.date, ocr.time, event.start, event.end);
  if (minutes !== null && minutes <= 240) {
    parts.push("사용시간이 일정 전후 4시간 안에 있음");
  }

  if (overlapScore(ocr.merchantName ?? "", `${event.title} ${event.description}`) > 0) {
    parts.push("일정명 또는 설명과 가맹점명이 일부 연관됨");
  }

  if (overlapScore(ocr.address ?? "", `${event.location} ${event.description}`) > 0) {
    parts.push("일정 장소와 영수증 주소가 일부 연관됨");
  }

  return parts.length > 0 ? parts.join(", ") : "같은 날짜 일정 중 가장 가까운 후보";
}

function scoreToSimilarity(score: number): Similarity {
  if (score >= 7) {
    return "high";
  }

  if (score >= 4) {
    return "medium";
  }

  return "low";
}

function noMatch(reason: string): CalendarMatch {
  return {
    matchedEventTitle: "",
    matchedEventStart: "",
    matchedEventEnd: "",
    matchedEventLocation: "",
    similarity: "none",
    reason,
  };
}

function getTimeDistanceMinutes(
  date: string | null,
  time: string | null,
  eventStart: string,
  eventEnd: string,
) {
  if (!date || !time) {
    return null;
  }

  const receiptTime = new Date(`${date}T${time}:00`).getTime();
  const startTime = new Date(eventStart.replace(" ", "T")).getTime();
  const endTime = new Date(eventEnd.replace(" ", "T")).getTime();

  if ([receiptTime, startTime, endTime].some(Number.isNaN)) {
    return null;
  }

  if (receiptTime >= startTime && receiptTime <= endTime) {
    return 0;
  }

  return Math.min(
    Math.abs(receiptTime - startTime),
    Math.abs(receiptTime - endTime),
  ) / 60000;
}

function overlapScore(source: string, target: string) {
  const tokens = tokenize(source);

  if (!tokens.length || !target.trim()) {
    return 0;
  }

  const normalizedTarget = normalize(target);
  const hits = tokens.filter((token) => normalizedTarget.includes(token)).length;

  return Math.min(2, hits);
}

function tokenize(value: string) {
  return normalize(value)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

