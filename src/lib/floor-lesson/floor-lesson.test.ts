/**
 * 바닥강습 빈자리 — 표시·시간대·어드민 fetch(mock)·미리보기 폴백 단위 테스트.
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
  buildHourSlotsFromOpenClose,
  dayHourSlots,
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

  // --- 1시간 시간대 생성 ---
  {
    const slots = buildHourSlotsFromOpenClose(9, 12, (i) =>
      i === 0 ? "available" : i === 1 ? "almost_full" : "closed",
    );
    assert.deepEqual(slots, [
      { start: "09:00", end: "10:00", status: "available" },
      { start: "10:00", end: "11:00", status: "almost_full" },
      { start: "11:00", end: "12:00", status: "closed" },
    ]);
  }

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
        { date: "2026-12-19", status: "available", slots: [] },
        { date: "2026-12-20", status: "almost_full", slots: [] },
        { date: "2026-12-21", status: "closed", slots: [] },
        { date: "2026-12-22", status: "available", slots: [] },
      ],
      "2026-12-20",
    ).map((d) => d.date),
    ["2026-12-20", "2026-12-21", "2026-12-22"],
  );

  // --- slots 없어도 깨지지 않음 ---
  assert.deepEqual(
    dayHourSlots({ date: "2026-12-20", status: "available", slots: [] }),
    [],
  );
  assert.deepEqual(
    dayHourSlots({
      date: "2026-12-20",
      status: "available",
      slots: undefined as unknown as [],
    }),
    [],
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

  // --- URL·정규화 (slots 포함 / 미포함) ---
  {
    const url = floorLessonAvailabilityUrl(
      "high1",
      "2026-12-20",
      "2027-01-20",
      "https://admin.rideordie.kr",
    );
    assert.ok(url.startsWith("https://admin.rideordie.kr/api/public/floor-lesson/availability?"));
    assert.ok(!url.includes("ADMIN_API_TOKEN"));
  }

  {
    const withSlots = normalizeFloorLessonAvailability(
      {
        resort: "high1",
        enabled: true,
        durationMinutes: 60,
        slot: null,
        prices: { "1:1": null, "2:1": null, "3:1": null },
        days: [
          {
            date: "2026-12-20",
            status: "almost_full",
            slots: [
              { start: "09:00", end: "10:00", status: "almost_full" },
              { start: "10:00", end: "11:00", status: "almost_full" },
            ],
          },
        ],
      },
      "high1",
    );
    assert.ok(withSlots);
    assert.equal(withSlots!.days[0]!.slots.length, 2);
    assert.equal(withSlots!.days[0]!.slots[0]!.status, "almost_full");
  }

  {
    const withoutSlots = normalizeFloorLessonAvailability(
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
    assert.ok(withoutSlots);
    assert.deepEqual(withoutSlots!.days[0]!.slots, []);
    assert.equal(withoutSlots!.days[0]!.status, "available");
  }

  assert.equal(normalizeFloorLessonAvailability(null, "high1"), null);

  // --- 예시 데이터: 하이원=전부 마감임박, 용평=세 상태 혼합 ---
  {
    const high1 = buildFloorLessonDemoAvailability(
      "high1",
      new Date("2026-12-20T05:00:00+09:00"),
    );
    assert.equal(high1.enabled, true);
    assert.ok(high1.days.length >= 30);
    assert.ok(high1.days.every((d) => d.status === "almost_full"));
    assert.ok(high1.days.every((d) => d.slots.length >= 10));
    assert.ok(
      high1.days.every((d) => d.slots.every((s) => s.status === "almost_full")),
    );
    assert.equal(high1.days[0]!.slots[0]!.start, "09:00");
  }
  {
    const yp = buildFloorLessonDemoAvailability(
      "yongpyong",
      new Date("2026-12-20T05:00:00+09:00"),
    );
    assert.equal(yp.enabled, true);
    assert.ok(yp.days.length >= 30);
    const dayStatuses = new Set(yp.days.map((d) => d.status));
    assert.ok(dayStatuses.has("available"));
    assert.ok(dayStatuses.has("almost_full"));
    assert.ok(dayStatuses.has("closed"));
    const slotStatuses = new Set(
      yp.days.flatMap((d) => d.slots.map((s) => s.status)),
    );
    assert.ok(slotStatuses.has("available"));
    assert.ok(slotStatuses.has("almost_full"));
    assert.ok(slotStatuses.has("closed"));
  }

  // --- fetch mock: 성공 (admin source, 시간대) ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
      from: "2026-12-20",
      to: "2027-01-20",
      vercelEnv: "production",
      fetchImpl: async (input, init) => {
        const url = String(input);
        assert.ok(url.includes("admin.rideordie.kr/api/public/floor-lesson/availability"));
        const headers = new Headers(init?.headers);
        const token = process.env.ADMIN_API_TOKEN?.trim() || "";
        assert.equal(headers.get("Authorization"), `Bearer ${token}`);
        return new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 60,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [
              {
                date: "2026-12-20",
                status: "almost_full",
                slots: [
                  { start: "09:00", end: "10:00", status: "almost_full" },
                  { start: "10:00", end: "11:00", status: "almost_full" },
                ],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "admin");
      assert.equal(result.data.days[0]!.slots.length, 2);
    }
  }

  // --- preview: 어드민 미리보기 URL ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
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
            days: [
              {
                date: "2026-12-20",
                status: "almost_full",
                slots: [{ start: "09:00", end: "10:00", status: "almost_full" }],
              },
            ],
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.source, "admin");
  }

  // --- load: production 실패 → 예시 금지 ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "production",
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: "not found" }), { status: 404 }),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.unavailable, true);
  }

  // --- load: preview 실패 → 예시(하이원 전부 마감임박) ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      now: new Date("2026-12-20T05:00:00+09:00"),
      fetchImpl: async () => new Response("unauthorized", { status: 401 }),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "demo");
      assert.ok(
        result.data.days.every((d) =>
          d.slots.every((s) => s.status === "almost_full"),
        ),
      );
    }
  }

  // --- load: preview 용평 실패 → 예시 혼합 ---
  {
    const result = await loadFloorLessonAvailability("yongpyong", {
      vercelEnv: "preview",
      now: new Date("2026-12-20T05:00:00+09:00"),
      fetchImpl: async () => {
        throw new Error("network");
      },
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "demo");
      const statuses = new Set(
        result.data.days.flatMap((d) => d.slots.map((s) => s.status)),
      );
      assert.ok(statuses.has("available"));
      assert.ok(statuses.has("almost_full"));
      assert.ok(statuses.has("closed"));
    }
  }

  // --- load: preview 성공 → admin ---
  {
    const result = await loadFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 60,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [
              {
                date: "2026-12-25",
                status: "almost_full",
                slots: [{ start: "14:00", end: "15:00", status: "almost_full" }],
              },
            ],
          }),
          { status: 200 },
        ),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.source, "admin");
      assert.equal(result.data.days[0]!.slots[0]!.start, "14:00");
    }
  }

  // --- UI: 상담/예약/결제/가격 없고, 날짜 펼침·시간대만 ---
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
    assert.ok(availabilitySrc.includes("<details"));
    assert.ok(availabilitySrc.includes("dayHourSlots"));
    assert.ok(!availabilitySrc.includes("prices"));
  }

  console.log("floor-lesson tests passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
