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
      className="fl-scope fl-seg fl-seg-2 fl-seg-solid"
      role="tablist"
      aria-label="스키장 선택"
      data-testid="floor-lesson-resort-tabs"
    >
      {FLOOR_LESSON_RESORTS.map((resort) => (
        <Link
          key={resort.key}
          href={floorLessonPath(resort.key, duration)}
          role="tab"
          aria-selected={resort.key === active}
          scroll={false}
          data-testid={"floor-lesson-tab-" + resort.key}
          className="fl-seg-item"
        >
          {resort.label}
        </Link>
      ))}
    </div>
  );
}
