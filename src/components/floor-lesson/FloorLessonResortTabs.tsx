import Link from "next/link";
import {
  FLOOR_LESSON_RESORTS,
  floorLessonPath,
  type FloorLessonDuration,
  type FloorLessonResortKey,
} from "@/lib/floor-lesson";

type FloorLessonResortTabsProps = {
  active: FloorLessonResortKey;
  duration?: FloorLessonDuration;
};

export function FloorLessonResortTabs({
  active,
  duration = 2,
}: FloorLessonResortTabsProps) {
  return (
    <div
      className="flex gap-2"
      role="tablist"
      aria-label="스키장 선택"
      data-testid="floor-lesson-resort-tabs"
    >
      {FLOOR_LESSON_RESORTS.map((resort) => {
        const selected = resort.key === active;
        return (
          <Link
            key={resort.key}
            href={floorLessonPath(resort.key, duration)}
            role="tab"
            aria-selected={selected}
            data-testid={`floor-lesson-tab-${resort.key}`}
            className={
              selected
                ? "inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] bg-brand px-4 text-[15px] font-semibold text-white sm:flex-none"
                : "inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] border border-line bg-white px-4 text-[15px] font-medium text-ink hover:bg-snow sm:flex-none"
            }
          >
            {resort.label}
          </Link>
        );
      })}
    </div>
  );
}
