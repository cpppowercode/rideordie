"use client";

import { useEffect, useState } from "react";
import type { FeedbackPhoto } from "@/lib/customer-feedback/types";
import { detectBrowser, kakaoExternalUrl } from "@/lib/customer-feedback/media-save";
import {
  VIDEO_RETENTION_NOTICE,
  formatVideoBytes,
  isFeedbackVideoSignedUrl,
  videoDeletionTimeLabel,
  videoExpired,
  videoRemainingLabel,
} from "@/lib/customer-feedback/videos";

async function refreshVideo(id: string): Promise<FeedbackPhoto> {
  const path = window.location.pathname;
  const match = path.match(/^\/feedback\/([^/]+)\/?$/);
  const share_token = match ? decodeURIComponent(match[1]!) : undefined;
  const res = await fetch("/api/feedback/video", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    credentials: "same-origin",
    body: JSON.stringify({ id, ...(share_token ? { share_token } : {}) }),
  });
  if (!res.ok) throw new Error("unavailable");
  const data = (await res.json()) as { video?: FeedbackPhoto };
  const v = data.video;
  if (!v || !isFeedbackVideoSignedUrl(v.url) || !isFeedbackVideoSignedUrl(v.download_url)) throw new Error("unavailable");
  return v;
}

function SessionVideo({ video, index, label, now }: { video: FeedbackPhoto; index: number; label: string; now: number }) {
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<"idle" | "done" | "kakao">("idle");

  if (videoExpired(video.expires_at, now)) {
    return <li className="fvideo note">보관 기간이 끝난 영상입니다.</li>;
  }

  const play = async () => {
    setBusy(true);
    setError(null);
    try {
      const fresh = await refreshVideo(video.id);
      setSrc(fresh.url);
    } catch {
      setSrc(null);
      setError("영상을 불러오지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const fresh = await refreshVideo(video.id);
      const b = detectBrowser(navigator.userAgent, navigator.maxTouchPoints || 0);
      setSaved(b.kakao ? "kakao" : "done");
      window.location.assign(fresh.download_url);
    } catch {
      setError("영상을 저장하지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="fvideo" data-testid="feedback-video">
      <div className="fvideo__head">
        <span>
          영상 {index + 1}
          {video.bytes ? <span className="note"> · {formatVideoBytes(video.bytes)}</span> : null}
        </span>
        <div className="fvideo__actions">
          {!src && (
            <button type="button" className="btn btn--quiet media-btn" disabled={busy} onClick={() => void play()} aria-label={label + " 영상 " + (index + 1) + " 재생"}>
              영상 재생
            </button>
          )}
          <button type="button" className="btn btn--quiet media-btn" disabled={busy} onClick={() => void download()} aria-label={label + " 영상 " + (index + 1) + " 저장"}>
            영상 저장
          </button>
        </div>
      </div>
      {video.expires_at ? (
        <p className="note" suppressHydrationWarning>
          {videoRemainingLabel(video.expires_at, now)} · {videoDeletionTimeLabel(video.expires_at)}
        </p>
      ) : null}
      {src ? (
        <video
          src={src}
          controls
          autoPlay
          playsInline
          preload="none"
          onError={() => {
            setSrc(null);
            setError("이 화면에서 영상을 재생할 수 없습니다. 영상을 저장해서 확인해 주세요.");
          }}
        />
      ) : null}
      {error ? <p className="photos__warn" role="status">{error}</p> : null}
      {saved === "done" ? <p className="note" role="status">원본 영상을 저장하기 시작했습니다. 파일 앱이나 다운로드 폴더를 확인해 주세요.</p> : null}
      {saved === "kakao" ? (
        <div className="media-status media-status--warn" role="status">
          <p>카카오톡 안에서는 저장이 안 될 수 있습니다. 다른 브라우저로 열어서 저장해 주세요.</p>
          {detectBrowser(navigator.userAgent, navigator.maxTouchPoints || 0).android ? (
            <a className="btn media-btn" href={kakaoExternalUrl(window.location.href)}>다른 브라우저로 열기</a>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function SessionVideos({ videos, label }: { videos: FeedbackPhoto[]; label: string }) {
  const [visible, setVisible] = useState(6);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  if (!videos.length) return null;
  return (
    <div className="sub fvideos" data-testid="session-videos">
      <div className="photos__head">
        <h3>영상 {videos.length}개</h3>
      </div>
      <p className="note">{VIDEO_RETENTION_NOTICE}</p>
      <ul className="fvideos__list">
        {videos.slice(0, visible).map((v, i) => (
          <SessionVideo key={v.id} video={v} index={i} label={label} now={now} />
        ))}
      </ul>
      {videos.length > visible ? (
        <button type="button" className="btn btn--quiet media-btn" onClick={() => setVisible((n) => n + 6)}>
          영상 더 보기 ({videos.length - visible}개)
        </button>
      ) : null}
    </div>
  );
}
