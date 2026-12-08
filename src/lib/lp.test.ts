import assert from "node:assert/strict";
import {
  LP_BUTTON_LABEL,
  LP_POINTS,
  LP_PRICE_NOTE,
  LP_REVIEWS,
  captureLpAttribution,
  lpChannelProfile,
  isLpMobile,
  lpPriceRows,
  trackLpButtonContact,
  trackLpChatCreated,
} from "./lp";

const rows = lpPriceRows();
assert.deepEqual(rows.map((r) => r.label), ["7만원", "4.5만원", "약 3.7만원"]);
assert.equal(LP_POINTS.length, 4);
assert.equal(LP_REVIEWS.length, 3);
assert.equal(LP_BUTTON_LABEL, "Ride or Die 채널톡으로 문의하기");

const copy = JSON.stringify([LP_POINTS, LP_REVIEWS, LP_PRICE_NOTE, rows]);
assert.doesNotMatch(copy, /\d{2,3}-\d{3,4}-\d{4}/);
assert.doesNotMatch(copy, /전화|주소|박강후|공인|정가/);

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

const s = mem();
const a1 = captureLpAttribution("?utm_source=instagram&utm_campaign=open&fbclid=abc&x=1", "https://rideordie.kr/lp?utm_source=instagram", s);
assert.equal(a1.utm_source, "instagram");
assert.equal(a1.fbclid, "abc");
const a2 = captureLpAttribution("?utm_source=facebook&utm_medium=paid", "https://rideordie.kr/lp", s);
assert.equal(a2.utm_source, "instagram");
assert.equal(a2.utm_medium, "paid");
const a3 = captureLpAttribution("", "https://rideordie.kr/lp", s);
assert.equal(a3.utm_campaign, "open");
const profile = lpChannelProfile(a3);
assert.equal(profile.utmSource, "instagram");
assert.match(profile["광고유입"], /utm_source=instagram/);

const calls: unknown[][] = [];
const fbq = (...args: unknown[]) => void calls.push(args);
const st = mem();
assert.deepEqual(trackLpChatCreated(undefined, st), []);
assert.deepEqual(trackLpChatCreated(fbq, st), ["Contact", "Lead"]);
assert.deepEqual(trackLpChatCreated(fbq, st), []);
assert.deepEqual(calls, [["track", "Contact"], ["track", "Lead"]]);

console.log("lp.test.ts: ok");

// 모바일 판별
const IG = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 330.0.0.30.109";
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
assert.equal(isLpMobile({ width: 390, coarsePointer: true, maxTouchPoints: 5, userAgent: IG }), true);
assert.equal(isLpMobile({ width: 1440, coarsePointer: false, maxTouchPoints: 0, userAgent: DESKTOP }), false);
assert.equal(isLpMobile({ width: 768, coarsePointer: false, maxTouchPoints: 0, userAgent: DESKTOP }), true);
assert.equal(isLpMobile({ width: 1024, coarsePointer: false, maxTouchPoints: 0, userAgent: IG }), true);
assert.equal(isLpMobile({ width: 1024, coarsePointer: true, maxTouchPoints: 0, userAgent: DESKTOP }), true);

// 모바일: 버튼 → Contact, 대화 생성 → Lead만. 각각 세션당 한 번.
const mCalls: unknown[][] = [];
const mfbq = (...args: unknown[]) => void mCalls.push(args);
const ms = mem();
assert.deepEqual(trackLpButtonContact(mfbq, ms), ["Contact"]);
assert.deepEqual(trackLpButtonContact(mfbq, ms), []);
assert.deepEqual(trackLpChatCreated(mfbq, ms, { mobile: true }), ["Lead"]);
assert.deepEqual(trackLpChatCreated(mfbq, ms, { mobile: true }), []);
assert.deepEqual(mCalls, [["track", "Contact"], ["track", "Lead"]]);

// 모바일에서 버튼 없이 대화가 생겨도 Contact는 보내지 않는다.
const m2: unknown[][] = [];
assert.deepEqual(trackLpChatCreated((...a: unknown[]) => void m2.push(a), mem(), { mobile: true }), ["Lead"]);

// PC: 기존대로 대화 생성 때 Contact·Lead.
const pCalls: unknown[][] = [];
const ps = mem();
assert.deepEqual(trackLpChatCreated((...a: unknown[]) => void pCalls.push(a), ps), ["Contact", "Lead"]);
assert.deepEqual(pCalls, [["track", "Contact"], ["track", "Lead"]]);

console.log("lp.test.ts: mobile/pixel ok");
