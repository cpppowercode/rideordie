import { NextResponse } from "next/server";
import { NAVER_RESERVE_URL, PAYMENT_PAUSED_MESSAGE } from "@/lib/payment-pause";

/** 홈페이지 결제가 중단된 동안 결제 승인·등록 요청에 돌려주는 안내 응답. */
export function paymentPausedJson() {
  return NextResponse.json(
    {
      success: false,
      error: PAYMENT_PAUSED_MESSAGE,
      naverUrl: NAVER_RESERVE_URL,
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
