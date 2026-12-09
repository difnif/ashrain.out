// 선생님께 채점 요청 시험.  node tests/gradereq.test.mjs
// ① 순수 부분(lib/gradereq.js) — 맞대기(맞음 · 틀림 · 안 풂 · 선생님 확인) · 다르게 읽힐 글씨 · 서술형 · 찍을 쪽 · AI 에게 정답을 안 보냄
// ② 서버(api/_lib/gradereq.js) — 가짜 DB · 가짜 AI: 이어지지 않은 학생 · 없는 코드 · 보관함 · 설문 · 1차 전체 흐름(쪽마다 → 보내기 → 강사도구에 O · X · U 만)
//    · 다시 풀기 차(틀린 문항 · 그 쪽만) · 다른 프린트 사진 · 하루 쪽 수 · 안 찍은 쪽 · 남의 요청 · 그만두기(사진 지움)
// ③ SQL — 서버 전용 함수 권한 · 표 · 잇기 함수
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { autoable, decide, planOf, itemsOnPage, regionText, readPrompt, cleanReads, resultsOf, marksOf, summaryOf, studentWhy, REQ_DAILY_PAGES } from "../src/lib/gradereq.js";
import { gradeReqCore } from "../api/_lib/gradereq.js";

let n = 0, failed = 0;
async function test(name, fn) {
  n++;
  try { await fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.stack?.split("\n").slice(0, 4).join("\n   ") || e.message}`); }
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ── ① 순수 부분 ─────────────────────────────────────────────────────────────
await test("autoable — 기호 · 수 · 짧은 식 · 단위는 기계로, 문장은 선생님", () => {
  for (const k of ["③", "12", "3/4", "-5", "12cm", "40개", "2시간 30분", "x=3", "①, ③", "3 또는 5"]) assert.equal(autoable(k), true, k);
  for (const k of ["", "넓이가 같으므로 두 삼각형은 합동이다", "풀이 참조", "A가 더 빠르다"]) assert.equal(autoable(k), false, k);
});

await test("decide — 맞음 · 틀림 · 안 풂 · 애매(sure false · alt 가 정답 · 단위 · 서술형 · 정답 없음 · 못 찾음)", () => {
  const it = (answer) => ({ seq: 1, label: "1", answer });
  assert.equal(decide(it("③"), { answer: "③" }).result, "O");
  assert.equal(decide(it("③"), { answer: "3" }).result, "O", "동그라미 기호 ↔ 숫자");
  assert.equal(decide(it("3/4"), { answer: "6/8" }).result, "O", "같은 값");
  assert.equal(decide(it("12"), { answer: "21" }).result, "X");
  assert.equal(decide(it("12"), { answer: "", blank: true }).result, "U");
  assert.equal(decide(it("12"), { answer: "12", sure: false }).result, "?");
  assert.equal(decide(it("17"), { answer: "11", alt: ["17"] }).result, "?", "다르게 읽으면 정답 → 틀림으로 적지 않음");
  assert.equal(decide(it("17"), { answer: "11", alt: ["14"] }).result, "X");
  const u = decide(it("12cm"), { answer: "12" });
  assert.equal(u.result, "?"); assert.match(u.why, /단위/);
  assert.equal(decide(it("넓이가 같으므로 합동"), { answer: "합동" }).result, "?", "서술형");
  assert.equal(decide(it(""), { answer: "3" }).result, "?", "정답 없음");
  assert.equal(decide(it("3"), undefined).result, "?", "못 찾음");
});

const ITEMS = [
  { seq: 1, label: "1", answer: "③", choice: true, page: 1, bbox: [40, 100, 300, 220] },
  { seq: 2, label: "2", answer: "12", choice: false, page: 1, bbox: [300, 100, 560, 220] },
  { seq: 3, label: "3 (1)", answer: "3/4", choice: false, page: 2, bbox: [40, 80, 300, 200] },
  { seq: 4, label: "3 (2)", answer: "12cm", choice: false, page: 2, bbox: [300, 80, 560, 200] },
  { seq: 5, label: "4", answer: "넓이가 같으므로 두 삼각형은 합동이다", choice: false, page: 2, bbox: [40, 400, 560, 700] },
];

await test("planOf · itemsOnPage — 처음 전부 · 다시 풀기는 그 문항 · 그 쪽만 · 자리를 모르면 모든 쪽에서 전부", () => {
  const a = planOf(ITEMS, { pages: 2 });
  assert.deepEqual(a.pages, [1, 2]); assert.equal(a.items.length, 5); assert.equal(a.known, true);
  assert.deepEqual(itemsOnPage(a, 1).map((x) => x.seq), [1, 2]);
  const b = planOf(ITEMS, { targets: [3, 4], pages: 2 });
  assert.deepEqual(b.pages, [2]); assert.deepEqual(b.items.map((x) => x.seq), [3, 4]);
  const c = planOf(ITEMS.map((x) => ({ ...x, page: null })), { pages: 3 });
  assert.deepEqual(c.pages, [1, 2, 3]); assert.equal(c.known, false); assert.equal(itemsOnPage(c, 2).length, 5);
  assert.equal(regionText([40, 100, 300, 220]), "가로 7~50% · 세로 12~26%");
});

await test("readPrompt — 문항 · 자리 · 규칙은 있고 정답은 없다 · cleanReads 는 목록 밖 · 못 찾음을 버린다", () => {
  const p = readPrompt("X3K56Q", 2, itemsOnPage(planOf(ITEMS.map((x) => ({ ...x, answer: `SECRET${x.seq}` }))), 2));
  assert.ok(p.includes("seq 3") && p.includes("3 (1)") && p.includes("자리 가로"));
  assert.ok(!/SECRET/.test(p), "정답이 지시에 들어감");
  const r = cleanReads({ items: [{ seq: 3, answer: " 3 / 4 ", sure: true }, { seq: 9, answer: "x" }, { seq: 4, found: false }, { seq: 3, answer: "dup" }, { seq: 5, blank: true, answer: "" }] }, itemsOnPage(planOf(ITEMS), 2));
  assert.deepEqual(r.map((x) => x.seq), [3, 5]);
  assert.equal(r[0].answer, "3 / 4"); assert.equal(r[1].blank, true);
});

await test("resultsOf · marksOf · summaryOf — 같은 문항을 두 번 읽으면 확실한 쪽 · 강사도구엔 O · X · U 만", () => {
  const plan = planOf(ITEMS);
  const res = resultsOf(plan, [
    { page: 1, reads: [{ seq: 1, answer: "3", sure: true }, { seq: 2, answer: "13", sure: false }] },
    { page: 1, reads: [{ seq: 2, answer: "21", sure: true }] },
    { page: 2, reads: [{ seq: 3, answer: "3/4", sure: true }, { seq: 4, answer: "12", sure: true }, { seq: 5, answer: "합동", sure: true }] },
  ]);
  assert.deepEqual(res.map((r) => r.result), ["O", "X", "O", "?", "?"]);
  assert.deepEqual(marksOf(res).map((m) => [m.seq, m.result]), [[1, "O"], [2, "X"], [3, "O"]]);
  assert.deepEqual(summaryOf(res), { n: 5, O: 2, X: 1, U: 0, check: 2 });
});

await test("studentWhy — 학생에게는 정답의 단서를 지운 까닭", () => {
  assert.equal(studentWhy("단위가 빠졌어요 (정답 cm)"), "단위가 빠졌어요");
  assert.equal(studentWhy("단위를 바꿔 적었어요 — 값은 같아요 (정답 m · 적은 답 cm)"), "단위를 바꿔 적었어요");
  assert.equal(studentWhy("「11」인지 「17」인지 애매해요"), "글씨가 애매해서 선생님이 봐요");
  assert.equal(studentWhy("서술형이라 선생님이 봐요"), "서술형이라 선생님이 봐요");
});

// ── ② 서버 — 가짜 DB ───────────────────────────────────────────────────────
function fakeDb(seed) {
  const T = JSON.parse(JSON.stringify(seed));
  T.tt_grade_requests ||= []; T.ai_calls ||= [];
  let nextId = 100;
  const calls = { rpc: [], upload: [], remove: [] };
  const rpcImpl = { peek: { kind: "solve", round: 1, targets: null, done: [] }, fail: null };
  function q(table) {
    const st = { f: [], op: "select", row: null, patch: null, single: false, maybe: false, head: false, count: false, order: null, limit: null, ret: false };
    const rows = () => (T[table] ||= []);
    const match = (r) => st.f.every((f) => f(r));
    const run = () => {
      if (st.op === "insert") {
        const r = { id: nextId++, status: "open", plan: {}, pages: [], results: [], created_at: new Date().toISOString(), ...st.row };
        rows().push(r);
        return { data: st.single ? r : [r], error: null };
      }
      if (st.op === "update") { const hit = rows().filter(match); hit.forEach((r) => Object.assign(r, st.patch)); return { data: hit, error: null }; }
      if (st.op === "delete") { T[table] = rows().filter((r) => !match(r)); return { data: null, error: null }; }
      let out = rows().filter(match);
      if (st.order) out = out.slice().sort((a, b) => (st.order.asc ? 1 : -1) * (a[st.order.k] > b[st.order.k] ? 1 : a[st.order.k] < b[st.order.k] ? -1 : 0));
      if (st.limit) out = out.slice(0, st.limit);
      if (st.head) return { data: null, count: out.length, error: null };
      if (st.single || st.maybe) return { data: out[0] || null, error: st.single && !out[0] ? { message: "none" } : null };
      return { data: out, error: null };
    };
    const b = {
      select(_c, o = {}) { if (st.op === "select") { st.head = !!o.head; } else st.ret = true; return b; },
      insert(row) { st.op = "insert"; st.row = row; return b; },
      update(p) { st.op = "update"; st.patch = p; return b; },
      delete() { st.op = "delete"; return b; },
      eq(k, v) { st.f.push((r) => r[k] === v); return b; },
      neq(k, v) { st.f.push((r) => r[k] !== v); return b; },
      in(k, vs) { st.f.push((r) => vs.includes(r[k])); return b; },
      is(k, v) { st.f.push((r) => (r[k] ?? null) === v); return b; },
      gte(k, v) { st.f.push((r) => String(r[k]) >= String(v)); return b; },
      order(k, o = {}) { st.order = { k, asc: o.ascending !== false }; return b; },
      limit(nn) { st.limit = nn; return b; },
      single() { st.single = true; return b; },
      maybeSingle() { st.maybe = true; return b; },
      then(res, rej) { try { return Promise.resolve(run()).then(res, rej); } catch (e) { return Promise.reject(e).then(res, rej); } },
    };
    return b;
  }
  const svc = {
    from: q,
    async rpc(fn, a) {
      calls.rpc.push({ fn, a });
      if (fn !== "tt_req_apply") return { data: null, error: { message: "no fn" } };
      if (rpcImpl.fail) return { data: null, error: rpcImpl.fail };
      if (a.p_peek) return { data: rpcImpl.peek, error: null };
      const r = T.tt_grade_requests.find((x) => x.id === a.p_request);
      return { data: { grading: 77, round: r.plan.round || 1, kind: r.plan.kind, marked: a.p_marks.length, left: 0, status: "done" }, error: null };
    },
    storage: { from: () => ({ async upload(p, buf) { calls.upload.push({ p, n: buf.length }); return { error: null }; }, async remove(ps) { calls.remove.push(...ps); return { error: null }; } }) },
  };
  return { T, svc, calls, rpcImpl };
}
const TEACH = "t-1", STU = "u-1";
const SEED = {
  profiles: [{ id: STU, member_code: "AB2CD3", name: "학생", nickname: "별" }, { id: TEACH, name: "박재우" }],
  tt_students: [{ id: 5, owner: TEACH, name: "가나", active: true, app_user: STU }],
  tt_prints: [
    { id: 10, owner: TEACH, code: "X3K56Q", title: "분수 프린트", pages: 2, n_items: 5, shelf: "active", options: {} },
    { id: 11, owner: TEACH, code: "QBX234", title: "보관함", pages: 1, n_items: 1, shelf: "library", options: {} },
    { id: 12, owner: TEACH, code: "SRV234", title: "설문", pages: 1, n_items: 1, shelf: "active", options: { survey: true } },
  ],
  tt_print_items: ITEMS.map((x) => ({ ...x, print_id: 10 })),
  tt_targets: [{ print_id: 10, student_id: 5 }],
};
const fakeAI = (byPage) => async ({ text, image }) => {
  assert.ok(image && image.length > 10, "사진이 AI 로 감");
  for (const a of ["3/4", "12cm", "넓이가 같으므로"]) assert.ok(!text.includes(a), `정답 ${a} 이 AI 지시에 들어감`);
  const page = Number((/의 (\d+)쪽 사진/.exec(text) || [])[1]);
  return byPage[page] || { items: [] };
};
const IMG = Buffer.from("fake-jpeg-bytes-0123456789").toString("base64");
const call = async (db, uid, body, ai = async () => ({ items: [] })) => {
  try { return { ok: true, j: await gradeReqCore({ svc: db.svc, uid, body, ai, now: Date.parse("2026-12-09T10:00:00Z") }) }; }
  catch (e) { return { ok: false, status: e.status, msg: e.message, extra: e.extra || {} }; }
};

await test("이어지지 않은 학생 → 409 + 내 고유번호 · mine 은 선생님 없음", async () => {
  const db = fakeDb({ ...SEED, tt_students: [] });
  const r = await call(db, STU, { op: "start", code: "X3K-56Q" });
  assert.equal(r.status, 409); assert.equal(r.extra.not_linked, true); assert.equal(r.extra.member_code, "AB2CD3");
  const m = await call(db, STU, { op: "mine" });
  assert.deepEqual(m.j.teachers, []); assert.equal(m.j.member_code, "AB2CD3");
});

await test("없는 코드 · 보관함에만 있음 · 설문 · 코드 꼴", async () => {
  const db = fakeDb(SEED);
  assert.match((await call(db, STU, { op: "start", code: "222222" })).msg, /프린트함에 없는/);
  assert.match((await call(db, STU, { op: "start", code: "QBX-234" })).msg, /꺼내지 않은/);
  assert.match((await call(db, STU, { op: "start", code: "SRV234" })).msg, /설문/);
  assert.equal((await call(db, STU, { op: "start", code: "X3K" })).status, 400);
});

await test("1차 전체 흐름 — 시작(찍을 쪽 1 · 2) → 쪽마다(사진은 선생님 저장 공간) → 보내기 → 강사도구엔 O · X · U 만, 애매한 것은 확인", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "x3k-56q" });
  assert.ok(s.ok, s.msg);
  assert.deepEqual(s.j.plan.pages, [1, 2]); assert.equal(s.j.plan.n, 5); assert.equal(s.j.teacher, "박재우"); assert.equal(s.j.plan.kind, "solve");
  const ai = fakeAI({
    1: { code: "X3K56Q", items: [{ seq: 1, answer: "③", sure: true }, { seq: 2, answer: "21", sure: true }] },
    2: { code: "X3K56Q", items: [{ seq: 3, answer: "", blank: true }, { seq: 4, answer: "12", sure: true }, { seq: 5, answer: "합동이다", sure: true }] },
  });
  const f0 = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(f0.status, 400); assert.deepEqual(f0.extra.left, [1, 2], "안 찍은 쪽");
  const p1 = await call(db, STU, { op: "page", id: s.j.id, page: 1, image: IMG }, ai);
  assert.ok(p1.ok, p1.msg); assert.equal(p1.j.read, 2); assert.deepEqual(p1.j.left, [2]);
  assert.equal(db.calls.upload[0].p, `${TEACH}/tt/X3K56Q/req/${s.j.id}/p01.jpg`, "선생님 저장 공간 · 코드 폴더");
  assert.equal((await call(db, STU, { op: "page", id: s.j.id, page: 3, image: IMG }, ai)).status, 400, "계획 밖 쪽");
  assert.equal((await call(db, "u-other", { op: "page", id: s.j.id, page: 2, image: IMG }, ai)).status, 404, "남의 요청");
  await call(db, STU, { op: "page", id: s.j.id, page: 2, image: IMG }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.ok(f.ok, f.msg);
  assert.deepEqual(f.j.results.map((r) => r.result), ["O", "X", "U", "?", "?"]);
  assert.deepEqual(f.j.summary, { n: 5, O: 1, X: 1, U: 1, check: 2 });
  const ap = db.calls.rpc.filter((c) => !c.a.p_peek);
  assert.equal(ap.length, 1);
  assert.deepEqual(ap[0].a.p_marks.map((m) => [m.seq, m.result]), [[1, "O"], [2, "X"], [3, "U"]], "확인 문항은 강사도구에 안 적음");
  const row = db.T.tt_grade_requests.find((x) => x.id === s.j.id);
  assert.equal(row.status, "done"); assert.equal(row.n_check, 2); assert.equal(row.grading_id, 77); assert.equal(row.pages.length, 2);
  assert.ok(!JSON.stringify(row.pages).includes(IMG), "사진 자체는 표에 넣지 않음(경로만)");
  assert.equal(f.j.results[3].why, "단위가 빠졌어요", "학생 응답엔 정답 단위 없음");
  assert.match(db.T.tt_grade_requests.find((x) => x.id === s.j.id).results[3].why, /정답 cm/, "선생님 기록엔 그대로");
  const again = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(again.j.status, "done", "다시 눌러도 한 번만 적음");
  assert.equal(db.calls.rpc.filter((c) => !c.a.p_peek).length, 1);
  const m = await call(db, STU, { op: "mine" });
  assert.equal(m.j.requests[0].title, "분수 프린트"); assert.equal(m.j.requests[0].summary.O, 1); assert.equal(m.j.teachers[0].name, "박재우");
});

await test("다시 풀기 차 — 틀린 · 안 푼 문항만, 그 쪽만 찍음 · 이번 차에 선생님이 이미 매긴 문항은 뺌", async () => {
  const db = fakeDb(SEED);
  db.rpcImpl.peek = { kind: "retry", round: 2, targets: [2, 3, 4], done: [4] };
  const s = await call(db, STU, { op: "start", code: "X3K56Q" });
  assert.equal(s.j.plan.kind, "retry"); assert.equal(s.j.plan.round, 2);
  assert.deepEqual(s.j.plan.labels, ["2", "3 (1)"]); assert.deepEqual(s.j.plan.pages, [1, 2]);
});

await test("이미 다 맞힌 프린트 · 매길 문항 없음 — 요청을 남기지 않음", async () => {
  const db = fakeDb(SEED);
  db.rpcImpl.fail = { code: "P0001", message: "이미 다 맞혀서 채점이 끝난 프린트예요" };
  const r = await call(db, STU, { op: "start", code: "X3K56Q" });
  assert.equal(r.status, 409); assert.match(r.msg, /다 맞혀서/);
  assert.equal(db.T.tt_grade_requests.length, 0);
  db.rpcImpl.fail = null; db.rpcImpl.peek = { kind: "solve", round: 1, targets: null, done: [1, 2, 3, 4, 5] };
  const r2 = await call(db, STU, { op: "start", code: "X3K56Q" });
  assert.match(r2.msg, /매길 문항이 없어요/); assert.equal(db.T.tt_grade_requests.length, 0);
});

await test("다른 프린트를 찍으면 그 쪽 문항은 확인으로 · 하루 쪽 수 · SQL 전이면 안내 · 그만두면 사진 지움", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "X3K56Q" });
  const ai = fakeAI({ 1: { code: "Q7W8E9", items: [{ seq: 1, answer: "③" }, { seq: 2, answer: "12" }] }, 2: { code: "X3K56Q", items: [{ seq: 3, answer: "3/4" }] } });
  const p1 = await call(db, STU, { op: "page", id: s.j.id, page: 1, image: IMG }, ai);
  assert.equal(p1.j.other, true);
  await call(db, STU, { op: "page", id: s.j.id, page: 2, image: IMG }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.deepEqual(f.j.results.slice(0, 2).map((r) => r.result), ["?", "?"]);
  assert.match(f.j.results[0].why, /다른 프린트/);
  // 하루 쪽 수
  const db2 = fakeDb({ ...SEED, ai_calls: Array.from({ length: REQ_DAILY_PAGES }, () => ({ user_id: STU, task: "photo_gradereq", created_at: "2026-12-09T05:00:00Z" })) });
  const s2 = await call(db2, STU, { op: "start", code: "X3K56Q" });
  assert.equal((await call(db2, STU, { op: "page", id: s2.j.id, page: 1, image: IMG }, ai)).status, 429);
  // 그만두기
  const db3 = fakeDb(SEED);
  const s3 = await call(db3, STU, { op: "start", code: "X3K56Q" });
  await call(db3, STU, { op: "page", id: s3.j.id, page: 1, image: IMG }, fakeAI({}));
  await call(db3, STU, { op: "cancel", id: s3.j.id });
  assert.deepEqual(db3.calls.remove, [`${TEACH}/tt/X3K56Q/req/${s3.j.id}/p01.jpg`]);
  assert.equal(db3.T.tt_grade_requests[0].status, "canceled");
  // SQL 전(표 없음)
  const db4 = fakeDb(SEED);
  const from0 = db4.svc.from;
  db4.svc.from = (t) => (t === "tt_students" ? { select: () => ({ eq: async () => ({ data: null, error: { code: "42703", message: "column app_user does not exist" } }) }) } : from0(t));
  const r4 = await call(db4, STU, { op: "start", code: "X3K56Q" });
  assert.equal(r4.status, 503); assert.equal(r4.extra.need_sql, true);
});

// ── ③ SQL ────────────────────────────────────────────────────────────────────
await test("SQL — 표 · 잇기 함수 · 서버 전용 적기 함수 권한 · 학생은 자기 요청만 읽기", () => {
  const sql = fs.readFileSync(path.join(ROOT, "supabase/2026-12_tt_grade_requests.sql"), "utf8");
  for (const s of ["add column if not exists app_user", "create table if not exists public.tt_grade_requests", "function public.tt_link_app_user",
    "function public.tt_req_apply", "tt_open_grading(r.print_id, r.student_id, v_purpose)", "public.tt_mark(v_gid", "public.tt_close_grading(v_gid, 'done', false)",
    "insert into public.tt_scans", "request.jwt.claims"]) assert.ok(sql.includes(s), s);
  assert.match(sql, /revoke all on function public\.tt_req_apply\(bigint, jsonb, boolean\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.tt_req_apply\(bigint, jsonb, boolean\) to service_role;/);
  assert.match(sql, /tt_grade_requests_sender on public\.tt_grade_requests for select to authenticated using \(app_user = \(select auth\.uid\(\)\)\)/);
  assert.ok(!/for (insert|update|all) to authenticated using \(app_user/.test(sql), "학생은 쓰지 못함");
});

console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
