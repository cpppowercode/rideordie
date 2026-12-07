import assert from "node:assert/strict";
import {
  LP_BUTTON_LABEL,
  LP_POINTS,
  LP_PRICE_NOTE,
  LP_REVIEWS,
  captureLpAttribution,
  lpChannelProfile,
  lpPriceRows,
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
