// 이용약관 제9조: 시즌강습권 환불 불가 조항 + 기존 환불 비율 유지
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = readFileSync(path.join(process.cwd(), "src/app/service-policy/page.tsx"), "utf8");
const start = src.indexOf('id="article-9"');
const end = src.indexOf("<h2", start + 10);
const article9 = src.slice(start, end > 0 ? end : undefined);

const CLAUSE =
  "할인가로 결제된 시즌강습권 예약건은 환불 및 취소가 불가합니다. 단, 기상악화·스키장 운영중단·회사 사정으로 강습이 불가능한 경우는 제9조 예외 기준을 따르며, 강습 시작 3일 전까지 서면 통지 시 제3자에게 수강권을 양도할 수 있습니다.";

assert.ok(start > 0, "제9조가 있어야 한다");
assert.ok(article9.includes("<p className=\"font-semibold mb-2\">시즌강습권:</p>"), "제9조에 시즌강습권 항목");
assert.equal(article9.split(CLAUSE).length, 2, "조항 문구가 제9조에 한 번");
assert.equal(src.split(CLAUSE).length, 2, "조항 문구가 약관 전체에서 한 번");
for (const rate of [
  "서비스 이용일 7일 전까지 취소: 전액 환불",
  "서비스 이용일 3~6일 전 취소: 결제 금액의 70% 환불",
  "서비스 이용일 1~2일 전 취소: 결제 금액의 50% 환불",
  "서비스 이용 당일 취소 또는 무단 불참: 환불 불가",
]) {
  assert.ok(article9.includes(rate), "기존 환불 비율 유지: " + rate);
}
assert.ok(!src.includes("얼리버드 강습의 경우 예약 취소"), "옛 얼리버드 문구는 되살리지 않는다");
console.log("service-policy season clause test: ok");
