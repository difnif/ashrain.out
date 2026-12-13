// node tests/silcheon.test.mjs — 사회복지실천론 예상문제(src/lib/silcheon.js · src/data/silcheon/*.json) 검사
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { MODES, fileGroups, pick, shuffle, score, labelOf, PETS, CHEERS, OOPS, fillName, reaction, addResults, wrongRank, clearWrong, seeded, keyOf, calcRows, modelFor, glossFor } from "../src/lib/silcheon.js";

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/silcheon/${f}.json`, import.meta.url), "utf8"));
const SETS = { short: load("short"), infer: load("infer") };

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e)); }
}

for (const [kind, set] of Object.entries(SETS)) {
  test(`${kind}: 200문항 · 번호 1~200 · 빈 문제/정답 없음`, () => {
    assert.equal(set.items.length, 200);
    assert.deepEqual(set.items.map((x) => x.n), Array.from({ length: 200 }, (_, i) => i + 1));
    for (const x of set.items) { assert.ok(x.q.trim() && x.a.trim() && x.x.trim(), `#${x.n}`); assert.ok(x.src.length, `#${x.n} 자료`); }
  });
  test(`${kind}: 5회분 — 회차마다 40문항, 겹침 없음`, () => {
    assert.equal(set.rounds.length, 5);
    const seen = new Set();
    for (let r = 1; r <= 5; r++) {
      const l = pick(set.items, { mode: "round", round: r });
      assert.equal(l.length, 40, `${r}회`);
      l.forEach((x) => { assert.ok(!seen.has(x.n)); seen.add(x.n); });
    }
  });
  test(`${kind}: 랜덤 40 — 40개 · 중복 없음 · 같은 씨앗이면 같은 묶음`, () => {
    const a = pick(set.items, { mode: "rand", seed: 42 }), b = pick(set.items, { mode: "rand", seed: 42 }), c = pick(set.items, { mode: "rand", seed: 43 });
    assert.equal(a.length, 40); assert.equal(new Set(a.map((x) => x.n)).size, 40);
    assert.deepEqual(a.map((x) => x.n), b.map((x) => x.n));
    assert.notDeepEqual(a.map((x) => x.n), c.map((x) => x.n));
  });
  test(`${kind}: 파일별 — 모든 문항이 어느 파일엔가 속하고, 주차 순 정렬`, () => {
    const g = fileGroups(set.items);
    assert.ok(g.length >= 10);
    const covered = new Set(g.flatMap((x) => x.ns));
    assert.equal(covered.size, 200);
    for (const x of g) assert.equal(pick(set.items, { mode: "file", file: x.f }).length, x.ns.length);
    const weeks = g.map((x) => Number(/^(\d+)/.exec(x.f)?.[1] ?? 99));
    assert.deepEqual(weeks, [...weeks].sort((p, q) => p - q));
  });
}

test("모드 4가지 · 셔플은 원본을 바꾸지 않음 · 점수", () => {
  assert.deepEqual(MODES.map((m) => m.id), ["all", "round", "rand", "file"]);
  const src = [1, 2, 3, 4, 5]; shuffle(src, 7); assert.deepEqual(src, [1, 2, 3, 4, 5]);
  assert.deepEqual(score({ 1: "o", 2: "x", 3: "o" }), { ok: 2, done: 3, pct: 67 });
  assert.equal(labelOf("5_6_7주_전체 사회복지실천의 준거틀_rev4 (이론９가지_동영상 제작용）"), "5·6·7주 전체 사회복지실천의 준거틀");
  assert.equal(labelOf("15주_사례관리_대면용 rev"), "15주 사례관리");
  assert.equal(labelOf("(학생용) 부교재_2026-2-1 (1)"), "부교재");
});

test("동물 리액션 — 펫 97종 그림 있음 · 조사 맞춤 · 정답/오답 문구 구분", () => {
  assert.equal(PETS.length, 97);
  for (const a of PETS) assert.ok(existsSync(new URL(`../public/haeuso/pets/${a.id}-f.webp`, import.meta.url)), a.id);
  assert.equal(fillName("{A가} 정답이래요!", "웰시코기"), "웰시코기가 정답이래요!");
  assert.equal(fillName("{A가} 토닥토닥", "진돗개"), "진돗개가 토닥토닥");
  assert.equal(fillName("{A는} 신났어요", "알파카"), "알파카는 신났어요");
  assert.equal(fillName("{A랑} 하이파이브", "시바견"), "시바견이랑 하이파이브");
  const rnd = seeded(5);
  for (let i = 0; i < 200; i++) {
    const r = reaction(i % 2 === 0, rnd);
    assert.ok(!/[{}]/.test(r.text), r.text);
    assert.ok(r.img.startsWith("/haeuso/pets/"));
    assert.equal(/틀|아까|아깝|괜찮|다시|정답을 한 번 더/.test(r.text), !r.ok, r.text);
  }
  assert.ok(CHEERS.length >= 6 && OOPS.length >= 6);
});

test("오답 기록 — 푼 횟수 · 틀린 횟수 누적 · 오답률 순 · 지우기는 그 세트만", () => {
  const items = SETS.short.items;
  let st = addResults({}, "short", { 1: "o", 2: "x", 3: "x" }, 1);
  st = addResults(st, "short", { 1: "x", 2: "x", 3: "o" }, 2);
  st = addResults(st, "infer", { 5: "x" }, 3);
  assert.deepEqual(st["short:2"], { t: 2, w: 2, at: 2 });
  const r = wrongRank(st, "short", items).map((x) => [x.it.n, x.w, x.t]);
  assert.deepEqual(r, [[2, 2, 2], [1, 1, 2], [3, 1, 2]]);
  assert.equal(wrongRank(st, "infer", SETS.infer.items).length, 1);
  const c = clearWrong(st, "short");
  assert.equal(wrongRank(c, "short", items).length, 0);
  assert.equal(wrongRank(c, "infer", SETS.infer.items).length, 1);
});

const CT = load("content");
test("콘텐츠 — 13개 파일 모두 카드 2장 이상 · 파일 이름은 문항 자료 이름과 같음", () => {
  const names = new Set(SETS.short.items.flatMap((x) => x.src.map((s) => s.f)));
  assert.equal(CT.files.length, 13);
  for (const f of CT.files) { assert.ok(names.has(f), f); assert.ok(CT.cards.filter((c) => c.f === f).length >= 2, f); }
  for (const c of CT.cards) assert.ok(CT.files.includes(c.f), c.t);
});
test("콘텐츠 — 첫음절 암기: 굵게 할 글자가 낱말 안에 있고, 외우는 말(hook)의 한글과 차례대로 같음", () => {
  for (const c of CT.cards.filter((x) => x.type === "mnemo")) {
    for (const it of c.items) assert.ok(it.w.includes(keyOf(it)), `${c.t} · ${it.w}`);
    assert.equal(c.items.map(keyOf).join(""), c.hook.replace(/[^가-힣]/gu, ""), c.t);
  }
});
test("콘텐츠 — 카드 모양별 필수 칸", () => {
  const need = { mnemo: ["items", "hook"], tree: ["root", "kids"], flow: ["steps"], cycle: ["steps"], ladder: ["steps", "top", "bottom"],
    compare: ["cols", "rows"], case: ["who", "scenes", "hook", "links"], code: ["code", "parts"], calc: ["rows"],
    model: ["axis", "icon", "one", "who", "keys"] };
  for (const c of CT.cards) {
    assert.ok(need[c.type], `${c.t}: 모르는 모양 ${c.type}`);
    for (const k of need[c.type]) assert.ok(c[k] && (!Array.isArray(c[k]) || c[k].length), `${c.t}: ${k}`);
    if (c.type === "compare") for (const r of c.rows) assert.equal(r.length, c.cols.length + 1, `${c.t}: 칸 수`);
    if (c.type === "code") assert.equal(c.parts.map((p) => p.s).join(""), c.code, c.t);
  }
});
test("콘텐츠 — 카드 id 고유 · 스티커 이모지 · 모델 카드 12장(9 + 부교재 3)", () => {
  assert.equal(new Set(CT.cards.map((c) => c.id)).size, CT.cards.length);
  for (const c of CT.cards) assert.ok(c.e, c.t);
  const models = CT.cards.filter((c) => c.type === "model");
  assert.equal(models.length, 12);
  assert.equal(models.filter((c) => c.see).length, 9, "장민호 씨 적용은 강의안 9개 모델만");
});
test("콘텐츠 — 구조도 속 모델 이름은 모두 모델 카드로 이어진다(말풍선)", () => {
  const trees = CT.cards.filter((c) => c.type === "tree" && /9가지|9 \+ 3/u.test(c.t));
  assert.equal(trees.length, 2);
  for (const t of trees) for (const b of t.kids) for (const k of b.kids) assert.ok(modelFor(k.h, CT.cards), `${t.t} · ${k.h}`);
  assert.equal(modelFor("반억압 모델", CT.cards).t, "반억압적 실천모델");
  assert.equal(modelFor("생태체계적 접근", CT.cards).t, "생태체계 관점");
  assert.equal(modelFor("표적체계", CT.cards), null);
});
test("콘텐츠 — 말풍선 사전: 이어지는 카드가 있고 · 설명은 뜻 · 예 · 헷갈림 150~250자 · 카드 속에서 실제로 누를 낱말이 있다", () => {
  const texts = [];
  for (const c of CT.cards) {
    if (c.type === "tree") for (const b of c.kids) for (const k of b.kids || []) texts.push([c.id, k.h]);
    if (["flow", "cycle", "ladder"].includes(c.type)) for (const s of c.steps) texts.push([c.id, s.h]);
    if (c.type === "compare") for (const r of c.rows) texts.push([c.id, r[0]]);
    if (c.type === "mnemo") for (const it of c.items) texts.push([c.id, it.w]);
    if (c.type === "model") for (const k of c.keys) texts.push([c.id, k]);
  }
  const ids = new Set(CT.cards.map((c) => c.id));
  let taps = 0;
  for (const g of CT.gloss) {
    assert.ok(ids.has(g.id), g.k[0]);
    const len = [...g.m].length + [...g.ex].length + [...(g.cf || "")].length;
    assert.ok(len >= 150 && len <= 250, `${g.k[0]}: ${len}자`);
    const hits = texts.filter(([id, x]) => id !== g.id && glossFor(x, [g]));
    assert.ok(hits.length, `${g.k[0]}: 누를 곳이 없음`);
    taps += hits.length;
  }
  assert.ok(taps >= 40, `누를 수 있는 낱말 ${taps}개`);
});
test("콘텐츠 — GAS 계산 0.475 · TAS 14/20", () => {
  const g = CT.cards.find((c) => c.type === "calc");
  assert.equal(calcRows(g.rows).sum, 0.475);
  assert.equal(calcRows([{ w: 0.4, v: 0.5 }]).rows[0].p, 0.2);
  const tas = CT.cards.find((c) => c.t.startsWith("TAS"));
  const pts = tas.steps.filter((s) => /^\d$/.test(s.h)).map((s) => Number(s.h));
  assert.equal(pts.reduce((a, b) => a + b, 0), 14); assert.equal(pts.length * 4, 20);
});

const NARR = load("narr");
test("이야기치료 세트 — 40문항 이상 · 주제 5묶음 모두 채움 · 번호 1부터 · 문제/정답/해설/자료 있음 · 랜덤 40", () => {
  assert.ok(NARR.items.length >= 40, `${NARR.items.length}`);
  assert.equal(NARR.rounds.length, 5);
  assert.deepEqual(NARR.items.map((x) => x.n), NARR.items.map((_, i) => i + 1));
  for (let r = 1; r <= 5; r++) assert.ok(pick(NARR.items, { mode: "round", round: r }).length >= 5, `${r}묶음`);
  for (const x of NARR.items) { assert.ok(x.q && x.a && x.x && x.src.length, `#${x.n}`); }
  const fromOld = NARR.items.filter((x) => x.from).length;
  assert.ok(fromOld >= 10 && NARR.items.length - fromOld >= 25, `기존 ${fromOld} · 새 ${NARR.items.length - fromOld}`);
  const r40 = pick(NARR.items, { mode: "rand", seed: 9 });
  assert.equal(r40.length, 40); assert.equal(new Set(r40.map((x) => x.n)).size, 40);
  assert.equal(new Set(fileGroups(NARR.items).flatMap((g) => g.ns)).size, NARR.items.length);
});
test("콘텐츠 — 파일 키(주소용) 13개 · 파일과 짝", () => {
  assert.equal(CT.keys.length, CT.files.length);
  assert.equal(new Set(CT.keys).size, CT.keys.length);
  for (const k of CT.keys) assert.match(k, /^[a-z0-9]+$/);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
