import type { MockCalendarMatch } from "@/types/receipt";

const samples: MockCalendarMatch[] = [
  {
    matchedEventTitle: "신한은행 소비자보호부 미팅",
    matchedEventStart: "2026-06-01 11:00",
    matchedEventEnd: "2026-06-01 12:00",
    matchedEventLocation: "신한은행 본점",
    similarity: "medium",
    reason: "사용일자와 시간대가 유사함",
  },
  {
    matchedEventTitle: "마케팅 주간 정리",
    matchedEventStart: "2026-06-02 09:30",
    matchedEventEnd: "2026-06-02 10:30",
    matchedEventLocation: "본사 회의실 A",
    similarity: "high",
    reason: "사용일자와 장소가 유사함",
  },
  {
    matchedEventTitle: "파트너사 저녁 미팅",
    matchedEventStart: "2026-06-03 18:30",
    matchedEventEnd: "2026-06-03 20:00",
    matchedEventLocation: "을지로",
    similarity: "high",
    reason: "사용일자와 시간대가 유사함",
  },
  {
    matchedEventTitle: "내부 검토 회의",
    matchedEventStart: "2026-06-04 10:00",
    matchedEventEnd: "2026-06-04 11:00",
    matchedEventLocation: "온라인",
    similarity: "low",
    reason: "일자는 같지만 시간대와 장소 근거가 약함",
  },
];

export function generateMockCalendarMatch(index: number): MockCalendarMatch {
  return samples[index % samples.length];
}

