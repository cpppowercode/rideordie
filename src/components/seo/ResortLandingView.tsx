import Image from "next/image";
import Link from "next/link";
import { TrustBadges } from "@/components/seo/TrustBadges";
import { KakaoConsultLink } from "@/components/seo/KakaoConsultLink";
import { allowedRatios, saleTable, listTable } from "@/lib/pricing";
import {
  bookHref,
  SALE_PRICE_COPY,
  FAMILY_GUIDE_POSTS,
  formatManwon,
  PRICE_TABLE,
  RESORT_LANDINGS,
  TERMS_REFUND_HREF,
  type ResortLanding,
} from "@/lib/resort-landings";
import { badgeFeeNotice } from "@/lib/resorts";

function Ctas({ landing }: { landing: ResortLanding }) {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <Link
        href={bookHref(landing.slug)}
        className="btn-primary px-8 py-4 text-[17px]"
        data-testid={`resort-cta-book-${landing.slug}`}
      >
        {landing.shortName}으로 예약하기
      </Link>
      <KakaoConsultLink
        className="btn-ghost px-8 py-4 text-[17px]"
        testId={`resort-cta-kakao-${landing.slug}`}
      >
        카톡 상담
      </KakaoConsultLink>
    </div>
  );
}

function PriceTable({ ratios = PRICE_TABLE.ratios }: { ratios?: readonly string[] }) {
  const sale = saleTable();
  const list = listTable();
  return (
    <div className="overflow-x-auto rounded-[16px] border border-line bg-white">
      <table className="w-full min-w-[320px] text-left text-[15px]">
        <caption className="sr-only">{ratios.join("·")} 가격표</caption>
        <thead>
          <tr className="border-b border-line bg-snow text-muted">
            <th className="px-4 py-3 font-semibold">구성</th>
            {PRICE_TABLE.hours.map((hour) => (
              <th key={hour} className="px-4 py-3 font-semibold">
                {hour}시간
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(ratios as (typeof PRICE_TABLE.ratios)[number][]).map((ratio) => (
            <tr key={ratio} className="border-b border-line last:border-0">
              <th className="px-4 py-3 font-semibold text-ink">{ratio}</th>
              {PRICE_TABLE.hours.map((hour) => (
                <td key={hour} className="px-4 py-3">
                  <div className="font-semibold text-ink">{formatManwon(sale[ratio][hour])}</div>
                  <div className="text-[13px] text-muted line-through">{formatManwon(list[ratio][hour])}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FamilyGuideLinks({ landing }: { landing: ResortLanding }) {
  const posts = FAMILY_GUIDE_POSTS[landing.slug] ?? [];
  if (posts.length === 0) return null;
  return (
    <section
      className="mt-12 rounded-[16px] bg-ice px-5 py-6"
      aria-label={`${landing.shortName} 관련 블로그 글`}
      data-testid={`resort-guide-${landing.slug}`}
    >
      <h2 className="break-keep text-[20px] font-bold tracking-tight">관련 블로그 글</h2>
      <ul className="mt-3 space-y-2 text-[16px]">
        {posts.map((post) => (
          <li key={post.url}>
            <a
              href={post.url}
              target="_blank"
              rel="noopener"
              className="font-semibold text-brand hover:underline"
            >
              {post.title} →
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResortLandingView({ landing }: { landing: ResortLanding }) {
  const hasSectionPrice = landing.sections?.some((section) => section.priceTable) ?? false;
  const showLegacyPrice = !hasSectionPrice && landing.layout === "full";
  const showImage = landing.layout !== "minimal" && Boolean(landing.image);

  return (
    <article className="bg-white break-keep" data-testid={`resort-${landing.slug}`}>
      <header className="border-b border-line bg-snow">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="eyebrow">어린이 스키·보드강습</p>
          <h1 className="mt-3 break-keep text-[32px] font-bold tracking-tight md:text-[44px]">
            {landing.h1}
          </h1>
          <p className="mt-4 text-[17px] leading-7 text-muted">
            라이드올다이 · {landing.placeName}
          </p>
          <TrustBadges className="mt-6" />
          <Ctas landing={landing} />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        {showImage && landing.image ? (
          <div className="relative mb-10 aspect-[16/10] overflow-hidden rounded-[16px] bg-snow">
            <Image
              src={landing.image}
              alt={landing.imageAlt}
              fill
              sizes="(min-width: 768px) 768px, 100vw"
              className="object-cover"
              priority={landing.layout === "full"}
            />
          </div>
        ) : null}

        <div className="space-y-5 text-[17px] leading-8 text-ink">
          {landing.intro.map((paragraph) => (
            <p key={paragraph} className="break-keep">
              {paragraph}
            </p>
          ))}
        </div>

        {landing.mentionBadgeFee ? (
          <p
            className="mt-6 break-keep rounded-[14px] bg-ice px-5 py-4 text-[16px] leading-7 text-ink"
            data-testid="resort-badge-fee"
          >
            {badgeFeeNotice(landing.bookingValue) ||
              "이 스키장은 패찰비가 별도입니다. 온라인 결제 때 강습비와 함께 계산됩니다."}
          </p>
        ) : null}

        {landing.sections?.map((section) => (
          <section key={section.heading} className="mt-12">
            <h2 className="break-keep text-[24px] font-bold tracking-tight">{section.heading}</h2>
            <div className="mt-4 space-y-4 text-[17px] leading-8 text-muted">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="break-keep">
                  {paragraph}
                </p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 ? (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[16px] leading-7 text-muted">
                {section.bullets.map((item) => (
                  <li key={item} className="break-keep">
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
            {section.priceTable ? (
              <div className="mt-5" data-testid="price-table">
                <PriceTable ratios={allowedRatios(landing.bookingValue)} />
              </div>
            ) : null}
            {section.termsLink ? (
              <Link
                href={TERMS_REFUND_HREF}
                className="mt-4 inline-block text-[16px] font-semibold text-brand hover:underline"
              >
                이용약관 제9조 보기
              </Link>
            ) : null}
          </section>
        ))}

        {showLegacyPrice ? (
          <>
            <section className="mt-12">
              <h2 className="break-keep text-[24px] font-bold tracking-tight">가격표</h2>
              <p className="mt-3 break-keep text-[16px] leading-7 text-muted">
                모든 고객에게 표시된 가격이 적용됩니다.
              </p>
              <div className="mt-5" data-testid="price-table">
                <PriceTable ratios={allowedRatios(landing.bookingValue)} />
              </div>
            </section>
            <section className="mt-12">
              <h2 className="break-keep text-[24px] font-bold tracking-tight">오픈 특가</h2>
              <p className="mt-3 break-keep text-[16px] leading-7 text-muted">{SALE_PRICE_COPY}</p>
            </section>
          </>
        ) : null}

        {!hasSectionPrice && landing.layout !== "full" ? (
          <section className="mt-12">
            <h2 className="break-keep text-[24px] font-bold tracking-tight">강습비</h2>
            <p className="mt-3 break-keep text-[17px] leading-8 text-muted">
              {SALE_PRICE_COPY}.
              {landing.mentionBadgeFee ? " 패찰비도 별도입니다." : ""}
            </p>
            <Link
              href={TERMS_REFUND_HREF}
              className="mt-4 inline-block text-[16px] font-semibold text-brand hover:underline"
            >
              환불은 이용약관 제9조
            </Link>
          </section>
        ) : null}

        {landing.faqs.length > 0 ? (
          <section className="mt-14" id="faq">
            <h2 className="break-keep text-[24px] font-bold tracking-tight">자주 묻는 질문</h2>
            <div className="mt-6 border-t border-line">
              {landing.faqs.map((item) => (
                <details key={item.q} className="group border-b border-line py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 break-keep text-[17px] font-semibold tracking-tight">
                    {item.q}
                    <span className="text-2xl font-light text-muted transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 break-keep text-[16px] leading-7 text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <FamilyGuideLinks landing={landing} />

        <Ctas landing={landing} />

        <nav className="mt-14 border-t border-line pt-8" aria-label="다른 스키장 강습">
          <p className="text-[13px] font-semibold text-muted">다른 스키장</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[16px]">
            {RESORT_LANDINGS.filter((row) => row.slug !== landing.slug).map((row) => (
              <li key={row.slug}>
                <Link href={`/resorts/${row.slug}`} className="font-semibold text-ink hover:text-brand">
                  {row.shortName} 강습
                </Link>
              </li>
            ))}
            <li>
              <Link href="/price" className="font-semibold text-ink hover:text-brand">
                스키장별 강습비 안내
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </article>
  );
}
