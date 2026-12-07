"use client";

import { usePathname } from "next/navigation";
import { LP_PATH } from "@/lib/lp";

/** 광고 랜딩(/lp)에서만 공통 메뉴·푸터·기본 채널톡을 뺀다. 다른 페이지는 그대로. */
export function HideOnLp({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  if (pathname === LP_PATH || pathname.startsWith(`${LP_PATH}/`)) return null;
  return <>{children}</>;
}
