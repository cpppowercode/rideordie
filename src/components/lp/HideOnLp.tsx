"use client";

import { usePathname } from "next/navigation";
import { LP_PATH } from "@/lib/lp";

/** 강습 예약 현황 페이지(네이버 예약 유도용): 공통 메뉴·푸터·상담 위젯을 이 페이지에서만 뺀다. */
export const FLOOR_LESSON_PATH = "/floor-lesson";

function isBarePath(pathname: string): boolean {
  return [LP_PATH, FLOOR_LESSON_PATH].some(
    (base) => pathname === base || pathname.startsWith(base + "/"),
  );
}

/** 광고 랜딩(/lp)·강습 예약 현황(/floor-lesson)에서만 공통 메뉴·푸터·기본 채널톡을 뺀다. 다른 페이지는 그대로. */
export function HideOnLp({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  if (isBarePath(pathname)) return null;
  return <>{children}</>;
}
