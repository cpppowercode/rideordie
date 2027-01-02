import { saleTable, allowedRatios } from "@/lib/pricing";
import {
  INSTAGRAM_URL,
  KAKAO_CONSULT_URL,
  NAVER_BLOG_URL,
  SITE_URL,
} from "@/lib/site";

import {
  bookHref,
  priceCopy,
  type ResortFaq,
  type ResortLanding,
} from "@/lib/resort-landings";

export const NAVER_STORE_URL = "https://smartstore.naver.com/rideordieshop";

export const ORGANIZATION_NAME = "라이드올다이";
export const ORGANIZATION_LOGO = `${SITE_URL}/logo.svg`;
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: ORGANIZATION_NAME,
    url: SITE_URL,
    logo: ORGANIZATION_LOGO,
    sameAs: [INSTAGRAM_URL, KAKAO_CONSULT_URL, NAVER_BLOG_URL, NAVER_STORE_URL],
  };
}

export function faqPageJsonLd(faqs: ResortFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function resortServiceJsonLd(landing: ResortLanding) {
  const sale = saleTable()["1:1"][2];
  const ratios = allowedRatios(landing.bookingValue);
  const url = `${SITE_URL}/resorts/${landing.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: landing.h1,
    serviceType: "어린이 스키·스노보드 강습",
    description: priceCopy(landing.description),
    url,
    provider: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: ORGANIZATION_NAME,
      url: SITE_URL,
    },
    areaServed: landing.placeName,
    offers: {
      "@type": "Offer",
      price: String(sale),
      priceCurrency: "KRW",
      url: `${SITE_URL}${bookHref(landing.slug)}`,
      availability: "https://schema.org/InStock",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${landing.shortName} 강습 구성`,
      itemListElement: ratios.map((ratio) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: `${ratio} 강습 (2·3·4시간)` },
      })),
    },
  };
}

export function priceBreadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "강습비 안내", item: `${SITE_URL}/price` },
    ],
  };
}
