import { addDaysYmd, floorLessonDateRange } from "./display";
import type {
  FloorLessonAvailability,
  FloorLessonDay,
  FloorLessonDayStatus,
  FloorLessonResortKey,
} from "./types";

const DEMO_STATUS_CYCLE: FloorLessonDayStatus[] = [
  "available",
  "available",
  "almost_full",
  "available",
  "closed",
  "available",
  "almost_full",
];

/**
 * 미리보기 폴백용 예시. 운영(VERCEL_ENV=production)에서는 호출하지 않는다.
 * 하이원=활성+날짜별 상태, 용평=준비 중(enabled false).
 */
export function buildFloorLessonDemoAvailability(
  resort: FloorLessonResortKey,
  now: Date = new Date(),
): FloorLessonAvailability {
  if (resort === "yongpyong") {
    return {
      resort,
      enabled: false,
      durationMinutes: 60,
      slot: null,
      prices: { "1:1": null, "2:1": null, "3:1": null },
      days: [],
    };
  }

  const { from, to } = floorLessonDateRange(now);
  const days: FloorLessonDay[] = [];
  let cursor = from;
  let i = 0;
  while (cursor <= to) {
    days.push({
      date: cursor,
      status: DEMO_STATUS_CYCLE[i % DEMO_STATUS_CYCLE.length]!,
    });
    cursor = addDaysYmd(cursor, 1);
    i += 1;
  }

  return {
    resort: "high1",
    enabled: true,
    durationMinutes: 60,
    slot: null,
    prices: { "1:1": null, "2:1": null, "3:1": null },
    days,
  };
}
