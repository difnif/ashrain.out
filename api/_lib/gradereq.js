// ashrain.out — 선생님께 채점 요청 서버 (POST /api/photo { task: "gradereq", op }) — 2026-12-09
// 학생(로그인 · 학습 자격)이 강사도구 프린트를 쪽마다 찍어 보낸다 → 사진은 선생님의 비공개 저장 공간에 두고(스캔본) → 답을 읽고(AI — 학생 글씨만 옮김)
// → 정답과 맞대어(강사도구 judge, src/lib/gradereq.js) → 강사도구 채점 기록에 적는다(SQL tt_req_apply — supabase/2026-12_tt_grade_requests.sql).
// op: mine(이은 선생님 · 최근 요청) · start{code} · page{id, page, image} · finish{id} · cancel{id}
// 표는 서비스 키로만 만진다(학생은 tt_* 표를 직접 못 씀). 학생 확인 = tt_students.app_user = 로그인한 계정.
// 이 파일은 의존성을 받아 쓴다(deps) — tests/gradereq.test.mjs 가 가짜 DB · 가짜 AI 로 돈다.
import { normCode } from "../../src/lib/testmaker.js";
import { planOf, itemsOnPage, readPrompt, cleanReads, resultsOf, marksOf, summaryOf, forStudent, REQ_DAILY_PAGES, REQ_MAX_PAGES } from "../../src/lib/gradereq.js";

const BUCKET = "teacher-tool";
const MAX_IMAGE_B64 = 4_000_000;
const DEFAULT_MODEL = "claude-sonnet-4-6";
const SYS = "너는 학생 손글씨 답안을 옮겨 적는 전사기다. 문제를 풀지 않고, 학생이 적은 최종 답을 있는 그대로 옮긴다. 출력은 JSON 하나만.";
const missing = (e) => e && ["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"].includes(String(e.code || ""));
const SQL_MSG = "선생님 쪽 준비가 아직이에요(채점 요청 SQL) — 선생님께 알려 주세요";

class ReqError extends Error { constructor(msg, status = 400, extra = {}) { super(msg); this.status = status; this.extra = extra; } }
const must = (r, what = "") => {
  if (r.error) {
    if (missing(r.error)) throw new ReqError(SQL_MSG, 503, { need_sql: true });
    if (String(r.error.code || "") === "P0001" && r.error.message) throw new ReqError(r.error.message, 409);      // 강사도구 함수가 낸 안내(「이미 다 맞혀서 …」)
    throw new ReqError(what || "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요", 500);
  }
  return r.data;
};
const pad2 = (n) => String(n).padStart(2, "0");
function kstDayStartISO(now = Date.now()) {
  const kst = now + 9 * 3600 * 1000;
  return new Date(Math.floor(kst / 86400000) * 86400000 - 9 * 3600 * 1000).toISOString();
}

/** 이 학생과 이어진 강사도구 학생들(선생님마다 하나) */
async function linksOf(svc, uid) {
  const r = await svc.from("tt_students").select("id,owner,name,active").eq("app_user", uid);
  if (r.error && missing(r.error)) return { rows: [], ready: false };
  return { rows: must(r).filter((s) => s.active !== false), ready: true };
}
async function teacherNames(svc, owners) {
  if (!owners.length) return new Map();
  const r = await svc.from("profiles").select("id,name,nickname").in("id", owners);
  return new Map((r.data || []).map((p) => [p.id, p.name || p.nickname || "선생님"]));
}
async function itemsOf(svc, pid) {
  return must(await svc.from("tt_print_items").select("seq,label,answer,choice,page,bbox").eq("print_id", pid).order("seq"))
    .map((it) => ({ ...it, page: Number.isInteger(it.page) ? it.page : it.page == null ? null : Number(it.page) }));
}
async function reqOf(svc, uid, id) {
  const r = must(await svc.from("tt_grade_requests").select("*").eq("id", Number(id)).maybeSingle());
  if (!r || r.app_user !== uid) throw new ReqError("그런 채점 요청이 없어요", 404);
  return r;
}
const brief = (r, title = "") => ({ id: r.id, code: r.code, title, status: r.status, round: r.round || r.plan?.round || 1, created_at: r.created_at, done_at: r.done_at,
  summary: r.status === "done" ? summaryOf(r.results || []) : null, results: r.status === "done" ? forStudent(r.results) : undefined, error: r.error || "" });

export async function gradeReqCore({ svc, uid, body = {}, ai, model = DEFAULT_MODEL, now = Date.now() }) {
  const op = String(body.op || "");
  if (op === "mine") {
    const prof = (await svc.from("profiles").select("member_code").eq("id", uid).maybeSingle()).data;
    const L = await linksOf(svc, uid);
    const names = await teacherNames(svc, [...new Set(L.rows.map((s) => s.owner))]);
    let reqs = [];
    if (L.ready) {
      const rq = await svc.from("tt_grade_requests").select("*").eq("app_user", uid).neq("status", "canceled").order("created_at", { ascending: false }).limit(12);
      if (!rq.error) reqs = rq.data || [];
    }
    const pids = [...new Set(reqs.map((r) => r.print_id))];
    const titles = pids.length ? new Map(must(await svc.from("tt_prints").select("id,title").in("id", pids)).map((p) => [p.id, p.title])) : new Map();
    return { ready: L.ready, member_code: prof?.member_code || "", teachers: L.rows.map((s) => ({ name: names.get(s.owner) || "선생님" })),
      requests: reqs.map((r) => brief(r, titles.get(r.print_id) || "")) };
  }

  if (op === "start") {
    const code = normCode(body.code);
    if (code.length !== 6) throw new ReqError("프린트 코드 6글자를 넣어 주세요");
    const L = await linksOf(svc, uid);
    if (!L.ready) throw new ReqError(SQL_MSG, 503, { need_sql: true });
    if (!L.rows.length) {
      const prof = (await svc.from("profiles").select("member_code").eq("id", uid).maybeSingle()).data;
      throw new ReqError("아직 선생님과 이어지지 않았어요", 409, { not_linked: true, member_code: prof?.member_code || "" });
    }
    const owners = [...new Set(L.rows.map((s) => s.owner))];
    const prints = must(await svc.from("tt_prints").select("id,owner,code,title,pages,n_items,shelf,options").eq("code", code).in("owner", owners));
    const act = prints.filter((p) => p.shelf === "active");
    if (!act.length) {
      if (prints.some((p) => p.shelf === "library")) throw new ReqError("선생님 프린트함에 아직 꺼내지 않은 프린트예요 — 선생님께 알려 주세요", 404);
      throw new ReqError("선생님 프린트함에 없는 코드예요 — 코드를 다시 확인해 주세요", 404);
    }
    // 선생님이 여럿이면 이 학생에게 낸(tt_targets) 프린트를 먼저
    let pr = act[0];
    if (act.length > 1) {
      const sids = L.rows.map((s) => s.id);
      const tg = must(await svc.from("tt_targets").select("print_id,student_id").in("print_id", act.map((p) => p.id)).in("student_id", sids));
      pr = act.find((p) => tg.some((t) => t.print_id === p.id)) || act[0];
    }
    const opt = pr.options || {};
    if (opt.survey) throw new ReqError("정답이 없는 설문 프린트예요 — 「시험 보기 › 스페셜」에서 내요", 400);
    if (opt.textbook) throw new ReqError("교재는 아직 채점 요청을 받지 않아요 — 선생님께 직접 내 주세요", 400);
    const st = L.rows.find((s) => s.owner === pr.owner);
    const items = await itemsOf(svc, pr.id);
    if (!items.length) throw new ReqError("문항이 등록되지 않은 프린트예요 — 선생님께 알려 주세요", 400);
    // 같은 프린트로 열어 둔 요청이 있으면 닫고 새로
    await svc.from("tt_grade_requests").update({ status: "canceled", updated_at: new Date(now).toISOString() }).eq("app_user", uid).eq("print_id", pr.id).eq("status", "open");
    const row = must(await svc.from("tt_grade_requests").insert({ owner: pr.owner, student_id: st.id, print_id: pr.id, app_user: uid, code: pr.code }).select("*").single());
    let peek;
    try { peek = must(await svc.rpc("tt_req_apply", { p_request: row.id, p_marks: [], p_peek: true })); }
    catch (e) { await svc.from("tt_grade_requests").delete().eq("id", row.id); throw e; }
    const done = new Set((peek.done || []).map(Number));
    const plan = planOf(items.filter((it) => !done.has(it.seq)), { targets: peek.targets || null, pages: pr.pages });
    if (!plan.items.length) {
      await svc.from("tt_grade_requests").delete().eq("id", row.id);
      throw new ReqError("이번 차에 매길 문항이 없어요 — 선생님이 이미 매겼어요", 409);
    }
    const P = { kind: peek.kind || "solve", round: peek.round || 1, seqs: plan.items.map((it) => it.seq), pages: plan.pages, known: plan.known };
    must(await svc.from("tt_grade_requests").update({ plan: P, n_items: P.seqs.length, updated_at: new Date(now).toISOString() }).eq("id", row.id));
    const names = await teacherNames(svc, [pr.owner]);
    return { id: row.id, code: pr.code, title: pr.title, teacher: names.get(pr.owner) || "선생님", pages_total: pr.pages || null,
      plan: { kind: P.kind, round: P.round, pages: P.pages, n: P.seqs.length, labels: plan.items.map((it) => it.label || String(it.seq)), known: P.known } };
  }

  if (op === "page") {
    const r = await reqOf(svc, uid, body.id);
    if (r.status !== "open") throw new ReqError("이미 보낸 요청이에요", 409);
    const page = Number(body.page);
    if (!(r.plan?.pages || []).includes(page)) throw new ReqError("이번에 찍을 쪽이 아니에요", 400);
    const image = typeof body.image === "string" ? body.image : "";
    if (!image) throw new ReqError("사진이 없어요");
    if (image.length > MAX_IMAGE_B64) throw new ReqError("사진이 너무 커요 — 다시 찍어 주세요", 413);
    // 하루에 읽는 쪽 수
    const { count } = await svc.from("ai_calls").select("*", { count: "exact", head: true }).eq("user_id", uid).eq("task", "photo_gradereq").gte("created_at", kstDayStartISO(now));
    if ((count ?? 0) >= REQ_DAILY_PAGES) throw new ReqError(`오늘 보낼 수 있는 쪽(${REQ_DAILY_PAGES}쪽)을 다 썼어요 — 내일 다시 보내 주세요`, 429);
    await svc.from("ai_calls").insert({ user_id: uid, task: "photo_gradereq" });
    const rel = `${r.code}/req/${r.id}/p${pad2(page)}.jpg`;
    const buf = Buffer.from(image, "base64");
    const up = await svc.storage.from(BUCKET).upload(`${r.owner}/tt/${rel}`, buf, { contentType: "image/jpeg", upsert: true });
    if (up.error) throw new ReqError("사진을 올리지 못했어요 — 잠시 뒤 다시 보내 주세요", 502);
    const items = await itemsOf(svc, r.print_id);
    const plan = { items: items.filter((it) => (r.plan.seqs || []).includes(it.seq)), known: !!r.plan.known };
    const list = itemsOnPage(plan, page);
    let reads = [], seen = "", other = false;
    if (list.length) {
      const raw = await ai({ model, system: SYS, image, text: readPrompt(r.code, page, list) });
      reads = cleanReads(raw, list);
      seen = normCode(raw?.code || "");
      other = raw?.other_print === true || (seen.length === 6 && seen !== r.code);
    }
    const entry = { page, path: rel, size: buf.length, at: new Date(now).toISOString(), code: seen, other, reads };
    const pages = (r.pages || []).filter((x) => x.page !== page).concat(entry).sort((a, b) => a.page - b.page);
    must(await svc.from("tt_grade_requests").update({ pages, updated_at: new Date(now).toISOString() }).eq("id", r.id));
    return { page, n: list.length, read: reads.length, other, left: (r.plan.pages || []).filter((p) => !pages.some((x) => x.page === p)) };
  }

  if (op === "finish") {
    const r = await reqOf(svc, uid, body.id);
    if (r.status === "done") return { ...brief(r), round: r.round };
    if (r.status !== "open") throw new ReqError("이미 끝난 요청이에요", 409);
    const left = (r.plan?.pages || []).filter((p) => !(r.pages || []).some((x) => x.page === p));
    if (left.length) throw new ReqError(`아직 안 찍은 쪽이 있어요 (${left.join(" · ")}쪽)`, 400, { left });
    const items = await itemsOf(svc, r.print_id);
    const plan = { items: items.filter((it) => (r.plan.seqs || []).includes(it.seq)), known: !!r.plan.known };
    // 다른 프린트로 보인 쪽은 읽은 것을 쓰지 않는다(→ 그 쪽 문항은 선생님 확인)
    const results = resultsOf(plan, (r.pages || []).filter((x) => !x.other));
    for (const x of results) if (x.result === "?" && (r.pages || []).some((p) => p.other) && /찾지 못/.test(x.why)) x.why = "다른 프린트를 찍은 것 같아요";
    let ap;
    try { ap = must(await svc.rpc("tt_req_apply", { p_request: r.id, p_marks: marksOf(results) })); }
    catch (e) {
      await svc.from("tt_grade_requests").update({ status: "failed", error: String(e.message || e).slice(0, 300), updated_at: new Date(now).toISOString() }).eq("id", r.id);
      throw e instanceof ReqError && e.status !== 500 ? e : new ReqError("강사도구에 적지 못했어요 — 선생님께 알려 주세요", 500);
    }
    const sm = summaryOf(results);
    const fin = { status: "done", results, n_items: sm.n, n_ok: sm.O, n_check: sm.check, round: ap.round, grading_id: ap.grading, done_at: new Date(now).toISOString(), updated_at: new Date(now).toISOString() };
    must(await svc.from("tt_grade_requests").update(fin).eq("id", r.id));
    return { id: r.id, code: r.code, status: "done", round: ap.round, results: forStudent(results), summary: sm, closed: ap.status === "done" };
  }

  if (op === "cancel") {
    const r = await reqOf(svc, uid, body.id);
    if (r.status !== "open") return { ok: true };
    const paths = (r.pages || []).map((x) => `${r.owner}/tt/${x.path}`);
    if (paths.length) { try { await svc.storage.from(BUCKET).remove(paths); } catch { /* 다음에 */ } }
    must(await svc.from("tt_grade_requests").update({ status: "canceled", pages: [], updated_at: new Date(now).toISOString() }).eq("id", r.id));
    return { ok: true };
  }
  throw new ReqError("알 수 없는 요청이에요");
}

/** api/photo.js 가 로그인 · 학습 자격을 확인한 뒤 넘긴다 */
export async function gradeReqHandler(req, res, { svc, uid, callClaude, parseObj, model }) {
  if (!svc) return res.status(500).json({ error: "서버 설정(서비스 키)이 없어요" });
  const ai = async ({ model: m, system, image, text }) => parseObj(await callClaude({ model: m, system, maxTokens: 2000,
    content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } }, { type: "text", text }] }));
  try {
    return res.status(200).json(await gradeReqCore({ svc, uid, body: req.body || {}, ai, model }));
  } catch (e) {
    if (e instanceof ReqError) return res.status(e.status).json({ error: e.message, ...e.extra });
    const m = String(e?.message || "");
    return res.status(500).json({ error: /^AI /.test(m) ? m : "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요" });
  }
}
export { ReqError, REQ_MAX_PAGES };
