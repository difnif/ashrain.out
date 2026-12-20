// 강사도구 — 「풀어 줌 — 틀림」(TX: 풀어 줬는데 틀린 문항, 틀림이 먼저) · 채점 코멘트 (node --test tests/tttaughtx.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { summarize, resCode, baseRes } from "../src/apps/seirocco/tt/logic.js";
import { itemStates } from "../src/apps/seirocco/tt/reportcore.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("결과 코드 — 틀림 + taught = TX, 셈은 틀림", () => {
  assert.equal(resCode({ result: "X", taught: true }), "TX");
  assert.equal(resCode({ result: "X", taught: true, starred: true }), "TX");      // 풀어 줌 표시가 별표보다 먼저 보임(둘 다 틀림)
  assert.equal(resCode({ result: "O", taught: true }), "T");
  assert.equal(baseRes("TX"), "X");
});

test("요약 — TX는 X 안에 들고 따로도 셈, 맞음 풀어 줌(T)과 섞이지 않음", () => {
  const s = summarize([{ mark: { result: "X", taught: true } }, { mark: { result: "O", taught: true } }, { mark: { result: "X" } }]);
  assert.equal(s.X, 2);
  assert.equal(s.O, 1);
  assert.equal(s.TX, 1);
  assert.equal(s.T, 1);
});

test("보고서 — 풀어 줬어도 마지막이 틀림이면 틀림", () => {
  const byRound = new Map([[1, new Map([[1, { result: "X", taught: true }]])]]);
  const [st] = itemStates({ id: 1, items: [{ seq: 1 }], byRound });
  assert.equal(st.final, "X");
  assert.equal(st.taught, true);
});

test("DB 파일 — 두 함수가 'TX'를 「X + 풀어 줌」으로 받고 코멘트 칸을 만듦", () => {
  const sql = fs.readFileSync(path.join(ROOT, "supabase/2026-12_tt_taught_wrong_comment.sql"), "utf8");
  assert.match(sql, /add column if not exists comment text/);
  assert.match(sql, /function public\.tt_mark\(/);
  assert.match(sql, /function public\.tt_mark_round\(/);
  assert.equal((sql.match(/when 'TX' then 'X'/g) || []).length, 2);
  assert.equal((sql.match(/in \('T', 'TX'\)/g) || []).length, 2);
});
