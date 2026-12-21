import {
  FLOOR_LESSON_GROOMING,
  FLOOR_LESSON_HOURS,
  addDaysYmd,
  buildHourSlotsFromOpenClose,
  floorLessonDateRange,
} from "./display";
import type {
  FloorLessonAvailability,
  FloorLessonDay,
  FloorLessonDayStatus,
  FloorLessonDuration,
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
 * 미리보기 폴백용 예시. 미리보기(VERCEL_ENV=preview)에서 어드민 조회가 실패했을 때만 쓴다.
 * 실제 계산과 같이 고른 강습 시간(2|3|4) 칸을 1시간 간격 시작으로 만들고,
 * 정설 시간(하이원 16:00~18:00, 용평 16:30~18:00)과 겹치는 칸·운영 종료를 넘는 칸은 넣지 않는다.
 */
export function buildFloorLessonDemoAvailability(
  resort: FloorLessonResortKey,
  now: Date = new Date(),
  duration: FloorLessonDuration = 2,
): FloorLessonAvailability {
  const { from, to } = floorLessonDateRange(now);
  const { openHour, closeHour } = FLOOR_LESSON_HOURS[resort];
  const blocked = FLOOR_LESSON_GROOMING[resort];
  const days: FloorLessonDay[] = [];
  let cursor = from;
  let dayIndex = 0;

  while (cursor <= to) {
    if (resort === "high1") {
      const dayStatus = HIGH1_DAY_CYCLE[dayIndex % HIGH1_DAY_CYCLE.length]!;
      const slots = buildHourSlotsFromOpenClose(
        openHour,
        closeHour,
        (slotIndex) =>
          dayStatus === "almost_full" && slotIndex % 3 === 0
            ? "almost_full"
            : "available",
        {
          durationHours: duration,
          stepHours: 1,
          blocked,
          teamsForStatus: (st) => (st === "almost_full" ? 1 : 2),
        },
      );
      days.push({ date: cursor, status: dayStatus, maxAvailableTeams: 2, slots });
    } else {
      const dayStatus =
        YONGPYONG_DAY_CYCLE[dayIndex % YONGPYONG_DAY_CYCLE.length]!;
      const slots = buildHourSlotsFromOpenClose(
        openHour,
        closeHour,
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
          durationHours: duration,
          stepHours: 1,
          blocked,
          teamsForStatus: (st, idx) =>
            st === "closed" ? 0 : st === "almost_full" ? 1 : 2 + (idx % 3),
        },
      );
      const maxAvailableTeams = slots.reduce(
        (m, s) => Math.max(m, s.availableTeams ?? 0),
        0,
      );
      days.push({ date: cursor, status: dayStatus, maxAvailableTeams, slots });
    }
    cursor = addDaysYmd(cursor, 1);
    dayIndex += 1;
  }

  return {
    resort,
    enabled: true,
    durationMinutes: duration * 60,
    slot: null,
    prices: { "1:1": null, "2:1": null, "3:1": null },
    days,
  };
}
