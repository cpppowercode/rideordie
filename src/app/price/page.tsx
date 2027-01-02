import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { KakaoConsultLink } from "@/components/seo/KakaoConsultLink";
import { TrustBadges } from "@/components/seo/TrustBadges";
import { priceBreadcrumbJsonLd } from "@/lib/jsonld";
import { PRICE_HOURS, RATIOS, SALE_TABLE, type Ratio } from "@/lib/pricing-tables";
import { RESORT_LANDINGS } from "@/lib/resort-landings";
import { resortHasBadgeFee } from "@/lib/resorts";
import { pageMetadata } from "@/lib/seo";

const TITLE = "스키장별 강습비 안내 | 라이드올다이";
const DESCRIPTION =
  "전국 5개 스키장 어린이 스키·보드 강습비 오픈 특가. 1:1·2:1·3:1, 2·3·4시간 금액과 스키장별 패찰비 안내.";
const CHANNEL_TALK_URL = "https://rideordie.channel.io";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/price",
  absoluteTitle: true,
});

function manwon(amount: number): string {
  return `${amount / 10_000}만 원`;
}

function ratiosFor(bookingValue: string): readonly Ratio[] {
  return bookingValue.includes("용평") ? RATIOS.filter((ratio) => ratio !== "3:1") : RATIOS;
}

export default function PricePage() {
  return (
    <article className="bg-white break-keep" data-testid="price-page">
      <JsonLd data={priceBreadcrumbJsonLd()} />
      <header className="border-b border-line bg-snow">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <nav aria-label="현재 위치" className="text-[13px] text-muted">
            <Link href="/" className="hover:text-brand">홈</Link>
            <span aria-hidden className="px-2">›</span>
            <span>강습비 안내</span>
          </nav>
          <h1 className="mt-3 break-keep text-[32px] font-bold tracking-tight md:text-[44px]">
            스키장별 강습비 안내
          </h1>
          <p className="mt-4 break-keep text-[17px] leading-7 text-muted">
            라이드올다이 어린이 스키·보드 강습비는 오픈 특가로 1:1 2시간 {manwon(SALE_TABLE["1:1"][2])}부터입니다.
            전국 5개 스키장(하이원, 용평, 비발디, 지산, 웰리힐리) 모두 같은 강습비를 적용하며, 용평은 1:1·2:1 강습만 진행합니다.
          </p>
          <TrustBadges className="mt-6" />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <section>
          <h2 className="break-keep text-[24px] font-bold tracking-tight">강습비 (오픈 특가, 총액)</h2>
          <div className="mt-5 overflow-x-auto rounded-[16px] border border-line bg-white">
            <table className="w-full min-w-[320px] text-left text-[15px]" data-testid="price-lesson-table">
              <caption className="sr-only">구성별·시간별 강습비 (오픈 특가, 총액)</caption>
              <thead>
                <tr className="border-b border-line bg-snow text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">구성</th>
                  {PRICE_HOURS.map((hour) => (
                    <th scope="col" key={hour} className="px-4 py-3 font-semibold">
                      {hour}시간
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RATIOS.map((ratio) => (
                  <tr key={ratio} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-3 font-semibold text-ink">{ratio}</th>
                    {PRICE_HOURS.map((hour) => (
                      <td key={hour} className="px-4 py-3 font-semibold text-ink">
                        {manwon(SALE_TABLE[ratio][hour])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 break-keep text-[16px] leading-7 text-muted">용평은 1:1·2:1 강습만 진행합니다.</p>
        </section>

        <section className="mt-12">
          <h2 className="break-keep text-[24px] font-bold tracking-tight">스키장별 안내</h2>
          <div className="mt-5 overflow-x-auto rounded-[16px] border border-line bg-white">
            <table className="w-full min-w-[320px] text-left text-[15px]" data-testid="price-resort-table">
              <caption className="sr-only">스키장별 고를 수 있는 구성과 패찰비</caption>
              <thead>
                <tr className="border-b border-line bg-snow text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">스키장</th>
                  <th scope="col" className="px-4 py-3 font-semibold">고를 수 있는 구성</th>
                  <th scope="col" className="px-4 py-3 font-semibold">패찰비</th>
                  <th scope="col" className="px-4 py-3 font-semibold">강습 페이지</th>
                </tr>
              </thead>
              <tbody>
                {RESORT_LANDINGS.map((row) => (
                  <tr key={row.slug} className="border-b border-line last:border-0">
                    <th scope="row" className="break-keep px-4 py-3 font-semibold text-ink">{row.shortName}</th>
                    <td className="break-keep px-4 py-3">{ratiosFor(row.bookingValue).join(", ")}</td>
                    <td className="break-keep px-4 py-3">
                      {resortHasBadgeFee(row.bookingValue)
                        ? "패찰비 별도"
                        : row.slug === "high1" || row.slug === "yongpyong"
                          ? "패찰비 없음"
                          : ""}
                    </td>
                    <td className="break-keep px-4 py-3">
                      <Link href={`/resorts/${row.slug}`} className="font-semibold text-brand hover:underline">
                        {row.shortName} 강습
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <KakaoConsultLink className="btn-primary px-8 py-4 text-[17px]" testId="price-kakao">
            카톡 상담하기
          </KakaoConsultLink>
          <a
            href={CHANNEL_TALK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost px-8 py-4 text-[17px]"
            data-testid="price-channeltalk"
          >
            채널톡 상담하기
          </a>
        </div>

        <nav className="mt-14 border-t border-line pt-8" aria-label="강습 스키장">
          <p className="text-[13px] font-semibold text-muted">강습 스키장</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[16px]">
            <li>
              <Link href="/resorts" className="font-semibold text-ink hover:text-brand">
                강습 스키장 목록
              </Link>
            </li>
            {RESORT_LANDINGS.map((row) => (
              <li key={row.slug}>
                <Link href={`/resorts/${row.slug}`} className="font-semibold text-ink hover:text-brand">
                  {row.shortName} 강습
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </article>
  );
}
