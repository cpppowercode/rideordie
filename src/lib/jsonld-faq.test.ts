/**
 * FAQPage JSON-LD 유효성: 파싱, @type FAQPage, 홈 FAQ 14문항.
 */
import assert from "node:assert/strict";
import { faqPageJsonLd } from "@/lib/jsonld";
import { SITE_FAQ } from "@/lib/site-faq";

assert.equal(SITE_FAQ.length, 14, "홈 FAQ는 14문항");

const data = faqPageJsonLd(SITE_FAQ);
const encoded = JSON.stringify(data);
const parsed = JSON.parse(encoded) as {
  "@context": string;
  "@type": string;
  mainEntity: Array<{
    "@type": string;
    name: string;
    acceptedAnswer: { "@type": string; text: string };
  }>;
};

assert.equal(parsed["@context"], "https://schema.org");
assert.equal(parsed["@type"], "FAQPage");
assert.equal(parsed.mainEntity.length, 14);
assert.ok(
  parsed.mainEntity.every(
    (item) =>
      item["@type"] === "Question" &&
      typeof item.name === "string" &&
      item.name.length > 0 &&
      item.acceptedAnswer?.["@type"] === "Answer" &&
      typeof item.acceptedAnswer.text === "string" &&
      item.acceptedAnswer.text.length > 0
  ),
  "각 mainEntity는 Question + Answer"
);

// 화면 FAQ와 JSON-LD 문구 일치
for (let i = 0; i < SITE_FAQ.length; i += 1) {
  assert.equal(parsed.mainEntity[i].name, SITE_FAQ[i].q);
  assert.equal(parsed.mainEntity[i].acceptedAnswer.text, SITE_FAQ[i].a);
}

const blob = JSON.stringify(SITE_FAQ);
assert.equal(blob.includes("가족 그룹"), false);
assert.ok(blob.includes("공인 강사"), "기존 공인 강사 FAQ 유지");
assert.ok(
  SITE_FAQ.some(
    (item) =>
      item.q === "강사는 공인 자격인가요?" &&
      item.a === "공인 강사가 진행하고, 응급처치 교육을 이수했으며, 강습 보험은 원하시는 분만 계약서에서 선택해 가입할 수 있습니다."
  ),
  "공인 자격 FAQ 원문 복원"
);
assert.ok(blob.includes("용평·하이원은 패찰비가 없습니다"));

console.log("jsonld faq tests passed");
