import type { Metadata } from "next";
import { FloorLessonAvailability } from "@/components/floor-lesson/FloorLessonAvailability";
import { FloorLessonResortTabs } from "@/components/floor-lesson/FloorLessonResortTabs";
import {
  fetchFloorLessonAvailability,
  parseFloorLessonResort,
  resortLabel,
} from "@/lib/floor-lesson";
import { pageMetadata } from "@/lib/seo";

/** 어드민 빈자리 캐시와 맞춤(초). admin.ts FLOOR_LESSON_REVALIDATE_SECONDS 와 동일. */
export const revalidate = 120;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "바닥강습 빈자리",
    description:
      "하이원·용평 바닥강습 날짜별 빈자리를 확인합니다. 자리 있음·마감임박·마감을 한눈에 볼 수 있어요.",
    path: "/floor-lesson",
  }),
  robots: { index: false, follow: false },
};

type FloorLessonPageProps = {
  searchParams: Promise<{ resort?: string | string[] }>;
};

export default async function FloorLessonPage({
  searchParams,
}: FloorLessonPageProps) {
  const params = await searchParams;
  const resort = parseFloorLessonResort(params.resort);
  const result = await fetchFloorLessonAvailability(resort);

  return (
    <section className="bg-snow" data-testid="floor-lesson-page">
      <div className="mx-auto max-w-3xl px-5 py-10 md:py-16">
        <p className="eyebrow">라이드올다이</p>
        <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[36px]">
          바닥강습 빈자리
        </h1>
        <p className="mt-3 max-w-xl text-[16px] leading-7 text-muted">
          {resortLabel(resort)} 기준, 날짜별 자리를 확인해요. 시각과 가격은
          준비되는 대로 표시됩니다.
        </p>

        <div className="mt-6">
          <FloorLessonResortTabs active={resort} />
        </div>

        <div className="mt-6">
          <FloorLessonAvailability result={result} />
        </div>
      </div>
    </section>
  );
}
