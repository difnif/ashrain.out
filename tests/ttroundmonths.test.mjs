// 강사도구 — 채점 데이터의 달(「몇 월 데이터」): 달 글자 · 고를 달 · 차마다 묶기 (node --test tests/ttroundmonths.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { ymOf, validYm, addYm, ymLabel, monthChoices, roundsOfSessions } from "../src/apps/seirocco/tt/logic.js";

test("달 글자 — YYYY-MM", () => {
  assert.equal(ymOf("2026-11-28"), "2026-11");
  assert.equal(ymOf(null), "");
  assert.ok(validYm("2026-12") && !validYm("2026-13") && !validYm("2026-1") && !validYm(""));
  assert.equal(addYm("2026-01", -1), "2025-12");
  assert.equal(addYm("2026-11", 2), "2027-01");
  assert.equal(ymLabel("2026-11", "2026-12-01"), "11월");
  assert.equal(ymLabel("2025-12", "2026-01-05"), "2025년 12월");      // 올해가 아니면 해도
  assert.equal(ymLabel("bad", "2026-12-01"), "");
});

test("채점 완료 때 고를 달 — 지난달 · 이번 달 + 채점한 달 · 정한 달", () => {
  assert.deepEqual(monthChoices("2026-12-01"), ["2026-11", "2026-12"]);
  assert.deepEqual(monthChoices("2026-01-03", "2025-12"), ["2025-12", "2026-01"]);       // 1월 초 — 지난달은 작년 12월
  assert.deepEqual(monthChoices("2026-12-01", "2026-10", null, "x"), ["2026-10", "2026-11", "2026-12"]);
});

test("차마다 묶기 — 회차 여럿 · 다시 풀기 · 마지막으로 손댄 때", () => {
  const ss = [
    { grading_id: 7, no: 1, round: 1, kind: "solve", targets: null, started_at: "2026-11-27T10:00:00Z", ended_at: "2026-11-27T10:30:00Z" },
    { grading_id: 7, no: 2, round: 1, kind: "solve", targets: null, started_at: "2026-11-28T09:00:00Z", ended_at: null },    // 이어서 채점(안 닫음)
    { grading_id: 7, no: 3, round: 2, kind: "retry", targets: [3, 5], started_at: "2026-12-01T08:00:00Z", ended_at: "2026-12-01T08:20:00Z" },
    { grading_id: 9, no: 1, started_at: "2026-11-30T01:00:00Z", ended_at: "2026-11-30T02:00:00Z" },                          // round 없으면 1차
  ];
  const r = roundsOfSessions(ss);
  assert.deepEqual(r.map((x) => [x.grading_id, x.round, x.kind, x.sessions]), [[7, 1, "solve", 2], [7, 2, "retry", 1], [9, 1, "solve", 1]]);
  assert.equal(r[0].started, "2026-11-27T10:00:00Z");
  assert.equal(r[0].at, "2026-11-28T09:00:00Z");          // 닫지 않은 회차는 연 때
  assert.deepEqual(r[1].targets, [3, 5]);
  assert.equal(r[1].at, "2026-12-01T08:20:00Z");
  assert.deepEqual(roundsOfSessions([]), []);
});
