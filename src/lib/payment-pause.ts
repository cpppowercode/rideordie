/**
 * 홈페이지 결제 일시 중단 스위치 (사장님 지시 2026-12-24 22:14 KST).
 * true 이면 결제 화면(/checkout)에 네이버 예약·결제 안내만 보이고,
 * 결제 승인·등록 API 는 503 으로 막힌다.
 * 다시 결제를 열려면 이 값을 false 로 바꾸면 된다.
 */
export const HOMEPAGE_PAYMENT_PAUSED = true;

export const PAYMENT_PAUSED_MESSAGE =
  "현재 홈페이지 결제는 잠시 중단했습니다. 네이버에서 예약·결제해 주세요.";

/** 링크트리 '지금 바로 예약하기'에서 쓰는 공식 네이버 스마트스토어 상품 주소. */
export const NAVER_RESERVE_URL =
  "https://smartstore.naver.com/rideordieshop/products/11142639963";
