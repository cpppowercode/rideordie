/** Meta(Facebook) 픽셀 공개 ID. 비밀값이 아니다. */
export const META_PIXEL_ID = "2076228369761544";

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

/** 클라이언트 라우팅 시 PageView. 스크립트 로드 전엔 무시한다. */
export function trackMetaPageView() {
  if (typeof window === "undefined") return;
  window.fbq?.("track", "PageView");
}
