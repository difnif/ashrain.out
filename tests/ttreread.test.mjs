// 강사도구 — 예전 프린트 다시 읽기: 문항 자리(시험지에서 찾은 번호 · 칸) · 유형 이름(매쓰플랫 원본) 맞추기 (node --test tests/ttreread.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { matchBoxes, matchTags } from "../src/apps/seirocco/tt/parts.js";

const box = (n, page = 1) => ({ label: String(n), n, kind: "num", page, bbox: [14, n * 100, 288, n * 100 + 90] });

test("문항 자리 — 번호로 맞추고, 하위 문제 줄은 그 문제의 자리", () => {
  const rows = [{ seq: 1, label: "1" }, { seq: 2, label: "2" }, { seq: 3, label: "3 (1)" }, { seq: 4, label: "3 (2)" }, { seq: 5, label: "4" }];
  const r = matchBoxes(rows, [1, 2, 3, 4].map((n) => box(n)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.hits.map((h) => [h.seq, h.bbox[1]]), [[1, 100], [2, 200], [3, 300], [4, 300], [5, 400]]);
  assert.deepEqual(r.missing, []);
});

test("문항 자리 — 서답형 번호 · 못 찾은 문항 · 80%가 안 되면 채우지 않음", () => {
  const rows = [{ seq: 1, label: "1" }, { seq: 2, label: "2" }, { seq: 3, label: "서답형 1" }, { seq: 4, label: "서답형 2" }, { seq: 5, label: "3" }];
  const found = [box(1), box(2), box(3), { label: "서답형 1", n: 1, kind: "essay", page: 2, bbox: [14, 40, 288, 300] }];
  const r = matchBoxes(rows, found);
  assert.equal(r.ok, true);                                         // 5문제 중 4개 = 80%
  assert.deepEqual(r.hits.map((h) => h.seq), [1, 2, 3, 5]);
  assert.equal(r.hits.find((h) => h.seq === 3).page, 2);            // 「서답형 1」은 번호 1이 아니라 서답형 1의 자리
  assert.deepEqual(r.missing, ["서답형 2"]);
  const few = matchBoxes(rows, [box(1), box(2)]);
  assert.equal(few.ok, false);
  assert.deepEqual(few.hits, []);
  assert.equal(matchBoxes([], [box(1)]).ok, false);
});

test("유형 이름 — 문항 그림 지문으로 맞추고, 이미 있는 유형 이름은 그대로 · 정답률 글자 정리", () => {
  const parsed = [{ no: 1, tag: "소수와 합성수", rate: "정답률 70%", hash: "a" }, { no: 2, tag: "거듭제곱", rate: "61%", hash: "b" }, { no: 3, tag: "소인수분해", rate: "", hash: "c" }];
  const rows = [{ seq: 1, src_no: "1", hash: "a", tag: "" }, { seq: 2, src_no: "2", hash: "b", tag: "이미 있음" },
    { seq: 3, src_no: "3", hash: "c#1", tag: "" }, { seq: 4, src_no: "3", hash: "c#2", tag: "" }];
  const r = matchTags(rows, parsed);
  assert.equal(r.ok, true);
  assert.deepEqual([r.same, r.cmp], [4, 4]);
  assert.deepEqual(r.hits, [{ seq: 1, tag: "소수와 합성수", rate: "70%" }, { seq: 3, tag: "소인수분해", rate: "" }, { seq: 4, tag: "소인수분해", rate: "" }]);
});

test("유형 이름 — 다른 프린트의 원본이면 채우지 않음 · 지문이 없으면 원본 번호로(원본이 하나일 때만)", () => {
  const rows = [{ seq: 1, src_no: "1", hash: "a", tag: "" }, { seq: 2, src_no: "2", hash: "b", tag: "" }, { seq: 3, src_no: "3", hash: "c", tag: "" }];
  const other = matchTags(rows, [{ no: 1, tag: "X", hash: "z" }, { no: 2, tag: "Y", hash: "a" }]);
  assert.equal(other.ok, false);                 // 3개 중 1개만 같음
  assert.deepEqual(other.hits, []);
  // PC가 만든 지문은 일부만 같을 수 있음 — 문항 수가 같으면 4분의 1만 같아도 원본으로, 나머지는 원본 번호로
  const pc = [{ seq: 1, src_no: "1", hash: "a", tag: "" }, { seq: 2, src_no: "2", hash: "p2", tag: "" }, { seq: 3, src_no: "3", hash: "p3", tag: "" }, { seq: 4, src_no: "4", hash: "p4", tag: "" }];
  const orig = [1, 2, 3, 4].map((n) => ({ no: n, tag: "T" + n, rate: "", hash: n === 1 ? "a" : "x" + n }));
  const r4 = matchTags(pc, orig);
  assert.deepEqual([r4.ok, r4.same, r4.cmp, r4.countMatch], [true, 1, 4, true]);
  assert.deepEqual(r4.hits.map((h) => h.tag), ["T1", "T2", "T3", "T4"]);
  assert.equal(matchTags(pc, orig.slice(0, 3)).ok, false);           // 문항 수가 다르면 4분의 1로는 모자람
  const noHash = [{ seq: 1, src_no: "1", tag: "" }, { seq: 2, src_no: "2", tag: "" }];
  assert.deepEqual(matchTags(noHash, [{ no: 1, tag: "A", rate: "" }, { no: 2, tag: "B", rate: "" }]).hits.map((h) => h.tag), ["A", "B"]);
  assert.equal(matchTags(noHash, [{ no: 1, tag: "A" }, { no: 2, tag: "B" }], { single: false }).ok, false);   // 원본이 여럿인 프린트는 번호로 안 맞춤
  assert.equal(matchTags(noHash, [{ no: 1, tag: "A" }]).ok, false);                                          // 문항 수가 다름
});
