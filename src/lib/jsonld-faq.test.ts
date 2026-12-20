/**
 * FAQPage JSON-LD 유효성: 파싱, @type FAQPage, 홈 FAQ 13문항.
 */
import assert from "node:assert/strict";
import { faqPageJsonLd } from "@/lib/jsonld";
import { SITE_FAQ } from "@/lib/site-faq";

assert.equal(SITE_FAQ.length, 13, "홈 FAQ는 13문항");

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
assert.equal(parsed.mainEntity.length, 13);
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

// CONFIRM 보류 표현이 홈 FAQ에 없어야 함
const blob = JSON.stringify(SITE_FAQ);
assert.equal(blob.includes("가족 그룹"), false);
assert.equal(blob.includes("용평은 패찰비가 없습니다"), false);
assert.equal(blob.includes("공인 강사"), false);

console.log("jsonld faq tests passed");
