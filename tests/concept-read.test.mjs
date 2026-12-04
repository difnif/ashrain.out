// node tests/concept-read.test.mjs — 개념 읽기 자취 · 읽는 시간 어림(src/lib/conceptRead.js) 검사. 실패 시 exit 1.
import assert from "node:assert/strict";
import { READ_KEY, READ_MAX, DONE_FRAC, loadReads, pruneReads, getRead, markSeen, setLast, markDone, progressOf, readingStats } from "../src/lib/conceptRead.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e).split("\n").join("\n      ")); }
}
const fakeStore = (init = {}) => {
  const m = { ...init };
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, dump: () => m };
};

test("상수 — 저장 칸 이름 · 기억 수 · 끝까지 읽음 기준", () => {
  assert.equal(READ_KEY, "ash.conceptRead"); assert.equal(READ_MAX, 400); assert.equal(DONE_FRAC, 0.6);
});

test("loadReads — 없음 · 깨짐 · 배열이면 빈 칸", () => {
  assert.deepEqual(loadReads(fakeStore()), {});
  assert.deepEqual(loadReads(fakeStore({ [READ_KEY]: "{깨짐" })), {});
  assert.deepEqual(loadReads(fakeStore({ [READ_KEY]: "[1,2]" })), {});
});

test("markSeen — 새 단락만 true, 같은 단락은 겹쳐 쌓지 않음, last 도 옮김", () => {
  const s = fakeStore();
  assert.equal(markSeen("m1-1-01", "b1", 5, s), true);
  assert.equal(markSeen("m1-1-01", "b1", 5, s), false);
  assert.equal(markSeen("m1-1-01", "b2", 5, s), true);
  const r = getRead("m1-1-01", s);
  assert.deepEqual(r.seen, ["b1", "b2"]); assert.equal(r.n, 5); assert.equal(r.last, "b2"); assert.equal(r.done, false);
});

test("setLast · markDone — 이어 읽기 자리, 끝까지 읽음은 한 번만 true", () => {
  const s = fakeStore();
  setLast("h1-1-03", "b4", 7, s);
  assert.equal(getRead("h1-1-03", s).last, "b4");
  assert.equal(markDone("h1-1-03", 7, s), true);
  assert.equal(markDone("h1-1-03", 7, s), false);
  assert.equal(getRead("h1-1-03", s).done, true);
  assert.equal(getRead("없는-개념", s), null);
});

test("progressOf — 지금 본문에 없는 단락은 세지 않음", () => {
  const rec = { seen: ["a", "b", "zz"], n: 4, done: false };
  assert.deepEqual(progressOf(rec, ["a", "b", "c", "d"]), { seen: 2, n: 4, frac: 0.5, done: false });
  assert.deepEqual(progressOf(null, ["a"]), { seen: 0, n: 1, frac: 0, done: false });
  assert.deepEqual(progressOf(rec), { seen: 3, n: 4, frac: 0.75, done: false });
});

test("pruneReads — 오래된 것부터 지워 max 개", () => {
  const all = { a: { at: 1 }, b: { at: 3 }, c: { at: 2 } };
  assert.deepEqual(Object.keys(pruneReads(all, 2)).sort(), ["b", "c"]);
  assert.equal(pruneReads(all, 5), all);
});

test("readingStats — 글자 수(꾸밈 표지 · 띄어쓰기 빼고) · 그림 · 분(최소 1)", () => {
  const blocks = [
    { type: "text", lines: ["**정수**는 ==양의 정수== 0, 음의 정수", "", "[[fig:a]]"] },
    { type: "definition", term: "유리수", text: "분수로 나타낼 수 있는 수", lines: ["[[av:x1]]"] },
    { type: "warning", items: ["0으로는 나눌 수 없어요"] },
    { type: "check", question: "−3은 정수일까?" },
  ];
  const st = readingStats(blocks);
  assert.equal(st.figs, 2); assert.equal(st.n, 4); assert.equal(st.min, 1);
  assert.equal(st.chars, "정수는양의정수0,음의정수".length + "유리수".length + "분수로나타낼수있는수".length + "0으로는나눌수없어요".length + "−3은정수일까?".length);
  const long = [{ type: "text", lines: [Array.from({ length: 2000 }, () => "가").join("")] }];
  assert.equal(readingStats(long).min, 5);
  assert.equal(readingStats(null).n, 0);
});

console.log(`\n${n - failed}/${n} passed`);
if (failed) process.exit(1);
