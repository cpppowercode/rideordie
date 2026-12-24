import Link from "next/link";
import { KakaoConsultLink } from "@/components/seo/KakaoConsultLink";
import { NAVER_RESERVE_URL, PAYMENT_PAUSED_MESSAGE } from "@/lib/payment-pause";

export function PaymentPausedNotice() {
  return (
    <div className="bg-snow" data-testid="payment-paused">
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center px-5 py-14 text-center">
        <div className="card w-full break-keep p-6 md:p-8">
          <h1 className="text-[24px] font-bold tracking-tight md:text-[28px]">홈페이지 결제 안내</h1>
          <p className="mt-4 text-[16px] leading-7 text-ink" data-testid="payment-paused-message">
            {PAYMENT_PAUSED_MESSAGE}
          </p>
          <div className="mt-8 flex w-full flex-col gap-3">
            <a
              href={NAVER_RESERVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary min-h-14 text-[17px]"
              data-testid="payment-paused-naver"
            >
              네이버에서 예약·결제하기
            </a>
            <KakaoConsultLink className="btn-ghost min-h-14 text-[16px]">카톡 상담하기</KakaoConsultLink>
            <Link href="/" className="btn-ghost min-h-14 text-[16px]">홈으로</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
