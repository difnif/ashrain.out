// node tests/socra.test.mjs — 시록고 소크라테스: 카드 짝 · 프롬프트 · 메시지 정리 · 평가 정규화 · 끝 표지
import { CARDS, SOCRA_MODES, systemFor, cleanMessages, transcriptOf, userTurns, reviewPrompt, normalizeReview, parseLoose } from "../api/_lib/socra.js";
import { PROBE_CARDS, MODES, splitEnd, IDEA_OPENING } from "../src/apps/seirocco/socra/cards.js";

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log("FAIL -", name); } };

// 1) 카드 — 화면 목록과 서버 카드가 같은 id, 화면 쪽엔 숨은 사실이 없다
ok(PROBE_CARDS.map((c) => c.id).sort().join() === Object.keys(CARDS).sort().join(), "카드 id 짝");
for (const c of PROBE_CARDS) ok(!("facts" in c) && !("root" in c) && !("trap" in c), "화면 카드에 숨은 사실 없음 " + c.id);
for (const [id, c] of Object.entries(CARDS)) {
  ok(c.facts.length >= 3 && c.facts.some((f) => f.id === c.root), "근본 사실 있음 " + id);
  ok(c.facts.some((f) => f.depth === "근본") && c.trap, "깊이 · 함정 " + id);
}
ok(MODES.map((m) => m[0]).join() === SOCRA_MODES.join(), "모드 짝");

// 2) 시스템 프롬프트
ok(systemFor("tutor", { topic: "음수×음수" }).includes("〔끝: 도달〕"), "튜터 끝 표지");
const idea = systemFor("idea", { topic: "함수" });
ok(idea.includes("〔끝: 아포리아〕") && idea.includes("〔끝: 정의 통과〕") && idea.includes("[개념] 함수"), "이데아 끝 표지 · 개념");
ok(systemFor("probe", { card: "minjun" }).includes(CARDS.minjun.facts[3].text), "탐문 프롬프트에 숨은 사실");
ok(systemFor("probe", { card: "nope" }) === null && systemFor("zzz", {}) === null, "모르는 카드 · 모드는 null");

// 3) 메시지 정리
const c1 = cleanMessages([{ role: "assistant", content: "앞에 온 AI" }, { role: "user", content: "a" }, { role: "user", content: "b" },
  { role: "system", content: "x" }, { role: "assistant", content: "  " }, { role: "assistant", content: "c" }, { role: "user", content: 7 }]);
ok(c1.length === 2 && c1[0].role === "user" && c1[0].content === "a\n\nb" && c1[1].content === "c", "정리: 첫 user · 병합 · 버림");
ok(cleanMessages(Array.from({ length: 100 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "m" + i }))).length === 60, "최근 60턴");
ok(cleanMessages([{ role: "user", content: "x".repeat(5000) }])[0].content.length === 2000, "한 턴 2000자");

// 4) 대화록 · 턴 수 — [시작]은 세지 않는다
const h = [{ role: "user", content: "[시작]" }, { role: "assistant", content: "첫마디" }, { role: "user", content: "q1" },
  { role: "assistant", content: "a1" }, { role: "user", content: "q2" }];
const ch = cleanMessages(h);
ok(userTurns(ch) === 2, "턴 수");
ok(transcriptOf(ch) === "[A1] 첫마디\n[U1] q1\n[A2] a1\n[U2] q2", "대화록 번호");
const rp = reviewPrompt("probe", { card: "doyun", transcript: "T" });
ok(rp.includes(CARDS.doyun.facts[0].text) && rp.includes('"found"') && rp.includes("falsify"), "탐문 평가 프롬프트");
ok(!reviewPrompt("idea", { topic: "넓이", transcript: "T" }).includes('"found"'), "이데아 평가엔 found 없음");

// 5) 평가 정규화
const raw = parseLoose('평가입니다\n```json\n{"axes":[{"key":"gain","score":9,"why":"U2가 좋음"},{"key":"build","score":-1},{"key":"zzz","score":3}],' +
  '"turns":[{"n":1,"kind":"사실","builds_on":[]},{"n":2,"kind":"이유","builds_on":[1,2,5]},{"n":9,"kind":"x"}],' +
  '"moments":[{"n":2,"tone":"good","text":"좋다"},{"n":1,"tone":"??","text":"아쉽다"},{"n":3,"text":""}],' +
  '"found":[{"id":"f1","found":true,"at":1},{"id":"f4","found":false,"at":2}],"summary":"요약","next":"다음"}\n```');
const r = normalizeReview("probe", raw, { card: "doyun", turns: 2 });
ok(r.axes.length === 5 && r.axes[0].score === 5 && r.axes[1].score === 0 && !r.axes.some((a) => a.key === "zzz"), "축 점수 범위 · 모르는 축 버림");
ok(r.turns.length === 2 && r.turns[1].builds_on.join() === "1", "턴: 범위 밖 버림 · 뒤를 가리키는 연결 버림");
ok(r.moments.length === 2 && r.moments[1].tone === "miss", "순간: 빈 글 버림 · 모르는 tone은 miss");
ok(r.facts.length === 4 && r.facts[0].found && r.facts[0].at === 1 && !r.facts[3].found && r.facts[3].at === null && r.facts[3].root, "사실 정규화");
ok(r.total === Math.round((5 / 25) * 100) && r.trap === CARDS.doyun.trap, "총점 · 함정");
let threw = false; try { parseLoose("JSON 없음"); } catch { threw = true; }
ok(threw, "JSON 없으면 오류");

// 6) 끝 표지
ok(JSON.stringify(splitEnd("정리합니다.\n〔끝: 아포리아〕")) === JSON.stringify({ text: "정리합니다.", end: "아포리아" }), "끝 표지 떼기");
ok(splitEnd("그냥 질문?").end === null, "표지 없음");
ok(IDEA_OPENING("함수").includes("「함수」"), "이데아 첫마디");

console.log(`socra: ${pass} 통과 · ${fail} 실패`);
if (fail) process.exit(1);
