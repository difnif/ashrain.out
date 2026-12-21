// ashrain.out — 선생님께 채점 요청 서버 (POST /api/photo { task: "gradereq", op }) — 2026-12-09
// 흐름(Park): 이름 입력 → 프린트 코드(없으면 프린트 이름) → 확인 → 사진 여러 장 올리기(연속 스캔 · 앨범 · PDF — 쪽 칸 없이, 문제지 · 답안지 아무 순서)
//   (그동안 이름 · 코드 · 제목을 미리 맞대 봄) → 확인 → 자동 채점 · 강사도구 반영 → 결과
//   사진은 선생님의 비공개 저장 공간에(스캔본) → 답을 읽고(AI — 학생 글씨만 옮김, 정답은 안 보냄) → 정답과 맞대어(강사도구 judge, src/lib/gradereq.js)
//   → 이름 2중 대조(입력 = 종이 1쪽 이름 = 강사도구 학생)가 맞으면 강사도구 채점 기록에 바로(SQL tt_req_apply), 아니면 보류(선생님이 학생을 골라 넣음).
// op: mine(최근 요청) · start{name, code | title | print_id} · page{id, shot, image}(사진 한 장 — 같은 shot 이면 바꿈) · drop{id, shot} · finish{id} · cancel{id}
//   사진마다 이번 문항 전부를 주고 「보이는 것만」 읽힌다 — 같은 문항을 여러 장에서 읽으면 답을 쓴 쪽 · 확실한 쪽(resultsOf).
//   여러 장을 한꺼번에 올리므로 요청 줄의 pages 는 updated_at 을 맞대어(앞서 읽은 값 그대로일 때만) 고친다 — 동시에 와도 한 장도 안 빠지게.
// 표는 서비스 키로만 만진다(학생은 tt_* 표를 직접 못 씀). 이 파일은 의존성을 받아 쓴다(deps) — tests/gradereq.test.mjs 가 가짜 DB · 가짜 AI 로 돈다.
import { createHash } from "node:crypto";
import { normCode } from "../../src/lib/testmaker.js";
import { guestEssayOpen, GUEST_UNTIL_KO } from "../../src/lib/guest.js";
import { planOf, shotPrompt, cleanReads, resultsOf, summaryOf, forStudent, normName, sameName, nameCheck, nameFrom, foundOf, titleMatches, titleScore,
  REQ_DAILY_PAGES, REQ_MAX_SHOTS } from "../../src/lib/gradereq.js";

const BUCKET = "teacher-tool";
// 로그인 없이(손님 — 서술형 대비, src/lib/guest.js): 기기마다 만든 표(32자)의 해시를 plan.guest 에 두고 그것으로 「내 요청」을 가린다.
//   요청 줄의 app_user 는 그 프린트 선생님(owner)으로 채운다(표가 auth.users 를 가리켜야 해서) — 선생님 「내 요청」에선 plan.guest 줄을 뺀다.
//   서술형 판 시험의 코드만 받는다(guestCodes — 공개 버킷 mock-exams/index.json). 손님 전체 하루 상한은 남용 막이(초안).
//   Park 12-09: 손님 것은 로그인 학생 데이터와 따로 — 이름으로 학생을 찾지 않고(남의 이름을 대도 그 학생 기록에 안 들어감), API(AI)도 안 쓴다.
//     사진만 받아 「채점 요청함」(강사도구 채점 요청 탭)에 쌓고, 선생님이 압축 파일로 받아 Claude 에게 맡긴 뒤 결과를 붙여 넣으면 손님 화면 「최근에 보낸 것」에 뜬다.
export const GUEST_DAILY = 400;
// 방학 숙제 검사(로그인 없이 — #/hw, Park 2026-12-21): 등록 정보에 hw 가 붙은 프린트(options.library.manifest.hw · options.hw)만.
//   이름은 강사도구 학생 이름과 같아야 시작(이상한 별명 막기) → 사진은 로그인 학생처럼 AI 가 읽어 채점 → 종이 이름까지 맞으면(2중 대조) 강사도구 기록에 바로.
//   손님 표(plan.guest)로 「내 요청」을 가린다. 하루 상한은 손님 전체(초안, ai_calls task photo_gradereq_hw).
export const HW_DAILY = 600;
export function hwOf(p) {
  const o = (p && p.options) || {};
  return o.hw || (((o.library || {}).manifest || {}).hw) || null;
}
export function hwOpen(p, now = Date.now()) {
  const h = hwOf(p);
  if (!h) return false;
  if (!h.until) return true;
  const t = Date.parse(`${h.until}T23:59:59+09:00`);
  return Number.isFinite(t) ? now <= t : true;
}
const HW_NAME = "선생님 명단(강사도구)에 있는 이름이 아니에요 — 선생님이 부르는 이름 그대로(성까지) 넣어 주세요";
const guestHash = (t) => createHash("sha256").update(`ashrain-guest:${t}`).digest("hex").slice(0, 32);
const MAX_IMAGE_B64 = 4_000_000;
const DEFAULT_MODEL = "claude-sonnet-4-6";
const SYS = "너는 학생 손글씨 답안을 옮겨 적는 전사기다. 문제를 풀지 않고, 학생이 적은 최종 답을 있는 그대로 옮긴다. 출력은 JSON 하나만.";
const missing = (e) => e && ["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"].includes(String(e.code || ""));
const SQL_MSG = "선생님 쪽 준비가 아직이에요 — 선생님께 알려 주세요";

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
const iso = (t) => new Date(t).toISOString();
/** 요청 줄의 사진 목록 고치기 — 읽은 뒤 다른 사진이 먼저 적혔으면(updated_at 이 바뀜) 다시 읽어 합친다 */
async function editShots(svc, id, edit, now) {
  for (let k = 0; k < 8; k++) {
    const cur = must(await svc.from("tt_grade_requests").select("status,pages,updated_at").eq("id", id).maybeSingle());
    if (!cur || cur.status !== "open") throw new ReqError("이미 보낸 요청이에요", 409);
    const pages = edit(cur.pages || []).sort((a, b) => a.page - b.page);
    const prev = Date.parse(cur.updated_at || 0) || 0;
    const nm = nameFrom(pages);
    let q = svc.from("tt_grade_requests").update({ pages, name_written: nm.name, updated_at: iso(Math.max(now, Date.now(), prev + 1)) }).eq("id", id);
    q = cur.updated_at ? q.eq("updated_at", cur.updated_at) : q.is("updated_at", null);
    const hit = must(await q.select("id"));
    if (hit && hit.length) return pages;
    await new Promise((ok) => setTimeout(ok, 40 + Math.random() * 120));
  }
  throw new ReqError("사진을 적지 못했어요 — 그 사진을 다시 올려 주세요", 409);
}
function kstDayStartISO(now = Date.now()) {
  const kst = now + 9 * 3600 * 1000;
  return new Date(Math.floor(kst / 86400000) * 86400000 - 9 * 3600 * 1000).toISOString();
}
const usable = (p) => !(p.options || {}).survey && !(p.options || {}).textbook && (p.shelf === "active" || (p.shelf === "library" && manifestItems(p).length > 0));
/** 보관함(아직 강사도구에 등록 전)의 프린트 — 등록 정보(ashrain-print.json)의 문항으로 채점만 하고, 강사도구엔 선생님이 등록한 뒤 넣는다 */
function manifestItems(p) {
  const its = (((p.options || {}).library || {}).manifest || {}).items;
  return Array.isArray(its) ? its.map((it, k) => ({ seq: k + 1, label: String(it.no ?? k + 1), answer: String(it.answer ?? ""), choice: !!it.choice,
    page: it.page == null ? null : Number(it.page), bbox: Array.isArray(it.bbox) ? it.bbox : null })) : [];
}

async function teacherNames(svc, owners) {
  if (!owners.length) return new Map();
  const r = await svc.from("profiles").select("id,name,nickname").in("id", owners);
  return new Map((r.data || []).map((p) => [p.id, p.name || p.nickname || "선생님"]));
}
async function itemsOf(svc, pid) {
  return must(await svc.from("tt_print_items").select("seq,label,answer,choice,page,bbox").eq("print_id", pid).order("seq"))
    .map((it) => ({ ...it, page: it.page == null ? null : Number(it.page) }));
}
/** 그 요청 · 프린트의 문항 — 등록 전(보관함)이면 등록 정보에서 */
async function itemsFor(svc, pr, src = null) {
  if (src === "manifest" || (src == null && pr.shelf === "library")) return manifestItems(pr);
  return itemsOf(svc, pr.id);
}
const PCOLS = "id,owner,code,title,sub,pages,n_items,shelf,options";
const GUEST_WHY = "로그인 없이 보낸 요청 — 채점 요청함에서 선생님이 채점";
const LIB_WHY = "선생님이 아직 등록하지 않은 프린트예요 — 선생님이 확인한 뒤 마무리돼요";
/** 선생님(owner)의 학생 가운데 이름이 같은 학생(쉬는 학생 빼고 · 같은 이름이 둘이면 정하지 않음) */
async function studentByName(svc, owner, name) {
  if (!normName(name)) return null;
  const rows = must(await svc.from("tt_students").select("id,name,active").eq("owner", owner));
  const hit = rows.filter((s) => s.active !== false && sameName(s.name, name));
  return hit.length === 1 ? hit[0] : null;
}
async function reqOf(svc, uid, id, gh = null) {
  const r = must(await svc.from("tt_grade_requests").select("*").eq("id", Number(id)).maybeSingle());
  const mine = r && (gh ? (r.plan || {}).guest === gh : r.app_user === uid && !(r.plan || {}).guest);
  if (!mine) throw new ReqError("그런 채점 요청이 없어요", 404);
  return r;
}
const essayGuest = (r) => !!(r.plan || {}).guest && !(r.plan || {}).hw;
const brief = (r, title = "") => ({ id: r.id, code: r.code, title, status: r.status === "hold" && essayGuest(r) ? "queued" : r.status, round: r.round || r.plan?.round || 1, created_at: r.created_at, done_at: r.done_at,
  summary: ["done", "hold"].includes(r.status) && (r.results || []).length ? summaryOf(r.results) : null,
  results: ["done", "hold"].includes(r.status) ? forStudent(r.results) : undefined, hold_why: r.status === "hold" && !(r.plan || {}).name_ok && !essayGuest(r) ? r.name_why : "", error: r.error || "" });

export async function gradeReqCore({ svc, uid, guest = null, guestCodes = async () => new Set(), body = {}, ai, model = DEFAULT_MODEL, now = Date.now() }) {
  const op = String(body.op || "");
  let gh = null;
  const CLOSED = () => new ReqError(`로그인 없이 보내기는 ${GUEST_UNTIL_KO}까지였어요 — 로그인해서 보내 주세요`, 403, { guest_closed: true });
  if (!uid) {
    if (!guest) throw new ReqError("로그인이 필요해요", 401);
    if (!/^[a-f0-9]{32}$/.test(String(guest))) throw new ReqError("다시 열어 주세요(손님 표가 이상해요)", 400);
    gh = guestHash(guest);
  }
  const essayOpen = guestEssayOpen(now);
  const mineQ = (q) => (gh ? q.eq("plan->>guest", gh) : q.eq("app_user", uid).is("plan->>guest", null));
  const guestOk = async (code) => { if (!gh) return true; return (await guestCodes()).has(normCode(code)); };
  const GUEST_ONLY = "로그인 없이는 「서술형 대비」 시험만 보낼 수 있어요 — 다른 프린트는 로그인해서 보내 주세요";
  if (op === "mine") {
    const rq = await mineQ(svc.from("tt_grade_requests").select("*")).neq("status", "canceled").order("created_at", { ascending: false }).limit(12);
    if (rq.error) return { ready: !missing(rq.error), requests: [] };
    const reqs = rq.data || [];
    const pids = [...new Set(reqs.map((r) => r.print_id))];
    const titles = pids.length ? new Map(must(await svc.from("tt_prints").select("id,title").in("id", pids)).map((p) => [p.id, p.title])) : new Map();
    return { ready: true, requests: reqs.map((r) => brief(r, titles.get(r.print_id) || "")) };
  }

  if (op === "start") {
    const name = String(body.name || "").trim().slice(0, 30);
    if (!normName(name)) throw new ReqError("이름을 넣어 주세요");
    const code = normCode(body.code);
    const title = String(body.title || "").trim().slice(0, 80);
    const COLS = PCOLS;
    let pr = null;
    if (body.print_id) {                                   // 프린트 이름으로 찾은 것 가운데 고름
      pr = must(await svc.from("tt_prints").select(COLS).eq("id", Number(body.print_id)).maybeSingle());
      if (!pr || !usable(pr)) throw new ReqError("그 프린트는 채점 요청을 받지 않아요 — 다시 골라 주세요", 404);
      if (gh && !hwOpen(pr, now)) { if (!essayOpen) throw CLOSED(); if (!(await guestOk(pr.code))) throw new ReqError(GUEST_ONLY, 403); }
    } else if (code.length === 6) {
      const prints = must(await svc.from("tt_prints").select(COLS).eq("code", code));
      if (gh && !prints.some((p) => usable(p) && hwOpen(p, now))) { if (!essayOpen) throw CLOSED(); if (!(await guestOk(code))) throw new ReqError(GUEST_ONLY, 403); }
      const ok = prints.filter(usable);
      if (!ok.length) {
        const p0 = prints[0];
        if (p0 && p0.options?.survey) throw new ReqError("정답이 없는 설문 프린트예요 — 「시험 보기 › 스페셜」에서 내요");
        if (p0 && p0.options?.textbook) throw new ReqError("교재는 아직 채점 요청을 받지 않아요 — 선생님께 직접 내 주세요");
        if (p0 && p0.shelf === "library") throw new ReqError("아직 채점 요청을 받을 수 없는 프린트예요 — 선생님께 알려 주세요", 404);
        throw new ReqError("선생님 프린트에 없는 코드예요 — 코드를 다시 보거나, 「코드가 없어요」로 프린트 이름을 넣어 주세요", 404, { no_code: true });
      }
      ok.sort((a, b) => (a.shelf === "active" ? 0 : 1) - (b.shelf === "active" ? 0 : 1));   // 등록된 것 먼저
      pr = ok[0];          // 선생님이 여럿이면 그 이름의 학생이 있는 선생님 것
      if (ok.length > 1) for (const p of ok) if (await studentByName(svc, p.owner, name)) { pr = p; break; }
    } else if (title.length >= 2) {                        // 코드가 없는 프린트(모의고사 · 매쓰플랫 변환 프린트) — 비슷한 이름을 골라 보게
      if (gh && !essayOpen) throw new ReqError("프린트 코드 6글자를 넣어 주세요 — 종이 오른쪽 위에 있어요");
      const rows = must(await svc.from("tt_prints").select("id,owner,code,title,sub,shelf,options,created_at").in("shelf", ["active", "library"]).order("created_at", { ascending: false }).limit(3000));
      const gc = gh ? await guestCodes() : null;
      const cand = titleMatches(title, rows.filter((p) => usable(p) && (!gc || gc.has(p.code))), { max: 6, boost: (p) => (p.shelf === "active" ? 0.02 : 0) });
      if (!cand.length) throw new ReqError("비슷한 이름의 프린트를 찾지 못했어요 — 종이 맨 위 제목을 다시 보고 넣어 주세요", 404);
      return { pick: cand.map((p) => ({ print_id: p.id, code: p.code, title: p.title, sub: p.sub || "" })) };
    } else {
      throw new ReqError("프린트 코드 6글자나 프린트 이름을 넣어 주세요");
    }
    const lib = pr.shelf !== "active";
    const hw = !!gh && hwOpen(pr, now);                    // 방학 숙제 검사 — 손님이지만 강사도구 학생 이름과 맞대어 채점
    const items = await itemsFor(svc, pr);
    if (!items.length) throw new ReqError("문항이 등록되지 않은 프린트예요 — 선생님께 알려 주세요");
    const st = gh && !hw ? null : await studentByName(svc, pr.owner, name);       // 서술형 대비 손님은 학생과 잇지 않는다
    if (hw && !st) throw new ReqError(HW_NAME, 404, { no_name: true });
    // 같은 프린트로 보내다 만 요청은 닫고 새로
    await mineQ(svc.from("tt_grade_requests").update({ status: "canceled", updated_at: iso(now) })).eq("print_id", pr.id).eq("status", "open");
    const row = must(await svc.from("tt_grade_requests").insert({ owner: pr.owner, student_id: st ? st.id : null, print_id: pr.id, app_user: uid || pr.owner, code: pr.code,
      name_typed: name, title_typed: body.print_id ? title : "", ...(gh ? { plan: { guest: gh } } : {}) }).select("*").single());
    let plan;
    if (st && !lib) {
      let peek;
      try { peek = must(await svc.rpc("tt_req_apply", { p_request: row.id, p_marks: null, p_peek: true })); }
      catch (e) { await svc.from("tt_grade_requests").delete().eq("id", row.id); throw e; }
      const done = new Set((peek.done || []).map(Number));
      const pl = planOf(items.filter((it) => !done.has(it.seq)), { targets: peek.targets || null, pages: pr.pages });
      if (!pl.items.length) { await svc.from("tt_grade_requests").delete().eq("id", row.id); throw new ReqError("이번 차에 매길 문항이 없어요 — 선생님이 이미 매겼어요", 409); }
      plan = { kind: peek.kind || "solve", round: peek.round || 1, items: pl.items, pages: pl.pages, known: pl.known };
    } else {
      const pl = planOf(items, { pages: pr.pages });
      plan = { kind: "solve", round: 1, items: pl.items, pages: pl.pages, known: pl.known };
    }
    const P = { kind: plan.kind, round: plan.round, seqs: plan.items.map((it) => it.seq), pages: plan.pages, known: plan.known, ...(lib ? { src: "manifest" } : {}), ...(gh ? { guest: gh } : {}), ...(hw ? { hw: true } : {}) };
    must(await svc.from("tt_grade_requests").update({ plan: P, n_items: P.seqs.length, updated_at: iso(now) }).eq("id", row.id));
    const names = await teacherNames(svc, [pr.owner]);
    return { id: row.id, code: pr.code, title: pr.title, teacher: names.get(pr.owner) || "선생님", name, name_found: !!st, unregistered: lib, hw,
      plan: { kind: P.kind, round: P.round, pages: P.pages, n: P.seqs.length, labels: plan.items.map((it) => it.label || String(it.seq)), known: P.known, max: REQ_MAX_SHOTS } };
  }

  if (op === "page") {
    const r = await reqOf(svc, uid, body.id, gh);
    if (r.status !== "open") throw new ReqError("이미 보낸 요청이에요", 409);
    const shot = Number(body.shot ?? body.page);
    if (!Number.isInteger(shot) || shot < 1 || shot > REQ_MAX_SHOTS) throw new ReqError(`사진은 한 번에 ${REQ_MAX_SHOTS}장까지예요`, 400);
    const image = typeof body.image === "string" ? body.image : "";
    if (!image) throw new ReqError("사진이 없어요");
    if (image.length > MAX_IMAGE_B64) throw new ReqError("사진이 너무 커요 — 다시 찍어 주세요", 413);
    // 하루에 읽는 사진 수(REQ_DAILY_PAGES 0 이면 한도 없음 — 쓴 양은 ai_calls 에 늘 남김)
    if (REQ_DAILY_PAGES > 0 && uid) {
      const { count } = await svc.from("ai_calls").select("*", { count: "exact", head: true }).eq("user_id", uid).eq("task", "photo_gradereq").gte("created_at", kstDayStartISO(now));
      if ((count ?? 0) >= REQ_DAILY_PAGES) throw new ReqError(`오늘 보낼 수 있는 사진(${REQ_DAILY_PAGES}장)을 다 썼어요 — 내일 다시 보내 주세요`, 429);
    }
    if (gh && !r.plan.hw && !essayOpen) throw CLOSED();
    if (gh && r.plan.hw) {     // 방학 숙제 검사 — 손님 전체 하루 상한(남용 막이) 뒤 로그인 학생처럼 읽음
      const { count } = await svc.from("ai_calls").select("*", { count: "exact", head: true }).eq("task", "photo_gradereq_hw").gte("created_at", kstDayStartISO(now));
      if ((count ?? 0) >= HW_DAILY) throw new ReqError("오늘 숙제 검사 사진이 다 찼어요 — 내일 다시 보내 주세요", 429);
    }
    if (gh && !r.plan.hw) {     // 손님 전체 하루 상한(남용 막이) — 사진만 받고 AI 는 안 부름
      const { count } = await svc.from("ai_calls").select("*", { count: "exact", head: true }).eq("task", "photo_gradereq_guest").gte("created_at", kstDayStartISO(now));
      if ((count ?? 0) >= GUEST_DAILY) throw new ReqError("오늘 로그인 없이 보낼 수 있는 양이 다 찼어요 — 로그인해서 보내거나 내일 보내 주세요", 429);
      await svc.from("ai_calls").insert({ user_id: r.owner, task: "photo_gradereq_guest" });
      const rel = `${r.code}/req/${r.id}/p${pad2(shot)}.jpg`;
      const buf = Buffer.from(image, "base64");
      const up = await svc.storage.from(BUCKET).upload(`${r.owner}/tt/${rel}`, buf, { contentType: "image/jpeg", upsert: true });
      if (up.error) throw new ReqError("사진을 올리지 못했어요 — 잠시 뒤 다시 보내 주세요", 502);
      const pages = await editShots(svc, r.id, (old) => old.filter((x) => x.page !== shot).concat({ page: shot, path: rel, size: buf.length, at: iso(now), reads: [] }), now);
      return { shot, page: shot, queued: true, shots: pages.length };
    }
    await svc.from("ai_calls").insert({ user_id: uid || r.owner, task: gh ? "photo_gradereq_hw" : "photo_gradereq" });
    const rel = `${r.code}/req/${r.id}/p${pad2(shot)}.jpg`;
    const buf = Buffer.from(image, "base64");
    const up = await svc.storage.from(BUCKET).upload(`${r.owner}/tt/${rel}`, buf, { contentType: "image/jpeg", upsert: true });
    if (up.error) throw new ReqError("사진을 올리지 못했어요 — 잠시 뒤 다시 보내 주세요", 502);
    const pr = must(await svc.from("tt_prints").select(PCOLS).eq("id", r.print_id).maybeSingle()) || {};
    const items = await itemsFor(svc, pr, r.plan.src || "db");
    const list = items.filter((it) => (r.plan.seqs || []).includes(it.seq));
    const raw = await ai({ model, system: SYS, image, text: shotPrompt(r.code, list) });
    const reads = cleanReads(raw, list);
    const seen = normCode(raw?.code || "");
    const tseen = String(raw?.title || "").trim().slice(0, 80);
    const other = raw?.other_print === true || (seen.length === 6 && seen !== r.code);
    const pno = Number(raw?.page_no);
    const entry = { page: shot, path: rel, size: buf.length, at: iso(now), code: seen, title: tseen, other, reads,
      ...(Number.isInteger(pno) && pno > 0 && pno < 100 ? { page_no: pno } : {}),
      name: String(raw?.name || "").trim().slice(0, 30), name_sure: raw?.name_sure !== false };
    const pages = await editShots(svc, r.id, (old) => old.filter((x) => x.page !== shot).concat(entry), now);
    // 이름 칸이 찍힌 사진이 있으면 — 입력한 이름 · 강사도구 학생과 미리 맞대 봄
    const nm = nameFrom(pages);
    let name = null;
    if (normName(nm.name)) {
      const chk = nameCheck({ typed: r.name_typed, written: nm.name, sure: nm.sure, found: !!r.student_id });
      name = { written: nm.name, match: sameName(r.name_typed, nm.name), ok: chk.ok, why: chk.why };
    }
    // 코드를 못 읽었는데 제목이 프린트 이름과 너무 다르면 알려만 준다(매기는 데 쓰지 않음)
    const title_off = !other && seen.length !== 6 && tseen.length >= 4 && titleScore(tseen, pr.title || "") < 0.3;
    return { shot, page: shot, n: list.length, read: reads.length, other, title_off, name, found: foundOf(pages), total: list.length, shots: pages.length };
  }

  if (op === "drop") {
    const r = await reqOf(svc, uid, body.id, gh);
    if (gh && !r.plan.hw && !essayOpen) throw CLOSED();
    if (r.status !== "open") throw new ReqError("이미 보낸 요청이에요", 409);
    const shot = Number(body.shot);
    const gone = (r.pages || []).find((x) => x.page === shot);
    const pages = await editShots(svc, r.id, (old) => old.filter((x) => x.page !== shot), now);
    if (gone) { try { await svc.storage.from(BUCKET).remove([`${r.owner}/tt/${gone.path}`]); } catch { /* 다음에 */ } }
    const nm = nameFrom(pages);
    let name = null;
    if (normName(nm.name)) {
      const chk = nameCheck({ typed: r.name_typed, written: nm.name, sure: nm.sure, found: !!r.student_id });
      name = { written: nm.name, match: sameName(r.name_typed, nm.name), ok: chk.ok, why: chk.why };
    }
    return { ok: true, name, found: foundOf(pages), total: (r.plan.seqs || []).length, shots: pages.length };
  }

  if (op === "finish") {
    const r = await reqOf(svc, uid, body.id, gh);
    if (r.status === "done" || r.status === "hold") return { ...brief(r), registered: r.status === "done" };
    if (r.status !== "open") throw new ReqError("이미 끝난 요청이에요", 409);
    if (!(r.pages || []).length) throw new ReqError("사진을 한 장 이상 올려 주세요", 400, { left: r.plan?.pages || [] });
    if (gh && !r.plan.hw && !essayOpen) throw CLOSED();
    if (gh && !r.plan.hw) {      // 손님 — 채점 요청함에 쌓아 둔다(선생님이 직접 채점 · 강사도구 학생 기록과는 따로)
      must(await svc.from("tt_grade_requests").update({ status: "hold", name_why: GUEST_WHY, done_at: iso(now), updated_at: iso(now) }).eq("id", r.id));
      return { id: r.id, code: r.code, status: "queued", registered: false, hold_why: "", round: 1, results: [], summary: null, queued: true };
    }
    const pr = must(await svc.from("tt_prints").select(PCOLS).eq("id", r.print_id).maybeSingle()) || {};
    const items = await itemsFor(svc, pr, r.plan.src || "db");
    const plan = { items: items.filter((it) => (r.plan.seqs || []).includes(it.seq)) };
    // 다른 프린트로 보인 사진은 읽은 것을 쓰지 않는다(→ 그 문항은 선생님 확인)
    const results = resultsOf(plan, (r.pages || []).filter((x) => !x.other));
    const others = (r.pages || []).some((p) => p.other);
    for (const x of results) if (x.result === "?" && others && /찾지 못/.test(x.why)) x.why = "다른 프린트를 찍은 것 같아요";
    const nm = nameFrom(r.pages);
    let chk = nameCheck({ typed: r.name_typed, written: nm.name, sure: nm.sure, found: !!r.student_id });
    let nameOk = false;
    if (chk.ok && (r.plan.src === "manifest" || pr.shelf !== "active")) { nameOk = true; chk = { ok: false, why: LIB_WHY }; }   // 등록 전 프린트 — 채점만. 선생님이 강사도구를 열면 저절로 등록 · 넣음(name_ok)
    const sm = summaryOf(results);
    const base = { results, n_items: sm.n, n_ok: sm.O, n_check: sm.check, updated_at: iso(now) };
    if (!chk.ok) {                                         // 보류 — 선생님이 학생을 골라 넣는다
      must(await svc.from("tt_grade_requests").update({ ...base, status: "hold", name_why: chk.why, done_at: iso(now), ...(nameOk ? { plan: { ...r.plan, name_ok: true } } : {}) }).eq("id", r.id));
      // 이름이 맞은 등록 전 프린트는 학생에게 「보냈어요」로만(선생님이 강사도구를 열면 저절로 들어감)
      return { id: r.id, code: r.code, status: "hold", registered: false, hold_why: nameOk ? "" : chk.why, round: r.plan.round || 1, results: forStudent(results), summary: sm };
    }
    must(await svc.from("tt_grade_requests").update(base).eq("id", r.id));
    let ap;
    try { ap = must(await svc.rpc("tt_req_apply", { p_request: r.id, p_marks: null })); }
    catch (e) {
      await svc.from("tt_grade_requests").update({ status: "failed", error: String(e.message || e).slice(0, 300), updated_at: iso(now) }).eq("id", r.id);
      throw e instanceof ReqError && e.status !== 500 ? e : new ReqError("채점 결과를 선생님께 넘기지 못했어요 — 선생님께 알려 주세요", 500);
    }
    return { id: r.id, code: r.code, status: "done", registered: true, round: ap.round, results: forStudent(results), summary: sm, closed: ap.status === "done" };
  }

  if (op === "cancel") {
    const r = await reqOf(svc, uid, body.id, gh);
    if (r.status !== "open") return { ok: true };
    const paths = (r.pages || []).map((x) => `${r.owner}/tt/${x.path}`);
    if (paths.length) { try { await svc.storage.from(BUCKET).remove(paths); } catch { /* 다음에 */ } }
    must(await svc.from("tt_grade_requests").update({ status: "canceled", pages: [], updated_at: iso(now) }).eq("id", r.id));
    return { ok: true };
  }
  throw new ReqError("알 수 없는 요청이에요");
}

/** 방학 숙제 질문하기(로그인 없이 — #/hw/ask): 프린트 코드 + 문제 번호 → 푸는 방법(등록 정보의 hint — 답이 나오기 직전까지). 정답은 보내지 않는다. */
export async function hwHintCore({ svc, body = {}, now = Date.now() }) {
  const code = normCode(body.code);
  if (code.length !== 6) throw new ReqError("프린트 코드 6글자를 넣어 주세요 — 종이 오른쪽 위에 있어요");
  const no = String(body.no ?? "").trim().replace(/번$/, "");
  if (!/^\d{1,3}$/.test(no)) throw new ReqError("문제 번호를 숫자로 넣어 주세요");
  const prints = must(await svc.from("tt_prints").select("id,code,title,shelf,options").eq("code", code));
  const pr = prints.find((p) => p.shelf !== "deleted" && hwOpen(p, now));
  if (!pr) throw new ReqError(prints.some((p) => hwOf(p)) ? "질문하기 기간이 끝난 프린트예요 — 선생님께 직접 물어보세요" : "질문하기를 쓸 수 없는 프린트예요 — 코드를 다시 봐 주세요", 404);
  const its = ((((pr.options || {}).library || {}).manifest || {}).items) || [];
  const it = its.find((x) => String(x.no) === no);
  if (!it) throw new ReqError(`이 프린트에는 ${no}번이 없어요 (1 ~ ${its.length}번)`, 404);
  const hint = (Array.isArray(it.hint) ? it.hint : []).map((h) => String(h).slice(0, 300)).slice(0, 12);
  if (!hint.length) throw new ReqError("이 문제는 아직 푸는 방법이 없어요 — 선생님께 물어보세요", 404);
  return { code: pr.code, title: pr.title, no, n: its.length, topic: String(it.topic || ""), q: String(it.q || "").slice(0, 600), hint };
}
export async function hwHintHandler(req, res, { svc }) {
  if (!svc) return res.status(500).json({ error: "서버 설정(서비스 키)이 없어요" });
  try { return res.status(200).json(await hwHintCore({ svc, body: req.body || {} })); }
  catch (e) {
    if (e instanceof ReqError) return res.status(e.status).json({ error: e.message, ...e.extra });
    return res.status(500).json({ error: "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요" });
  }
}

/** api/photo.js 가 로그인 · 학습 자격을 확인한 뒤 넘긴다 */
export async function gradeReqHandler(req, res, { svc, uid, guest = null, guestCodes, callClaude, parseObj, model }) {
  if (!svc) return res.status(500).json({ error: "서버 설정(서비스 키)이 없어요" });
  const ai = async ({ model: m, system, image, text }) => parseObj(await callClaude({ model: m, system, maxTokens: 4000,
    content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } }, { type: "text", text }] }));
  try {
    return res.status(200).json(await gradeReqCore({ svc, uid, guest, guestCodes, body: req.body || {}, ai, model }));
  } catch (e) {
    if (e instanceof ReqError) return res.status(e.status).json({ error: e.message, ...e.extra });
    const m = String(e?.message || "");
    // API 크레딧이 떨어지면 학생에게는 선생님께 알리라고만(요금 · 키 이야기는 안 보임)
    if (/credit|balance|billing|quota/i.test(m)) return res.status(503).json({ error: "선생님 쪽 채점 읽기가 잠깐 멈췄어요 — 선생님께 알려 주세요", need_credit: true });
    return res.status(500).json({ error: /^AI /.test(m) ? m : "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요" });
  }
}
export { ReqError, REQ_MAX_SHOTS };
