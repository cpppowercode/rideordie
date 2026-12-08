import { SALE_TABLE, type Ratio } from "@/lib/pricing-tables";

/** 메타(인스타) 광고 전용 랜딩 /lp. 행동은 채널톡 문의 하나. */
export const LP_PATH = "/lp";
export const LP_TITLE = "어린이 초보 스키·보드 강습";
export const LP_HEADLINE = "우리 아이 첫 스키·보드, 겁 없이 시작해요";
export const LP_BUTTON_LABEL = "Ride or Die 채널톡으로 문의하기";

export const LP_POINTS = [
  {
    title: "1:1이 가장 집중돼요",
    body: "강사님이 아이 한 명에게만 집중해서 실력이 빨리 늘어요.",
  },
  {
    title: "강사 응급처치 교육 이수",
    body: "강사 모두 응급처치 교육을 받았어요.",
  },
  {
    title: "여러 스키장에서 강습해요",
    body: "하이원 · 비발디 · 용평 · 웰리힐리 · 지산에서 만나요.",
  },
  {
    title: "어린이 초급 강습 전문",
    body: "처음 타는 아이 눈높이에 맞춰 천천히 알려드려요.",
  },
] as const;

/** 스마트스토어 구매 후기 원문(/workspace/p2_reviews.json). 이름·아이디 없음. */
export const LP_REVIEWS = [
  {
    text: "아이가 겁이많은데 친절하게 잘해주셔서\n처음인데도 재미있게잘배웠습니다",
  },
  {
    text: "아이의 실력을 정확하게 파악하여 가르쳐주시고\n자세한 피드백을 주셔서,\n다음 단계에 어떻게 해줘야 될지 명확하게 판단할 수 있었습니다.\n다음번에도 해야지요~",
  },
  {
    text: "급하게.전날 저녁에 예약 잡았는데 너무 신경써주셔서 감사합니다. 또한 오늘 강습을 아이가 너무 맘에 들어하여서 처음 스키를 접하였는데도 중급자까지 타고 내려와서 깜짝 놀랐습니다~ 다음에도 오늘 배운 강사님에게 또 강습하고 싶다네요~ 최곱니다.",
  },
] as const;

export const LP_REVIEW_SOURCE = "스마트스토어 구매 후기";

export const LP_PRICE_NOTE =
  "비발디·지산·웰리힐리는 패찰비가 별도예요. 용평은 1:1·2:1 강습만 가능해요.";

const PEOPLE: Record<Ratio, number> = { "1:1": 1, "2:1": 2, "3:1": 3 };

export type LpPriceRow = {
  ratio: Ratio;
  /** 시간당 인당 금액(원, 반올림 전 값) */
  perHourPerPerson: number;
  /** 화면 표기. 딱 떨어지지 않으면 '약'을 붙인다. */
  label: string;
};

function formatMan(won: number): { text: string; approx: boolean } {
  const man = won / 10_000;
  const rounded = Math.round(man * 10) / 10;
  const approx = Math.abs(rounded - man) > 1e-9;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return { text: `${text}만원`, approx };
}

/** 판매가 표(SALE_TABLE)에서 시간당 인당 금액을 계산한다. 시간(2·3·4)별 값이 같을 때만 쓴다. */
export function lpPriceRows(): LpPriceRow[] {
  return (Object.keys(PEOPLE) as Ratio[]).map((ratio) => {
    const per = ([2, 3, 4] as const).map(
      (h) => SALE_TABLE[ratio][h] / PEOPLE[ratio] / h,
    );
    const first = per[0];
    for (const v of per) {
      if (Math.abs(v - first) > 1) {
        throw new Error(`시간당 인당 금액이 시간마다 달라요: ${ratio}`);
      }
    }
    const { text, approx } = formatMan(first);
    return {
      ratio,
      perHourPerPerson: first,
      label: approx ? `약 ${text}` : text,
    };
  });
}

/* ---------- 광고 유입(UTM) ---------- */

export const LP_ATTRIBUTION_KEY = "rd_ad_attribution";
export const LP_AD_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;
export type LpAdKey = (typeof LP_AD_KEYS)[number];
export type LpAttribution = { [K in LpAdKey]?: string } & {
  landing_page?: string;
};
type StorageLike = Pick<Storage, "getItem" | "setItem">;

function clean(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const v = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 200);
  return v || undefined;
}

export function parseLpAttribution(search: string): LpAttribution {
  const params = new URLSearchParams(search);
  const out: LpAttribution = {};
  for (const key of LP_AD_KEYS) {
    const v = clean(params.get(key));
    if (v) out[key] = v;
  }
  return out;
}

export function readLpAttribution(storage: StorageLike | null): LpAttribution {
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(LP_ATTRIBUTION_KEY) || "{}") as Record<string, unknown>;
    const out: LpAttribution = {};
    for (const key of LP_AD_KEYS) {
      const v = clean(parsed[key]);
      if (v) out[key] = v;
    }
    const landing = clean(parsed.landing_page);
    if (landing) out.landing_page = landing;
    return out;
  } catch {
    return {};
  }
}

/** 세션 첫 광고 값을 유지하고 빈 칸만 채워 저장한다. */
export function captureLpAttribution(
  search: string,
  href: string,
  storage: StorageLike | null,
): LpAttribution {
  const stored = readLpAttribution(storage);
  const incoming = parseLpAttribution(search);
  const merged: LpAttribution = { ...stored };
  for (const key of LP_AD_KEYS) {
    if (!merged[key] && incoming[key]) merged[key] = incoming[key];
  }
  if (!merged.landing_page && Object.keys(incoming).length > 0) {
    merged.landing_page = clean(href);
  }
  if (storage && Object.keys(merged).length > 0) {
    try {
      storage.setItem(LP_ATTRIBUTION_KEY, JSON.stringify(merged));
    } catch {
      /* 저장이 막혀도 이번 값은 그대로 쓴다 */
    }
  }
  return merged;
}

/** 채널톡 상담 프로필에 보이는 광고 유입 값. */
export function lpChannelProfile(attr: LpAttribution): Record<string, string> {
  const names: Record<LpAdKey, string> = {
    utm_source: "utmSource",
    utm_medium: "utmMedium",
    utm_campaign: "utmCampaign",
    utm_content: "utmContent",
    utm_term: "utmTerm",
    fbclid: "fbclid",
  };
  const profile: Record<string, string> = {};
  const parts: string[] = [];
  for (const key of LP_AD_KEYS) {
    const v = attr[key];
    if (!v) continue;
    profile[names[key]] = v;
    parts.push(`${key}=${v}`);
  }
  if (attr.landing_page) profile.landingPage = attr.landing_page;
  if (parts.length > 0) profile["광고유입"] = parts.join(" / ");
  return profile;
}

/* ---------- 모바일 판별: 모바일에서는 상담창을 자동으로 열지 않는다 ---------- */

export const LP_MOBILE_MAX_WIDTH = 768;
const IN_APP_UA = /Instagram|FBAN|FBAV|FB_IAB|FBIOS/i;

export type LpDeviceInfo = {
  width: number;
  coarsePointer: boolean;
  maxTouchPoints: number;
  userAgent: string;
};

/**
 * 좁은 화면(768px 이하), 터치 기기, 인스타·페북 인앱 브라우저 중 하나면 모바일.
 * 모바일은 하단 버튼을 누를 때만 상담창을 연다. PC만 기존처럼 자동으로 연다.
 */
export function isLpMobile(d: LpDeviceInfo): boolean {
  if (d.width <= LP_MOBILE_MAX_WIDTH) return true;
  if (d.coarsePointer || d.maxTouchPoints > 0) return true;
  return IN_APP_UA.test(d.userAgent);
}

/* ---------- 픽셀 ---------- */

export const LP_CHAT_EVENTS = ["Contact", "Lead"] as const;
export const LP_LEAD_ONLY = ["Lead"] as const;
const EVENT_KEY_PREFIX = "rd_lp_event_";

function trackOnce(
  events: readonly string[],
  fbq: ((...args: unknown[]) => void) | undefined,
  storage: StorageLike | null,
): string[] {
  if (!fbq) return [];
  const sent: string[] = [];
  for (const event of events) {
    const key = `${EVENT_KEY_PREFIX}${event}`;
    let done = false;
    try {
      done = storage?.getItem(key) === "1";
    } catch {
      done = false;
    }
    if (done) continue;
    fbq("track", event);
    sent.push(event);
    try {
      storage?.setItem(key, "1");
    } catch {
      /* 저장이 막혀도 이미 보냈다 */
    }
  }
  return sent;
}

/**
 * 손님이 실제로 대화를 만들었을 때(세션당 한 번).
 * - PC: Contact·Lead (기존 동작)
 * - 모바일: Lead만. Contact는 하단 버튼을 누를 때 보낸다.
 * fbq가 없으면 보내지 않고 표시도 남기지 않는다(다음 기회에 다시 시도).
 */
export function trackLpChatCreated(
  fbq: ((...args: unknown[]) => void) | undefined,
  storage: StorageLike | null,
  options: { mobile?: boolean } = {},
): string[] {
  return trackOnce(options.mobile ? LP_LEAD_ONLY : LP_CHAT_EVENTS, fbq, storage);
}

/** 모바일에서 하단 '채널톡으로 문의하기' 버튼을 눌렀을 때 Contact(세션당 한 번). */
export function trackLpButtonContact(
  fbq: ((...args: unknown[]) => void) | undefined,
  storage: StorageLike | null,
): string[] {
  return trackOnce(["Contact"], fbq, storage);
}
