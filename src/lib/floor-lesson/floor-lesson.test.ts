/**
 * 바닥강습 빈자리 — 표시·날짜·어드민 fetch(mock)·미리보기 폴백 단위 테스트.
 * 운영 어드민/DB 에 쓰지 않는다.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FLOOR_LESSON_DEMO_BANNER,
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN,
  FLOOR_LESSON_PRICE_UNSET,
  FLOOR_LESSON_REVALIDATE_SECONDS,
  FLOOR_LESSON_STATUS_LABEL,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  FLOOR_LESSON_WINDOW_DAYS,
  addDaysYmd,
  buildFloorLessonDemoAvailability,
  fetchFloorLessonAvailability,
  floorLessonAvailabilityUrl,
  floorLessonDateRange,
  floorLessonPath,
  formatFloorLessonDate,
  formatFloorLessonPrice,
  formatFloorLessonPrices,
  formatFloorLessonSlot,
  isFloorLessonPreviewEnv,
  isFloorLessonResortKey,
  loadFloorLessonAvailability,
  normalizeFloorLessonAvailability,
  parseFloorLessonResort,
  resolveFloorLessonAdminBaseUrl,
  resortLabel,
  statusLabel,
  visibleFloorLessonDays,
} from "./index";

process.env.ADMIN_API_TOKEN =
  process.env.ADMIN_API_TOKEN || "test-admin-token-floor-lesson";
process.env.ADMIN_RESERVATIONS_URL =
  process.env.ADMIN_RESERVATIONS_URL ||
  "https://admin.rideordie.kr/api/reservations";

function readUiSource(rel: string): string {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

async function main() {
  // --- 스키장 키 (홈페이지 SSOT high1 / yongpyong) ---
  assert.equal(isFloorLessonResortKey("high1"), true);
  assert.equal(isFloorLessonResortKey("yongpyong"), true);
  assert.equal(isFloorLessonResortKey("vivaldi"), false);
  assert.equal(parseFloorLessonResort(undefined), "high1");
  assert.equal(parseFloorLessonResort("yongpyong"), "yongpyong");
  assert.equal(parseFloorLessonResort("nope"), "high1");
  assert.equal(resortLabel("high1"), "하이원");
  assert.equal(resortLabel("yongpyong"), "용평");
  assert.equal(floorLessonPath("high1"), "/floor-lesson?resort=high1");

  // --- 표시 문구 (기술 용어 없음) ---
  assert.equal(statusLabel("available"), "자리 있음");
  assert.equal(statusLabel("almost_full"), "마감임박");
  assert.equal(statusLabel("closed"), "마감");
  assert.equal(FLOOR_LESSON_STATUS_LABEL.available, "자리 있음");
  assert.equal(FLOOR_LESSON_DEMO_BANNER, "예시 데이터(미리보기 전용)");
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_UNAVAILABLE_MESSAGE));
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_DISABLED_MESSAGE));

  // --- 가격·시각 null 처리 (표시 헬퍼는 유지, 손님 UI에서는 쓰지 않음) ---
  assert.equal(formatFloorLessonPrice(null), FLOOR_LESSON_PRICE_UNSET);
  assert.equal(formatFloorLessonPrice(140000), "140,000원");
  assert.equal(formatFloorLessonSlot(null), null);
  assert.equal(formatFloorLessonSlot({ start: "10:00", end: "11:00" }), "10:00 ~ 11:00");
  assert.deepEqual(
    formatFloorLessonPrices({
      "1:1": 50000,
      "2:1": null,
      "3:1": 90000,
    }),
    [
      { ratio: "1:1", label: "50,000원" },
      { ratio: "2:1", label: FLOOR_LESSON_PRICE_UNSET },
      { ratio: "3:1", label: "90,000원" },
    ],
  );

  // --- 날짜 구간·지난 날짜 숨김 ---
  assert.ok(FLOOR_LESSON_WINDOW_DAYS >= 30 && FLOOR_LESSON_WINDOW_DAYS <= 62);
  assert.ok(
    FLOOR_LESSON_REVALIDATE_SECONDS >= 60 &&
      FLOOR_LESSON_REVALIDATE_SECONDS <= 300,
  );
  assert.equal(addDaysYmd("2026-12-20", 1), "2026-12-21");
  assert.equal(addDaysYmd("2026-12-31", 1), "2027-01-01");
  {
    const fixed = new Date("2026-12-20T05:00:00+09:00");
    const range = floorLessonDateRange(fixed, 45);
    assert.equal(range.from, "2026-12-20");
    assert.equal(range.to, addDaysYmd("2026-12-20", 44));
  }
  assert.equal(formatFloorLessonDate("2026-12-20"), "12월 20일 (일)");
  assert.deepEqual(
    visibleFloorLessonDays(
      [
        { date: "2026-12-19", status: "available" },
        { date: "2026-12-20", status: "almost_full" },
        { date: "2026-12-21", status: "closed" },
        { date: "2026-12-22", status: "available" },
      ],
      "2026-12-20",
    ).map((d) => d.date),
    ["2026-12-20", "2026-12-21", "2026-12-22"],
  );

  // --- 미리보기/운영 베이스 URL ---
  assert.equal(isFloorLessonPreviewEnv("preview"), true);
  assert.equal(isFloorLessonPreviewEnv("production"), false);
  assert.equal(isFloorLessonPreviewEnv(undefined), false);
  assert.equal(
    resolveFloorLessonAdminBaseUrl("preview"),
    FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN,
  );
  assert.equal(
    resolveFloorLessonAdminBaseUrl("production"),
    "https://admin.rideordie.kr",
  );
  assert.ok(
    FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN.includes(
      "admin-git-cursor-floor-lesson-availability",
    ),
  );

  // --- URL·정규화 ---
  {
    const url = floorLessonAvailabilityUrl(
      "high1",
      "2026-12-20",
      "2027-01-20",
      "https://admin.rideordie.kr",
    );
    assert.ok(url.startsWith("https://admin.rideordie.kr/api/public/floor-lesson/availability?"));
    assert.ok(url.includes("resort=high1"));
    assert.ok(url.includes("from=2026-12-20"));
    assert.ok(url.includes("to=2027-01-20"));
    assert.ok(!url.includes("ADMIN_API_TOKEN"));
  }

  {
    const previewUrl = floorLessonAvailabilityUrl(
      "high1",
      "2026-12-20",
      "2027-01-20",
      resolveFloorLessonAdminBaseUrl("preview"),
    );
    assert.ok(previewUrl.startsWith(`${FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN}/api/public/floor-lesson/availability?`));
  }

  {
    const normalized = normalizeFloorLessonAvailability(
      {
        resort: "high1",
        enabled: true,
        durationMinutes: 60,
        slot: null,
        prices: { "1:1": null, "2:1": null, "3:1": null },
        days: [{ date: "2026-12-20", status: "available" }],
      },
      "high1",
    );
    assert.ok(normalized);
    assert.equal(normalized!.enabled, true);
    assert.equal(normalized!.slot, null);
    assert.equal(normalized!.prices["1:1"], null);
    assert.equal(normalized!.days.length, 1);
  }

  {
    const wrapped = normalizeFloorLessonAvailability(
      {
        data: {
          resort: "yongpyong",
          enabled: false,
          durationMinutes: 60,
          slot: { start: "09:00", end: "10:00" },
          prices: { "1:1": 40000, "2:1": 70000, "3:1": null },
          days: [],
        },
      },
      "high1",
    );
    assert.ok(wrapped);
    assert.equal(wrapped!.resort, "yongpyong");
    assert.equal(wrapped!.enabled, false);
    assert.equal(wrapped!.slot?.start, "09:00");
  }

  assert.equal(normalizeFloorLessonAvailability(null, "high1"), null);
  assert.equal(normalizeFloorLessonAvailability("nope", "high1"), null);

  // --- 예시 데이터: 하이원 활성 + 세 상태, 용평 비활성 ---
  {
    const demo = buildFloorLessonDemoAvailability(
      "high1",
      new Date("2026-12-20T05:00:00+09:00"),
    );
    assert.equal(demo.enabled, true);
    assert.ok(demo.days.length >= 30);
    const statuses = new Set(demo.days.map((d) => d.status));
    assert.ok(statuses.has("available"));
    assert.ok(statuses.has("almost_full"));
    assert.ok(statuses.has("closed"));
    const yp = buildFloorLessonDemoAvailability("yongpyong");
    assert.equal(yp.enabled, false);
  }

  // --- fetch mock: 성공 (admin source) ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
      from: "2026-12-20",
      to: "2027-01-20",
      vercelEnv: "production",
      fetchImpl: async (input, init) => {
        const url = String(input);
        assert.ok(url.includes("admin.rideordie.kr/api/public/floor-lesson/availability"));
        assert.ok(url.includes("resort=high1"));
        const headers = new Headers(init?.headers);
        const token = process.env.ADMIN_API_TOKEN?.trim() || "";
        assert.equal(headers.get("Authorization"), `Bearer ${token}`);
        assert.ok(headers.get("X-Tenant-Id"));
        assert.equal(init?.method, "GET");
        assert.equal(
          (init as { next?: { revalidate?: number } } | undefined)?.next
            ?.revalidate,
          FLOOR_LESSON_REVALIDATE_SECONDS,
        );
        return new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 60,
            slot: { start: "10:00", end: "11:00" },
            prices: { "1:1": 50000, "2:1": null, "3:1": null },
            days: [
              { date: "2026-12-20", status: "available" },
              { date: "2026-12-21", status: "almost_full" },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "admin");
      assert.equal(result.data.enabled, true);
      assert.equal(result.data.prices["2:1"], null);
      assert.equal(result.data.days.length, 2);
    }
  }

  // --- preview: 어드민 미리보기 URL 호출 ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      fetchImpl: async (input) => {
        const url = String(input);
        assert.ok(url.startsWith(FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN));
        return new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 60,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [{ date: "2026-12-20", status: "available" }],
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.source, "admin");
  }

  // --- load: production 404 → unavailable, 예시 금지 ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "production",
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: "not found" }), { status: 404 }),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.unavailable, true);
      assert.equal(result.status, 404);
    }
  }

  // --- load: production 네트워크 오류 → unavailable, 예시 금지 ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "production",
      fetchImpl: async () => {
        throw new Error("network down");
      },
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.unavailable, true);
  }

  // --- load: preview 실패 → 예시 데이터 + demo source ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      now: new Date("2026-12-20T05:00:00+09:00"),
      fetchImpl: async () =>
        new Response("unauthorized", { status: 401 }),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "demo");
      assert.equal(result.data.enabled, true);
      assert.ok(result.data.days.some((d) => d.status === "available"));
      assert.ok(result.data.days.some((d) => d.status === "almost_full"));
      assert.ok(result.data.days.some((d) => d.status === "closed"));
    }
  }

  // --- load: preview 성공 → admin source (예시 아님) ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      fetchImpl: async (input) => {
        assert.ok(String(input).startsWith(FLOOR_LESSON_PREVIEW_ADMIN_ORIGIN));
        return new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 60,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [{ date: "2026-12-25", status: "almost_full" }],
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "admin");
      assert.equal(result.data.days[0]?.status, "almost_full");
    }
  }

  // --- fetch mock: enabled=false (용평 준비) ---
  {
    const result = await fetchFloorLessonAvailability("yongpyong", {
      vercelEnv: "production",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            resort: "yongpyong",
            enabled: false,
            durationMinutes: 60,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [],
          }),
          { status: 200 },
        ),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "admin");
      assert.equal(result.data.enabled, false);
    }
  }

  // --- UI: 손님 화면·컴포넌트에 상담/예약/결제/가격 표시·링크·버튼 없음 ---
  {
    const uiFiles = [
      "src/app/floor-lesson/page.tsx",
      "src/components/floor-lesson/FloorLessonAvailability.tsx",
      "src/components/floor-lesson/FloorLessonResortTabs.tsx",
    ];
    const forbidden = [
      "KakaoConsultLink",
      "KAKAO_CONSULT",
      "카톡 상담",
      "ChannelTalk",
      "예약하기",
      "결제",
      "btn-primary",
      "formatFloorLessonPrice",
      "formatFloorLessonPrices",
      "가격 미정",
      "showConsultLink",
    ];
    for (const file of uiFiles) {
      const src = readUiSource(file);
      for (const needle of forbidden) {
        assert.ok(
          !src.includes(needle),
          `${file} must not include "${needle}"`,
        );
      }
      assert.ok(!/<button\b/i.test(src), `${file} must not include <button>`);
      // 스키장 탭 Link 는 허용. 외부 상담·결제 a 태그는 금지.
      if (file.includes("FloorLessonAvailability") || file.includes("page.tsx")) {
        assert.ok(
          !/<a\b/i.test(src),
          `${file} must not include <a> (consult/payment links)`,
        );
      }
    }
    const availabilitySrc = readUiSource(
      "src/components/floor-lesson/FloorLessonAvailability.tsx",
    );
    assert.ok(availabilitySrc.includes("FLOOR_LESSON_DEMO_BANNER"));
    assert.ok(availabilitySrc.includes("자리") || availabilitySrc.includes("statusLabel"));
    assert.ok(!availabilitySrc.includes("prices"));
  }

  console.log("floor-lesson tests passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
