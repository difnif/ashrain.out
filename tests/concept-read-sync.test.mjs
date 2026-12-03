// node tests/concept-read-sync.test.mjs — 개념 읽기 자취 ↔ 서버(concept_reads) 맞추기(src/lib/conceptReadSync.js) 검사.
// 가짜 supabase(인증 · rpc · from 질의)를 꽂아 보내기 · 받아 합치기 · 실패 뒤 다시 보내기 · 계정 바뀜을 본다. 실패 시 exit 1.
import assert from "node:assert/strict";

const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const clearMem = () => { for (const k of Object.keys(mem)) delete mem[k]; };

const { READ_KEY, readUser, readKeyOf, getRead, dirtyRead, markSeen, setLast, markDone, setReadUser } = await import("../src/lib/conceptRead.js");
const { __setReadSyncClient, initReads, queuePush, pushOne, flushReads, pushPending, pullReads, pullRead, syncReads } = await import("../src/lib/conceptReadSync.js");

let n = 0, failed = 0;
async function test(name, fn) {
  n++;
  try { await fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.stack || e?.message || e).split("\n").slice(0, 6).join("\n      ")); }
}
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/** 가짜 supabase — 서버 함수는 SQL 과 같은 규칙으로 합친다(본 단락 합집합 · 끝까지 읽은 때는 처음 것) */
function fakeClient({ uid = "u1", rows = [] } = {}) {
  const db = new Map(rows.map((r) => [`${r.user_id || uid}|${r.concept_id}`, { user_id: uid, ...r }]));
  const calls = { rpc: [], from: [] };
  let authCb = null, session = uid ? { user: { id: uid } } : null;
  const c = {
    db, calls, fail: false, onRpc: null,
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: (cb) => { authCb = cb; return { data: { subscription: { unsubscribe() {} } } }; },
    },
    login(u) { session = u ? { user: { id: u } } : null; authCb?.(u ? "SIGNED_IN" : "SIGNED_OUT", session); },
    async rpc(fn, args) {
      calls.rpc.push({ fn, args: JSON.parse(JSON.stringify(args)) });
      if (c.onRpc) await c.onRpc(args);
      if (c.fail) return { data: null, error: { message: "offline" } };
      const me = session?.user?.id;
      if (!me) return { data: null, error: { message: "not authenticated" } };
      const k = `${me}|${args.p_concept_id}`, r = db.get(k) || { user_id: me, concept_id: args.p_concept_id, seen: [], n: null, last_block: null, done_at: null };
      db.set(k, {
        ...r,
        seen: [...new Set([...r.seen, ...(args.p_seen || [])])],
        n: args.p_n ?? r.n, last_block: args.p_last ?? r.last_block,
        done_at: r.done_at || (args.p_done ? new Date().toISOString() : null),
        updated_at: new Date().toISOString(),
      });
      return { data: null, error: null };
    },
    from(table) {
      const f = { table, eq: {} };
      calls.from.push(f);
      const run = () => [...db.values()].filter((r) => Object.entries(f.eq).every(([k, v]) => r[k] === v))
        .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, f.limit ?? 1e9);
      const q = {
        select(cols) { f.cols = cols; return q; },
        eq(k, v) { f.eq[k] = v; return q; },
        order(k, o) { f.order = [k, o]; return q; },
        limit(x) { f.limit = x; return q; },
        maybeSingle: async () => { const r = run(); return r.length > 1 ? { data: null, error: { message: "multiple rows" } } : { data: r[0] || null, error: null }; },
        then: (res, rej) => Promise.resolve({ data: run(), error: null }).then(res, rej),
      };
      return q;
    },
  };
  return c;
}
const fresh = (opts) => { clearMem(); setReadUser(null); const c = fakeClient(opts); __setReadSyncClient(c); return c; };

await test("initReads — 로그인한 계정 칸으로, 로그인 전 자취는 그 계정으로 옮겨 보낼 것", async () => {
  clearMem(); setReadUser(null);
  markSeen("m1-1-01", "b1", 6);                       // 로그인 전(이 기기)
  const c = fakeClient({ uid: "u1" }); __setReadSyncClient(c);
  await initReads();
  assert.equal(readUser(), "u1");
  assert.equal(mem[READ_KEY], undefined);
  assert.ok(dirtyRead("m1-1-01"));
  assert.equal(await pushPending(), 1);
  assert.equal(c.calls.rpc.length, 1);
  assert.deepEqual(c.calls.rpc[0].args, { p_concept_id: "m1-1-01", p_seen: ["b1"], p_n: 6, p_last: "b1", p_done: false });
  assert.equal(dirtyRead("m1-1-01"), null, "보낸 뒤 표시를 지운다");
});

await test("queuePush — 틈 동안 모았다가 한 번에, 보낸 뒤 표시 지움 · 보낼 것 없으면 서버를 부르지 않음", async () => {
  const c = fresh({ uid: "u1" });
  await initReads();
  markSeen("m2-1-03", "b1", 7); queuePush("m2-1-03", 30);
  markSeen("m2-1-03", "b2", 7); queuePush("m2-1-03", 30);
  setLast("m2-1-03", "b3", 7); queuePush("m2-1-03", 30);
  await tick(10);
  assert.equal(c.calls.rpc.length, 0, "틈이 지나기 전에는 보내지 않는다");
  await tick(60);
  assert.equal(c.calls.rpc.length, 1, "세 번 바뀌어도 한 번만");
  assert.deepEqual(c.calls.rpc[0].args.p_seen, ["b1", "b2"]);
  assert.equal(c.calls.rpc[0].args.p_last, "b3");
  assert.equal(dirtyRead("m2-1-03"), null);
  assert.equal(await pushOne("m2-1-03"), true);
  assert.equal(c.calls.rpc.length, 1, "보낼 것이 없으면 그냥 true");
});

await test("보내다 실패 → 보낼 것으로 남고, 다음 pushPending 에 감 · 실패하면 거기서 멈춤", async () => {
  const c = fresh({ uid: "u1" });
  await initReads();
  c.fail = true;
  markSeen("a", "b1", 3); markSeen("b", "b1", 3);
  await flushReads();                                   // 예약 없음 → 보낼 것 없음
  assert.equal(await pushOne("a"), false);
  assert.ok(dirtyRead("a"), "실패하면 남긴다");
  assert.equal(await pushPending(), 0, "첫 실패에서 멈춘다");
  const tries = c.calls.rpc.length;
  assert.equal(tries, 2);
  c.fail = false;
  assert.equal(await pushPending(), 2);
  assert.equal(dirtyRead("a"), null); assert.equal(dirtyRead("b"), null);
  assert.deepEqual([...c.db.keys()].sort(), ["u1|a", "u1|b"]);
});

await test("보내는 사이에 새로 본 단락은 지우지 않고 다음에 또 보냄", async () => {
  const c = fresh({ uid: "u1" });
  await initReads();
  markSeen("m3-1-02", "b1", 5);
  let once = true;
  c.onRpc = async () => { if (once) { once = false; await tick(2); markSeen("m3-1-02", "b2", 5); } };
  assert.equal(await pushOne("m3-1-02"), true);
  assert.ok(dirtyRead("m3-1-02"), "보내는 동안 바뀐 자취는 남는다");
  await pushOne("m3-1-02");
  assert.equal(dirtyRead("m3-1-02"), null);
  assert.deepEqual(c.db.get("u1|m3-1-02").seen, ["b1", "b2"]);
});

await test("pullReads — 다른 기기 자취를 합침, 꼭 내 user_id 로만 고름(관리자 RLS 대비)", async () => {
  const c = fresh({ uid: "u1", rows: [
    { concept_id: "m2-2-01", seen: ["b1", "b2", "b3", "b4", "b5"], n: 7, last_block: "b5", done_at: "2026-12-03T00:00:00Z", updated_at: "2026-12-03T00:00:00Z" },
    { user_id: "u9", concept_id: "m2-2-01", seen: ["b7"], n: 7, last_block: "b7", done_at: null, updated_at: "2026-12-04T00:00:00Z" },
  ] });
  await initReads();
  const ch = await pullReads();
  assert.deepEqual(ch, ["m2-2-01"]);
  const f = c.calls.from.at(-1);
  assert.equal(f.table, "concept_reads"); assert.equal(f.eq.user_id, "u1"); assert.equal(f.limit, 400);
  const r = getRead("m2-2-01");
  assert.deepEqual(r.seen, ["b1", "b2", "b3", "b4", "b5"]); assert.equal(r.done, true); assert.equal(r.last, "b5");
  assert.equal(dirtyRead("m2-2-01"), null);
});

await test("pullRead — 한 개념의 서버 자취를 돌려주고 합침 · 없으면 null", async () => {
  const c = fresh({ uid: "u1", rows: [
    { concept_id: "h1-1-04", seen: ["b2", "b3"], n: 8, last_block: "b3", done_at: null, updated_at: new Date(Date.now() + 60000).toISOString() },
  ] });
  await initReads();
  markSeen("h1-1-04", "b1", 8);
  const srv = await pullRead("h1-1-04");
  assert.equal(srv.last, "b3"); assert.deepEqual(srv.seen, ["b2", "b3"]);
  assert.deepEqual(getRead("h1-1-04").seen, ["b1", "b2", "b3"]);
  assert.equal(getRead("h1-1-04").last, "b3", "서버가 더 나중이면 서버 자리");
  assert.ok(dirtyRead("h1-1-04"), "서버가 모르는 b1 은 보낼 것");
  const f = c.calls.from.at(-1);
  assert.equal(f.eq.user_id, "u1"); assert.equal(f.eq.concept_id, "h1-1-04");
  assert.equal(await pullRead("없음"), null);
});

await test("syncReads — 받아 합치고 밀린 것 보냄, SYNC_TTL 안에는 한 번만", async () => {
  const c = fresh({ uid: "u1", rows: [{ concept_id: "x", seen: ["b1"], n: 2, last_block: "b1", done_at: null, updated_at: "2026-12-01T00:00:00Z" }] });
  await initReads();
  markSeen("y", "b1", 2);
  const p1 = syncReads(), p2 = syncReads();
  assert.equal(p1, p2);
  assert.deepEqual(await p1, ["x"]);
  await tick(10);
  assert.equal(c.calls.from.length, 1);
  assert.equal(c.calls.rpc.length, 1, "밀린 y 를 보냄");
  assert.equal(dirtyRead("y"), null);
});

await test("계정이 바뀌면 칸도 바뀜 — 남의 자취를 보내지도 보이지도 않음", async () => {
  const c = fresh({ uid: "u1" });
  await initReads();
  markSeen("m1-2-01", "b1", 4);
  c.login(null);                                        // 로그아웃
  assert.equal(readUser(), null);
  assert.equal(getRead("m1-2-01"), null);
  assert.equal(await pushOne("m1-2-01"), false, "로그인 전에는 보내지 않는다");
  c.login("u2");
  assert.equal(readUser(), "u2");
  assert.equal(getRead("m1-2-01"), null);
  await tick(10);
  assert.ok(mem[readKeyOf("u1")], "u1 의 자취는 그 칸에 남아 다음 로그인 때 보낸다");
  assert.equal(c.calls.rpc.length, 0);
  c.login("u1");
  await tick(10);
  assert.ok(c.calls.rpc.some((x) => x.args.p_concept_id === "m1-2-01"), "u1 이 다시 들어오면 밀린 자취를 보냄");
});

await test("끝까지 읽음 — 서버에는 처음 때를 지키고 다시 보내도 그대로", async () => {
  const c = fresh({ uid: "u1" });
  await initReads();
  markSeen("e1", "b1", 2); markDone("e1", 2);
  await pushOne("e1");
  const first = c.db.get("u1|e1").done_at;
  assert.ok(first);
  markSeen("e1", "b2", 2); await tick(3); await pushOne("e1");
  assert.equal(c.db.get("u1|e1").done_at, first);
  assert.deepEqual(c.db.get("u1|e1").seen, ["b1", "b2"]);
});

__setReadSyncClient(null);
console.log(`\n${n - failed}/${n} passed`);
if (failed) process.exit(1);
