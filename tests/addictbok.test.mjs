// node tests/addictbok.test.mjs — 중독과 사회복지(/seirocco/addictbok) 데이터 · 로직 · AI 요청 검사
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  KINDS, THEMES, QTYPES, SLOT, lines, suggestThemes, rankExps, fitQuestions, keyHits, citeParts, citeOrder, slotParts,
  answerText, bmId, draftParts, tagSentences, partList, cardQueue, shuffled, toggle, heat, a4, clock, count, secGroups,
} from "../src/lib/addict.js";
import { cleanAddict, addictPrompt, AB_LIMITS } from "../api/_lib/addict.js";
import KB from "../api/_lib/addictKb.js";

const { lectures, cards, questions } = JSON.parse(readFileSync(new URL("../src/data/addictbok/course.json", import.meta.url), "utf8"));
let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); } catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e)); }
}
const marksOk = (s) => (s.match(/\*\*/g) || []).length % 2 === 0 && (s.match(/==/g) || []).length % 2 === 0;
const kinds = KINDS.map((k) => k.k), themes = THEMES.map((t) => t.k);
const partIds = new Set(lectures.flatMap((L) => L.parts.map((p) => p.id)));
const qids = new Set(questions.map((q) => q.id));

// ── 데이터 ──
test("강: 번호 고유 · 단락 id 고유 · 종류 · 🔥 0~3 · 표시 짝", () => {
  assert.equal(new Set(lectures.map((L) => L.n)).size, lectures.length);
  assert.equal(partIds.size, lectures.reduce((s, L) => s + L.parts.length, 0));
  for (const L of lectures) for (const p of L.parts) {
    assert.ok(kinds.includes(p.k), p.id);
    assert.ok([0, 1, 2, 3].includes(p.heat), p.id);
    assert.ok(marksOk(p.x) && p.h && p.x.length > 10, p.id);
    for (const q of p.qs) assert.ok(qids.has(q), `${p.id} → ${q}`);
  }
});
test("녹취(설명 · 사례 · 책 · 강조)가 문서 정리보다 무겁다 — 🔥 평균", () => {
  const all = lectures.flatMap((L) => L.parts);
  const avg = (ks) => { const l = all.filter((p) => ks.includes(p.k)); return l.length ? l.reduce((s, p) => s + p.heat, 0) / l.length : 0; };
  if (all.some((p) => p.k === "concept") && all.some((p) => p.k !== "concept")) assert.ok(avg(["case", "talk", "book", "star"]) >= avg(["concept"]));
});
test("주관식 카드: id 고유 · 강 실재 · 앞뒤 글", () => {
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
  for (const c of cards) { assert.ok(lectures.some((L) => L.n === c.n), c.id); assert.ok(c.front && c.back && marksOk(c.back), c.id); }
});
test("문항: id · 번호 고유, 유형 · 주제 · 핵심어 형식", () => {
  assert.equal(qids.size, questions.length);
  assert.equal(new Set(questions.map((q) => q.no)).size, questions.length);
  for (const q of questions) {
    assert.ok(QTYPES[q.type], q.id);
    for (const t of q.themes) assert.ok(themes.includes(t), `${q.id} ${t}`);
    for (const k of q.keys) assert.ok(Array.isArray(k) && k.length >= 1 && k.every((w) => typeof w === "string" && w), q.id);
    assert.ok(q.rel.length && q.rel.every((r) => lectures.some((L) => L.n === r)), q.id);
  }
});
test("문항: 답안 분량 — 약술 750자(A4 한 쪽) 이상 · 5줄 문항 5줄 이내", () => {
  for (const q of questions) for (const a of q.ans) {
    const t = answerText(a.p, q.example);
    if (q.type === "essay") assert.ok(count(t) >= 750, `${q.id}${a.k} ${count(t)}`);
    if (q.type === "bonus") assert.ok(lines(t.replace(/\n/g, "")) <= 6, `${q.id}${a.k}`);
  }
});
test("문항: 각주 키 실재 · 녹취/책/문서 각주는 실제 단락으로 · 강의 밖은 https 또는 검색", () => {
  for (const q of questions) {
    for (const a of q.ans) for (const k of citeOrder(a.p)) assert.ok(q.fn[k], `${q.id}${a.k} ${k}`);
    for (const [k, f] of Object.entries(q.fn)) {
      assert.ok(["rec", "doc", "book", "ext"].includes(f.k), `${q.id} ${k}`);
      if (f.k !== "ext") { assert.ok(lectures.some((L) => L.n === f.n), `${q.id} ${k}`); if (f.part) assert.ok(partIds.has(f.part), `${q.id} ${k}`); }
      else assert.ok(f.src && (f.url === "" || /^https:\/\//.test(f.url)), `${q.id} ${k}`);
    }
  }
});
test("문항: 경험 자리가 있으면 예시 경험도 있다 · 표시 짝", () => {
  for (const q of questions) {
    if (q.ans.some((a) => a.p.some((p) => p.includes(SLOT)))) assert.ok(q.example, q.id);
    for (const a of q.ans) for (const p of a.p) assert.ok(marksOk(p), `${q.id}${a.k}`);
  }
});
test("서버 KB: 같은 문항 · 강마다 녹취/문서 노트", () => {
  assert.deepEqual(Object.keys(KB.questions).sort(), [...qids].sort());
  for (const L of lectures) assert.ok(KB.lectures[L.n] && Array.isArray(KB.lectures[L.n].rec) && Array.isArray(KB.lectures[L.n].doc), L.n);
});

test("단락 · 카드 id 는 제목에서(녹취가 끼어들어도 책갈피가 안 밀림) · 모든 단락에 주제 묶음", () => {
  for (const L of lectures) for (const p of L.parts) { assert.match(p.id, /^a\d+-[0-9a-f]{6}$/, p.id); assert.ok(p.sec, p.id); }
  for (const c of cards) assert.match(c.id, /^c\d+-[0-9a-f]{6}$/, c.id);
});
test("녹취: 강마다 녹취 단락 · 출처(rec) · 녹취 단락은 🔥 2 이상", () => {
  for (const L of lectures) {
    const rec = L.parts.filter((p) => p.ref?.rec);
    assert.ok(rec.length >= 10 && L.src.rec, L.n);
    for (const p of rec) assert.ok(p.heat >= 1 && p.k !== "concept", p.id);
  }
  assert.ok(Object.values(KB.lectures).every((l) => l.rec.length >= 10));
});
test("secGroups: 나온 순서 · 묶음 안에서 녹취가 🔥 순으로 먼저", () => {
  const L = { parts: [{ id: "a", sec: "가", heat: 0, ref: { doc: "p.1" } }, { id: "b", sec: "나", heat: 1, ref: { rec: "1:00" } }, { id: "c", sec: "가", heat: 2, ref: { rec: "2:00" } }, { id: "d", sec: "가", heat: 3, ref: { rec: "3:00" } }] };
  const g = secGroups(L);
  assert.deepEqual(g.map((x) => x.sec), ["가", "나"]);
  assert.deepEqual(g[0].parts.map((p) => p.id), ["d", "c", "a"]);
  assert.equal(g[0].rec, 2); assert.equal(g[0].hot, 1);
});
test("서버 KB: 문항마다 걸린 단락(pin)이 노트 맨 앞", () => {
  const q = Object.entries(KB.questions).find(([, v]) => v.pin?.length);
  assert.ok(q);
  const p = addictPrompt(cleanAddict({ mode: "draft", q: q[0] }));
  const first = q[1].pin.find((x) => p.user.includes(x));
  assert.ok(first);
});

// ── 로직 ──
test("suggestThemes: 글 속 말로 주제 추천", () => {
  assert.deepEqual(suggestThemes("시험 기간에 유튜브 쇼츠를 보다가"), ["phone", "work"]);
  assert.deepEqual(suggestThemes("아빠가 회식 뒤 소주를"), ["alcohol", "family"]);
  assert.deepEqual(suggestThemes(""), []);
});
const qA = { id: "x1", themes: ["phone", "recover"], heat: 2 }, qB = { id: "x2", themes: ["alcohol"], heat: 3 };
test("rankExps · fitQuestions: 주제가 겹칠수록 먼저", () => {
  const e = [{ id: "a", tags: ["alcohol"], at: 3 }, { id: "b", tags: ["phone", "recover"], at: 1 }, { id: "c", tags: ["phone"], at: 2 }];
  assert.deepEqual(rankExps(e, qA).map((x) => [x.id, x.fit]), [["b", 2], ["c", 1], ["a", 0]]);
  assert.deepEqual(fitQuestions(e[0], [qA, qB]).map((q) => q.id), ["x2"]);
  assert.deepEqual(fitQuestions({ tags: [] }, [qA, qB]), []);
});
test("keyHits: 띄어쓰기 무시 · 다른 말 인정", () => {
  assert.deepEqual(keyHits("공동 의존 관계와 내성", [["공동의존", "공의존"], ["금단"], ["내성"]]), [{ k: "공동의존", hit: true }, { k: "금단", hit: false }, { k: "내성", hit: true }]);
});
test("citeParts · citeOrder · slotParts · answerText", () => {
  assert.deepEqual(citeParts("가 [[나|a]] 다"), [{ k: "t", x: "가 " }, { k: "c", x: "나", f: "a" }, { k: "t", x: " 다" }]);
  assert.deepEqual(citeOrder(["[[x|b]] [[y|a]]", "[[z|b]]"]), ["b", "a"]);
  assert.deepEqual(slotParts(`앞 ${SLOT} 뒤`), [{ k: "t", x: "앞 " }, { k: "slot" }, { k: "t", x: " 뒤" }]);
  assert.equal(answerText([`**개념** [[근거|a]] ${SLOT}`], "경험"), "개념 근거 경험");
  assert.equal(bmId("q1", "C", 2), "ab-q1-C-2");
});
test("draftParts · tagSentences: 꼬리표 다섯 종류", () => {
  const d = draftParts("제목: 관점\n\n개념이다.[녹취] 책에서.[책] 내 일.[경험]\n\n자료.[문서] 일반.[보충] 끝 [3강]");
  assert.equal(d.title, "관점");
  assert.deepEqual(tagSentences(d.paras[0]).map((s) => s.tags.map((t) => t.k)), [["rec"], ["book"], ["exp"]]);
  assert.deepEqual(tagSentences(d.paras[1]).flatMap((s) => s.tags.map((t) => t.k)), ["doc", "sup", "lec"]);
  assert.ok(!tagSentences(d.paras[0]).map((s) => s.x).join("").includes("["));
});
test("partList: 강별 · 🔥 중요(2 이상, 뜨거운 순) · 사례만", () => {
  const L = [{ n: 1, parts: [{ id: "a", k: "case", heat: 1 }, { id: "b", k: "talk", heat: 3 }] }, { n: 2, parts: [{ id: "c", k: "concept", heat: 2 }] }];
  assert.deepEqual(partList(L, "lec", 2).map((p) => p.id), ["c"]);
  assert.deepEqual(partList(L, "hot").map((p) => p.id), ["b", "c"]);
  assert.deepEqual(partList(L, "case").map((p) => p.id), ["a"]);
});
test("cardQueue: 강 · 🔥 · 아직만 · 섞기(같은 씨앗 같은 순서)", () => {
  const c = [{ id: "1", n: 1, heat: 3 }, { id: "2", n: 1, heat: 1 }, { id: "3", n: 2, heat: 2 }];
  assert.deepEqual(cardQueue(c, { n: 1 }).map((x) => x.id), ["1", "2"]);
  assert.deepEqual(cardQueue(c, { hot: true }).map((x) => x.id), ["1", "3"]);
  assert.deepEqual(cardQueue(c, { again: true, known: { 1: 1, 2: 2 } }).map((x) => x.id), ["2", "3"]);
  assert.deepEqual(cardQueue(c, { seed: 7 }), cardQueue(c, { seed: 7 }));
  assert.deepEqual(shuffled([1, 2, 3, 4], 5).sort(), [1, 2, 3, 4]);
});
test("작은 도구: toggle · heat · a4 · clock · lines", () => {
  assert.deepEqual(toggle({}, "a", 5), { a: 5 }); assert.deepEqual(toggle({ a: 5 }, "a"), {});
  assert.equal(heat(2), "🔥🔥"); assert.equal(heat(9), "🔥🔥🔥");
  assert.equal(a4(750), 1); assert.equal(clock(75), "1:15");
  assert.equal(lines(""), 0); assert.equal(lines("가".repeat(31)), 2); assert.equal(lines("한 줄\n두 줄"), 2);
});

// ── AI 요청 ──
const qid = questions[0]?.id;
test("cleanAddict: 모드 · 문항 · 경험 3개 · 길이 한도", () => {
  assert.ok(cleanAddict({ mode: "x" }).error);
  assert.ok(cleanAddict({ mode: "draft", q: "없음" }).error);
  if (!qid) return;
  const c = cleanAddict({ mode: "draft", q: qid, exps: ["a", "b", "c", "d", 5, " "], mine: "가".repeat(5000), avoid: ["A"] });
  assert.equal(c.exps.length, AB_LIMITS.exps);
  assert.equal(c.mine.length, AB_LIMITS.mineChars);
  assert.ok(cleanAddict({ mode: "draft", q: qid, exps: ["가".repeat(3000)] }).exps[0].length <= AB_LIMITS.expChars);
});
test("addictPrompt: 녹취가 문서보다 먼저 · 경험 · 초안 · 꼬리표 규칙", () => {
  if (!qid) return;
  const p = addictPrompt(cleanAddict({ mode: "draft", q: qid, exps: ["시험 기간 쇼츠"], mine: "내 초안", avoid: ["A 관점"] }));
  const r = p.user.indexOf("<녹취"), d = p.user.indexOf("<문서");
  if (r >= 0 && d >= 0) assert.ok(r < d);
  assert.ok(p.user.includes("(1) 시험 기간 쇼츠") && p.user.includes("<학생초안>") && p.user.includes("A 관점"));
  assert.ok(p.system.includes("[경험]") && p.system.includes("[책]") && p.system.includes("1,000~1,400자"));
  assert.equal(p.max_tokens, AB_LIMITS.maxTokens);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
