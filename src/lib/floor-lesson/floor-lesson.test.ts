/**
 * 강습 예약 현황(남은자리 달력) — 표시·달력 그리드·시간대·어드민 fetch(mock)·미리보기 폴백 단위 테스트.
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
  FLOOR_LESSON_RESORTS,
  FLOOR_LESSON_REVALIDATE_SECONDS,
  FLOOR_LESSON_STATUS_LABEL,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  FLOOR_LESSON_WINDOW_DAYS,
  addDaysYmd,
  buildCalendarMonthGrid,
  buildFloorLessonDemoAvailability,
  buildHourSlotsFromOpenClose,
  dayHourSlots,
  extractAvailableMonths,
  fetchFloorLessonAvailability,
  floorLessonAvailabilityUrl,
  floorLessonDateRange,
  floorLessonPath,
  parseFloorLessonDuration,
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
  slotAvailabilityLabel,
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
  // --- 스키장 키 (하이원·용평 두 탭만) ---
  assert.deepEqual(
    FLOOR_LESSON_RESORTS.map((r) => r.key),
    ["high1", "yongpyong"],
  );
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
  assert.equal(statusLabel("available"), "여유");
  assert.equal(statusLabel("almost_full"), "마감임박");
  assert.equal(statusLabel("closed"), "마감");
  assert.equal(FLOOR_LESSON_STATUS_LABEL.available, "여유");
  assert.equal(FLOOR_LESSON_DEMO_BANNER, "예시 데이터(미리보기 전용)");
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_UNAVAILABLE_MESSAGE));
  assert.ok(!/API|404|token|endpoint/i.test(FLOOR_LESSON_DISABLED_MESSAGE));

  // --- 시간대별 남은 팀 수 문구 ---
  assert.equal(
    slotAvailabilityLabel({
      start: "09:00",
      end: "11:00",
      status: "available",
      availableTeams: 2,
    }),
    "2팀 가능",
  );
  assert.equal(
    slotAvailabilityLabel({
      start: "10:30",
      end: "12:30",
      status: "available",
      availableTeams: 4,
    }),
    "4팀 가능",
  );
  assert.equal(
    slotAvailabilityLabel({
      start: "12:00",
      end: "14:00",
      status: "almost_full",
      availableTeams: 1,
    }),
    "1자리 남음",
  );
  assert.equal(
    slotAvailabilityLabel({
      start: "12:30",
      end: "14:30",
      status: "closed",
      availableTeams: 0,
    }),
    "마감",
  );

  // --- 월간 달력 헬퍼 ---
  {
    const months = extractAvailableMonths([
      { date: "2026-12-21", status: "available", slots: [] },
      { date: "2026-12-31", status: "almost_full", slots: [] },
      { date: "2027-01-01", status: "available", slots: [] },
    ]);
    assert.deepEqual(months, [
      { year: 2026, month: 12, key: "2026-12", label: "2026년 12월" },
      { year: 2027, month: 1, key: "2027-01", label: "2027년 1월" },
    ]);

    const decCells = buildCalendarMonthGrid(2026, 12);
    assert.equal(decCells.length % 7, 0);
    // 2026-12-01 is Tuesday (dow=2)
    assert.equal(decCells[0]!.ymd, null);
    assert.equal(decCells[1]!.ymd, null);
    assert.equal(decCells[2]!.ymd, "2026-12-01");
    assert.equal(decCells[2]!.dayNumber, 1);
    assert.ok(decCells.some((c) => c.ymd === "2026-12-31" && c.dayNumber === 31));
  }

  // --- 가격·시각 null 처리 (표시 헬퍼는 유지, 손님 UI에서는 쓰지 않음) ---
  assert.equal(formatFloorLessonPrice(null), FLOOR_LESSON_PRICE_UNSET);
  assert.equal(formatFloorLessonPrice(140000), "140,000원");
  assert.equal(formatFloorLessonSlot(null), null);
  assert.equal(formatFloorLessonSlot({ start: "09:00", end: "11:00" }), "09:00 ~ 11:00");
  assert.deepEqual(
    formatFloorLessonPrices({ "1:1": 50000, "2:1": null, "3:1": 90000 }),
    [
      { ratio: "1:1", label: "50,000원" },
      { ratio: "2:1", label: FLOOR_LESSON_PRICE_UNSET },
      { ratio: "3:1", label: "90,000원" },
    ],
  );

  // --- 2시간 시간대 생성 (정설 제외) ---
  {
    const slots = buildHourSlotsFromOpenClose(
      9,
      20,
      (i) => (i === 0 ? "available" : i === 1 ? "almost_full" : "closed"),
      { durationHours: 2, stepHours: 1, blocked: [{ startHour: 16, endHour: 18 }] },
    );
    assert.equal(slots[0]!.start, "09:00");
    assert.equal(slots[0]!.end, "11:00");
    assert.equal(slots[0]!.availableTeams, 2);
    assert.equal(slots[1]!.availableTeams, 1);
    assert.ok(!slots.some((s) => s.start === "15:00" || s.start === "16:00"));
    assert.ok(slots.some((s) => s.start === "18:00" && s.end === "20:00"));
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
  assert.ok(
    floorLessonAvailabilityUrl("high1", "2026-12-21", "2027-01-20", "https://admin.rideordie.kr").startsWith(
      "https://admin.rideordie.kr/api/public/floor-lesson/availability?",
    ),
  );

  // --- 응답 정규화 (availableTeams / maxAvailableTeams 보존) ---
  {
    const norm = normalizeFloorLessonAvailability(
      {
        resort: "yongpyong",
        enabled: true,
        durationMinutes: 120,
        slot: null,
        prices: { "1:1": null, "2:1": null, "3:1": null },
        days: [
          {
            date: "2026-12-21",
            status: "almost_full",
            maxAvailableTeams: 3,
            slots: [
              { start: "08:30", end: "10:30", status: "available", availableTeams: 3 },
              { start: "09:30", end: "11:30", status: "closed", availableTeams: 0 },
            ],
          },
        ],
      },
      "high1",
    );
    assert.ok(norm);
    assert.equal(norm.resort, "yongpyong");
    assert.equal(norm.durationMinutes, 120);
    assert.equal(norm.days[0]!.maxAvailableTeams, 3);
    assert.equal(norm.days[0]!.slots[0]!.availableTeams, 3);
    assert.equal(norm.days[0]!.slots[1]!.availableTeams, 0);
  }

  // --- 데모 폴백 (2시간 슬롯, 정설 제외) ---
  {
    const high1Demo = buildFloorLessonDemoAvailability("high1");
    assert.equal(high1Demo.durationMinutes, 120);
    assert.equal(high1Demo.days[0]!.slots.length, 9);
    assert.ok(high1Demo.days.every((d) => d.status !== "closed"));

    const ypDemo = buildFloorLessonDemoAvailability("yongpyong");
    assert.equal(ypDemo.durationMinutes, 120);
    assert.equal(ypDemo.days[0]!.slots.length, 11);
    const statuses = new Set(ypDemo.days.map((d) => d.status));
    assert.ok(statuses.has("available"));
    assert.ok(statuses.has("almost_full"));
    assert.ok(statuses.has("closed"));
  }

  // --- fetch / load ---
  {
    const res = await fetchFloorLessonAvailability("high1", {
      vercelEnv: "production",
      fetchImpl: async (input) => {
        const url = String(input);
        assert.ok(url.includes("admin.rideordie.kr/api/public/floor-lesson/availability"));
        return new Response(
          JSON.stringify({
            resort: "high1",
            enabled: true,
            durationMinutes: 120,
            slot: null,
            prices: { "1:1": null, "2:1": null, "3:1": null },
            days: [
              {
                date: "2026-12-25",
                status: "almost_full",
                maxAvailableTeams: 2,
                slots: [
                  { start: "12:00", end: "14:00", status: "almost_full", availableTeams: 1 },
                ],
              },
            ],
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.source, "admin");
      assert.equal(res.data.days[0]!.slots[0]!.availableTeams, 1);
    }
  }

  {
    const previewFallback = await loadFloorLessonAvailability("yongpyong", {
      vercelEnv: "preview",
      fetchImpl: async () => new Response("error", { status: 500 }),
    });
    assert.equal(previewFallback.ok, true);
    if (previewFallback.ok) {
      assert.equal(previewFallback.source, "demo");
    }
  }

  // --- UI 가드: 상담/예약/결제/가격/강사 개인정보/바닥강습 제목 없음 ---
  {
    const uiFiles = [
      "src/app/floor-lesson/page.tsx",
      "src/components/floor-lesson/FloorLessonAvailability.tsx",
      "src/components/floor-lesson/FloorLessonResortTabs.tsx",
      "src/components/floor-lesson/FloorLessonDurationTabs.tsx",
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
      "바닥강습",
      "금인혜",
      "문찬영",
      "채희중",
      "한지웅",
      "박지성",
      "snopro",
    ];
    for (const file of uiFiles) {
      const src = readUiSource(file);
      for (const needle of forbidden) {
        assert.ok(
          !src.includes(needle),
          `${file} must not include "${needle}"`,
        );
      }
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
    assert.ok(availabilitySrc.includes("floor-lesson-calendar"));
    assert.ok(availabilitySrc.includes("slotAvailabilityLabel"));
    assert.ok(!availabilitySrc.includes("prices"));
  }

  // --- 정설 겹침 없음 + 강습 시간 2·3·4시간 (예시 데이터·요청 URL) ---
  {
    const clock = (c: string) => {
      const [h, m] = c.split(":").map(Number);
      return h + m / 60;
    };
    const expected: Record<string, number> = {
      "high1-2": 9, "high1-3": 7, "high1-4": 5,
      "yongpyong-2": 11, "yongpyong-3": 9, "yongpyong-4": 7,
    };
    for (const resort of ["high1", "yongpyong"] as const) {
      for (const dur of [2, 3, 4] as const) {
        const demo = buildFloorLessonDemoAvailability(resort, new Date("2026-12-21T03:00:00Z"), dur);
        assert.equal(demo.durationMinutes, dur * 60);
        for (const day of demo.days) {
          assert.equal(day.slots.length, expected[resort + "-" + dur], resort + " " + dur);
          for (const slot of day.slots) {
            const st = clock(slot.start);
            const en = clock(slot.end);
            assert.equal(en - st, dur);
            assert.ok(!(st < 18 && en > (resort === "high1" ? 16 : 16.5)), resort + " " + dur + " " + slot.start);
            assert.ok(en <= (resort === "high1" ? 22 : 23));
          }
        }
      }
    }
    assert.equal(parseFloorLessonDuration(undefined), 2);
    assert.equal(parseFloorLessonDuration("3"), 3);
    assert.equal(parseFloorLessonDuration("4"), 4);
    assert.equal(parseFloorLessonDuration("9"), 2);
    assert.equal(floorLessonPath("yongpyong", 4), "/floor-lesson?resort=yongpyong&duration=4");
    assert.equal(floorLessonPath("high1", 2), "/floor-lesson?resort=high1");

    const seen: string[] = [];
    for (const dur of [2, 3, 4] as const) {
      await fetchFloorLessonAvailability("yongpyong", {
        vercelEnv: "production",
        duration: dur,
        fetchImpl: async (input) => {
          seen.push(String(input));
          return new Response(JSON.stringify({ resort: "yongpyong", enabled: true, durationMinutes: dur * 60, slot: null, prices: {}, days: [] }), { status: 200 });
        },
      });
    }
    assert.equal(new Set(seen).size, 3);
    seen.forEach((u, i) => assert.ok(u.includes("duration=" + (i + 2)), u));

    const fb = await loadFloorLessonAvailability("high1", {
      vercelEnv: "preview",
      duration: 3,
      fetchImpl: async () => new Response("x", { status: 500 }),
    });
    assert.ok(fb.ok && fb.source === "demo" && fb.data.durationMinutes === 180);
    const prod = await loadFloorLessonAvailability("high1", {
      vercelEnv: "production",
      duration: 3,
      fetchImpl: async () => new Response("x", { status: 500 }),
    });
    assert.equal(prod.ok, false);

    const page = readUiSource("src/app/floor-lesson/page.tsx");
    assert.ok(page.includes("FloorLessonDurationTabs"));
    assert.ok(page.includes("{ duration }"));
  }


  // --- 어드민 설정 조회 실패(503): 한 번 더 시도, 그래도 실패면 '잠시 후 다시 확인' ---
  {
    let n = 0;
    const recovered = await loadFloorLessonAvailability("yongpyong", {
      vercelEnv: "production",
      fetchImpl: async () => {
        n += 1;
        if (n === 1) return new Response(JSON.stringify({ ok: false, error: "unavailable" }), { status: 503 });
        return new Response(JSON.stringify({ resort: "yongpyong", enabled: true, durationMinutes: 120, slot: null, prices: {}, days: [] }), { status: 200 });
      },
    });
    assert.equal(n, 2);
    assert.ok(recovered.ok && recovered.source === "admin" && recovered.data.enabled === true);

    let m = 0;
    const failed = await loadFloorLessonAvailability("yongpyong", {
      vercelEnv: "production",
      fetchImpl: async () => {
        m += 1;
        return new Response(JSON.stringify({ ok: false, error: "unavailable" }), { status: 503 });
      },
    });
    assert.equal(m, 2);
    assert.equal(failed.ok, false);

    const ui = readUiSource("src/components/floor-lesson/FloorLessonAvailability.tsx");
    assert.ok(ui.includes("FLOOR_LESSON_UNAVAILABLE_MESSAGE"));
    const display = readUiSource("src/lib/floor-lesson/display.ts");
    assert.ok(display.includes('"잠시 후 다시 확인해 주세요."'));
  }

  console.log("floor-lesson tests passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
