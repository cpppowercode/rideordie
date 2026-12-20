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
} from "./types";
import { FLOOR_LESSON_STATUSES } from "./types";

/** 어드민 부하 완화용 짧은 캐시(초). 1~5분 범위. */
export const FLOOR_LESSON_REVALIDATE_SECONDS = 120;

/**
 * 홈페이지 Vercel 미리보기에서만 쓰는 어드민 PR 미리보기 origin.
 * 새 env 없이 코드 상수로 고정(어드민 PR #215 미리보기).
 */
export const FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN =
  "https://admin-git-cursor-floor-lesson-availability-50cc-dj-s-projects22.vercel.app";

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
): string {
  const url = new URL(`${baseUrl.replace(/\/$/, "")}${FLOOR_LESSON_PATH}`);
  url.searchParams.set("resort", resort);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  url.searchParams.set("tenantId", ADMIN_TENANT_ID);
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
  return value;
}

function parsePrices(raw: unknown): FloorLessonPrices {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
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
    slots.push({ start, end, status });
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
    if (typeof date !== "string" || !isStatus(status)) continue;
    // slots 필드가 없거나 깨져도 날짜 요약만으로 표시 가능
    const slots = parseHourSlots((row as { slots?: unknown }).slots);
    days.push({ date, status, slots });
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
      Number.isFinite(data.durationMinutes)
        ? data.durationMinutes
        : 60,
    slot: parseSlot(data.slot),
    prices: parsePrices(data.prices),
    days: parseDays(data.days),
  };
}

export type FetchFloorLessonOptions = {
  from?: string;
  to?: string;
  now?: Date;
  fetchImpl?: typeof fetch;
  /** 테스트·명시 주입용. 기본은 process.env.VERCEL_ENV */
  vercelEnv?: string;
  /** 테스트용 베이스 URL 덮어쓰기 */
  baseUrl?: string;
};

/**
 * 어드민 공개 빈자리 API.
 * 404·네트워크·파싱 실패는 unavailable 로 돌려 화면이 깨지지 않게 한다.
 * ADMIN_API_TOKEN·ADMIN_RESERVATIONS_URL(베이스 파생)·ADMIN_TENANT_ID 만 사용.
 * preview 에서는 어드민 PR 미리보기 origin 을 쓴다.
 */
export async function fetchFloorLessonAvailability(
  resort: FloorLessonResortKey,
  options?: FetchFloorLessonOptions,
): Promise<FloorLessonAvailabilityResult> {
  const range = floorLessonDateRange(options?.now);
  const from = options?.from ?? range.from;
  const to = options?.to ?? range.to;
  const fetchImpl = options?.fetchImpl ?? fetch;
  const vercelEnv = options?.vercelEnv ?? process.env.VERCEL_ENV;
  const baseUrl =
    options?.baseUrl ?? resolveFloorLessonAdminBaseUrl(vercelEnv);
  const url = floorLessonAvailabilityUrl(resort, from, to, baseUrl);

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: adminHeaders(),
      next: { revalidate: FLOOR_LESSON_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return { ok: false, unavailable: true, status: 0 };
  }

  if (
    response.status === 404 ||
    response.status === 401 ||
    response.status === 403 ||
    response.status === 501 ||
    response.status === 502 ||
    response.status === 503
  ) {
    return { ok: false, unavailable: true, status: response.status };
  }

  if (!response.ok) {
    return { ok: false, unavailable: true, status: response.status };
  }

  const parsed = await response.json().catch(() => null);
  const data = normalizeFloorLessonAvailability(parsed, resort);
  if (!data) {
    return { ok: false, unavailable: true, status: response.status };
  }

  return { ok: true, data, source: "admin" };
}

/**
 * 페이지·임베드용. preview 에서만 어드민 실패 시 예시 데이터 폴백.
 * production·그 외에서는 예시 데이터를 절대 쓰지 않는다.
 */
export async function loadFloorLessonAvailability(
  resort: FloorLessonResortKey,
  options?: FetchFloorLessonOptions,
): Promise<FloorLessonAvailabilityResult> {
  const vercelEnv = options?.vercelEnv ?? process.env.VERCEL_ENV;
  const result = await fetchFloorLessonAvailability(resort, {
    ...options,
    vercelEnv,
  });

  if (result.ok) return result;

  if (isFloorLessonPreviewEnv(vercelEnv)) {
    return {
      ok: true,
      data: buildFloorLessonDemoAvailability(resort, options?.now),
      source: "demo",
    };
  }

  return result;
}
