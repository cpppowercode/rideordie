import type { FeedbackPhoto } from "./types";

export const VIDEO_RETENTION_NOTICE = "영상은 올린 날부터 7일 후 자동 삭제됩니다. 꼭 7일 안에 다운로드해 주세요.";

export function earliestVideoDeletion(videos: Array<{ expires_at?: string }>, now = Date.now()): { expiresAt: string; varies: boolean } | null {
  const times = videos
    .map((v) => (v.expires_at ? Date.parse(v.expires_at) : NaN))
    .filter((t) => Number.isFinite(t) && t > now)
    .sort((a, b) => a - b);
  if (!times.length) return null;
  const first = new Date(times[0]!).toISOString();
  const last = new Date(times[times.length - 1]!).toISOString();
  return { expiresAt: first, varies: videoDeletionTimeLabel(first) !== videoDeletionTimeLabel(last) };
}

const ADMIN_STREAM_PATH_RE = /^\/api\/feedback\/videos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/stream$/i;

export function isFeedbackVideoSignedUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length > 4096) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || !u.searchParams.get("token")) return false;
    const prefix = "/storage/v1/object/sign/feedback-videos/";
    if (
      /^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname) &&
      u.pathname.startsWith(prefix) &&
      u.pathname.length > prefix.length
    ) {
      return true;
    }
    const isAdminHost =
      u.hostname === "admin.rideordie.kr" ||
      /^[a-z0-9-]+\.vercel\.app$/i.test(u.hostname);
    return isAdminHost && ADMIN_STREAM_PATH_RE.test(u.pathname);
  } catch {
    return false;
  }
}

export function safeFeedbackVideos(input: unknown): FeedbackPhoto[] {
  if (!Array.isArray(input)) return [];
  const out: FeedbackPhoto[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const v = raw as FeedbackPhoto;
    if (typeof v.id !== "string" || !isFeedbackVideoSignedUrl(v.url) || !isFeedbackVideoSignedUrl(v.download_url)) continue;
    out.push({
      id: v.id,
      url: v.url,
      download_url: v.download_url,
      width: null,
      height: null,
      ...(typeof v.bytes === "number" && Number.isFinite(v.bytes) ? { bytes: v.bytes } : {}),
      ...(typeof v.expires_at === "string" && Number.isFinite(Date.parse(v.expires_at)) ? { expires_at: v.expires_at } : {}),
    });
  }
  return out;
}

export function videoExpired(expiresAt: string | undefined, now = Date.now()): boolean {
  return !!expiresAt && Date.parse(expiresAt) <= now;
}

export function videoRemainingLabel(expiresAt: string, now = Date.now()): string {
  if (videoExpired(expiresAt, now)) return "보관 기간이 끝났습니다";
  const ms = Date.parse(expiresAt) - now;
  const hours = Math.floor(ms / 3600000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return rest ? days + "일 " + rest + "시간 남음" : days + "일 남음";
  }
  if (hours >= 1) return hours + "시간 남음";
  return Math.max(1, Math.ceil(ms / 60000)) + "분 남음";
}

export function videoDeletionTimeLabel(expiresAt: string): string {
  const d = new Date(Date.parse(expiresAt) + 9 * 3600000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + " 삭제 예정";
}

export function formatVideoBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return (bytes / 1_000_000_000).toFixed(1) + "GB";
  if (bytes >= 1_000_000) return (bytes / 1_000_000).toFixed(1) + "MB";
  return Math.max(1, Math.round(bytes / 1000)) + "KB";
}
