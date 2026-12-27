"use client";

/**
 * 회차 사진·영상 갤러리.
 * 격자 → 누르면 크게 보기(이전/다음, 옆으로 밀기, Esc 닫기) → 저장.
 * 저장: 휴대폰은 공유 시트(이미지 저장 → 갤러리), 그 밖에는 파일/ZIP 내려받기.
 * 주소는 어드민이 준 Supabase 서명 URL(1시간). 지나면 새로고침 안내.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeedbackPhoto } from "@/lib/customer-feedback/types";
import {
  buildZip,
  canShareFiles,
  detectBrowser,
  fetchMediaFile,
  guessKind,
  kakaoExternalUrl,
  splitIntoParts,
  triggerBlobDownload,
  type LoadedFile,
  type SaveMediaItem,
} from "@/lib/customer-feedback/media-save";
import { sameOriginDownloadUrl, thumbUrl } from "@/lib/customer-feedback/media-url";
import { SessionVideos } from "./SessionVideos";

type Props = {
  photos: FeedbackPhoto[];
  videos?: FeedbackPhoto[];
  label: string;
};

type Status =
  | { kind: "idle" }
  | { kind: "busy"; text: string }
  | { kind: "ready"; text: string; files: LoadedFile[]; zipName: string }
  | { kind: "done"; text: string }
  | { kind: "kakao"; text: string }
  | { kind: "error"; text: string };

function sharedText(files: LoadedFile[]): string {
  const hasVideo = files.some((f) => f.kind === "video");
  const hasImage = files.some((f) => f.kind === "image");
  if (hasVideo && !hasImage) return "공유 창에서 '비디오 저장'을 누르면 사진 앱에 저장돼요.";
  if (hasVideo) return "공유 창에서 '이미지 저장'·'비디오 저장'을 누르면 사진 앱에 저장돼요.";
  return "공유 창에서 '이미지 저장'을 누르면 사진 앱에 저장돼요.";
}

function hideChannelBubble(hide: boolean) {
  try {
    window.ChannelIO?.(hide ? "hideChannelButton" : "showChannelButton");
  } catch {
    // 채널톡이 없으면 무시
  }
}

export function SessionPhotos({ photos, videos = [], label }: Props) {
  return (
    <>
      <PhotoGallery photos={photos} label={label} />
      <SessionVideos videos={videos} label={label} />
    </>
  );
}

function PhotoGallery({ photos, videos = [], label }: Props) {
  const items = useMemo<SaveMediaItem[]>(() => {
    const list: SaveMediaItem[] = [];
    photos.forEach((p, i) => {
      const kind = guessKind(p as FeedbackPhoto & { content_type?: string });
      list.push({ id: p.id, url: p.url, download_url: p.download_url, kind, name: `${i + 1}` });
    });
    videos.forEach((v, i) => {
      list.push({ id: v.id, url: v.url, download_url: v.download_url, kind: "video", name: `v${i + 1}` });
    });
    return list;
  }, [photos, videos]);

  const photoCount = items.filter((m) => m.kind === "image").length;
  const videoCount = items.length - photoCount;
  const n = items.length;

  const [open, setOpen] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const cache = useRef(new Map<string, Promise<LoadedFile>>());
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const touchX = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // 목록 줄인 사진을 못 받으면 원래 주소로 한 번 바꿔 보여 준다.
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});

  const load = useCallback((item: SaveMediaItem, index: number) => {
    let p = cache.current.get(item.id);
    if (!p) {
      p = fetchMediaFile(item, index).catch((e) => {
        cache.current.delete(item.id);
        if ((e as { expired?: boolean }).expired) setExpired(true);
        throw e;
      });
      cache.current.set(item.id, p);
    }
    return p;
  }, []);

  // 미리 받아 두면 저장 버튼을 누른 직후 바로 공유 시트를 띄울 수 있다(휴대폰은 누른 직후에만 공유 허용).
  // 다만 사진이 실제로 화면에 보일 때만 받는다. 처음 화면('단계별' 탭)에서는 받지 않아 화면이 느려지지 않게.
  useEffect(() => {
    const el = rootRef.current;
    if (!n || !el) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      timer = setTimeout(() => {
        items.forEach((m, i) => {
          if (m.kind === "image") void load(m, i).catch(() => undefined);
        });
      }, 800);
    };
    if (typeof IntersectionObserver === "undefined") {
      if (el.offsetParent !== null) start();
      return () => {
        if (timer) clearTimeout(timer);
      };
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        start();
        io.disconnect();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [items, n, load]);

  const show = (i: number) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setOpen(i);
  };
  const close = useCallback(() => {
    setOpen(null);
    lastFocus.current?.focus?.();
  }, []);
  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    if (open == null) return;
    closeRef.current?.focus();
    hideChannelBubble(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      hideChannelBubble(false);
    };
  }, [open, close, step]);

  const browser = () => detectBrowser(navigator.userAgent, navigator.maxTouchPoints || 0);

  const shareFiles = async (files: File[]): Promise<"shared" | "cancelled" | "unsupported" | "blocked"> => {
    if (!canShareFiles(files)) return "unsupported";
    try {
      await navigator.share({ files });
      return "shared";
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === "AbortError") return "cancelled";
      return "blocked";
    }
  };

  const zipName = (part: number, total: number) => {
    const base = `라이드올다이-${label.replace(/\s/g, "")}-${videoCount ? "사진영상" : "사진"}`;
    return total > 1 ? `${base}-${part}.zip` : `${base}.zip`;
  };

  /** 한 장: 같은 사이트 주소로 파일 받기(휴대폰에서 blob 받기보다 잘 된다). 안 되면 blob. */
  const downloadSingle = (item: SaveMediaItem, f: LoadedFile) => {
    const href = sameOriginDownloadUrl(item, f.file.name);
    if (!href) {
      triggerBlobDownload(f.file, f.file.name);
      return;
    }
    const a = document.createElement("a");
    a.href = href;
    a.download = f.file.name;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const downloadZip = async (files: LoadedFile[], targets?: Array<{ item: SaveMediaItem }>) => {
    if (files.length === 1) {
      const item = targets?.[0]?.item;
      if (item) downloadSingle(item, files[0]!);
      else triggerBlobDownload(files[0]!.file, files[0]!.file.name);
      return;
    }
    const parts = splitIntoParts(files.map((f) => ({ size: f.size, f })));
    for (let i = 0; i < parts.length; i++) {
      const entries = await Promise.all(
        parts[i]!.map(async ({ f }) => ({ name: f.file.name, data: new Uint8Array(await f.file.arrayBuffer()) })),
      );
      triggerBlobDownload(new Blob([buildZip(entries) as BlobPart], { type: "application/zip" }), zipName(i + 1, parts.length));
      if (i < parts.length - 1) await new Promise((r) => setTimeout(r, 800));
    }
  };

  const finishDownload = () => {
    const b = browser();
    if (b.kakao) {
      setStatus({
        kind: "kakao",
        text: "카카오톡 안에서는 저장이 안 될 수 있어요. 다른 브라우저로 열어서 저장해 주세요.",
      });
      return;
    }
    if (b.ios) {
      setStatus({ kind: "done", text: "파일을 받았어요. 파일 앱의 '다운로드' 폴더에서 볼 수 있어요." });
      return;
    }
    setStatus({ kind: "done", text: "저장을 시작했어요. 사진 앱이나 다운로드 폴더를 확인해 주세요." });
  };

  /** 하나 또는 여러 개 저장. 누른 직후 공유 시트를 띄우는 게 가장 좋다. */
  const save = async (targets: Array<{ item: SaveMediaItem; index: number }>, all: boolean) => {
    const b = browser();
    setStatus({ kind: "busy", text: "저장 준비 중이에요…" });
    let files: LoadedFile[];
    try {
      files = await Promise.all(targets.map(({ item, index }) => load(item, index)));
    } catch {
      setStatus({
        kind: "error",
        text: expired ? "사진 주소 시간이 지났어요. 화면을 새로고침해 주세요." : "사진을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.",
      });
      return;
    }
    const raw = files.map((f) => f.file);
    const preferShare = b.mobile || b.ios;
    if (preferShare && canShareFiles(raw)) {
      const r = await shareFiles(raw);
      if (r === "shared") {
        setStatus({ kind: "done", text: sharedText(files) });
        return;
      }
      if (r === "cancelled") {
        setStatus({ kind: "idle" });
        return;
      }
      // 누른 뒤 시간이 지나 공유가 막혔으면 한 번 더 누르게 한다.
      if (r === "blocked") {
        setStatus({
          kind: "ready",
          text: "준비가 끝났어요. 아래 버튼을 한 번 더 눌러 주세요.",
          files,
          zipName: all ? "all" : targets[0]!.item.id,
        });
        return;
      }
    }
    if (b.kakao && b.ios) {
      setStatus({ kind: "kakao", text: "카카오톡 안에서는 저장이 안 될 수 있어요. 오른쪽 아래 메뉴에서 '다른 브라우저로 열기'를 눌러 주세요." });
      return;
    }
    await downloadZip(files, targets);
    finishDownload();
  };

  const saveReady = async (s: Extract<Status, { kind: "ready" }>) => {
    const r = await shareFiles(s.files.map((f) => f.file));
    if (r === "shared") {
      setStatus({ kind: "done", text: sharedText(s.files) });
      return;
    }
    if (r === "cancelled") {
      setStatus({ kind: "idle" });
      return;
    }
    const readyTargets =
      s.zipName === "all" ? items.map((item) => ({ item })) : items.filter((m) => m.id === s.zipName).map((item) => ({ item }));
    await downloadZip(s.files, readyTargets);
    finishDownload();
  };

  const saveOne = async (index: number) => {
    const item = items[index]!;
    setSavingId(item.id);
    try {
      await save([{ item, index }], false);
    } finally {
      setSavingId(null);
    }
  };

  const saveAll = async () => {
    await save(
      items.map((item, index) => ({ item, index })),
      true,
    );
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (!n) return null;
  const cur = open == null ? null : items[open];
  const allLabel = videoCount
    ? photoCount
      ? `사진·영상 전체 저장 (${n})`
      : `영상 전체 저장 (${videoCount})`
    : `사진 전체 저장 (${photoCount}장)`;
  const heading = videoCount
    ? photoCount
      ? `사진 ${photoCount}장 · 영상 ${videoCount}개`
      : `영상 ${videoCount}개`
    : `사진 ${photoCount}장`;

  const statusNode =
    status.kind === "idle" ? null : (
      <div className={`media-status${status.kind === "kakao" || status.kind === "error" ? " media-status--warn" : ""}`} role="status" data-testid="media-status">
        <p>{status.kind === "busy" ? status.text : status.text}</p>
        {status.kind === "ready" ? (
          <button type="button" className="btn media-btn" onClick={() => void saveReady(status)} data-testid="media-save-ready">
            저장하기
          </button>
        ) : null}
        {status.kind === "kakao" ? (
          <div className="media-status__act">
            {browser().android ? (
              <a className="btn media-btn" href={kakaoExternalUrl(typeof window !== "undefined" ? window.location.href : "")} data-testid="kakao-external">
                다른 브라우저로 열기
              </a>
            ) : null}
            <button type="button" className="btn btn--quiet media-btn" onClick={() => void copyLink()}>
              {copied ? "주소를 복사했어요" : "주소 복사하기"}
            </button>
          </div>
        ) : null}
      </div>
    );

  return (
    <div ref={rootRef} className="sub photos" data-testid="session-photos">
      <div className="photos__head">
        <h3>{heading}</h3>
        <span className="note">누르면 크게 볼 수 있어요</span>
      </div>
      {expired ? (
        <p className="photos__warn" role="status">
          사진 주소 시간이 지났어요. 화면을 새로고침해 주세요.
        </p>
      ) : null}
      <ul className="pgallery">
        {items.map((m, i) => (
          <li key={m.id} className="pgallery__item">
            <button
              type="button"
              className="pgallery__open"
              onClick={() => show(i)}
              aria-label={`${label} ${m.kind === "video" ? "영상" : "사진"} ${i + 1} 크게 보기`}
              data-testid={m.kind === "video" ? "video-thumb" : "photo-thumb"}
            >
              {m.kind === "video" ? (
                <>
                  <video src={m.url} muted playsInline preload="metadata" onError={() => setExpired(true)} />
                  <span className="pgallery__play" aria-hidden="true">
                    ▶
                  </span>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbFailed[m.id] ? m.url : thumbUrl(m.url)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    if (!thumbFailed[m.id] && thumbUrl(m.url) !== m.url) setThumbFailed((p) => ({ ...p, [m.id]: true }));
                    else setExpired(true);
                  }}
                />
              )}
            </button>
            <button
              type="button"
              className="pgallery__save"
              onClick={() => void saveOne(i)}
              disabled={savingId === m.id}
              aria-label={`${m.kind === "video" ? "영상" : "사진"} ${i + 1} 저장`}
              data-testid="media-save-one"
            >
              저장
            </button>
          </li>
        ))}
      </ul>
      <div className="photos__act">
        <button
          type="button"
          className="btn media-btn media-btn--wide"
          onClick={() => void saveAll()}
          aria-busy={status.kind === "busy"}
          disabled={status.kind === "busy"}
          data-testid="photo-save-all"
        >
          {allLabel}
        </button>
      </div>
      {statusNode}

      {cur ? (
        <div
          className="pviewer"
          role="dialog"
          aria-modal="true"
          aria-label={`${cur.kind === "video" ? "영상" : "사진"} ${open! + 1} / ${n}`}
          data-testid="photo-viewer"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          onTouchStart={(e) => {
            touchX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const x0 = touchX.current;
            const x1 = e.changedTouches[0]?.clientX;
            touchX.current = null;
            if (x0 == null || x1 == null || Math.abs(x1 - x0) < 40) return;
            step(x1 < x0 ? 1 : -1);
          }}
        >
          <div className="pviewer__top">
            <span>
              {cur.kind === "video" ? "영상" : "사진"} {open! + 1} / {n}
            </span>
            <button ref={closeRef} type="button" className="pviewer__close" onClick={close}>
              닫기
            </button>
          </div>
          <div className="pviewer__frame">
            {cur.kind === "video" ? (
              <video key={cur.id} src={cur.url} controls playsInline preload="metadata" onError={() => setExpired(true)} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cur.url} alt={`${label} 사진 ${open! + 1}`} onError={() => setExpired(true)} />
            )}
          </div>
          <div className="pviewer__bottom">
            <div className="pviewer__nav">
              <button type="button" className="pviewer__btn" onClick={() => step(-1)} disabled={n < 2} aria-label="이전">
                이전
              </button>
              <button
                type="button"
                className="pviewer__save"
                onClick={() => void saveOne(open!)}
                data-testid="photo-download"
              >
                {cur.kind === "video" ? "이 영상 저장" : "이 사진 저장"}
              </button>
              <button type="button" className="pviewer__btn" onClick={() => step(1)} disabled={n < 2} aria-label="다음">
                다음
              </button>
            </div>
            {statusNode}
          </div>
        </div>
      ) : null}
    </div>
  );
}
