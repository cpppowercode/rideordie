/** Meta(Facebook) 픽셀 공개 ID. 비밀값이 아니다. */
export const META_PIXEL_ID = "2076228369761544";

export type MetaStandardEvent = "PageView" | "Contact" | "Lead";

const EVENT_STORAGE_PREFIX = "rd_meta_event_";

type FbqFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function getSessionStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function eventStorageKey(event: MetaStandardEvent): string {
  return `${EVENT_STORAGE_PREFIX}${event}`;
}

/** 같은 세션에서 동일 표준 이벤트가 두 번 나가지 않게 한다. */
export function hasTrackedMetaEvent(
  event: MetaStandardEvent,
  storage: StorageLike | null = getSessionStorage(),
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(eventStorageKey(event)) === "1";
  } catch {
    return false;
  }
}

export function markMetaEventTracked(
  event: MetaStandardEvent,
  storage: StorageLike | null = getSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(eventStorageKey(event), "1");
  } catch {
    // 저장 실패해도 픽셀 전송은 이미 끝난 뒤 호출한다.
  }
}

/** 클라이언트 라우팅 시 PageView. 스크립트 로드 전엔 무시한다. */
export function trackMetaPageView() {
  if (typeof window === "undefined") return;
  window.fbq?.("track", "PageView");
}

/**
 * 표준 이벤트 전송. Contact·Lead는 세션당 한 번만 보낸다.
 * fbq가 아직 없으면 보내지 않고, 나중에 다시 시도할 수 있게 표시도 남기지 않는다.
 */
export function trackMetaEvent(
  event: Exclude<MetaStandardEvent, "PageView">,
  options?: {
    storage?: StorageLike | null;
    fbq?: FbqFunction;
  },
): boolean {
  const storage = options?.storage === undefined ? getSessionStorage() : options.storage;
  if (hasTrackedMetaEvent(event, storage)) return false;
  const fbq = options?.fbq ?? (typeof window !== "undefined" ? window.fbq : undefined);
  if (!fbq) return false;
  fbq("track", event);
  markMetaEventTracked(event, storage);
  return true;
}
