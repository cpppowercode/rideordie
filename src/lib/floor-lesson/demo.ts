import { RESORTS } from "@/lib/resorts";
import {
  addDaysYmd,
  buildHourSlotsFromOpenClose,
  floorLessonDateRange,
} from "./display";
import type {
  FloorLessonAvailability,
  FloorLessonDay,
  FloorLessonDayStatus,
  FloorLessonResortKey,
} from "./types";

/** 용평 미리보기 예시용 — 세 상태가 돌아가며 섞임. */
const YONGPYONG_STATUS_CYCLE: FloorLessonDayStatus[] = [
  "available",
  "available",
  "almost_full",
  "available",
  "closed",
  "available",
  "almost_full",
];

function resortOpenClose(resort: FloorLessonResortKey): {
  openHour: number;
  closeHour: number;
} {
  const found = RESORTS.find((r) => r.slug === resort);
  return {
    openHour: found?.hours.openHour ?? 9,
    closeHour: found?.hours.closeHour ?? 22,
  };
}

/**
 * 미리보기 폴백용 예시. 운영(VERCEL_ENV=production)에서는 호출하지 않는다.
 * 하이원: 모든 시간대 마감임박(어드민 계산과 동일하게 보여 주기 위한 예시).
 * 용평: 자리 있음·마감임박·마감 혼합.
 */
export function buildFloorLessonDemoAvailability(
  resort: FloorLessonResortKey,
  now: Date = new Date(),
): FloorLessonAvailability {
  const { openHour, closeHour } = resortOpenClose(resort);
  const { from, to } = floorLessonDateRange(now);
  const days: FloorLessonDay[] = [];
  let cursor = from;
  let dayIndex = 0;

  while (cursor <= to) {
    if (resort === "high1") {
      days.push({
        date: cursor,
        status: "almost_full",
        slots: buildHourSlotsFromOpenClose(
          openHour,
          closeHour,
          () => "almost_full",
        ),
      });
    } else {
      const dayStatus =
        YONGPYONG_STATUS_CYCLE[dayIndex % YONGPYONG_STATUS_CYCLE.length]!;
      days.push({
        date: cursor,
        status: dayStatus,
        slots: buildHourSlotsFromOpenClose(
          openHour,
          closeHour,
          (slotIndex) =>
            YONGPYONG_STATUS_CYCLE[
              (dayIndex + slotIndex) % YONGPYONG_STATUS_CYCLE.length
            ]!,
        ),
      });
    }
    cursor = addDaysYmd(cursor, 1);
    dayIndex += 1;
  }

  return {
    resort,
    enabled: true,
    durationMinutes: 60,
    slot: null,
    prices: { "1:1": null, "2:1": null, "3:1": null },
    days,
  };
}
