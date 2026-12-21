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

const LEGEND_ITEMS: FloorLessonDayStatus[] = ["available", "almost_full", "closed"];

/** 날짜 칸은 좁아서 짧은 라벨을 쓴다. 전체 이름은 범례와 스크린리더(aria-label)에 쓴다. */
const DAY_CELL_LABEL: Record<FloorLessonDayStatus, string> = {
  available: "여유",
  almost_full: "임박",
  closed: "마감",
};

type FloorLessonAvailabilityProps = {
  result: FloorLessonAvailabilityResult;
  className?: string;
};

function Chevron({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "prev" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"} />
    </svg>
  );
}

function StatusPill({ status, text }: { status: FloorLessonDayStatus; text: string }) {
  return <span className={"fl-pill fl-st-" + status}>{text}</span>;
}

function SelectedDaySlots({ day }: { day: FloorLessonDay }) {
  const slots = dayHourSlots(day);

  return (
    <div
      key={day.date}
      className="fl-card fl-swap"
      data-testid={"floor-lesson-day-slots-" + day.date}
    >
      <div className="fl-day-head">
        <h2 className="fl-day-title">{formatFloorLessonDate(day.date)}</h2>
        <StatusPill status={day.status} text={statusLabel(day.status)} />
      </div>

      {day.status === "closed" ? (
        <p className="fl-note" data-testid={"floor-lesson-day-closed-" + day.date}>
          이 날짜는 예약 가능한 강습 시간이 모두 마감되었어요.
        </p>
      ) : slots.length === 0 ? (
        <p className="fl-note" data-testid={"floor-lesson-day-slots-empty-" + day.date}>
          시간대 안내가 아직 없어요.
        </p>
      ) : (
        <ul className="fl-slots">
          {slots.map((slot) => {
            const label =
              formatFloorLessonSlot(slot) ?? slot.start + " ~ " + slot.end;
            const teamText = slotAvailabilityLabel(slot);
            return (
              <li
                key={slot.start + "-" + slot.end}
                className="fl-slot"
                data-testid={"floor-lesson-slot-" + day.date + "-" + slot.start}
                data-status={slot.status}
              >
                <span className="fl-slot-time">{label}</span>
                <StatusPill status={slot.status} text={teamText} />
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
      <p className="fl-empty" data-testid="floor-lesson-empty-days">
        보여줄 날짜가 없어요. 잠시 후 다시 확인해 주세요.
      </p>
    );
  }

  return (
    <div className="fl-stack" data-testid="floor-lesson-ready">
      <div className="fl-card fl-card-pad" data-testid="floor-lesson-calendar">
        <div className="fl-cal-head">
          <button
            type="button"
            onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
            disabled={safeMonthIdx <= 0}
            aria-label="이전 달"
            data-testid="floor-lesson-month-prev"
            className="fl-nav"
          >
            <Chevron dir="prev" />
          </button>
          <p key={activeMonth.key} className="fl-month fl-fade" data-testid="floor-lesson-month-label">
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
            className="fl-nav"
          >
            <Chevron dir="next" />
          </button>
        </div>

        <div className="fl-legend" aria-label="표시 안내">
          {LEGEND_ITEMS.map((status) => (
            <span key={status} className={"fl-st-" + status}>
              {statusLabel(status)}
            </span>
          ))}
        </div>

        <div className="fl-week" aria-hidden>
          {CALENDAR_WEEKDAYS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div key={activeMonth.key} className="fl-grid fl-fade" data-testid="floor-lesson-day-list">
          {cells.map((cell, idx) => {
            if (!cell.ymd || cell.dayNumber == null) {
              return <div key={"empty-" + idx} className="fl-cell-empty" />;
            }
            const day = dayByDate.get(cell.ymd);
            if (!day) {
              return (
                <div key={cell.ymd} className="fl-cell-out">
                  <span>{cell.dayNumber}</span>
                </div>
              );
            }
            const isSelected = activeDay?.date === day.date;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                aria-pressed={isSelected}
                data-testid={"floor-lesson-day-" + day.date}
                data-status={day.status}
                aria-label={cell.dayNumber + "일 " + statusLabel(day.status)}
                className="fl-day"
              >
                <span className="fl-day-num">{cell.dayNumber}</span>
                <span aria-hidden className={"fl-day-status fl-st-" + day.status}>
                  {DAY_CELL_LABEL[day.status]}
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
    <div className="fl-card fl-msg" data-testid={testId}>
      <p>{message}</p>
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
      className={"fl-scope fl-stack " + className.trim()}
      data-testid="floor-lesson-availability"
      data-source={result.ok ? result.source : "unavailable"}
    >
      {showDemoBanner ? (
        <p className="fl-demo" data-testid="floor-lesson-demo-banner" role="status">
          {FLOOR_LESSON_DEMO_BANNER}
        </p>
      ) : null}
      {body}
    </section>
  );
}
