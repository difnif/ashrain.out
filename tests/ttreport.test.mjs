// 강사도구 — 학부모 보고서: 외부 보고서 읽기 · 합산 · 발췌 후보 · 연구자료 · 문서 쪽수 (node --test tests/ttreport.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { nameFromFile, parsePeriod, parseTypeLine, parseExtText, parseTypeTable, summarize, itemStates, keepRounds, monthSeries,
  pickCandidates, normBox, matchResearch, RATE_BAND, DIFF_BAND } from "../src/apps/seirocco/tt/reportcore.js";
import { RESEARCH } from "../src/apps/seirocco/tt/research.js";
import { parseMathflat, ownMonth } from "../src/apps/seirocco/tt/mfparse.js";
import { draftComment, findAvoid, callName, DEFAULT_RULES } from "../src/apps/seirocco/tt/commentgen.js";
import { autoChoose, EXCERPT_PLANS, planOf, sameSheet } from "../src/apps/seirocco/tt/reportcore.js";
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

test("문서 — 자가진단 앞면은 홀수 쪽, 뒤에 학부모용 · 원천 이름은 안 나옴", () => {
  const s = summarize([{ totals: { n_items: 100, n_wrong: 20 }, types: [{ name: "기울기", n: 100, wrong: 20 }], sheets: [{ tag: "연산", name: "일차함수 연산", day: "2026-11-05", n: 60, rate: 80 }] }], [G()], []);
  const base = { title: "11월 학습 보고서", code: "7KQ3MP", student: { name: "김지민", grade: "중2" }, period: { start: "2026-11-01", end: "2026-12-01" },
    summary: s, months: monthSeries([], "2026-12-01", 2), mainPrints: s.mainPrints, comment: "잘했어요", research: [RESEARCH[0]], selfcheck: true };
  const ex = (n) => Array.from({ length: n }, (_, i) => ({ img: "data:image/jpeg;base64,", title: "프린트", label: String(i + 1), reason: "fixed", reason_ko: "고친 풀이", cap: "설명" }));
  for (const n of [0, 6, 10, 12, 18]) {
    const pages = reportPages({ ...base, excerpts: ex(n) });
    const sIdx = pages.findIndex((p) => p.includes("학생용"));
    assert.equal(sIdx % 2, 0, `발췌 ${n}개: 학생용이 ${sIdx + 1}쪽`);
    assert.ok(pages[sIdx + 1].includes("학부모님께 여쭙니다"));
    assert.equal(sIdx + 2, pages.length);
  }
  const html = reportHtml({ ...base, excerpts: ex(10) });
  assert.match(html, /7KQ-3MP/);
  assert.match(html, /@ashrain\.out/);
  assert.match(html, /성적표가 아닙니다/);
  assert.match(html, /토요일/);                                   // 상담 가능 요일(주말 포함)
  assert.ok(!/매쓰플랫|강사도구/.test(html), "원천 이름이 문서에 나오면 안 돼요");
  assert.ok(!/<script/.test(html.replace(/onclick="print\(\)"/, "")));
  assert.ok(!reportHtml({ ...base, excerpts: ex(2), survey: { counsel: false } }).includes("토요일"));
  const noSelf = reportPages({ ...base, excerpts: ex(10), selfcheck: false });
  assert.ok(!noSelf.some((p) => p.includes("학생용")));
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
  assert.match(a, /11월에는 원과 부채꼴, 다면체/);
  assert.match(a, /원과 부채꼴 단원은 실수가 적어/);
  assert.match(a, /다면체 단원은 아직 다지는 중/);
  assert.match(a, /「회전체의 단면」/);
  assert.match(a, /도원이와 함께/);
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
