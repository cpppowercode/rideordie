import { earlyBirdFromCopy, headlineCopy, SALE_TABLE, LIST_TABLE } from "@/lib/pricing";
import { resortHasBadgeFee, teachingResortsCopy, type ResortSlug } from "@/lib/resorts";
import { KAKAO_CONSULT_URL, LESSON_PHOTOS, SITE_URL, SKI_RESORTS } from "@/lib/site";
import { REFUND_FAQ_ANSWER, SITE_FAQ as HOME_SITE_FAQ } from "@/lib/site-faq";

export const PRICE_TABLE = {
  ratios: ["1:1", "2:1", "3:1"] as const,
  hours: [2, 3, 4] as const,
  sale: SALE_TABLE,
  list: LIST_TABLE,
} as const;

/** 정적 문구의 구 가격 표기를 현재 세일/오픈 특가 문구로 바꾼다. */
export function priceCopy(text: string): string {
  return text
    .split("1:1 2시간 15만원부터")
    .join(headlineCopy())
    .split("정가 15만원")
    .join("오픈 특가")
    .split("오픈 기념 할인")
    .join("오픈 특가");
}

export type ResortLandingSlug = ResortSlug;

export type ResortFaq = { q: string; a: string };

export type ResortLandingSection = {
  heading: string;
  /** 첫 문단이 질문에 바로 답한다. */
  body: string[];
  bullets?: string[];
  /** SALE_TABLE 기반 가격표 표시 */
  priceTable?: boolean;
  /** 이용약관 제9조 링크 */
  termsLink?: boolean;
};

export type ResortLanding = {
  slug: ResortLandingSlug;
  bookingValue: (typeof SKI_RESORTS)[number]["value"];
  shortName: string;
  placeName: string;
  title: string;
  h1: string;
  description: string;
  ogTitle: string;
  keywords: string;
  layout: "full" | "standard" | "minimal";
  mentionBadgeFee: boolean;
  /** 없으면 본문 사진을 보여 주지 않고, OG는 사이트 기본 이미지를 쓴다. */
  image?: string;
  imageAlt: string;
  intro: string[];
  sections?: ResortLandingSection[];
  faqs: ResortFaq[];
};

export type FamilyGuidePost = { title: string; url: string };

/**
 * 스키장별 '가족 가이드' 블로그 글.
 * 글이 발행되면 해당 슬러그 배열에 { title, url }을 추가한다.
 * 빈 배열이면 링크 블록을 렌더링하지 않는다(없는 글로 링크하지 않음).
 */
export const FAMILY_GUIDE_POSTS: Record<ResortLandingSlug, FamilyGuidePost[]> = {
  high1: [
    {
      title: "하이원 아이 스키강습 가족 가이드",
      url: "https://blog.naver.com/rideordieski/224452187481",
    },
  ],
  yongpyong: [],
  vivaldi: [],
  jisan: [],
  "welli-hilli": [],
};

export const TERMS_REFUND_HREF = "/service-policy#article-9";

export const SALE_PRICE_LABEL = "오픈 특가";
export const SALE_PRICE_COPY =
  `오픈 특가 ${headlineCopy()}부터. 모든 고객에게 표시된 가격이 적용됩니다.`;

const RESORTS_WHERE_COPY = teachingResortsCopy();

/**
 * 기존 스키장 FAQ에 있던 '공인 강사' 문항.
 * 새로 넣거나 문구를 바꾸지 않고, 기존 문장을 그대로 둔다.
 */
const INSTRUCTOR_FAQ_KEEP: ResortFaq = {
  q: "강사는 어떤 사람인가요?",
  a: "공인 강사가 진행합니다. 응급처치 교육을 이수했으며 강습보험이 적용됩니다.",
};

const BOOKING_REFUND_BULLET =
  "환불·변경은 이용약관 제9조를 따릅니다. 7일 전 취소는 전액, 3일 전부터 6일 전까지는 70%, 1일 전부터 2일 전까지는 50% 환불이며, 당일 취소나 무단 불참은 환불되지 않습니다. 기상 악화로 강습이 불가능하면 전액 환불 또는 날짜 변경 중에서 고를 수 있습니다.";

function costLead(shortName: string, badgeFeeClause?: string): string {
  const base = `${shortName} 강습비는 오픈 특가로 ${headlineCopy()}부터이며`;
  if (badgeFeeClause) {
    return `${base}, ${badgeFeeClause}`;
  }
  return `${base}, 구성과 시간별 금액은 아래 표와 같습니다.`;
}

export const SITE_FAQ: ResortFaq[] = HOME_SITE_FAQ;

export const RESORT_LANDINGS: ResortLanding[] = [
  {
    slug: "high1",
    bookingValue: "하이원리조트",
    shortName: "하이원",
    placeName: "하이원리조트",
    title: "하이원 어린이 스키강습·보드강습 1:1 | 라이드올다이",
    h1: "하이원 어린이 스키·보드강습",
    description:
      "하이원 어린이 스키강습·보드강습 1:1. 1:1·2:1·3:1 구성, 1:1 2시간 14만원. 카톡 상담과 온라인 예약(결제 완료 시 접수)으로 신청할 수 있습니다.",
    ogTitle: "하이원 어린이 스키강습 1:1 | 라이드올다이",
    keywords: "하이원 스키강습 어린이, 하이원 보드강습, 어린이 스키강습",
    layout: "full",
    mentionBadgeFee: false,
    imageAlt: "하이원 슬로프에서 진행하는 어린이 스키·보드 강습",
    intro: [
      "라이드올다이의 하이원 어린이 스키·보드강습은 정선 하이원 슬로프에서 1:1·2:1·3:1로 진행하며, 강습 시간은 2·3·4시간 중에서 고릅니다. 라이드올다이는 전국 5개 스키장에서 어린이 스키·보드 강습을 진행하는 팀입니다.",
      // 기존 intro에 있던 '공인 강사' 문구는 삭제·추가하지 않고 유지
      "정선 하이원 슬로프에서 아이와 나란히 서는 강습입니다. 첫 미끄러짐부터 턴이 붙을 때까지, 공인 강사가 한 아이 페이스에 맞춰 옆에서 붙습니다.",
    ],
    sections: [
      {
        heading: "하이원 스키·보드강습은 어떻게 진행되나요?",
        body: [
          "하이원 강습은 예약한 시간에 하이원 약속 지점에서 만나, 장비 착용을 확인하고 멈춤부터 다시 맞춘 뒤 슬로프로 올라가는 순서로 진행합니다.",
          "만날 장소와 시간은 예약 후 카카오톡으로 안내합니다.",
        ],
        bullets: [
          "장비 착용을 확인하고, 평지에서 멈춤부터 다시 맞춘 뒤 슬로프로 올라갑니다.",
          "쉬는 간격은 아이 컨디션을 보고 조절합니다.",
          "강습이 끝나면 강사가 그날 배운 내용을 피드백으로 정리하고, 사진·영상과 함께 손님에게 직접 보냅니다.",
        ],
      },
      {
        heading: "하이원 강습은 1:1, 2:1, 3:1 중 무엇을 고를 수 있나요?",
        body: [
          "하이원에서는 1:1, 2:1, 3:1 강습을 모두 고를 수 있고, 한 그룹은 최대 3명입니다.",
          // master 강습 구성 섹션 원문 복원
          "시간은 2·3·4시간 중에서 고릅니다. 공인 강사가 진행하고, 응급처치 교육을 이수했으며 강습보험이 적용됩니다.",
        ],
        bullets: [
          "1:1: 아이 한 명에게 강사 한 명이 붙는 구성입니다.",
          "2:1: 아이 두 명이 강사 한 명과 함께하는 구성입니다.",
          "3:1: 아이 세 명이 강사 한 명과 함께하는 구성입니다.",
          // CONFIRM #6 보호자 동반 일정 문구는 반영하지 않음
          "스키와 스노보드 강습을 모두 진행하며, 입문부터 상급까지 레벨에 맞춰 진행합니다.",
        ],
      },
      {
        heading: "하이원 스키강습 비용은 얼마인가요?",
        body: [costLead("하이원")],
        bullets: [
          "표의 금액은 오픈 특가입니다.",
          "하이원은 패찰비가 없습니다.",
          "구성이나 일정이 고민되면 상담으로 안내받을 수 있습니다.",
        ],
        priceTable: true,
      },
      {
        heading: "하이원 강습은 어떤 아이에게 맞나요?",
        body: [
          "하이원을 처음 오거나 아직 리프트를 무서워하는 초보 아이부터, 이미 턴이 되는 아이까지 레벨에 맞춰 진행합니다.",
        ],
        bullets: [
          "초보 아이: 첫 미끄러짐부터 턴이 붙을 때까지 한 아이 페이스에 맞춰 진행합니다.",
          "턴이 되는 아이: 같은 슬로프에서 리듬과 에지를 다듬습니다.",
          "그날 타는 코스는 당일 컨디션을 보고 정합니다.",
        ],
      },
      {
        heading: "하이원 강습 당일에는 무엇을 준비하나요?",
        body: ["헬멧과 장갑을 챙기고, 예약 후 카카오톡으로 받은 만날 장소와 시간을 확인하면 됩니다."],
        bullets: [
          "헬멧과 장갑을 챙겨 주세요.",
          "당일 만날 장소는 예약 후 카카오톡 안내로 확인해 주세요.",
        ],
      },
      {
        heading: "하이원 강습은 어떻게 예약하나요?",
        body: [
          "홈페이지 예약 페이지에서 하이원을 고르고, 강습 시간(2·3·4시간)을 먼저 고른 뒤 시작 시각을 고릅니다. 결제가 완료되면 예약이 접수됩니다.",
        ],
        bullets: [
          "일정이 고민되면 카톡 상담으로 먼저 물어볼 수 있습니다.",
          "예약 후 만날 장소와 시간을 카카오톡으로 안내합니다.",
          BOOKING_REFUND_BULLET,
        ],
        termsLink: true,
      },
      {
        heading: "하이원 강습 안전은 어떻게 준비되어 있나요?",
        body: [
          "강사들은 응급처치 교육을 받고, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다.",
        ],
      },
    ],
    faqs: [
      {
        q: "하이원에서만 강습하나요?",
        a: `하이원뿐 아니라 ${RESORTS_WHERE_COPY.replace("하이원, ", "")}에서도 강습합니다.`,
      },
      {
        q: "스노보드 강습도 되나요?",
        a: "네. 스키와 스노보드 강습을 모두 진행합니다.",
      },
      {
        q: "강습이 끝나면 아이 타는 모습을 볼 수 있나요?",
        a: "네. 강사가 강습 사진·영상과 피드백을 손님에게 직접 보냅니다.",
      },
      {
        q: "강습 시간은 어떻게 고르나요?",
        a: "2시간, 3시간, 4시간 중에서 강습 시간을 먼저 고른 뒤 시작 시각을 고릅니다.",
      },
      {
        q: "강습비는 얼마인가요?",
        a: `${headlineCopy()}입니다. 1:1·2:1·3:1 구성이 있습니다.`,
      },
      INSTRUCTOR_FAQ_KEEP,
      { q: "환불은 어떻게 되나요?", a: REFUND_FAQ_ANSWER },
    ],
  },
  {
    slug: "welli-hilli",
    bookingValue: "웰리힐리파크",
    shortName: "웰리힐리",
    placeName: "웰리힐리파크",
    title: "웰리힐리 어린이 스키강습·보드강습 1:1 | 라이드올다이",
    h1: "웰리힐리 어린이 스키·보드강습",
    description:
      "웰리힐리 스키강습 가격과 어린이 보드강습. 1:1·2:1·3:1 구성, 1:1 2시간 14만원. 패찰비 별도. 카톡 상담과 온라인 예약.",
    ogTitle: "웰리힐리 스키강습 가격 | 어린이 1:1 강습",
    keywords: "웰리힐리 스키강습 가격, 웰리힐리 어린이 스키, 어린이 스키강습",
    layout: "full",
    mentionBadgeFee: true,
    image: LESSON_PHOTOS.carve,
    imageAlt: "웰리힐리파크에서 진행하는 어린이 스키·보드 강습",
    intro: [
      "라이드올다이의 웰리힐리 어린이 스키·보드강습은 홍천 웰리힐리파크에서 1:1·2:1·3:1로 진행하며, 강습 시간은 2·3·4시간 중에서 고릅니다. 웰리힐리 강습은 패찰비 별도입니다. 라이드올다이는 전국 5개 스키장에서 어린이 스키·보드 강습을 진행하는 팀입니다.",
      // 기존 '공인 강사' 문구 유지
      "초급 지형이 완만해 첫 스키·보드를 붙이기 좋습니다. 공인 강사가 아이 키와 걷는 속도에 맞춰 리프트와 슬로프를 고릅니다.",
    ],
    sections: [
      {
        heading: "웰리힐리 스키·보드강습은 어떻게 진행되나요?",
        body: [
          "웰리힐리 강습은 웰리힐리 약속 지점에서 만나 장비와 헬멧을 확인한 뒤 평지 연습으로 시작합니다.",
          "만날 장소와 시간은 예약 후 카카오톡으로 안내합니다.",
        ],
        bullets: [
          "쉬는 간격은 아이 컨디션을 보고 조절합니다.",
          "강습이 끝나면 강사가 그날 배운 내용을 피드백으로 정리하고, 사진·영상과 함께 손님에게 직접 보냅니다.",
        ],
      },
      {
        heading: "웰리힐리 강습은 1:1, 2:1, 3:1 중 무엇을 고를 수 있나요?",
        body: [
          "웰리힐리에서는 1:1, 2:1, 3:1 강습을 모두 고를 수 있고, 한 그룹은 최대 3명입니다.",
          // master 강습 구성 섹션 원문 복원 (요청의 '용평' 배정은 원파일 기준 웰리힐리)
          "2·3·4시간 단위입니다. 강사는 공인 자격과 응급처치 교육을 갖추었고, 강습보험이 적용됩니다.",
        ],
        bullets: [
          "1:1: 아이 한 명에게 강사 한 명이 붙는 구성입니다.",
          "2:1: 아이 두 명이 강사 한 명과 함께하는 구성입니다.",
          "3:1: 아이 세 명이 강사 한 명과 함께하는 구성입니다.",
          "형제나 친구와 같은 강습에 서는 경우 2:1·3:1을 고르면 됩니다.",
          "스키와 스노보드 강습을 모두 진행하며, 입문부터 상급까지 레벨에 맞춰 진행합니다.",
        ],
      },
      {
        heading: "웰리힐리 스키강습 비용은 얼마인가요?",
        body: [costLead("웰리힐리", "웰리힐리는 패찰비 별도입니다.")],
        bullets: [
          "표의 금액은 오픈 특가입니다.",
          "웰리힐리는 패찰비 별도입니다.",
          "구성이나 일정이 고민되면 상담으로 안내받을 수 있습니다.",
        ],
        priceTable: true,
      },
      {
        heading: "웰리힐리 강습은 어떤 아이에게 맞나요?",
        body: [
          "처음 스키·보드를 타는 아이부터 이미 활강이 되는 아이까지, 웰리힐리 강습은 레벨에 맞춰 진행합니다.",
        ],
        bullets: [
          "레벨: 입문(첫 스키), 초급(턴 가능), 중급(패럴럴), 상급(카빙)",
          "주말에만 슬로프에 나오는 아이, 당일로 다녀오는 일정에도 맞출 수 있습니다.",
          "이미 활강이 되는 아이는 턴 각을 다듬는 쪽으로 진행합니다.",
          // CONFIRM #8 숙박 문구는 반영하지 않음
          "처음 타는 아이와 함께하는 강습은 어린이 초보 스키·보드 강습 안내(/consult)에서 볼 수 있습니다.",
        ],
      },
      {
        heading: "웰리힐리 강습 당일에는 무엇을 준비하나요?",
        body: ["헬멧과 장갑을 챙기고, 예약 후 카카오톡으로 받은 만날 장소와 시간을 확인하면 됩니다."],
        bullets: [
          "헬멧과 장갑을 챙겨 주세요.",
          "당일 만날 장소는 예약 후 카카오톡 안내로 확인해 주세요.",
        ],
      },
      {
        heading: "웰리힐리 강습은 어떻게 예약하나요?",
        body: [
          "홈페이지 예약 페이지에서 웰리힐리를 고르고, 강습 시간(2·3·4시간)을 먼저 고른 뒤 시작 시각을 고릅니다. 결제가 완료되면 예약이 접수됩니다.",
        ],
        bullets: [
          "일정이 고민되면 카톡 상담으로 먼저 물어볼 수 있습니다.",
          "예약 후 만날 장소와 시간을 카카오톡으로 안내합니다.",
          BOOKING_REFUND_BULLET,
        ],
        termsLink: true,
      },
      {
        heading: "웰리힐리 강습 안전은 어떻게 준비되어 있나요?",
        body: [
          "강사들은 응급처치 교육을 받고, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다.",
        ],
      },
    ],
    faqs: [
      {
        q: "웰리힐리는 패찰비가 따로 있나요?",
        a: "네. 웰리힐리는 강습비 외에 패찰비가 별도입니다(1인 2시간 40,000원, 3시간은 4시간과 같은 80,000원). 온라인 결제 때 함께 계산됩니다.",
      },
      {
        q: "웰리힐리 말고 다른 스키장에서도 강습하나요?",
        a: `네. 라이드올다이는 전국 5개 스키장(${RESORTS_WHERE_COPY})에서 강습합니다.`,
      },
      {
        q: "강습이 끝나면 아이 타는 모습을 볼 수 있나요?",
        a: "네. 강사가 강습 사진·영상과 피드백을 손님에게 직접 보냅니다.",
      },
      {
        q: "강습비는 얼마인가요?",
        a: `${headlineCopy()}입니다. 1:1·2:1·3:1 구성이 있습니다.`,
      },
      INSTRUCTOR_FAQ_KEEP,
      { q: "환불은 어떻게 되나요?", a: REFUND_FAQ_ANSWER },
    ],
  },
  {
    slug: "vivaldi",
    bookingValue: "비발디파크",
    shortName: "비발디",
    placeName: "비발디파크",
    title: "비발디 어린이 스키강습·보드강습 1:1 | 라이드올다이",
    h1: "비발디 어린이 스키·보드강습",
    description:
      "비발디 스키강습 비용 안내. 1:1·2:1·3:1, 1:1 2시간 14만원. 패찰비와 카톡 상담과 온라인 예약.",
    ogTitle: "비발디 스키강습 비용 | 어린이 1:1",
    keywords: "비발디 스키강습 비용, 비발디파크 어린이 스키, 어린이 스키강습",
    layout: "full",
    mentionBadgeFee: true,
    image: LESSON_PHOTOS.slope,
    imageAlt: "비발디파크에서 진행하는 어린이 스키·보드 강습",
    intro: [
      "라이드올다이의 비발디 어린이 스키·보드강습은 비발디파크에서 1:1·2:1·3:1로 진행하며, 강습 시간은 2·3·4시간 중에서 고릅니다. 비발디 강습은 패찰비 별도입니다. 라이드올다이는 전국 5개 스키장에서 어린이 스키·보드 강습을 진행하는 팀입니다.",
      // 기존 '공인 강사' 문구 유지
      "라이드올다이 공인 강사가 비발디 슬로프에서 1:1·2:1·3:1 어린이 스키·보드강습을 진행합니다. 응급처치 교육을 이수했고 강습보험이 적용됩니다.",
    ],
    sections: [
      {
        heading: "비발디 스키·보드강습은 어떻게 진행되나요?",
        // CONFIRM #5: 용평·비발디·지산 '약속 지점'은 확인 전이라 '만날 장소'로 표기
        body: [
          "비발디 강습은 예약한 시간에 비발디 만날 장소에서 만나 시작하고, 아이 레벨과 컨디션에 맞춰 진행합니다.",
          "만날 장소와 시간은 예약 후 카카오톡으로 안내합니다.",
        ],
        bullets: [
          "만나면 장비 착용 상태를 확인하고 강습을 시작합니다.",
          "쉬는 간격은 아이 컨디션을 보고 조절합니다.",
          "강습이 끝나면 강사가 그날 배운 내용을 피드백으로 정리하고, 사진·영상과 함께 손님에게 직접 보냅니다.",
        ],
      },
      {
        heading: "비발디 강습은 1:1, 2:1, 3:1 중 무엇을 고를 수 있나요?",
        body: ["비발디에서는 1:1, 2:1, 3:1 강습을 모두 고를 수 있고, 한 그룹은 최대 3명입니다."],
        bullets: [
          "1:1: 아이 한 명에게 강사 한 명이 붙는 구성입니다.",
          "2:1: 아이 두 명이 강사 한 명과 함께하는 구성입니다.",
          "3:1: 아이 세 명이 강사 한 명과 함께하는 구성입니다.",
          "형제나 친구와 같은 강습에 서는 경우 2:1·3:1을 고르면 됩니다.",
          "스키와 스노보드 강습을 모두 진행하며, 입문부터 상급까지 레벨에 맞춰 진행합니다.",
        ],
      },
      {
        heading: "비발디 스키강습 비용은 얼마인가요?",
        body: [costLead("비발디", "비발디는 패찰비 별도입니다.")],
        bullets: [
          "표의 금액은 오픈 특가입니다.",
          "비발디는 패찰비 별도입니다.",
          "구성이나 일정이 고민되면 상담으로 안내받을 수 있습니다.",
        ],
        priceTable: true,
      },
      {
        heading: "비발디 강습은 어떤 아이에게 맞나요?",
        body: ["처음 스키·보드를 타는 아이부터 상급 아이까지, 비발디 강습은 레벨에 맞춰 진행합니다."],
        bullets: [
          "레벨: 입문(첫 스키), 초급(턴 가능), 중급(패럴럴), 상급(카빙)",
          "처음 타는 아이와 함께하는 강습은 어린이 초보 스키·보드 강습 안내(/consult)에서 볼 수 있습니다.",
        ],
      },
      {
        heading: "비발디 강습 당일에는 무엇을 준비하나요?",
        body: ["헬멧과 장갑을 챙기고, 예약 후 카카오톡으로 받은 만날 장소와 시간을 확인하면 됩니다."],
        bullets: [
          "헬멧과 장갑을 챙겨 주세요.",
          "당일 만날 장소는 예약 후 카카오톡 안내로 확인해 주세요.",
        ],
      },
      {
        heading: "비발디 강습은 어떻게 예약하나요?",
        body: [
          "홈페이지 예약 페이지에서 비발디를 고르고, 강습 시간(2·3·4시간)을 먼저 고른 뒤 시작 시각을 고릅니다. 결제가 완료되면 예약이 접수됩니다.",
        ],
        bullets: [
          "일정이 고민되면 카톡 상담으로 먼저 물어볼 수 있습니다.",
          "예약 후 만날 장소와 시간을 카카오톡으로 안내합니다.",
          BOOKING_REFUND_BULLET,
        ],
        termsLink: true,
      },
      {
        heading: "비발디 강습 안전은 어떻게 준비되어 있나요?",
        body: [
          "강사들은 응급처치 교육을 받고, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다.",
        ],
      },
    ],
    faqs: [
      { q: "비발디는 패찰비가 따로 있나요?", a: "네. 비발디는 강습비 외에 패찰비 별도입니다." },
      {
        q: "비발디 말고 다른 스키장에서도 강습하나요?",
        a: `네. 라이드올다이는 전국 5개 스키장(${RESORTS_WHERE_COPY})에서 강습합니다.`,
      },
      {
        q: "강습이 끝나면 아이 타는 모습을 볼 수 있나요?",
        a: "네. 강사가 강습 사진·영상과 피드백을 손님에게 직접 보냅니다.",
      },
      {
        q: "강습비는 얼마인가요?",
        a: `${headlineCopy()}입니다. 1:1·2:1·3:1 구성이 있습니다.`,
      },
      INSTRUCTOR_FAQ_KEEP,
      { q: "환불은 어떻게 되나요?", a: REFUND_FAQ_ANSWER },
    ],
  },
  {
    slug: "jisan",
    bookingValue: "지산포레스트",
    shortName: "지산",
    placeName: "지산포레스트",
    title: "지산 어린이 스키강습·보드강습 1:1 | 라이드올다이",
    h1: "지산 어린이 스키·보드강습",
    description:
      "지산 스키강습 가격. 1:1·2:1·3:1 어린이 스키·보드강습, 1:1 2시간 14만원. 패찰비 별도. 카톡 상담과 온라인 예약.",
    ogTitle: "지산 스키강습 가격 | 어린이 1:1",
    keywords: "지산 스키강습 가격, 지산 어린이 스키, 어린이 스키강습",
    layout: "full",
    mentionBadgeFee: true,
    image: LESSON_PHOTOS.lift,
    imageAlt: "지산에서 진행하는 어린이 스키·보드 강습",
    intro: [
      "라이드올다이의 지산 어린이 스키·보드강습은 지산포레스트에서 1:1·2:1·3:1로 진행하며, 강습 시간은 2·3·4시간 중에서 고릅니다. 지산 강습은 패찰비 별도입니다. 라이드올다이는 전국 5개 스키장에서 어린이 스키·보드 강습을 진행하는 팀입니다.",
      // 기존 '공인 강사' 문구 유지
      "공인 강사가 지산 슬로프에서 어린이 스키·보드를 1:1·2:1·3:1로 진행합니다. 응급처치 교육을 이수했으며 강습보험이 적용됩니다.",
    ],
    sections: [
      {
        heading: "지산 스키·보드강습은 어떻게 진행되나요?",
        body: [
          "지산 강습은 예약한 시간에 지산 만날 장소에서 만나 시작하고, 아이 레벨과 컨디션에 맞춰 진행합니다.",
          "만날 장소와 시간은 예약 후 카카오톡으로 안내합니다.",
        ],
        bullets: [
          "만나면 장비 착용 상태를 확인하고 강습을 시작합니다.",
          "쉬는 간격은 아이 컨디션을 보고 조절합니다.",
          "강습이 끝나면 강사가 그날 배운 내용을 피드백으로 정리하고, 사진·영상과 함께 손님에게 직접 보냅니다.",
        ],
      },
      {
        heading: "지산 강습은 1:1, 2:1, 3:1 중 무엇을 고를 수 있나요?",
        body: ["지산에서는 1:1, 2:1, 3:1 강습을 모두 고를 수 있고, 한 그룹은 최대 3명입니다."],
        bullets: [
          "1:1: 아이 한 명에게 강사 한 명이 붙는 구성입니다.",
          "2:1: 아이 두 명이 강사 한 명과 함께하는 구성입니다.",
          "3:1: 아이 세 명이 강사 한 명과 함께하는 구성입니다.",
          "형제나 친구와 같은 강습에 서는 경우 2:1·3:1을 고르면 됩니다.",
          "스키와 스노보드 강습을 모두 진행하며, 입문부터 상급까지 레벨에 맞춰 진행합니다.",
        ],
      },
      {
        heading: "지산 스키강습 비용은 얼마인가요?",
        body: [costLead("지산", "지산은 패찰비 별도입니다.")],
        bullets: [
          "표의 금액은 오픈 특가입니다.",
          "지산은 패찰비 별도입니다.",
          "구성이나 일정이 고민되면 상담으로 안내받을 수 있습니다.",
        ],
        priceTable: true,
      },
      {
        heading: "지산 강습은 어떤 아이에게 맞나요?",
        body: ["처음 스키·보드를 타는 아이부터 상급 아이까지, 지산 강습은 레벨에 맞춰 진행합니다."],
        bullets: [
          "레벨: 입문(첫 스키), 초급(턴 가능), 중급(패럴럴), 상급(카빙)",
          "처음 타는 아이와 함께하는 강습은 어린이 초보 스키·보드 강습 안내(/consult)에서 볼 수 있습니다.",
        ],
      },
      {
        heading: "지산 강습 당일에는 무엇을 준비하나요?",
        body: ["헬멧과 장갑을 챙기고, 예약 후 카카오톡으로 받은 만날 장소와 시간을 확인하면 됩니다."],
        bullets: [
          "헬멧과 장갑을 챙겨 주세요.",
          "당일 만날 장소는 예약 후 카카오톡 안내로 확인해 주세요.",
        ],
      },
      {
        heading: "지산 강습은 어떻게 예약하나요?",
        body: [
          "홈페이지 예약 페이지에서 지산을 고르고, 강습 시간(2·3·4시간)을 먼저 고른 뒤 시작 시각을 고릅니다. 결제가 완료되면 예약이 접수됩니다.",
        ],
        bullets: [
          "일정이 고민되면 카톡 상담으로 먼저 물어볼 수 있습니다.",
          "예약 후 만날 장소와 시간을 카카오톡으로 안내합니다.",
          BOOKING_REFUND_BULLET,
        ],
        termsLink: true,
      },
      {
        heading: "지산 강습 안전은 어떻게 준비되어 있나요?",
        body: [
          "강사들은 응급처치 교육을 받고, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다.",
        ],
      },
    ],
    faqs: [
      { q: "지산은 패찰비가 따로 있나요?", a: "네. 지산은 강습비 외에 패찰비 별도입니다." },
      {
        q: "지산 말고 다른 스키장에서도 강습하나요?",
        a: `네. 라이드올다이는 전국 5개 스키장(${RESORTS_WHERE_COPY})에서 강습합니다.`,
      },
      {
        q: "강습이 끝나면 아이 타는 모습을 볼 수 있나요?",
        a: "네. 강사가 강습 사진·영상과 피드백을 손님에게 직접 보냅니다.",
      },
      {
        q: "강습비는 얼마인가요?",
        a: `${headlineCopy()}입니다. 1:1·2:1·3:1 구성이 있습니다.`,
      },
      INSTRUCTOR_FAQ_KEEP,
      { q: "환불은 어떻게 되나요?", a: REFUND_FAQ_ANSWER },
    ],
  },
  {
    slug: "yongpyong",
    bookingValue: "용평리조트",
    shortName: "용평",
    placeName: "용평리조트",
    title: "용평 어린이 스키강습·보드강습 1:1 | 라이드올다이",
    h1: "용평 어린이 스키·보드강습",
    description:
      "용평 스키강습 유아·어린이 1:1 강습. 1:1·2:1 구성(3:1 없음), 1:1 2시간 14만원. 카톡 상담과 온라인 예약.",
    ogTitle: "용평 스키강습 유아 | 라이드올다이",
    keywords: "용평 스키강습 유아, 용평 어린이 스키, 어린이 스키강습",
    layout: "full",
    mentionBadgeFee: false,
    image: LESSON_PHOTOS.air,
    imageAlt: "용평에서 진행하는 어린이 스키·보드 강습",
    intro: [
      "라이드올다이의 용평 어린이 스키·보드강습은 평창 용평에서 1:1·2:1로 진행하며, 강습 시간은 2·3·4시간 중에서 고릅니다. 라이드올다이는 전국 5개 스키장에서 어린이 스키·보드 강습을 진행하는 팀입니다.",
      // 기존 '공인 강사' 문구 유지 (허가·적법성 문구는 넣지 않음)
      "평창 용평에서 어린이 스키·보드 강습을 진행합니다. 1:1·2:1(용평은 3:1 강습이 없습니다), 공인 강사, 응급처치 교육 이수, 강습보험 적용.",
    ],
    sections: [
      {
        heading: "용평 스키·보드강습은 어떻게 진행되나요?",
        body: [
          "용평 강습은 예약한 시간에 용평 만날 장소에서 만나 시작하고, 아이 레벨과 컨디션에 맞춰 진행합니다.",
          "만날 장소와 시간은 예약 후 카카오톡으로 안내합니다.",
        ],
        bullets: [
          "만나면 장비 착용 상태를 확인하고 강습을 시작합니다.",
          "쉬는 간격은 아이 컨디션을 보고 조절합니다.",
          "강습이 끝나면 강사가 그날 배운 내용을 피드백으로 정리하고, 사진·영상과 함께 손님에게 직접 보냅니다.",
        ],
      },
      {
        heading: "용평 강습은 1:1과 2:1 중 무엇을 고를 수 있나요?",
        body: ["용평에서는 1:1과 2:1 강습만 고를 수 있고, 3:1 강습은 없습니다."],
        bullets: [
          "1:1: 아이 한 명에게 강사 한 명이 붙는 구성입니다.",
          "2:1: 아이 두 명이 강사 한 명과 함께하는 구성입니다.",
          "형제나 친구 둘이 함께 배우는 경우 2:1을 고를 수 있습니다.",
          "스키와 스노보드 강습을 모두 진행하며, 입문부터 상급까지 레벨에 맞춰 진행합니다.",
        ],
      },
      {
        heading: "용평 스키강습 비용은 얼마인가요?",
        body: [costLead("용평")],
        bullets: [
          "표의 금액은 오픈 특가입니다.",
          "용평은 패찰비가 없습니다.",
          "구성이나 일정이 고민되면 상담으로 안내받을 수 있습니다.",
        ],
        priceTable: true,
      },
      {
        heading: "용평 강습은 어떤 아이에게 맞나요?",
        body: [
          "처음 스키·보드를 타는 아이부터 상급 아이까지, 용평 강습은 레벨에 맞춰 1:1 또는 2:1로 진행합니다.",
        ],
        bullets: [
          "레벨: 입문(첫 스키), 초급(턴 가능), 중급(패럴럴), 상급(카빙)",
          "처음 타는 아이와 함께하는 강습은 어린이 초보 스키·보드 강습 안내(/consult)에서 볼 수 있습니다.",
        ],
      },
      {
        heading: "용평 강습 당일에는 무엇을 준비하나요?",
        body: ["헬멧과 장갑을 챙기고, 예약 후 카카오톡으로 받은 만날 장소와 시간을 확인하면 됩니다."],
        bullets: [
          "헬멧과 장갑을 챙겨 주세요.",
          "당일 만날 장소는 예약 후 카카오톡 안내로 확인해 주세요.",
        ],
      },
      {
        heading: "용평 강습은 어떻게 예약하나요?",
        body: [
          "홈페이지 예약 페이지에서 용평을 고르고, 강습 시간(2·3·4시간)을 먼저 고른 뒤 시작 시각을 고릅니다. 결제가 완료되면 예약이 접수됩니다.",
        ],
        bullets: [
          "일정이 고민되면 카톡 상담으로 먼저 물어볼 수 있습니다.",
          "예약 후 만날 장소와 시간을 카카오톡으로 안내합니다.",
          BOOKING_REFUND_BULLET,
        ],
        termsLink: true,
      },
      {
        heading: "용평 강습 안전은 어떻게 준비되어 있나요?",
        body: [
          "강사들은 응급처치 교육을 받고, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다.",
        ],
      },
    ],
    faqs: [
      {
        q: "용평에서도 3:1 강습이 되나요?",
        a: "아니요. 용평은 1:1·2:1 강습만 진행합니다.",
      },
      {
        q: "용평 말고 다른 스키장에서도 강습하나요?",
        a: `네. 라이드올다이는 전국 5개 스키장(${RESORTS_WHERE_COPY})에서 강습합니다.`,
      },
      {
        q: "강습이 끝나면 아이 타는 모습을 볼 수 있나요?",
        a: "네. 강사가 강습 사진·영상과 피드백을 손님에게 직접 보냅니다.",
      },
      {
        q: "강습비는 얼마인가요?",
        a: `${headlineCopy()}입니다. 용평은 1:1·2:1 구성만 있습니다(3:1 없음).`,
      },
      INSTRUCTOR_FAQ_KEEP,
      { q: "환불은 어떻게 되나요?", a: REFUND_FAQ_ANSWER },
    ],
  },
];

export function resortLandingBySlug(slug: string): ResortLanding | undefined {
  return RESORT_LANDINGS.find((row) => row.slug === slug);
}

export function bookingValueFromResortQuery(raw: string | null | undefined): string {
  const value = (raw || "").trim();
  if (!value) return SKI_RESORTS[0].value;
  const bySlug = RESORT_LANDINGS.find((row) => row.slug === value);
  if (bySlug) return bySlug.bookingValue;
  const byBooking = SKI_RESORTS.find((row) => row.value === value);
  if (byBooking) return byBooking.value;
  const byLabel = SKI_RESORTS.find(
    (row) => row.label === value || row.label.replace("파크", "") === value
  );
  if (byLabel) return byLabel.value;
  return SKI_RESORTS[0].value;
}

export function bookHref(slug: ResortLandingSlug): string {
  return `/book?resort=${slug}`;
}

export function kakaoHref(): string {
  return KAKAO_CONSULT_URL;
}

export function resortCanonical(slug: ResortLandingSlug): string {
  return `${SITE_URL}/resorts/${slug}`;
}

export function earlyBirdCopy(): string {
  return SALE_PRICE_COPY;
}

export { earlyBirdFromCopy, resortHasBadgeFee };

export function formatManwon(amount: number): string {
  return `${amount / 10_000}만원`;
}
