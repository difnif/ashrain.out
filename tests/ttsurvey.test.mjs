// 강사도구 — 설문 프린트 응답 적기(surveycore.js): 등록 정보 간추리기 · 설문인지 · 문항 맞추기 · 응답 꼴 · 확인 문항 · 요약 · 모아 보기 · 표
// (node --test tests/ttsurvey.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { compactSurvey, surveyInfo, surveyOn, surveyItems, cleanResponse, isRecorded, checkPick, isCheck, surveySummary, tallyItems, responsesCsv }
  from "../src/apps/seirocco/tt/surveycore.js";

// 보관함 등록 정보(print.json manifest)와 같은 꼴 — 초등판(가 · 나 · 다, 직접 쓰기) · 중등판(①~④ + 보기 글, 확인 문항)
const ELEM = { kind: "ashrain.print", survey: true, record: "pick", items: [
  { no: "1", choice: true, survey: true, record: "pick", options: ["가", "나", "다"], answer: "", q: "가장 깊은 질문은?" },
  { no: "2", choice: true, survey: true, record: "pick", options: ["1", "2", "3", "4", "5"], answer: "" },
  { no: "3", choice: false, survey: true, record: "free", options: [], answer: "" },
] };
const MID = { survey: true, items: [
  { no: "1", choice: true, record: "pick", options: ["①", "②", "③", "④"], option_text: ["ㄱ", "ㄴ", "ㄷ", "ㄹ"], answer: "", kind: "obj" },
  { no: "11", choice: true, record: "pick", options: ["①", "②", "③"], option_text: ["(가)는 짧다.", "탈레스가 이집트를 찾았다고 전해진다.", "③"], answer: "①", kind: "lit" },
  { no: "60", choice: false, record: "free", options: [], answer: "(평균) 기다리는 시간", kind: "lit" },
] };
// 등록한 뒤의 문항 줄(tt_print_items) — 고르는 문항 정답은 「1」~「5」로 들어 있음(등록 때 ①→1)
const midRows = [
  { seq: 1, label: "1", png: "items/001.png", choice: true, answer: "" },
  { seq: 2, label: "11", png: "items/002.png", choice: true, answer: "1" },
  { seq: 3, label: "60", png: "items/003.png", choice: false, answer: "(평균) 기다리는 시간" },
];

test("등록 정보 간추리기 — 고르는 문항 · 직접 쓰기 · 보기 글, 설문이 아니면 null", () => {
  const sv = compactSurvey(MID);
  assert.equal(sv.v, 1);
  assert.deepEqual(sv.items[0], { no: "1", rec: "pick", opts: ["①", "②", "③", "④"], txt: ["ㄱ", "ㄴ", "ㄷ", "ㄹ"] });
  assert.deepEqual(sv.items[2], { no: "60", rec: "free", opts: [], txt: [] });
  assert.equal(compactSurvey({ items: MID.items }), null, "survey 표시가 없으면 설문 아님");
  assert.equal(compactSurvey({ survey: true, items: [] }), null);
  assert.equal(compactSurvey(null), null);
  const e = compactSurvey(ELEM);
  assert.deepEqual(e.items.map((x) => x.rec), ["pick", "pick", "free"]);
  assert.deepEqual(e.items[0].txt, [], "보기 글이 없으면 빈 것");
});

test("설문인지 — options.survey 가 먼저, 없으면 보관함 등록 정보(옛 등록)", () => {
  assert.equal(surveyOn({ method: "manifest", mode: "items" }), false);
  assert.equal(surveyOn(null), false);
  assert.equal(surveyOn({ library: { manifest: MID } }), true, "옛 등록 — 보관함 등록 정보로");
  assert.equal(surveyOn({ library: { manifest: { items: MID.items } } }), false);
  const own = { survey: { v: 1, items: [{ no: "1", rec: "free", opts: [], txt: [] }] }, library: { manifest: MID } };
  assert.equal(surveyInfo(own).items.length, 1, "등록 때 넣은 것이 먼저");
});

test("문항 맞추기 — 번호(label)로 · 보기 글 붙인 단추 글 · 정답은 확인 문항만", () => {
  const its = surveyItems({ library: { manifest: MID } }, midRows);
  assert.equal(its.length, 3);
  assert.deepEqual(its[0], { seq: 1, label: "1", png: "items/001.png", rec: "pick", opts: ["①", "②", "③", "④"], optl: ["① ㄱ", "② ㄴ", "③ ㄷ", "④ ㄹ"], answer: "" });
  assert.deepEqual(its[1].optl, ["① (가)는 짧다.", "② 탈레스가 이집트를 찾았다고 전해진다.", "③"], "보기 글이 기호와 같으면 기호만");
  assert.equal(its[1].answer, "1");
  assert.equal(its[2].rec, "free"); assert.deepEqual(its[2].opts, []);
  // 번호가 안 맞으면 같은 차례로
  const odd = surveyItems({ library: { manifest: MID } }, [{ seq: 1, label: "가", png: null, answer: "" }]);
  assert.deepEqual(odd[0].opts, ["①", "②", "③", "④"]);
  assert.deepEqual(surveyItems({}, midRows), [], "설문이 아니면 빈 것");
});

test("응답 꼴 — 고를 수 없는 기호는 비움 · 고르는 문항엔 글 없음 · 비움은 고른 것이 없을 때만 · 다 비면 null", () => {
  const [a, b, c] = surveyItems({ library: { manifest: MID } }, midRows);
  assert.deepEqual(cleanResponse(a, { pick: "②", why: "  깊어서 " }), { pick: "②", text: "", why: "깊어서", blank: false });
  assert.deepEqual(cleanResponse(a, { pick: "⑤" }), null, "없는 기호");
  assert.deepEqual(cleanResponse(a, { pick: "가", text: "글" }), null, "고르는 문항엔 글을 받지 않음");
  assert.deepEqual(cleanResponse(c, { text: " 기다림 ", pick: "①" }), { pick: "", text: "기다림", why: "", blank: false });
  assert.deepEqual(cleanResponse(b, { blank: true }), { pick: "", text: "", why: "", blank: true });
  assert.deepEqual(cleanResponse(b, { blank: true, pick: "①" }), { pick: "①", text: "", why: "", blank: false }, "고른 것이 있으면 비움 아님");
  assert.equal(cleanResponse(c, { text: "   ", why: "" }), null);
  assert.equal(cleanResponse(c, { why: "x".repeat(1500) }).why.length, 1000);
});

test("기록했나 · 확인 문항 견주기(① ↔ 1)", () => {
  const [a, b, c] = surveyItems({ library: { manifest: MID } }, midRows);
  assert.equal(isRecorded(a, { pick: "①" }), true);
  assert.equal(isRecorded(a, { why: "까닭만" }), false);
  assert.equal(isRecorded(c, { text: "글" }), true);
  assert.equal(isRecorded(c, { blank: true }), true, "비움도 적은 것");
  assert.equal(isRecorded(a, null), false);
  assert.equal(checkPick(b, "①"), true);
  assert.equal(checkPick(b, "②"), false);
  assert.equal(checkPick(b, ""), null);
  assert.equal(checkPick(a, "①"), null, "정답 없는 문항은 견주지 않음");
  assert.equal(checkPick(c, "기다림"), null, "쓰는 문항은 견주지 않음(예상 답만 보여 줌)");
  assert.equal(checkPick({ rec: "pick", answer: "②" }, "②"), true);
  assert.equal(isCheck(b) && isCheck(c) && !isCheck(a), true);
});

test("한 학생 요약 — 적음 · 비움 · 확인 문항 맞은 수", () => {
  const its = surveyItems({ library: { manifest: MID } }, midRows);
  const s = surveySummary(its, [{ seq: 1, pick: "②" }, { seq: 2, pick: "③" }, { seq: 3, blank: true }]);
  assert.deepEqual(s, { total: 3, done: 3, blank: 1, n_check: 1, chk: 1, ok: 0 });
  const m = new Map([[2, { pick: "①" }]]);
  assert.deepEqual(surveySummary(its, m), { total: 3, done: 1, blank: 0, n_check: 1, chk: 1, ok: 1 });
  assert.deepEqual(surveySummary(its, []), { total: 3, done: 0, blank: 0, n_check: 1, chk: 0, ok: 0 });
});

test("모아 보기 — 문항마다 기호별 수 · 비움 · 쓴 글과 까닭", () => {
  const its = surveyItems({ library: { manifest: ELEM } }, [
    { seq: 1, label: "1", answer: "" }, { seq: 2, label: "2", answer: "" }, { seq: 3, label: "3", answer: "" }]);
  const rows = [
    { student_id: 7, seq: 1, pick: "나", why: "궁금해서" }, { student_id: 8, seq: 1, pick: "나", why: "" }, { student_id: 9, seq: 1, blank: true },
    { student_id: 7, seq: 3, text: "왜 그럴까?", why: "" }, { student_id: 8, seq: 99, pick: "가" },
  ];
  const t = tallyItems(its, rows);
  assert.deepEqual(t[0].counts, [["가", 0], ["나", 2], ["다", 0]]);
  assert.equal(t[0].blank, 1);
  assert.deepEqual(t[0].notes, [{ sid: 7, pick: "나", text: "", why: "궁금해서" }], "까닭이 있는 것만 글 목록에");
  assert.deepEqual(t[1].counts.map(([o]) => o), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(t[2].notes, [{ sid: 7, pick: "", text: "왜 그럴까?", why: "" }]);
  assert.equal(t.length, 3, "없는 문항 줄은 버림");
});

test("표(CSV) — 학생 이름 차례 · 문항 차례, 쉼표 · 따옴표 · 줄바꿈 감싸기, 확인 문항 맞음 · 틀림", () => {
  const its = surveyItems({ library: { manifest: MID } }, midRows);
  const names = new Map([[2, "나학생"], [1, "가학생"]]);
  const csv = responsesCsv(its, [
    { student_id: 2, seq: 2, pick: "①", why: "글에 \"나와\" 있어서, 골랐다" },
    { student_id: 1, seq: 3, text: "기다리는\n시간" },
    { student_id: 1, seq: 1, pick: "②" },
  ], names);
  const lines = csv.replace(/^﻿/, "").split("\r\n");
  assert.equal(lines[0], "학생,번호,고른 것,쓴 글,까닭,비움,확인 문항");
  assert.equal(lines[1], "가학생,1,②,,,,");
  assert.equal(lines[2], "가학생,60,,\"기다리는\n시간\",,,");
  assert.equal(lines[3], "나학생,11,①,,\"글에 \"\"나와\"\" 있어서, 골랐다\",,맞음");
  assert.ok(csv.startsWith("﻿"), "엑셀이 한글을 알아보게 BOM");
});
