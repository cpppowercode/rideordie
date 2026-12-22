/** 채널톡 공개 플러그인 키. env가 있으면 우선, 없으면 기본값으로 배포만으로 동작. */
export const DEFAULT_CHANNELTALK_PLUGIN_KEY =
  "a7826be5-8e5c-4fe3-9cd1-47b044d4f503";

/** 공개 사이트 UI 언어 — 채널톡 boot 옵션에 고정. */
export const CHANNELTALK_LANGUAGE = "ko" as const;

/** 예약·결제 흐름 — 하단 CTA를 가리지 않도록 런처 숨김. ChatWidget과 동일 규칙. 손님 피드백 화면은 사진 저장 버튼·내용을 가려서 숨김(상단 카톡 상담은 그대로). */
export const CHANNELTALK_HIDDEN_PATH =
  /^\/(book|checkout|feedback)(\/|$)/;

/** 광고 랜딩. 접속 시 상담창을 바로 연다. */
export const CHANNELTALK_AUTO_OPEN_PATH = /^\/consult(\/|$)/;

export const AD_ATTRIBUTION_STORAGE_KEY = "rd_ad_attribution";

export const AD_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

export type AdParamKey = (typeof AD_PARAM_KEYS)[number];

export type AdAttribution = {
  [K in AdParamKey]?: string;
} & {
  landing_page?: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function getChannelTalkPluginKey(
  envValue: string | undefined = process.env.NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY,
): string {
  const trimmed = envValue?.trim();
  return trimmed || DEFAULT_CHANNELTALK_PLUGIN_KEY;
}

export type ChannelTalkProfile = Record<string, string>;

export type ChannelTalkBootOptions = {
  pluginKey: string;
  language: typeof CHANNELTALK_LANGUAGE;
  hideChannelButtonOnBoot: boolean;
  trackUtmSource: true;
  profile?: ChannelTalkProfile;
};

/** ChannelIO("boot", options) 에 넘기는 공개 옵션. language 는 항상 한국어. */
export function getChannelTalkBootOptions(options: {
  pluginKey: string;
  hideChannelButtonOnBoot?: boolean;
  profile?: ChannelTalkProfile;
}): ChannelTalkBootOptions {
  const boot: ChannelTalkBootOptions = {
    pluginKey: options.pluginKey,
    language: CHANNELTALK_LANGUAGE,
    hideChannelButtonOnBoot: Boolean(options.hideChannelButtonOnBoot),
    trackUtmSource: true,
  };
  if (options.profile && Object.keys(options.profile).length > 0) {
    boot.profile = options.profile;
  }
  return boot;
}

export function isChannelTalkEnabled(
  envValue?: string | undefined,
): boolean {
  return getChannelTalkPluginKey(envValue).length > 0;
}

export function shouldHideChannelTalk(pathname: string): boolean {
  return CHANNELTALK_HIDDEN_PATH.test(pathname || "");
}

/** 상품 상세 모바일 하단 예약 바와 겹치지 않게 런처를 올릴 경로. */
export function shouldOffsetChannelTalkForMobileCta(pathname: string): boolean {
  return /^\/product(\/|$)/.test(pathname || "");
}

export function shouldAutoOpenChannelTalk(pathname: string): boolean {
  return CHANNELTALK_AUTO_OPEN_PATH.test(pathname || "");
}

const MAX_AD_VALUE_LENGTH = 200;

export function sanitizeAdValue(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, MAX_AD_VALUE_LENGTH);
}

export function parseAdAttribution(
  search: string,
  pageUrl?: string,
): AdAttribution {
  const query = search.startsWith("?") || search.length === 0 ? search : `?${search}`;
  const params = new URLSearchParams(query);
  const result: AdAttribution = {};
  for (const key of AD_PARAM_KEYS) {
    const value = sanitizeAdValue(params.get(key));
    if (value) result[key] = value;
  }
  const landing = sanitizeAdValue(pageUrl);
  if (landing) result.landing_page = landing;
  return result;
}

export function hasAdParams(attr: AdAttribution | null | undefined): boolean {
  if (!attr) return false;
  return AD_PARAM_KEYS.some((key) => Boolean(attr[key]));
}

export function readStoredAdAttribution(
  storage: StorageLike | null,
): AdAttribution {
  if (!storage) return {};
  try {
    const raw = storage.getItem(AD_ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const result: AdAttribution = {};
    for (const key of [...AD_PARAM_KEYS, "landing_page"] as const) {
      const value = sanitizeAdValue((parsed as Record<string, unknown>)[key] as string | undefined);
      if (value) {
        if (key === "landing_page") result.landing_page = value;
        else result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/** 세션 첫 광고 값을 유지한다. 비어 있는 칸만 채운다. */
export function mergeAdAttribution(
  stored: AdAttribution,
  incoming: AdAttribution,
): AdAttribution {
  const merged: AdAttribution = { ...stored };
  for (const key of AD_PARAM_KEYS) {
    if (!merged[key] && incoming[key]) merged[key] = incoming[key];
  }
  if (!merged.landing_page && incoming.landing_page) {
    merged.landing_page = incoming.landing_page;
  }
  return merged;
}

export function captureAdAttribution(
  search: string,
  pageUrl?: string,
  storage: StorageLike | null = null,
): AdAttribution {
  const stored = readStoredAdAttribution(storage);
  const incoming = parseAdAttribution(search, hasAdParams(parseAdAttribution(search)) ? pageUrl : undefined);
  const merged = mergeAdAttribution(stored, incoming);
  if (storage && Object.keys(merged).length > 0) {
    try {
      storage.setItem(AD_ATTRIBUTION_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // 저장 실패해도 이번 요청 값은 반환한다.
    }
  }
  return merged;
}

/** 채널톡 상담 프로필에 보이는 광고 유입 값. */
export function toChannelTalkProfile(attr: AdAttribution): ChannelTalkProfile {
  const profile: ChannelTalkProfile = {};
  const labels: Record<AdParamKey, string> = {
    utm_source: "utmSource",
    utm_medium: "utmMedium",
    utm_campaign: "utmCampaign",
    utm_content: "utmContent",
    utm_term: "utmTerm",
    fbclid: "fbclid",
  };
  const summaryParts: string[] = [];
  for (const key of AD_PARAM_KEYS) {
    const value = attr[key];
    if (!value) continue;
    profile[labels[key]] = value;
    summaryParts.push(`${key}=${value}`);
  }
  if (attr.landing_page) {
    profile.landingPage = attr.landing_page;
  }
  if (summaryParts.length > 0) {
    profile["광고유입"] = summaryParts.join(" / ");
  }
  return profile;
}

/** 채널톡 페이지 정보에 쓸 주소. 저장된 UTM을 붙여 상담에서 보이게 한다. */
export function toChannelTalkPage(currentHref: string, attr: AdAttribution): string {
  try {
    const url = new URL(currentHref, "https://rideordie.kr");
    for (const key of AD_PARAM_KEYS) {
      const value = attr[key];
      if (value && !url.searchParams.get(key)) {
        url.searchParams.set(key, value);
      }
    }
    return url.toString();
  } catch {
    return currentHref;
  }
}

export function registerChannelTalkPixelEvents(
  ch: (...args: unknown[]) => void,
  track: (event: "Contact" | "Lead") => void,
): void {
  ch("onShowMessenger", () => {
    track("Contact");
  });
  ch("onChatCreated", () => {
    track("Lead");
  });
}
