import { todayYmd } from "@/lib/booking";
import { formatLessonHour } from "@/lib/hours";
import type {
  FloorLessonDay,
  FloorLessonDayStatus,
  FloorLessonHourSlot,
  FloorLessonPrices,
  FloorLessonResortKey,
  FloorLessonSlot,
} from "./types";
import { FLOOR_LESSON_DURATIONS, FLOOR_LESSON_RESORT_KEYS, type FloorLessonDuration } from "./types";

/**
 * 스키장별 정설 구간(어드민 남은자리 API와 동일).
 * 하이원 16:00~18:00, 용평 16:00~18:00. 근거가 엇갈려 더 넓은 16:00 시작으로 맞춘다.
 */
export const FLOOR_LESSON_GROOMING: Record<
  FloorLessonResortKey,
  Array<{ startHour: number; endHour: number }>
> = {
  high1: [{ startHour: 16, endHour: 18 }],
  yongpyong: [{ startHour: 16, endHour: 18 }],
};

export const FLOOR_LESSON_HOURS: Record<
  FloorLessonResortKey,
  { openHour: number; closeHour: number }
> = {
  high1: { openHour: 9, closeHour: 22 },
  yongpyong: { openHour: 8.5, closeHour: 23 },
};

/** 조회 일수(오늘 포함). 어드민 최대 62일 이내. */
export const FLOOR_LESSON_WINDOW_DAYS = 45;

export const FLOOR_LESSON_RESORTS = [
  { key: "high1" as const, label: "하이원" },
  { key: "yongpyong" as const, label: "용평" },
];

export const FLOOR_LESSON_STATUS_LABEL: Record<FloorLessonDayStatus, string> = {
  available: "여유",
  almost_full: "마감임박",
  closed: "마감",
};

export const FLOOR_LESSON_UNAVAILABLE_MESSAGE =
  "잠시 후 다시 확인해 주세요.";

export const FLOOR_LESSON_DISABLED_MESSAGE =
  "현재 안내를 준비하고 있어요. 다른 스키장을 선택해 주세요.";

export const FLOOR_LESSON_PRICE_UNSET = "가격 미정";

/** 손님 달력 화면에 붙는 미리보기 예시 배너 문구. */
export const FLOOR_LESSON_DEMO_BANNER = "예시 데이터(미리보기 전용)";

export const CALENDAR_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function isFloorLessonResortKey(
  value: unknown,
): value is FloorLessonResortKey {
  return (
    typeof value === "string" &&
    (FLOOR_LESSON_RESORT_KEYS as readonly string[]).includes(value)
  );
}

export function parseFloorLessonResort(
  value: string | string[] | undefined,
  fallback: FloorLessonResortKey = "high1",
): FloorLessonResortKey {
  const raw = Array.isArray(value) ? value[0] : value;
  return isFloorLessonResortKey(raw) ? raw : fallback;
}

export function resortLabel(key: FloorLessonResortKey): string {
  return FLOOR_LESSON_RESORTS.find((r) => r.key === key)?.label ?? key;
}

/** YYYY-MM-DD 에 일수를 더한다 (UTC 달력 기준, YMD 문자열용). */
export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** 오늘(KST)부터 windowDays일(포함) 조회 구간. */
export function floorLessonDateRange(
  now: Date = new Date(),
  windowDays: number = FLOOR_LESSON_WINDOW_DAYS,
): { from: string; to: string } {
  const from = todayYmd(now);
  const to = addDaysYmd(from, Math.max(1, windowDays) - 1);
  return { from, to };
}

export function formatFloorLessonDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const weekday = CALENDAR_WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${weekday})`;
}

export function formatFloorLessonSlot(
  slot: FloorLessonSlot | FloorLessonHourSlot | null | undefined,
): string | null {
  if (!slot || !slot.start || !slot.end) return null;
  return `${slot.start} ~ ${slot.end}`;
}

/** 시간대별 남은 자리 표시 문구: N팀 가능 / 1자리 남음 / 마감 */
export function slotAvailabilityLabel(slot: FloorLessonHourSlot): string {
  if (slot.status === "closed" || slot.availableTeams === 0) {
    return "마감";
  }
  if (slot.status === "almost_full" || slot.availableTeams === 1) {
    return "1자리 남음";
  }
  if (
    typeof slot.availableTeams === "number" &&
    Number.isFinite(slot.availableTeams) &&
    slot.availableTeams >= 2
  ) {
    return `${Math.floor(slot.availableTeams)}팀 가능`;
  }
  return statusLabel(slot.status);
}

/** 스키장 오픈~마감(포함 종료)을 durationHours 단위(stepHours 간격)로 나눈 시각 목록(데모·검증용). */
export function buildHourSlotsFromOpenClose(
  openHour: number,
  closeHour: number,
  statusForIndex: (index: number) => FloorLessonDayStatus,
  options?: {
    durationHours?: number;
    stepHours?: number;
    blocked?: Array<{ startHour: number; endHour: number }>;
    teamsForStatus?: (status: FloorLessonDayStatus, index: number) => number;
  },
): FloorLessonHourSlot[] {
  if (!Number.isFinite(openHour) || !Number.isFinite(closeHour)) return [];
  const durationHours = options?.durationHours ?? 2;
  const stepHours = options?.stepHours ?? 1;
  const blocked = options?.blocked ?? [];
  if (closeHour - openHour < durationHours) return [];

  let windows: Array<{ start: number; end: number }> = [
    { start: openHour, end: closeHour },
  ];
  for (const b of blocked) {
    const next: Array<{ start: number; end: number }> = [];
    for (const w of windows) {
      if (b.endHour <= w.start || b.startHour >= w.end) {
        next.push(w);
        continue;
      }
      if (b.startHour > w.start) next.push({ start: w.start, end: b.startHour });
      if (b.endHour < w.end) next.push({ start: b.endHour, end: w.end });
    }
    windows = next;
  }

  const slots: FloorLessonHourSlot[] = [];
  let index = 0;
  for (const w of windows) {
    for (
      let start = w.start;
      start + durationHours <= w.end + 1e-9;
      start += stepHours
    ) {
      const status = statusForIndex(index);
      const availableTeams = options?.teamsForStatus
        ? options.teamsForStatus(status, index)
        : status === "closed"
          ? 0
          : status === "almost_full"
            ? 1
            : 2;
      slots.push({
        start: formatLessonHour(start),
        end: formatLessonHour(start + durationHours),
        status,
        availableTeams,
      });
      index += 1;
    }
  }
  return slots;
}

/** slots 없거나 비어 있어도 화면이 깨지지 않게 빈 배열로 둔다. */
export function dayHourSlots(
  day: FloorLessonDay | null | undefined,
): FloorLessonHourSlot[] {
  return Array.isArray(day?.slots) ? day!.slots : [];
}

export function formatFloorLessonPrice(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return FLOOR_LESSON_PRICE_UNSET;
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export function formatFloorLessonPrices(
  prices: FloorLessonPrices | null | undefined,
): { ratio: string; label: string }[] {
  if (!prices) return [];
  return (["1:1", "2:1", "3:1"] as const).map((ratio) => ({
    ratio,
    label: formatFloorLessonPrice(prices[ratio]),
  }));
}

export function statusLabel(status: FloorLessonDayStatus): string {
  return FLOOR_LESSON_STATUS_LABEL[status];
}

/** 지난 날짜·알 수 없는 상태 제외. */
export function visibleFloorLessonDays(
  days: FloorLessonDay[],
  today: string = todayYmd(),
): FloorLessonDay[] {
  return days.filter(
    (day) =>
      typeof day.date === "string" &&
      day.date >= today &&
      (FLOOR_LESSON_STATUS_LABEL as Record<string, string>)[day.status] != null,
  );
}

export type CalendarMonthInfo = {
  year: number;
  month: number; // 1..12
  key: string; // "YYYY-MM"
  label: string; // "YYYY년 M월"
};

/** 날짜 목록에 포함된 연·월을 오름차순으로 추출한다. */
export function extractAvailableMonths(
  days: FloorLessonDay[],
): CalendarMonthInfo[] {
  const seen = new Map<string, CalendarMonthInfo>();
  for (const day of days) {
    if (typeof day.date !== "string" || day.date.length < 7) continue;
    const key = day.date.slice(0, 7);
    if (seen.has(key)) continue;
    const [y, m] = key.split("-").map(Number);
    if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) continue;
    seen.set(key, { year: y, month: m, key, label: `${y}년 ${m}월` });
  }
  return [...seen.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export type CalendarCell = {
  ymd: string | null;
  dayNumber: number | null;
};

/** 특정 연·월의 7열(일~토) 월간 달력 셀 배열을 만든다. */
export function buildCalendarMonthGrid(
  year: number,
  month: number,
): CalendarCell[] {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstDow; i += 1) {
    cells.push({ ymd: null, dayNumber: null });
  }
  const mm = String(month).padStart(2, "0");
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dd = String(d).padStart(2, "0");
    cells.push({ ymd: `${year}-${mm}-${dd}`, dayNumber: d });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ ymd: null, dayNumber: null });
  }
  return cells;
}

export function floorLessonPath(
  resort: FloorLessonResortKey,
  duration: FloorLessonDuration = 2,
): string {
  return duration === 2
    ? `/floor-lesson?resort=${resort}`
    : `/floor-lesson?resort=${resort}&duration=${duration}`;
}

/** 쿼리 값 → 강습 시간(2|3|4). 없거나 잘못된 값은 기본 2시간. */
export function parseFloorLessonDuration(
  value: string | string[] | undefined,
): FloorLessonDuration {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(String(raw ?? "").trim());
  return (FLOOR_LESSON_DURATIONS as readonly number[]).includes(n)
    ? (n as FloorLessonDuration)
    : 2;
}
