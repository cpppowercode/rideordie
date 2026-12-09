"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackMetaEvent } from "@/lib/meta-pixel";
import {
  captureAdAttribution,
  getChannelTalkBootOptions,
  getChannelTalkPluginKey,
  hasAdParams,
  registerChannelTalkPixelEvents,
  shouldAutoOpenChannelTalk,
  shouldHideChannelTalk,
  shouldOffsetChannelTalkForMobileCta,
  toChannelTalkPage,
  toChannelTalkProfile,
} from "@/lib/channeltalk";

const PLUGIN_KEY = getChannelTalkPluginKey();

let channelTalkBooted = false;

function openConsultMessenger() {
  if (!shouldAutoOpenChannelTalk(window.location.pathname)) return;
  window.ChannelIO?.("showMessenger");
}


type ChannelIOFn = ((...args: unknown[]) => void) & {
  q?: unknown[][];
  c?: (a: unknown[]) => void;
};

declare global {
  interface Window {
    ChannelIO?: ChannelIOFn;
    ChannelIOInitialized?: boolean;
  }
}

/** 채널톡 공식 스니펫 — 스크립트·큐를 한 번만 설치. */
function ensureChannelIO(): ChannelIOFn | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window;
  if (w.ChannelIO) return w.ChannelIO;

  const ch: ChannelIOFn = (...args: unknown[]) => {
    ch.c?.(args);
  };
  ch.q = [];
  ch.c = (args) => {
    ch.q!.push(args);
  };
  w.ChannelIO = ch;

  if (w.ChannelIOInitialized) return ch;
  w.ChannelIOInitialized = true;

  const script = document.createElement("script");
  script.type = "text/javascript";
  script.async = true;
  script.src = "https://cdn.channel.io/plugin/ch-plugin-web.js";
  const first = document.getElementsByTagName("script")[0];
  if (first?.parentNode) {
    first.parentNode.insertBefore(script, first);
  } else {
    document.head.appendChild(script);
  }
  return ch;
}

function getSessionStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function syncAdAttributionToChannelTalk(ch: ChannelIOFn | undefined) {
  if (!ch || typeof window === "undefined") return;
  const attribution = captureAdAttribution(
    window.location.search,
    window.location.href,
    getSessionStorage(),
  );
  const profile = toChannelTalkProfile(attribution);
  if (Object.keys(profile).length > 0) {
    ch("updateUser", { profile });
  }
  ch("setPage", toChannelTalkPage(window.location.href, attribution));
  return { attribution, profile };
}

/**
 * 공개 사이트 채널톡 웹 메신저.
 * 기본 우하단 런처를 쓰고, /book·/checkout 에서는 숨긴다.
 * /consult 에서는 상담창을 바로 연다.
 * 광고 UTM·fbclid는 세션에 저장해 상담 프로필과 페이지 정보에 넘긴다.
 */
function ChannelTalkInner() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const hidden = shouldHideChannelTalk(pathname);
  const offsetForCta = shouldOffsetChannelTalkForMobileCta(pathname);
  const autoOpen = shouldAutoOpenChannelTalk(pathname);

  useEffect(() => {
    if (!PLUGIN_KEY) return;

    const ch = ensureChannelIO();
    // 첫 페인트가 /book·/checkout 이면 기본 버튼이 잠깐 보이지 않게 한다.
    const startHidden = shouldHideChannelTalk(
      typeof window !== "undefined" ? window.location.pathname : pathname,
    );
    const attribution = captureAdAttribution(
      window.location.search,
      window.location.href,
      getSessionStorage(),
    );
    const profile = toChannelTalkProfile(attribution);
    const io = window.ChannelIO ?? ch;
    registerChannelTalkPixelEvents(io ?? (() => {}), (event) => {
      trackMetaEvent(event);
    });
    if (hasAdParams(attribution) || attribution.landing_page) {
      io?.("setPage", toChannelTalkPage(window.location.href, attribution));
    }
    const afterBoot = () => {
      if (channelTalkBooted) {
        openConsultMessenger();
        return;
      }
      channelTalkBooted = true;
      syncAdAttributionToChannelTalk(window.ChannelIO);
      openConsultMessenger();
    };
    io?.("boot", getChannelTalkBootOptions({
      pluginKey: PLUGIN_KEY,
      hideChannelButtonOnBoot: startHidden,
      profile,
    }), () => {
      afterBoot();
    });
    io?.("onBoot", afterBoot);
    const retry = window.setTimeout(afterBoot, 1500);
    return () => {
      window.clearTimeout(retry);
      window.ChannelIO?.("shutdown");
    };
    // boot는 마운트 시 한 번만. 경로 숨김은 아래 effect에서 처리.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!PLUGIN_KEY || !window.ChannelIO) return;

    if (hidden) {
      window.ChannelIO("hideChannelButton");
      window.ChannelIO("hideMessenger");
    } else {
      window.ChannelIO("showChannelButton");
      if (autoOpen && channelTalkBooted) {
        openConsultMessenger();
      }
    }
  }, [hidden, autoOpen]);

  useEffect(() => {
    if (!PLUGIN_KEY || !window.ChannelIO) return;
    syncAdAttributionToChannelTalk(window.ChannelIO);
  }, [pathname, searchParams]);

  useEffect(() => {
    // 상품 상세(모바일) 고정 하단 예약 바와 겹치지 않도록 런처만 위로 올린다.
    const id = "channeltalk-mobile-cta-offset";
    let style = document.getElementById(id) as HTMLStyleElement | null;
    if (offsetForCta) {
      if (!style) {
        style = document.createElement("style");
        style.id = id;
        document.head.appendChild(style);
      }
      style.textContent = `
        @media (max-width: 1023px) {
          #ch-plugin-entry {
            bottom: 4.5rem !important;
          }
        }
      `;
    } else if (style) {
      style.remove();
    }
    return () => {
      document.getElementById(id)?.remove();
    };
  }, [offsetForCta]);

  return null;
}

export function ChannelTalk() {
  return (
    <Suspense fallback={null}>
      <ChannelTalkInner />
    </Suspense>
  );
}
