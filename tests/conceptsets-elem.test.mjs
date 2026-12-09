// 컨셉 문제 초등부(elem) — 세트 자료 · 답 판정 노드 테스트.  node tests/conceptsets-elem.test.mjs
//   세트 = 수업 프린트 한 장(printav/cbuild.py — 시청각 해설 꼴 문항 av), 27세트 1394문항.
//   ① index · 세트 파일 · 묶음 ② 문항 꼴(수준 · 답 꼴 · 해설 문항 · 단계) ③ 답 판정(정답 · 오답 · 칸 여럿 · 스스로 확인)
//   ④ 학생 이름이 자료에 없고 이름 자리(＿＿)는 보는 사람 이름으로 채워진다.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { judge, rawOf, isAvSet, catInfo, normTxt, PART_SEP } from "../src/lib/conceptsets.js";
import { personalizeDeep } from "../src/lib/viewer.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "public/concept-sets/elem");
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok  " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n      " + (e && e.stack || e).toString().split("\n").slice(0, 4).join("\n      ")); }
}
const IDX = JSON.parse(fs.readFileSync(path.join(DIR, "index.json"), "utf8"));
const CAT = IDX.categories[0];
const SETS = CAT.sets.map((s) => JSON.parse(fs.readFileSync(path.join(DIR, `${String(s.no).padStart(2, "0")}.json`), "utf8")));
const KINDS = new Set(["opt", "int", "txt", "multi", "open", "frac"]);

test("index: 범주 elem(초등부 · 시청각 해설 꼴) · 27세트 1394문항 · 묶음이 세트를 한 번씩 · 세트 파일과 머리 정보가 같다", () => {
  assert.equal(CAT.id, "elem");
  assert.ok(catInfo("elem")?.av, "CATEGORIES 에 초등부(av)");
  assert.equal(CAT.sets.length, 27);
  assert.equal(CAT.sets.reduce((a, s) => a + s.n, 0), 1394);
  const inG = CAT.groups.flatMap((g) => g.sets);
  assert.deepEqual([...inG].sort((a, b) => a - b), CAT.sets.map((s) => s.no));
  for (const [i, s] of CAT.sets.entries()) {
    const S = SETS[i];
    assert.ok(isAvSet(S), `${s.no} fmt av`);
    assert.equal(S.no, s.no); assert.equal(S.key, s.key); assert.equal(S.code, s.code); assert.equal(S.items.length, s.n);
    assert.match(s.code, /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/);
    assert.deepEqual(Object.keys(S.stages), Object.keys(s.stage));
    for (const l of ["하", "중", "상"]) assert.equal(S.items.filter((it) => it.lv === l).length, s.lv[l], `${s.no} ${l} 수`);
  }
});

test("문항: id · 번호 1 ~ n · 프린트 번호(lab) · 수준 · 답 꼴 · 해설 문항(발문 · 방침 · 판서 · 답) · 단계가 세트의 단계", () => {
  for (const S of SETS) {
    assert.equal(new Set(S.items.map((it) => it.id)).size, S.items.length, `${S.no} id 겹침`);
    S.items.forEach((it, i) => {
      const w = `${S.no}-${it.lab}`;
      assert.equal(it.no, i + 1, w);
      assert.ok(it.lab && ["하", "중", "상"].includes(it.lv), w);
      assert.ok(KINDS.has(it.a?.k), `${w} 답 꼴 ${it.a?.k}`);
      if (it.a.k === "opt") assert.ok(it.a.o.length >= 2 && it.a.o.some((o) => o.m === it.a.v), w);
      if (it.a.k === "multi") assert.ok(it.a.parts.length >= 2 && it.a.parts.every((p) => KINDS.has(p.k) && p.k !== "multi" && p.l), w);
      const av = it.av;
      assert.ok(av.q && av.plan && av.ans && av.lines.length >= 1 && av.lines.every((l) => l.s), `${w} 해설 문항`);
      assert.ok(String(av.st) in S.stages, `${w} 단계 ${av.st}`);
      assert.equal(String(av.lab), it.lab, w);
      if (av.fig) assert.ok(av.fig.kind === "dsl" && av.fig.els.length && av.fig.must === 1, `${w} 그림`);
    });
  }
});

test("답 판정: 정답(쓰는 꼴 rawOf)은 맞고 · 다른 답은 틀리고 · 칸 여럿은 칸마다 · 스스로 확인(open)은 self", () => {
  let n = 0;
  for (const S of SETS) for (const it of S.items) {
    const w = `${S.no}-${it.lab}`;
    if (it.a.k === "open") { const r = judge(it, ""); assert.ok(r.self && r.ok === null, w); continue; }
    const raw = rawOf(it);
    const r = judge(it, raw);
    if (it.a.k === "multi" && it.a.parts.every((p) => p.k === "open")) { assert.ok(r.self, w); continue; }
    assert.equal(r.ok, true, `${w} 정답 ${raw} → ${JSON.stringify(r)}`);
    n++;
    if (it.a.k === "opt") assert.equal(judge(it, it.a.o.find((o) => o.m !== it.a.v).m).ok, false, `${w} 다른 보기`);
    if (it.a.k === "int") assert.equal(judge(it, String(it.a.v + 1)).ok, false, `${w} 다른 수`);
    if (it.a.k === "multi") {
      const parts = raw.split(PART_SEP);
      const k = it.a.parts.findIndex((p) => p.k === "int");
      if (k >= 0) { parts[k] = String(it.a.parts[k].v + 1); assert.equal(judge(it, parts.join(PART_SEP)).ok, false, `${w} 한 칸 틀림`); }
    }
  }
  assert.ok(n > 450, `채점하는 문항 ${n}`);
});

test("답 판정 — 분수(frac): 값이 같으면 정답 · low(약분 연습)는 기약분수만 정답 · 약분 연습 세트의 분수 칸은 모두 low", () => {
  assert.equal(judge({ a: { k: "frac", n: 3, d: 4 } }, "6/8").ok, true);
  assert.equal(judge({ a: { k: "frac", n: 3, d: 4, low: 1 } }, "6/8").ok, false);
  assert.equal(judge({ a: { k: "frac", n: 3, d: 4, low: 1 } }, "3/4").ok, true);
  let n = 0;
  for (const S of SETS.filter((S) => S.short.startsWith("약분"))) for (const it of S.items) {
    const fr = it.a.k === "frac" ? [it.a] : (it.a.parts || []).filter((p) => p.k === "frac");
    for (const p of fr) { assert.ok(p.low, `${S.no}-${it.lab} low`); n++; }
    if (it.a.k === "frac") assert.equal(judge(it, `${it.a.n * 2}/${it.a.d * 2}`).ok, false, `${S.no}-${it.lab} 약분 안 한 답`);
  }
  assert.ok(n >= 200, `약분 연습 분수 칸 ${n}`);
});

test("답 판정 세부: 보기는 「③ · 3 · 3번」 · 단위는 빼도 · 글 답은 빈칸 · 쉼표 무시 · 차례가 있는 두 답 · 「2씩 작아집니다」는 「2」로 받지 않음", () => {
  const opt = { a: { k: "opt", v: "③", o: [{ m: "①" }, { m: "②" }, { m: "③" }] } };
  for (const s of ["③", "3", "3번"]) assert.equal(judge(opt, s).ok, true, s);
  assert.equal(judge({ a: { k: "int", v: 26, u: "개" } }, "26개").ok, true);
  assert.equal(judge({ a: { k: "txt", v: ["2 L 150 mL"], x: 1 } }, "2L150mL").ok, true);
  assert.equal(judge({ a: { k: "txt", v: ["실선, 점선"], x: 1 } }, "점선, 실선").ok, false);
  assert.equal(judge({ a: { k: "txt", v: ["2씩 작아집니다"], x: 1 } }, "2").ok, false);
  assert.equal(judge({ a: { k: "txt", v: ["5명"] } }, "5").ok, true);
  assert.equal(normTxt(" 파란 색. "), "파란색");
  const multi = { a: { k: "multi", parts: [{ l: "(1)", k: "int", v: 8 }, { l: "(2)", k: "open" }] } };
  assert.equal(judge(multi, "8").ok, true, "그리기 칸은 빼고 채점");
  assert.equal(judge(multi, "").ok, null, "빈칸");
});

test("이름: 자료에 학생 이름이 없고, 이름 자리(＿＿)는 보는 사람 이름(받침에 맞춘 조사)으로", () => {
  const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  for (const nm of ["안지후", "지후", "홍수아", "박러비", "권도예", "김세은", "김려원", "김태연", "김소현"]) assert.ok(!all.includes(nm), nm);
  const S = SETS[0];
  const slots = S.items.filter((it) => JSON.stringify(it).includes("＿＿"));
  assert.ok(slots.length >= 5, `이름 자리 문항 ${slots.length}`);
  const P = personalizeDeep(S, "세은");
  assert.ok(!JSON.stringify(P).includes("＿＿"));
  const it = P.items.find((x) => x.id === slots[0].id);
  assert.ok(/세은이(가|는|를|네)|세은(이|아)/.test(JSON.stringify(it)), "받침 있는 이름 → 「세은이가」");
  const H = personalizeDeep(S, "하나");
  assert.ok(/하나(가|는|를|네)/.test(JSON.stringify(H.items.find((x) => x.id === slots[0].id))), "받침 없는 이름 → 「하나가」");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
