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
import { FLOOR_LESSON_RESORT_KEYS } from "./types";

/** 조회 일수(오늘 포함). 어드민 최대 62일 이내. */
export const FLOOR_LESSON_WINDOW_DAYS = 45;

export const FLOOR_LESSON_RESORTS = [
  { key: "high1" as const, label: "하이원" },
  { key: "yongpyong" as const, label: "용평" },
];

export const FLOOR_LESSON_STATUS_LABEL: Record<FloorLessonDayStatus, string> = {
  available: "자리 있음",
  almost_full: "마감임박",
  closed: "마감",
};

export const FLOOR_LESSON_UNAVAILABLE_MESSAGE =
  "아직 준비 중이에요. 잠시 후 다시 확인해 주세요.";

export const FLOOR_LESSON_DISABLED_MESSAGE =
  "이 스키장은 준비 중이에요. 다른 스키장을 선택해 주세요.";

export const FLOOR_LESSON_PRICE_UNSET = "가격 미정";

/** 손님 빈자리 화면에 붙는 미리보기 예시 배너 문구. */
export const FLOOR_LESSON_DEMO_BANNER = "예시 데이터(미리보기 전용)";

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;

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
  const weekday = WEEKDAY_KO[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${weekday})`;
}

export function formatFloorLessonSlot(
  slot: FloorLessonSlot | FloorLessonHourSlot | null | undefined,
): string | null {
  if (!slot || !slot.start || !slot.end) return null;
  return `${slot.start} ~ ${slot.end}`;
}

/** 스키장 오픈~마감(포함 종료)을 1시간 단위로 나눈 시각 목록(데모·검증용). */
export function buildHourSlotsFromOpenClose(
  openHour: number,
  closeHour: number,
  statusForIndex: (index: number) => FloorLessonDayStatus,
): FloorLessonHourSlot[] {
  if (!Number.isFinite(openHour) || !Number.isFinite(closeHour)) return [];
  if (closeHour - openHour < 1) return [];
  const slots: FloorLessonHourSlot[] = [];
  let index = 0;
  for (let start = openHour; start + 1 <= closeHour + 1e-9; start += 1) {
    slots.push({
      start: formatLessonHour(start),
      end: formatLessonHour(start + 1),
      status: statusForIndex(index),
    });
    index += 1;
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

export function floorLessonPath(resort: FloorLessonResortKey): string {
  return `/floor-lesson?resort=${resort}`;
}
