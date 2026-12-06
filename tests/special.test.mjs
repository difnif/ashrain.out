// node tests/special.test.mjs — 시험 보기 › 스페셜(설문형 시험) 순수 도우미(src/lib/special.js) 검사
//   주소 · 짧은 이름 · 답했나 · 다음 문항 · 장별 수 · 답 고치기(같은 기호 다시 누르면 지움 · 글자 수) · 머문 시간(10분까지)
//   · 제시문 상자 합치기 · 진도(이 기기 · 계정별) · 제출 줄(test_runs) · 최근 응시 한 줄(describeRun)
import assert from "node:assert/strict";

// localStorage 흉내 — lib 를 불러오기 전에
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
};

const {
  parseSpecialHash, shortSub, itemOf, sectionOf, isWrite, isDone, countDone, nextTodo, sectionStats, setAnswer, addStay,
  mergeRegions, countLoose, hasWhy, optLayout, progressKey, readProgress, saveProgress, clearProgress, packAnswers, surveyRow, sortExams, WHY_MAX, TEXT_MAX, SPECIAL_BASE,
} = await import("../src/lib/special.js");
const { describeRun } = await import("../src/lib/exam.js");

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.stack || e).split("\n").slice(0, 4).join("\n      ")); }
}

const box = (p, y, h, x = 0.07) => ({ p, x, y, w: 0.41, h });
const EXAM = {
  v: 1, id: "qq-test", type: "survey", title: "어떤 질문이 더 좋을까?", sub: "초등부 · 6학년 2학기를 마친 학생", level: "초등", code: "AAA-BBB", minutes: 90,
  sections: [{ title: "Ⅰ. 질문 문장 견주기", from: 1, to: 3 }, { title: "Ⅱ. 나를 돌아보기", from: 4, to: 5 }],
  docs: [{ id: "problems", label: "문제지", pdf: "problems-x.pdf", pages: [{ img: "p1.webp", w: 1700, h: 2406 }, { img: "p2.webp", w: 1700, h: 2406 }] }],
  items: [
    { i: 1, no: 1, label: "1번", sec: 0, q: "가장 깊은 질문은?", opts: ["가", "나", "다"], optl: ["가", "나", "다"], write: false, box: box(0, 0.33, 0.1), stim: [box(0, 0.18, 0.05), box(0, 0.23, 0.1)] },
    { i: 2, no: 2, label: "2번", sec: 0, q: "나에게 맞는 질문은?", opts: ["①", "②", "③", "④"], optl: ["① ㄱ", "② ㄴ", "③ ㄷ", "④ ㄹ"], write: false, box: box(0, 0.43, 0.1), stim: [] },
    { i: 3, no: 3, label: "3번", sec: 0, q: "이어서 던질 질문을 쓰세요.", opts: [], optl: [], write: true, why: true, box: box(0, 0.53, 0.1), stim: [] },
    { i: 4, no: 4, label: "4번", sec: 1, q: "1~5 가운데", opts: ["1", "2", "3", "4", "5"], optl: ["1", "2", "3", "4", "5"], write: false, box: box(1, 0.1, 0.1), stim: [] },
    { i: 5, no: 5, label: "5번", sec: 1, q: "마음에 남는 질문을 쓰세요.", opts: [], optl: [], write: true, why: false, box: box(1, 0.2, 0.1), stim: [] },
  ],
};

console.log("주소 · 이름");
test("#/special/<id>[/q/<i> | /paper | /done]", () => {
  assert.deepEqual(parseSpecialHash("#/special/qq-elem"), { id: "qq-elem", view: "home", i: null });
  assert.deepEqual(parseSpecialHash("#/special/qq-elem/q/12"), { id: "qq-elem", view: "q", i: 12 });
  assert.deepEqual(parseSpecialHash("#/special/qq-elem/q/x"), { id: "qq-elem", view: "q", i: 1 }, "번호가 이상하면 1번");
  assert.deepEqual(parseSpecialHash("#/special/qq-mid/paper"), { id: "qq-mid", view: "paper", i: null });
  assert.deepEqual(parseSpecialHash("#/special/qq-mid/done?x=1"), { id: "qq-mid", view: "done", i: null });
  assert.deepEqual(parseSpecialHash("#/special/qq-mid/zzz"), { id: "qq-mid", view: "home", i: null });
  assert.equal(parseSpecialHash("#/special/").id, "");
  assert.equal(parseSpecialHash("#/special/../x").id, "", "이상한 id 는 비움");
  assert.equal(parseSpecialHash("#/special/AB").id, "");
});
test("짧은 이름 · 순서", () => {
  assert.equal(shortSub(EXAM), "초등부");
  assert.equal(shortSub({ level: "중등" }), "중등");
  assert.equal(shortSub(null), "");
  assert.deepEqual(sortExams([{ id: "b", order: 2, title: "나" }, { id: "a", order: 1, title: "가" }, { id: "c", title: "다" }]).map((e) => e.id), ["a", "b", "c"]);
  assert.ok(SPECIAL_BASE.endsWith("/special-exams"));
});

console.log("문항 · 답");
test("쓰는 문항 · 답했나", () => {
  const [a, b, c] = EXAM.items;
  assert.equal(isWrite(a), false); assert.equal(isWrite(c), true);
  assert.equal(isWrite({ opts: [] }), true, "보기가 없으면 쓰는 문항");
  assert.equal(isDone(a, { pick: "나" }), true);
  assert.equal(isDone(a, { pick: "라" }), false, "없는 기호는 답 아님");
  assert.equal(isDone(a, { pick: "" }), false);
  assert.equal(isDone(a, { why: "까닭만" }), false, "까닭만 쓰면 답 아님");
  assert.equal(isDone(b, { pick: "②" }), true);
  assert.equal(isDone(c, { text: "  " }), false);
  assert.equal(isDone(c, { text: "왜 그럴까?" }), true);
  assert.equal(isDone(c, null), false);
});
test("까닭 칸 · 고르기 단추 짜임", () => {
  const [a, b, c, , e] = EXAM.items;
  assert.equal(hasWhy(a), true, "why 가 없으면 고르는 문항은 까닭 칸");
  assert.equal(hasWhy(c), true, "쓰는 문항도 문제지에 까닭 줄이 있으면");
  assert.equal(hasWhy(e), false);
  assert.equal(hasWhy({ opts: [] }), false, "why 가 없으면 쓰는 문항은 까닭 칸 없음");
  assert.equal(hasWhy({ opts: ["①"], why: false }), false);
  assert.equal(hasWhy(null), false);
  assert.equal(optLayout(a), "", "가 · 나 · 다");
  assert.equal(optLayout(b), " wide", "① ㄱ");
  assert.equal(optLayout({ opts: ["①", "②"], optl: ["① (가)의 기자", "② (나)의 기자"] }), " wide", "짧은 보기 글은 두 칸");
  assert.equal(optLayout({ opts: ["①", "②"], optl: ["① 탈레스는 줄자로 높이를 쟀다.", "② 그림자를 보았다."] }), " list", "문장 보기는 한 줄에 하나");
  assert.equal(optLayout({ opts: ["①", "②", "③"], optl: [] }), "", "단추 글이 없으면 기호로");
  assert.equal(optLayout({}), "");
});
test("답한 수 · 다음 문항 · 장별", () => {
  const ans = { 1: { pick: "가" }, 3: { text: "질문" }, 4: { pick: "5" } };
  assert.equal(countDone(EXAM, ans), 3);
  assert.equal(nextTodo(EXAM, ans).i, 2);
  assert.equal(nextTodo(EXAM, ans, 2).i, 5, "2번 뒤에서 안 한 문항");
  assert.equal(nextTodo(EXAM, { ...ans, 2: { pick: "①" }, 5: { text: "끝" } }), null, "다 했으면 null");
  const st = sectionStats(EXAM, ans);
  assert.deepEqual(st.map((s) => [s.title, s.items.length, s.done]), [["Ⅰ. 질문 문장 견주기", 3, 2], ["Ⅱ. 나를 돌아보기", 2, 1]]);
  assert.equal(sectionOf(EXAM, itemOf(EXAM, 4)).title, "Ⅱ. 나를 돌아보기");
  assert.equal(itemOf(EXAM, 9), null);
  const one = sectionStats({ items: EXAM.items }, ans);
  assert.equal(one.length, 1, "장이 없으면 한 묶음"); assert.equal(one[0].items.length, 5);
});
test("답 고치기 — 같은 기호를 다시 누르면 지움 · 까닭 · 글자 수", () => {
  const it = EXAM.items[0];
  let a = setAnswer({}, it, { pick: "나" });
  assert.equal(a[1].pick, "나");
  a = setAnswer(a, it, { pick: "다" }); assert.equal(a[1].pick, "다", "다른 기호로 바꿈");
  a = setAnswer(a, it, { pick: "다" }); assert.equal(a[1].pick, "", "같은 기호 → 지움");
  a = setAnswer(a, it, { why: "x".repeat(WHY_MAX + 50) }); assert.equal(a[1].why.length, WHY_MAX);
  a = setAnswer(a, EXAM.items[2], { text: "y".repeat(TEXT_MAX + 1) }); assert.equal(a[3].text.length, TEXT_MAX);
  const b = setAnswer(a, it, { pick: "가" });
  assert.notEqual(b, a, "새 객체"); assert.equal(a[1].pick, "", "원래 것은 그대로");
});
test("머문 시간 — 한 번에 10분까지", () => {
  const it = EXAM.items[0];
  let a = addStay({}, it, 30_000);
  assert.equal(a[1].t, 30);
  a = addStay(a, it, 60 * 60_000); assert.equal(a[1].t, 630, "1시간 켜 둬도 10분만");
  a = addStay(a, it, -5); assert.equal(a[1].t, 630);
  assert.equal(isDone(it, a[1]), false, "머문 시간만으로는 답 아님");
});

console.log("제시문 상자");
test("같은 쪽 · 같은 단에서 맞닿으면 하나로", () => {
  const m = mergeRegions([box(0, 0.18, 0.05), box(0, 0.23, 0.1), box(0, 0.333, 0.02)]);
  assert.equal(m.length, 1); assert.equal(m[0].y, 0.18); assert.ok(Math.abs(m[0].h - 0.173) < 1e-9);
  const cols = mergeRegions([box(8, 0.19, 0.72), box(8, 0.07, 0.3, 0.52)]);
  assert.equal(cols.length, 2, "다른 단은 따로");
  const pages = mergeRegions([box(1, 0.8, 0.1), box(2, 0.07, 0.2)]);
  assert.equal(pages.length, 2, "다른 쪽은 따로");
  const gap = mergeRegions([box(0, 0.1, 0.1), box(0, 0.3, 0.1)]);
  assert.equal(gap.length, 2, "떨어져 있으면 따로");
  assert.deepEqual(mergeRegions(null), []);
  const src = [box(0, 0.1, 0.1)]; mergeRegions([...src, box(0, 0.2, 0.1)]);
  assert.equal(src[0].h, 0.1, "받은 상자는 고치지 않음");
});

console.log("진도");
test("이 기기 · 계정별 저장 · 읽기 · 지우기", () => {
  assert.equal(progressKey("qq-elem", "1234567890abcdef"), "ash.special.12345678.qq-elem");
  assert.equal(progressKey("qq-elem", ""), "ash.special.qq-elem");
  assert.deepEqual(readProgress("qq-elem", "u1"), { answers: {}, started: null, submitted: null });
  assert.equal(saveProgress("qq-elem", "u1", { answers: { 1: { pick: "가" } }, started: "2026-12-07T00:00:00.000Z" }), true);
  const r = readProgress("qq-elem", "u1");
  assert.equal(r.answers[1].pick, "가"); assert.equal(r.started, "2026-12-07T00:00:00.000Z"); assert.equal(r.submitted, null);
  assert.deepEqual(readProgress("qq-elem", "u2").answers, {}, "다른 계정은 따로");
  mem.set(progressKey("qq-mid", "u1"), "{깨진");
  assert.deepEqual(readProgress("qq-mid", "u1").answers, {}, "깨진 기록은 빈 것으로");
  clearProgress("qq-elem", "u1");
  assert.deepEqual(readProgress("qq-elem", "u1").answers, {});
  assert.equal(countLoose({ 1: { pick: "가" }, 2: { why: "까닭만" }, 3: { text: " 글 " }, 4: { t: 30 } }), 2);
});

console.log("제출");
test("답한 문항만 · 문항 순서 · 빈 까닭은 뺌", () => {
  const ans = { 3: { text: "  이어서 묻기 ", why: "궁금해서", t: 41.6 }, 1: { pick: "나", why: " 깊어서 ", t: 12 }, 2: { pick: "", why: "고민" }, 4: { pick: "3", why: "" },
    5: { text: "끝", why: "칸이 없는 문항의 까닭은 뺌" } };
  assert.deepEqual(packAnswers(EXAM, ans), [
    { no: 1, pick: "나", why: "깊어서", t: 12 },
    { no: 3, text: "이어서 묻기", why: "궁금해서", t: 42 },
    { no: 4, pick: "3" },
    { no: 5, text: "끝" },
  ]);
});
test("test_runs 한 줄 — test_type special · unit_id 시험 · 점수 없음", () => {
  const pg = { answers: { 1: { pick: "가", why: "짧아서", t: 20 }, 5: { text: "왜?", t: 5 } }, started: "2026-12-07T01:00:00.000Z" };
  const row = surveyRow("u-1", EXAM, pg, Date.parse("2026-12-07T02:30:00.000Z"));
  assert.equal(row.user_id, "u-1"); assert.equal(row.test_type, "special"); assert.equal(row.unit_id, "qq-test");
  assert.equal(row.n, 2); assert.equal(row.correct_n, 0); assert.equal(row.score, null); assert.equal(row.max, null);
  assert.equal(row.started_at, "2026-12-07T01:00:00.000Z"); assert.equal(row.finished_at, "2026-12-07T02:30:00.000Z");
  assert.equal(row.elapsed_sec, 25, "머문 시간의 합");
  assert.deepEqual(row.meta, { kind: "survey", code: "AAA-BBB", title: "어떤 질문이 더 좋을까?", sub: "초등부 · 6학년 2학기를 마친 학생", level: "초등", total: 5, v: 1 });
  assert.ok(!JSON.stringify(row).includes("correct\""), "정답 · 맞음 표시 없음");
  const empty = surveyRow("", EXAM, {}, 0);
  assert.equal(empty.user_id, null); assert.equal(empty.n, 0); assert.equal(empty.started_at, null); assert.equal(empty.elapsed_sec, null);
});
test("최근 응시 한 줄(describeRun) — 이름 · 짧은 이름 · 응답 수 · 그 설문으로", () => {
  const row = surveyRow("u-1", EXAM, { answers: { 1: { pick: "가" } } }, Date.parse("2026-12-07T02:30:00.000Z"));
  const d = describeRun({ ...row, id: 7 });
  assert.equal(d.name, "어떤 질문이 더 좋을까?"); assert.equal(d.scope, "초등부");
  assert.equal(d.score, "1문항 응답 / 5"); assert.equal(d.link, "#/special/qq-test"); assert.equal(d.when, "2026-12-07T02:30:00.000Z");
  assert.equal(d.local, false);
  const bare = describeRun({ test_type: "special", unit_id: "qq-mid", n: 3, local: true });
  assert.equal(bare.name, "스페셜"); assert.equal(bare.score, "3문항 응답"); assert.equal(bare.local, true);
  assert.notEqual(describeRun({ test_type: "unit", n: 10, correct_n: 7 }).mode, "survey", "다른 시험은 그대로");
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
