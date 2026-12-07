import type { Metadata } from "next";
import Image from "next/image";
import { LpChannel } from "@/components/lp/LpChannel";
import {
  LP_HEADLINE,
  LP_POINTS,
  LP_PRICE_NOTE,
  LP_REVIEWS,
  LP_REVIEW_SOURCE,
  LP_TITLE,
  lpPriceRows,
} from "@/lib/lp";
import { LESSON_PHOTOS } from "@/lib/site-photos";

export const metadata: Metadata = {
  title: LP_TITLE,
  description: LP_HEADLINE,
  robots: { index: false, follow: false, nocache: true },
};

export default function LpPage() {
  const prices = lpPriceRows();
  return (
    <div className="mx-auto w-full max-w-xl pb-28" data-testid="lp-page">
      <section>
        <div className="relative h-[46svh] min-h-[280px] w-full overflow-hidden bg-snow">
          {/* 홈 히어로와 같은 파일. 모바일 첫 화면은 heroMobile, md 이상은 hero. */}
          <Image
            src={LESSON_PHOTOS.hero}
            alt="민트 재킷 보더가 슬로프를 카빙하는 강습 장면"
            fill
            priority
            sizes="(min-width: 768px) 100vw, 576px"
            className="hidden object-cover object-center md:block"
          />
          <Image
            src={LESSON_PHOTOS.heroMobile}
            alt="민트 재킷 보더가 슬로프를 카빙하는 강습 장면"
            fill
            priority
            sizes="(min-width: 576px) 576px, 100vw"
            className="object-cover object-[center_42%] md:hidden"
          />
        </div>
        <div className="px-5 pt-6">
          <p className="eyebrow">라이드올다이 · {LP_TITLE}</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink">
            {LP_HEADLINE}
          </h1>
        </div>
      </section>

      <section className="mt-8 px-5">
        <ul className="grid gap-3" data-testid="lp-points">
          {LP_POINTS.map((p, i) => (
            <li key={p.title} className="card flex gap-4 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-ice text-[15px] font-semibold text-brand">
                {i + 1}
              </span>
              <div>
                <h2 className="text-[17px] font-semibold text-ink">{p.title}</h2>
                <p className="mt-1 text-[15px] leading-6 text-muted">{p.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 px-5" data-testid="lp-price">
        <div className="card bg-snow p-5">
          <p className="text-[15px] font-semibold text-brand">오픈 특가</p>
          <h2 className="mt-1 text-[20px] font-semibold text-ink">시간당 인당 금액</h2>
          <dl className="mt-4 divide-y divide-line">
            {prices.map((row) => (
              <div key={row.ratio} className="flex items-baseline justify-between py-3">
                <dt className="text-[16px] text-ink">{row.ratio} 강습</dt>
                <dd className="text-[20px] font-semibold tabular-nums text-ink">{row.label}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[14px] leading-6 text-muted">{LP_PRICE_NOTE}</p>
        </div>
      </section>

      <section className="mt-8 px-5" data-testid="lp-reviews">
        <h2 className="text-[20px] font-semibold text-ink">부모님 후기</h2>
        <ul className="mt-4 grid gap-3">
          {LP_REVIEWS.map((r) => (
            <li key={r.text} className="card p-4">
              <p className="whitespace-pre-line text-[15px] leading-7 text-ink">“{r.text}”</p>
              <p className="mt-3 text-[13px] text-muted">{LP_REVIEW_SOURCE}</p>
            </li>
          ))}
        </ul>
      </section>

      <LpChannel />
    </div>
  );
}
