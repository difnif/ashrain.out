// 강사도구 — 학생 학년 고르기(초1 ~ 고3) · 적은 학년을 「중2」 꼴로 (node --test tests/ttgrade.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { GRADES, normGrade, gradeKey } from "../src/apps/seirocco/tt/logic.js";
import { studentAnchor } from "../src/apps/seirocco/tt/curriculum.js";

test("고르는 학년 — 초1 ~ 고3 열두 개, 모두 원비표 학년 꼴", () => {
  assert.equal(GRADES.length, 12);
  assert.deepEqual(GRADES.slice(0, 2), ["초1", "초2"]);
  assert.equal(GRADES[11], "고3");
  for (const g of GRADES) assert.equal(gradeKey(g), g);
});

test("적은 학년 맞추기 — 읽을 수 있으면 「중2」 꼴, 아니면 그대로, 비면 빈칸", () => {
  assert.equal(normGrade("중 2"), "중2");
  assert.equal(normGrade("중학교 2학년"), "중2");
  assert.equal(normGrade("초등 5"), "초5");
  assert.equal(normGrade("고등학교1학년"), "고1");
  assert.equal(normGrade("예비중1"), "예비중1");          // 못 읽는 것은 적은 그대로(지우지 않음)
  assert.equal(normGrade("  재수  "), "재수");
  assert.equal(normGrade(""), "");
  assert.equal(normGrade(null), "");
});

test("보고서 학년 · 학기 찾기가 고른 학년을 읽음", () => {
  for (const g of GRADES.filter((x) => !x.startsWith("고"))) assert.ok(studentAnchor(g) >= 0, g);
  assert.equal(studentAnchor(""), -1);
});
