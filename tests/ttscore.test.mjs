// 강사도구 — 배점 점수 환산 · 부분점수 · 감점 (node --test tests/ttscore.test.mjs) — 가짜 시험(선택형 3 · 서답형 2, 서2는 하위 문제 2개)
import { test } from "node:test";
import assert from "node:assert/strict";
import { pointsMap, partPointsOf, itemScore, scoreOf, gradingScores, scoreBrief, itemsScore, marksUpTo, fmtPts, scoreText, canPoint } from "../src/apps/seirocco/tt/score.js";

// 1~3 선택형(3 · 4 · 5점), 서1(4점), 서2 (1) · (2) — 나누기 전 배점 7점이 첫 줄에만 (보관함에서 나눠 등록한 모양)
const items = [
  { seq: 1, label: "1", png: "items/001.png", points: 3, choice: true },
  { seq: 2, label: "2", png: "items/002.png", points: 4, choice: true },
  { seq: 3, label: "3", png: "items/003.png", points: 5, choice: true },
  { seq: 4, label: "서1", png: "items/004.png", points: 4 },
  { seq: 5, label: "서2 (1)", png: "items/005.png", points: 7 },
  { seq: 6, label: "서2 (2)", png: "items/005.png", points: null },
];
const opts = { library: { manifest: { items: [{ no: "서1", points: 4 }, { no: "서2", points: 7, part_points: [3, 4] }] } } };

test("점수를 세는 프린트 — 배점이 없거나 모두 1점이면 세지 않음", () => {
  assert.equal(pointsMap([{ seq: 1, points: null }, { seq: 2 }]), null);
  assert.equal(pointsMap([{ seq: 1, points: 1 }, { seq: 2, points: 1 }]), null);
  assert.equal(pointsMap([]), null);
  const pm = pointsMap([{ seq: 1, points: 2 }, { seq: 2, points: 2 }]);       // 50문항 × 2점 = 100점 같은 것은 셈
  assert.equal(pm.max, 4);
});

test("하위 문제 배점 — 보관함 part_points · 없으면 고르게 나눈 어림", () => {
  assert.deepEqual(partPointsOf(opts), { 서2: [3, 4] });
  assert.deepEqual(partPointsOf({ library: { manifest: { items: [{ no: "서2", part_points: [3] }, { no: "서3", part_points: [2, "x"] }] } } }), {});
  assert.deepEqual(partPointsOf(null), {});
  const pm = pointsMap(items, partPointsOf(opts));
  assert.equal(pm.max, 23);
  assert.equal(pm.est, false);
  assert.deepEqual([5, 6].map((s) => pm.items.get(s).pts), [3, 4]);
  assert.deepEqual(pm.groups.get(5), { max: 7, seqs: [5, 6], est: false, base: "서2" });
  // 등록 정보가 없으면 7점을 둘로 고르게(어림) — 부분점수는 문제 배점까지 적을 수 있음
  const pe = pointsMap(items);
  assert.equal(pe.est, true);
  assert.deepEqual([5, 6].map((s) => pe.items.get(s)), [{ pts: 3.5, est: true, cap: 7, g: 5 }, { pts: 3.5, est: true, cap: 7, g: 5 }]);
  // 하위 문제 배점 합이 문제 배점과 다르면 쓰지 않음
  assert.equal(pointsMap(items, { 서2: [3, 3] }).est, true);
  // 줄마다 배점이 이미 있으면(새로 등록한 것) 그대로
  const own = items.map((it) => (it.seq === 5 ? { ...it, points: 2 } : it.seq === 6 ? { ...it, points: 5 } : it));
  assert.deepEqual([5, 6].map((s) => pointsMap(own).items.get(s).pts), [2, 5]);
});

test("문항 점수 — 맞음 · 틀림 · 안 풂 · 부분점수 · 감점", () => {
  const ip = { pts: 6, cap: 6 };
  assert.equal(itemScore(ip, { result: "O" }), 6);
  assert.equal(itemScore(ip, { result: "X" }), 0);
  assert.equal(itemScore(ip, { result: "U" }), 0);
  assert.equal(itemScore(ip, null), null);
  assert.equal(itemScore(ip, { result: "P" }), null);              // 넘어감은 세지 않음
  assert.equal(itemScore(ip, { result: "X", score: 4 }), 4);        // 틀렸지만 부분점수
  assert.equal(itemScore(ip, { result: "O", score: "5" }), 5);      // 맞았지만 풀이가 모자라 5점
  assert.equal(itemScore(ip, { result: "O", deduct: 1 }), 5);       // 감점
  assert.equal(itemScore(ip, { result: "X", score: 2, deduct: 3 }), 0);    // 0 아래로는 안 감
  assert.equal(itemScore(ip, { result: "X", score: 9 }), 6);        // 배점을 넘으면 배점
  assert.equal(itemScore(ip, { result: "O", score: null, deduct: "" }), 6);
  assert.equal(canPoint({ result: "U" }), false);
  assert.equal(canPoint({ result: "X" }), true);
});

test("점수 합 — 남음 · 부분점수 · 감점 · 어림 표시 · 문제 배점을 넘지 않음", () => {
  const pm = pointsMap(items, partPointsOf(opts));
  const mk = { 1: { result: "O" }, 2: { result: "X" }, 3: { result: "O", deduct: 1 }, 4: { result: "X", score: 2 }, 5: { result: "O" } };
  const s = scoreOf(pm, (seq) => mk[seq] || null);
  assert.deepEqual(s, { got: 3 + 0 + 4 + 2 + 3, max: 23, n: 5, left: 1, partial: 1, deduct: 1, est: false });
  assert.equal(scoreText(s), "12점");
  assert.equal(scoreText(s, true), "12 / 23점");
  // 어림 배점: 서2 (1)만 맞으면 3.5점 · 어림 표시
  const pe = pointsMap(items);
  const se = scoreOf(pe, (seq) => ({ ...mk, 6: { result: "X" } })[seq] || null);
  assert.equal(se.got, 3 + 4 + 2 + 3.5);
  assert.equal(se.est, true);
  // 둘 다 맞으면 어림이 아님(7점), 하위 문제마다 부분점수를 크게 적어도 문제 배점 7점까지
  assert.equal(scoreOf(pe, (seq) => (seq >= 5 ? { result: "O" } : null)).est, false);
  assert.equal(scoreOf(pe, (seq) => (seq >= 5 ? { result: "O" } : null)).got, 7);
  assert.equal(scoreOf(pe, (seq) => (seq >= 5 ? { result: "X", score: 5 } : null)).got, 7);
  // 소수 배점
  assert.equal(fmtPts(0.1 + 0.2), "0.3");
  assert.equal(scoreOf(pointsMap([{ seq: 1, points: 3.3 }, { seq: 2, points: 4.4 }]), () => ({ result: "O" })).got, 7.7);
});

test("차마다 점수 — 1차(처음 푼 점수) · 2차까지 · 지금", () => {
  const pm = pointsMap(items, partPointsOf(opts));
  const sessions = [{ no: 1, round: 1, kind: "solve" }, { no: 2, round: 2, kind: "retry", targets: [2, 6] }];
  const marks = [
    { id: 1, session_no: 1, seq: 1, result: "O" }, { id: 2, session_no: 1, seq: 2, result: "X" }, { id: 3, session_no: 1, seq: 3, result: "O" },
    { id: 4, session_no: 1, seq: 4, result: "O", deduct: 1 }, { id: 5, session_no: 1, seq: 5, result: "O" }, { id: 6, session_no: 1, seq: 6, result: "X", score: 1 },
    { id: 7, session_no: 2, seq: 2, result: "O" }, { id: 8, session_no: 2, seq: 6, result: "O" },
    { id: 9, session_no: 2, seq: 1, result: "X" },            // 2차 다시 풀 문항이 아닌 기록은 셈하지 않음
  ];
  const g = gradingScores(pm, marks, sessions);
  assert.equal(g.score1.got, 3 + 0 + 5 + 3 + 3 + 1);
  assert.equal(g.score.got, 3 + 4 + 5 + 3 + 3 + 4);
  assert.deepEqual(g.rounds.map((r) => r.round), [1, 2]);
  assert.equal(marksUpTo(marks, sessions, 1).get(2).result, "X");
  assert.deepEqual(scoreBrief(pm, marks, sessions), { score: g.score, score1: g.score1 });
  assert.deepEqual(scoreBrief(null, marks, sessions), {});
  // 화면이 들고 있는 문항으로 셈해도 같음
  const its = items.map((it) => {
    const ms = marks.filter((m) => m.seq === it.seq && (m.session_no === 1 || sessions[1].targets.includes(m.seq)));
    const rounds = ms.map((m) => ({ round: m.session_no, result: m.result, score: m.score ?? null, deduct: m.deduct ?? null }));
    return { ...it, mark: rounds[rounds.length - 1] || null, rounds };
  });
  assert.equal(itemsScore(pm, its).got, g.score.got);
  assert.equal(itemsScore(pm, its, 1).got, g.score1.got);
});
