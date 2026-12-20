/** 바닥강습 공개 빈자리 API 스키마 (어드민 /api/public/floor-lesson/availability). */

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

export type FloorLessonPrices = {
  "1:1": number | null;
  "2:1": number | null;
  "3:1": number | null;
};

export type FloorLessonDay = {
  date: string;
  status: FloorLessonDayStatus;
};

export type FloorLessonAvailability = {
  resort: FloorLessonResortKey;
  enabled: boolean;
  durationMinutes: number;
  slot: FloorLessonSlot | null;
  prices: FloorLessonPrices;
  days: FloorLessonDay[];
};

/** admin = 어드민 응답, demo = 미리보기 전용 예시(운영 금지). */
export type FloorLessonDataSource = "admin" | "demo";

export type FloorLessonAvailabilityResult =
  | {
      ok: true;
      data: FloorLessonAvailability;
      source: FloorLessonDataSource;
    }
  | { ok: false; unavailable: true; status: number };
