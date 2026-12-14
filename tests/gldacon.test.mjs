// node tests/gldacon.test.mjs — 글다콘(/seirocco/gldacon) 데이터 · 버튼 흐름 · AI 요청 검사
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plan, inlineParts, parseAi, countTags, toggleBm, groupBookmarks, bundlesHash, topicGroups, shuffled, lecLabel, SECTIONS,
  jbParts, jbOrder, jbBmId, jbPlain, a4Pages, draftParts, tagSentences, splitBundles, docxText, xmlToText } from "../src/lib/gldacon.js";
import { cleanInput, buildPrompt, rateCheck, sameSite, GLD_LIMITS, GLD_MODEL } from "../api/_lib/gldacon.js";
import KB from "../api/_lib/gldaconKb.js";

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/gldacon/${f}.json`, import.meta.url), "utf8"));
const { lectures, topics } = load("topics");
const { cards } = load("recall");
const { items: jokbo } = load("jokbo");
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

// ── 족보 ──
test("족보: 문항 id · 번호 고유, 문항마다 A · B · C 세 안", () => {
  assert.equal(jokbo.length, 19);
  assert.deepEqual(jokbo.map((q) => q.n), Array.from({ length: 19 }, (_, i) => i + 1));
  assert.deepEqual(jokbo.filter((q) => q.imp).map((q) => q.n), [1, 3, 8, 10, 11]);
  assert.equal(new Set(jokbo.map((q) => q.id)).size, jokbo.length);
  assert.equal(new Set(jokbo.map((q) => q.n)).size, jokbo.length);
  for (const q of jokbo) assert.deepEqual(q.ans.map((a) => a.k), ["A", "B", "C"], q.id);
});
test("족보: 안마다 800자 이상(손글씨 A4 한 쪽 ≈ 750자 이상) · 단락 4개 이상", () => {
  for (const q of jokbo) for (const a of q.ans) {
    assert.ok(jbPlain(a.p).length >= 800, `${q.id}${a.k} ${jbPlain(a.p).length}`);
    assert.ok(a.p.length >= 4, `${q.id}${a.k}`);
    assert.ok(a4Pages(jbPlain(a.p).length) >= 1);
  }
});
test("족보: 각주 키가 모두 있고, 강의 근거 · 강의 밖 근거가 섞여 있음", () => {
  for (const q of jokbo) {
    for (const a of q.ans) {
      const ord = jbOrder(a.p);
      for (const k of ord) assert.ok(q.fn[k], `${q.id}${a.k} ${k}`);
      assert.ok(ord.some((k) => q.fn[k].k === "lec"), `${q.id}${a.k} 강의 근거 없음`);
    }
    assert.ok(Object.values(q.fn).some((f) => f.k === "ext"), `${q.id} 강의 밖 근거 없음`);
  }
});
test("족보: 강의 각주는 실제 주제 · 단락으로 이동, 강 번호 1~13", () => {
  const byId2 = Object.fromEntries(topics.map((t) => [t.id, t]));
  for (const q of jokbo) for (const [k, f] of Object.entries(q.fn)) {
    if (f.k === "lec") assert.ok(f.n >= 1 && f.n <= 13, `${q.id} ${k}`);
    if (f.topic) { assert.ok(byId2[f.topic], `${q.id} ${k}`); assert.ok(f.bg >= -1 && f.bg < byId2[f.topic].bg.length, `${q.id} ${k}`); }
    if (f.k === "ext") assert.ok(f.src && (f.url === "" || /^https:\/\//.test(f.url)), `${q.id} ${k}`);
  }
});
test("족보: 굵게 · 형광펜 짝 · [[ ]] 형식", () => {
  for (const q of jokbo) for (const a of q.ans) for (const p of a.p) {
    assert.ok(marksOk(p), `${q.id}${a.k}`);
    assert.ok(!jbParts(p).some((x) => x.k === "t" && /\[\[|\]\]/.test(x.x)), `${q.id}${a.k}`);
  }
});
test("족보: 서버 KB 에 같은 문항", () => {
  assert.deepEqual(Object.keys(KB.jokbo).sort(), jokbo.map((q) => q.id).sort());
});
test("jbParts · jbOrder · jbBmId", () => {
  assert.deepEqual(jbParts("가 [[나|x]] 다 [[라|y2]]"), [{ k: "t", x: "가 " }, { k: "c", x: "나", f: "x" }, { k: "t", x: " 다 " }, { k: "c", x: "라", f: "y2" }]);
  assert.deepEqual(jbOrder(["[[a|q]] [[b|w]]", "[[c|q]] [[d|e]]"]), ["q", "w", "e"]);
  assert.equal(jbBmId("j01", "B", 2), "jb-j01-B-2");
  assert.equal(jbPlain(["**가**[[나|x]]"]), "가나");
});
test("draftParts · tagSentences: 제목 · 단락 · 꼬리표", () => {
  const d = draftParts("제목: 관점 하나\n\n첫 단락이다. 근거다.[3강]\n이어짐\n\n둘째 [코퍼스] 끝 [보충]");
  assert.equal(d.title, "관점 하나");
  assert.equal(d.paras.length, 2);
  const s = tagSentences(d.paras[0]);
  assert.deepEqual(s.map((x) => x.tags.map((t) => t.k)), [[], ["lec"], []]);
  assert.equal(s[1].tags[0].n, 3);
  assert.ok(!s.map((x) => x.x).join("").includes("[3강]"));
  assert.deepEqual(tagSentences(d.paras[1]).flatMap((x) => x.tags.map((t) => t.k)), ["cor", "sup"]);
});
test("splitBundles: 단락 나누기 · 600자 · 짧은 단락 합치기 · 자리 수", () => {
  assert.deepEqual(splitBundles("하나.\n\n둘째 단락은 조금 더 길게 써서 사십 자를 넘기도록 만든 문장입니다 정말로요.\n\n짧음"), ["하나.", "둘째 단락은 조금 더 길게 써서 사십 자를 넘기도록 만든 문장입니다 정말로요. 짧음"]);
  const long = splitBundles("가".repeat(500) + ". " + "나".repeat(500) + ".");
  assert.equal(long.length, 2);
  for (const x of long) assert.ok(x.length <= 600);
  assert.equal(splitBundles(["가", "나", "다"].map((x) => x.repeat(50)).join("\n"), 600, 2).length, 2);
  assert.deepEqual(splitBundles("   "), []);
});
test("xmlToText · docxText(실제 .docx 압축)", async () => {
  assert.equal(xmlToText('<w:p><w:r><w:t>가&amp;나</w:t></w:r></w:p><w:p><w:r><w:t>다</w:t><w:tab/><w:t>라</w:t></w:r></w:p>'), "가&나\n\n다 라");
});
const { deflateRawSync } = await import("node:zlib");
function makeDocx(xml) {
  const name = Buffer.from("word/document.xml"), data = deflateRawSync(Buffer.from(xml));
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(data.length, 18); lh.writeUInt16LE(name.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(data.length, 20); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(0, 42);
  const local = Buffer.concat([lh, name, data]), central = Buffer.concat([cd, name]);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(local.length, 16);
  return new Uint8Array(Buffer.concat([local, central, end]));
}
const docTxt = await docxText(makeDocx('<w:document><w:body><w:p><w:r><w:t>첫 단락</w:t></w:r></w:p><w:p><w:r><w:t>둘째 단락</w:t></w:r></w:p></w:body></w:document>'));
test("docxText: 워드 본문 단락을 읽음", () => assert.equal(docTxt, "첫 단락\n\n둘째 단락"));
let notDocx = ""; try { await docxText(new Uint8Array(100)); } catch (e) { notDocx = e.message; }
test("docxText: 워드가 아니면 알림", () => assert.ok(notDocx.includes(".docx")));
test("cleanInput draft: 족보 id 필요 · 코퍼스 한도 · 꾸러미 없어도 됨", () => {
  assert.ok(cleanInput({ mode: "draft", jokbo: "nope" }).error);
  const jid = jokbo[0].id;
  const c = cleanInput({ mode: "draft", jokbo: jid, corpus: Array(60).fill("가".repeat(2000)), avoid: ["A 관점"] });
  assert.ok(!c.error);
  assert.ok(c.corpus.length <= GLD_LIMITS.corpusItems && c.corpus.join("").length <= GLD_LIMITS.corpusChars);
  assert.ok(c.corpus.every((x) => x.length <= GLD_LIMITS.corpusItemChars));
  const p = buildPrompt(cleanInput({ mode: "draft", jokbo: jid, corpus: ["내 생각"], avoid: ["A 관점"] }));
  assert.ok(p.user.includes("<강의노트") && p.user.includes("(1) 내 생각") && p.user.includes("A 관점"));
  assert.ok(p.system.includes("[코퍼스]") && p.system.includes("1,100~1,400자"));
  assert.equal(p.max_tokens, GLD_LIMITS.maxTokens.draft);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
