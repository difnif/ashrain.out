// node tests/testmaker.test.mjs — 시험 세트 · 강사도구 「시험 만들기」 순수 도우미(src/lib/testmaker.js)
import assert from "node:assert/strict";
import {
  normCode, fmtCode, isCode, pctToCounts, planCounts, sumCounts, countsOf, fallbackOrder, AUTO_PRESETS, spreadPick, matchItem,
  sortItems, shuffleSeeded, moveItem, expectScore, moodOf, lineOf, MOODS, LEVEL_NAME, itemSec,
} from "../src/lib/testmaker.js";

let n = 0, failed = 0;
function test(name, fn) { n++; try { fn(); console.log("ok   -", name); } catch (e) { failed++; console.log("FAIL -", name, "\n     ", e.message); } }

test("코드 — 프린트 코드 글자(0 · O · 1 · I · L 뺌) 6글자 · XXX-XXX", () => {
  assert.equal(normCode("7kq-3mp"), "7KQ3MP");
  assert.equal(normCode("O1IL-23456789"), "234567");
  assert.equal(fmtCode("7kq3mp"), "7KQ-3MP");
  assert.equal(isCode("7KQ-3M"), false);
  assert.equal(isCode("7KQ-3MP"), true);
});

test("비율 → 개수: 합이 정확히 n (최대 나머지)", () => {
  for (const nn of [1, 7, 13, 20, 33, 100]) for (const p of Object.values(AUTO_PRESETS)) {
    const c = pctToCounts(p.pct, nn);
    assert.equal(sumCounts(c), nn, `${p.label} ${nn}`);
    for (const d of [1, 2, 3, 4, 5]) assert.ok(c[d] >= 0);
  }
  assert.deepEqual(pctToCounts({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, 5), { 1: 0, 2: 0, 3: 5, 4: 0, 5: 0 });
  assert.deepEqual(pctToCounts({ 1: 10, 2: 20, 3: 40, 4: 20, 5: 10 }, 20), { 1: 2, 2: 4, 3: 8, 4: 4, 5: 2 });
  assert.equal(sumCounts(pctToCounts({ 1: 30, 2: 30, 3: 30, 4: 30, 5: 30 }, 20)), 20);   // 합이 100이 아니어도 비례
});

test("설정 3모드 — 비율 · 개수 · 자동(어렵게일수록 상 쪽)", () => {
  assert.deepEqual(planCounts({ mode: "count", counts: { 1: 1, 2: 2, 3: 3, 4: "4", 5: -2 } }), { 1: 1, 2: 2, 3: 3, 4: 4, 5: 0 });
  const nrm = planCounts({ mode: "auto", auto: "normal", n: 20 }), hard = planCounts({ mode: "auto", auto: "hard", n: 20 }), vh = planCounts({ mode: "auto", auto: "vhard", n: 20 });
  const hi = (c) => c[4] + c[5];
  assert.ok(hi(nrm) < hi(hard) && hi(hard) < hi(vh));
  assert.equal(vh[1] + vh[2], 0);
  assert.equal(sumCounts(planCounts({ mode: "ratio", pct: { 1: 0, 2: 10, 3: 50, 4: 30, 5: 10 }, n: 25 })), 25);
});

test("모자란 난이도 채우기 차례 — 가까운 것부터, 같은 거리면 어려운 쪽", () => {
  assert.deepEqual(fallbackOrder(3), [4, 2, 5, 1]);
  assert.deepEqual(fallbackOrder(1), [2, 3, 4, 5]);
  assert.deepEqual(fallbackOrder(5), [4, 3, 2, 1]);
});

const mk = (id, c, d, tpl, extra = {}) => ({ id, concept_ids: [c], difficulty: d, template_id: tpl, qtype: "short", ...extra });
test("고르기 — 개념이 고르게 · 같은 틀은 2개까지 · 뺄 문항 빼기", () => {
  const pool = [];
  for (let i = 0; i < 12; i++) pool.push(mk("a" + i, "A", 3, "tA" + (i % 2)));
  for (let i = 0; i < 3; i++) pool.push(mk("b" + i, "B", 3, "tB"));
  const got = spreadPick(pool, 6, { exclude: new Set(["a0"]), conceptOrder: ["A", "B"] });
  assert.equal(got.length, 6);
  assert.ok(!got.some((x) => x.id === "a0"));
  assert.equal(got.filter((x) => x.concept_ids[0] === "B").length, 2);          // tB 는 두 개까지
  const per = {}; for (const x of got) per[x.template_id] = (per[x.template_id] || 0) + 1;
  assert.ok(Object.values(per).every((v) => v <= 2));
  assert.equal(new Set(got.map((x) => x.id)).size, got.length);
});

test("조건 맞추기 — 개념 · 난이도 · 객관식 · 도형", () => {
  const a = mk("1", "A", 4, "t", { qtype: "choice", figure: [{ fn: "x" }] });
  assert.ok(matchItem(a, { concepts: ["A"], difficulty: 4, qtype: "choice", figure: "yes" }));
  assert.ok(!matchItem(a, { figure: "no" }));
  assert.ok(!matchItem(a, { concepts: ["B"] }));
  assert.ok(!matchItem({ ...a, figure: [] }, { figure: "yes" }));
});

test("정렬 — 설정 난이도 기준(같으면 단원 차례) · 단원 차례 · 섞기 · 옮기기", () => {
  const its = [mk("x", "B", 2, "t"), mk("y", "A", 5, "t"), mk("z", "A", 2, "t"), mk("w", "C", 3, "t")];
  const rank = { A: 1, B: 2, C: 3 };
  assert.deepEqual(sortItems(its, "diff-asc", rank).map((x) => x.id), ["z", "x", "w", "y"]);
  assert.deepEqual(sortItems(its, "diff-desc", rank).map((x) => x.id), ["y", "w", "z", "x"]);
  assert.deepEqual(sortItems(its, "unit", rank).map((x) => x.id), ["z", "y", "x", "w"]);
  const sh = shuffleSeeded(its, 7);
  assert.deepEqual(sh.map((x) => x.id).sort(), ["w", "x", "y", "z"]);
  assert.deepEqual(shuffleSeeded(its, 7).map((x) => x.id), sh.map((x) => x.id));   // 같은 씨앗 → 같은 차례
  assert.deepEqual(moveItem(its, 0, 2).map((x) => x.id), ["y", "z", "x", "w"]);
  assert.deepEqual(countsOf(its), { 1: 0, 2: 2, 3: 1, 4: 0, 5: 1 });
});

test("예상 점수 — 어려울수록 · 문항이 많을수록 · 시간이 모자랄수록 낮다, 잘하는 학생은 높다", () => {
  const set = (d, k) => Array.from({ length: k }, (_, i) => mk("q" + d + i, "A", d, "t" + i));
  const easy = expectScore(set(1, 20)), mid = expectScore(set(3, 20)), hard = expectScore(set(5, 20));
  assert.ok(easy.score > mid.score && mid.score > hard.score);
  assert.equal(mid.score, 66);                                                     // 기본 확률 그대로
  assert.ok(expectScore(set(3, 45)).score < mid.score);                            // 집중력
  assert.ok(expectScore(set(3, 20), { minutes: 10 }).score < expectScore(set(3, 20), { minutes: 60 }).score);
  const good = expectScore(set(3, 20), { acc: 0.9, nMarks: 200 }), weak = expectScore(set(3, 20), { acc: 0.4, nMarks: 200 });
  assert.ok(good.score > mid.score && weak.score < mid.score);
  const few = expectScore(set(3, 20), { acc: 0.9, nMarks: 5 });
  assert.ok(few.score < good.score && few.score > mid.score);                      // 기록이 적으면 덜 믿는다
  assert.equal(expectScore([]).score, 0);
  assert.equal(itemSec({ time_limit: 0, difficulty: 2 }), 90);
});

test("키위새 기분 — 점수 구간 · 부담이 크면 한 단계 더 힘들게 · 대사 고정", () => {
  assert.equal(moodOf({ n: 0 }).id, "idle");
  assert.equal(moodOf({ n: 10, score: 90, ratio: 0.5 }).id, "joy");
  assert.equal(moodOf({ n: 10, score: 72, ratio: 0.5 }).id, "ok");
  assert.equal(moodOf({ n: 10, score: 60, ratio: 0.5 }).id, "tense");
  assert.equal(moodOf({ n: 10, score: 45, ratio: 0.5 }).id, "hard");
  assert.equal(moodOf({ n: 10, score: 20, ratio: 0.5 }).id, "despair");
  assert.equal(moodOf({ n: 40, score: 90, ratio: 0.5 }).id, "ok");
  assert.equal(moodOf({ n: 10, score: 20, ratio: 2 }).id, "despair");               // 더 내려갈 데가 없음
  const m = MOODS[0];
  assert.equal(lineOf(m, 4), lineOf(m, 4));
  assert.ok(m.lines.includes(lineOf(m, 1)));
  assert.equal(LEVEL_NAME[4], "중상");
});

console.log(`\n${n - failed}/${n} passed`);
if (failed) process.exit(1);
