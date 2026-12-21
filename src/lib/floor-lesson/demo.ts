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

const HIGH1_DAY_CYCLE: FloorLessonDayStatus[] = [
  "almost_full",
  "available",
  "almost_full",
  "available",
  "almost_full",
  "available",
  "available",
];

const YONGPYONG_DAY_CYCLE: FloorLessonDayStatus[] = [
  "almost_full",
  "available",
  "almost_full",
  "available",
  "closed",
  "available",
  "almost_full",
];

/**
 * 미리보기 폴백용 예시. 운영(VERCEL_ENV=production)에서는 호출하지 않는다.
 */
export function buildFloorLessonDemoAvailability(
  resort: FloorLessonResortKey,
  now: Date = new Date(),
): FloorLessonAvailability {
  const { from, to } = floorLessonDateRange(now);
  const days: FloorLessonDay[] = [];
  let cursor = from;
  let dayIndex = 0;

  while (cursor <= to) {
    if (resort === "high1") {
      const dayStatus = HIGH1_DAY_CYCLE[dayIndex % HIGH1_DAY_CYCLE.length]!;
      const slots = buildHourSlotsFromOpenClose(
        9,
        22,
        (slotIndex) =>
          dayStatus === "almost_full" && slotIndex % 3 === 0
            ? "almost_full"
            : "available",
        {
          durationHours: 2,
          stepHours: 1,
          blocked: [{ startHour: 16, endHour: 18 }],
          teamsForStatus: (st) => (st === "almost_full" ? 1 : 2),
        },
      );
      days.push({
        date: cursor,
        status: dayStatus,
        maxAvailableTeams: 2,
        slots,
      });
    } else {
      const dayStatus =
        YONGPYONG_DAY_CYCLE[dayIndex % YONGPYONG_DAY_CYCLE.length]!;
      const slots = buildHourSlotsFromOpenClose(
        8.5,
        23,
        (slotIndex) => {
          if (dayStatus === "closed") return "closed";
          if (dayStatus === "almost_full") {
            return slotIndex % 4 === 0
              ? "closed"
              : slotIndex % 2 === 0
                ? "almost_full"
                : "available";
          }
          return "available";
        },
        {
          durationHours: 2,
          stepHours: 1,
          blocked: [{ startHour: 16.5, endHour: 18 }],
          teamsForStatus: (st, idx) =>
            st === "closed" ? 0 : st === "almost_full" ? 1 : 2 + (idx % 3),
        },
      );
      const maxAvailableTeams = slots.reduce(
        (m, s) => Math.max(m, s.availableTeams ?? 0),
        0,
      );
      days.push({
        date: cursor,
        status: dayStatus,
        maxAvailableTeams,
        slots,
      });
    }
    cursor = addDaysYmd(cursor, 1);
    dayIndex += 1;
  }

  return {
    resort,
    enabled: true,
    durationMinutes: 120,
    slot: null,
    prices: { "1:1": null, "2:1": null, "3:1": null },
    days,
  };
}
