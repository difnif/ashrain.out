// 강사도구 — 학부모 보고서: 외부 보고서 읽기 · 합산 · 발췌 후보 · 연구자료 · 문서 쪽수 (node --test tests/ttreport.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { nameFromFile, parsePeriod, parseTypeLine, parseExtText, parseTypeTable, summarize, itemStates, keepRounds, monthSeries, monthPlan, monthLine,
  pickCandidates, normBox, matchResearch, RATE_BAND, DIFF_BAND, itemBand, PRINT_DIFFS } from "../src/apps/seirocco/tt/reportcore.js";
import { RESEARCH } from "../src/apps/seirocco/tt/research.js";
import { parseMathflat, ownMonth } from "../src/apps/seirocco/tt/mfparse.js";
import { draftComment, findAvoid, callName, DEFAULT_RULES, scopeSentence, putScope } from "../src/apps/seirocco/tt/commentgen.js";
import { autoChoose, EXCERPT_PLANS, planOf, sameSheet, noExcerptSet } from "../src/apps/seirocco/tt/reportcore.js";
import { reportBlocks, reportHtml, monthChart, SECTIONS, sectionOrder, emptySections, unitRows, bandUnits, corrOf } from "../src/apps/seirocco/tt/reportdoc.js";
import { gradeToken, gradeOnly, gradeWords, unitGrade, placeRow, gradeBand, studyRange, studentAnchor, GRADES } from "../src/apps/seirocco/tt/curriculum.js";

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

test("프린트 난이도 — 정답률이 없는 문항만 프린트에 정한 하 · 중 · 상으로", () => {
  assert.deepEqual(PRINT_DIFFS, ["하", "중", "상"]);
  assert.equal(itemBand("40%", "하"), "상");            // 매쓰플랫 정답률이 있으면 그것이 먼저
  assert.equal(itemBand("", "하"), "하"); assert.equal(itemBand(null, "중"), "중");
  assert.equal(itemBand("", ""), "모름"); assert.equal(itemBand("", "쉬움"), "모름"); assert.equal(itemBand(""), "모름");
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

test("합산 — 프린트 난이도는 정답률 없는 문항(4번)에만 들어감", () => {
  const before = summarize([], [G()], []).types.find((t) => t.name === "절편");
  assert.deepEqual(before.diff, { 하: 1, 중: 0, 상: 1, 모름: 1 });         // 3번 40% · 4번 없음 · 5번 90%
  const g = G(); g.print = { ...g.print, diff: "하" };
  const s = summarize([], [g], []);
  assert.deepEqual(s.types.find((t) => t.name === "절편").diff, { 하: 2, 중: 0, 상: 1, 모름: 0 });
  assert.deepEqual(s.types.find((t) => t.name === "기울기").diff, { 하: 1, 중: 1, 상: 0, 모름: 0 });   // 정답률 있는 문항은 그대로
});

test("달마다 학습량", () => {
  const rows = [{ day: "2026-11-07", src: "ext", n: 100 }, { day: "2026-11-03", src: "prints" }, { day: "2026-10-20", src: "books" }, { day: "2026-03-01", src: "prints" }];
  const ms = monthSeries(rows, "2026-11-07", 3);
  assert.deepEqual(ms.map((x) => x.month), ["2026-09", "2026-10", "2026-11"]);
  assert.deepEqual(ms[2], { month: "2026-11", ext: 100, prints: 1, books: 0 });
  assert.equal(ms[1].books, 1);
  assert.match(monthChart(ms), /<svg/);
});

test("달마다 푼 문항(꺾은선) — 한 달짜리 보고서는 한 점, 지난달은 등록한 보고서 · 기록에서", () => {
  // 「지난달 1일 ~ 오늘」: 12월 초 이틀이 걸쳐도 11월 보고서 한 점(위 숫자 칸과 같은 수)
  const p1 = { start: "2026-11-01", end: "2026-12-02" };
  assert.deepEqual(monthPlan(p1), { oneMonth: true, own: "2026-11", first: "2026-11", months: ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"], past: ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10"] });
  const rows = [{ day: "2026-11-07", src: "ext", n: 400 }, { day: "2026-12-01", src: "prints", n: 30 }, { day: "2026-10-28", src: "prints", n: 20 }];
  const hist = new Map([["2026-09", { n: 380, from: "report" }], ["2026-10", { n: 410, from: "data" }]]);
  const a = monthLine(rows, p1, { ext: 400, prints: 50, books: 0, total: 450 }, hist);
  assert.deepEqual(a.map((m) => [m.month, m.n, m.cur, m.from]), [["2026-09", 380, false, "report"], ["2026-10", 410, false, "data"], ["2026-11", 450, true, "picks"]]);   // 앞쪽 빈 달은 뺌
  assert.deepEqual(monthLine(rows, p1, { ext: 400, prints: 50, books: 0 }).map((m) => [m.month, m.n]), [["2026-11", 450]]);                                                      // 지난 기록이 없으면 한 점(섹션은 빠짐)
  // 여러 달짜리 보고서는 기간의 달마다
  const p3 = { start: "2026-09-01", end: "2026-11-30" };
  assert.equal(monthPlan(p3).oneMonth, false); assert.deepEqual(monthPlan(p3).past, ["2026-06", "2026-07", "2026-08"]);
  const b = monthLine([...rows, { day: "2026-09-10", src: "books", n: 15 }], p3, { ext: 400, prints: 50, books: 15 }, new Map([["2026-08", { n: 300, from: "report" }], ["2026-10", { n: 999, from: "data" }]]));
  assert.deepEqual(b.map((m) => [m.month, m.n, m.cur]), [["2026-08", 300, false], ["2026-09", 15, true], ["2026-10", 20, true], ["2026-11", 400, true]]);     // 기간 안의 달은 고른 것으로
  assert.equal(monthPlan({ start: "2026-12-20", end: "2027-01-25" }).own, "2027-01");                                                                          // 해 넘김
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

// 쪽 나누기(넘치면 다음 쪽 · 자가진단 학생용이 홀수 쪽)는 문서 안 스크립트가 브라우저에서 한다 — 여기서는 덩어리 · 차례 · 글자만 본다
test("문서 — 섹션 덩어리 · 자가진단은 맨 뒤 고정 쪽 · 원천 이름은 안 나옴", () => {
  const s = summarize([{ totals: { n_items: 100, n_wrong: 20 }, types: [{ name: "기울기", n: 100, wrong: 20 }], sheets: [{ tag: "연산", name: "일차함수 연산", day: "2026-11-05", n: 60, rate: 80 }] }], [G()], []);
  const base = { title: "11월 학습 보고서", code: "7KQ3MP", student: { name: "김지민", grade: "중2" }, period: { start: "2026-11-01", end: "2026-12-01" },
    summary: s, months: monthSeries([], "2026-12-01", 2), mainPrints: s.mainPrints, comment: "잘했어요\n\n다음 달에도 이어 갑니다", research: [RESEARCH[0]] };
  const ex = (n) => Array.from({ length: n }, (_, i) => ({ img: "data:image/jpeg;base64,", title: "프린트", label: String(i + 1), reason: "fixed", reason_ko: "고친 풀이", cap: "설명" }));
  const b = reportBlocks({ ...base, excerpts: ex(5) });
  assert.equal(b.fixed.length, 2);                                 // 학생용 · 학부모용
  assert.ok(b.fixed[0].includes("학생용") && b.fixed[1].includes("학부모님께 드리는 짧은 질문"));
  const secs = [...new Set(b.flow.map((x) => x.sec))];
  assert.deepEqual(secs, ["kpi", "comment", "excerpts", "grade", "focus", "flow", "prints", "guide"]);   // 기본 차례(코멘트 · 발췌가 앞, 연구 대신 읽는 법), 자료 없는 것(달 · 관계 · 띠 · 테스트)은 빠짐
  assert.equal(b.flow.filter((x) => x.sec === "excerpts").length, 1 + 3);                                     // 머리 + 두 개씩 세 줄
  assert.equal(b.flow.find((x) => x.sec === "excerpts").keep, true);                                          // 머리는 첫 줄과 같은 쪽
  assert.equal(b.flow.filter((x) => x.sec === "comment").length, 2);                                          // 문단마다
  const html = reportHtml({ ...base, excerpts: ex(10) });
  assert.match(html, /7KQ-3MP/);
  assert.match(html, /@ashrain\.out/);
  assert.match(html, /성적표가 아닙니다/);
  assert.match(html, /토요일/);                                   // 상담 가능 요일(주말 포함)
  const notGuide = b.flow.filter((x) => x.sec !== "guide").map((x) => x.html).join("");                 // 「새 보고서 읽는 법」만 두 기록을 합쳤다고 밝힘
  assert.ok(!/매쓰플랫|강사도구/.test(notGuide), "원천 이름은 읽는 법 쪽 밖에서는 나오면 안 돼요");
  assert.equal((html.match(/<script/g) || []).length, 1);          // 쪽 나누는 스크립트 하나뿐
  assert.ok(!/<script[^>]*\bsrc=/.test(html) && !/https?:\/\/(?!doi\.org)/.test(html), "밖에서 불러오는 것이 없어야 해요");
  assert.ok(!/class="pv"/.test(html) && /class="pv"/.test(reportHtml({ ...base, excerpts: [], preview: true })));   // 미리 보기에서만 「빼기」
  assert.ok(!reportHtml({ ...base, excerpts: ex(2), survey: { counsel: false } }).includes("토요일"));
  // 빼기 · 더하기 · 차례
  const off = reportBlocks({ ...base, excerpts: ex(4), sections: [{ id: "comment", on: true }, { id: "kpi", on: true }, { id: "excerpts", on: false }, { id: "selfcheck", on: false }, { id: "table", on: true }] });
  const so = [...new Set(off.flow.map((x) => x.sec))];
  assert.deepEqual(so.slice(0, 2), ["comment", "kpi"]);
  assert.ok(!so.includes("excerpts") && so.includes("table") && so.includes("grade"));                       // 적지 않은 섹션은 기본대로 뒤에
  assert.equal(off.fixed.length, 0);
  assert.deepEqual(sectionOrder(null).map((x) => x.id), SECTIONS.map((x) => x.id));
  const so2 = sectionOrder([{ id: "없는것", on: true }, { id: "corr", on: false }]);                              // 저장에 없는 섹션은 기본 차례의 바로 앞 섹션 자리에 끼움
  assert.deepEqual(so2.map((x) => x.id), SECTIONS.map((x) => x.id));
  assert.equal(so2.find((x) => x.id === "corr").on, false);
  const em = emptySections({ ...base, excerpts: [] });
  assert.ok(em.includes("months") && em.includes("tests") && em.includes("excerpts") && !em.includes("kpi") && !em.includes("comment"));
});

// ───────────── 학년 · 학기 찾기 (curriculum.js)
test("학년 · 학기 — 이름 속 표시 · 단원표 · 가까운 학기", () => {
  assert.equal(gradeToken("[중1-1] 20.곱셈과 나눗셈 기호의 생략"), "중1-1");
  assert.equal(gradeToken("초6-2 (5)원의 넓이"), "초6-2");
  assert.equal(gradeToken("최상위수학S - 초등수학6-2"), "초6-2");
  assert.equal(gradeToken("4-1 큰 수", { lv: "초" }), "초4-1");
  assert.equal(gradeToken("2-2 기말 대비"), "중2-2");              // 중간 · 기말이면 중등
  assert.equal(gradeToken("10/24 쪽지시험"), null);                // 날짜는 학년이 아님
  assert.equal(gradeOnly("초2 학력평가"), "초2");
  assert.equal(gradeWords("초6-2"), "초등 6학년 2학기"); assert.equal(gradeWords("중1-1", true), "중학교 1학년 1학기"); assert.equal(gradeWords("초3"), "초등 3학년");
  assert.equal(unitGrade("원의 넓이").g, "초6-2"); assert.equal(unitGrade("원의 넓이").no, 5);
  // 같은 이름이 두 학기에 — 기준(학생의 다른 단원 · 학생 학년)에 가까운 쪽
  assert.equal(unitGrade("분수의 나눗셈", { anchor: GRADES.indexOf("초6-2") }).g, "초6-2");
  assert.equal(unitGrade("분수의 나눗셈", { anchor: GRADES.indexOf("초6-1") }).g, "초6-1");
  assert.equal(unitGrade("일차방정식의 활용").unit, "일차방정식의 활용");                  // 「일차방정식」보다 긴 쪽
  assert.equal(unitGrade("이상한 이름"), null);
  // 여러 학기에 있는 말(「규칙 찾기」)보다 한 학기에만 있는 말(「덧셈표」)이 함께 맞은 학기로
  assert.equal(unitGrade("덧셈표에서 규칙 찾기").g, "초2-2"); assert.equal(unitGrade("계산식에서 규칙 찾기").g, "초4-1");
  assert.equal(placeRow({ name: "유형별학습| 덧셈표와 곱셈표", title: "유형별학습| 덧셈표와 곱셈표", sub: "덧셈표에서 규칙 찾기 ~ 곱셈표에서 규칙 찾기", lv: "초", n: 18, wrong: 2 }).label, "초2-2 규칙 찾기");
  assert.equal(studentAnchor("중2"), GRADES.indexOf("중2-1")); assert.equal(studentAnchor(""), -1);
  // 프린트 한 장을 놓기 — 부제 · 제목 · 보관함 학년
  const a = placeRow({ name: "큰 수 읽고 쓰기 200", title: "큰 수 읽고 쓰기 200", sub: "4-1 큰 수", lv: "초", n: 200, wrong: 10 });
  assert.equal(a.g, "초4-1"); assert.equal(a.label, "초4-1 큰 수"); assert.equal(a.key, "초4-1#1");
  const b = placeRow({ name: "6-2 전범위 테스트", title: "6-2 전범위 테스트", lv: "초", n: 25, wrong: 5 });
  assert.equal(b.label, "초6-2 1~6단원"); assert.deepEqual(b.span, [1, 6]);
  const c = placeRow({ name: "11월 테스트", title: "11월 테스트", n: 20, wrong: 3 });
  assert.equal(c.g, "");                                           // 못 찾음 → 강사가 정함
  const c2 = placeRow({ name: "11월 테스트", title: "11월 테스트", n: 20, wrong: 3 }, -1, { "11월테스트": "중2-2" });
  assert.equal(c2.g, "중2-2"); assert.equal(c2.set, true);
  const d = placeRow({ name: "기울기", title: "일차함수 프린트", n: 2, wrong: 1 });          // 문항 유형 이름(tag)이 있으면 그것으로
  assert.equal(d.g, "중2-1"); assert.equal(d.unit, "일차함수와 그 그래프");
});

test("학년 · 학기 — 비중 띠 · 단원 줄 · 몇 단원부터 몇 단원까지", () => {
  const rows = [{ name: "원의 넓이", n: 120, wrong: 36 }, { name: "비례식과 비례배분", n: 60, wrong: 6 }, { name: "원기둥, 원뿔, 구", n: 20, wrong: 2 },
    { name: "소인수분해", n: 50, wrong: 20 }, { name: "정수와 유리수", n: 40, wrong: 4 }, { name: "분수의 나눗셈", n: 4, wrong: 0 }, { name: "11월 테스트", title: "11월 테스트", n: 6, wrong: 3 }];
  const g = gradeBand(rows, studentAnchor("초6"));
  assert.deepEqual(g.band.map((x) => [x.label, x.n]), [["초6-2", 204], ["중1-1", 90], ["모름", 6]]);
  assert.equal(Math.round(g.band.reduce((a, x) => a + x.pct, 0)), 100);
  assert.equal(g.units.find((u) => u.label === "초6-2 원의 넓이").rate, 30);
  assert.equal(g.units.find((u) => u.label === "초6-2 분수의 나눗셈").n, 4);              // 6-1에도 있지만 다른 단원(6-2)에 가까운 쪽
  assert.ok(g.units.some((u) => u.g === "" && u.label === "11월 테스트" && u.wrong === 3)); // 못 찾은 것도 단원 줄에는 제 이름으로
  assert.deepEqual(g.unknown, [{ name: "11월 테스트", n: 6 }]);
  assert.equal(g.names[0].g, ""); assert.equal(g.names[0].who, "11월테스트");               // 못 찾은 이름이 맨 위
  assert.equal(g.names.find((x) => x.name === "원의 넓이").where, "초6-2 원의 넓이");
  const r = studyRange(g.units);
  assert.deepEqual(r.map((x) => [x.g, x.from.no, x.to.no]), [["초6-2", 4, 6], ["중1-1", 1, 3]]);   // 4문항뿐인 1단원은 범위에서 뺌
  assert.equal(scopeSentence({ month: "11월", grade: "초6", summary: { range: r } }),
    "11월에는 6학년 2학기 4단원 비례식과 비례배분부터 6단원 원기둥, 원뿔, 구까지 공부했고, 중학교 1학년 1학기 소인수분해부터 정수와 유리수까지도 함께 공부했습니다.");
  assert.match(scopeSentence({ month: "11월", grade: "", summary: { range: r.slice(0, 1) } }, "soft"), /^11월에는 초등학교 6학년 2학기 4단원 .*까지 공부했어요\.$/);
  assert.equal(scopeSentence({ month: "11월", grade: "초6", summary: { range: studyRange(gradeBand([{ name: "원의 넓이", n: 30, wrong: 3 }]).units) } }), "11월에는 6학년 2학기 5단원 원의 넓이를 공부했습니다.");
  // 단원을 모르는 학기(프린트 제목으로만 맞춘 것 · 학기를 모르는 것)는 「… 과정」
  const loose = studyRange(gradeBand([{ name: "큰 수 읽고 쓰기 200", title: "큰 수 읽고 쓰기 200", sub: "4-1 큰 수", lv: "초", n: 200, wrong: 10 }, { name: "3학년 복습 테스트", title: "3학년 복습 테스트", lv: "초", n: 60, wrong: 5 }], studentAnchor("초4")).units);
  assert.deepEqual(loose.map((x) => [x.g, x.from?.no ?? null]), [["초3", null], ["초4-1", 1]]);
  assert.equal(scopeSentence({ month: "11월", grade: "초4", summary: { range: loose } }), "11월에는 4학년 1학기 1단원 큰 수를 공부했고, 3학년 과정도 함께 공부했습니다.");
  // 전범위 테스트 하나가 범위를 넓히지 않음(단원마다 3%가 안 되면 뺌)
  assert.deepEqual(studyRange(gradeBand([{ name: "원의 넓이", n: 120, wrong: 30 }, { name: "6-2 전범위 테스트", title: "6-2 전범위 테스트", lv: "초", n: 25, wrong: 5 }]).units).map((x) => [x.from.no, x.to.no]), [[5, 5]]);
  // 강사가 정해 주면 그대로
  const g2 = gradeBand(rows, studentAnchor("초6"), { "11월테스트": "초6-2" });
  assert.deepEqual(g2.band.map((x) => x.label), ["초6-2", "중1-1"]);
  // 합산에도 실림(프린트는 문항 유형 이름 · 프린트 표시로)
  const s = summarize([{ totals: { n_items: 100, n_wrong: 20 }, types: [{ name: "원의 넓이", n: 100, wrong: 20 }] }], [G()], [], { anchor: studentAnchor("초6") });
  assert.deepEqual(s.grades.band.map((x) => x.label), ["초6-2", "중2-1"]);
  assert.equal(s.range[0].g, "초6-2");
});

test("그림 자료 — 오답률과 출제 비중의 관계 · 띠그래프 단원", () => {
  const mk = (xs) => xs.map(([label, n, wrong, single = true], i) => ({ key: "k" + i, g: "초6-2", label, single, n, wrong, rate: Math.round((1000 * wrong) / n) / 10 }));
  // 많이 틀린 단원을 많이 냄 → 양의 상관
  const up = corrOf(mk([["가", 60, 24], ["나", 30, 6], ["다", 10, 1], ["라", 40, 12]]));
  assert.ok(up.r > 0.5); assert.match(up.verdict, /오답률이 높은 단원을 더 많이 냈어요/);
  assert.deepEqual(up.pts[0], { x: 40, y: 42.9, n: 60 });           // 가로 = 오답률, 세로 = 출제 비중
  const down = corrOf(mk([["가", 60, 3], ["나", 30, 9], ["다", 10, 5], ["라", 40, 4]]));
  assert.ok(down.r < -0.2); assert.match(down.verdict, /오답률이 낮은 단원을 더 많이/);
  // 범위 프린트 · 문항 2개짜리는 점으로 안 찍음, 단원이 셋보다 적으면 관계를 말하지 않음
  const few = corrOf(mk([["가", 60, 24], ["나", 30, 6], ["전범위", 50, 10, false], ["라", 2, 1]]));
  assert.equal(few.pts.length, 2); assert.equal(few.r, null);
  const many = bandUnits(mk(Array.from({ length: 14 }, (_, i) => ["단원" + i, 30 - i, i % 3])), 10);
  assert.equal(many.length, 10); assert.equal(many[9].label, "그 밖 5개"); assert.equal(many.reduce((a, u) => a + u.n, 0), 14 * 30 - 91);
  const s = summarize([{ totals: { n_items: 200, n_wrong: 46 }, types: [{ name: "원의 넓이", n: 120, wrong: 36 }, { name: "비례식과 비례배분", n: 60, wrong: 6 }, { name: "원기둥, 원뿔, 구", n: 20, wrong: 4 }] }], [], []);
  assert.deepEqual(unitRows(s).map((u) => [u.label, u.single, u.rate]), [["초6-2 비례식과 비례배분", true, 10], ["초6-2 원의 넓이", true, 30], ["초6-2 원기둥, 원뿔, 구", true, 20]]);
  const html = reportHtml({ title: "11월 학습 보고서", code: "7KQ3MP", student: { name: "김지민" }, period: { start: "2026-11-01", end: "2026-11-30" }, summary: s, mainPrints: [], excerpts: [],
    months: [{ month: "2026-09", n: 150, cur: false }, { month: "2026-10", n: 180, cur: false }, { month: "2026-11", n: 200, cur: true }] });
  assert.match(html, /data-sec="grade"[\s\S]*초등 6학년 2학기 <b>100%<\/b>/);
  assert.match(html, /data-sec="months"[\s\S]*<polyline/);          // 달마다 푼 문항은 꺾은선
  assert.match(html, /data-sec="corr"[\s\S]*오답률이 높은 단원을 더 많이 냈을까/);
  assert.match(html, /data-sec="bands"[\s\S]*출제 비중[\s\S]*오답 비중/);
  assert.ok(!/data-sec="months"/.test(reportHtml({ title: "t", code: "", student: { name: "김" }, period: { start: "2026-11-01", end: "2026-11-30" }, summary: s, mainPrints: [], excerpts: [], months: [{ month: "2026-11", n: 200, cur: true }] })));
});

// ───────────── 매쓰플랫 양식 — 실제 보고서의 줄 모양을 본뜬 가짜 글(이름 · 숫자는 지어낸 것)
const OLD = ["2025-10-01 ~ 2025-11-03", "REPORT", "2025년 9-10월 보고서_ 홍길동", "홍길동", "중학교 1학년", "", "study report", "OVERVIEW 종합", "정답률\t등급", "91%\t1",
  "COMMENTS 담당 선생님 의견", "안녕하세요 박선생입니다.", "_", "감사합니다.", "", "\f", "2025-10-01 ~ 2025-11-03", "study report", "ACHIEVEMENT 학습내역", "전체 문제 수", "문제 수\t정답률", "학습지\t200\t91%", "200", "학습지",
  "학습지명\t날짜\t문항 수\t정답률", "유형별 학습 기본 도형\t2025-10-14\t120\t94%", "쪽지시험 10/24 원과 부채꼴\t2025-10-24\t80\t86%", "\f",
  "2025-10-01 ~ 2025-11-03", "study report", "기본 도형", "RESULT 진단결과", "전체 정답률\t풀어본 총 문항 수", "94%\t120", "대표 우수 유형\t대표 취약 유형", "유형별 진단",
  "1\t도형\t100%", "2\t맞꼭지각의 성질의 활용(1)\t50%", "전체 평균\t홍길동 학생", "\f", "study report", "원과 부채꼴", "RESULT 진단결과", "전체 정답률\t풀어본 총 문항 수", "86%\t80", "유형별 진단", "1\t중심각의 크기와 호의 길이(1)\t40%"].join("\n");
const NEW = ["2026.10.01 - 2026.10.31", "2026.10", "Monthly Report", "2026년 10월 보고서", "초등학교 6학년 홍길동 학생", "\f", "월간분석\t홍길동 학생", "학습내역 반영 기간 ㅣ 2026.10.01 - 2026.10.31",
  "3등급\t\t학원 내 동일 학년 평균 등급\t\t정답률 77%\t학원 내 동일 학년 평균 정답률", "300문항 채점\t학원 내 동일 학년 평균 학습 문항수\t난이도 2.1\t학원 내 동일 학년 평균 난이도", "선생님 의견", "10월에는 원의 넓이를 공부했습니다.", "\f",
  "학습내역\t홍길동 학생", "총 300문항을 풀었어요!", "교재에서\t학습지에서", "100문항 정답률 73%\t200문항 정답률 79%", "교재", "종류\t교재명\t페이지\t문항수\t정답률", "시중교재\t최상위수학S - 초등수학6-2\t84p - 157p\t100문항\t73%",
  "학습지", "태그\t학습지명\t채점일\t문항수\t정답률", "연산\t[중1-1] 20.곱셈과 나눗셈 기호의 생략\t2026.10.01\t150문항\t76%", "10월현행\t평\t가\t초6-2 (5)원의 넓이\t2026.10.29\t50문항\t90%", "\f",
  "학습성과\t홍길동 학생", "개정\t단원명\t문항수\t정답률", "15개정\t원주와 지름\t100문항\t48%", "22개정\t원주와 지름\t50문항\t90%", "22개정\t문자의 사용과 식의 계산\t150문항\t80%", "\f",
  "진단결과\t홍길동 학생", "원주와 지름 15개정\t학습내역 반영 기간 ㅣ 2026.10.01 - 2026.10.31", "전체 정답률\t풀어본 총 문항 수", "48%\t100", "우수유형\t1\t원주율 알아보기\t100%", "취약유형\t4\t지름/반지름이 ★배일 때 원주 구하기\t0%", "11\t색\t칠한 부분의 둘레 구하기\t0%"].join("\n");

test("매쓰플랫 구양식 — 기간 · 합계 · 학습지 · 단원(진단결과) · 코멘트", () => {
  const d = parseMathflat(OLD, "2025년 9-10월 보고서_ 홍길동_홍길동.pdf");
  assert.equal(d.template, "old"); assert.equal(d.name, "홍길동"); assert.equal(d.grade, "중1");
  assert.equal(d.period_start, "2025-10-01"); assert.equal(d.period_end, "2025-11-03");
  assert.equal(d.month, "2025-10");                                   // 두 달짜리 → 날이 많은 달
  assert.equal(d.totals.n_items, 200); assert.equal(d.totals.accuracy, 91); assert.equal(d.totals.n_wrong, 18);
  assert.deepEqual(d.sheets.map((x) => [x.name, x.day, x.n, x.rate]), [["유형별 학습 기본 도형", "2025-10-14", 120, 94], ["쪽지시험 10/24 원과 부채꼴", "2025-10-24", 80, 86]]);
  assert.deepEqual(d.types.map((t) => [t.name, t.n, t.wrong]), [["기본 도형", 120, 7], ["원과 부채꼴", 80, 11]]);
  assert.equal(d.detail["기본 도형"][1].rate, 50);
  assert.match(d.comment, /안녕하세요/); assert.ok(!/study report/.test(d.comment));
  assert.deepEqual(d.notes, []);
});

test("매쓰플랫 신양식 — 월간분석 · 교재 · 학습지(태그) · 학습성과(개정 합침) · 진단 유형", () => {
  const d = parseMathflat(NEW, "2026년 10월 보고서_홍길동.pdf");
  assert.equal(d.template, "new"); assert.equal(d.name, "홍길동"); assert.equal(d.grade, "초6"); assert.equal(d.month, "2026-10");
  assert.equal(d.totals.n_items, 300); assert.equal(d.totals.accuracy, 77); assert.equal(d.totals.difficulty, 2.1); assert.equal(d.totals.grade, 3);
  assert.deepEqual(d.totals.split, { books: { n: 100, rate: 73 }, sheets: { n: 200, rate: 79 } });
  assert.deepEqual(d.books.map((b) => [b.name, b.pages, b.n]), [["최상위수학S - 초등수학6-2", "84~157", 100]]);
  assert.deepEqual(d.sheets.map((x) => [x.tag, x.name, x.n]), [["연산", "[중1-1] 20.곱셈과 나눗셈 기호의 생략", 150], ["10월현행평가", "초6-2 (5)원의 넓이", 50]]);
  const u = d.types.find((t) => t.name === "원주와 지름");
  assert.equal(u.n, 150); assert.equal(u.wrong, 52 + 5);
  const det = d.detail["원주와 지름 (15개정)"];
  assert.deepEqual(det.map((x) => [x.no, x.name, x.rate]), [[1, "원주율 알아보기", 100], [4, "지름/반지름이 ★배일 때 원주 구하기", 0], [11, "색칠한 부분의 둘레 구하기", 0]]);
  assert.equal(d.comment, "10월에는 원의 넓이를 공부했습니다.");
});

test("넣을 달 — 제목의 한 달, 두 달이면 날 많은 달, 제목 오타는 기간으로", () => {
  assert.equal(ownMonth("2026-10-01", "2026-11-07", "2026년 10월 보고서"), "2026-10");
  assert.equal(ownMonth("2025-10-01", "2025-11-03", "2025년 9-10월 보고서"), "2025-10");
  assert.equal(ownMonth("2025-09-01", "2025-10-13", "20205년 9월 보고서"), "2025-09");
  assert.equal(ownMonth("2026-07-01", "2026-09-01", ""), "2026-08");       // 같으면 늦은 달
});

test("외부 보고서와 겹치는 프린트는 학습량에서 빼고, 처음 정답률은 합쳐 셈", () => {
  assert.ok(sameSheet("[중1-1] 20.곱셈과 나눗셈 기호의 생략", "중1-1 20 곱셈과 나눗셈 기호의 생략"));
  assert.ok(!sameSheet("원의 넓이", "원기둥"));
  const ext = [{ totals: { n_items: 100, n_wrong: 20 }, types: [{ name: "기울기", n: 100, wrong: 20 }], sheets: [{ tag: "", name: "일차함수 프린트", day: "2026-11-03", n: 5, rate: 40 }] }];
  const g = { ...G(), dup: true };
  const s = summarize(ext, [g], []);
  assert.equal(s.vol.prints, 0); assert.equal(s.vol.total, 100);
  assert.equal(s.rates.first, 40);                                        // 강사도구 처음 정답률은 그대로
  assert.equal(s.rates.all, 80);                                          // 겹친 것은 빼고 합침
  assert.equal(s.types.find((t) => t.name === "기울기").n, 100);
  const s2 = summarize(ext, [G()], []);
  assert.equal(s2.rates.all, Math.round((100 * (80 + 2)) / 105));
  assert.ok(s2.mainPrints.length >= 1 && s2.mainPrints.length <= 4);
});

test("발췌 분량 — 계획 · 미리 고르기(이유 섞기, 자리 없는 것 빼기)", () => {
  assert.equal(planOf("nope").id, "std");
  assert.deepEqual(EXCERPT_PLANS.map((p) => [p.pool, p.send]), [[24, 12], [15, 10], [30, 10], [30, 18]]);
  const mk = (r, n, box = true) => Array.from({ length: n }, (_, i) => ({ key: `${r}${i}`, reason: r, box: box ? [0, 0, 1, 1] : null }));
  const cands = [...mk("fixed", 10), ...mk("still", 4), ...mk("repeat", 3), ...mk("taught", 3), ...mk("praise", 4), ...mk("fixed", 2, false).map((c) => ({ ...c, key: "nb" + c.key }))];
  const ch = autoChoose(cands, 12);
  assert.equal(ch.length, 12);
  const by = (r) => ch.filter((k) => cands.find((c) => c.key === k).reason === r).length;
  assert.equal(by("fixed"), 6); assert.equal(by("still") + by("repeat"), 3); assert.equal(by("taught"), 2); assert.equal(by("praise"), 1);   // 3:2:1:1 돌림
  assert.ok(!ch.some((k) => k.startsWith("nb")));
  assert.deepEqual(ch, cands.map((c) => c.key).filter((k) => ch.includes(k)));  // 후보 차례 그대로
  assert.equal(autoChoose(mk("fixed", 3), 12).length, 3);                    // 모자라면 있는 만큼
});

test("코멘트 초안 — 규칙(인사말 · 어조 · 부르는 말 · 쓰지 않을 말)", () => {
  assert.equal(callName("김도원"), "도원이"); assert.equal(callName("민지아"), "지아"); assert.equal(callName("김도원", "full"), "김도원 학생");
  const summary = summarize([{ totals: { n_items: 200, n_wrong: 30 }, types: [{ name: "원과 부채꼴", n: 120, wrong: 10 }, { name: "다면체", n: 80, wrong: 30 }] }], [G()], []);
  const d = { name: "김도원", month: "11월", summary, extDetail: { "다면체": [{ no: 1, name: "회전체의 단면", rate: 20 }, { no: 2, name: "다면체의 면", rate: 100 }] } };
  const a = draftComment(d, DEFAULT_RULES);
  assert.ok(a.startsWith(DEFAULT_RULES.greeting));
  assert.ok(a.trim().endsWith("감사합니다."));
  assert.match(a, /11월에는 중학교 1학년 2학기 원과 부채꼴부터 다면체와 회전체까지 공부했습니다\./);     // 공부한 범위 — 몇 단원부터 몇 단원까지
  assert.equal(putScope("안녕하세요.\n\n이번 달도 잘했습니다.\n\n감사합니다.", "11월에는 원의 넓이를 공부했습니다."), "안녕하세요.\n\n11월에는 원의 넓이를 공부했습니다. 이번 달도 잘했습니다.\n\n감사합니다.");
  assert.equal(putScope(a, "11월에는 원의 넓이를 공부했습니다.").split("\n\n")[1].startsWith("11월에는 원의 넓이를 공부했습니다. 이번 기간 동안"), true);   // 있던 범위 문장은 바꿈
  assert.equal(putScope("", "가"), "가");
  assert.match(a, /원과 부채꼴 단원은 실수가 적어/);
  assert.match(a, /다면체 단원은 아직 다지는 중/);
  assert.match(a, /「회전체의 단면」/);
  assert.match(a, /풀이 발췌를 도원이와 함께/);
  const noEx = draftComment({ ...d, excerpts: false }, DEFAULT_RULES);                 // 발췌가 없는 보고서 — 발췌 이야기를 하지 않음
  assert.ok(!/풀이 발췌/.test(noEx)); assert.match(noEx, /도원이가 어떻게 풀었는지 설명해 보게/);
  assert.match(a, /습니다/);
  const b = draftComment(d, { ...DEFAULT_RULES, tone: "soft", call: "full", greeting: "{달} {학생}의 공부를 정리했어요.", avoid: ["다지는 중"], parts: { ...DEFAULT_RULES.parts, home: true } });
  assert.ok(b.startsWith("11월 김도원 학생의 공부를 정리했어요."));
  assert.ok(!/다지는 중/.test(b));
  assert.match(b, /김도원 학생과 함께/);
  assert.ok(!/습니다\./.test(b.replace(/감사합니다\./, "")));
  assert.deepEqual(findAvoid("반에서 1등이고 등급이 좋아요", ["등급", "1등", "석차"]), ["등급", "1등"]);
});

// ───────────── 월별 테스트
import { autoRanks, rankOf, monthsBack, studentTrend } from "../src/apps/seirocco/tt/testcore.js";
import { testChart } from "../src/apps/seirocco/tt/reportdoc.js";

test("월별 테스트 — 자동 석차(같은 점수 같은 등수, 결시 · 빈 점수 뺌), 직접 넣은 석차 우선", () => {
  const sc = [{ student_id: 1, score: 90 }, { student_id: 2, score: 85 }, { student_id: 3, score: 90 }, { student_id: 4, score: 70 }, { student_id: 5, absent: true, score: null }, { student_id: 6, score: "" }];
  const a = autoRanks(sc);
  assert.deepEqual([1, 2, 3, 4].map((id) => a.get(id).rank), [1, 3, 1, 4]);
  assert.equal(a.get(1).total, 4);
  assert.ok(!a.has(5) && !a.has(6));
  assert.deepEqual(rankOf({ student_id: 2, rank: 5, total: 30 }, a), { rank: 5, total: 30, manual: true });
  assert.deepEqual(rankOf({ student_id: 2 }, a), { rank: 3, total: 4, manual: false });
  assert.deepEqual(monthsBack("2026-02", 6), ["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
});

test("월별 테스트 — 학생 6개월 추이 · 석차 숨김 · 보고서 그림", () => {
  const tests = [{ id: 1, month: "2026-09-01", name: "9월 현행평가", max_score: 100, hide_rank: false }, { id: 2, month: "2026-11-01", name: "2학기 중간 대비", max_score: 50, hide_rank: true },
    { id: 3, month: "2026-11-01", name: "다른 반 시험", max_score: 100 }];
  const scores = [{ test_id: 1, student_id: 7, score: 84 }, { test_id: 1, student_id: 8, score: 92 }, { test_id: 2, student_id: 7, score: 40 }, { test_id: 2, student_id: 8, score: 45 }, { test_id: 3, student_id: 8, score: 60 }];
  const tr = studentTrend(tests, scores, 7, "2026-11", 6);
  assert.deepEqual(tr.map((m) => m.month), ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
  assert.deepEqual(tr[3].items[0], { test_id: 1, name: "9월 현행평가", max: 100, score: 84, absent: false, pct: 84, rank: 2, total: 2, hideRank: false });
  assert.equal(tr[5].items.length, 1);                               // 안 본 시험은 빼고
  assert.equal(tr[5].items[0].pct, 80); assert.equal(tr[5].items[0].hideRank, true);
  const svg = testChart(tr);
  assert.match(svg, /2\/2등/); assert.ok(!/1\/2등|2\/2등.*2\/2등/.test(svg.replace(/2\/2등/, "")));   // 숨긴 11월 석차는 안 나옴
  assert.match(svg, /40\/50/);
  assert.ok(!/등/.test(testChart(tr, true)));                         // 보고서에서 석차 숨기기
  const s = summarize([], [G()], []);
  const base = { title: "11월 학습 보고서", code: "7KQ3MP", student: { name: "김지민" }, period: { start: "2026-11-01", end: "2026-12-01" }, summary: s, months: [], mainPrints: [], excerpts: [] };
  assert.match(reportHtml({ ...base, tests: tr }), /최근 6개월 테스트/);
  assert.ok(!/최근 6개월 테스트/.test(reportHtml({ ...base, tests: null })));
  assert.ok(!/최근 6개월 테스트/.test(reportHtml({ ...base, tests: studentTrend([], [], 7, "2026-11") })));
});
test("발췌 제외 — 채점 코멘트에 [발췌 제외: 26번]이라고 적은 문항은 후보에서 뺌", () => {
  assert.deepEqual([...noExcerptSet("메모 [발췌 제외: 26번] 더 [발췌제외： 3, 11 (2)번]")], ["26", "3", "11(2)"]);
  assert.equal(noExcerptSet(null).size, 0);
  const states = [["25", 1], ["26", 2], ["11 (2)", 3]].map(([label, seq]) => ({ seq, label, first: "X", final: "X", page: 1, bbox: [10, 10, 200, 200] }));
  const seqs = (comment) => pickCandidates([{ scan: { id: 1, pages: 1, round: 1 }, gid: 218, comment, print: { title: "그림그래프", code: "3T7G23", pages: 1 }, states }]).map((c) => c.seq).sort();
  assert.deepEqual(seqs("[발췌 제외: 26번]"), [1, 3]);
  assert.deepEqual(seqs("[발췌 제외: 11(2)]"), [1, 2]);
  assert.deepEqual(seqs(undefined), [1, 2, 3]);
});
