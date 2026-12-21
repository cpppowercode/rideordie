import type { Metadata } from "next";
import { FloorLessonAvailability } from "@/components/floor-lesson/FloorLessonAvailability";
import { FloorLessonResortTabs } from "@/components/floor-lesson/FloorLessonResortTabs";
import {
  loadFloorLessonAvailability,
  parseFloorLessonResort,
  resortLabel,
} from "@/lib/floor-lesson";
import { pageMetadata } from "@/lib/seo";

/** 페이지도 어드민 조회(120초 캐시)에 맞춰 재검증한다. */
export const revalidate = 120;

export const metadata: Metadata = pageMetadata({
  title: "강습 예약 현황",
  description:
    "하이원·용평 스키장 날짜별 강습 남은 자리를 달력으로 한눈에 확인할 수 있어요.",
  path: "/floor-lesson",
});

type PageProps = {
  searchParams: Promise<{ resort?: string | string[] }>;
};

export default async function FloorLessonPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const resort = parseFloorLessonResort(params.resort, "high1");
  const result = await loadFloorLessonAvailability(resort);

  return (
    <main>
      <section className="bg-snow break-keep" data-testid="floor-lesson-page">
        <div className="mx-auto max-w-[680px] px-5 py-10 sm:px-8 sm:py-14">
          <div className="space-y-2">
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">
              강습 예약 현황
            </h1>
            <p className="text-[14px] leading-relaxed text-muted">
              {resortLabel(resort)} 날짜를 누르면 시간대별 남은 자리를 확인할 수
              있어요.
            </p>
          </div>

          <div className="mt-6">
            <FloorLessonResortTabs active={resort} />
          </div>

          <div className="mt-5">
            <FloorLessonAvailability result={result} />
          </div>
        </div>
      </section>
    </main>
  );
}
