"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  LP_BUTTON_LABEL,
  captureLpAttribution,
  lpChannelProfile,
  trackLpChatCreated,
} from "@/lib/lp";
import { getChannelTalkPluginKey } from "@/lib/channeltalk";

type ChannelIOFn = ((...args: unknown[]) => void) & {
  q?: unknown[][];
  c?: (a: unknown[]) => void;
};
type LpWindow = Window & {
  ChannelIO?: ChannelIOFn;
  ChannelIOInitialized?: boolean;
  fbq?: (...args: unknown[]) => void;
};

const PLUGIN_KEY = getChannelTalkPluginKey();
const MAX_TRIES = 8;
const TRY_EVERY_MS = 1500;

function sessionStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** 채널톡 공식 스니펫. 스크립트와 대기열을 한 번만 만든다. */
function ensureChannelIO(): ChannelIOFn {
  const w = window as LpWindow;
  if (w.ChannelIO) return w.ChannelIO;
  const ch: ChannelIOFn = (...args: unknown[]) => {
    ch.c?.(args);
  };
  ch.q = [];
  ch.c = (args) => {
    ch.q!.push(args);
  };
  w.ChannelIO = ch;
  if (!w.ChannelIOInitialized) {
    w.ChannelIOInitialized = true;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cdn.channel.io/plugin/ch-plugin-web.js";
    const first = document.getElementsByTagName("script")[0];
    if (first?.parentNode) first.parentNode.insertBefore(script, first);
    else document.head.appendChild(script);
  }
  return ch;
}

/**
 * 광고 랜딩: 접속하면 같은 페이지 안 채널톡 창을 바로 열고(새 창·이동 없음),
 * 아래 고정 버튼은 닫은 뒤에도 다시 열 수 있게 한다.
 */
export function LpChannel() {
  const bootedRef = useRef(false);
  const bootingRef = useRef(false);
  const shownRef = useRef(false);
  const triesRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);
  const profileRef = useRef<Record<string, string>>({});

  const boot = useCallback(() => {
    if (!PLUGIN_KEY || bootedRef.current || bootingRef.current) return;
    bootingRef.current = true;
    const ch = ensureChannelIO();
    ch("boot", {
      pluginKey: PLUGIN_KEY,
      language: "ko",
      // 아래 고정 버튼만 쓰도록 기본 둥근 버튼은 숨긴다.
      hideChannelButtonOnBoot: true,
      trackUtmSource: true,
      ...(Object.keys(profileRef.current).length > 0
        ? { profile: profileRef.current }
        : {}),
    }, (error: unknown) => {
      bootingRef.current = false;
      if (error) return;
      bootedRef.current = true;
    });
  }, []);

  const openMessenger = useCallback(() => {
    const ch = (window as LpWindow).ChannelIO;
    if (!ch) return;
    if (!bootedRef.current) boot();
    try {
      // 새 대화 화면으로 열고, 1초 안에 안 뜨면 기본 창으로 다시 연다.
      ch("openChat");
    } catch {
      /* 아래 확인에서 다시 시도 */
    }
    window.setTimeout(() => {
      if (!shownRef.current) {
        try {
          (window as LpWindow).ChannelIO?.("showMessenger");
        } catch {
          /* 늦게 뜨면 버튼으로 다시 열 수 있다 */
        }
      }
    }, 1000);
  }, [boot]);

  useEffect(() => {
    if (!PLUGIN_KEY) return;
    const attribution = captureLpAttribution(
      window.location.search,
      window.location.href,
      sessionStore(),
    );
    profileRef.current = lpChannelProfile(attribution);

    const ch = ensureChannelIO();
    ch("onShowMessenger", () => {
      shownRef.current = true;
    });
    ch("onHideMessenger", () => {
      shownRef.current = false;
    });
    // 손님이 실제로 대화를 만들었을 때만 Contact·Lead(세션당 한 번).
    ch("onChatCreated", () => {
      trackLpChatCreated((window as LpWindow).fbq, sessionStore());
    });
    ch("onBoot", () => {
      bootedRef.current = true;
    });
    boot();

    // 늦게 뜨는 환경을 위해 열릴 때까지 몇 번 다시 시도한다.
    const tick = () => {
      if (shownRef.current || triesRef.current >= MAX_TRIES) return;
      triesRef.current += 1;
      openMessenger();
      timerRef.current = window.setTimeout(tick, TRY_EVERY_MS);
    };
    timerRef.current = window.setTimeout(tick, 600);

    return () => {
      window.clearTimeout(timerRef.current);
      (window as LpWindow).ChannelIO?.("shutdown");
      bootedRef.current = false;
      bootingRef.current = false;
    };
  }, [boot, openMessenger]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pt-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      data-testid="lp-bar"
    >
      <button
        type="button"
        onClick={() => {
          triesRef.current = 0;
          openMessenger();
        }}
        className="btn-primary h-14 w-full text-[17px]"
        data-testid="lp-open"
      >
        {LP_BUTTON_LABEL}
      </button>
    </div>
  );
}
