import { NextRequest, NextResponse } from "next/server";
import { HOMEPAGE_PAYMENT_PAUSED } from "@/lib/payment-pause";
import iconv from "iconv-lite";
import { INTENT_COOKIE, readBookingIntent } from "@/lib/booking-intent";
import { approveAndFinalizeBooking } from "@/lib/booking-finalize";
import { requestOrigin } from "@/lib/request-origin";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { DEFAULT_WEBHOOK_BODY_LIMIT, enforceRateLimit, readRawBody } from "@/lib/security/request";

function failRedirect(request: NextRequest, code: string, order?: string) {
  const url = new URL("/checkout/fail", requestOrigin(request.headers));
  url.searchParams.set("code", code);
  if (order) url.searchParams.set("order", order);
  return NextResponse.redirect(url, 303);
}

async function handleReturn(request: NextRequest) {
  const limited = enforceRateLimit(request, "paymentsReturn", RATE_LIMITS.paymentsReturn);
  if (limited) return limited;

  const raw = await readRawBody(request, DEFAULT_WEBHOOK_BODY_LIMIT);
  if (!raw.ok) return failRedirect(request, "PAYLOAD");

  const buf = raw.buf;
  let text = iconv.decode(buf, "euc-kr");
  if (!text.includes("enc_data") && !text.includes("res_cd")) {
    text = buf.toString("utf8");
  }
  const params = new URLSearchParams(text);

  const resCd = params.get("res_cd") || "";
  if (resCd !== "0000") {
    // KCP 메시지를 URL에 그대로 넣지 않는다(피싱·오인 문구 방지).
    return failRedirect(request, resCd || "FAIL");
  }

  const enc_data = params.get("enc_data") || "";
  const enc_info = params.get("enc_info") || "";
  const tran_cd = params.get("tran_cd") || "";
  const orderId = params.get("ordr_idxx") || params.get("ordr_no") || "";
  const payMethod = params.get("pay_method") || params.get("use_pay_method") || "CARD";

  if (!enc_data || !enc_info || !tran_cd || !orderId) {
    return failRedirect(request, "INVALID");
  }
  if (enc_data.length > 16_000 || enc_info.length > 8_000 || orderId.length > 64) {
    return failRedirect(request, "INVALID");
  }

  // intent 는 httpOnly 쿠키만 사용. Ret_URL 호스트 = 쿠키를 심은 호스트(허용 목록)여야 한다.
  const intent = readBookingIntent(request.cookies.get(INTENT_COOKIE)?.value);
  if (!intent) {
    return failRedirect(request, "INTENT");
  }

  try {
    const result = await approveAndFinalizeBooking(intent, { enc_data, enc_info, tran_cd, orderId, payMethod });
    const url = new URL("/book/success", requestOrigin(request.headers));
    url.searchParams.set("r", result.receipt);
    return NextResponse.redirect(url, 303);
  } catch (error: unknown) {
    console.error("KCP return processing failed", { orderId, error });
    return failRedirect(request, "APPROVE_FAIL", orderId);
  }
}

export async function POST(request: NextRequest) {
  // 결제 중단 중에는 승인하지 않고, 네이버 안내가 있는 결제 화면으로 보낸다.
  if (HOMEPAGE_PAYMENT_PAUSED) {
    return NextResponse.redirect(new URL("/checkout", requestOrigin(request.headers)), 303);
  }
  return handleReturn(request);
}

export async function GET(request: NextRequest) {
  return failRedirect(request, "METHOD");
}
