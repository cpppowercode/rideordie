import assert from "node:assert/strict";
import {
  CONSULT_BUTTON_LABEL,
  CONSULT_DESCRIPTION,
  CONSULT_INTRO,
  CONSULT_RESORTS,
  CONSULT_RESORTS_INLINE,
  CONSULT_TITLE,
} from "./consult";

assert.equal(CONSULT_TITLE, "어린이 초보 스키·보드 강습");
assert.match(CONSULT_INTRO, /어린이|아이/);
assert.equal(CONSULT_BUTTON_LABEL, "상담하기");
assert.deepEqual(CONSULT_RESORTS, ["하이원", "용평", "비발디", "지산", "웰리힐리"]);
assert.equal(CONSULT_RESORTS.length, 5);

const text = `${CONSULT_TITLE}\n${CONSULT_INTRO}\n${CONSULT_DESCRIPTION}\n${CONSULT_RESORTS_INLINE}`;
assert.doesNotMatch(text, /\d[\d,]*원/);
assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}/);
assert.doesNotMatch(text, /전화|주소|가격|만원|결제/);
for (const name of CONSULT_RESORTS) {
  assert.match(CONSULT_RESORTS_INLINE, new RegExp(name));
}

console.log("consult.test.ts: ok");
