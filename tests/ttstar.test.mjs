// 강사도구 — 별표(학생이 몰라서 스스로 별표 친 문항 — 틀림으로 셈, 깜빡하고 안 푼 것은 안 풂) (node --test tests/ttstar.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { summarize, resCode, baseRes, everWrong, gradingStats } from "../src/apps/seirocco/tt/logic.js";
import { pointsMap, scoreOf } from "../src/apps/seirocco/tt/score.js";
import { summarize as reportSum, itemStates } from "../src/apps/seirocco/tt/reportcore.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("결과 코드 — 별표 = 틀림 + starred, 풀어 줌 = 맞음 + taught", () => {
  assert.equal(resCode({ result: "X", starred: true }), "S");
  assert.equal(resCode({ result: "X" }), "X");
  assert.equal(resCode({ result: "O", taught: true }), "T");
  assert.equal(resCode({ result: "O", starred: true }), "O");        // 맞음에 붙은 별표는 없는 셈
  assert.equal(resCode({ result: "U" }), "U");
  assert.equal(resCode(null), "");
  assert.equal(resCode({}), "");
  assert.deepEqual(["O", "X", "U", "P", "T", "S", ""].map(baseRes), ["O", "X", "U", "P", "O", "X", ""]);
});

test("요약 — 별표는 X 안에 들고 S로 따로도 셈, 안 풂과는 따로", () => {
  const s = summarize([{ mark: { result: "O" } }, { mark: { result: "X", starred: true } }, { mark: { result: "X" } }, { mark: { result: "U" } },
    { mark: { result: "O", taught: true } }, { mark: null }]);
  assert.deepEqual(s, { O: 2, X: 2, U: 1, P: 0, T: 1, S: 1, TX: 0, none: 1, total: 6 });
});

test("다시 풀기 · 오답 · 점수 — 별표는 틀림과 똑같음", () => {
  const sessions = [{ no: 1, round: 1, kind: "solve" }];
  const marks = [{ id: 1, session_no: 1, seq: 1, result: "O" }, { id: 2, session_no: 1, seq: 2, result: "X", starred: true }, { id: 3, session_no: 1, seq: 3, result: "U" }];
  const g = gradingStats(marks, sessions, 3);
  assert.equal(g.n_retry, 2);                        // 별표 2번 + 안 풂 3번이 다시 풀 문항
  assert.equal(g.summary.S, 1);
  assert.deepEqual([...everWrong(marks, sessions)], [2]);
  const pm = pointsMap([{ seq: 1, points: 3 }, { seq: 2, points: 4 }, { seq: 3, points: 5 }]);
  const mk = new Map(marks.map((m) => [m.seq, m]));
  assert.equal(scoreOf(pm, (q) => mk.get(q) || null).got, 3);      // 별표 · 안 풂 = 0점
});

test("보고서 — 처음 풀 때 별표 친 수(처음 틀린 것 가운데)", () => {
  const m = (result, x = {}) => ({ result, day: "2026-11-03", ...x });
  const g = { id: 1, print: { title: "가짜 프린트", code: "ABCDEF", kind: "registered", pages: 1 },
    items: [1, 2, 3].map((seq) => ({ seq, label: String(seq), tag: "기울기", rate: "", page: null, bbox: null, hash: "h" + seq })),
    byRound: new Map([[1, new Map([[1, m("O")], [2, m("X", { starred: true })], [3, m("X")]])], [2, new Map([[2, m("O")], [3, m("X", { starred: true })]])]]) };
  const st = itemStates(g);
  assert.deepEqual(st.map((x) => [x.first, x.final, x.starred, x.firstStarred]), [["O", "O", false, false], ["X", "O", true, true], ["X", "X", true, false]]);
  const s = reportSum([], [g], []);
  assert.equal(s.rates.wrong1, 2);
  assert.equal(s.rates.starred1, 1);
  assert.equal(s.rates.fixedN, 1);
});

// SQL — 세 파일의 매기는 함수가 글자 하나까지 같아야 어느 것을 먼저 돌려도 결과가 같다
const fnOf = (file, name) => {
  const src = fs.readFileSync(path.join(ROOT, "supabase", file), "utf8");
  const m = new RegExp(`^create or replace function public\\.${name}\\(.*?^end \\$\\$;$`, "ms").exec(src);
  return m ? m[0] : null;
};
test("SQL — 풀어 줌 · 부분점수 · 별표 파일의 같은 함수는 똑같음", () => {
  for (const name of ["tt_mark", "tt_mark_round", "tt_relayout_items"]) {
    const star = fnOf("2026-12_tt_star.sql", name);
    assert.ok(star, name);
    assert.equal(fnOf("2026-11_tt_taught.sql", name), star, `${name}: 2026-11_tt_taught.sql 이 별표 파일과 달라요`);
  }
  assert.equal(fnOf("2026-12_tt_mark_points.sql", "tt_relayout_items"), fnOf("2026-12_tt_star.sql", "tt_relayout_items"));
  assert.match(fnOf("2026-12_tt_star.sql", "tt_mark"), /when 'S' then 'X'/);
  assert.match(fnOf("2026-12_tt_star.sql", "tt_mark_round"), /'O', 'X', 'U', 'T', 'S'/);
  assert.match(fnOf("2026-12_tt_star.sql", "tt_relayout_items"), /coalesce\(m\.starred, false\)/);
  for (const f of ["2026-11_tt_taught.sql", "2026-12_tt_mark_points.sql", "2026-12_tt_star.sql"])
    assert.match(fs.readFileSync(path.join(ROOT, "supabase", f), "utf8"), /add column if not exists starred boolean not null default false/, f);
});
