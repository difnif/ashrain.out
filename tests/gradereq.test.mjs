// 선생님께 채점 요청 시험.  node tests/gradereq.test.mjs
// ① 순수 부분(lib/gradereq.js) — 맞대기(맞음 · 틀림 · 안 풂 · 선생님 확인) · 다르게 읽힐 글씨 · 서술형 · 찍을 쪽(1쪽은 늘) · AI 에게 정답을 안 보냄
//    · 이름 2중 대조 · 프린트 이름 비슷함
// ② 서버(api/_lib/gradereq.js) — 가짜 DB · 가짜 AI: 없는 코드 · 보관함 · 설문 · 프린트 이름으로 찾기(후보 → 고름)
//    · 1차 전체 흐름(이름 입력 = 1쪽 이름 = 명단 → 바로 강사도구에 O · X · U 만) · 이름이 다르거나 명단에 없으면 보류(강사도구에 안 적음)
//    · 다시 풀기 차(틀린 문항 · 그 쪽 + 1쪽만) · 다른 프린트 사진 · 하루 쪽 수 · 안 찍은 쪽 · 남의 요청 · 그만두기(사진 지움)
// ③ SQL — 서버 전용 함수 권한 · 표 · 보류를 선생님이 넣는 함수
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { autoable, decide, manNum, sameWords, planOf, itemsOnPage, regionText, readPrompt, shotPrompt, nameFrom, foundOf, cleanReads, resultsOf, marksOf, summaryOf, studentWhy, nameCheck, sameName, titleScore, titleMatches, REQ_DAILY_PAGES } from "../src/lib/gradereq.js";
import { gradeReqCore, hwHintCore, hwOpen, aiDown } from "../api/_lib/gradereq.js";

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

await test("planOf · itemsOnPage — 처음 전부 · 다시 풀기는 그 문항 · 그 쪽 + 1쪽(이름) · 자리를 모르면 모든 쪽에서 전부", () => {
  const a = planOf(ITEMS, { pages: 2 });
  assert.deepEqual(a.pages, [1, 2]); assert.equal(a.items.length, 5); assert.equal(a.known, true);
  assert.deepEqual(itemsOnPage(a, 1).map((x) => x.seq), [1, 2]);
  const b = planOf(ITEMS, { targets: [3, 4], pages: 2 });
  assert.deepEqual(b.pages, [1, 2], "1쪽은 이름 때문에 늘"); assert.deepEqual(b.items.map((x) => x.seq), [3, 4]);
  assert.deepEqual(itemsOnPage(b, 1), [], "1쪽에서 매길 문항 없음");
  assert.ok(shotPrompt("X3K56Q", []).includes("name"), "사진마다 이름 칸이 보이면 읽음");
  const c = planOf(ITEMS.map((x) => ({ ...x, page: null })), { pages: 3 });
  assert.deepEqual(c.pages, [1, 2, 3]); assert.equal(c.known, false); assert.equal(itemsOnPage(c, 2).length, 5);
  assert.equal(regionText([40, 100, 300, 220]), "가로 7~50% · 세로 12~26%");
});

await test("readPrompt — 문항 · 자리 · 규칙은 있고 정답은 없다 · cleanReads 는 목록 밖 · 못 찾음을 버린다", () => {
  const p = readPrompt("X3K56Q", 2, itemsOnPage(planOf(ITEMS.map((x) => ({ ...x, answer: `SECRET${x.seq}` }))), 2));
  assert.ok(p.includes("seq 3") && p.includes("3 (1)") && p.includes("문제지 2쪽") && p.includes("답안지"));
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

await test("이름 2중 대조 — 입력 = 종이 1쪽 = 명단이면 통과 · 빈칸은 무시 · 다르거나 · 못 읽거나 · 명단에 없거나 · 애매하면 보류", () => {
  assert.equal(sameName("김 지민", "김지민"), true);
  assert.deepEqual(nameCheck({ typed: "김지민", written: "김 지민", found: true }), { ok: true, why: "" });
  assert.match(nameCheck({ typed: "김지민", written: "김지만", found: true }).why, /「김지만」로 읽혀요/);
  assert.match(nameCheck({ typed: "김지민", written: "", found: true }).why, /읽지 못했어요/);
  assert.match(nameCheck({ typed: "김지민", written: "김지민", found: false }).why, /학생이 없어요/);
  assert.equal(nameCheck({ typed: "김지민", written: "김지민", sure: false, found: true }).ok, false);
});

await test("프린트 이름 비슷함 — 같음 1 · 품으면 높게 · 다르면 낮게 · 후보는 비슷한 순", () => {
  assert.equal(titleScore("2학기 기말 대비 1회", "2학기기말대비1회"), 1);
  assert.ok(titleScore("기말 대비 1회", "중2 2학기 기말 대비 1회") > 0.7);
  assert.ok(titleScore("일차함수 그래프", "확률 주머니 공") < 0.3);
  const c = titleMatches("기말 대비 1회", [{ id: 1, title: "중2 기말 대비 2회" }, { id: 2, title: "중2 기말 대비 1회" }, { id: 3, title: "확률 100제" }]);
  assert.deepEqual(c.map((x) => x.id), [2, 1]);
});

// ── ② 서버 — 가짜 DB ───────────────────────────────────────────────────────
function fakeDb(seed) {
  const T = JSON.parse(JSON.stringify(seed));
  T.tt_grade_requests ||= []; T.ai_calls ||= [];
  let nextId = 100;
  const calls = { rpc: [], upload: [], remove: [], applied: [] };
  const rpcImpl = { peek: { kind: "solve", round: 1, targets: null, done: [] }, fail: null };
  const get = (r, k) => { const m = /^(\w+)->>(\w+)$/.exec(k); return m ? (r[m[1]] || {})[m[2]] : r[k]; };     // plan->>guest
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
      let out = rows().filter(match).map((r) => JSON.parse(JSON.stringify(r)));     // 진짜 DB 처럼 사본을 돌려준다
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
      eq(k, v) { st.f.push((r) => get(r, k) === v); return b; },
    not() { return b; },
      neq(k, v) { st.f.push((r) => r[k] !== v); return b; },
      in(k, vs) { st.f.push((r) => vs.includes(r[k])); return b; },
      is(k, v) { st.f.push((r) => (get(r, k) ?? null) === v); return b; },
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
      if (!r.student_id) return { data: null, error: { code: "P0001", message: "학생이 정해지지 않은 요청이에요" } };
      const marks = (r.results || []).filter((x) => ["O", "X", "U"].includes(x.result));
      calls.applied.push({ id: r.id, student: r.student_id, marks: marks.map((x) => [x.seq, x.result]) });
      Object.assign(r, { status: "done", grading_id: 77, round: r.plan.round || 1 });
      return { data: { grading: 77, round: r.plan.round || 1, kind: r.plan.kind, marked: marks.length, left: 0, status: "done" }, error: null };
    },
    storage: { from: () => ({ async upload(p, buf) { calls.upload.push({ p, n: buf.length }); return { error: null }; }, async remove(ps) { calls.remove.push(...ps); return { error: null }; } }) },
  };
  return { T, svc, calls, rpcImpl };
}
const TEACH = "t-1", STU = "u-1";
const SEED = {
  profiles: [{ id: STU, member_code: "AB2CD3", name: "학생", nickname: "별" }, { id: TEACH, name: "박재우" }],
  tt_students: [{ id: 5, owner: TEACH, name: "김지민", active: true }, { id: 6, owner: TEACH, name: "이가원", active: true }],
  tt_prints: [
    { id: 10, owner: TEACH, code: "X3K56Q", title: "분수 프린트", pages: 2, n_items: 5, shelf: "active", options: {} },
    { id: 11, owner: TEACH, code: "QBX234", title: "보관함", pages: 1, n_items: 1, shelf: "library", options: {} },
    { id: 12, owner: TEACH, code: "SRV234", title: "설문", pages: 1, n_items: 1, shelf: "active", options: { survey: true } },
    { id: 14, owner: TEACH, code: "MNF234", title: "실전 모의고사 10회 기본", pages: 2, n_items: 3, shelf: "library",
      options: { library: { manifest: { items: [{ no: "1", answer: "4", choice: true, page: 1, bbox: [20, 100, 300, 300] }, { no: "2", answer: "12", page: 1 }, { no: "서답형 1", answer: "y = 2x + 1", page: 2 }] } } } },
    { id: 13, owner: TEACH, code: "MFX234", title: "중2 2학기 기말 대비 1회", sub: "매쓰플랫", pages: 2, n_items: 5, shelf: "active", options: {} },
  ],
  tt_print_items: [...ITEMS.map((x) => ({ ...x, print_id: 10 })), ...ITEMS.map((x) => ({ ...x, print_id: 13 }))],
  tt_targets: [{ print_id: 10, student_id: 5 }],
};
// 가짜 AI — 사진(IMGS[k])마다 정해 둔 응답. 지시에는 정답이 없어야 한다
const IMGS = Array.from({ length: 40 }, (_, k) => Buffer.from(`fake-jpeg-bytes-${k}-0123456789`).toString("base64"));
const fakeAI = (byShot) => async ({ text, image }) => {
  assert.ok(image && image.length > 10, "사진이 AI 로 감");
  for (const a of ["3/4", "12cm", "넓이가 같으므로"]) assert.ok(!text.includes(a), `정답 ${a} 이 AI 지시에 들어감`);
  return byShot[IMGS.indexOf(image)] || { items: [] };
};
const IMG = IMGS[0];
const shot = (k) => ({ op: "page", shot: k, image: IMGS[k] });
const call = async (db, uid, body, ai = async () => ({ items: [] })) => {
  try { return { ok: true, j: await gradeReqCore({ svc: db.svc, uid, body, ai, now: Date.parse("2026-12-09T10:00:00Z") }) }; }
  catch (e) { return { ok: false, status: e.status, msg: e.message, extra: e.extra || {} }; }
};

const P1 = (items, name = "김지민", extra = {}) => ({ code: "X3K56Q", name, items, ...extra });

await test("이름 · 코드 · 프린트 이름 — 이름 없음 · 없는 코드(→ 프린트 이름으로) · 보관함 · 설문 · 이름으로 찾으면 후보를 고름", async () => {
  const db = fakeDb(SEED);
  assert.match((await call(db, STU, { op: "start", code: "X3K56Q", name: " " })).msg, /이름을/);
  const nc = await call(db, STU, { op: "start", code: "222222", name: "김지민" });
  assert.equal(nc.status, 404); assert.equal(nc.extra.no_code, true);
  assert.match((await call(db, STU, { op: "start", code: "QBX-234", name: "김지민" })).msg, /받을 수 없는 프린트/);
  assert.match((await call(db, STU, { op: "start", code: "SRV234", name: "김지민" })).msg, /설문/);
  const pk = await call(db, STU, { op: "start", title: "기말 대비 1회", name: "김지민" });
  assert.ok(pk.ok, pk.msg); assert.equal(pk.j.pick[0].print_id, 13); assert.ok(!pk.j.pick.some((x) => x.print_id === 12), "설문은 후보에서 빠짐");
  assert.equal(db.T.tt_grade_requests.length, 0, "후보만 보여 줄 땐 요청을 만들지 않음");
  const s2 = await call(db, STU, { op: "start", title: "기말 대비 1회", print_id: 13, name: "김지민" });
  assert.ok(s2.ok, s2.msg); assert.equal(s2.j.code, "MFX234"); assert.equal(db.T.tt_grade_requests[0].title_typed, "기말 대비 1회");
  assert.match((await call(db, STU, { op: "start", title: "완전히다른것", name: "김지민" })).msg, /찾지 못했어요/);
});

await test("1차 전체 흐름 — 이름 입력 = 1쪽 이름 = 명단 → 쪽마다(사진은 선생님 저장 공간) → 확인 → 강사도구에 O · X · U 만 바로", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "x3k-56q", name: "김지민" });
  assert.ok(s.ok, s.msg);
  assert.deepEqual(s.j.plan.pages, [1, 2]); assert.equal(s.j.plan.n, 5); assert.equal(s.j.teacher, "박재우"); assert.equal(s.j.name_found, true);
  assert.equal(db.T.tt_grade_requests[0].student_id, 5);
  const ai = fakeAI({
    1: P1([{ seq: 1, answer: "③", sure: true }, { seq: 2, answer: "21", sure: true }], "김 지민"),
    2: { code: "X3K56Q", items: [{ seq: 3, answer: "", blank: true }, { seq: 4, answer: "12", sure: true }, { seq: 5, answer: "합동이다", sure: true }] },
  });
  const f0 = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(f0.status, 400); assert.match(f0.msg, /한 장 이상/, "사진 없이 확인");
  const p1 = await call(db, STU, { ...shot(1), id: s.j.id }, ai);
  assert.ok(p1.ok, p1.msg); assert.equal(p1.j.read, 2); assert.equal(p1.j.found, 2); assert.equal(p1.j.total, 5);
  assert.deepEqual(p1.j.name, { written: "김 지민", match: true, ok: true, why: "" }, "1쪽을 올리면 이름을 미리 맞대 봄");
  assert.equal(db.calls.upload[0].p, `${TEACH}/tt/X3K56Q/req/${s.j.id}/p01.jpg`, "선생님 저장 공간 · 코드 폴더");
  assert.equal((await call(db, STU, { op: "page", shot: 31, image: IMG, id: s.j.id }, ai)).status, 400, "30장 넘게");
  assert.equal((await call(db, "u-other", { ...shot(2), id: s.j.id }, ai)).status, 404, "남의 요청");
  await call(db, STU, { ...shot(2), id: s.j.id }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.ok(f.ok, f.msg);
  assert.equal(f.j.status, "done"); assert.equal(f.j.registered, true);
  assert.deepEqual(f.j.results.map((r) => r.result), ["O", "X", "U", "?", "?"]);
  assert.deepEqual(f.j.summary, { n: 5, O: 1, X: 1, U: 1, check: 2 });
  assert.deepEqual(db.calls.applied, [{ id: s.j.id, student: 5, marks: [[1, "O"], [2, "X"], [3, "U"]] }], "확인 문항은 강사도구에 안 적음");
  assert.equal(f.j.results[3].why, "단위가 빠졌어요", "학생 응답엔 정답 단위 없음");
  const row = db.T.tt_grade_requests.find((x) => x.id === s.j.id);
  assert.match(row.results[3].why, /정답 cm/, "선생님 기록엔 그대로");
  assert.equal(row.status, "done"); assert.equal(row.n_check, 2); assert.equal(row.grading_id, 77); assert.equal(row.name_written, "김 지민");
  assert.ok(!JSON.stringify(row.pages).includes(IMG), "사진 자체는 표에 넣지 않음(경로만)");
  const again = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(again.j.status, "done", "다시 눌러도 한 번만 적음"); assert.equal(db.calls.applied.length, 1);
  const m = await call(db, STU, { op: "mine" });
  assert.equal(m.j.requests[0].title, "분수 프린트"); assert.equal(m.j.requests[0].summary.O, 1);
});

await test("보류 — 종이 이름이 다름 · 명단에 없는 이름이면 자동 채점은 하되 강사도구에 안 적음", async () => {
  const ai = fakeAI({ 1: P1([{ seq: 1, answer: "③" }, { seq: 2, answer: "12" }], "이가원"), 2: { code: "X3K56Q", items: [{ seq: 3, answer: "3/4" }] } });
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  const p1 = await call(db, STU, { ...shot(1), id: s.j.id }, ai);
  assert.equal(p1.j.name.ok, false); assert.match(p1.j.name.why, /「이가원」로 읽혀요/);
  await call(db, STU, { ...shot(2), id: s.j.id }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(f.j.status, "hold"); assert.equal(f.j.registered, false); assert.match(f.j.hold_why, /이가원/);
  assert.deepEqual(f.j.results.slice(0, 3).map((r) => r.result), ["O", "O", "O"], "결과는 보여 줌");
  assert.equal(db.calls.applied.length, 0, "강사도구에 안 적음");
  const row = db.T.tt_grade_requests[0];
  assert.equal(row.status, "hold"); assert.match(row.name_why, /이가원/);
  // 명단에 없는 이름
  const db2 = fakeDb(SEED);
  const s2 = await call(db2, STU, { op: "start", code: "X3K56Q", name: "박없음" });
  assert.equal(s2.j.name_found, false); assert.equal(db2.T.tt_grade_requests[0].student_id, null);
  assert.equal(db2.calls.rpc.length, 0, "학생을 모르면 미리 보기(peek)도 안 함 — 전부 매김");
  const ai2 = fakeAI({ 1: P1([{ seq: 1, answer: "③" }], "박없음") });
  await call(db2, STU, { ...shot(1), id: s2.j.id }, ai2);
  await call(db2, STU, { ...shot(2), id: s2.j.id }, ai2);
  const f2 = await call(db2, STU, { op: "finish", id: s2.j.id });
  assert.equal(f2.j.status, "hold"); assert.match(f2.j.hold_why, /학생이 없어요/); assert.equal(db2.calls.applied.length, 0);
});

await test("보관함(등록 전) 프린트 — 등록 정보의 정답으로 채점만 하고 보류(이름이 맞아도) · 강사도구엔 안 적음", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "MNF-234", name: "김지민" });
  assert.ok(s.ok, s.msg); assert.equal(s.j.unregistered, true); assert.equal(s.j.plan.n, 3); assert.deepEqual(s.j.plan.pages, [1, 2]);
  assert.equal(db.calls.rpc.length, 0, "등록 전이면 미리 보기 없음");
  assert.equal(db.T.tt_grade_requests[0].plan.src, "manifest");
  const ai = fakeAI({ 1: P1([{ seq: 1, answer: "④" }, { seq: 2, answer: "13" }], "김지민", { code: "MNF234" }), 2: { code: "MNF234", items: [{ seq: 3, answer: "y=2x+1" }] } });
  await call(db, STU, { ...shot(1), id: s.j.id }, ai);
  await call(db, STU, { ...shot(2), id: s.j.id }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.equal(f.j.status, "hold"); assert.equal(f.j.hold_why, "", "학생에게는 「보냈어요」로만");
  assert.match(db.T.tt_grade_requests[0].name_why, /등록하지 않은/, "선생님 기록엔 까닭");
  assert.equal(db.T.tt_grade_requests[0].plan.name_ok, true, "이름이 맞았음 — 강사도구를 열면 저절로 등록 · 넣음");
  assert.deepEqual(f.j.results.map((r) => r.result), ["O", "X", "O"]);
  assert.equal(db.calls.applied.length, 0);
  const pk = await call(db, STU, { op: "start", title: "모의고사 10회", name: "김지민" });
  assert.ok(pk.j.pick.some((x) => x.print_id === 14), "프린트 이름으로도 보관함 것을 찾음");
});

await test("다시 풀기 차 — 틀린 · 안 푼 문항만, 그 쪽 + 1쪽 · 이번 차에 선생님이 이미 매긴 문항은 뺌", async () => {
  const db = fakeDb(SEED);
  db.rpcImpl.peek = { kind: "retry", round: 2, targets: [3, 4], done: [4] };
  const s = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal(s.j.plan.kind, "retry"); assert.equal(s.j.plan.round, 2);
  assert.deepEqual(s.j.plan.labels, ["3 (1)"]); assert.deepEqual(s.j.plan.pages, [1, 2]);
});

await test("이미 다 맞힌 프린트 · 매길 문항 없음 — 요청을 남기지 않음", async () => {
  const db = fakeDb(SEED);
  db.rpcImpl.fail = { code: "P0001", message: "이미 다 맞혀서 채점이 끝난 프린트예요" };
  const r = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal(r.status, 409); assert.match(r.msg, /다 맞혀서/);
  assert.equal(db.T.tt_grade_requests.length, 0);
  db.rpcImpl.fail = null; db.rpcImpl.peek = { kind: "solve", round: 1, targets: null, done: [1, 2, 3, 4, 5] };
  const r2 = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.match(r2.msg, /매길 문항이 없어요/); assert.equal(db.T.tt_grade_requests.length, 0);
});

await test("다른 프린트를 찍으면 그 쪽 문항은 확인으로 · 하루 쪽 수 · SQL 전이면 안내 · 그만두면 사진 지움", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  const ai = fakeAI({ 1: { code: "Q7W8E9", name: "김지민", items: [{ seq: 1, answer: "③" }, { seq: 2, answer: "12" }] }, 2: { code: "X3K56Q", items: [{ seq: 3, answer: "3/4" }] } });
  const p1 = await call(db, STU, { ...shot(1), id: s.j.id }, ai);
  assert.equal(p1.j.other, true);
  await call(db, STU, { ...shot(2), id: s.j.id }, ai);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.deepEqual(f.j.results.slice(0, 2).map((r) => r.result), ["?", "?"]);
  assert.match(f.j.results[0].why, /다른 프린트/);
  // 학생당 하루 한도 없음(Park 12-09) — 많이 써도 받음 · 쓴 양은 ai_calls 에 남김
  assert.equal(REQ_DAILY_PAGES, 0);
  const db2 = fakeDb({ ...SEED, ai_calls: Array.from({ length: 500 }, () => ({ user_id: STU, task: "photo_gradereq", created_at: "2026-12-09T05:00:00Z" })) });
  const s2 = await call(db2, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.ok((await call(db2, STU, { ...shot(1), id: s2.j.id }, ai)).ok, "한도 없음");
  assert.equal(db2.T.ai_calls.length, 501, "쓴 양은 남김");
  const db3 = fakeDb(SEED);
  const s3 = await call(db3, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  await call(db3, STU, { ...shot(1), id: s3.j.id }, fakeAI({}));
  await call(db3, STU, { op: "cancel", id: s3.j.id });
  assert.deepEqual(db3.calls.remove, [`${TEACH}/tt/X3K56Q/req/${s3.j.id}/p01.jpg`]);
  assert.equal(db3.T.tt_grade_requests[0].status, "canceled");
  const db4 = fakeDb(SEED);
  const from0 = db4.svc.from;
  const chain = () => { const c = { eq: () => c, is: () => c, then: (ok) => ok({ error: null }) }; return c; };
  db4.svc.from = (t) => (t === "tt_grade_requests" ? { update: chain,
    insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { code: "42P01", message: "relation tt_grade_requests does not exist" } }) }) }) } : from0(t));
  const r4 = await call(db4, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal(r4.status, 503); assert.equal(r4.extra.need_sql, true);
});

await test("사진 여러 장 — 쪽 칸 없이 아무 순서 · 문제지엔 빈칸 · 답안지엔 답이면 답 · 이름은 이름 칸이 찍힌 사진에서 · 30장 안 · 한꺼번에 올려도 안 빠짐 · 지우기", async () => {
  const db = fakeDb(SEED);
  const s = await call(db, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal(s.j.plan.max, 30);
  const ai = fakeAI({
    1: { code: "X3K56Q", items: [{ seq: 3, blank: true }, { seq: 4, blank: true }] },                       // 문제지 2쪽(답은 답안지에)
    2: { code: "", title: "분수 프린트 서답형 답안지", items: [{ seq: 3, answer: "3/4" }, { seq: 4, answer: "12cm" }] },
    3: P1([{ seq: 1, answer: "③" }, { seq: 2, answer: "12" }], "김지민"),                                 // 1쪽은 셋째로 찍음
    4: { code: "X3K56Q", items: [{ seq: 5, answer: "합동" }] },
    5: { code: "X3K56Q", items: [] },
  });
  // 다섯 장을 한꺼번에 — 사진 목록이 하나도 안 빠져야
  const all = await Promise.all([1, 2, 3, 4, 5].map((k) => call(db, STU, { ...shot(k), id: s.j.id }, ai)));
  assert.ok(all.every((x) => x.ok), all.map((x) => x.msg).join());
  const row = () => db.T.tt_grade_requests.find((x) => x.id === s.j.id);
  assert.deepEqual(row().pages.map((x) => x.page), [1, 2, 3, 4, 5]);
  assert.equal(row().name_written, "김지민", "이름 칸은 셋째 사진에서");
  assert.equal(Math.max(...all.map((x) => x.j.shots)), 5);
  const d = await call(db, STU, { op: "drop", id: s.j.id, shot: 5 });
  assert.ok(d.ok, d.msg); assert.equal(d.j.shots, 4); assert.equal(d.j.found, 5);
  assert.deepEqual(db.calls.remove, [`${TEACH}/tt/X3K56Q/req/${s.j.id}/p05.jpg`]);
  const f = await call(db, STU, { op: "finish", id: s.j.id });
  assert.ok(f.ok, f.msg); assert.equal(f.j.status, "done");
  assert.deepEqual(f.j.results.map((r) => r.result), ["O", "O", "O", "O", "?"], "문제지 빈칸보다 답안지의 답");
  // 14쪽 넘게(서답형 답안지까지) — 20장도 받음
  const db2 = fakeDb(SEED);
  const s2 = await call(db2, STU, { op: "start", code: "X3K56Q", name: "김지민" });
  for (let k = 1; k <= 20; k++) assert.ok((await call(db2, STU, { ...shot(k), id: s2.j.id }, fakeAI({}))).ok, `${k}장째`);
  assert.equal(db2.T.tt_grade_requests[0].pages.length, 20);
});

await test("로그인 없이(서술형 대비, 12월 16일까지) — 서술형 판 코드만 · 학생과 안 이음(남의 이름 막기) · AI 안 부름(사진만 채점 요청함에) · 이 기기 표로만 · 날짜 · 하루 상한", async () => {
  const G1 = "a".repeat(32), G2 = "b".repeat(32);
  const codes = async () => new Set(["X3K56Q"]);
  const noAI = async () => { throw new Error("손님은 AI 를 부르면 안 됨"); };
  const gcall = (db, guest, body, now = Date.parse("2026-12-10T10:00:00Z")) =>
    gradeReqCore({ svc: db.svc, uid: null, guest, guestCodes: codes, body, ai: noAI, now }).then((j) => ({ ok: true, j }), (e) => ({ ok: false, status: e.status, msg: e.message, extra: e.extra || {} }));
  const db = fakeDb(SEED);
  assert.equal((await gcall(db, null, { op: "mine" })).status, 401, "표 없으면 로그인");
  const no = await gcall(db, G1, { op: "start", code: "MFX234", name: "김지민" });
  assert.equal(no.status, 403); assert.match(no.msg, /서술형 대비/);
  assert.equal((await gcall(db, G1, { op: "start", title: "기말 대비 1회", name: "김지민" })).status, 404, "이름으로 찾아도 서술형 판 밖은 안 나옴");
  const s = await gcall(db, G1, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.ok(s.ok, s.msg);
  const row = () => db.T.tt_grade_requests.find((x) => x.id === s.j.id);
  assert.equal(row().student_id, null, "명단에 있는 이름을 대도 학생과 잇지 않음");
  assert.equal(db.calls.rpc.length, 0, "강사도구 함수도 안 부름");
  assert.equal(row().app_user, TEACH); assert.match(row().plan.guest, /^[a-f0-9]{32}$/); assert.ok(row().plan.guest !== G1, "표는 해시로만");
  const p1 = await gcall(db, G1, { ...shot(1), id: s.j.id });
  assert.ok(p1.ok, p1.msg); assert.equal(p1.j.queued, true);
  await gcall(db, G1, { ...shot(2), id: s.j.id });
  assert.equal(db.calls.upload.length, 2, "사진은 저장"); assert.equal(db.T.ai_calls.filter((x) => x.task === "photo_gradereq_guest").length, 2);
  assert.equal((await gcall(db, G2, { ...shot(3), id: s.j.id })).status, 404, "다른 기기 표로는 못 만짐");
  assert.equal((await call(db, TEACH, { ...shot(3), id: s.j.id })).status, 404, "로그인 계정으로도 손님 요청은 못 만짐");
  const f = await gcall(db, G1, { op: "finish", id: s.j.id });
  assert.ok(f.ok, f.msg); assert.equal(f.j.status, "queued");
  assert.equal(row().status, "hold"); assert.match(row().name_why, /로그인 없이/); assert.equal(db.calls.applied.length, 0, "강사도구 학생 기록에 안 들어감");
  const m = await gcall(db, G1, { op: "mine" });
  assert.equal(m.j.requests[0].status, "queued"); assert.equal(m.j.requests[0].hold_why, "", "손님에게 내부 까닭은 안 보임");
  assert.equal((await gcall(db, G2, { op: "mine" })).j.requests.length, 0);
  assert.equal((await call(db, TEACH, { op: "mine" })).j.requests.length, 0, "로그인 「내 요청」엔 손님 것이 안 섞임");
  // 선생님이 결과를 넣으면(채점 요청함) 손님 화면에 뜬다
  Object.assign(row(), { status: "done", results: [{ seq: 1, label: "1", read: "③", result: "O", why: "" }] });
  assert.equal((await gcall(db, G1, { op: "mine" })).j.requests[0].summary.O, 1);
  const late = await gcall(db, G1, { op: "start", code: "X3K56Q", name: "김지민" }, Date.parse("2026-12-16T15:00:01Z"));
  assert.equal(late.status, 403); assert.equal(late.extra.guest_closed, true, "12월 17일 0시(한국)부터 닫힘");
  assert.ok((await gcall(db, G1, { op: "start", code: "X3K56Q", name: "김지민" }, Date.parse("2026-12-16T14:59:00Z"))).ok, "16일 밤까지 열림");
  assert.ok((await gcall(db, G1, { op: "mine" }, Date.parse("2026-12-20T00:00:00Z"))).ok, "「최근에 보낸 것」은 기간 뒤에도 볼 수 있음");
  const db2 = fakeDb({ ...SEED, ai_calls: Array.from({ length: 400 }, () => ({ user_id: TEACH, task: "photo_gradereq_guest", created_at: "2026-12-10T05:00:00Z" })) });
  const s2 = await gcall(db2, G1, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal((await gcall(db2, G1, { ...shot(1), id: s2.j.id })).status, 429, "손님 전체 하루 상한");
});

await test("방학 숙제 검사(로그인 없이 · hw 프린트) — 강사도구 이름만 · AI 로 채점 · 2중 대조면 바로 넣음 · 다른 프린트는 막힘 · 기간", async () => {
  const G1 = "c".repeat(32);
  const HWP = { id: 20, owner: TEACH, code: "HW2345", title: "방학 숙제 ①", pages: 2, n_items: 5, shelf: "active",
    options: { library: { manifest: { hw: { until: "2027-02-28" }, items: [{ no: "1", answer: "3/4", hint: ["분모를 같게", "→ 이제 마지막 계산만"], q: "문제 1" }] } } } };
  const SEED2 = { ...SEED, tt_prints: [...SEED.tt_prints, HWP], tt_print_items: [...SEED.tt_print_items, ...ITEMS.map((x) => ({ ...x, print_id: 20 }))] };
  const now = Date.parse("2026-12-28T10:00:00Z");
  const g = (db, body, ai = async () => ({ items: [] }), t = now) =>
    gradeReqCore({ svc: db.svc, uid: null, guest: G1, guestCodes: async () => new Set(), body, ai, now: t }).then((j) => ({ ok: true, j }), (e) => ({ ok: false, status: e.status, msg: e.message, extra: e.extra || {} }));
  const db = fakeDb(SEED2);
  const nick = await g(db, { op: "start", code: "HW2345", name: "지민짱" });
  assert.equal(nick.status, 404); assert.equal(nick.extra.no_name, true, "명단에 없는 별명은 시작 안 됨");
  assert.equal(db.T.tt_grade_requests.length, 0);
  const other = await g(db, { op: "start", code: "X3K56Q", name: "김지민" });
  assert.equal(other.status, 403, "hw 가 아닌 프린트는 (서술형 기간도 끝나) 막힘");
  const s = await g(db, { op: "start", code: "HW2345", name: "김지민" });
  assert.ok(s.ok, s.msg); assert.equal(s.j.hw, true); assert.equal(s.j.name_found, true);
  const row = () => db.T.tt_grade_requests.find((x) => x.id === s.j.id);
  assert.equal(row().student_id, 5, "강사도구 학생과 이음"); assert.equal(row().plan.hw, true); assert.match(row().plan.guest, /^[a-f0-9]{32}$/);
  const ai = fakeAI({
    1: P1([{ seq: 1, answer: "③", sure: true }, { seq: 2, answer: "21", sure: true }], "김지민", { code: "HW2345" }),
    2: { code: "HW2345", items: [{ seq: 3, answer: "", blank: true }, { seq: 4, answer: "12", sure: true }, { seq: 5, answer: "합동이다", sure: true }] },
  });
  const p1 = await g(db, { ...shot(1), id: s.j.id }, ai);
  assert.ok(p1.ok, p1.msg); assert.ok(!p1.j.queued, "AI 로 읽음"); assert.equal(p1.j.name.ok, true);
  await g(db, { ...shot(2), id: s.j.id }, ai);
  assert.equal(db.T.ai_calls.filter((x) => x.task === "photo_gradereq_hw").length, 2);
  const f = await g(db, { op: "finish", id: s.j.id });
  assert.ok(f.ok, f.msg); assert.equal(f.j.status, "done"); assert.equal(f.j.registered, true);
  assert.equal(db.calls.applied.length, 1); assert.equal(db.calls.applied[0].student, 5, "도예 기록에 바로");
  assert.ok(f.j.results.every((r) => !("answer" in r)), "정답은 안 보냄");
  const m = await g(db, { op: "mine" });
  assert.equal(m.j.requests[0].status, "done");
  // 종이 이름이 다르면 보류(선생님 확인)
  const db2 = fakeDb(SEED2);
  const s2 = await g(db2, { op: "start", code: "HW2345", name: "김지민" });
  const ai2 = fakeAI({ 1: P1([{ seq: 1, answer: "③", sure: true }], "이가원", { code: "HW2345" }) });
  await g(db2, { ...shot(1), id: s2.j.id }, ai2);
  const n1 = await g(db2, { op: "finish", id: s2.j.id });
  assert.equal(n1.status, 409, "종이 이름이 다르면 다시 찍기"); assert.match(n1.msg, /이가원/); assert.equal(n1.extra.name_retake, true);
  assert.equal((await g(db2, { op: "finish", id: s2.j.id })).extra.last, true, "두 번째도 다르면 다음부터는 그대로 받아 선생님 확인으로");
  const f2 = await g(db2, { op: "finish", id: s2.j.id });
  assert.equal(f2.j.status, "hold"); assert.ok(f2.j.hold_why, "까닭을 보여 줌"); assert.equal(db2.calls.applied.length, 0);
  // 기간이 지나면
  assert.equal((await g(fakeDb(SEED2), { op: "start", code: "HW2345", name: "김지민" }, async () => ({}), Date.parse("2027-02-28T15:00:01Z"))).status, 403);
  assert.equal(hwOpen(HWP, Date.parse("2027-02-28T14:59:00Z")), true);
  // 하루 상한
  const db3 = fakeDb({ ...SEED2, ai_calls: Array.from({ length: 600 }, () => ({ user_id: TEACH, task: "photo_gradereq_hw", created_at: "2026-12-28T05:00:00Z" })) });
  const s3 = await g(db3, { op: "start", code: "HW2345", name: "김지민" });
  assert.equal((await g(db3, { ...shot(1), id: s3.j.id }, ai)).status, 429);
});

await test("AI 읽기가 멈추면 — 크레딧 · 키 문제는 선생님 「알림」에 까닭(30분에 한 번) · 쓴 양은 안 셈 · 올린 사진은 치움 · 바쁠 때는 다시 올리라고만", async () => {
  const HWP = { id: 20, owner: TEACH, code: "HW2345", title: "방학 숙제 ①", pages: 2, n_items: 5, shelf: "active", options: { library: { manifest: { hw: { until: "2027-02-28" }, items: [] } } } };
  const SEED2 = { ...SEED, tt_prints: [...SEED.tt_prints, HWP], tt_print_items: [...SEED.tt_print_items, ...ITEMS.map((x) => ({ ...x, print_id: 20 }))] };
  const t0 = Date.parse("2026-12-24T07:00:00Z");
  const g = (db, body, ai, t = t0) => gradeReqCore({ svc: db.svc, uid: null, guest: "d".repeat(32), guestCodes: async () => new Set(), body, ai, now: t }).then((j) => ({ ok: true, j }), (e) => ({ ok: false, status: e.status, msg: e.message, extra: e.extra || {} }));
  const boom = (msg, status, kind) => async () => { throw Object.assign(new Error("AI 호출 실패: " + msg), { status, kind }); };
  const CREDIT = "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.";
  // 까닭 가르기
  const kind = (msg, status, k) => aiDown(Object.assign(new Error(msg), { status, kind: k })).kind;
  assert.equal(kind("AI 호출 실패: " + CREDIT, 400, "invalid_request_error"), "credit");
  assert.equal(kind("AI 호출 실패: You have reached your specified API usage limits.", 400, "invalid_request_error"), "credit");
  assert.equal(kind("AI 호출 실패: invalid x-api-key", 401, "authentication_error"), "key");
  assert.equal(kind("AI 호출 실패: model: claude-nope", 404, "not_found_error"), "model");
  assert.equal(kind("AI 호출 실패: Overloaded", 529, "overloaded_error"), "busy");
  assert.equal(kind("AI 호출 실패: rate limit", 429, "rate_limit_error"), "busy");
  assert.equal(kind("AI 응답을 JSON으로 해석하지 못했어요 — 다시 시도해 주세요"), "", "호출은 됐던 것");
  assert.equal(kind("서버 오류"), "");
  // 크레딧 — 학생에게는 선생님께 알리라고만, 선생님 알림에는 까닭과 원문
  const db = fakeDb(SEED2);
  const s = await g(db, { op: "start", code: "HW2345", name: "김지민" });
  const p1 = await g(db, { ...shot(1), id: s.j.id }, boom(CREDIT, 400, "invalid_request_error"));
  assert.equal(p1.status, 503); assert.equal(p1.extra.need_credit, true); assert.equal(p1.extra.ai_down, "credit");
  assert.match(p1.msg, /선생님께 알려/); assert.ok(!/credit|결제|크레딧/i.test(p1.msg), "학생 화면에는 요금 이야기가 안 보임");
  assert.equal(db.T.ai_calls.length, 0, "거절된 시도는 쓴 양으로 세지 않음(하루 상한을 안 깎음)");
  assert.equal(db.calls.upload.length, 1); assert.deepEqual(db.calls.remove, [db.calls.upload[0].p], "못 읽은 사진은 저장 공간에서 치움");
  assert.equal(db.T.tt_grade_requests[0].pages.length, 0);
  const ev = () => (db.T.tt_events || []).filter((e) => e.kind === "hw_notice" && e.detail.ai);
  assert.equal(ev().length, 1); assert.equal(ev()[0].owner, TEACH); assert.equal(ev()[0].detail.ai, "credit"); assert.equal(ev()[0].detail.code, "HW2345"); assert.equal(ev()[0].detail.name, "김지민");
  assert.match(ev()[0].detail.why, /크레딧/); assert.match(ev()[0].detail.why, /platform\.claude\.com/); assert.match(ev()[0].detail.msg, /^Your credit balance is too low/);
  for (const k of [2, 3, 4]) await g(db, { ...shot(k), id: s.j.id }, boom(CREDIT, 400, "invalid_request_error"), t0 + k * 60000);
  assert.equal(ev().length, 1, "같은 까닭은 30분 안에 한 번만");
  await g(db, { ...shot(5), id: s.j.id }, boom(CREDIT, 400, "invalid_request_error"), t0 + 31 * 60000);
  assert.equal(ev().length, 2, "30분이 지나도 그대로면 한 번 더");
  await g(db, { ...shot(6), id: s.j.id }, boom("invalid x-api-key", 401, "authentication_error"), t0 + 32 * 60000);
  assert.equal(ev().length, 3); assert.equal(ev()[2].detail.ai, "key"); assert.match(ev()[2].detail.why, /ANTHROPIC_API_KEY/);
  // 잠깐 바쁜 것 — 다시 올리라고만, 알림 없음
  const busy = await g(db, { ...shot(7), id: s.j.id }, boom("Overloaded", 529, "overloaded_error"), t0 + 33 * 60000);
  assert.equal(busy.status, 503); assert.equal(busy.extra.ai_busy, true); assert.match(busy.msg, /다시 올리기/); assert.equal(ev().length, 3); assert.equal(db.T.ai_calls.length, 0);
  // 호출은 됐는데 답을 못 알아본 것 — 쓴 양으로는 센다
  const bad = await g(db, { ...shot(8), id: s.j.id }, async () => { throw new Error("AI 응답을 JSON으로 해석하지 못했어요 — 다시 시도해 주세요"); }, t0 + 34 * 60000);
  assert.equal(bad.ok, false); assert.equal(db.T.ai_calls.length, 1);
  // 충전된 뒤 — 같은 요청에서 그대로 다시 올리면 읽힘(코드 수정 없이)
  const ok = await g(db, { ...shot(1), id: s.j.id }, fakeAI({ 1: P1([{ seq: 1, answer: "③", sure: true }], "김지민", { code: "HW2345" }) }), t0 + 40 * 60000);
  assert.ok(ok.ok, ok.msg); assert.equal(ok.j.read, 1); assert.equal(db.T.ai_calls.length, 2); assert.equal(db.T.tt_grade_requests[0].pages.length, 1);
  // 이미 읽어 둔 번호를 다시 올리다 실패하면 앞 사진은 지우지 않음
  const n0 = db.calls.remove.length;
  await g(db, { ...shot(1), id: s.j.id }, boom(CREDIT, 400, "invalid_request_error"), t0 + 41 * 60000);
  assert.equal(db.calls.remove.length, n0, "적혀 있는 사진은 그대로");
});

await test("방학 숙제 질문하기 — 코드 + 번호 → 푸는 방법만(정답 없음) · hw 아닌 프린트 · 없는 번호", async () => {
  const HWP = { id: 20, owner: TEACH, code: "HW2345", title: "방학 숙제 ①", shelf: "library",
    options: { library: { manifest: { hw: { until: "2027-02-28" }, items: [{ no: "1", answer: "7", hint: ["어떤 수를 x로", "식: 2x + 3 = 17", "→ 이제 마지막 계산만"], q: "어떤 수의 2배에 3을 더하면 17", topic: "수" }, { no: "2", answer: "1" }] } } } };
  const db = fakeDb({ ...SEED, tt_prints: [...SEED.tt_prints, HWP] });
  const now = Date.parse("2026-12-28T10:00:00Z");
  const h = (body, t = now) => hwHintCore({ svc: db.svc, body, now: t }).then((j) => ({ ok: true, j }), (e) => ({ ok: false, status: e.status, msg: e.message }));
  const a = await h({ code: "hw2-345", no: "1번" });
  assert.ok(a.ok, a.msg); assert.equal(a.j.hint.length, 3); assert.equal(a.j.n, 2); assert.ok(!JSON.stringify(a.j).includes('"answer"'), "정답 칸 없음");
  assert.equal((await h({ code: "HW2345", no: "9" })).status, 404);
  assert.match((await h({ code: "HW2345", no: "2" })).msg, /아직 푸는 방법이 없어요/);
  assert.equal((await h({ code: "X3K56Q", no: "1" })).status, 404, "hw 아닌 프린트");
  assert.match((await h({ code: "HW2345", no: "1" }, Date.parse("2027-03-01T00:00:00Z"))).msg, /기간이 끝난/);
  assert.match((await h({ code: "HW23", no: "1" })).msg, /6글자/);
});

// ── ③ SQL ────────────────────────────────────────────────────────────────────
await test("숙제 판정(여러 차) — 글로 된 답을 똑같이 적음 · 차례 기호 · 만 · 억으로 쓴 수", () => {
  const D = (k, g) => decide({ answer: k }, { answer: g, sure: true }, { desk: true }).result;
  assert.equal(D("돌쇠, 6개", "돌쇠 6개"), "O"); assert.equal(D("돌쇠, 6개", "복이, 6개"), "?");
  assert.equal(D("솔방울 마을", "솔방울마을"), "O"); assert.equal(D("이억 삼천칠백사만", "이억삼천칠백사만"), "O"); assert.equal(D("이억 삼천칠백사만", "이억 삼천칠백사"), "?");
  assert.equal(D("3.5개", "35개"), "X"); assert.ok(sameWords("하준", " 하준 ")); assert.ok(!sameWords("12", "12"));
  assert.equal(D("ㄴ → ㄹ → ㄱ → ㄷ", "ㄴㄹㄱㄷ"), "O"); assert.equal(D("ㄴ → ㄹ → ㄱ → ㄷ", "ㄴ, ㄹ, ㄱ, ㄷ"), "O"); assert.equal(D("ㄴ → ㄹ → ㄱ → ㄷ", "ㄹ → ㄴ → ㄱ → ㄷ"), "X");
  assert.equal(D("ㄱ, ㄷ", "ㄷ, ㄱ"), "O", "화살표 없는 「모두 고르기」는 차례 상관없음 그대로");
  assert.equal(D("60000 L", "6만 L"), "O"); assert.equal(D("40000 kg", "4만 kg"), "O"); assert.equal(D("237040000", "2억 3704만"), "O"); assert.equal(D("40000 kg", "4만 1 kg"), "X");
  assert.equal(manNum("91억 2116만 1386"), "9121161386"); assert.equal(manNum("6 8491 0000"), "6 8491 0000");
  assert.equal(decide({ answer: "돌쇠, 6개" }, { answer: "돌쇠, 6개", sure: true }).result, "?", "숙제 채점이 아니면 그대로 선생님");
});

await test("SQL — 표 · 보류 넣기 함수 · 서버 전용 적기 함수 권한 · 학생은 자기 요청만 읽기", () => {
  const sql = fs.readFileSync(path.join(ROOT, "supabase/2026-12_tt_grade_requests.sql"), "utf8");
  for (const s of ["create table if not exists public.tt_grade_requests", "name_typed", "name_written", "'hold'", "function public.tt_req_assign",
    "function public.tt_req_apply", "tt_open_grading(r.print_id, r.student_id, v_purpose)", "public.tt_mark(v_gid", "public.tt_close_grading(v_gid, 'done', false)",
    "insert into public.tt_scans", "request.jwt.claims"]) assert.ok(sql.includes(s), s);
  assert.match(sql, /revoke all on function public\.tt_req_apply\(bigint, jsonb, boolean\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.tt_req_apply\(bigint, jsonb, boolean\) to service_role;/);
  assert.match(sql, /tt_grade_requests_sender on public\.tt_grade_requests for select to authenticated using \(app_user = \(select auth\.uid\(\)\)\)/);
  assert.ok(!/for (insert|update|all) to authenticated using \(app_user/.test(sql), "학생은 쓰지 못함");
  assert.match(sql, /grant execute on function public\.tt_req_assign\(bigint, bigint\) to authenticated;/);
  assert.ok(/tt_req_assign[\s\S]*owner = auth\.uid\(\)[\s\S]*tt_req_apply\(r\.id, null, false\)/.test(sql), "선생님 것만 넣음");
});

console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
