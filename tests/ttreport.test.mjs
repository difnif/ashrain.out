// 강사도구 — 학부모 보고서: 외부 보고서 읽기 · 합산 · 발췌 후보 · 연구자료 · 문서 쪽수 (node --test tests/ttreport.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { nameFromFile, parsePeriod, parseTypeLine, parseExtText, parseTypeTable, summarize, itemStates, keepRounds, monthSeries,
  pickCandidates, normBox, matchResearch, RATE_BAND, DIFF_BAND } from "../src/apps/seirocco/tt/reportcore.js";
import { RESEARCH } from "../src/apps/seirocco/tt/research.js";
import { reportPages, reportHtml, monthChart } from "../src/apps/seirocco/tt/reportdoc.js";

test("파일 이름 · 기간 읽기", () => {
  assert.equal(nameFromFile("2025년 7-8월 보고서_김희윤_김희윤.pdf"), "김희윤");
  assert.equal(nameFromFile("월간 리포트_이가원.pdf"), "이가원");
  assert.deepEqual(parsePeriod("학습 기간 2026.10.01 ~ 2026.11.07"), { start: "2026-10-01", end: "2026-11-07" });
  assert.deepEqual(parsePeriod("2026년 12월 1일 ~ 1월 6일"), { start: "2026-12-01", end: "2027-01-06" });
  assert.equal(parsePeriod("기간 없음"), null);
});

test("유형 줄 — 여러 모양을 (풀이, 오답)으로", () => {
  assert.deepEqual(parseTypeLine("일차방정식의 활용 20 15 75%"), { name: "일차방정식의 활용", n: 20, wrong: 5 });    // 풀이 · 맞음 · 정답률
  assert.deepEqual(parseTypeLine("일차방정식의 활용 20 5 75%"), { name: "일차방정식의 활용", n: 20, wrong: 5 });     // 풀이 · 오답 · 정답률
  assert.deepEqual(parseTypeLine("좌표평면 12 9 3"), { name: "좌표평면", n: 12, wrong: 3 });                     // 풀이 · 맞음 · 오답
  assert.deepEqual(parseTypeLine("정비례 그래프 10 4"), { name: "정비례 그래프", n: 10, wrong: 4 });                // 풀이 · 오답
  assert.deepEqual(parseTypeLine("반비례 10 80%"), { name: "반비례", n: 10, wrong: 2 });                          // 풀이 · 정답률
  assert.equal(parseTypeLine("정답률 10 80%"), null);
  assert.equal(parseTypeLine("그냥 글"), null);
});

test("외부 보고서 글 → 기간 · 합계 · 유형 · 코멘트", () => {
  const text = ["김지민 학습 보고서", "학습 기간 2026.10.01 ~ 2026.11.07", "학습량 320문항 정답률 78% 평균 난이도 2.6",
    "일차방정식의 활용 120 90 75%", "연립방정식 80 70 88%", "선생님 코멘트", "꾸준히 잘하고 있어요."].join("\n");
  const d = parseExtText(text, "2026년 10월 보고서_김지민.pdf");
  assert.equal(d.name, "김지민");
  assert.equal(d.period_start, "2026-10-01"); assert.equal(d.period_end, "2026-11-07");
  assert.equal(d.totals.n_items, 320); assert.equal(d.totals.accuracy, 78); assert.equal(d.totals.n_wrong, 70); assert.equal(d.totals.difficulty, 2.6);
  assert.equal(d.template, "new");
  assert.deepEqual(d.types.map((t) => [t.name, t.n, t.wrong]), [["일차방정식의 활용", 120, 30], ["연립방정식", 80, 10]]);
  assert.match(d.comment, /꾸준히/);
  assert.deepEqual(parseTypeTable("유형A\t10\t3\n유형B, 5, 1"), [{ name: "유형A", n: 10, wrong: 3 }, { name: "유형B", n: 5, wrong: 1 }]);
});

test("난이도 띠", () => {
  assert.equal(RATE_BAND("85%"), "하"); assert.equal(RATE_BAND("70"), "중"); assert.equal(RATE_BAND("40%"), "상"); assert.equal(RATE_BAND(""), "모름");
  assert.equal(DIFF_BAND(2.2), "하"); assert.equal(DIFF_BAND(2.6), "중"); assert.equal(DIFF_BAND(3.1), "상");
});

// 프린트 채점 한 건: 5문항, 1차 · 2차
const m = (r, t = false, day = "2026-11-03") => ({ result: r, taught: t, day });
const G = (gid = 1) => ({
  id: gid, print: { title: "일차함수 프린트", code: "ABCDEF", kind: "mathflat", pages: 2 },
  items: [
    { seq: 1, label: "1", tag: "기울기", rate: "85%", page: 1, bbox: [40, 100, 290, 300], hash: "h1", png: "items/001.png" },
    { seq: 2, label: "2", tag: "기울기", rate: "60%", page: 1, bbox: [40, 320, 290, 500], hash: "h2" },
    { seq: 3, label: "3", tag: "절편", rate: "40%", page: 2, bbox: [300, 80, 560, 300], hash: "h3" },
    { seq: 4, label: "4", tag: "절편", rate: "", page: null, bbox: null, hash: "h4" },
    { seq: 5, label: "5", tag: "절편", rate: "90%", page: 2, bbox: [40, 80, 290, 200], hash: "h5" },
  ],
  byRound: new Map([
    [1, new Map([[1, m("O")], [2, m("X")], [3, m("X")], [4, m("X")], [5, m("O", true)]])],
    [2, new Map([[2, m("O", false, "2026-11-10")], [3, m("X", false, "2026-11-10")], [4, m("O", false, "2026-11-10")]])],
  ]),
});

test("문항 상태 · 고른 차만", () => {
  const st = itemStates(G());
  assert.deepEqual(st.map((s) => [s.first, s.final]), [["O", "O"], ["X", "O"], ["X", "X"], ["X", "O"], ["O", "O"]]);
  assert.equal(st[4].taught, true);
  const only1 = keepRounds(G().byRound, 1, new Set(["1:1"]));
  assert.deepEqual([...only1.keys()], [1]);
});

test("합산 — 학습량 · 첫 풀이 · 고친 비율 · 유형 · 집중 · 주요 프린트", () => {
  const ext = [{ totals: { n_items: 100, n_wrong: 20 }, types: [{ name: "기울기", n: 60, wrong: 10, difficulty: 2.9 }, { name: "연립", n: 40, wrong: 10 }] }];
  const books = [{ title: "개념원리", items: [{ id: 1, topic: "절편", first: "O", final: "O" }, { id: 2, topic: "절편", first: "X", final: "O" }] }];
  const s = summarize(ext, [G()], books);
  assert.deepEqual(s.vol, { ext: 100, prints: 5, books: 2, total: 107 });
  assert.equal(s.rates.first, 43);           // 7문항 중 처음에 3개 맞음
  assert.equal(s.rates.ext, 80);
  assert.equal(s.rates.wrong1, 4); assert.equal(s.rates.fixedN, 3); assert.equal(s.rates.fixed, 75);
  assert.equal(s.rates.taught, 1);
  const kw = s.types.find((t) => t.name === "기울기");
  assert.equal(kw.n, 62); assert.equal(kw.wrong, 11);
  assert.equal(kw.diff.상, 60); assert.equal(kw.diff.하, 1); assert.equal(kw.diff.중, 1);
  assert.equal(s.focus.length, 2);
  assert.equal(s.mainPrints[0].code, "ABCDEF");
  assert.equal(s.mainPrints[0].thumb, "ABCDEF/items/001.png");
});

test("달마다 학습량", () => {
  const rows = [{ day: "2026-11-07", src: "ext", n: 100 }, { day: "2026-11-03", src: "prints" }, { day: "2026-10-20", src: "books" }, { day: "2026-03-01", src: "prints" }];
  const ms = monthSeries(rows, "2026-11-07", 3);
  assert.deepEqual(ms.map((x) => x.month), ["2026-09", "2026-10", "2026-11"]);
  assert.deepEqual(ms[2], { month: "2026-11", ext: 100, prints: 1, books: 0 });
  assert.equal(ms[1].books, 1);
  assert.match(monthChart(ms), /<svg/);
});

test("발췌 후보 — 고친 풀이가 먼저, 자리 없는 문항은 뒤로, 같은 문항은 한 번", () => {
  assert.deepEqual(normBox([0, 0, 595.28, 841.89], 0), [0, 0, 1, 1]);
  assert.equal(normBox(null), null);
  const g = G();
  const states = itemStates(g);
  const files = [
    { scan: { id: 11, pages: 2, round: 1 }, gid: 1, print: g.print, states, repeat: new Map([["h3", 1]]) },
    { scan: { id: 12, pages: 4, round: 2 }, gid: 1, print: g.print, states, repeat: new Map([["h3", 1]]) },
  ];
  const c = pickCandidates(files, [], 15, 4);
  const keys = c.map((x) => `${x.seq}:${x.reason}`);
  assert.equal(new Set(c.map((x) => x.seq)).size, c.length);       // 같은 문항 한 번
  assert.equal(c[0].reason, "repeat");                              // 다시 틀렸고 다른 채점에서도 틀림
  assert.ok(keys.includes("2:fixed"));
  const fixed = c.find((x) => x.seq === 2);
  assert.equal(fixed.scan_id, 12);                                   // 고친 풀이는 늦은 차 스캔
  assert.equal(fixed.page, 3);                                       // 1·2차가 한 파일(4쪽)이면 뒤쪽
  const nobox = c.find((x) => x.seq === 4);
  assert.equal(nobox.box, null);
  assert.ok(c.indexOf(nobox) > c.indexOf(fixed));
  assert.ok(c.length <= 15);
  // 15개 넘게 있으면 15개, 칭찬 몫을 남김
  const many = { ...g, items: Array.from({ length: 30 }, (_, i) => ({ seq: i + 1, label: String(i + 1), page: 1, bbox: [40, 20 * i, 290, 20 * i + 18], hash: "x" + i })),
    byRound: new Map([[1, new Map(Array.from({ length: 30 }, (_, i) => [i + 1, m(i < 20 ? "X" : "O")]))], [2, new Map(Array.from({ length: 20 }, (_, i) => [i + 1, m("O")]))]]) };
  const c2 = pickCandidates([{ scan: { id: 1, pages: 2, round: 2 }, gid: 9, print: many.print, states: itemStates(many), repeat: new Map() },
    { scan: { id: 2, pages: 2, round: 2 }, gid: 8, print: many.print, states: itemStates(many), repeat: new Map() },
    { scan: { id: 3, pages: 2, round: 2 }, gid: 7, print: many.print, states: itemStates(many), repeat: new Map() },
    { scan: { id: 4, pages: 2, round: 2 }, gid: 6, print: many.print, states: itemStates(many), repeat: new Map() }], [], 15, 4);
  assert.equal(c2.length, 15);
  assert.equal(c2.filter((x) => x.reason === "praise").length, 2);
});

test("연구자료 — 코멘트 낱말로 제안, 없으면 빈 목록", () => {
  const r = matchResearch("틀린 문제를 다시 풀면서 스스로 고친 것이 많았어요. 질문도 늘었어요.", RESEARCH, 4);
  assert.equal(r[0].id, "metcalfe2017");
  assert.ok(r.some((x) => x.id === "king1994"));
  assert.deepEqual(matchResearch("", RESEARCH), []);
  for (const x of RESEARCH) { assert.ok(x.cite && x.gist && x.apply && x.cues.length, x.id); }
});

test("문서 — 자가진단 앞면은 홀수 쪽, 뒤에 학부모용", () => {
  const s = summarize([], [G()], []);
  const base = { title: "11월 학습 보고서", code: "7KQ3MP", student: { name: "김지민", grade: "중2" }, period: { start: "2026-11-01", end: "2026-12-01" },
    summary: s, months: monthSeries([], "2026-12-01", 2), mainPrints: s.mainPrints, comment: "잘했어요", research: [RESEARCH[0]], selfcheck: true };
  const ex = (n) => Array.from({ length: n }, (_, i) => ({ img: "data:image/jpeg;base64,", title: "프린트", label: String(i + 1), reason: "fixed", reason_ko: "고친 풀이", cap: "설명" }));
  for (const n of [0, 6, 10]) {
    const pages = reportPages({ ...base, excerpts: ex(n) });
    const sIdx = pages.findIndex((p) => p.includes("학생용"));
    assert.equal(sIdx % 2, 0, `발췌 ${n}개: 학생용이 ${sIdx + 1}쪽`);
    assert.ok(pages[sIdx + 1].includes("학부모용"));
    assert.equal(sIdx + 2, pages.length);
  }
  const html = reportHtml({ ...base, excerpts: ex(10) });
  assert.match(html, /7KQ-3MP/);
  assert.match(html, /@ashrain\.out/);
  assert.match(html, /성적표가 아닙니다/);
  assert.ok(!/<script/.test(html.replace(/onclick="print\(\)"/, "")));
  const noSelf = reportPages({ ...base, excerpts: ex(10), selfcheck: false });
  assert.ok(!noSelf.some((p) => p.includes("학생용")));
});
