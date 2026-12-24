// 강사도구 표 흉내(메모리) — 여러 차 채점 숙제 시험(hwrounds.test.mjs · smoke/hwdesk.smoke.mjs)이 함께 쓴다.
// supabase-js 처럼 부르고(from().select().eq()… · rpc), 차를 정하는 규칙은 SQL tt_req_apply(supabase/2026-12_tt_grade_requests.sql)를 그대로 옮겼다:
//   채점이 없으면 1차 · 열려 있으면 그 차를 이어서 · 닫혔으면 틀린(X · U) 문항만 다음 차 · 이번 차 문항을 다 매기면 닫음
export const TEACH = "00000000-0000-4000-8000-00000000000a";

export function roundsDb(seed = {}) {
  const T = { profiles: [], memberships: [], tt_students: [], tt_prints: [], tt_print_items: [], tt_gradings: [], tt_sessions: [], tt_marks: [], tt_grade_requests: [], tt_events: [], ai_calls: [], ...JSON.parse(JSON.stringify(seed)) };
  let id = 1000;
  const get = (r, k) => { const m = /^(\w+)->>(\w+)$/.exec(k); if (!m) return r[k]; const v = (r[m[1]] || {})[m[2]]; return v == null ? null : String(v); };
  const copy = (x) => JSON.parse(JSON.stringify(x));
  function from(table) {
    const rows = () => (T[table] ||= []), st = { op: "select", f: [], ord: [], lim: null, one: false, head: false, v: null };
    const run = () => {
      const hit = rows().filter((r) => st.f.every((f) => f(r)));
      if (st.op === "insert") {
        const add = (Array.isArray(st.v) ? st.v : [st.v]).map((r) => ({ id: ++id, ...(table === "tt_grade_requests" ? { status: "open", plan: {}, pages: [], results: [], grading_id: null, round: null, name_why: "", seen_at: null, done_at: null, created_at: new Date(1e12 + id * 1000).toISOString(), updated_at: null } : table === "ai_calls" ? { created_at: new Date().toISOString() } : {}), ...copy(r) }));
        rows().push(...add); return { data: copy(st.one ? add[0] : add), error: null };
      }
      if (st.op === "update") { hit.forEach((r) => Object.assign(r, copy(st.v))); return { data: copy(st.one ? hit[0] || null : hit), error: null }; }
      if (st.op === "delete") { T[table] = rows().filter((r) => !hit.includes(r)); return { data: null, error: null }; }
      if (st.head) return { data: null, count: hit.length, error: null };
      let out = [...hit];
      for (const [k, asc] of [...st.ord].reverse()) out.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1));
      if (st.lim != null) out = out.slice(0, st.lim);
      return { data: copy(st.one ? out[0] || null : out), error: null };
    };
    const b = {
      select(_c, o = {}) { if (st.op === "select") st.head = !!o.head; return b; },
      insert(v) { st.op = "insert"; st.v = v; return b; }, update(v) { st.op = "update"; st.v = v; return b; }, delete() { st.op = "delete"; return b; },
      eq(k, v) { st.f.push((r) => get(r, k) === v); return b; }, neq(k, v) { st.f.push((r) => get(r, k) !== v); return b; }, is(k, v) { st.f.push((r) => (get(r, k) ?? null) === v); return b; },
      in(k, vs) { st.f.push((r) => vs.includes(get(r, k))); return b; }, gt(k, v) { st.f.push((r) => get(r, k) > v); return b; }, gte(k, v) { st.f.push((r) => String(get(r, k)) >= String(v)); return b; },
      not() { return b; }, order(k, o = {}) { st.ord.push([k, o.ascending !== false]); return b; }, limit(n) { st.lim = n; return b; },
      single() { st.one = true; return b; }, maybeSingle() { st.one = true; return b; },
      then(ok, no) { return Promise.resolve().then(run).then(ok, no); },
    };
    return b;
  }
  function apply({ p_request, p_peek }) {
    const r = T.tt_grade_requests.find((x) => x.id === p_request), items = T.tt_print_items.filter((i) => i.print_id === r.print_id).map((i) => i.seq);
    if (!r.student_id) throw new Error("학생이 정해지지 않은 요청이에요");
    let g = T.tt_gradings.filter((x) => x.print_id === r.print_id && x.student_id === r.student_id).sort((a, b) => b.attempt - a.attempt)[0];
    const ss = () => T.tt_sessions.filter((x) => x.grading_id === g.id).sort((a, b) => a.no - b.no), marksOf = (round) => { const nos = new Set(ss().filter((x) => x.round === round).map((x) => x.no)); return T.tt_marks.filter((m) => m.grading_id === g.id && nos.has(m.session_no)); };
    let s = g && ss().pop(), kind = "solve", round = 1, targets = null, open = !!(s && !s.ended_at);
    const again = !!(g && r.plan && r.plan.again && Date.parse(g.created_at || "2026-12-25T00:00:00Z") < Date.parse(r.plan.again));      // 예전 응시는 두고 새 응시(supabase/2026-12_tt_req_again.sql)
    if (again) { if (p_peek) return { kind: "solve", round: 1, targets: null, done: [], again: true }; T.tt_gradings.push(g = { id: ++id, owner: r.owner, print_id: r.print_id, student_id: r.student_id, attempt: g.attempt + 1, status: "open", created_at: "2026-12-28T10:00:00Z" }); s = null; open = false; }
    else if (open) ({ kind, round, targets } = s);
    else if (g && g.status === "done") {
      const last = new Map(T.tt_marks.filter((m) => m.grading_id === g.id).sort((a, b) => a.session_no - b.session_no).map((m) => [m.seq, m.result]));
      targets = items.filter((q) => ["X", "U", "P"].includes(last.get(q)));
      if (!targets.length) throw Object.assign(new Error("이미 다 맞혀서 채점이 끝난 프린트예요"), { code: "P0001" });
      kind = "retry"; round = Math.max(...ss().map((x) => x.round)) + 1;
    }
    if (p_peek) return { kind, round, targets, done: g ? marksOf(round).map((m) => m.seq) : [] };
    if (!g) T.tt_gradings.push(g = { id: ++id, owner: r.owner, print_id: r.print_id, student_id: r.student_id, attempt: 1, status: "open", created_at: "2026-12-28T10:00:00Z" });
    if (!open) { s = { id: ++id, grading_id: g.id, no: ss().length + 1, round, kind, targets, ended_at: null }; T.tt_sessions.push(s); g.status = "open"; }
    const got = new Set(marksOf(round).map((m) => m.seq)), want = targets || items;
    for (const x of r.results) if (["O", "X", "U"].includes(x.result) && want.includes(x.seq) && !got.has(x.seq)) { got.add(x.seq); T.tt_marks.push({ id: ++id, grading_id: g.id, seq: x.seq, result: x.result, session_no: s.no, answer: x.read || "" }); }
    const left = want.filter((q) => !got.has(q)).length;
    if (!left) { s.ended_at = "2026-12-28T10:00:00Z"; g.status = "done"; }
    Object.assign(r, { grading_id: g.id, round, status: "done", done_at: "2026-12-28T10:00:00Z" });
    return { grading: g.id, round, kind, left, status: g.status };
  }
  const svc = { from,
    async rpc(fn, a) { try { if (fn === "tt_hw_again") { if (seed.noAgain) throw new Error("없는 함수"); return { data: true, error: null }; } if (fn !== "tt_req_apply") throw new Error("없는 함수 " + fn); return { data: copy(apply(a)), error: null }; } catch (e) { return { data: null, error: { message: e.message, code: e.code || "P0001" } }; } },
    storage: { from: () => ({ async upload() { return { error: null }; }, async remove() { return { error: null }; }, async createSignedUrl(p) { return { data: { signedUrl: `https://signed.example/${encodeURIComponent(p)}` }, error: null }; } }) },
  };
  return { T, svc };
}

// ── 시험용 숙제 두 묶음(지어낸 문제) — 앞 숙제의 오답 풀이를 끝내야 뒤 숙제가 열린다 ──
const HELP = { concept: [{ t: "분모의 유리화", lines: ["분모의 근호를 없애요.", "√(1/23) = √23/23"] }], steps: [{ t: "곱셈", rule: "근호 안의 수끼리 곱해요.", ex: [["√23 × √3", "= √69"]] }, { t: "나눗셈", rule: "나누는 수를 뒤집어 곱해요.", ex: [["√46 ÷ √23", "= √2"]] }] };
export const FIRST = { code: "RND234", title: "근호 연습 6제", hw: { until: "2027-01-04", kind: "방학 숙제", flow: "rounds", form: "simplest", next: "MXD234", help: HELP },
  items: [["√13 × √2", "√26"], ["√34 ÷ √17", "√2"], ["1/√19", "√19/19"], ["4/√26", "2√26/13"], ["√3/√17", "√51/17"], ["√13 × √52", "26"]].map(([q, answer], k) => ({ no: String(k + 1), q, answer, topic: k < 3 ? "1단계 곱셈과 나눗셈" : "2단계 유리화", page: 1, bbox: [40, 100 + 100 * k, 560, 190 + 100 * k] })) };
export const NEXT = { code: "MXD234", title: "근호 혼합 3제", hw: { until: "2027-01-04", kind: "방학 숙제", flow: "rounds", form: "simplest", need: "RND234", sheet: "학생용", screen: true, help: HELP },
  items: [["√19 + 2√19", "3√19"], ["26/√13 + √13", "3√13"], ["√2 × √17 - √34/2", "√34/2"]].map(([q, answer], k) => ({ no: String(k + 1), q, answer, topic: "1단계 혼합 계산", page: 1, bbox: [40, 100 + 100 * k, 560, 190 + 100 * k] })) };
export const OLD = { code: "HW2345", title: "분수 숙제 ①", hw: { until: "2027-01-04", kind: "방학 숙제" }, items: [{ no: "1", answer: "3/4", hint: ["분모를 같게 해요", "→ 이제 마지막 계산만 하면 답이에요!"], q: "1/2 + 1/4" }] };
// 해설을 둔 숙제(「해설 확인하기」) — 등록 전 예전 방식 · 등록된 여러 차 채점 숙제
const EXPLAIN = (code) => ({ v: 1, code, items: [{ no: "1", q: "1/2 + 1/4", a: "3/4", s: ["분모를 같게 해요: 1/2 = 2/4", "2/4 + 1/4 = 3/4"] }, { no: "2", q: "상자 3개에 귤이 <4개씩> 있어요. 모두 몇 개인가요?", a: "12개", s: ["4 × 3 = 12개"] }, { no: "3", q: "", a: "②", s: ["네 각이 모두 직각이에요 → ②"] }] });
const SOL_ITEMS = [{ no: "1", answer: "3/4", hint: ["분모를 같게"], q: "1/2 + 1/4", page: 1 }, { no: "2", answer: "12", hint: ["곱해요"], q: "귤", page: 1 }, { no: "3", answer: "2", hint: ["뜻"], q: "사각형", page: 1 }];
export const SOLD = { code: "SXR234", title: "해설이 있는 숙제 ①", hw: { until: "2027-01-04", kind: "방학 숙제" }, items: SOL_ITEMS };
export const SOLR = { code: "SXR567", title: "해설이 있는 여러 차 숙제", hw: { until: "2027-01-04", kind: "방학 숙제", flow: "rounds", help: { concept: [{ t: "분수", lines: ["분모를 같게"] }], steps: [] } }, items: SOL_ITEMS };
export const seedOf = (uid) => ({
  profiles: [{ id: TEACH, name: "박선생" }, { id: uid, name: "gildong77" }],
  tt_students: [{ id: 5, owner: TEACH, name: "홍길동", active: true }, { id: 6, owner: TEACH, name: "이몽룡", active: true }],
  tt_prints: [[1, FIRST, "active", []], [2, NEXT, "active", [{ role: "학생용", name: "x.pdf", path: "MXD234/extras/x1.pdf" }]], [3, OLD, "library", []], [4, SOLD, "library", []], [5, SOLR, "active", []]].map(([id, m, shelf, extras]) => ({ id, owner: TEACH, code: m.code, title: m.title, sub: "", pages: 1, n_items: m.items.length, shelf, options: { library: { manifest: m, ...([SOLD, SOLR].includes(m) ? { explain: EXPLAIN(m.code) } : {}) } }, files: { extras } })),
  tt_print_items: [[1, FIRST], [2, NEXT], [5, SOLR]].flatMap(([p, m]) => m.items.map((it, k) => ({ print_id: p, owner: TEACH, seq: k + 1, label: it.no, answer: it.answer, choice: false, page: it.page, bbox: it.bbox }))),
});
