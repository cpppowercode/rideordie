import Link from "next/link";
import {
  FLOOR_LESSON_DURATIONS,
  floorLessonPath,
  type FloorLessonDuration,
  type FloorLessonResortKey,
} from "@/lib/floor-lesson";

type Props = {
  resort: FloorLessonResortKey;
  active: FloorLessonDuration;
};

/** 달력 위 강습 시간(2시간·3시간·4시간) 선택 버튼 */
export function FloorLessonDurationTabs({ resort, active }: Props) {
  return (
    <div
      className="flex gap-2 break-keep"
      role="group"
      aria-label="강습 시간 선택"
      data-testid="floor-lesson-duration-tabs"
    >
      {FLOOR_LESSON_DURATIONS.map((d) => {
        const selected = d === active;
        return (
          <Link
            key={d}
            href={floorLessonPath(resort, d)}
            aria-pressed={selected}
            data-testid={`floor-lesson-duration-${d}`}
            className={
              selected
                ? "inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] bg-ink px-3 text-[14px] font-semibold text-white"
                : "inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] border border-line bg-white px-3 text-[14px] font-medium text-ink hover:bg-snow"
            }
          >
            {d}시간 기준
          </Link>
        );
      })}
    </div>
  );
}
