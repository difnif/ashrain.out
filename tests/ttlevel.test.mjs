// 강사도구 — 학교급 짐작(이름의 학교 → 단원 이름 → 양식) · 프린트에 정한 학년 · 학기 · 단원을 보고서가 먼저 봄 (node --test tests/ttlevel.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { guessLevel, levelHint, levelOfUnits } from "../src/apps/seirocco/tt/logic.js";
import { placeRow, gradeBand } from "../src/apps/seirocco/tt/curriculum.js";
import { summarize } from "../src/apps/seirocco/tt/reportcore.js";

test("학교급 — 이름에 적힌 학교가 양식보다 먼저", () => {
  assert.equal(guessLevel("10월 26일 (중2) 경우의 수", "", "초등"), "중등");
  assert.equal(guessLevel("[중1-1] 정수와 유리수", "", "초등"), "중등");
  assert.equal(guessLevel("예비중1 정수", "", "초등"), "중등");
  assert.equal(guessLevel("고1 수학", "", "초등"), "고등");
  assert.equal(guessLevel("초등 5학년 분수", "", ""), "초등");
  assert.equal(guessLevel("초4 큰 수", "", "중등"), "초등");
});

test("학교급 — 학교가 없으면 부제 · 문항 유형의 단원 이름으로(초등 양식으로 만든 중1 프린트)", () => {
  assert.equal(guessLevel("복습 11/13 소인수분해", "소수와 합성수 ~ 최대공약수와 최소공배수의 관계", "초등"), "중등");
  assert.equal(guessLevel("복습 4-2 5,6단원", "다각형 ~ 모양 채우기", "초등"), "초등");       // 「다각형」은 초4-2 · 중1-2 둘 다지만 「모양 채우기」는 초등만
  assert.equal(guessLevel("유형별학습", "", "", ["일차함수와 그 그래프", "일차함수의 활용"]), "중등");
  assert.equal(levelOfUnits(["정육면체 ~ 직육면체의 전개도"]), "초등");
  assert.equal(levelOfUnits(["아무 말"]), "");
});

test("학교급 — 아무것도 모르면 양식, 그다음 중등 · 「집중 1회」 같은 말은 학교로 안 읽음", () => {
  assert.equal(guessLevel("모의고사", "", "초등"), "초등");
  assert.equal(guessLevel("모의고사", "", ""), "중등");
  assert.equal(levelHint("집중 1회차", ""), "");
  assert.equal(levelHint("참고 1", ""), "");
  assert.equal(levelHint("모의고사", ""), "");
});

test("프린트에 정한 학년 · 학기 · 단원 — 이름 짐작보다 먼저", () => {
  // 단원까지 정함: 문항 유형 · 부제가 다른 단원을 가리켜도 정한 단원으로
  const a = placeRow({ name: "오답 모음", title: "오답 모음", sub: "다각형 ~ 모양 채우기", set: "중1-1", setNo: 1, n: 1, wrong: 0 }, -1);
  assert.deepEqual([a.g, a.no, a.unit, a.set], ["중1-1", 1, "소인수분해", true]);
  // 학기만 정함: 문항 유형 이름으로 그 학기 안에서 단원을 찾음
  const b = placeRow({ name: "최대공약수와 최소공배수의 관계", title: "오답 모음", sub: "", set: "중1-1", setNo: null, n: 1, wrong: 0 }, -1);
  assert.deepEqual([b.g, b.no], ["중1-1", 2]);
  // 보고서 화면에서 정한 규칙(map)보다 프린트에 정한 것이 먼저
  const c = placeRow({ name: "복습", title: "복습", sub: "", set: "초4-1", setNo: null, n: 1, wrong: 0 }, -1, { "복습": "초6-2" });
  assert.equal(c.g, "초4-1");
  // 정하지 않았으면 예전 그대로(부제로)
  const d = placeRow({ name: "복습", title: "복습 11/13", sub: "소수와 합성수 ~ 최대공약수와 최소공배수의 관계", n: 1, wrong: 0 }, -1);
  assert.equal(d.g, "중1-1");
  // 학년 · 학기 띠: 정한 것은 「확실」로 셈
  const band = gradeBand([{ name: "오답 모음", title: "오답 모음", sub: "", set: "중1-1", setNo: 1, n: 4, wrong: 1 }], -1);
  assert.deepEqual(band.band.map((x) => [x.g, x.n]), [["중1-1", 4]]);
});

test("보고서 합산 — 프린트의 set · setNo를 줄마다 넘김", () => {
  const m = (result) => ({ result, day: "2026-11-03" });
  const g = { id: 1, print: { title: "가짜 오답 모음", code: "ABCDEF", kind: "wrong", pages: 1, sub: "", lv: "", gr: "", set: "초4-1", setNo: 1 },
    items: [1, 2].map((seq) => ({ seq, label: String(seq), tag: "", rate: "", page: null, bbox: null, hash: "h" + seq })),
    byRound: new Map([[1, new Map([[1, m("O")], [2, m("X")]])]]) };
  const s = summarize([], [g], []);
  assert.deepEqual(s.grades.band.map((x) => x.g), ["초4-1"]);
  assert.ok(s.grades.units.some((u) => u.g === "초4-1" && u.no === 1));
});
