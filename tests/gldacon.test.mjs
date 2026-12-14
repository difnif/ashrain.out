// node tests/gldacon.test.mjs — 글다콘(/seirocco/gldacon) 데이터 · 버튼 흐름 · AI 요청 검사
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plan, inlineParts, parseAi, countTags, toggleBm, groupBookmarks, bundlesHash, topicGroups, shuffled, lecLabel, SECTIONS } from "../src/lib/gldacon.js";
import { cleanInput, buildPrompt, rateCheck, sameSite, GLD_LIMITS, GLD_MODEL } from "../api/_lib/gldacon.js";
import KB from "../api/_lib/gldaconKb.js";

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/gldacon/${f}.json`, import.meta.url), "utf8"));
const { lectures, topics } = load("topics");
const { cards } = load("recall");
const byId = Object.fromEntries(topics.map((t) => [t.id, t]));

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e)); }
}
const marksOk = (s) => (s.match(/\*\*/g) || []).length % 2 === 0 && (s.match(/==/g) || []).length % 2 === 0;

test("강 13개 · 번호 1~13", () => {
  assert.deepEqual(lectures.map((x) => x.n), Array.from({ length: 13 }, (_, i) => i + 1));
  for (const L of lectures) assert.ok(L.t.trim());
});
test("주제 id 중복 없음 · 강 번호 정상 · 질문 있음", () => {
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
  for (const t of topics) { assert.ok(t.l >= 1 && t.l <= 13, t.id); assert.ok(t.q.trim() && t.t.trim(), t.id); }
});
test("배경 단락: id 고유 · 강 출처(0=보충 · 1~13) · 주제마다 8단락 이상", () => {
  const ids = topics.flatMap((t) => t.bg.map((b) => b.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const t of topics) {
    assert.ok(t.bg.length >= 8, `${t.id} ${t.bg.length}`);
    for (const b of t.bg) { assert.ok(b.lec === 0 || (b.lec >= 1 && b.lec <= 13), b.id); assert.ok(b.x.length > 20, b.id); }
  }
});
test("배경은 강의 출처가 다수(전체) · 주제마다 강의 단락 3개 이상", () => {
  const all = topics.flatMap((t) => t.bg);
  assert.ok(all.filter((b) => b.lec).length * 2 > all.length);
  for (const t of topics) assert.ok(t.bg.filter((b) => b.lec).length >= 3, t.id);
});
test("쟁점 · 입장 · 사다리 구조", () => {
  for (const t of topics) {
    assert.ok(t.issues.length >= 3, t.id);
    assert.ok(t.stances.length >= 2, t.id);
    const keys = t.stances.map((s) => s.k);
    assert.equal(new Set(keys).size, keys.length, t.id);
    for (const s of t.stances) assert.ok(s.pts.length >= 2 && s.tone && s.line, `${t.id} ${s.k}`);
    assert.ok(t.ladders.length >= 1, t.id);
    for (const ld of t.ladders) {
      assert.ok(keys.includes(ld.from) && keys.includes(ld.to) && ld.from !== ld.to, `${t.id} ${ld.from}->${ld.to}`);
      assert.ok(ld.steps.length >= 2 && ld.steps.length <= 4, t.id);
      for (const s of ld.steps) assert.ok(s.q && s.a && s.gain, t.id);
      assert.ok(ld.accept && ld.turn && ld.premise && ld.short, t.id);
    }
  }
});
test("연결 강(rel)은 다른 강 번호", () => {
  for (const t of topics) for (const r of t.rel) assert.ok(r >= 1 && r <= 13 && r !== t.l, `${t.id} ${r}`);
});
test("굵게 · 형광펜 표시 짝이 맞음", () => {
  for (const t of topics) {
    for (const s of [...t.bg.map((b) => b.x), ...t.stances.flatMap((s) => s.pts), ...t.ladders.map((l) => l.turn)]) assert.ok(marksOk(s), `${t.id}: ${s.slice(0, 30)}`);
    if (t.mine) for (const s of [t.mine.claim, ...t.mine.pts, ...(t.mine.add || []), ...(t.mine.weak || [])]) assert.ok(marksOk(s), t.id);
  }
});
test("내 주장 뼈대: 주장 · 근거 · 보강 · 약점", () => {
  const mine = topics.filter((t) => t.mine);
  assert.ok(mine.length >= 5);
  for (const t of mine) assert.ok(t.mine.claim && t.mine.pts.length && t.mine.add.length && t.mine.weak.length, t.id);
});
test("상기 카드: id 고유 · 주제/입장 실재 · 주제마다 4장 이상", () => {
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
  for (const c of cards) {
    const t = byId[c.topic];
    assert.ok(t, c.id);
    assert.ok(t.stances.some((s) => s.k === c.stance), c.id);
    assert.ok(c.fact && c.why, c.id);
  }
  for (const t of topics) assert.ok(cards.filter((c) => c.topic === t.id).length >= 4, t.id);
});
test("서버 지식(KB)이 화면 데이터와 같은 주제 · 13강 노트 전부", () => {
  assert.deepEqual(Object.keys(KB.topics).sort(), topics.map((t) => t.id).sort());
  for (let i = 1; i <= 13; i++) assert.ok(KB.lectures[i]?.pts.length >= 10, `${i}강`);
  for (const t of Object.values(KB.topics)) for (const x of t.issues) assert.equal(typeof x, "string");
});

// ── 버튼 흐름 ──
const agreed = { status: "agreed", hash: "h1" };
test("help: 동의한 최신 정리가 있으면 바로 보충, 아니면 정리 먼저", () => {
  assert.deepEqual(plan("help", agreed, "h1"), { run: "help", reask: false, pending: null });
  assert.deepEqual(plan("help", agreed, "h2"), { run: "summary", reask: false, pending: "help" });
  assert.deepEqual(plan("help", null, "h1"), { run: "summary", reask: false, pending: "help" });
  assert.deepEqual(plan("help", { status: "draft", hash: "h1" }, "h1"), { run: "summary", reask: false, pending: "help" });
});
test("fight: 정리가 있어도 다시 동의를 묻고, 없으면 정리 먼저", () => {
  assert.deepEqual(plan("fight", agreed, "h1"), { run: null, reask: true, pending: "fight" });
  assert.deepEqual(plan("fight", null, "h1"), { run: "summary", reask: false, pending: "fight" });
});
test("summary: 언제나 새로 정리", () => {
  assert.deepEqual(plan("summary", agreed, "h1"), { run: "summary", reask: false, pending: null });
});
test("꾸러미 해시는 앞뒤 공백 무시 · 순서 반영", () => {
  assert.equal(bundlesHash([{ text: " a " }, { text: "b" }]), bundlesHash([{ text: "a" }, { text: "b " }]));
  assert.notEqual(bundlesHash([{ text: "a" }, { text: "b" }]), bundlesHash([{ text: "b" }, { text: "a" }]));
});

// ── AI 답 해석 ──
test("inlineParts: 강 · 보충 · 꾸러미 · 굵게 꼬리표", () => {
  const p = inlineParts("근거 **핵심** [6강] 그리고 [보충] (꾸러미 1, 3)");
  assert.deepEqual(p.map((x) => x.k), ["t", "b", "t", "lec", "t", "sup", "t", "bun"]);
  assert.equal(p.find((x) => x.k === "lec").x, "6강");
});
test("parseAi: 소제목 · 번호 · 항목 · 문단", () => {
  assert.deepEqual(parseAi("## 한 줄 주장\n1. 첫째\n- 항목\n\n그냥 문장").map((x) => x.k), ["h", "ol", "li", "p"]);
});
test("countTags", () => assert.deepEqual(countTags("a [1강] b [12강] c [보충]"), { lec: 2, sup: 1 }));

// ── 책갈피 · 묶음 ──
test("책갈피 토글 · 주제별 묶기", () => {
  const t = topics[0];
  let bm = toggleBm({}, t.bg[1].id, 2);
  bm = toggleBm(bm, t.bg[0].id, 1);
  const g = groupBookmarks(bm, topics);
  assert.equal(g.length, 1);
  assert.equal(g[0].topic.id, t.id);
  assert.deepEqual(toggleBm(bm, t.bg[0].id), { [t.bg[1].id]: 2 });
});
test("topicGroups · shuffled(같은 씨앗 같은 순서) · lecLabel · 섹션 5개", () => {
  assert.equal(topicGroups(topics).reduce((s, g) => s + g.list.length, 0), topics.length);
  const a = Array.from({ length: 20 }, (_, i) => i);
  assert.deepEqual(shuffled(a, 7), shuffled(a, 7));
  assert.deepEqual(shuffled(a, 7).slice().sort((x, y) => x - y), a);
  assert.equal(lecLabel(3), "03강");
  assert.equal(SECTIONS.length, 5);
});

// ── API 입력 · 한도 ──
const tid = topics[0].id;
test("cleanInput: 모드 · 주제 · 꾸러미 · 정리 필수", () => {
  assert.ok(cleanInput({ mode: "x", topic: tid, bundles: ["a"] }).error);
  assert.ok(cleanInput({ mode: "summary", topic: "nope", bundles: ["a"] }).error);
  assert.ok(cleanInput({ mode: "summary", topic: tid, bundles: [] }).error);
  assert.ok(cleanInput({ mode: "help", topic: tid, bundles: ["a"] }).error);
  assert.ok(!cleanInput({ mode: "help", topic: tid, bundles: ["a"], summary: "s" }).error);
  assert.ok(!cleanInput({ mode: "summary", topic: tid, bundles: ["a"] }).error);
});
test("cleanInput: 꾸러미 개수 · 길이 한도", () => {
  assert.ok(cleanInput({ mode: "summary", topic: tid, bundles: Array(GLD_LIMITS.bundles + 1).fill("a") }).error);
  const long = Array(15).fill("가".repeat(GLD_LIMITS.bundleChars));
  assert.ok(cleanInput({ mode: "summary", topic: tid, bundles: long }).error);
  const one = cleanInput({ mode: "summary", topic: tid, bundles: ["가".repeat(900)] });
  assert.equal(one.bundles[0].length, GLD_LIMITS.bundleChars);
});
test("buildPrompt: 이 강 노트가 먼저 · 모드별 토큰 한도 · 정리 포함", () => {
  const c = cleanInput({ mode: "fight", topic: tid, bundles: ["주장 하나"], summary: "정리" });
  const p = buildPrompt(c);
  const own = p.user.indexOf('우선="1"'), rel = p.user.indexOf('우선="2"');
  assert.ok(own >= 0 && (rel === -1 || own < rel));
  assert.ok(p.user.includes("(꾸러미 1) 주장 하나") && p.user.includes("<동의한정리>"));
  assert.equal(p.max_tokens, GLD_LIMITS.maxTokens.fight);
  assert.ok(p.system.includes("[보충]"));
  assert.equal(GLD_MODEL, "claude-opus-5-5");
});
test("rateCheck: 10분 한도 넘으면 막힘", () => {
  const ip = "test-ip-" + Math.random();
  for (let i = 0; i < GLD_LIMITS.perIp10m; i++) assert.equal(rateCheck(ip, 1000 + i), null);
  assert.ok(rateCheck(ip, 2000));
  assert.equal(rateCheck(ip, 1000 + 601e3), null);
});
test("sameSite: 우리 주소만 허용", () => {
  assert.ok(sameSite({ headers: { origin: "https://www.ashrainout.com" } }));
  assert.ok(!sameSite({ headers: { origin: "https://evil.example.com" } }));
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
