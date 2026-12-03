// node tests/concept-read.test.mjs — 개념 읽기 자취 · 읽는 시간 어림(src/lib/conceptRead.js) 검사. 실패 시 exit 1.
import assert from "node:assert/strict";
import {
  READ_KEY, READ_USERS_KEY, READ_USERS_MAX, READ_MAX, DONE_FRAC, SEEN_MAX, loadReads, pruneReads, getRead, markSeen, setLast, markDone, progressOf, readingStats,
  setReadUser, readUser, readKeyOf, dirtyRead, dirtyIds, clearDirty, latestRead, mergeRead, aheadOf, rowToRec, mergeServerRows, pushArgs,
} from "../src/lib/conceptRead.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e).split("\n").join("\n      ")); }
}
const fakeStore = (init = {}) => {
  const m = { ...init };
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, dump: () => m };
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

// ── 서버와 맞추기(12-04) — 계정 칸 · 보낼 것 표시 · 합치기 ──

test("markSeen — 이미 본 단락이면 아무것도 적지 않음(at 그대로) · 새로 적으면 보낼 것", () => {
  const s = fakeStore();
  markSeen("m2-1-03", "b1", 7, s);
  const at1 = loadReads(s)["m2-1-03"].at, raw1 = s.dump()[READ_KEY];
  assert.equal(markSeen("m2-1-03", "b1", 7, s), false);
  assert.equal(s.dump()[READ_KEY], raw1, "다시 본 단락은 저장을 건드리지 않는다");
  assert.equal(loadReads(s)["m2-1-03"].at, at1);
  assert.equal(dirtyRead("m2-1-03", s).seen.length, 1);
  assert.equal(setLast("m2-1-03", "b1", 7, s), false, "같은 자리면 false");
  assert.equal(setLast("m2-1-03", "b2", 7, s), true);
});

test("보낼 것 표시 — dirtyIds 최근 순 · clearDirty 는 보내는 사이에 안 바뀌었을 때만", () => {
  const s = fakeStore({ [READ_KEY]: JSON.stringify({ a: { seen: ["b1"], at: 5, dirty: 1 }, b: { seen: [], at: 9, dirty: 1 }, c: { seen: ["b1"], at: 7 } }) });
  assert.deepEqual(dirtyIds(s), ["b", "a"]);
  assert.equal(dirtyRead("c", s), null);
  assert.equal(clearDirty("a", 4, s), false, "보내는 사이에 바뀌었으면(at 다름) 남긴다");
  assert.equal(clearDirty("a", 5, s), true);
  assert.equal(dirtyRead("a", s), null);
  assert.equal(getRead("a", s).seen[0], "b1", "자취는 그대로");
  assert.deepEqual(dirtyIds(s), ["b"]);
  assert.equal(getRead("b", s).dirty, undefined, "getRead 모양에는 표시가 없다");
});

test("setReadUser — 계정 칸으로 바꾸고, 로그인 전 자취는 그 계정으로 옮겨 보낼 것으로", () => {
  const s = fakeStore({ [READ_KEY]: JSON.stringify({ "m1-1-01": { seen: ["b1", "b2"], n: 6, last: "b2", at: 10 } }) });
  try {
    setReadUser("u-1", s);
    assert.equal(readUser(), "u-1");
    assert.equal(s.dump()[READ_KEY], undefined, "로그인 전 칸은 비운다");
    assert.ok(s.dump()[readKeyOf("u-1")]);
    assert.deepEqual(getRead("m1-1-01", s).seen, ["b1", "b2"]);
    assert.ok(dirtyRead("m1-1-01", s), "옮긴 자취는 서버로 보낸다");
    markSeen("m1-1-02", "b1", 5, s);
    assert.ok(JSON.parse(s.dump()[readKeyOf("u-1")])["m1-1-02"], "새 자취는 계정 칸에");
    setReadUser("u-2", s);
    assert.equal(getRead("m1-1-01", s), null, "다른 계정은 남의 자취를 보지 않는다");
    setReadUser("u-1", s);
    assert.ok(getRead("m1-1-02", s));
  } finally { setReadUser(null); }
  assert.equal(readUser(), null);
});

test("setReadUser — 한 기기에 계정 칸은 최근 READ_USERS_MAX 명만", () => {
  const s = fakeStore();
  try {
    for (let i = 1; i <= READ_USERS_MAX + 2; i++) { setReadUser(`u${i}`, s); markSeen("x", "b1", 1, s); }
    const users = JSON.parse(s.dump()[READ_USERS_KEY]);
    assert.equal(users.length, READ_USERS_MAX);
    assert.equal(users[0], `u${READ_USERS_MAX + 2}`);
    assert.equal(s.dump()[readKeyOf("u1")], undefined, "가장 오래된 계정 칸은 지운다");
    assert.equal(s.dump()[readKeyOf("u2")], undefined);
    assert.ok(s.dump()[readKeyOf("u3")]);
    setReadUser("u4", s);
    assert.equal(JSON.parse(s.dump()[READ_USERS_KEY])[0], "u4", "다시 쓰면 맨 앞으로");
  } finally { setReadUser(null); }
});

test("mergeRead — 본 단락 합집합 · 자리와 단락 수는 나중 것 · 끝까지 읽음은 한쪽만 그래도", () => {
  const a = { seen: ["b1", "b2"], n: 7, last: "b2", at: 100, done: false, dirty: 1 };
  const b = { seen: ["b2", "b5"], n: 8, last: "b5", at: 200, done: true, doneAt: 190 };
  const m = mergeRead(a, b);
  assert.deepEqual(m.seen, ["b1", "b2", "b5"]);
  assert.equal(m.last, "b5"); assert.equal(m.n, 8); assert.equal(m.at, 200); assert.equal(m.done, true); assert.equal(m.doneAt, 190);
  assert.equal(m.dirty, undefined, "보낼 것 표시는 합치기가 다루지 않는다");
  const m2 = mergeRead({ ...a, at: 300 }, b);
  assert.equal(m2.last, "b2"); assert.equal(m2.n, 7); assert.equal(m2.at, 300); assert.equal(m2.done, true);
  assert.deepEqual(mergeRead(null, b).seen, ["b2", "b5"]);
  assert.equal(mergeRead(null, undefined), null);
  assert.equal(mergeRead({ ...b, doneAt: 150 }, b).doneAt, 150, "처음 끝까지 읽은 때");
});

test("aheadOf — 서버가 모르는 단락 · 끝까지 읽음 · 더 나중의 다른 자리면 보낸다", () => {
  const srv = { seen: ["b1", "b2"], last: "b2", at: 100, done: false };
  assert.equal(aheadOf({ seen: ["b1"], last: "b1", at: 50 }, srv), false);
  assert.equal(aheadOf({ seen: ["b3"], last: "b3", at: 50 }, srv), true);
  assert.equal(aheadOf({ seen: ["b1"], at: 50, done: true }, srv), true);
  assert.equal(aheadOf({ seen: ["b1"], last: "b1", at: 150 }, srv), true);
  assert.equal(aheadOf({ seen: ["b1"], last: "b2", at: 150 }, srv), false);
  assert.equal(aheadOf({ seen: [] }, null), true);
  assert.equal(aheadOf(null, srv), false);
});

test("rowToRec · pushArgs — 서버 줄 ↔ 자취, 서버 칸의 한도에 맞춰 자름", () => {
  const r = rowToRec({ concept_id: "m2-1-03", seen: ["b1", 3, "b2"], n: 7, last_block: "b2", done_at: "2026-12-04T01:00:00Z", updated_at: "2026-12-04T02:00:00Z" });
  assert.deepEqual(r.seen, ["b1", "b2"]); assert.equal(r.n, 7); assert.equal(r.last, "b2"); assert.equal(r.done, true);
  assert.equal(r.at, Date.parse("2026-12-04T02:00:00Z")); assert.equal(r.doneAt, Date.parse("2026-12-04T01:00:00Z"));
  assert.equal(rowToRec(null), null);
  assert.equal(rowToRec({ seen: null, updated_at: "깨짐" }).at, 0);
  const long = "x".repeat(81);
  const many = Array.from({ length: SEEN_MAX + 20 }, (_, i) => `b${i}`);
  const a = pushArgs(7, { seen: ["b1", "b1", long, ...many], n: 999, last: long, done: 1 });
  assert.equal(a.p_concept_id, "7");
  assert.equal(a.p_seen.length, SEEN_MAX); assert.equal(a.p_seen[0], "b1"); assert.ok(!a.p_seen.includes(long));
  assert.equal(a.p_n, null, "한도를 넘는 단락 수는 보내지 않는다"); assert.equal(a.p_last, null); assert.equal(a.p_done, true);
  assert.deepEqual(pushArgs("c", null), { p_concept_id: "c", p_seen: [], p_n: null, p_last: null, p_done: false });
});

test("mergeServerRows — 다른 기기 자취를 합치고 바뀐 id 만, 서버가 모르는 게 남으면 보낼 것", () => {
  const s = fakeStore({ [READ_KEY]: JSON.stringify({
    a: { seen: ["b1"], n: 5, last: "b1", at: Date.parse("2026-12-01T00:00:00Z") },
    b: { seen: ["b1", "b9"], n: 5, last: "b9", at: Date.parse("2026-12-04T05:00:00Z") },
  }) });
  const rows = [
    { concept_id: "a", seen: ["b1", "b2", "b3"], n: 5, last_block: "b3", done_at: "2026-12-03T00:00:00Z", updated_at: "2026-12-03T00:00:00Z" },
    { concept_id: "b", seen: ["b1"], n: 5, last_block: "b1", done_at: null, updated_at: "2026-12-02T00:00:00Z" },
    { concept_id: "c", seen: ["b4"], n: 6, last_block: "b4", done_at: null, updated_at: "2026-12-02T00:00:00Z" },
    { seen: ["x"] }, null,
  ];
  assert.deepEqual(mergeServerRows(rows, s).sort(), ["a", "b", "c"]);
  const a = getRead("a", s);
  assert.deepEqual(a.seen, ["b1", "b2", "b3"]); assert.equal(a.last, "b3"); assert.equal(a.done, true);
  assert.equal(dirtyRead("a", s), null, "서버가 다 아는 자취는 보낼 것이 아니다");
  assert.equal(getRead("b", s).last, "b9", "이 기기가 더 나중이면 이 기기 자리");
  assert.ok(dirtyRead("b", s), "서버가 모르는 b9 가 있으니 보낸다");
  assert.deepEqual(getRead("c", s).seen, ["b4"]);
  assert.deepEqual(mergeServerRows(rows, s), [], "두 번째는 바뀐 것 없음");
  assert.deepEqual(latestRead(s), { id: "b", at: Date.parse("2026-12-04T05:00:00Z") });
  assert.equal(latestRead(fakeStore()), null);
});

console.log(`\n${n - failed}/${n} passed`);
if (failed) process.exit(1);
