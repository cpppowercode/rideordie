"use client";

import type { ButtonHTMLAttributes } from "react";

type ChannelTalkOpenButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string;
  children?: React.ReactNode;
};

/** 주니어 안내 등에서 채널톡 메신저를 연다. 플러그인이 없으면 조용히 무시. */
export function ChannelTalkOpenButton({
  className = "fb-btn-ghost",
  children = "채널톡 상담",
  type = "button",
  onClick,
  ...rest
}: ChannelTalkOpenButtonProps) {
  return (
    <button
      type={type}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        try {
          const ch = (window as Window & { ChannelIO?: (...args: unknown[]) => void })
            .ChannelIO;
          ch?.("showMessenger");
        } catch {
          // no-op
        }
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
