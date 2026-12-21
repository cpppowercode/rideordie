/** 강습 예약 현황(남은자리 달력) 공개 API 스키마 (어드민 /api/public/floor-lesson/availability). */

export const FLOOR_LESSON_DURATIONS = [2, 3, 4] as const;
export type FloorLessonDuration = (typeof FLOOR_LESSON_DURATIONS)[number];

export const FLOOR_LESSON_RESORT_KEYS = ["high1", "yongpyong"] as const;
export type FloorLessonResortKey = (typeof FLOOR_LESSON_RESORT_KEYS)[number];

export const FLOOR_LESSON_STATUSES = [
  "available",
  "almost_full",
  "closed",
] as const;
export type FloorLessonDayStatus = (typeof FLOOR_LESSON_STATUSES)[number];

export type FloorLessonSlot = {
  start: string;
  end: string;
};

/** 강습 시간대 하나의 상태·남은 팀 수 (개인정보 없음). */
export type FloorLessonHourSlot = {
  start: string;
  end: string;
  status: FloorLessonDayStatus;
  availableTeams?: number;
};

export type FloorLessonPrices = {
  "1:1": number | null;
  "2:1": number | null;
  "3:1": number | null;
};

export type FloorLessonDay = {
  date: string;
  status: FloorLessonDayStatus;
  maxAvailableTeams?: number;
  slots: FloorLessonHourSlot[];
};

export type FloorLessonAvailability = {
  resort: FloorLessonResortKey;
  enabled: boolean;
  durationMinutes: number;
  slot: FloorLessonSlot | null;
  prices: FloorLessonPrices;
  days: FloorLessonDay[];
};

/** 'admin' = 어드민 API 실데이터, 'demo' = 미리보기 전용 폴백 예시. */
export type FloorLessonDataSource = "admin" | "demo";

export type FloorLessonAvailabilityResult =
  | { ok: true; data: FloorLessonAvailability; source: FloorLessonDataSource }
  | { ok: false; reason: "unconfigured" | "unavailable" };
