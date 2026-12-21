"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CALENDAR_WEEKDAYS,
  FLOOR_LESSON_DEMO_BANNER,
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  buildCalendarMonthGrid,
  dayHourSlots,
  extractAvailableMonths,
  formatFloorLessonDate,
  formatFloorLessonSlot,
  slotAvailabilityLabel,
  statusLabel,
  visibleFloorLessonDays,
} from "@/lib/floor-lesson";
import type {
  FloorLessonAvailability,
  FloorLessonAvailabilityResult,
  FloorLessonDay,
  FloorLessonDayStatus,
} from "@/lib/floor-lesson";

const DAY_BADGE_CLASS: Record<FloorLessonDayStatus, string> = {
  available: "text-brand",
  almost_full: "text-ink",
  closed: "text-muted",
};

const SLOT_PILL_CLASS: Record<FloorLessonDayStatus, string> = {
  available: "rounded-[10px] bg-ice px-2.5 py-1 text-[12px] font-semibold text-brand",
  almost_full: "rounded-[10px] bg-ink px-2.5 py-1 text-[12px] font-semibold text-white",
  closed: "rounded-[10px] bg-snow px-2.5 py-1 text-[12px] font-medium text-muted",
};

const LEGEND_ITEMS: Array<{
  status: FloorLessonDayStatus;
  dotClass: string;
}> = [
  { status: "available", dotClass: "bg-brand" },
  { status: "almost_full", dotClass: "bg-ink" },
  { status: "closed", dotClass: "bg-line" },
];

type FloorLessonAvailabilityProps = {
  result: FloorLessonAvailabilityResult;
  className?: string;
};

function SelectedDaySlots({ day }: { day: FloorLessonDay }) {
  const slots = dayHourSlots(day);

  return (
    <div
      className="overflow-hidden rounded-[16px] border border-line bg-white break-keep"
      data-testid={`floor-lesson-day-slots-${day.date}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-snow px-4 py-3.5">
        <h2 className="text-[15px] font-semibold text-ink">
          {formatFloorLessonDate(day.date)}
        </h2>
        <span className={SLOT_PILL_CLASS[day.status]}>
          {statusLabel(day.status)}
        </span>
      </div>

      {day.status === "closed" ? (
        <p
          className="px-4 py-5 text-[14px] leading-relaxed text-muted"
          data-testid={`floor-lesson-day-closed-${day.date}`}
        >
          이 날짜는 예약 가능한 강습 시간이 모두 마감되었어요.
        </p>
      ) : slots.length === 0 ? (
        <p
          className="px-4 py-5 text-[14px] leading-relaxed text-muted"
          data-testid={`floor-lesson-day-slots-empty-${day.date}`}
        >
          시간대 안내가 아직 없어요.
        </p>
      ) : (
        <ul className="divide-y divide-line px-4">
          {slots.map((slot) => {
            const label =
              formatFloorLessonSlot(slot) ?? `${slot.start} ~ ${slot.end}`;
            const teamText = slotAvailabilityLabel(slot);
            return (
              <li
                key={`${slot.start}-${slot.end}`}
                className="flex items-center justify-between gap-3 py-3"
                data-testid={`floor-lesson-slot-${day.date}-${slot.start}`}
                data-status={slot.status}
              >
                <span
                  className={
                    slot.status === "closed"
                      ? "text-[14px] font-medium text-muted line-through"
                      : "text-[14px] font-medium text-ink"
                  }
                >
                  {label}
                </span>
                <span className={`shrink-0 ${SLOT_PILL_CLASS[slot.status]}`}>
                  {teamText}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EnabledCalendarPanel({ data }: { data: FloorLessonAvailability }) {
  const days = useMemo(() => visibleFloorLessonDays(data.days), [data.days]);
  const dayByDate = useMemo(
    () => new Map(days.map((d) => [d.date, d] as const)),
    [days],
  );
  const months = useMemo(() => extractAvailableMonths(days), [days]);

  const [monthIdx, setMonthIdx] = useState(0);
  const safeMonthIdx = Math.min(monthIdx, Math.max(0, months.length - 1));
  const activeMonth = months[safeMonthIdx] ?? null;

  const [selectedDate, setSelectedDate] = useState<string>(
    () => days[0]?.date ?? "",
  );
  const activeDay =
    dayByDate.get(selectedDate) ?? days[0] ?? null;

  const cells = useMemo(
    () =>
      activeMonth
        ? buildCalendarMonthGrid(activeMonth.year, activeMonth.month)
        : [],
    [activeMonth],
  );

  if (days.length === 0 || !activeMonth) {
    return (
      <p
        className="rounded-[16px] border border-line bg-snow px-4 py-5 text-[15px] leading-relaxed text-muted break-keep"
        data-testid="floor-lesson-empty-days"
      >
        보여줄 날짜가 없어요. 잠시 후 다시 확인해 주세요.
      </p>
    );
  }

  return (
    <div className="space-y-4 break-keep" data-testid="floor-lesson-ready">
      <div
        className="overflow-hidden rounded-[16px] border border-line bg-white p-4"
        data-testid="floor-lesson-calendar"
      >
        <div className="flex items-center justify-between gap-2 pb-3">
          <button
            type="button"
            onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
            disabled={safeMonthIdx <= 0}
            aria-label="이전 달"
            data-testid="floor-lesson-month-prev"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-white text-[15px] font-semibold text-ink hover:bg-snow disabled:cursor-not-allowed disabled:opacity-40"
          >
            ‹
          </button>
          <p
            className="text-[16px] font-semibold text-ink"
            data-testid="floor-lesson-month-label"
          >
            {activeMonth.label}
          </p>
          <button
            type="button"
            onClick={() =>
              setMonthIdx((i) => Math.min(months.length - 1, i + 1))
            }
            disabled={safeMonthIdx >= months.length - 1}
            aria-label="다음 달"
            data-testid="floor-lesson-month-next"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-white text-[15px] font-semibold text-ink hover:bg-snow disabled:cursor-not-allowed disabled:opacity-40"
          >
            ›
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pb-3 text-[12px] text-muted">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.status} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className={`h-2.5 w-2.5 rounded-full ${item.dotClass}`}
              />
              <span>{statusLabel(item.status)}</span>
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[12px] font-medium text-muted">
          {CALENDAR_WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div
          className="grid grid-cols-7 gap-1"
          data-testid="floor-lesson-day-list"
        >
          {cells.map((cell, idx) => {
            if (!cell.ymd || cell.dayNumber == null) {
              return <div key={`empty-${idx}`} className="min-h-[58px]" />;
            }
            const day = dayByDate.get(cell.ymd);
            if (!day) {
              return (
                <div
                  key={cell.ymd}
                  className="flex min-h-[58px] flex-col items-center justify-start rounded-[10px] px-1 py-2 text-[13px] text-muted/40"
                >
                  <span>{cell.dayNumber}</span>
                </div>
              );
            }
            const isSelected = activeDay?.date === day.date;
            const bgClass = isSelected
              ? "border-brand bg-ice ring-1 ring-brand"
              : day.status === "almost_full"
                ? "border-line bg-snow hover:border-ink/40"
                : day.status === "closed"
                  ? "border-line/60 bg-snow/60"
                  : "border-line bg-white hover:bg-snow";

            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                aria-pressed={isSelected}
                data-testid={`floor-lesson-day-${day.date}`}
                data-status={day.status}
                className={`flex min-h-[58px] flex-col items-center justify-between rounded-[10px] border px-0.5 py-2 text-center transition-colors ${bgClass}`}
              >
                <span
                  className={
                    day.status === "closed"
                      ? "text-[13px] font-medium text-muted"
                      : "text-[13px] font-semibold text-ink"
                  }
                >
                  {cell.dayNumber}
                </span>
                <span
                  className={`text-[12px] leading-tight font-semibold ${DAY_BADGE_CLASS[day.status]}`}
                >
                  {statusLabel(day.status)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeDay ? <SelectedDaySlots day={activeDay} /> : null}
    </div>
  );
}

function SoftMessage({
  message,
  testId,
}: {
  message: string;
  testId: string;
}) {
  return (
    <div
      className="rounded-[16px] border border-line bg-snow px-4 py-8 text-center break-keep"
      data-testid={testId}
    >
      <p className="text-[16px] font-medium text-ink">{message}</p>
    </div>
  );
}

/**
 * 강습 예약 현황 월간 달력 + 날짜별 남은 시간대.
 * 외부 상담·금액·개인정보는 포함하지 않는다.
 */
export function FloorLessonAvailability({
  result,
  className = "",
}: FloorLessonAvailabilityProps) {
  let body: ReactNode;

  if (!result.ok) {
    body = (
      <SoftMessage
        message={FLOOR_LESSON_UNAVAILABLE_MESSAGE}
        testId="floor-lesson-unavailable"
      />
    );
  } else if (!result.data.enabled) {
    body = (
      <SoftMessage
        message={FLOOR_LESSON_DISABLED_MESSAGE}
        testId="floor-lesson-disabled"
      />
    );
  } else {
    body = <EnabledCalendarPanel data={result.data} />;
  }

  const showDemoBanner = result.ok && result.source === "demo";

  return (
    <section
      className={`space-y-4 break-keep ${className}`.trim()}
      data-testid="floor-lesson-availability"
      data-source={result.ok ? result.source : "unavailable"}
    >
      {showDemoBanner ? (
        <p
          className="rounded-[10px] border border-line bg-ice px-3 py-2.5 text-[13px] font-medium text-ink"
          data-testid="floor-lesson-demo-banner"
          role="status"
        >
          {FLOOR_LESSON_DEMO_BANNER}
        </p>
      ) : null}
      {body}
    </section>
  );
}
