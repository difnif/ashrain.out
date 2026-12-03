// 강사도구 — 프린트 코드 칸에 한글 자판으로 친 글자를 같은 자리 알파벳으로 (node --test tests/ttcodekeys.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { hangulToKeys, normCode } from "../src/apps/seirocco/tt/logic.js";

test("자모 · 음절 → 두벌식 글쇠", () => {
  assert.equal(hangulToKeys("ㅅㄷㄴㅅ"), "test");
  assert.equal(hangulToKeys("ㅁㅠㅊ-ㅇㄷㄹ"), "abc-def");
  assert.equal(hangulToKeys("ㄲㅆㅒㅖ"), "RTOP");                // 쌍자음 · ㅒ ㅖ = Shift
  assert.equal(hangulToKeys("ㅘㅢㄳㅄ"), "hkmlrtqt");            // 겹모음 · 겹받침은 글쇠 둘
  assert.equal(hangulToKeys("한"), "gks");
  assert.equal(hangulToKeys("7KQ-3MP"), "7KQ-3MP");               // 영문 · 숫자 그대로
});
test("코드로 — 대문자 · 코드에 없는 글자는 빠짐", () => {
  assert.equal(normCode(hangulToKeys("7ㅏㅂ3ㅡㅔ")), "7KQ3MP");
  assert.equal(normCode(hangulToKeys("ㅌㅊㅍ-ㅠㅜㅡ")), "XCVBNM");
});
