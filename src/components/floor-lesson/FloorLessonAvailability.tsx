import type { ReactNode } from "react";
import { KakaoConsultLink } from "@/components/seo/KakaoConsultLink";
import {
  FLOOR_LESSON_DISABLED_MESSAGE,
  FLOOR_LESSON_UNAVAILABLE_MESSAGE,
  formatFloorLessonDate,
  formatFloorLessonPrices,
  formatFloorLessonSlot,
  resortLabel,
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
  /** 상담 링크 표시(기본 true). 결제·예약 버튼은 넣지 않는다. */
  showConsultLink?: boolean;
  className?: string;
};

function MetaRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-[14px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </div>
  );
}

function EnabledPanel({ data }: { data: FloorLessonAvailability }) {
  const slotLabel = formatFloorLessonSlot(data.slot);
  const prices = formatFloorLessonPrices(data.prices);
  const days = visibleFloorLessonDays(data.days);

  return (
    <div className="space-y-5" data-testid="floor-lesson-ready">
      <div className="space-y-2 rounded-[16px] border border-line bg-white p-4">
        <MetaRow label="스키장" value={resortLabel(data.resort)} />
        <MetaRow label="강습 시간" value={`${data.durationMinutes}분`} />
        {slotLabel ? <MetaRow label="진행 시각" value={slotLabel} /> : null}
        {prices.map((row) => (
          <MetaRow key={row.ratio} label={row.ratio} value={row.label} />
        ))}
      </div>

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
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        문의가 있으면 카톡으로 편하게 남겨 주세요.
      </p>
    </div>
  );
}

/**
 * 상세 페이지에 끼워 넣을 수 있는 바닥강습 빈자리 목록.
 * 결제·예약 접수는 포함하지 않는다.
 */
export function FloorLessonAvailability({
  result,
  showConsultLink = true,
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

  return (
    <section
      className={`space-y-5 ${className}`.trim()}
      data-testid="floor-lesson-availability"
    >
      {body}
      {showConsultLink ? (
        <div className="pt-1">
          <KakaoConsultLink
            className="btn-ghost w-full text-[16px] sm:w-auto"
            testId="floor-lesson-consult"
          >
            카톡 상담
          </KakaoConsultLink>
        </div>
      ) : null}
    </section>
  );
}
