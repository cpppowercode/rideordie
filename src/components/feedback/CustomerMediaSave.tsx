"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type CustomerSaveItem = {
  id: string;
  kind: "photo" | "video";
  url: string | null;
  download_url: string | null;
  bytes?: number | null;
  expires_at?: string;
};

type Refresh = () => Promise<CustomerSaveItem[] | null>;
type Panel =
  | { kind: "idle" }
  | { kind: "busy"; text: string }
  | { kind: "share"; files: File[]; remaining: CustomerSaveItem[]; index: number; total: number }
  | { kind: "next"; remaining: CustomerSaveItem[]; index: number; total: number }
  | { kind: "done"; text: string }
  | { kind: "error"; text: string };

const SaveContext = createContext<{
  save: (items: CustomerSaveItem[], refresh?: Refresh) => void;
  busy: boolean;
} | null>(null);

const SHARE_BYTES = 60 * 1024 * 1024;
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function availableMedia(items: CustomerSaveItem[], now = Date.now()): CustomerSaveItem[] {
  const seen = new Set<string>();
  return items.filter((m) => {
    const key = m.kind + ":" + m.id;
    if (seen.has(key)) return false;
    seen.add(key);
    if (!m.url && !m.download_url) return false;
    return !(m.expires_at && Date.parse(m.expires_at) <= now);
  });
}

export function retentionSummary(items: Array<{ kind: "photo" | "video"; expires_at?: string }>, now = Date.now()) {
  const videos = items.filter((m) => m.kind === "video" && (!m.expires_at || Date.parse(m.expires_at) > now));
  if (!videos.length) return null;
  const times = videos
    .map((v) => (v.expires_at ? Date.parse(v.expires_at) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);
  const label = (t: number) => {
    const d = new Date(t + 9 * 3600000);
    return d.getUTCMonth() + 1 + "월 " + d.getUTCDate() + "일(" + ["일", "월", "화", "수", "목", "금", "토"][d.getUTCDay()] + ")";
  };
  let text = "영상은 올린 날부터 7일 후 자동 삭제됩니다. 꼭 7일 안에 저장해 주세요.";
  if (times.length) {
    const first = label(times[0]!);
    const last = label(times[times.length - 1]!);
    text = first === last
      ? "영상은 " + first + "까지만 보관됩니다. 꼭 그 전에 저장해 주세요."
      : "영상은 올린 날부터 7일 후 자동 삭제됩니다. 가장 빠른 삭제일은 " + first + "이니 꼭 그 전에 저장해 주세요.";
  }
  return { text, hasPhotos: items.some((m) => m.kind === "photo") };
}

function fileName(item: CustomerSaveItem, index: number): string {
  let ext = item.kind === "video" ? "mp4" : "jpg";
  try {
    const u = new URL(item.download_url || item.url || "", window.location.href);
    const m = /\.([a-z0-9]{2,5})$/i.exec(u.searchParams.get("download") || "") || /\.([a-z0-9]{2,5})$/i.exec(u.pathname);
    if (m) ext = m[1]!.toLowerCase();
  } catch {
    // 기본 이름 사용
  }
  return "rideordie-" + (item.kind === "video" ? "video-" : "photo-") + String(index + 1).padStart(2, "0") + "." + ext;
}

function mime(name: string, type: string): string {
  if (type && type !== "application/octet-stream") return type;
  const map: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
    mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  };
  return map[name.split(".").pop()?.toLowerCase() || ""] || "application/octet-stream";
}

function clickDownload(href: string, name?: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name || "";
  a.rel = "noopener";
  a.referrerPolicy = "no-referrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function canShare(files: File[]) {
  try {
    return files.length > 0 && typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" && navigator.canShare({ files });
  } catch {
    return false;
  }
}

function mobileBrowser() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  return ios || /Android|Mobile|KAKAOTALK/i.test(ua);
}

export type SaveStyles = {
  panel: string;
  primary: string;
  quiet: string;
};

export function CustomerMediaSaveProvider({ children, styles }: { children: ReactNode; styles: SaveStyles }) {
  const [panel, setPanel] = useState<Panel>({ kind: "idle" });
  const lock = useRef(false);
  const failed = useRef(0);

  const finish = useCallback((shared: boolean) => {
    lock.current = false;
    if (failed.current > 0) {
      setPanel({ kind: "error", text: failed.current + "개를 저장하지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요." });
    } else {
      setPanel({
        kind: "done",
        text: shared
          ? "저장 창을 닫았습니다. 저장한 내용은 사진 앱에서 확인해 주세요."
          : "저장을 시작했습니다. 파일 앱이나 다운로드 폴더를 확인해 주세요.",
      });
    }
  }, []);

  const run = useCallback(async (remaining: CustomerSaveItem[], index: number, total: number) => {
    const queue = [...remaining];
    let done = index;
    lock.current = true;
    const share = mobileBrowser() && typeof navigator.share === "function";

    while (queue.length) {
      const first = queue[0]!;
      if (share && !(first.bytes && first.bytes > SHARE_BYTES)) {
        const files: File[] = [];
        const loaded: CustomerSaveItem[] = [];
        let size = 0;
        while (queue.length && files.length < 10) {
          const item = queue[0]!;
          if (item.bytes && size + item.bytes > SHARE_BYTES) break;
          setPanel({ kind: "busy", text: "저장 준비 중입니다. " + (done + files.length + 1) + "/" + total });
          queue.shift();
          let blob: Blob | null = null;
          for (const u of [item.url, item.download_url]) {
            if (!u) continue;
            try {
              const r = await fetch(u, { mode: "cors", credentials: "omit" });
              if (r.ok) { blob = await r.blob(); break; }
            } catch {
              // 다음 주소로 다시 시도
            }
          }
          if (!blob) {
            const href = item.download_url || item.url;
            if (href) {
              clickDownload(href);
              done += 1;
              await delay(900);
            } else {
              failed.current += 1;
              done += 1;
            }
            continue;
          }
          const name = fileName(item, done + files.length);
          files.push(new File([blob], name, { type: mime(name, blob.type) }));
          loaded.push(item);
          size += blob.size;
          if (size >= SHARE_BYTES) break;
        }
        if (files.length) {
          if (canShare(files)) {
            try {
              await navigator.share({ files });
              done += files.length;
              if (queue.length) setPanel({ kind: "next", remaining: queue, index: done, total });
              else finish(true);
            } catch {
              setPanel({ kind: "share", files, remaining: queue, index: done, total });
            }
            return;
          }
          for (const item of loaded) {
            const href = item.download_url || item.url;
            if (href) clickDownload(href);
            else failed.current += 1;
            done += 1;
            await delay(900);
          }
        }
        continue;
      }

      const item = queue.shift()!;
      setPanel({ kind: "busy", text: "저장 중입니다. " + (done + 1) + "/" + total });
      const href = item.download_url || item.url;
      if (href) clickDownload(href);
      else failed.current += 1;
      done += 1;
      if (queue.length) await delay(900);
    }
    finish(false);
  }, [finish]);

  const save = useCallback((items: CustomerSaveItem[], refresh?: Refresh) => {
    if (lock.current) return;
    const initial = availableMedia(items);
    if (!initial.length) return;
    lock.current = true;
    failed.current = 0;
    setPanel({ kind: "busy", text: "저장 준비 중입니다." });
    void (async () => {
      let list = initial;
      if (refresh) {
        try {
          const fresh = await refresh();
          if (fresh) {
            const map = new Map(fresh.map((m) => [m.kind + ":" + m.id, m]));
            list = availableMedia(initial.map((m) => map.get(m.kind + ":" + m.id) ?? m));
          }
        } catch {
          // 기존 주소로 저장
        }
      }
      try {
        if (!list.length) {
          failed.current = initial.length;
          finish(false);
          return;
        }
        await run(list, 0, list.length);
      } catch {
        lock.current = false;
        setPanel({ kind: "error", text: "저장하지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요." });
      }
    })();
  }, [finish, run]);

  const shareNow = async (p: Extract<Panel, { kind: "share" }>) => {
    try {
      await navigator.share({ files: p.files });
      const done = p.index + p.files.length;
      if (p.remaining.length) setPanel({ kind: "next", remaining: p.remaining, index: done, total: p.total });
      else finish(true);
    } catch (e) {
      if ((e as { name?: string }).name !== "AbortError") {
        lock.current = false;
        setPanel({ kind: "error", text: "저장하지 못했습니다. 다른 브라우저에서 다시 시도해 주세요." });
      }
    }
  };

  const close = () => {
    lock.current = false;
    setPanel({ kind: "idle" });
  };
  const ua = typeof navigator !== "undefined" && panel.kind !== "idle" ? navigator.userAgent : "";
  const kakao = /KAKAOTALK/i.test(ua);

  return (
    <SaveContext.Provider value={{ save, busy: panel.kind === "busy" || panel.kind === "share" || panel.kind === "next" }}>
      {children}
      {panel.kind !== "idle" && (
        <div role="status" aria-live="polite" data-testid="customer-media-save-status" className={styles.panel}>
          <p>
            {panel.kind === "share"
              ? "저장할 준비가 되었습니다. 아래 버튼을 누른 뒤 저장을 선택해 주세요."
              : panel.kind === "next"
                ? "남은 파일이 " + panel.remaining.length + "개 있습니다. 이어서 저장해 주세요."
                : panel.text}
          </p>
          {panel.kind === "share" && (
            <button type="button" className={styles.primary + " focus-visible:outline-2 focus-visible:outline-offset-2"} onClick={() => void shareNow(panel)}>
              {panel.files.length}개 저장하기
            </button>
          )}
          {panel.kind === "next" && (
            <button type="button" className={styles.primary + " focus-visible:outline-2 focus-visible:outline-offset-2"} onClick={() => void run(panel.remaining, panel.index, panel.total)}>
              이어서 저장하기
            </button>
          )}
          {kakao && panel.kind !== "busy" && (
            <p>
              카카오톡 안에서는 저장이 안 될 수 있습니다.{" "}
              {/Android/i.test(ua) ? (
                <a href={"kakaotalk://web/openExternal?url=" + encodeURIComponent(window.location.href)} className={styles.quiet}>
                  다른 브라우저로 열기
                </a>
              ) : (
                "오른쪽 아래 메뉴에서 다른 브라우저로 열어 주세요."
              )}
            </p>
          )}
          {panel.kind !== "busy" && (
            <button type="button" className={styles.quiet} onClick={close}>
              {panel.kind === "share" || panel.kind === "next" ? "그만두기" : "닫기"}
            </button>
          )}
        </div>
      )}
    </SaveContext.Provider>
  );
}

export function useCustomerMediaSave() {
  const ctx = useContext(SaveContext);
  if (!ctx) throw new Error("CustomerMediaSaveProvider missing");
  return ctx;
}

export function CustomerMediaOverview({
  items,
  refresh,
  styles,
}: {
  items: CustomerSaveItem[];
  refresh?: Refresh;
  styles: { wrap: string; notice: string; title: string; sub: string; primary: string };
}) {
  const { save, busy } = useCustomerMediaSave();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const available = availableMedia(items, now);
  if (!available.length) return null;
  const notice = retentionSummary(available, now);
  const hasPhotos = available.some((m) => m.kind === "photo");
  const hasVideos = available.some((m) => m.kind === "video");
  const label = hasPhotos && hasVideos ? "사진·영상 한꺼번에 저장" : hasVideos ? "영상 한꺼번에 저장" : "사진 한꺼번에 저장";
  return (
    <section className={styles.wrap} data-testid="customer-media-overview">
      {notice && (
        <div role="note" data-testid="media-download-notice" className={styles.notice}>
          <p className={styles.title} suppressHydrationWarning>{notice.text}</p>
          {notice.hasPhotos && <p className={styles.sub}>사진은 자동으로 삭제되지 않습니다.</p>}
        </div>
      )}
      <button type="button" disabled={busy} onClick={() => save(available, refresh)} data-testid="customer-media-save-all" className={styles.primary + " focus-visible:outline-2 focus-visible:outline-offset-2"}>
        {label} ({available.length}개)
      </button>
    </section>
  );
}
