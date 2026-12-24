/**
 * 손님 피드백 사진 주소 도우미.
 * 어드민이 준 Supabase 서명 주소(feedback-photos 버킷)만 우리 서버 주소(/api/feedback/media)로 바꾼다.
 * - 목록 작은 사진: 줄인 사진(thumb) → 휴대폰이 원본(평균 약 480KB, 최대 1.4MB)을 받지 않게.
 * - 저장: 같은 사이트 주소 + 파일 받기 표시 → 휴대폰 브라우저가 '파일로 받기'로 처리.
 */

export const FEEDBACK_MEDIA_PATH = "/api/feedback/media";

const SUPABASE_HOST_RE = /^[a-z0-9-]+\.supabase\.co$/i;
const SIGNED_PHOTO_PATH = "/storage/v1/object/sign/feedback-photos/";

/** 피드백 사진 서명 주소인지 (다른 주소로 서버가 대신 받아 오는 일을 막는다) */
export function isFeedbackPhotoSignedUrl(raw: string | null | undefined): boolean {
  if (!raw || raw.length > 4096) return false;
  try {
    const u = new URL(raw);
    return (
      u.protocol === "https:" &&
      SUPABASE_HOST_RE.test(u.hostname) &&
      u.pathname.startsWith(SIGNED_PHOTO_PATH) &&
      u.pathname.length > SIGNED_PHOTO_PATH.length &&
      !!u.searchParams.get("token")
    );
  } catch {
    return false;
  }
}

/** 목록용 줄인 사진 주소. 대상이 아니면 원래 주소 그대로. */
export function thumbUrl(url: string): string {
  if (!isFeedbackPhotoSignedUrl(url)) return url;
  return `${FEEDBACK_MEDIA_PATH}?mode=thumb&src=${encodeURIComponent(url)}`;
}

/** 같은 사이트 내려받기 주소. 대상이 아니면 null. */
export function sameOriginDownloadUrl(item: { url: string; download_url?: string }, name: string): string | null {
  const src = isFeedbackPhotoSignedUrl(item.url)
    ? item.url
    : isFeedbackPhotoSignedUrl(item.download_url)
      ? (item.download_url as string)
      : null;
  if (!src) return null;
  return `${FEEDBACK_MEDIA_PATH}?mode=download&name=${encodeURIComponent(name)}&src=${encodeURIComponent(src)}`;
}

/** 내려받기 파일 이름 정리 */
export function safeDownloadName(raw: string | null | undefined, fallback = "rideordie-photo.jpg"): string {
  const s = (raw || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 120);
  return s && /\.[a-z0-9]{2,5}$/i.test(s) ? s : fallback;
}
