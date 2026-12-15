// node tests/av-grade.test.mjs — 시청각 학습 유형별 문제 세트의 학년 묶음 · 교과서 단원 차례(lib/unitorder.js · lib/av.js) 시험. 실패 시 exit 1.
// ① 단원 차례표(UNIT_SEQ)가 주차별 기초 다지기 104회차에 단원이 처음 나오는 차례와 같다(회차 목록이 바뀌면 여기서 알려 준다).
// ② 모든 항목의 주요 단원이 차례표에 있다(없으면 AFTER 로 자리를 정해 둔 단원만) · 학년 key 는 주요 단원의 학년.
// ③ 목록은 단원 차례(같은 단원은 등록 차례) · 학년마다 이어 붙이면 전체 · 학교급 목록도 같은 차례 · 이어 재생 다음 줄도 이 차례.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { UNIT_SEQ, unitRank, gkOfUnit } from "../src/lib/unitorder.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let n = 0, failed = 0;
async function test(name, fn) {
  n++;
  try { await fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.stack?.split("\n").slice(0, 3).join("\n   ") || e.message}`); }
}
const G = ["e1", "e2", "e3", "e4", "e5", "e6", "m1", "m2", "m3", "h1", "h2", "h3"];

await test("단원 차례표 = 주차별 회차에 그 학년 단원이 처음 나오는 차례(12학년)", () => {
  const seq = [];
  for (const gk of G) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, "public/av-weeks", gk, "index.json"), "utf8"));
    for (const s of j.sessions) for (const u of s.units || [s.unit]) if (u && u.startsWith(`${gk}-`) && !seq.includes(u)) seq.push(u);
  }
  assert.deepEqual(UNIT_SEQ, seq);
  assert.equal(new Set(UNIT_SEQ).size, UNIT_SEQ.length);
  for (let i = 1; i < UNIT_SEQ.length; i++) assert.ok(G.indexOf(gkOfUnit(UNIT_SEQ[i - 1])) <= G.indexOf(gkOfUnit(UNIT_SEQ[i])), `${UNIT_SEQ[i]} 학년 차례`);
});

await test("표에 없는 단원: 정해 둔 단원 바로 뒤 · 모르면 그 학기 끝 · 학기도 모르면 맨 끝 · 학년 key", () => {
  assert.ok(unitRank("e3-2:그림그래프") > unitRank("e3-2:자료의 정리") && unitRank("e3-2:그림그래프") < unitRank("e4-1:큰 수"));
  assert.ok(unitRank("e5-2:다각형") > unitRank("e5-2:합동과 대칭") && unitRank("e5-2:다각형") < unitRank("e5-2:소수의 곱셈"));
  assert.ok(unitRank("e3-1:없는 단원") > unitRank("e3-1:분수와 소수") && unitRank("e3-1:없는 단원") < unitRank("e3-2:곱셈"));
  assert.equal(unitRank("x"), 1e6);
  assert.deepEqual(["e3-1:덧셈과 뺄셈", "m1-2:평면도형", "h3-3:벡터", "x"].map(gkOfUnit), ["e3", "m1", "h3", null]);
});

const m = await import("../src/lib/av.js");
const sol = m.avOfCat("sol"), keys = sol.map((x) => x.key);

await test("모든 항목: 주요 단원이 차례표에 있거나 자리를 정해 둔 단원 · 학년 key = 주요 단원의 학년", () => {
  for (const x of sol) {
    assert.ok(UNIT_SEQ.includes(x.unit) || ["e3-2:그림그래프", "e5-2:다각형"].includes(x.unit), `${x.key} 단원 ${x.unit}`);
    assert.equal(x.gk, gkOfUnit(x.unit), x.key);
  }
});

await test("차례: 단원 차례 · 같은 단원은 등록 차례 · 학년마다 이어 붙이면 전체 · 학교급 목록도 같은 차례 · 이어 재생도 이 차례", () => {
  for (let i = 1; i < sol.length; i++) assert.ok(unitRank(sol[i - 1].unit) <= unitRank(sol[i].unit), `${sol[i - 1].key} → ${sol[i].key}`);
  assert.deepEqual(G.flatMap((g) => m.avOfGrade(g).map((x) => x.key)), keys);
  for (const lv of m.AV_LEVELS) assert.deepEqual(m.avOfLevel(lv).map((x) => x.key), keys.filter((k) => m.avItem(k).level === lv));
  for (const g of G) for (const x of m.avOfGrade(g)) assert.equal(x.gk, g);
  for (const lv of m.AV_LEVELS) {
    const L = m.avOfLevel(lv);
    L.forEach((x, i) => assert.equal(m.avNext(x.key).key, L[(i + 1) % L.length].key, `${x.key} 다음`));
  }
  // 단원 머리(학생앱): 같은 단원 줄은 이어져 있다(한 단원이 두 곳에 나뉘지 않음)
  for (const g of G) {
    const us = m.avOfGrade(g).map((x) => x.unit).filter((u, i, a) => u !== a[i - 1]);
    assert.equal(new Set(us).size, us.length, `${g} 단원이 흩어짐`);
  }
});

await test("학년마다 문항 수 · 예: 초3은 덧셈과 뺄셈 → 나눗셈 → 분수와 소수 → 곱셈(2학기) → 분수 → 들이와 무게 → 그림그래프", () => {
  assert.deepEqual(G.map((g) => m.avOfGrade(g).length), [2, 12, 26, 17, 28, 11, 69, 35, 7, 16, 10, 8]);
  const u3 = m.avOfGrade("e3").map((x) => x.unit).filter((u, i, a) => u !== a[i - 1]);
  assert.deepEqual(u3, ["e3-1:덧셈과 뺄셈", "e3-1:나눗셈", "e3-1:분수와 소수", "e3-2:곱셈", "e3-2:분수", "e3-2:들이와 무게", "e3-2:그림그래프"]);
  assert.equal(m.avItem("w-e3-07a").gk, "e3", "회차 항목도 학년 key");
  assert.equal(m.avItem("e-ten.3").gk, m.avItem("e-ten").gk, "유형 항목도 그 단원의 학년");
});

console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
