// node tests/practiceMix.test.mjs — 연습문제 출제 규칙(src/lib/practiceMix.js) 검사
import assert from "node:assert/strict";
import {
  LEVELS, N_MIN, N_MAX, normalizeMix, quotas, pctSum, neighborsOf, retention, errRate, pickReview,
  digestHistory, masteryOf, recommendCombo, spreadPick, mixNotes,
} from "../src/lib/practiceMix.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      ", e.message); }
}
const DAY = 86400000, NOW = Date.UTC(2026, 10, 30);
const ago = (d) => new Date(NOW - d * DAY).toISOString();

test("단계 5개 · 이름", () => assert.deepEqual(LEVELS.map((l) => l.label), ["하", "중하", "중", "중상", "상"]));
test("문항 수 5 ~ 40 으로 자른다", () => {
  assert.equal(normalizeMix({ n: 99 }).n, N_MAX);
  assert.equal(normalizeMix({ n: 1 }).n, N_MIN);
  assert.equal(normalizeMix({ n: 37 }).n, 37);
});
test("비율이 모두 0 이면 고르게로", () => assert.deepEqual(normalizeMix({ pct: [0, 0, 0, 0, 0] }).pct, [20, 20, 20, 20, 20]));
test("quotas 합 = n (여러 경우)", () => {
  for (const nn of [5, 7, 10, 13, 20, 33, 40]) for (const p of [[20, 20, 20, 20, 20], [40, 30, 20, 10, 0], [0, 0, 100, 0, 0], [1, 2, 3, 4, 5], [33, 33, 34, 0, 0]]) {
    const q = quotas(nn, p);
    assert.equal(q.reduce((a, b) => a + b, 0), nn, `${nn} ${p}`);
    p.forEach((x, i) => { if (!x) assert.equal(q[i], 0); });
  }
});
test("quotas 예: 10문항 고르게 = 2씩, 40 · 기초 = 16 12 8 4 0", () => {
  assert.deepEqual(quotas(10, [20, 20, 20, 20, 20]), [2, 2, 2, 2, 2]);
  assert.deepEqual(quotas(40, [40, 30, 20, 10, 0]), [16, 12, 8, 4, 0]);
});
test("합이 100 이 아니어도 비율대로", () => assert.deepEqual(quotas(10, [10, 10, 0, 0, 0]), [5, 5, 0, 0, 0]));
test("pctSum", () => assert.equal(pctSum([10, 20, 30, 0, 5]), 65));
test("이웃 단계 — 가까운 것부터 · 쉬운 쪽 먼저", () => {
  assert.deepEqual(neighborsOf(3), [2, 4, 1, 5]);
  assert.deepEqual(neighborsOf(1), [2, 3, 4, 5]);
});
test("망각 곡선 — 오답은 S=1일, 정답은 3일 → 연속 정답마다 2.5배", () => {
  assert.equal(retention([{ correct: false, ts: ago(1) }], 3, NOW).S, 1);
  assert.equal(retention([{ correct: true, ts: ago(1) }], 3, NOW).S, 3);
  assert.equal(retention([{ correct: true, ts: ago(9) }, { correct: true, ts: ago(1) }], 3, NOW).S, 7.5);
  const r = retention([{ correct: true, ts: ago(3) }], 3, NOW);
  assert.ok(Math.abs(r.R - Math.exp(-1)) < 1e-9);
  assert.ok(retention([{ correct: true, ts: ago(1) }], 5, NOW).S < retention([{ correct: true, ts: ago(1) }], 1, NOW).S);
});
test("오답률 — 베타 평균, 기록 없으면 0.5", () => { assert.equal(errRate(null), 0.5); assert.equal(errRate({ n: 2, ok: 0 }), 0.75); });

const mk = (id, d, tpl = "t" + id) => ({ id, difficulty: d, template_id: tpl, concept_ids: ["c1"] });
test("복습: 생생한 것(R ≥ 0.7) · 24시간 안 정답은 빼고, 틀린 것 먼저, 30 %까지", () => {
  const seen = new Map([
    ["a", { item: mk("a", 3), hist: [{ correct: true, ts: ago(0.2) }] }],        // 24시간 안 정답 — 뺌
    ["b", { item: mk("b", 3), hist: [{ correct: false, ts: ago(3) }] }],         // 오답 3일 — R=e^-3
    ["c", { item: mk("c", 3), hist: [{ correct: true, ts: ago(10) }] }],         // 정답 10일 — R=e^-3.3
    ["d", { item: mk("d", 3), hist: [{ correct: true, ts: ago(0.5) }, { correct: true, ts: ago(1.5) }] }], // 생생
    ["e", { item: mk("e", 2), hist: [{ correct: false, ts: ago(5) }] }],
  ]);
  const out = pickReview(seen, new Map(), 10, [2, 2, 2, 2, 2], NOW);
  const ids = out.map((x) => x.item.id);
  assert.ok(!ids.includes("a") && !ids.includes("d"));
  assert.ok(ids.length <= 3);
  assert.equal(ids[0], "b");
});
test("복습은 단계 몫을 넘지 않는다", () => {
  const seen = new Map(Array.from({ length: 10 }, (_, i) => [`x${i}`, { item: mk(`x${i}`, 5), hist: [{ correct: false, ts: ago(4) }] }]));
  const out = pickReview(seen, new Map(), 40, [10, 10, 10, 10, 0], NOW);
  assert.equal(out.length, 0);
  const out2 = pickReview(seen, new Map(), 40, [8, 8, 8, 8, 8], NOW);
  assert.equal(out2.length, 8);
});
test("같은 틀 오답률이 높으면 먼저", () => {
  const seen = new Map([
    ["p", { item: mk("p", 3, "T1"), hist: [{ correct: true, ts: ago(10) }] }],
    ["q", { item: mk("q", 3, "T2"), hist: [{ correct: true, ts: ago(10) }] }],
  ]);
  const out = pickReview(seen, new Map([["T2", { n: 6, ok: 1 }], ["T1", { n: 6, ok: 6 }]]), 10, [2, 2, 2, 2, 2], NOW);
  assert.equal(out[0].item.id, "q");
});
test("digestHistory · masteryOf", () => {
  const items = new Map([["i1", mk("i1", 2, "T")], ["i2", mk("i2", 3, "T")]]);
  const d = digestHistory([{ item_id: "i1", correct: true, ts: ago(1) }, { item_id: "i2", correct: false, ts: ago(1) }, { item_id: "i1", correct: false, ts: ago(2) }, { item_id: "zz", correct: true, ts: ago(1) }], items);
  assert.equal(d.perItem.get("i1").hist.length, 2);
  assert.deepEqual(d.tpl.get("T"), { n: 3, ok: 1 });
  assert.equal(masteryOf(d.concept.get("c1")), 2 / 5);
  assert.equal(masteryOf({ n: 2, ok: 2 }), null);
});
const C = (u, o) => ({ id: `${u}-${String(o).padStart(2, "0")}`, unit_id: u, sort_order: o });
const CS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((o) => C("m1-1", o)).concat([1, 2, 3].map((o) => C("m1-2", o)));
test("추천: 기록 없으면 관련 개념 6개(같은 학기 · 가까운 차례)", () => {
  const r = recommendCombo(CS[4], CS, new Map(), () => true);
  assert.equal(r.mode, "related");
  assert.equal(r.ids.length, 6);
  assert.equal(r.ids[0], "m1-1-05");
  assert.ok(r.ids.every((id) => id.startsWith("m1-1")));
});
test("추천: 기록 넉넉하면 약한 개념만(약한 순, 최대 10), 5개 미만이면 관련으로 채움", () => {
  const st = new Map([["m1-1-02", { n: 10, ok: 2 }], ["m1-1-08", { n: 10, ok: 4 }], ["m1-1-03", { n: 10, ok: 9 }], ["m1-1-09", { n: 10, ok: 10 }]]);
  const r = recommendCombo(CS[4], CS, st, () => true);
  assert.equal(r.mode, "weak");
  assert.deepEqual(r.ids.slice(0, 2), ["m1-1-02", "m1-1-08"]);
  assert.ok(r.ids.length >= 5 && r.ids.length <= 10);
  assert.match(r.why["m1-1-02"], /약함/);
});
test("추천: 열린 문항 없는 개념은 뺀다", () => {
  const r = recommendCombo(CS[0], CS, new Map(), (id) => id !== "m1-1-02");
  assert.ok(!r.ids.includes("m1-1-02"));
});
test("spreadPick: 개념마다 돌아가며 · 같은 틀 2개 먼저", () => {
  const A = [1, 2, 3, 4].map((i) => ({ id: `a${i}`, template_id: "TA" }));
  const B = [1, 2].map((i) => ({ id: `b${i}`, template_id: `TB${i}` }));
  const out = spreadPick([A, B], 5);
  assert.equal(out.length, 5);
  assert.deepEqual(out.slice(0, 4).map((x) => x.id[0]).join(""), "abab");
  assert.equal(new Set(out.map((x) => x.id)).size, 5);
});
test("안내 문장: 복습 켬 · 기록 있음이면 기준 설명이 들어간다", () => {
  const t = mixNotes({ n: 20, pct: [20, 20, 20, 20, 20], review: true, reviewN: 4, hasHistory: true, conceptsN: 3 }).join("\n");
  assert.match(t, /망각 곡선/); assert.match(t, /예전에 푼 문제 4개/); assert.match(t, /개념 3개/); assert.match(t, /90 %/);
  const t2 = mixNotes({ n: 10, pct: [20, 20, 20, 20, 20], review: false }).join("\n");
  assert.match(t2, /새 문제만|처음 보는 문제만/);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
