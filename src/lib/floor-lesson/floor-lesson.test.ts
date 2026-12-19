/**
 * 바닥강습 빈자리 — 표시·날짜·어드민 fetch(mock) 단위 테스트.
 * 운영 어드민/DB 에 쓰지 않는다.
 */
import assert from "node:assert/strict";
import {
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_PRICE_UNSET,
  FLOOR_LESSON_REVALIDATE_SECONDS,
  FLOOR_LESSON_STATUS_LABEL,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  FLOOR_LESSON_WINDOW_DAYS,
  addDaysYmd,
  fetchFloorLessonAvailability,
  floorLessonAvailabilityUrl,
  floorLessonDateRange,
  floorLessonPath,
  formatFloorLessonDate,
  formatFloorLessonPrice,
  formatFloorLessonPrices,
  formatFloorLessonSlot,
  isFloorLessonResortKey,
  normalizeFloorLessonAvailability,
  parseFloorLessonResort,
  resortLabel,
  statusLabel,
  visibleFloorLessonDays,
} from "./index";

process.env.ADMIN_API_TOKEN =
  process.env.ADMIN_API_TOKEN || "test-admin-token-floor-lesson";
process.env.ADMIN_RESERVATIONS_URL =
  process.env.ADMIN_RESERVATIONS_URL ||
  "https://admin.rideordie.kr/api/reservations";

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
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_UNAVAILABLE_MESSAGE));
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_DISABLED_MESSAGE));

  // --- 가격·시각 null 처리 (지어내지 않음) ---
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

  // --- fetch mock: 성공 ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
      from: "2026-12-20",
      to: "2027-01-20",
      fetchImpl: async (input, init) => {
        const url = String(input);
        assert.ok(url.includes("/api/public/floor-lesson/availability"));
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
      assert.equal(result.data.enabled, true);
      assert.equal(result.data.prices["2:1"], null);
      assert.equal(result.data.days.length, 2);
    }
  }

  // --- fetch mock: 404 → 준비 중 ---
  {
    const result = await fetchFloorLessonAvailability("yongpyong", {
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: "not found" }), { status: 404 }),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.unavailable, true);
      assert.equal(result.status, 404);
    }
  }

  // --- fetch mock: 네트워크 오류 ---
  {
    const result = await fetchFloorLessonAvailability("high1", {
      fetchImpl: async () => {
        throw new Error("network down");
      },
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.unavailable, true);
      assert.equal(result.status, 0);
    }
  }

  // --- fetch mock: enabled=false (용평 준비) ---
  {
    const result = await fetchFloorLessonAvailability("yongpyong", {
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
    if (result.ok) assert.equal(result.data.enabled, false);
  }

  console.log("floor-lesson tests passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
