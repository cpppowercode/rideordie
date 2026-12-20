import type { ReactNode } from "react";
import {
  FLOOR_LESSON_DEMO_BANNER,
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  formatFloorLessonDate,
  statusLabel,
  visibleFloorLessonDays,
} from "@/lib/floor-lesson";
import type {
  FloorLessonAvailability,
  FloorLessonAvailabilityResult,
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
        <ul
          className="divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-white"
          data-testid="floor-lesson-day-list"
        >
          {days.map((day) => (
            <li
              key={day.date}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
              data-testid={`floor-lesson-day-${day.date}`}
              data-status={day.status}
            >
              <span className="text-[15px] font-medium text-ink">
                {formatFloorLessonDate(day.date)}
              </span>
              <span
                className={`shrink-0 text-[14px] font-semibold ${STATUS_CLASS[day.status]}`}
              >
                {statusLabel(day.status)}
              </span>
            </li>
          ))}
        </ul>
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
 * 날짜별 자리 상태만 표시한다. 상담·가격·접수 CTA는 포함하지 않는다.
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
