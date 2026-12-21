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
      className="fl-scope fl-seg fl-seg-3 fl-seg-soft"
      role="group"
      aria-label="강습 시간 선택"
      data-testid="floor-lesson-duration-tabs"
    >
      {FLOOR_LESSON_DURATIONS.map((d) => (
        <Link
          key={d}
          href={floorLessonPath(resort, d)}
          aria-pressed={d === active}
          scroll={false}
          data-testid={"floor-lesson-duration-" + d}
          className="fl-seg-item"
        >
          {d}시간 기준
        </Link>
      ))}
    </div>
  );
}
