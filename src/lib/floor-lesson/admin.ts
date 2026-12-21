import { adminApiBaseUrl } from "@/lib/customer-feedback/admin";
import { ADMIN_TENANT_ID } from "@/lib/site";
import { buildFloorLessonDemoAvailability } from "./demo";
import {
  floorLessonDateRange,
  isFloorLessonResortKey,
} from "./display";
import type {
  FloorLessonAvailability,
  FloorLessonAvailabilityResult,
  FloorLessonDay,
  FloorLessonDayStatus,
  FloorLessonHourSlot,
  FloorLessonPrices,
  FloorLessonResortKey,
  FloorLessonSlot,
  FloorLessonDuration,
} from "./types";
import { FLOOR_LESSON_STATUSES } from "./types";

/** 어드민 부하 완화용 짧은 캐시(초). 1~5분 범위. */
export const FLOOR_LESSON_REVALIDATE_SECONDS = 120;

/**
 * 홈페이지 Vercel 미리보기에서만 쓰는 어드민 PR 미리보기 origin.
 * 새 env 없이 코드 상수로 고정(어드민 PR #227 미리보기).
 */
export const FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN =
  "https://admin-git-feat-lesson-availability-calendar-dj-s-projects22.vercel.app";

const FLOOR_LESSON_PATH = "/api/public/floor-lesson/availability";

function adminHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "X-Tenant-Id": ADMIN_TENANT_ID,
  };
  const token = process.env.ADMIN_API_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** preview → 어드민 미리보기, 그 외 → 기존 ADMIN_RESERVATIONS_URL 파생. */
export function resolveFloorLessonAdminBaseUrl(
  vercelEnv: string | undefined = process.env.VERCEL_ENV,
): string {
  if (vercelEnv === "preview") {
    return FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN;
  }
  return adminApiBaseUrl();
}

export function isFloorLessonPreviewEnv(
  vercelEnv: string | undefined = process.env.VERCEL_ENV,
): boolean {
  return vercelEnv === "preview";
}

export function floorLessonAvailabilityUrl(
  resort: FloorLessonResortKey,
  from: string,
  to: string,
  baseUrl: string = resolveFloorLessonAdminBaseUrl(),
  duration: FloorLessonDuration = 2,
): string {
  const url = new URL(`${baseUrl.replace(/\/$/, "")}${FLOOR_LESSON_PATH}`);
  url.searchParams.set("resort", resort);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  url.searchParams.set("tenantId", ADMIN_TENANT_ID);
  // 강습 시간(2|3|4)을 URL에 넣어 길이별로 캐시가 따로 잡히게 한다.
  url.searchParams.set("duration", String(duration));
  return url.toString();
}

function isStatus(value: unknown): value is FloorLessonDayStatus {
  return (
    typeof value === "string" &&
    (FLOOR_LESSON_STATUSES as readonly string[]).includes(value)
  );
}

function parseSlot(raw: unknown): FloorLessonSlot | null {
  if (raw == null) return null;
  if (typeof raw !== "object") return null;
  const start = (raw as { start?: unknown }).start;
  const end = (raw as { end?: unknown }).end;
  if (typeof start !== "string" || typeof end !== "string") return null;
  if (!start || !end) return null;
  return { start, end };
}

function parsePrice(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < 0) return null;
  return Math.round(value);
}

function parseNonNegInt(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return Math.floor(value);
}

function parsePrices(raw: unknown): FloorLessonPrices {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    "1:1": parsePrice(obj["1:1"]),
    "2:1": parsePrice(obj["2:1"]),
    "3:1": parsePrice(obj["3:1"]),
  };
}

function parseHourSlots(raw: unknown): FloorLessonHourSlot[] {
  if (!Array.isArray(raw)) return [];
  const slots: FloorLessonHourSlot[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const start = (row as { start?: unknown }).start;
    const end = (row as { end?: unknown }).end;
    const status = (row as { status?: unknown }).status;
    if (typeof start !== "string" || !start) continue;
    if (typeof end !== "string" || !end) continue;
    if (!isStatus(status)) continue;
    const availableTeams = parseNonNegInt(
      (row as { availableTeams?: unknown }).availableTeams,
    );
    slots.push(
      availableTeams !== undefined
        ? { start, end, status, availableTeams }
        : { start, end, status },
    );
  }
  return slots;
}

function parseDays(raw: unknown): FloorLessonDay[] {
  if (!Array.isArray(raw)) return [];
  const days: FloorLessonDay[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const date = (row as { date?: unknown }).date;
    const status = (row as { status?: unknown }).status;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      continue;
    }
    if (!isStatus(status)) continue;
    const slots = parseHourSlots((row as { slots?: unknown }).slots);
    const maxAvailableTeams = parseNonNegInt(
      (row as { maxAvailableTeams?: unknown }).maxAvailableTeams,
    );
    days.push(
      maxAvailableTeams !== undefined
        ? { date, status, maxAvailableTeams, slots }
        : { date, status, slots },
    );
  }
  return days;
}

export function normalizeFloorLessonAvailability(
  raw: unknown,
  fallbackResort: FloorLessonResortKey,
): FloorLessonAvailability | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  const data =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : body;

  const resortRaw = data.resort;
  const resort = isFloorLessonResortKey(resortRaw)
    ? resortRaw
    : fallbackResort;

  return {
    resort,
    enabled: data.enabled === true,
    durationMinutes:
      typeof data.durationMinutes === "number" &&
      Number.isFinite(data.durationMinutes) &&
      data.durationMinutes > 0
        ? Math.round(data.durationMinutes)
        : 120,
    slot: parseSlot(data.slot),
    prices: parsePrices(data.prices),
    days: parseDays(data.days),
  };
}

export type FetchFloorLessonOptions = {
  now?: Date;
  baseUrl?: string;
  vercelEnv?: string;
  fetchImpl?: typeof fetch;
  /** 강습 시간(2|3|4). 기본 2 */
  duration?: FloorLessonDuration;
};

/**
 * 어드민 강습 예약 현황 조회.
 * Next.js 서버 캐시(revalidate=120초)로 어드민 부하를 줄인다.
 */
export async function fetchFloorLessonAvailability(
  resort: FloorLessonResortKey,
  options: FetchFloorLessonOptions = {},
): Promise<FloorLessonAvailabilityResult> {
  const baseUrl =
    options.baseUrl ?? resolveFloorLessonAdminBaseUrl(options.vercelEnv);
  if (!baseUrl) {
    return { ok: false, reason: "unconfigured" };
  }

  const { from, to } = floorLessonDateRange(options.now);
  const url = floorLessonAvailabilityUrl(
    resort,
    from,
    to,
    baseUrl,
    options.duration ?? 2,
  );
  const fetchImpl = options.fetchImpl ?? fetch;

  const attempt = async (): Promise<FloorLessonAvailabilityResult | "retry"> => {
    try {
      const res = await fetchImpl(url, {
        headers: adminHeaders(),
        next: { revalidate: FLOOR_LESSON_REVALIDATE_SECONDS },
      } as RequestInit);

      // 어드민이 설정을 읽지 못해 503 을 주면 한 번 더 시도한다.
      if (res.status >= 500) {
        return "retry";
      }
      if (!res.ok) {
        return { ok: false, reason: "unavailable" };
      }

      const json = await res.json();
      const data = normalizeFloorLessonAvailability(json, resort);
      if (!data) {
        return { ok: false, reason: "unavailable" };
      }
      return { ok: true, data, source: "admin" };
    } catch {
      return "retry";
    }
  };

  const first = await attempt();
  if (first !== "retry") return first;
  await new Promise((resolve) => setTimeout(resolve, 300));
  const second = await attempt();
  if (second !== "retry") return second;
  return { ok: false, reason: "unavailable" };
}

/**
 * 페이지 로더: 어드민 API를 먼저 부르고, 실패 시 미리보기(VERCEL_ENV=preview)에서만
 * 예시 데이터로 폴백한다. 운영(production)에서는 실패 시 그대로 unavailable을 돌려준다.
 */
export async function loadFloorLessonAvailability(
  resort: FloorLessonResortKey,
  options: FetchFloorLessonOptions = {},
): Promise<FloorLessonAvailabilityResult> {
  const live = await fetchFloorLessonAvailability(resort, options);
  if (live.ok) return live;
  if (isFloorLessonPreviewEnv(options.vercelEnv)) {
    return {
      ok: true,
      data: buildFloorLessonDemoAvailability(
        resort,
        options.now,
        options.duration ?? 2,
      ),
      source: "demo",
    };
  }
  return live;
}
