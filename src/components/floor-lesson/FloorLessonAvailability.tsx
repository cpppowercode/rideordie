import type { ReactNode } from "react";
import {
  FLOOR_LESSON_DEMO_BANNER,
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  dayHourSlots,
  formatFloorLessonDate,
  formatFloorLessonSlot,
  statusLabel,
  visibleFloorLessonDays,
} from "@/lib/floor-lesson";
import type {
  FloorLessonAvailability,
  FloorLessonAvailabilityResult,
  FloorLessonDay,
  FloorLessonDayStatus,
} from "@/lib/floor-lesson";

const STATUS_CLASS: Record<FloorLessonDayStatus, string> = {
  available: "text-brand",
  almost_full: "text-ink",
  closed: "text-muted",
};

type FloorLessonAvailabilityProps = {
  result: FloorLessonAvailabilityResult;
  className?: string;
};

function DaySlots({ day }: { day: FloorLessonDay }) {
  const slots = dayHourSlots(day);
  if (slots.length === 0) {
    return (
      <p
        className="px-4 pb-3.5 text-[13px] leading-relaxed text-muted"
        data-testid={`floor-lesson-day-slots-empty-${day.date}`}
      >
        시간대 안내가 아직 없어요.
      </p>
    );
  }

  return (
    <ul
      className="space-y-0 border-t border-line bg-snow px-2 py-2"
      data-testid={`floor-lesson-day-slots-${day.date}`}
    >
      {slots.map((slot) => {
        const label = formatFloorLessonSlot(slot) ?? `${slot.start} ~ ${slot.end}`;
        return (
          <li
            key={`${slot.start}-${slot.end}`}
            className="flex items-center justify-between gap-3 rounded-[10px] px-2.5 py-2.5"
            data-testid={`floor-lesson-slot-${day.date}-${slot.start}`}
            data-status={slot.status}
          >
            <span className="text-[14px] font-medium text-ink">{label}</span>
            <span
              className={`shrink-0 text-[13px] font-semibold ${STATUS_CLASS[slot.status]}`}
            >
              {statusLabel(slot.status)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function EnabledPanel({ data }: { data: FloorLessonAvailability }) {
  const days = visibleFloorLessonDays(data.days);

  return (
    <div className="space-y-5" data-testid="floor-lesson-ready">
      {days.length === 0 ? (
        <p
          className="rounded-[16px] border border-line bg-snow px-4 py-5 text-[15px] leading-relaxed text-muted"
          data-testid="floor-lesson-empty-days"
        >
          보여줄 날짜가 없어요. 잠시 후 다시 확인해 주세요.
        </p>
      ) : (
        <div
          className="overflow-hidden rounded-[16px] border border-line bg-white"
          data-testid="floor-lesson-day-list"
        >
          {days.map((day) => (
            <details
              key={day.date}
              className="group border-b border-line last:border-b-0"
              data-testid={`floor-lesson-day-${day.date}`}
              data-status={day.status}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="text-[15px] font-medium text-ink">
                  {formatFloorLessonDate(day.date)}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-[14px] font-semibold ${STATUS_CLASS[day.status]}`}
                  >
                    {statusLabel(day.status)}
                  </span>
                  <span
                    aria-hidden
                    className="text-[13px] text-muted transition-transform group-open:rotate-180"
                  >
                    ▾
                  </span>
                </span>
              </summary>
              <DaySlots day={day} />
            </details>
          ))}
        </div>
      )}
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
      className="rounded-[16px] border border-line bg-snow px-4 py-8 text-center"
      data-testid={testId}
    >
      <p className="text-[16px] font-medium text-ink">{message}</p>
    </div>
  );
}

/**
 * 상세 페이지에 끼워 넣을 수 있는 바닥강습 빈자리 목록.
 * 날짜 요약 + 펼친 시간대 상태만 표시한다. 상담·가격·접수 CTA는 포함하지 않는다.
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
    body = <EnabledPanel data={result.data} />;
  }

  const showDemoBanner = result.ok && result.source === "demo";

  return (
    <section
      className={`space-y-5 ${className}`.trim()}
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
