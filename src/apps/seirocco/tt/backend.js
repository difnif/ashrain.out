// 시록고 강사도구 — 「서버」 자리. PC 강사도구 server.py 의 /api/* 를 브라우저에서 Supabase(tt_* · teacher-tool)로 옮김.
// 화면(ui.js)은 PC 때와 같은 모양의 응답을 받는다. PDF 일은 engine/ 이 브라우저 안에서 한다.
import { T, all, must, rpc, put, get, bytes, sign, remove, removePrefix, log, uid } from "./sb";
import {
  fmtCode, normCode, newCode, nowIso, todayStr, normName, summarize, currentMarks, roundMarks, roundsInfo, gradingStats,
  everWrong, autoJudge, guessLevel, safeName, cleanName, stripNames,
  localDay, daysBetween, parsePages, fmtPages, mergeRanges, parseProgress, uncheckedPages,
  monthStart, addMonths, parseFee, monthFlag, monthTotals, gradedDays, ymOf, validYm, roundsOfSessions, resCode,
} from "./logic";
import { deskState } from "../../../lib/hwdesk.js";
import { groupProblems, relayout, partsFromAnswer, splitLabel, partLabel, baseHash } from "./parts";
import { GRADES as TERMS, unitName } from "./curriculum";        // 프린트 학년 · 학기 · 단원
import { pointsMap, partPointsOf, gradingScores, scoreBrief, itemScore, roundPts } from "./score";
import { normGrade } from "./logic";            // 학생 학년(「중2」 꼴)

import { matchBoxes, matchTags } from "./parts";             // 예전 프린트 다시 읽기(문항 자리 · 유형 이름)
import { surveyOn } from "./surveycore.js";                  // 정답 없는 설문 프린트(고른 기호 · 쓴 글 기록 — survey.js)
import { surveyApi, surveyCounts } from "./surveybe.js";
import { zipStore } from "../../../lib/zipstore";                 // 채점 요청함 — 로그인 없이 온 요청을 압축 파일로
import { mockUrl } from "../../../lib/mockexams";                 // 〃 서술형 대비 시험의 정답 · 채점 기준(공개 버킷)
const engine = () => import("./engine/index.js");
const CLASS_KINDS = ["used", "graded", "reviewed", "homework"];

// ── 올린 파일(이 화면 안에서만 기억)
const UPLOADS = new Map();
let upSeq = 0;
export async function upload(file) {
  const id = "u" + ++upSeq + "_" + Date.now().toString(36);
  const name = cleanName(file.name);
  let pages = 0;
  if (/\.pdf$/i.test(name) || file.type === "application/pdf") {
    try { pages = await (await engine()).pageCount(new Uint8Array(await file.arrayBuffer())); } catch { pages = 0; }
  }
  UPLOADS.set(id, { file, name });
  return { id, name, size: file.size, pages };
}
const takeUpload = async (id) => {
  const u = UPLOADS.get(id);
  if (!u) throw new Error("올린 파일을 찾지 못했어요. 다시 올려 주세요");
  return { name: u.name, bytes: new Uint8Array(await u.file.arrayBuffer()), file: u.file };
};

// ── 공통 읽기
async function printRow(code) {
  const c = normCode(code);
  const rows = must(await T("tt_prints").select("*").eq("code", c).limit(1));
  return rows[0] || null;
}
async function studentsMap(ids) {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return new Map();
  const rows = must(await T("tt_students").select("id,name,grade,active").in("id", list));
  return new Map(rows.map((r) => [r.id, r]));
}
function briefShape(p, targets, items) {
  const f = p.files || {};
  return {
    ...p, deleted: p.shelf === "deleted", code_fmt: fmtCode(p.code), sources: p.sources || [],
    pdf: f.sheet || null, answer_pdf: f.answer || null, extras: (f.extras || []).map((x) => ({ ...x, file: x.path })),
    targets, has_name_box: (p.name_boxes || []).length > 0, survey: surveyOn(p.options),
    n_answers: items.filter((i) => (i.answer || "") !== "").length,
    n_answer_imgs: items.filter((i) => i.answer_png).length,
    n_sols: items.filter((i) => i.sol_png).length,
  };
}
async function printBriefs(prints) {
  if (!prints.length) return [];
  const ids = prints.map((p) => p.id);
  const tg = await all(() => T("tt_targets").select("print_id,student_id,issued_at").in("print_id", ids));
  const sm = await studentsMap(tg.map((t) => t.student_id));
  const items = await all(() => T("tt_print_items").select("print_id,answer,answer_png,sol_png").in("print_id", ids));
  return prints.map((p) => briefShape(p,
    tg.filter((t) => t.print_id === p.id).map((t) => ({ id: t.student_id, name: sm.get(t.student_id)?.name || "?", issued_at: t.issued_at }))
      .sort((a, b) => a.name.localeCompare(b.name, "ko")),
    items.filter((i) => i.print_id === p.id)));
}
async function printBrief(pid) {
  const p = must(await T("tt_prints").select("*").eq("id", pid).single());
  return (await printBriefs([p]))[0];
}
const ITEM_COLS = "seq,src,src_no,choice,hash,png,answer,label,points,topic,answer_png,sol_png,tag,rate,scale,origin,page,bbox";
export async function itemsOf(pid) {
  return all(() => T("tt_print_items").select(ITEM_COLS).eq("print_id", pid).order("seq"));
}
// taught = 풀어 줌(맞음으로 셈), starred = 별표(몰라서 별표 친 문항 — 틀림으로 셈), score · deduct = 부분점수 · 감점
// — 칸이 아직 없으면(supabase/2026-11_tt_taught.sql · 2026-12_tt_star.sql · 2026-12_tt_mark_points.sql 전) 그 칸 없이
// (배점 점수는 맞음 · 틀림으로만 셈)
let taughtCol = true, starCol = true, ptsCol = true;
const TAUGHT_SQL = "「풀어 줌」은 DB에 supabase/2026-11_tt_taught.sql 을 넣어야 써요";
const STAR_SQL = "「별표」는 DB에 supabase/2026-12_tt_star.sql 을 넣어야 써요";
const ORDER_SQL = "응시 차례 바꾸기는 DB에 supabase/2026-12_tt_attempt_order.sql 을 넣어야 써요";
const PTS_SQL = "부분점수 · 감점은 DB에 supabase/2026-12_tt_mark_points.sql 을 넣어야 써요";
const TX_SQL = "「풀어 줌 — 틀림」은 DB에 supabase/2026-12_tt_taught_wrong_comment.sql 을 넣어야 써요";
const CMT_SQL = "채점 코멘트는 DB에 supabase/2026-12_tt_taught_wrong_comment.sql 을 넣어야 써요";
// 매기는 함수가 'T' · 'S'를 아직 못 받을 때(옛 함수 · 칸 없음)의 오류 → 무엇을 넣어야 하는지
const colSqlErr = (result, e) => {
  const msg = String((e && e.message) || e);
  if (result === "T" && /tt_marks_result_check|taught|check constraint|중 하나로 고쳐요/i.test(msg)) return new Error(TAUGHT_SQL);
  if (result === "S" && /tt_marks_result_check|starred|check constraint|중 하나로 고쳐요/i.test(msg)) return new Error(STAR_SQL);
  if (result === "TX" && /tt_marks_result_check|taught|check constraint|중 하나로 고쳐요/i.test(msg)) return new Error(TX_SQL);
  return e;
};
export async function marksOf(gids) {
  if (!gids.length) return [];
  for (;;) {
    const cols = "id,grading_id,session_no,seq,result,answer,at" + (taughtCol ? ",taught" : "") + (starCol ? ",starred" : "") + (ptsCol ? ",score,deduct" : "");
    try { return await all(() => T("tt_marks").select(cols).in("grading_id", gids).order("id")); }
    catch (e) {
      const msg = String(e.message || e);
      if (taughtCol && /taught/.test(msg)) { taughtCol = false; continue; }
      if (starCol && /starred/.test(msg)) { starCol = false; continue; }
      if (ptsCol && /\b(score|deduct)\b/.test(msg)) { ptsCol = false; continue; }
      throw e;
    }
  }
}
// 배점 점수(모의고사 · 시험) — 프린트마다 배점 지도(점수를 세지 않는 프린트는 없음). prints: [{id, options}]
// 배점이 1이 아닌 문항이 있는 프린트만 문항 줄을 읽는다.
async function pointsMaps(prints) {
  const ids = [...new Set(prints.map((x) => x.id))];
  const out = new Map();
  if (!ids.length) return out;
  const hit = await all(() => T("tt_print_items").select("print_id").in("print_id", ids).not("points", "is", null).neq("points", 1).order("print_id"));
  const wids = [...new Set(hit.map((x) => x.print_id))];
  if (!wids.length) return out;
  const rows = await all(() => T("tt_print_items").select("print_id,seq,label,png,points").in("print_id", wids).order("print_id").order("seq"));
  const om = new Map(prints.map((x) => [x.id, x.options]));
  for (const id of wids) {
    const pm = pointsMap(rows.filter((r) => r.print_id === id), partPointsOf(om.get(id)));
    if (pm) out.set(id, pm);
  }
  return out;
}
// 많은 id 로 읽기 — 주소가 너무 길지 않게 나눠서
async function chunkIn(table, cols, col, ids, order = "id") {
  const out = [], list = [...new Set(ids)];
  for (let k = 0; k < list.length; k += 150) out.push(...await all(() => T(table).select(cols).in(col, list.slice(k, k + 150)).order(order)));
  return out;
}
const sessionsOfMany = (gids) => chunkIn("tt_sessions", "*", "grading_id", gids, "no");

// ── 채점 데이터의 달(「몇 월 데이터」 — supabase/2026-12_tt_round_months.sql). 프린트 채점의 차마다 YYYY-MM 을 선생님이 정한다.
//    한 프린트여도 1차 풀이는 11월, 2차 고친 것은 12월일 수 있어서. 표가 아직 없으면 모두 「안 정함」으로 보고 정하기만 막는다.
let rmTable = true;
const RM_SQL = "「몇 월 데이터」 표가 DB에 아직 없어요 — supabase/2026-12_tt_round_months.sql 을 넣어야 정할 수 있어요";
const noRMTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_round_months/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
const snapRM = (r) => (r ? { id: r.id, grading_id: r.grading_id, round: r.round, month: r.month } : null);
const sameRM = (a, b) => !!a && !!b && a.month === b.month;
// Map("채점id:차" → {id, grading_id, round, month})
export async function roundMonthsOf(gids) {
  const out = new Map();
  if (!rmTable || !gids.length) return out;
  try { for (const r of await chunkIn("tt_round_months", "id,grading_id,round,month", "grading_id", gids)) out.set(`${r.grading_id}:${r.round}`, r); }
  catch (e) { if (noRMTable(e)) { rmTable = false; return new Map(); } throw e; }
  return out;
}
export const roundMonthsOk = () => rmTable;
// 달 정하기 — pairs [{gid, round}] 를 month("" = 정한 달 지우기)로. 있는 차만, 바뀐 것만 쓰고 업무 기록 하나(되돌리기)
async function setRoundMonths(pairs, month, info = {}) {
  if (!rmTable) throw new Error(RM_SQL);
  month = String(month || "");
  if (month && !validYm(month)) throw new Error("달을 골라 주세요");
  const want = new Map();
  for (const x of pairs || []) {
    const g = Number(x.gid), r = Number(x.round);
    if (Number.isInteger(g) && Number.isInteger(r) && r >= 1) want.set(`${g}:${r}`, { gid: g, round: r });
  }
  if (!want.size) throw new Error("채점 데이터를 골라 주세요");
  const gids = [...new Set([...want.values()].map((x) => x.gid))];
  const have = new Set((await sessionsOfMany(gids)).map((x) => `${x.grading_id}:${x.round || 1}`));
  const list = [...want.values()].filter((x) => have.has(`${x.gid}:${x.round}`));
  if (!list.length) throw new Error("고른 채점 데이터가 없어요 (지웠을 수 있어요)");
  try {
    const old = await roundMonthsOf(gids);
    if (!rmTable) throw new Error(RM_SQL);
    const rows = [];
    if (!month) {
      const del = list.map((x) => old.get(`${x.gid}:${x.round}`)).filter(Boolean);
      for (let k = 0; k < del.length; k += 150) must(await T("tt_round_months").delete().in("id", del.slice(k, k + 150).map((r) => r.id)));
      for (const r of del) rows.push({ table: "tt_round_months", row_id: r.id, before: snapRM(r), after: null });
    } else {
      const up = list.filter((x) => (old.get(`${x.gid}:${x.round}`) || {}).month !== month);
      for (let k = 0; k < up.length; k += 150) {
        const saved = must(await T("tt_round_months").upsert(up.slice(k, k + 150).map((x) => ({ grading_id: x.gid, round: x.round, month, updated_at: nowIso() })),
          { onConflict: "grading_id,round" }).select("id,grading_id,round,month"));
        for (const r of saved) rows.push({ table: "tt_round_months", row_id: r.id, before: snapRM(old.get(`${r.grading_id}:${r.round}`) || null), after: snapRM(r) });
      }
    }
    if (!rows.length) return { ok: true, n: 0, events: [] };
    const detail = rows.length === 1 && info.single ? { ...rows[0], ...info.single, month } : { table: "multi", rows, month, summary: { n: rows.length } };
    const eid = await logRow("round_month", info.sid ?? null, info.pid ?? null, detail);
    return { ok: true, n: rows.length, events: eid ? [eid] : [] };
  } catch (e) { if (noRMTable(e)) { rmTable = false; throw new Error(RM_SQL); } throw e; }
}
// 차를 지우거나(마지막 차 지우기) 채점을 취소해 없어진 차의 달은 지운다(다음에 같은 차를 새로 열 때 옛 달이 붙지 않게)
async function pruneRoundMonths(gid) {
  if (!rmTable) return;
  try {
    const rounds = new Set((await sessionsOf([gid])).map((x) => x.round || 1));
    const stale = [...(await roundMonthsOf([gid])).values()].filter((r) => !rounds.has(r.round));
    if (stale.length) must(await T("tt_round_months").delete().in("id", stale.map((r) => r.id)));
  } catch { /* 다음에 */ }
}
// 채점 데이터 정리 — 프린트 채점의 차마다, 최신순(그 차에 마지막으로 손댄 때). q.q = 프린트 제목 · 코드 · 학생 이름, q.unset = 안 정한 것만
async function gradeDataList(q) {
  const lim = Math.min(300, Math.max(10, Number(q.limit) || 100)), off = Math.max(0, Number(q.offset) || 0);
  const s = String(q.q || "").replace(/[%,()]/g, " ").replace(/\s+/g, " ").trim();
  const GC = "id,print_id,student_id,status,attempt";
  let gs;
  if (s) {
    const c = normCode(s);
    const [ps, sts] = await Promise.all([
      all(() => T("tt_prints").select("id").or(`title.ilike.%${s}%${c.length >= 3 ? `,code.ilike.%${c}%` : ""}`).order("id")),
      all(() => T("tt_students").select("id").ilike("name", `%${s}%`).order("id"))]);
    const found = [...(ps.length ? await chunkIn("tt_gradings", GC, "print_id", ps.map((x) => x.id)) : []),
      ...(sts.length ? await chunkIn("tt_gradings", GC, "student_id", sts.map((x) => x.id)) : [])];
    gs = [...new Map(found.map((g) => [g.id, g])).values()];
  } else gs = await all(() => T("tt_gradings").select(GC).order("id"));
  // 프린트함의 프린트만(교재 — 스캔본 자리 · 지운 프린트는 빼고)
  const prints = gs.length ? await chunkIn("tt_prints", "id,code,title,n_items,shelf,label", "id", gs.map((g) => g.print_id)) : [];
  const pm = new Map(prints.filter((p) => p.shelf === "active" && p.label !== "교재").map((p) => [p.id, p]));
  gs = gs.filter((g) => pm.has(g.print_id));
  await markLatest(gs);
  const gm = new Map(gs.map((g) => [g.id, g]));
  const ss = gs.length ? await sessionsOfMany(gs.map((g) => g.id)) : [];
  const months = await roundMonthsOf(gs.map((g) => g.id));
  let rounds = roundsOfSessions(ss).map((r) => ({ ...r, month: months.get(`${r.grading_id}:${r.round}`)?.month || null }));
  if (q.unset === "1") rounds = rounds.filter((r) => !r.month);
  rounds.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")) || b.grading_id - a.grading_id || b.round - a.round);
  const page = rounds.slice(off, off + lim);
  const pg = [...new Set(page.map((r) => r.grading_id))];
  const [marks, sm] = await Promise.all([marksOf(pg), studentsMap(pg.map((id) => gm.get(id).student_id))]);
  const rows = page.map((r) => {
    const g = gm.get(r.grading_id), p = pm.get(g.print_id);
    const gss = ss.filter((x) => x.grading_id === r.grading_id), gms = marks.filter((m) => m.grading_id === r.grading_id);
    const rm = roundMarks(gms, gss).get(r.round) || new Map();
    const days = gradedDays(gms, gss).find((x) => x.round === r.round) || null;
    return { key: `${r.grading_id}:${r.round}`, gid: r.grading_id, round: r.round, kind: r.kind, status: g.status, attempt: g.attempt, latest: g.latest, n_attempts: g.n_attempts,
      student: { id: g.student_id, name: sm.get(g.student_id)?.name || "?" }, code: p.code, code_fmt: fmtCode(p.code), title: p.title,
      n_items: r.kind === "retry" && r.targets ? r.targets.length : p.n_items, summary: summarize([...rm.values()].map((m) => ({ mark: m }))),
      first: days?.first || null, last: days?.last || null, at: r.at, month: r.month, guess: ymOf(days?.first || localDay(r.started)) || null };
  });
  return { ok: rmTable, total: rounds.length, offset: off, limit: lim, rows, today: todayStr() };
}
// 재응시 — 같은 학생 · 프린트를 다시 풀면 2차 응시 · 3차 응시 … (채점 기록이 응시마다 하나, supabase/2026-12_tt_reattempt.sql)
// 학생 · 프린트마다 마지막 응시 하나만(목록에 한 줄) · 응시 수
export function lastAttempts(gs) {
  const m = new Map(), n = new Map();
  for (const g of gs) {
    const k = g.print_id + ":" + g.student_id, o = m.get(k);
    n.set(k, (n.get(k) || 0) + 1);
    if (!o || (g.attempt || 1) > (o.attempt || 1) || ((g.attempt || 1) === (o.attempt || 1) && g.id > o.id)) m.set(k, g);
  }
  for (const [k, g] of m) g.n_attempts = n.get(k);
  return m;
}
// 채점 줄마다 latest(그 학생 · 프린트의 마지막 응시인지) · n_attempts — 목록에 일부만 있어도 DB에서 2차 응시 이상을 읽어 맞춘다
async function markLatest(gs) {
  if (!gs.length) return gs;
  const pids = [...new Set(gs.map((g) => g.print_id))];
  const more = await chunkIn("tt_gradings", "id,print_id,student_id,attempt", "print_id", pids).then((r) => r.filter((x) => (x.attempt || 1) > 1)).catch(() => []);
  const mx = new Map(), cnt = new Map();
  for (const x of more) {
    const k = x.print_id + ":" + x.student_id;
    mx.set(k, Math.max(mx.get(k) || 1, x.attempt));
    cnt.set(k, (cnt.get(k) || 1) + 1);
  }
  for (const g of gs) {
    const k = g.print_id + ":" + g.student_id;
    g.attempt = g.attempt || 1;
    g.latest = g.attempt >= (mx.get(k) || 1);
    g.n_attempts = cnt.get(k) || 1;
  }
  return gs;
}
export async function sessionsOf(gids) {
  if (!gids.length) return [];
  return all(() => T("tt_sessions").select("*").in("grading_id", gids).order("no"));
}
// 스캔본 차수(round) = 언제 스캔한 것인지: 1 = 1차 채점 때, 2 = 2차 채점 때 …, null = 확실하지 않음.
// 운영 DB에 칸이 아직 없으면(supabase/2026-11_tt_scans_round.sql 을 안 돌렸으면) 차수 없이 그대로 쓴다.
const SCAN_COLS = "id,name,size,pages,mime,path,created_at";
let scanRoundCol = true;
const noRoundCol = (r) => !!r.error && /\bround\b/.test(r.error.message || "") && /column|schema cache/i.test(r.error.message || "");
export const scanRoundOk = () => scanRoundCol;
const cleanRound = (v) => { const n = Number(v); return v !== null && v !== "" && Number.isInteger(n) && n >= 1 && n <= 9 ? n : null; };
export async function scanList(gid) {
  let r = scanRoundCol ? await T("tt_scans").select(SCAN_COLS + ",round").eq("grading_id", gid).eq("deleted", false).order("id") : null;
  if (r && noRoundCol(r)) { scanRoundCol = false; r = null; }
  if (!r) r = await T("tt_scans").select(SCAN_COLS).eq("grading_id", gid).eq("deleted", false).order("id");
  // 1차 → 2차 → … → 확실하지 않음, 같은 차는 올린 차례 (목록·한 PDF·분석용 내보내기가 모두 이 차례)
  return must(r).map((x) => ({ ...x, round: x.round ?? null, kind: /pdf/.test(x.mime) || /\.pdf$/i.test(x.name) ? "pdf" : "image", pages: x.pages || 1 }))
    .sort((a, b) => (a.round ?? 99) - (b.round ?? 99) || a.id - b.id);
}
const scanRoundsCount = (scans) => {
  const o = {};
  for (const s of scans) { const k = s.round ? `${s.round}차` : "확실하지 않음"; o[k] = (o[k] || 0) + 1; }
  return o;
};

// 학생의 다른 채점에서 같은 문항(해시)을 틀린 횟수 (어느 차든 X면 그 채점에서 1번)
async function wrongHistory(sid, hashes, excludeGid = null) {
  if (!hashes.size) return new Map();
  const gs = must(await T("tt_gradings").select("id,print_id").eq("student_id", sid));
  const others = gs.filter((g) => g.id !== excludeGid);
  if (!others.length) return new Map();
  const xs = await all(() => T("tt_marks").select("grading_id,seq").in("grading_id", others.map((g) => g.id)).eq("result", "X"));
  if (!xs.length) return new Map();
  // X 기록이 있는 문항만 그 채점의 기록을 다 읽어 차마다 마지막 기록으로 본다 — 잘못 눌렀다 고친 X · 앞 차를 고친 X는 빼고
  const xg = [...new Set(xs.map((m) => m.grading_id))], xseq = [...new Set(xs.map((m) => m.seq))];
  const [ms, ss] = await Promise.all([
    all(() => T("tt_marks").select("id,grading_id,session_no,seq,result").in("grading_id", xg).in("seq", xseq).order("id")), sessionsOf(xg)]);
  const items = await all(() => T("tt_print_items").select("print_id,seq,hash").in("print_id", [...new Set(others.map((g) => g.print_id))]));
  const hm = new Map(items.map((i) => [i.print_id + ":" + i.seq, i.hash]));
  const res = new Map();
  for (const g of others) {
    if (!xg.includes(g.id)) continue;
    const seqs = everWrong(ms.filter((m) => m.grading_id === g.id), ss.filter((s) => s.grading_id === g.id));
    for (const s of seqs) {
      const h = hm.get(g.print_id + ":" + s);
      if (h && hashes.has(h)) res.set(h, (res.get(h) || 0) + 1);
    }
  }
  return res;
}

export async function gradingDetail(gid) {
  const g = must(await T("tt_gradings").select("*").eq("id", gid).maybeSingle());
  if (!g) throw new Error("채점 기록이 없어요 (지웠을 수 있어요)");
  const [p, st, items, marks, sessions, scans] = await Promise.all([
    printBrief(g.print_id), T("tt_students").select("id,name").eq("id", g.student_id).single().then((r) => must(r)),
    itemsOf(g.print_id), marksOf([gid]), sessionsOf([gid]), scanList(gid)]);
  const cur = currentMarks(marks, sessions);
  const rm = roundMarks(marks, sessions);
  const hist = await wrongHistory(g.student_id, new Set(items.map((i) => i.hash).filter(Boolean)), gid);
  for (const it of items) {
    it.mark = cur.get(it.seq) || null;
    it.rounds = [...rm.keys()].sort((a, b) => a - b).filter((r) => rm.get(r).has(it.seq))
      .map((r) => { const x = rm.get(r).get(it.seq); return { round: r, result: x.result, answer: x.answer, taught: !!x.taught, starred: !!x.starred, score: x.score ?? null, deduct: x.deduct ?? null }; });
    it.wrong_before = hist.get(it.hash) || 0;
    it.repeat = it.wrong_before + (it.rounds.some((x) => x.result === "X") ? 1 : 0) >= 2;
  }
  const last = sessions[sessions.length - 1] || {};
  // 마지막 넘어가기(푼 데까지만 채점 완료) — 그 뒤 다시 열지 않았으면 결과 화면에서 되돌릴 수 있음
  const pe = must(await T("tt_events").select("id,at,detail").eq("kind", "grading_pass").eq("print_id", g.print_id).eq("student_id", g.student_id)
    .order("id", { ascending: false }).limit(1))[0];
  const pd = (pe && pe.detail) || {};
  let pass = pe && Number(pd.grading) === g.id && Number(pd.session) === last.no && last.ended_at
    ? { id: pe.id, at: pe.at, kind: pd.kind, round: pd.round, n: pd.n, undone: !!pd.undone_by } : null;
  if (pass && !pass.undone) {      // 넘긴 뒤 문항을 하나씩 「넘어감 풀기」 했으면 통째 되돌리기는 감춤(문항마다 되돌림)
    const ups = must(await T("tt_events").select("id,detail").eq("kind", "item_unpass").eq("print_id", g.print_id).eq("student_id", g.student_id).gt("id", pe.id));
    if (ups.some((x) => x.detail && Number(x.detail.grading) === g.id && !x.detail.undone_by && !x.detail.undo_of)) pass = null;
  }
  // 동물 버전으로 찍어 준 것(가장 최근) — 채점 화면이 그 버전 글을 보임
  const vr = must(await T("tt_events").select("id,at,detail").eq("kind", "print_variant").eq("print_id", g.print_id).eq("student_id", g.student_id).order("id", { ascending: false }).limit(1))[0];
  const variant = vr && vr.detail && vr.detail.animal ? { animal: vr.detail.animal, mode: vr.detail.mode || "species", at: vr.at } : null;
  // 배점 점수(문항 배점이 있는 시험) — 1차 · 차마다 · 지금. ok = 부분점수 · 감점을 적을 수 있음(DB 칸이 있음)
  const pm = pointsMap(items, partPointsOf(p.options));
  const sc = gradingScores(pm, marks, sessions);
  const rmm = await roundMonthsOf([gid]);         // 차마다 넣은 달(「몇 월 데이터」)
  // 이 학생 · 프린트의 응시들(1차 응시 · 2차 응시 …) — 결과 화면에서 오가기 · 재응시
  const attempts = must(await T("tt_gradings").select("id,attempt,status,created_at,updated_at").eq("print_id", g.print_id).eq("student_id", g.student_id).order("attempt"));
  if (attempts.length > 1) {         // 응시마다 매긴 날 · 지금 결과(응시 차례 바꾸기 창에서 어느 것이 먼저 푼 것인지 가늠)
    const am = await chunkIn("tt_marks", "id,grading_id,seq,result,at", "grading_id", attempts.map((a) => a.id)).catch(() => []);
    for (const a of attempts) {
      const ms = am.filter((m) => m.grading_id === a.id).sort((x, y) => x.id - y.id);
      const cur = new Map(ms.map((m) => [m.seq, m.result]));
      a.marked = { first: ms.length ? localDay(ms[0].at) : null, last: ms.length ? localDay(ms[ms.length - 1].at) : null,
        O: [...cur.values()].filter((r) => r === "O").length, X: [...cur.values()].filter((r) => r === "X").length, n: cur.size };
    }
  }
  g.attempt = g.attempt || 1;
  // 채점 요청(학생앱에서 찍어 보낸 것)으로 들어온 차 — 표가 없으면 없음
  const rqr = await T("tt_grade_requests").select("id,round,results,done_at").eq("grading_id", gid).eq("status", "done").order("id");
  const requests = rqr.error ? [] : (rqr.data || []).map((x) => ({ id: x.id, round: x.round || 1, at: x.done_at,
    auto: (x.results || []).filter((r) => ["O", "X", "U"].includes(r.result)).map((r) => r.seq), check: (x.results || []).filter((r) => r.result === "?").map((r) => r.seq) }));
  return {
    pass, attempts, variant, requests, latest: g.attempt >= Math.max(1, ...attempts.map((a) => a.attempt || 1)),
    grading: g, print: p, student: st, items, sessions,
    rounds: roundsInfo(sessions, marks, items.map((i) => i.seq)).map((r) => ({ ...r, ...(sc ? { score: sc.rounds.find((x) => x.round === r.round) || null } : {}),
      month: rmm.get(`${gid}:${r.round}`)?.month || null })),
    months_ok: rmTable,
    mark_cols: { taught: taughtCol, starred: starCol },          // 풀어 줌 · 별표 칸이 DB에 있는지(없으면 그 단추는 안내만)
    cur: { round: last.round || 1, kind: last.kind || "solve", targets: last.targets || null, no: last.no || 1 },
    summary: summarize(items), scans,
    retry_candidates: items.filter((i) => ["X", "U", "P"].includes(i.mark?.result)).map((i) => i.seq),      // 넘어간 문항도 다음 차에 풀 문제
    ...(pm ? { scoring: { max: pm.max, est: pm.est, ok: ptsCol }, score: sc.score, score1: sc.score1 } : {}),
  };
}

// 이름으로 학생 찾기 · 없으면 만들기. grade = 함께 적을 학년(새 학생 · 학년이 빈 학생에게만 — 있는 학년은 그대로)
async function ensureStudents(names, grade = "") {
  const ids = [];
  const want = [...new Set(names.map(normName).filter(Boolean))];
  if (!want.length) return ids;
  const gr = normGrade(grade);
  const have = must(await T("tt_students").select("id,name,active,grade").in("name", want));
  const hm = new Map(have.map((r) => [r.name, r]));
  for (const n of want) {
    const r = hm.get(n);
    if (r) {
      ids.push(r.id);
      const f = { ...(!r.active ? { active: true } : {}), ...(gr && !String(r.grade || "").trim() ? { grade: gr } : {}) };
      if (Object.keys(f).length) {
        await T("tt_students").update({ ...f, updated_at: nowIso() }).eq("id", r.id);
        if (f.grade) log("student_edit", r.id, null, { grade: gr });
      }
    } else {
      const row = must(await T("tt_students").insert({ name: n, ...(gr ? { grade: gr } : {}) }).select("id").single());
      ids.push(row.id);
      log("student_add", row.id, null, { name: n, ...(gr ? { grade: gr } : {}) });
    }
  }
  return ids;
}
export async function knownNames() {
  const rows = await all(() => T("tt_students").select("name"));
  return rows.map((r) => r.name);
}

async function studentDetail(sid) {
  const st = must(await T("tt_students").select("*").eq("id", sid).maybeSingle());
  if (!st) throw new Error("그런 학생이 없어요");
  const tg = must(await T("tt_targets").select("print_id,issued_at").eq("student_id", sid).order("issued_at", { ascending: false }));
  const pids = tg.map((t) => t.print_id);
  const prints = pids.length ? must(await T("tt_prints").select("id,code,title,n_items,shelf,options,created_at").in("id", pids)) : [];
  const pm = new Map(prints.map((p) => [p.id, p]));
  const gs = must(await T("tt_gradings").select("id,print_id,student_id,status,attempt").eq("student_id", sid));
  const lastG = lastAttempts(gs);                 // 프린트마다 마지막 응시(재응시했으면 2차 응시 …)
  const gids = gs.map((g) => g.id);
  const [marks, sessions, pms] = await Promise.all([marksOf(gids), sessionsOf(gids), pointsMaps(prints.filter((p) => gs.some((g) => g.print_id === p.id)))]);
  const scans = gids.length ? await all(() => T("tt_scans").select("grading_id,created_at").in("grading_id", gids).eq("deleted", false)) : [];
  const out = [], books = [];
  for (const t of tg) {
    const p = pm.get(t.print_id);
    if (!p || p.shelf !== "active") continue;
    const g = lastG.get(p.id + ":" + sid);
    const bk = bookOf(p);
    if (bk) {             // 교재: 학생마다 교재 하나 = 채점 기록 하나 (스캔본은 프린트처럼) — 진도 · 채점 · 해설지는 아래에서
      if (bk.role === "student") books.push({ p, g, row: { id: p.id, code: p.code, code_fmt: fmtCode(p.code), title: p.title, master_code: bk.master_code || "",
        publisher: bk.publisher || "", grade: bk.grade || "", issued_at: t.issued_at, grading: g ? { id: g.id, status: g.status } : null } });
      continue;
    }
    const row = { id: p.id, code: p.code, code_fmt: fmtCode(p.code), title: p.title, n_items: p.n_items, issued_at: t.issued_at, grading: null };
    if (surveyOn(p.options)) row.survey = { n: 0 };          // 설문 — 기록한 문항 수는 아래에서
    if (g) {
      row.grading = { id: g.id, status: g.status, attempt: g.attempt || 1, n_attempts: g.n_attempts || 1 };
      // 앞 응시 가운데 아직 다 매기지 못한 것(재응시를 먼저 한 경우) — 이어서 채점 링크
      row.open_attempts = gs.filter((x) => x.print_id === p.id && x.id !== g.id && x.status !== "done").map((x) => ({ attempt: x.attempt || 1, status: x.status })).sort((a, b) => a.attempt - b.attempt);
      const gm = marks.filter((m) => m.grading_id === g.id), gss = sessions.filter((s) => s.grading_id === g.id);
      Object.assign(row, gradingStats(gm, gss, p.n_items), scoreBrief(pms.get(p.id), gm, gss));
      row.n_scans = scans.filter((s) => s.grading_id === g.id).length;
    }
    out.push(row);
  }
  const svRows = out.filter((r) => r.survey);
  if (svRows.length) { const cn = await surveyCounts(sid, svRows.map((r) => r.id)); for (const r of svRows) r.survey.n = cn[r.id] || 0; }
  // 반복 오답: 같은 문항(해시)을 두 번 넘게(채점마다 1번, 어느 차든 X) 틀린 것
  const allPids = [...new Set(gs.map((g) => g.print_id))];
  const items = allPids.length ? await all(() => T("tt_print_items").select("print_id,seq,hash,png,label").in("print_id", allPids)) : [];
  const allPrints = allPids.length ? must(await T("tt_prints").select("id,code,title,shelf").in("id", allPids)) : [];
  const apm = new Map(allPrints.map((p) => [p.id, p]));
  const wrong = new Map();
  for (const g of gs) {
    const p = apm.get(g.print_id);
    if (!p || p.shelf === "deleted") continue;
    for (const seq of [...everWrong(marks.filter((m) => m.grading_id === g.id), sessions.filter((s) => s.grading_id === g.id))].sort((a, b) => a - b)) {
      const it = items.find((i) => i.print_id === g.print_id && i.seq === seq);
      if (!it || !it.hash) continue;
      if (!wrong.has(it.hash)) wrong.set(it.hash, { hash: it.hash, count: 0, png: it.png ? `${p.code}/${it.png}` : null, where: [] });
      const w = wrong.get(it.hash);
      w.count += 1;
      w.where.push({ code: fmtCode(p.code), title: p.title, seq, label: it.label || "" });
    }
  }
  const rep = [...wrong.values()].filter((w) => w.count >= 2).sort((a, b) => b.count - a.count);
  const recs = must(await T("tt_class_records").select("day,kind,print_id").eq("student_id", sid).order("day", { ascending: false }));
  const records = recs.map((r) => ({ date: r.day, kind: r.kind, code: apm.get(r.print_id)?.code || pm.get(r.print_id)?.code || "", title: apm.get(r.print_id)?.title || pm.get(r.print_id)?.title || "" }));
  const blogs = await bookLogs(books.map((b) => b.p.id));
  const bookRows = books.map((b) => ({ ...b.row, ...bookState({ x: b.p, g: b.g }, blogs, scans) }));
  const curM = monthStart(todayStr()), mrows = await monthRows(null, sid);
  // 채점 요청(학생앱에서 찍어 보낸 것)으로 들어온 채점 — 받은 프린트 줄에 📮 (표가 없으면 없음)
  const rq = gids.length ? await T("tt_grade_requests").select("grading_id").in("grading_id", gids).eq("status", "done") : { data: [] };
  const rqn = new Map();
  for (const x of (rq.error ? [] : rq.data || [])) rqn.set(x.grading_id, (rqn.get(x.grading_id) || 0) + 1);
  for (const row of out) if (row.grading && rqn.get(row.grading.id)) row.req = rqn.get(row.grading.id);
  return { student: st, prints: out, books: bookRows, logs_ok: bookLogTable, repeat_wrong: rep, records,
    month: mflagOut(monthFlag(st, mrows.filter((r) => r.month <= curM), curM)), months: mrows.slice().reverse().slice(0, 24).map(snapMonth), months_ok: monthTable,
    month_prev: snapMonth(mrows.find((r) => r.month === addMonths(curM, -1)) || null), this_month: curM, plans: await feePlans(), per_week_ok: perWeekCol,
    attendance: (await attOut(await attRows(addDays(todayStr(), -120), addDays(todayStr(), 60), sid))).reverse(), att_ok: attTable };
}

// ── 채점 요청 (supabase/2026-12_tt_grade_requests.sql) ─────────────────────────────
// 학생이 학생앱 「선생님께 채점 요청」으로 푼 프린트를 찍어 보내면 서버가 답을 읽어 이 강사도구에 매긴다.
// 이름 2중 대조(입력한 이름 = 종이 1쪽 이름 = 이 강사도구 학생)가 맞으면 바로, 아니면 보류 — 여기서 학생을 골라 넣는다.
// 로그인 없이 온 것 가운데 「서술형 대비」(사진만 받음 — 채점 요청함) 인가. 방학 숙제(plan.hw)는 로그인 없이 와도 이름을 맞대어 채점한 것이라 여느 요청과 같다(2026-12-23)
const essayGuest = (plan) => !!(plan && plan.guest && !plan.hw);
export const REQ_SQL = "채점 요청은 supabase/2026-12_tt_grade_requests.sql 을 SQL Editor 에서 한 번 실행해야 써요";
const noReqSql = (e) => /tt_grade_requests|tt_req_assign|schema cache|does not exist|42P01|42703|PGRST20[2-5]/i.test(String((e && (e.message || e.code)) || e));
async function requestsView(q = {}) {
  const r = await T("tt_grade_requests").select("id,student_id,print_id,code,status,plan,results,grading_id,round,n_items,n_ok,n_check,error,seen_at,created_at,done_at,pages,name_typed,name_written,name_why,title_typed")
    .neq("status", "canceled").order("created_at", { ascending: false }).limit(Number(q.limit) || 80);
  if (r.error) { if (noReqSql(r.error)) return { ready: false, rows: [], msg: REQ_SQL }; throw new Error(r.error.message); }
  const rows = r.data || [];
  const [sm, prs] = await Promise.all([studentsMap([...new Set(rows.map((x) => x.student_id).filter(Boolean))]),
    rows.length ? T("tt_prints").select("id,code,title").in("id", [...new Set(rows.map((x) => x.print_id))]).then(must) : []]);
  const pm = new Map(prs.map((p) => [p.id, p]));
  return { ready: true, rows: rows.map((x) => ({ id: x.id, sid: x.student_id, name: sm.get(x.student_id)?.name || "", code: x.code, code_fmt: fmtCode(x.code),
    title: pm.get(x.print_id)?.title || "", status: x.status, kind: (x.plan && x.plan.kind) || "solve", round: x.round || (x.plan && x.plan.round) || 1,
    n: x.n_items, ok: x.n_ok, check: x.n_check, results: x.results || [], pages: (x.pages || []).map((p) => ({ page: p.page, path: p.path, other: !!p.other })),
    grading_id: x.grading_id, error: x.error, seen: !!x.seen_at, at: x.done_at || x.created_at,
    typed: x.name_typed || "", written: x.name_written || "", why: x.name_why || "", title_typed: x.title_typed || "", guest: essayGuest(x.plan), hw: !!(x.plan && x.plan.hw), screen: !!(x.plan && x.plan.screen) })),
    students: rows.some((x) => x.status === "hold" || x.status === "failed") ? must(await T("tt_students").select("id,name,active").order("active", { ascending: false }).order("name")) : [],
    unseen: rows.filter((x) => (x.status === "done" || x.status === "hold") && !x.seen_at).length };
}
/**
 * 보관함(등록 전) 프린트로 들어온 채점 요청 — 강사도구를 열면 그 프린트를 저절로 등록하고(보관함 「코드만으로 바로 등록」과 같음),
 * 이름 2중 대조가 맞았던 요청은 그 학생 채점 기록에 바로 넣는다(tt_req_assign — 문항 번호로 이어 붙임). Park 12-09.
 * 등록은 PDF 를 자르는 이 브라우저 엔진이 해야 해서 서버(학생이 보낼 때)에선 못 하고, 선생님이 강사도구를 여는 때에 한다.
 * 등록 정보로 문항 자리를 다 못 찾은 프린트(확인 화면이 필요)는 그대로 두고 알려 준다.
 */
const LIB_HOLD = /등록하지 않은/;            // 서버(api/_lib/gradereq.js LIB_WHY)가 이름이 맞은 보관함 요청에 남기는 까닭
let autoLibBusy = null;
export function requestsAutoLibrary() {
  if (!autoLibBusy) autoLibBusy = autoLibrary().finally(() => { autoLibBusy = null; });
  return autoLibBusy;
}
async function autoLibrary() {
  const out = { registered: [], assigned: 0, left: [] };
  const r = await T("tt_grade_requests").select("id,print_id,student_id,name_why,plan,status").eq("status", "hold").limit(200);
  const holds = (r.data || []).filter((x) => !essayGuest(x.plan));      // 로그인 없이 온 서술형 대비는 채점 요청함에서 따로
  if (r.error || !holds.length) return out;
  const prs = must(await T("tt_prints").select("id,code,title,shelf").in("id", [...new Set(holds.map((x) => x.print_id))]));
  for (const pr of prs.filter((p) => p.shelf === "library")) {
    try {
      const x = await libraryRegister(pr.code);
      if (x && x.done) out.registered.push({ code: pr.code, title: pr.title }); else { out.left.push({ code: pr.code, title: pr.title }); if (x && x.draft) { try { (await engine()).dropDraft(x.draft); } catch { /* */ } } }
    } catch (e) { out.left.push({ code: pr.code, title: pr.title, why: e.message }); }
  }
  const active = new Set(must(await T("tt_prints").select("id,shelf").in("id", prs.map((p) => p.id))).filter((p) => p.shelf === "active").map((p) => p.id));
  for (const h of holds) {
    const ok = h.student_id && active.has(h.print_id) && ((h.plan && h.plan.name_ok === true) || LIB_HOLD.test(h.name_why || ""));
    if (!ok) continue;
    try { await rpc("tt_req_assign", { p_request: h.id, p_student: h.student_id }); log("app_request_assign", h.student_id, h.print_id, { request: h.id, auto: true }); out.assigned++; await hwDoneNotice(h.id); }
    catch (e) { console.warn("채점 요청 자동 넣기 실패", h.id, e); }
  }
  return out;
}
/**
 * 채점 요청함 — 로그인 없이(서술형 대비) 온 요청(plan.guest). 학생 기록과 따로 두고, AI 없이 사진만 받아 둔다(Park 12-09).
 * 압축 파일(사진 · 요청 · 정답과 채점 기준 · 안내 · 결과 양식)로 받아 Claude 에게 맡기고, 돌려받은 결과(JSON)를 붙여 넣으면 손님 화면에 뜬다.
 */
export async function requestsZip(ids) {
  const want = (ids || []).map(Number).filter(Boolean);
  if (!want.length) throw new Error("받을 요청을 골라 주세요");
  const rows = must(await T("tt_grade_requests").select("id,print_id,code,status,plan,pages,name_typed,created_at,done_at").in("id", want));
  const reqs = rows.filter((r) => essayGuest(r.plan));
  if (!reqs.length) throw new Error("로그인 없이 온 요청만 받을 수 있어요");
  const prs = must(await T("tt_prints").select("id,code,title,shelf,options").in("id", [...new Set(reqs.map((r) => r.print_id))]));
  const enc = new TextEncoder(), files = [], keys = {};
  let mockIdx = null;
  try { mockIdx = await (await fetch(mockUrl("index.json"), { cache: "no-cache" })).json(); } catch { mockIdx = null; }
  for (const pr of prs) {
    let items = must(await T("tt_print_items").select("seq,label,answer,choice,points").eq("print_id", pr.id).order("seq"));
    if (!items.length) items = (((pr.options || {}).library || {}).manifest || {}).items?.map((it, k) => ({ seq: k + 1, label: String(it.no ?? k + 1), answer: String(it.answer ?? ""), choice: !!it.choice, points: it.points ?? null })) || [];
    let rubric = null;
    const ex = (mockIdx?.exams || []).find((e) => normCode(e.code || "") === pr.code);
    if (ex) { try { const j = await (await fetch(mockUrl(`${ex.id}/exam.json`), { cache: "no-cache" })).json(); rubric = (j.items || []).map((it) => ({ label: it.label, pts: it.pts, answer: it.answer, rubric: it.rubric, parts: it.parts })); } catch { rubric = null; } }
    keys[pr.code] = { code: pr.code, title: pr.title, items: items.map((it) => ({ seq: it.seq, label: it.label || String(it.seq), answer: it.answer || "", choice: !!it.choice, points: it.points ?? null })), rubric };
    files.push({ name: `정답과 채점 기준/${pr.code} ${pr.title.replace(/[\\/:*?"<>|]/g, " ").slice(0, 40)}.json`, data: enc.encode(JSON.stringify(keys[pr.code], null, 1)) });
  }
  const list = [];
  for (const r of reqs) {
    const pr = prs.find((p) => p.id === r.print_id) || {};
    const dir = `요청 ${r.id} ${String(r.name_typed || "이름 없음").replace(/[\\/:*?"<>|]/g, " ").slice(0, 20)}`;
    const shots = [];
    for (const pg of (r.pages || []).slice().sort((a, b) => a.page - b.page)) {
      try { const name = `${dir}/사진 ${String(pg.page).padStart(2, "0")}.jpg`; files.push({ name, data: await bytes(pg.path) }); shots.push(name.split("/").pop()); } catch { /* 지워진 사진 */ }
    }
    list.push({ id: r.id, code: r.code, title: pr.title || "", name_typed: r.name_typed || "", sent: r.done_at || r.created_at, folder: dir, photos: shots,
      seqs: (r.plan && r.plan.seqs) || [], status: r.status });
  }
  const readme = [`# 채점 요청함 — 로그인 없이 보낸 서술형 대비 (${todayStr()})`, "",
    `- 요청 ${list.length}건 — 「요청 <번호> <이름>」 폴더마다 학생이 찍어 보낸 사진(문제지 · 서답형 답안지, 순서 없음)`,
    "- 요청.json — 요청 번호 · 시험 코드 · 학생이 입력한 이름(확인되지 않은 이름) · 사진 이름", "- 정답과 채점 기준/ — 시험마다 문항(seq · 번호) · 정답 · 채점 요소 · 부분 점수", "",
    "## Claude 에게", "사진을 보고 문항마다 학생이 쓴 최종 답(서술형은 풀이의 결론)을 옮기고, 정답과 채점 기준으로 채점해 아래 꼴의 JSON 하나로 돌려주세요.",
    "result: O 맞음 · X 틀림 · U 안 풂 · ? 애매(선생님 확인). score 는 받은 점수(부분 점수), why 는 깎인 까닭(학생에게 보임 — 정답을 드러내지 말 것).", "",
    "```json", JSON.stringify([{ id: list[0].id, results: [{ seq: 1, label: "서답형 1", read: "학생이 쓴 답", result: "O", score: 4, why: "" }] }], null, 1), "```", "",
    "이 JSON 을 강사도구 「채점 요청 › 채점 요청함 › 결과 넣기」에 붙여 넣으면 학생 화면 「최근에 보낸 것」에 뜹니다."].join("\n");
  files.unshift({ name: "README.md", data: enc.encode(readme) }, { name: "요청.json", data: enc.encode(JSON.stringify({ kind: "ashrain.guest-requests", version: 1, made: nowIso(), requests: list }, null, 1)) },
    { name: "결과 양식.json", data: enc.encode(JSON.stringify(list.map((x) => ({ id: x.id, results: keys[x.code]?.items.filter((it) => !x.seqs.length || x.seqs.includes(it.seq)).map((it) => ({ seq: it.seq, label: it.label, read: "", result: "", score: null, why: "" })) || [] })), null, 1)) });
  return { blob: new Blob([zipStore(files)], { type: "application/zip" }), name: `채점요청함_${list.length}건_${todayStr()}.zip` };
}
const RES_OK = ["O", "X", "U", "?"];
/** 결과 넣기 — [{ id, results: [{ seq, label, read, result, score, why }] }] → 그 요청을 「채점함」으로(손님 화면에 뜸) */
export async function requestsResults(text) {
  let data;
  try { data = JSON.parse(String(text || "").replace(/^\s*```(?:json)?|```\s*$/g, "")); } catch { throw new Error("JSON 을 읽지 못했어요 — Claude 가 준 결과를 그대로 붙여 넣어 주세요"); }
  if (!Array.isArray(data)) data = data && Array.isArray(data.requests) ? data.requests : [data];
  let n = 0;
  const bad = [];
  for (const x of data) {
    const id = Number(x && x.id);
    const rs = Array.isArray(x && x.results) ? x.results : null;
    if (!id || !rs || !rs.length) { bad.push(String(x && x.id)); continue; }
    const r = (await T("tt_grade_requests").select("id,plan,status").eq("id", id).maybeSingle()).data;
    if (!r || !essayGuest(r.plan)) { bad.push(String(id)); continue; }
    const results = rs.map((y, k) => ({ seq: Number(y.seq) || k + 1, label: String(y.label ?? y.seq ?? k + 1), read: String(y.read ?? "").slice(0, 200),
      result: RES_OK.includes(String(y.result || "").toUpperCase()) ? String(y.result).toUpperCase() : "?", why: String(y.why ?? "").slice(0, 200),
      ...(y.score != null && isFinite(Number(y.score)) ? { score: Number(y.score) } : {}) }));
    const c = (k) => results.filter((y) => y.result === k).length;
    must(await T("tt_grade_requests").update({ results, status: "done", n_items: results.length, n_ok: c("O"), n_check: c("?"), done_at: nowIso(), updated_at: nowIso(), seen_at: nowIso() }).eq("id", id));
    log("app_request_guest_result", null, null, { request: id, n: results.length });
    n++;
  }
  return { n, bad };
}
// ── 알림 (#/tt/alerts) — 방학 숙제 채점이 들어올 때마다 서버(api/_lib/gradereq.js notice)가 업무 기록(tt_events kind "hw_notice")에 쌓는다 ──
//   n차 채점 결과 · 이름 확인이 필요한 것(hold) · 오답 풀이 끝(done). 본 것은 detail.seen 에 때를 적고 지우지 않는다.
async function alertsView(q = {}) {
  let x = T("tt_events").select("id,at,student_id,print_id,detail").eq("kind", "hw_notice").order("id", { ascending: false }).limit(Math.min(Number(q.limit) || 200, 1000));
  if (q.unseen === "1") x = x.is("detail->>seen", null);
  if (q.after) x = x.gt("id", Number(q.after));
  const ev = must(await x), sm = await studentsMap([...new Set(ev.map((e) => e.student_id).filter(Boolean))]);
  return { rows: ev.map((e) => ({ id: e.id, at: e.at, sid: e.student_id, name: sm.get(e.student_id)?.name || e.detail?.name || "", ...(e.detail || {}), code_fmt: fmtCode(e.detail?.code || "") })), unseen: await alertsUnseen() };
}
export async function alertsUnseen() {
  const r = await T("tt_events").select("id", { count: "exact", head: true }).eq("kind", "hw_notice").is("detail->>seen", null);
  return r.error ? 0 : (r.count || 0);
}
async function alertsSeen(id, undo = false) {
  let x = T("tt_events").select("id,detail").eq("kind", "hw_notice");
  x = id ? x.eq("id", id) : x.is("detail->>seen", null).limit(1000);
  for (const e of must(await x)) { const { seen, ...d } = e.detail || {}; must(await T("tt_events").update({ detail: undo ? d : { ...d, seen: seen || nowIso() } }).eq("id", e.id)); }
  return { ok: true, unseen: await alertsUnseen() };
}
/** 보류였던 숙제를 선생님이 넣어서 오답 풀이가 끝났으면 — 그것도 알림에 */
async function hwDoneNotice(reqId) {
  try {
    const r = must(await T("tt_grade_requests").select("id,print_id,student_id,grading_id,code,plan").eq("id", reqId).maybeSingle());
    if (!r || !(r.plan && r.plan.hw) || !r.grading_id) return;
    const [items, g, sessions, marks, pr] = await Promise.all([T("tt_print_items").select("seq,label").eq("print_id", r.print_id).then(must), T("tt_gradings").select("id,status").eq("id", r.grading_id).maybeSingle().then(must),
      T("tt_sessions").select("no,round,kind,targets,ended_at").eq("grading_id", r.grading_id).then(must), all(() => T("tt_marks").select("id,seq,result,session_no").eq("grading_id", r.grading_id).order("id")), T("tt_prints").select("title").eq("id", r.print_id).maybeSingle().then(must)]);
    const s = deskState({ items, grading: g, sessions, marks });
    if (s.stage === "done") await log("hw_notice", r.student_id, r.print_id, { code: r.code, title: pr?.title || "", request: r.id, round: s.last, n: s.n, left: 0, stage: "done", done: true, by: "teacher" });
  } catch (e) { console.warn("숙제 알림 적기 실패", e); }
}

/** 탭 뱃지 — 아직 안 본 채점 요청 수(표가 없으면 0) */
export async function requestsUnseen() {
  const r = await T("tt_grade_requests").select("id", { count: "exact", head: true }).in("status", ["done", "hold"]).is("seen_at", null);
  return r.error ? 0 : (r.count || 0);
}

// 학생 화면 「프린트 추가」 — 코드 하나로 프린트함에 넣고(보관함 프린트면 등록 · 지운 프린트면 되살리기) 이 학생에게 출제까지.
//   교재 코드면 이 학생에게 교재를 붙인다. 지운 프린트는 { deleted } (되살릴지 묻고 restore 로 다시), 문항 확인이 필요한 보관함 프린트는 { draft } (등록 확인 화면으로)
async function studentAddPrint(sid, b = {}) {
  const st = must(await T("tt_students").select("id,name").eq("id", sid).maybeSingle());
  if (!st) throw new Error("그런 학생이 없어요");
  const c = normCode(b.code);
  if (c.length !== 6) throw new Error("코드 6글자를 넣어 주세요 (예: 7KQ-3MP)");
  const pr = await printRow(c);
  if (!pr) throw new Error(`${fmtCode(c)} — 프린트함에도 보관함에도 없는 코드예요`);
  const bk = bookOf(pr);
  if (bk) {
    if (bk.role !== "master" || pr.shelf !== "active") throw new Error("다른 학생 몫으로 만든 교재 코드예요 — 교재 탭에서 교재 코드를 확인해 주세요");
    const r = await bookAssign(pr, sid);
    return { ok: true, book: true, how: r.existed ? "already" : "book", code: pr.code, title: pr.title };
  }
  let how = "assigned";
  if (pr.shelf === "deleted") {
    if (!b.restore) return { deleted: true, code: pr.code, code_fmt: fmtCode(pr.code), title: pr.title };
    must(await T("tt_prints").update({ shelf: "active", updated_at: nowIso() }).eq("id", pr.id));
    log("print_restore", null, pr.id, { code: pr.code });
    how = "restored";
  } else if (pr.shelf === "library") {
    const r = await libraryRegister(pr.code);
    if (!r.done) return { draft: r, code: pr.code };
    how = "registered";
  } else if (pr.shelf !== "active") throw new Error("그런 코드의 프린트가 없어요");
  const had = must(await T("tt_targets").select("print_id").eq("print_id", pr.id).eq("student_id", sid).limit(1)).length > 0;
  if (!had) {
    must(await T("tt_targets").upsert([{ print_id: pr.id, student_id: sid }], { onConflict: "print_id,student_id", ignoreDuplicates: true }));
    log("targets_add", sid, pr.id, { students: [sid], from: "student" });
  }
  return { ok: true, how: had && how === "assigned" ? "already" : how, print: await printBrief(pr.id) };
}
// 「프린트 추가」 고르기 — 프린트함 · 보관함(아직 등록 안 한 것)을 한 목록으로 (교재 빼고). mine = 이 학생에게 이미 낸 것
async function printPick(sid, q) {
  const s = String(q || "").replace(/[%,()*\\]/g, " ").trim();
  let x = T("tt_prints").select("id,code,title,sub,level,shelf,options,created_at,n_items").in("shelf", ["active", "library"]).order("id", { ascending: false }).limit(s ? 300 : 80);
  if (s) { const c = normCode(s); x = x.or(`title.ilike.%${s}%,sub.ilike.%${s}%` + (c.length >= 2 ? `,code.ilike.%${c}%` : "")); }
  const rows = must(await x).filter((r) => !bookOf(r));
  const mine = new Set(rows.length ? must(await T("tt_targets").select("print_id").eq("student_id", sid)).map((t) => t.print_id) : []);
  return rows.map((r) => {
    const lib = (r.options && r.options.library) || {};
    return { code: r.code, code_fmt: fmtCode(r.code), title: r.title, sub: r.sub || "", shelf: r.shelf, n_items: r.n_items || 0, grade: lib.grade || r.level || "",
      made: lib.made || (r.created_at || "").slice(0, 10), for: lib.for || [], mine: mine.has(r.id) };
  });
}

// ── 교재 — 프린트 표(tt_prints)에 options.textbook 으로 둔다(DB는 그대로).
//   role 'master' = 교재 자체(이름 · 출판사 · 학년), role 'student' = 학생마다 붙인 교재(채점 기록 · 스캔본이 여기 달림)
export const bookOf = (p) => (p && p.options && p.options.textbook) || null;
async function freeCode() {
  for (let i = 0; i < 50; i++) { const c = newCode(); if (!must(await T("tt_prints").select("id").eq("code", c).limit(1)).length) return c; }
  throw new Error("코드를 만들지 못했어요");
}
// ── 앱 시험 → 채점 프린트 (2026-12-07) — exam_sets(학생앱 응시 · 「시험 만들기」)의 코드를 넣으면 tt_prints 로 등록한다.
//   문항 그림(png)은 없다 — 시험지는 「시험지 인쇄」(#/tt/paper/<코드>)가 앱 문항 그대로 그린다. 같은 문항은 hash 「app:<문항 id>」(반복 오답).
const APP_CIRC = (it) => {
  if (it.qtype !== "choice" || !Array.isArray(it.choices)) return null;
  const a = String(it.answer ?? "").trim();
  const ci = "①②③④⑤".indexOf(a);
  if (ci >= 0) return String(ci + 1);
  const k = it.choices.findIndex((c) => String(c).trim() === a);
  if (k >= 0) return String(k + 1);
  return /^[1-5]$/.test(a) ? a : null;
};
const appLevel = (units) => {
  const u = [...new Set(units.filter(Boolean))].sort();
  if (!u.length) return "";
  const nm = (x) => ({ e: "초", m: "중", h: "고" })[x[0]] + x.slice(1).replace("-", "-");
  return u.length === 1 ? nm(u[0]) : `${nm(u[0])} ~ ${nm(u[u.length - 1])}`;
};
export async function appSetRegister(code, b = {}) {
  const c = normCode(code);
  if (c.length !== 6) throw new Error("코드 6글자를 넣어 주세요");
  const had = await printRow(c);
  if (had) {
    if (Array.isArray(b.targets) && b.targets.length) await appTargets(had.id, b.targets);
    return { ok: true, existed: true, code: c };
  }
  const set = await rpc("exam_set_get", { p_code: c });
  if (!set) throw new Error(`${fmtCode(c)} — 앱 시험에도 없는 코드예요`);
  const items = set.items || [];
  if (!items.length) throw new Error("이 시험의 문항을 읽지 못했어요");
  const cids = [...new Set(items.flatMap((it) => it.concept_ids || []))];
  const cs = cids.length ? must(await T("concepts").select("id,title,unit_id").in("id", cids)) : [];
  const ctitle = new Map(cs.map((x) => [x.id, x.title]));
  const nChoice = items.filter((it) => APP_CIRC(it)).length;
  const st = set.settings || {};
  const title = String(b.title || set.title || `앱 시험 ${fmtCode(c)}`).slice(0, 120);
  const row = must(await T("tt_prints").insert({
    code: c, title, sub: `${set.source === "teacher" ? "시험 만들기" : "학생앱 응시"} · ${items.length}문항${st.minutes ? ` · ${st.minutes}분` : ""}`,
    kind: "registered", label: "앱 시험", level: appLevel(items.map((it) => it.unit_id)), n_items: items.length, n_choice: nChoice,
    shelf: "active",
    options: { app_set: { code: c, source: set.source, test_type: set.test_type, item_ids: items.map((it) => it.id), minutes: st.minutes || null,
      diff: st.diffMode || null, made: (set.created_at || nowIso()).slice(0, 10) } },
  }).select("id").single());
  const rows = items.map((it, i) => {
    const ch = APP_CIRC(it);
    return { print_id: row.id, seq: i + 1, label: String(i + 1), src: "애쉬래인", src_no: String(it.id).slice(0, 8), choice: !!ch,
      answer: ch || String(it.answer ?? ""), points: Number(it.points) > 0 ? Number(it.points) : null,
      topic: ctitle.get((it.concept_ids || [])[0]) || "", tag: it.template_id || "", rate: "", hash: "app:" + it.id };
  });
  for (let i = 0; i < rows.length; i += 200) must(await T("tt_print_items").insert(rows.slice(i, i + 200)));
  log("print_app_register", null, row.id, { code: c, source: set.source, n: items.length });
  if (Array.isArray(b.targets) && b.targets.length) await appTargets(row.id, b.targets);
  return { ok: true, code: c, n_items: items.length };
}
async function appTargets(pid, sids) {
  const ids = [...new Set(sids.map(Number).filter(Boolean))];
  if (!ids.length) return;
  must(await T("tt_targets").upsert(ids.map((sid) => ({ print_id: pid, student_id: sid })), { onConflict: "print_id,student_id", ignoreDuplicates: true }));
  log("targets_add", ids[0], pid, { students: ids, from: "maker" });
}
/** 「시험 만들기」 대상 학생 — 앱 시험으로 낸 적 있는 문항 id · 채점 정답률 */
export async function makerStudent(sid) {
  const tg = must(await T("tt_targets").select("print_id").eq("student_id", sid));
  const pids = tg.map((t) => t.print_id);
  const seen = new Set();
  if (pids.length) {
    const prs = await chunkIn("tt_prints", "id,options", "id", pids);
    for (const p of prs) for (const id of ((p.options && p.options.app_set && p.options.app_set.item_ids) || [])) seen.add(id);
  }
  const gs = must(await T("tt_gradings").select("id").eq("student_id", sid).order("id", { ascending: false }).limit(40));
  let o = 0, n = 0;
  if (gs.length) {
    const ms = await marksOf(gs.map((g) => g.id));
    const last = new Map();
    for (const m of ms) { const k = m.grading_id + ":" + m.seq; if (!last.has(k) || m.id > last.get(k).id) last.set(k, m); }
    for (const m of last.values()) { if (m.result === "P" || m.result === "T") continue; n++; if (m.result === "O") o++; }
  }
  return { seen: [...seen], acc: n ? o / n : null, n_marks: n };
}

async function bookPrints() {
  const ps = must(await T("tt_prints").select("id,code,title,options,created_at,shelf").eq("shelf", "active").order("id", { ascending: false }).limit(2000));
  return ps.filter((x) => bookOf(x));
}
// 학생마다 붙인 교재(role student) — { x: 학생 교재, sid, st: 학생, master: 교재 자체, g: 채점 기록 }
async function bookCopies() {
  const bs = await bookPrints();
  const masters = new Map(bs.filter((x) => bookOf(x).role === "master").map((x) => [x.id, x]));
  const studs = bs.filter((x) => bookOf(x).role === "student" && masters.has(bookOf(x).master));
  const ids = studs.map((x) => x.id);
  const gs = ids.length ? await all(() => T("tt_gradings").select("id,print_id,student_id,status").in("print_id", ids)) : [];
  const old = studs.filter((x) => !bookOf(x).student && !gs.some((g) => g.print_id === x.id));
  const tg = old.length ? must(await T("tt_targets").select("print_id,student_id").in("print_id", old.map((x) => x.id))) : [];
  const sidOf = (x) => bookOf(x).student || gs.find((g) => g.print_id === x.id)?.student_id || tg.find((t) => t.print_id === x.id)?.student_id || null;
  const sm = await studentsMap(studs.map(sidOf));
  const copies = studs.map((x) => {
    const sid = sidOf(x);
    return { x, sid, st: sm.get(sid) || null, master: masters.get(bookOf(x).master), g: gs.find((g) => g.print_id === x.id && g.student_id === sid) || null };
  }).filter((c) => c.st);
  return { masters, copies };
}

// ── 교재 기록 (supabase/2026-11_tt_book_logs.sql) — solved: 그날 몇 쪽까지 · graded: 채점한 날(몇 차 · 쪽) · solution: 해설지 준 날
let bookLogTable = true;           // 표가 아직 없으면(SQL을 안 넣었으면) 기록 없이 그대로 보여 준다
const LOG_SQL = "교재 기록 표가 DB에 아직 없어요 — supabase/2026-11_tt_book_logs.sql 을 넣어야 적을 수 있어요";
const noLogTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_book_logs/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
export const bookLogsOk = () => bookLogTable;
async function bookLogs(pids) {
  if (!pids.length || !bookLogTable) return [];
  try { return await all(() => T("tt_book_logs").select("*").in("print_id", pids).order("day").order("id")); }
  catch (e) { if (noLogTable(e)) { bookLogTable = false; return []; } throw e; }
}
async function bookScans(gids) {
  return gids.length ? all(() => T("tt_scans").select("*").in("grading_id", gids).eq("deleted", false).order("id")) : [];
}
const byDay = (a, b) => String(a.day).localeCompare(String(b.day)) || a.id - b.id;
// 학생 교재 하나의 지금 모습 — 진도 · 마지막 채점(채점 기록 · 스캔본 올린 날 중 늦은 것) · 그대로 둔 날수 · 해설지 · 채점 기록이 없는 쪽(어림)
function bookState(c, logs, scans, today = todayStr()) {
  const mine = logs.filter((l) => l.print_id === c.x.id);
  const solved = mine.filter((l) => l.kind === "solved").sort(byDay);
  const graded = mine.filter((l) => l.kind === "graded").sort(byDay);
  const sol = mine.find((l) => l.kind === "solution") || null;
  const sc = c.g ? scans.filter((s) => s.grading_id === c.g.id) : [];
  const gdays = [...graded.map((l) => l.day), ...sc.map((s) => localDay(s.created_at))].filter(Boolean).sort();
  const lastG = gdays.length ? gdays[gdays.length - 1] : null;
  const ls = solved.length ? solved[solved.length - 1] : null;
  const since = localDay(c.x.created_at);
  return {
    last_solved: ls ? { day: ls.day, page_to: ls.page_to, pages: ls.pages } : null,
    last_graded: lastG, idle_days: daysBetween(lastG || since, today), never_graded: !lastG, since,
    solution: sol ? { id: sol.id, day: sol.day } : null,
    unchecked: uncheckedPages(solved, graded), n_scans: sc.length,
  };
}
const logOut = (l) => ({ id: l.id, day: l.day, kind: l.kind, page_to: l.page_to, pages: l.pages || "", round: l.round, note: l.note || "" });
async function booksList(onlyMaster = null) {
  const { masters, copies } = await bookCopies();
  const sel = onlyMaster ? copies.filter((c) => c.master.id === onlyMaster) : copies;
  const ids = sel.map((c) => c.x.id);
  const [logs, scans, bm, bq] = await Promise.all([bookLogs(ids), bookScans(sel.map((c) => c.g?.id).filter(Boolean)),
    ids.length ? anaRows("tt_book_marks", () => T("tt_book_marks").select("print_id,item_id,round,result").in("print_id", ids)) : [],
    ids.length ? anaRows("tt_questions", () => T("tt_questions").select("print_id,status,reason,reason_later").in("print_id", ids)) : []]);
  const today = todayStr();
  const postits = (pid) => {                       // 지금 틀림인 문항 수(문항마다 가장 늦은 차)
    const last = new Map();
    for (const m of bm) if (m.print_id === pid && (!last.has(m.item_id) || last.get(m.item_id).round < m.round)) last.set(m.item_id, m);
    return { n_items: last.size, n_postits: [...last.values()].filter((m) => m.result === "X").length };
  };
  const asks = (pid) => bq.filter((q) => q.print_id === pid && (q.status === "open" || (q.status === "accepted" && q.reason_later && !q.reason))).length;
  return [...masters.values()].filter((mst) => !onlyMaster || mst.id === onlyMaster).map((mst) => {
    const b = bookOf(mst);
    const students = sel.filter((c) => c.master.id === mst.id).map((c) => ({
      code: c.x.code, sid: c.sid, name: c.st.name, active: c.st.active !== false, gid: c.g ? c.g.id : null, since: c.x.created_at,
      ...bookState(c, logs, scans, today), ...postits(c.x.id), n_ask: asks(c.x.id),
      n_unanalyzed: c.g ? scans.filter((x) => x.grading_id === c.g.id && !x.analyzed_at).length : 0,
      logs: onlyMaster ? logs.filter((l) => l.print_id === c.x.id).sort(byDay).reverse().map(logOut) : undefined,
    })).sort((a, c) => a.name.localeCompare(c.name, "ko"));
    return { id: mst.id, code: mst.code, code_fmt: fmtCode(mst.code), title: mst.title, publisher: b.publisher || "", grade: b.grade || "", memo: b.memo || "",
      created_at: mst.created_at, students, logs_ok: bookLogTable };
  });
}
// 학생 교재 하나 찾기(코드 = 학생 몫 교재 코드)
async function bookCopyByCode(code) {
  const c = (await bookCopies()).copies.find((y) => y.x.code === normCode(code));
  if (!c) throw new Error("그런 학생 교재가 없어요");
  return c;
}
const cleanDay = (d) => { const t = String(d || "").trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || isNaN(Date.parse(t + "T00:00:00Z"))) throw new Error("날짜를 골라 주세요"); return t; };
const cleanNote = (t) => String(t || "").trim().slice(0, 300);
function logErr(e) { if (noLogTable(e)) { bookLogTable = false; throw new Error(LOG_SQL); } throw e; }
// ── 업무 기록 — 입력마다 전 · 후를 남기고(tt_events), 「되돌리기」로 되돌린다. 되돌린 기록에는 undone_by 를 단다.
async function logRow(kind, sid, pid, detail) {
  try { return must(await T("tt_events").insert({ kind, student_id: sid ?? null, print_id: pid ?? null, detail }).select("id").single()).id; }
  catch { return null; }          // 기록은 실패해도 입력은 그대로
}
const snapLog = (r) => (r ? { id: r.id, day: r.day, kind: r.kind, page_to: r.page_to ?? null, pages: r.pages || "", round: r.round ?? null, note: r.note || "" } : null);
const sameLog = (a, b) => !!a && !!b && a.day === b.day && (a.page_to ?? null) === (b.page_to ?? null) && (a.pages || "") === (b.pages || "") && (a.round ?? null) === (b.round ?? null) && (a.note || "") === (b.note || "");
async function bookLogEvent(c, before, after) {
  const id = await logRow("book_log", c.sid, c.x.id, { table: "tt_book_logs", row_id: (after || before).id, title: c.x.title, kind: (after || before).kind, before: snapLog(before), after: snapLog(after) });
  return id ? [id] : [];
}
// 기록 하나 적기 — 진도는 그날 하나(고침), 채점은 같은 날 · 같은 차에 하나(쪽을 합침), 해설지는 한 번(날짜를 고침). 바뀐 것이 없으면 아무것도 안 함
async function bookLogPut(c, b) {
  if (!bookLogTable) throw new Error(LOG_SQL);
  const day = cleanDay(b.day || todayStr()), kind = b.kind;
  const put = async (old, row) => {
    const next = old ? { ...old, ...row } : { day, kind, page_to: null, pages: "", round: null, note: "", ...row };
    if (old && sameLog(old, next)) return { ok: true, events: [] };
    const saved = old ? must(await T("tt_book_logs").update({ ...row, updated_at: nowIso() }).eq("id", old.id).select("*").single())
      : must(await T("tt_book_logs").insert({ print_id: c.x.id, student_id: c.sid, day, kind, ...row }).select("*").single());
    return { ok: true, events: await bookLogEvent(c, old, saved) };
  };
  const drop = async (old) => {
    if (!old) return { ok: true, events: [] };
    must(await T("tt_book_logs").delete().eq("id", old.id));
    return { ok: true, removed: true, events: await bookLogEvent(c, old, null) };
  };
  try {
    if (kind === "solved") {
      const pr = parseProgress(b.progress ?? (b.page_to != null ? String(b.page_to) : ""));
      if (!pr) throw new Error("진도는 45 또는 30-45 처럼 적어 주세요");
      const old = must(await T("tt_book_logs").select("*").eq("print_id", c.x.id).eq("kind", "solved").eq("day", day).limit(1))[0];
      if (pr.empty) return drop(old);
      return put(old, { page_to: pr.to, pages: pr.pages, ...("note" in b ? { note: cleanNote(b.note) } : {}) });
    }
    if (kind === "graded") {
      const rg = parsePages(b.pages || "");
      if (!rg) throw new Error("채점한 쪽은 12-20, 25 처럼 적어 주세요");
      const round = b.round == null || b.round === "" ? null : Number(b.round);
      if (round !== null && !(Number.isInteger(round) && round >= 1 && round <= 9)) throw new Error("몇 차인지 골라 주세요");
      let q = T("tt_book_logs").select("*").eq("print_id", c.x.id).eq("kind", "graded").eq("day", day);
      q = round === null ? q.is("round", null) : q.eq("round", round);
      const old = must(await q.limit(1))[0];
      if (b.replace && !rg.length) return drop(old);          // 진도 적기에서 칸을 비움
      const pages = fmtPages(b.replace ? rg : mergeRanges([...(old ? parsePages(old.pages) || [] : []), ...rg]));
      return put(old, { round, pages, ...("note" in b ? { note: cleanNote(b.note) } : {}) });
    }
    if (kind === "solution") {
      const old = must(await T("tt_book_logs").select("*").eq("print_id", c.x.id).eq("kind", "solution").limit(1))[0];
      return put(old, { day, ...("note" in b ? { note: cleanNote(b.note) } : {}) });
    }
    throw new Error("무엇을 적을지 몰라요");
  } catch (e) { logErr(e); }
}
async function bookLogDelete(id) {
  try {
    const r = must(await T("tt_book_logs").select("*").eq("id", id).maybeSingle());
    if (!r) return { ok: true, events: [] };
    const { copies } = await bookCopies();
    const c = copies.find((y) => y.x.id === r.print_id) || { sid: r.student_id, x: { id: r.print_id, title: "" } };
    must(await T("tt_book_logs").delete().eq("id", r.id));
    return { ok: true, events: await bookLogEvent(c, r, null) };
  } catch (e) { logErr(e); }
}
// ── 재원 · 원비 (supabase/2026-11_tt_student_months.sql) — 학생 · 달마다 다님 · 휴원 · 그만둠 + 그달 원비. 매출 = 그달 다님 학생 원비 합
let monthTable = true;
const MONTH_SQL = "재원 · 원비 표가 DB에 아직 없어요 — supabase/2026-11_tt_student_months.sql 을 넣어야 적을 수 있어요";
const noMonthTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_student_months/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
async function monthRows(to = null, sid = null) {
  if (!monthTable) return [];
  try {
    const rows = await all(() => { let x = T("tt_student_months").select("*").order("month").order("id"); if (to) x = x.lte("month", to); if (sid) x = x.eq("student_id", sid); return x; });
    if (rows.length) perWeekCol = "per_week" in rows[0];          // 주당 횟수 칸이 있는지(원비표 SQL을 넣었는지)
    return rows;
  } catch (e) { if (noMonthTable(e)) { monthTable = false; return []; } throw e; }
}
const snapMonth = (r) => (r ? { id: r.id, month: r.month, status: r.status, fee: r.fee ?? null, per_week: r.per_week ?? null, note: r.note || "" } : null);
const sameMonth = (a, b) => !!a && !!b && a.month === b.month && a.status === b.status && (a.fee ?? null) === (b.fee ?? null) && (a.per_week ?? null) === (b.per_week ?? null) && (a.note || "") === (b.note || "");
// 주당 횟수 칸(supabase/2026-11_tt_fee_plans.sql)이 아직 없으면 그 칸 없이 쓴다
let perWeekCol = true;
const noPerWeek = (e) => /per_week/.test(String((e && e.message) || e || "")) && /column|schema cache|Could not find/i.test(String((e && e.message) || e || ""));
async function monthWrite(build) {
  const r = await build(perWeekCol);
  if (r.error && perWeekCol && noPerWeek(r.error)) { perWeekCol = false; return build(false); }
  return r;
}
// ── 원비표 (supabase/2026-11_tt_fee_plans.sql) — 언제부터 · 대상(학년 묶음) · 주당 횟수마다 월 원비. 학원 영업 정보라 이 표에만 둔다.
let feeTable = true;
const FEE_SQL = "원비표 표가 DB에 아직 없어요 — supabase/2026-11_tt_fee_plans.sql 을 넣어야 해요";
const noFeeTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_fee_plans/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
const FEE_F = ["start_month", "level", "grades", "per_week", "minutes", "fee", "note"];
const snapFee = (r) => (r ? { id: r.id, ...Object.fromEntries(FEE_F.map((k) => [k, r[k] ?? null])) } : null);
const sameFee = (a, b) => !!a && !!b && FEE_F.every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));
async function feePlans() {
  if (!feeTable) return [];
  try { return await all(() => T("tt_fee_plans").select("*").order("start_month").order("level").order("per_week")); }
  catch (e) { if (noFeeTable(e)) { feeTable = false; return []; } throw e; }
}
const GRADE_OK = /^(초[1-6]|중[1-3]|고[1-3])$/;
// 원비표 한 벌(그 달부터) 바꾸기 — 그 달 것을 모두 지우고 새로 넣음, 업무 기록 하나(여러 줄)로 되돌리기
async function feePlanSave(b) {
  if (!feeTable) throw new Error(FEE_SQL);
  const start = monthStart(b.start_month || "");
  if (!/^\d{4}-\d{2}-01$/.test(start)) throw new Error("언제부터인지 달을 골라 주세요");
  const rows = (b.rows || []).map((r) => ({
    level: String(r.level || "").trim().slice(0, 40), grades: [...new Set((r.grades || []).map((g) => String(g).trim()).filter((g) => GRADE_OK.test(g)))],
    per_week: Number(r.per_week), minutes: r.minutes === "" || r.minutes == null ? null : Number(r.minutes), fee: parseFee(r.fee), note: String(r.note || "").trim().slice(0, 200),
  }));
  for (const r of rows) {
    if (!r.level || !r.grades.length) throw new Error("대상 이름과 학년(초1 ~ 고3)을 적어 주세요");
    if (!Number.isInteger(r.per_week) || r.per_week < 1 || r.per_week > 7) throw new Error(`${r.level}: 주당 횟수는 1 ~ 7`);
    if (r.fee == null || Number.isNaN(r.fee) || r.fee > 100000000) throw new Error(`${r.level} 주${r.per_week}회: 원비는 300000 · 30만 처럼 적어 주세요`);
    if (r.minutes != null && !(Number.isInteger(r.minutes) && r.minutes >= 10 && r.minutes <= 600)) throw new Error(`${r.level}: 수업 길이(분)는 10 ~ 600`);
  }
  const key = (r) => `${r.level}|${r.per_week}`;
  if (new Set(rows.map(key)).size !== rows.length) throw new Error("같은 대상 · 같은 주당 횟수가 두 번 있어요");
  try {
    const old = must(await T("tt_fee_plans").select("*").eq("start_month", start));
    const out = [];
    for (const o of old) if (!rows.some((r) => key(r) === key(o))) { must(await T("tt_fee_plans").delete().eq("id", o.id)); out.push({ table: "tt_fee_plans", row_id: o.id, before: snapFee(o), after: null }); }
    for (const r of rows) {
      const o = old.find((x) => key(x) === key(r));
      const want = { start_month: start, ...r };
      if (o && sameFee(o, want)) continue;
      const saved = o ? must(await T("tt_fee_plans").update({ ...r, updated_at: nowIso() }).eq("id", o.id).select("*").single())
        : must(await T("tt_fee_plans").insert(want).select("*").single());
      out.push({ table: "tt_fee_plans", row_id: saved.id, before: snapFee(o || null), after: snapFee(saved) });
    }
    if (!out.length) return { ok: true, events: [] };
    const eid = await logRow("fee_plan", null, null, { table: "multi", rows: out, month: start, summary: { n: rows.length } });
    return { ok: true, events: eid ? [eid] : [] };
  } catch (e) { if (noFeeTable(e)) { feeTable = false; throw new Error(FEE_SQL); } throw e; }
}
const mflagOut = (f) => ({ status: f.status, fee: f.fee ?? null, flag: f.flag, quit: !!f.quit, last_month: f.last ? f.last.month : null, last_status: f.last ? f.last.status : null, last_fee: f.last ? f.last.fee ?? null : null });
// 재원으로 학생의 「다니는 중 · 쉬는 중」(active — 학생 고르기 칩 등에 쓰임)을 맞춘다: 이번 달까지의 마지막 기록이 다님이면 다니는 중
async function syncActive(sid) {
  const r = must(await T("tt_student_months").select("status").eq("student_id", sid).lte("month", monthStart(todayStr())).order("month", { ascending: false }).limit(1))[0];
  if (r) must(await T("tt_students").update({ active: r.status === "attend", updated_at: nowIso() }).eq("id", sid));
}
async function monthsView(m) {
  const cur = monthStart(/^\d{4}-\d{2}/.test(m || "") ? m : todayStr());
  const sts = must(await T("tt_students").select("id,name,grade,active").order("name"));
  const rows = await monthRows(cur);
  const prevM = addMonths(cur, -1);
  const students = sts.map((st) => {
    const row = rows.find((r) => r.student_id === st.id && r.month === cur) || null;
    const prev = rows.find((r) => r.student_id === st.id && r.month === prevM) || null;
    return { id: st.id, name: st.name, grade: st.grade || "", active: st.active !== false, row: snapMonth(row), prev: snapMonth(prev), ...mflagOut(monthFlag(st, rows, cur)) };
  });
  return { month: cur, this_month: monthStart(todayStr()), ok: monthTable, students, totals: monthTotals(rows, cur), plans: await feePlans(), fees_ok: feeTable, per_week_ok: perWeekCol,
    history: Array.from({ length: 12 }, (_, i) => monthTotals(rows, addMonths(cur, -i))) };
}
// 달 재원 · 원비 적기 — 바뀐 줄만. 상태를 비우면 그달 기록을 지움. 줄마다 업무 기록(되돌리기)
async function monthsSave(b) {
  if (!monthTable) throw new Error(MONTH_SQL);
  const cur = monthStart(b.month);
  if (!/^\d{4}-\d{2}-01$/.test(cur)) throw new Error("달을 골라 주세요");
  const sm = await studentsMap((b.rows || []).map((r) => Number(r.sid)));
  const plan = (b.rows || []).map((r) => {
    const st = sm.get(Number(r.sid));
    const fee = parseFee(r.fee);
    if (st && (Number.isNaN(fee) || (fee != null && fee > 100000000))) throw new Error(`${st.name}: 원비는 300000 · 30만 처럼 적어 주세요`);
    if (r.status && !["attend", "pause", "quit"].includes(r.status)) throw new Error("재원 상태를 골라 주세요");
    const pw = r.per_week === "" || r.per_week == null ? null : Number(r.per_week);
    if (st && pw !== null && !(Number.isInteger(pw) && pw >= 1 && pw <= 7)) throw new Error(`${st.name}: 주당 횟수는 1 ~ 7`);
    return { st, status: r.status || "", fee, per_week: "per_week" in r ? pw : undefined, note: "note" in r ? String(r.note || "").trim().slice(0, 300) : null };
  }).filter((r) => r.st);
  const thisM = monthStart(todayStr()), events = [];
  try {
    for (const r of plan) {
      const sid = r.st.id;
      const old = must(await T("tt_student_months").select("*").eq("student_id", sid).eq("month", cur).limit(1))[0] || null;
      if (old) perWeekCol = "per_week" in old;
      let saved = null;
      if (!r.status) { if (!old) continue; must(await T("tt_student_months").delete().eq("id", old.id)); }
      else {
        const row = { status: r.status, fee: r.fee, note: r.note ?? (old ? old.note : ""), per_week: !perWeekCol ? null : r.per_week !== undefined ? r.per_week : old ? old.per_week ?? null : null };
        if (old && sameMonth(old, { ...old, ...row })) continue;
        const strip = (x, withPw) => { const y = { ...x }; if (!withPw) delete y.per_week; return y; };
        saved = must(old ? await monthWrite((pw) => T("tt_student_months").update({ ...strip(row, pw), updated_at: nowIso() }).eq("id", old.id).select("*").single())
          : await monthWrite((pw) => T("tt_student_months").insert({ student_id: sid, month: cur, ...strip(row, pw) }).select("*").single()));
      }
      if (cur <= thisM) await syncActive(sid);
      const id = await logRow("student_month", sid, null, { table: "tt_student_months", row_id: (saved || old).id, name: r.st.name, month: cur, before: snapMonth(old), after: snapMonth(saved) });
      if (id) events.push(id);
    }
  } catch (e) { if (noMonthTable(e)) { monthTable = false; throw new Error(MONTH_SQL); } throw e; }
  return { ok: true, n: events.length, events };
}

// ── 결석부 (supabase/2026-11_tt_attendance.sql) — 학생 · 날마다 하나: 결석 확정 · 결석 예정 · 지각 · 지각 예정 · 조퇴 예정 · 연락 없음 + 사유.
//   당일 확인(왔음 · 안 옴 · 늦음). source = 누가 넣었나(강사 · 나중에 학부모 모드 종성에서 학부모)
let attTable = true;
const ATT_SQL = "결석부 표가 DB에 아직 없어요 — supabase/2026-11_tt_attendance.sql 을 넣어야 적을 수 있어요";
const noAttTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_attendance/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
const ATT_KINDS = ["absent", "absent_maybe", "late", "late_maybe", "early_maybe", "no_contact"];
const ATT_UNSURE = ["absent_maybe", "late_maybe", "early_maybe", "no_contact"];        // 당일에 확인해야 하는 것
const snapAtt = (r) => (r ? { id: r.id, day: r.day, kind: r.kind, reason: r.reason || "", checked: r.checked ?? null, source: r.source || "teacher" } : null);
const sameAtt = (a, b) => !!a && !!b && a.day === b.day && a.kind === b.kind && (a.reason || "") === (b.reason || "") && (a.checked ?? null) === (b.checked ?? null);
const addDays = (d, k) => new Date(Date.parse(d + "T00:00:00Z") + k * 86400000).toISOString().slice(0, 10);
async function attRows(from, to, sid = null) {
  if (!attTable) return [];
  try { return await all(() => { let x = T("tt_attendance").select("*").order("day").order("id"); if (from) x = x.gte("day", from); if (to) x = x.lte("day", to); if (sid) x = x.eq("student_id", sid); return x; }); }
  catch (e) { if (noAttTable(e)) { attTable = false; return []; } throw e; }
}
async function attOut(rows) {
  const sm = await studentsMap(rows.map((r) => r.student_id));
  return rows.map((r) => ({ ...snapAtt(r), sid: r.student_id, name: sm.get(r.student_id)?.name || "?", checked_at: r.checked_at || null }));
}
const attFail = (e) => { if (noAttTable(e)) { attTable = false; throw new Error(ATT_SQL); } throw e; };
// 결석부 적기 — 학생 · 날마다 하나(이미 있으면 종류 · 사유를 고침)
async function attPut(b) {
  if (!attTable) throw new Error(ATT_SQL);
  const sid = Number(b.sid), day = cleanDay(b.day || todayStr());
  if (!ATT_KINDS.includes(b.kind)) throw new Error("결석 · 지각 · 조퇴 중에서 골라 주세요");
  const st = (await studentsMap([sid])).get(sid);
  if (!st) throw new Error("학생을 골라 주세요");
  try {
    const old = must(await T("tt_attendance").select("*").eq("student_id", sid).eq("day", day).limit(1))[0] || null;
    const row = { kind: b.kind, reason: String(b.reason ?? (old ? old.reason : "")).trim().slice(0, 300) };
    if (old && sameAtt(old, { ...old, ...row })) return { ok: true, events: [] };
    const saved = old ? must(await T("tt_attendance").update({ ...row, updated_at: nowIso() }).eq("id", old.id).select("*").single())
      : must(await T("tt_attendance").insert({ student_id: sid, day, ...row }).select("*").single());
    const id = await logRow("attendance", sid, null, { table: "tt_attendance", row_id: saved.id, name: st.name, day, before: snapAtt(old), after: snapAtt(saved) });
    return { ok: true, events: id ? [id] : [] };
  } catch (e) { attFail(e); }
}
// 당일 확인 · 고치기 · 지우기
async function attEdit(id, b) {
  if (!attTable) throw new Error(ATT_SQL);
  try {
    const old = must(await T("tt_attendance").select("*").eq("id", id).maybeSingle());
    if (!old) throw new Error("그런 결석부 기록이 없어요");
    const st = (await studentsMap([old.student_id])).get(old.student_id);
    let saved = null;
    if (b.delete) must(await T("tt_attendance").delete().eq("id", id));
    else {
      const up = {};
      if ("check" in b) {
        if (b.check !== null && !["came", "absent", "late"].includes(b.check)) throw new Error("왔음 · 안 옴 · 늦음 중에서 골라 주세요");
        up.checked = b.check; up.checked_at = b.check ? nowIso() : null;
      }
      if ("kind" in b) { if (!ATT_KINDS.includes(b.kind)) throw new Error("결석 · 지각 · 조퇴 중에서 골라 주세요"); up.kind = b.kind; }
      if ("reason" in b) up.reason = String(b.reason || "").trim().slice(0, 300);
      if (sameAtt(old, { ...old, ...up })) return { ok: true, events: [] };
      saved = must(await T("tt_attendance").update({ ...up, updated_at: nowIso() }).eq("id", id).select("*").single());
    }
    const eid = await logRow("attendance", old.student_id, null, { table: "tt_attendance", row_id: id, name: st ? st.name : "", day: old.day, before: snapAtt(old), after: snapAtt(saved) });
    return { ok: true, events: eid ? [eid] : [] };
  } catch (e) { attFail(e); }
}
// 오늘 대시보드 — 그날 결석부 · 확인 안 한 지난 것 · 다가오는 7일 · 지난 30일 · 재원을 안 적은 학생 · 오래 채점하지 않은 교재
async function todayView(date) {
  const day = cleanDay(date || todayStr()), thisM = monthStart(todayStr());
  const out = await attOut(await attRows(addDays(day, -30), addDays(day, 7)));
  const sts = must(await T("tt_students").select("id,name,grade,active").order("name"));
  const mrows = await monthRows(thisM);
  const needMonth = monthTable ? sts.map((s) => ({ id: s.id, name: s.name, ...mflagOut(monthFlag(s, mrows, thisM)) })).filter((x) => x.flag) : [];
  let stale = [];
  try {
    stale = (await booksList()).flatMap((b) => b.students.filter((x) => x.active && (x.idle_days ?? 0) >= 14)
      .map((x) => ({ book: b.title, code: b.code, sid: x.sid, name: x.name, idle_days: x.idle_days, never_graded: x.never_graded, last_graded: x.last_graded, since: x.since })))
      .sort((a, b) => b.idle_days - a.idle_days);
  } catch { stale = []; }
  const qs = await anaRows("tt_questions", () => T("tt_questions").select("status,reason,reason_later"));
  return {
    date: day, today: todayStr(), ok: attTable, months_ok: monthTable, this_month: thisM,
    ask: { open: qs.filter((q) => q.status === "open").length, later: qs.filter((q) => q.status === "accepted" && q.reason_later && !q.reason).length },
    day_rows: out.filter((r) => r.day === day),
    unchecked: out.filter((r) => r.day < day && !r.checked && ATT_UNSURE.includes(r.kind)),
    upcoming: out.filter((r) => r.day > day),
    recent: out.filter((r) => r.day < day).reverse(),
    need_month: needMonth, stale_books: stale,
    students: sts.map((s) => ({ id: s.id, name: s.name, active: s.active !== false })),
  };
}

// ── 교재 분석 (supabase/2026-11_tt_book_analysis.sql) — 교재 문항(tt_book_items, 교재 자체에) · 채점 결과(tt_book_marks, 학생 교재에) · 물어볼 것(tt_questions)
//   분석은 채팅에서 Claude가 한다: 「분석 맡기기」 묶음(스캔본 + 가이드 + 지금까지 기록) → 결과 JSON → 「분석 결과 넣기」
let anaTable = true;
const ANA_SQL = "교재 분석 표가 DB에 아직 없어요 — supabase/2026-11_tt_book_analysis.sql 을 넣어야 해요";
const noAnaTable = (e) => { const t = String((e && e.message) || e || ""); return /tt_book_items|tt_book_marks|tt_questions|analyzed_at/.test(t) && /does not exist|schema cache|Could not find/i.test(t); };
const anaFail = (e) => { if (noAnaTable(e)) { anaTable = false; throw new Error(ANA_SQL); } throw e; };
const pick = (x, ks) => Object.fromEntries(ks.map((k) => [k, x[k] ?? null]));
const sameBy = (ks) => (a, b) => !!a && !!b && ks.every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));
const snapBy = (ks, fs) => (r) => (r ? { id: r.id, ...pick(r, ks), ...pick(r, fs) } : null);
const ITEM_F = ["page", "label", "answer", "answer_src", "topic", "crop"];
const MARK_F = ["round", "result", "unsolved", "mark", "answer", "graded_by", "day", "report_day", "scan_id", "note"];
const Q_K = ["student_id", "print_id", "item_id", "mark_id", "grading_id", "seq"];
const Q_F = ["kind", "detail", "status", "answer", "reason", "reason_later", "answered_at"];
const snapItem = snapBy(["print_id"], ITEM_F), snapMark = snapBy(["print_id", "student_id", "item_id"], MARK_F), snapQ = snapBy(Q_K, Q_F);
const QKIND = { o_but_wrong: "선생님 ○인데 틀림", red_note_o: "빨간 표시 · 메모 + ○", unsolved_mark: "안 푼 문제 표시", unsure_mark: "애매한 표시", late_grade: "늦은 채점" };
async function anaRows(t, build) {
  if (!anaTable) return [];
  try { return await all(build); } catch (e) { if (noAnaTable(e)) { anaTable = false; return []; } throw e; }
}
// 스캔본 「분석함」 때 — 칸이 아직 없으면(SQL 전) 빈 것
async function analyzedMap(gid) {
  const r = gid ? await anaRows("tt_scans", () => T("tt_scans").select("id,analyzed_at").eq("grading_id", gid)) : [];
  return new Map(r.map((x) => [x.id, x.analyzed_at || null]));
}
// 문항마다 지금 결과 = 가장 늦은 차. 포스트잇 = 지금 틀림(안 풀었지만 오답 포함)인 문항, 색은 그 차(1 노랑 · 2 주황 · 3 이상 빨강)
function itemState(marks) {
  const rs = marks.slice().sort((a, b) => a.round - b.round);
  const cur = rs.length ? rs[rs.length - 1] : null;
  return { rounds: rs.map((m) => ({ id: m.id, round: m.round, result: m.result, unsolved: !!m.unsolved, mark: m.mark || "", answer: m.answer || "", day: m.day, report_day: m.report_day, graded_by: m.graded_by, scan_id: m.scan_id, note: m.note || "" })),
    cur: cur ? { round: cur.round, result: cur.result, unsolved: !!cur.unsolved, taught: cur.result === "O" && cur.mark === "box" } : null, postit: cur && cur.result === "X" ? Math.min(cur.round, 3) : null };
}
// 학생 교재 하나의 문항 · 결과 · 물어볼 것
async function bookCopyItems(code) {
  const c = await bookCopyByCode(code);
  const [items, marks, qs, scans, am] = await Promise.all([
    anaRows("tt_book_items", () => T("tt_book_items").select("*").eq("print_id", c.master.id).order("page").order("id")),
    anaRows("tt_book_marks", () => T("tt_book_marks").select("*").eq("print_id", c.x.id).order("id")),
    anaRows("tt_questions", () => T("tt_questions").select("*").eq("print_id", c.x.id).order("id")),
    c.g ? scanList(c.g.id) : [], analyzedMap(c.g ? c.g.id : null)]);
  const out = items.map((it) => ({ id: it.id, page: it.page, label: it.label, answer: it.answer || "", answer_src: it.answer_src || "", topic: it.topic || "", crop: it.crop || null,
    ...itemState(marks.filter((m) => m.item_id === it.id)) })).filter((it) => it.rounds.length);
  return { ok: anaTable, copy: c.x.code, master: c.master.code, title: c.x.title, student: { id: c.sid, name: c.st.name }, gid: c.g ? c.g.id : null,
    items: out, n_postits: out.filter((x) => x.postit).length, n_taught: out.filter((x) => x.cur && x.cur.taught).length, scans: scans.map((x) => ({ id: x.id, name: x.name, round: x.round, kind: x.kind, pages: x.pages, created_at: x.created_at, analyzed_at: am.get(x.id) || null })),
    questions: qs.filter((q) => q.status === "open" || (q.status === "accepted" && q.reason_later && !q.reason)).map((q) => ({ id: q.id, kind: q.kind, status: q.status, item_id: q.item_id })) };
}
// 「분석 맡기기」 묶음에 넣을 지금까지 기록
async function bookPackData(code, all = false) {
  const c = await bookCopyByCode(code);
  const [items, marks, logs, scans, am] = await Promise.all([
    anaRows("tt_book_items", () => T("tt_book_items").select("*").eq("print_id", c.master.id).order("page").order("id")),
    anaRows("tt_book_marks", () => T("tt_book_marks").select("*").eq("print_id", c.x.id).order("id")),
    bookLogs([c.x.id]), c.g ? scanList(c.g.id) : [], analyzedMap(c.g ? c.g.id : null)]);
  scans.forEach((x) => { x.analyzed_at = am.get(x.id) || null; });
  const pick2 = scans.filter((x) => all || !x.analyzed_at);
  const b = bookOf(c.master);
  return {
    c, scans: pick2,
    context: {
      kind: "ashrain.book.context", version: 1, made: nowIso(), today: todayStr(), copy: c.x.code,
      book: { title: c.x.title, publisher: b.publisher || "", grade: b.grade || "", master: c.master.code },
      student: { name: c.st.name, grade: c.st.grade || "" },
      items: items.map((it) => ({ page: it.page, label: it.label, answer: it.answer || "", answer_src: it.answer_src || "", topic: it.topic || "" })),
      history: items.map((it) => ({ page: it.page, label: it.label, rounds: marks.filter((m) => m.item_id === it.id).sort((a, x) => a.round - x.round)
        .map((m) => ({ round: m.round, result: m.result, unsolved: !!m.unsolved, mark: m.mark || "", day: m.day, graded_by: m.graded_by })) })).filter((h) => h.rounds.length),
      progress: logs.filter((l) => l.kind === "solved").map((l) => ({ day: l.day, page_to: l.page_to, pages: l.pages || "" })),
      graded: logs.filter((l) => l.kind === "graded").map((l) => ({ day: l.day, round: l.round, pages: l.pages || "" })),
      scans: pick2.map((x, i) => ({ file: `스캔본/${String(i + 1).padStart(2, "0")}_${x.round ? x.round + "차" : "차수모름"}${(/\.[A-Za-z0-9]{1,5}$/.exec(x.name) || [x.kind === "pdf" ? ".pdf" : ".jpg"])[0].toLowerCase()}`,
        scan_id: x.id, round: x.round ?? null, uploaded: localDay(x.created_at), pages: x.pages || 1, analyzed: !!x.analyzed_at })),
    },
  };
}
// 분석 결과 읽기 — 코드 블록 · 앞뒤 글이 섞여 있어도 JSON 한 덩어리를 찾는다
function parseResult(text) {
  const t = String(text || "").replace(/^﻿/, "").trim();
  let o = null;
  try { o = JSON.parse(t); } catch {
    const m = /```(?:json)?\s*([\s\S]*?)```/.exec(t) || /(\{[\s\S]*\})/.exec(t);
    if (m) { try { o = JSON.parse(m[1]); } catch { o = null; } }
  }
  if (!o || o.kind !== "ashrain.book.result") throw new Error("분석 결과 파일(ashrain.book.result)을 읽지 못했어요");
  return o;
}
const ROUND_OK = (r) => Number.isInteger(r) && r >= 1 && r <= 9;
const cleanLabel = (s) => String(s ?? "").trim().slice(0, 40);
// 분석 결과 넣기 — dry 면 무엇이 바뀌는지만. 넣으면 문항 · 결과 · 물어볼 것을 한 업무 기록(여러 줄)으로 남기고, 채점한 날은 교재 기록에 더한다
async function bookImport(b) {
  if (!anaTable) throw new Error(ANA_SQL);
  const o = parseResult(b.text);
  const c = await bookCopyByCode(o.copy || b.code || "");
  const today = todayStr();
  try {
    const items = await anaRows("tt_book_items", () => T("tt_book_items").select("*").eq("print_id", c.master.id));
    const marks = await anaRows("tt_book_marks", () => T("tt_book_marks").select("*").eq("print_id", c.x.id));
    const key = (pg, lb) => `${pg}|${cleanLabel(lb)}`;
    const im = new Map(items.map((it) => [key(it.page, it.label), it]));
    const scanIds = new Set(c.g ? (await scanList(c.g.id)).map((x) => x.id) : []);
    const bad = [];
    // 1) 문항
    const itemPlan = new Map();
    const wantItem = (pg, lb) => {
      const k = key(pg, lb);
      if (!itemPlan.has(k)) itemPlan.set(k, { page: pg, label: cleanLabel(lb), old: im.get(k) || null, set: {} });
      return itemPlan.get(k);
    };
    for (const it of o.items || []) {
      const pg = Number(it.page), lb = cleanLabel(it.label);
      if (!Number.isInteger(pg) || pg < 0 || pg > 9999 || !lb) { bad.push(`문항 ${it.page}쪽 ${it.label}`); continue; }
      const p = wantItem(pg, lb);
      const ans = String(it.answer ?? "").trim().slice(0, 300), src = ["claude", "teacher", "book"].includes(it.answer_src) ? it.answer_src : ans ? "claude" : "";
      if (ans && (!p.old || !p.old.answer || (p.old.answer_src !== "teacher" && p.old.answer !== ans))) { p.set.answer = ans; p.set.answer_src = src; }
      if (it.topic && (!p.old || !p.old.topic)) p.set.topic = String(it.topic).trim().slice(0, 100);
      if (it.crop && it.crop.scan_id && Array.isArray(it.crop.box) && it.crop.box.length === 4 && (!p.old || !p.old.crop)) p.set.crop = { scan_id: Number(it.crop.scan_id), page_index: Number(it.crop.page_index) || 0, box: it.crop.box.map((v) => Math.max(0, Math.min(1, Number(v) || 0))) };
    }
    // 2) 채점 결과
    const markPlan = [];
    for (const m of o.marks || []) {
      const pg = Number(m.page), lb = cleanLabel(m.label), rd = Number(m.round);
      if (!Number.isInteger(pg) || !lb || !ROUND_OK(rd) || !["O", "X", "U"].includes(m.result)) { bad.push(`결과 ${m.page}쪽 ${m.label} ${m.round}차`); continue; }
      const day = /^\d{4}-\d{2}-\d{2}$/.test(m.day || "") ? m.day : today;
      const row = { round: rd, result: m.result, unsolved: !!m.unsolved && m.result === "X", mark: String(m.mark || "").slice(0, 20), answer: String(m.answer ?? "").slice(0, 300),
        graded_by: m.graded_by === "claude" ? "claude" : "teacher", day, scan_id: scanIds.has(Number(m.scan_id)) ? Number(m.scan_id) : null, note: String(m.note || "").slice(0, 300) };
      const p = wantItem(pg, lb);
      const old = p.old ? marks.find((x) => x.item_id === p.old.id && x.round === rd) || null : null;
      markPlan.push({ p, row, old });
    }
    // 3) 물어볼 것
    const qPlan = [];
    for (const q of o.checks || []) {
      if (!QKIND[q.kind] || q.kind === "late_grade") { bad.push(`확인할 것 ${q.kind}`); continue; }
      const pg = Number(q.page), lb = cleanLabel(q.label);
      if (!Number.isInteger(pg) || !lb) { bad.push(`확인할 것 ${q.page}쪽 ${q.label}`); continue; }
      qPlan.push({ p: wantItem(pg, lb), q });
    }
    const nNewItems = [...itemPlan.values()].filter((p) => !p.old).length;
    const markChanged = markPlan.filter((x) => !x.old || !sameBy(MARK_F)(x.old, { ...x.old, ...x.row, report_day: x.old.report_day }));
    const summary = { items_new: nNewItems, items_changed: [...itemPlan.values()].filter((p) => p.old && Object.keys(p.set).length).length,
      marks_new: markChanged.filter((x) => !x.old).length, marks_changed: markChanged.filter((x) => x.old).length, marks_same: markPlan.length - markChanged.length,
      checks: qPlan.length, postits_after: null, scans: (o.analyzed_scans || []).filter((id) => scanIds.has(Number(id))).length, graded_days: (o.graded_days || []).length, skipped: bad };
    if (b.dry) return { ok: true, dry: true, copy: c.x.code, title: c.x.title, student: c.st.name, summary };
    // 넣기
    const rows = [];
    for (const p of itemPlan.values()) {
      if (!p.old) {
        const saved = must(await T("tt_book_items").insert({ print_id: c.master.id, page: p.page, label: p.label, ...p.set }).select("*").single());
        p.id = saved.id; rows.push({ table: "tt_book_items", row_id: saved.id, before: null, after: snapItem(saved) });
      } else {
        p.id = p.old.id;
        if (Object.keys(p.set).length) {
          const saved = must(await T("tt_book_items").update({ ...p.set, updated_at: nowIso() }).eq("id", p.old.id).select("*").single());
          rows.push({ table: "tt_book_items", row_id: saved.id, before: snapItem(p.old), after: snapItem(saved) });
        }
      }
    }
    const markIds = new Map();
    for (const x of markPlan) {
      if (x.old && !markChanged.includes(x)) { markIds.set(`${x.p.id}|${x.row.round}`, x.old.id); continue; }
      const saved = x.old ? must(await T("tt_book_marks").update({ ...x.row, updated_at: nowIso() }).eq("id", x.old.id).select("*").single())
        : must(await T("tt_book_marks").insert({ print_id: c.x.id, student_id: c.sid, item_id: x.p.id, ...x.row }).select("*").single());
      markIds.set(`${x.p.id}|${x.row.round}`, saved.id);
      rows.push({ table: "tt_book_marks", row_id: saved.id, before: snapMark(x.old), after: snapMark(saved) });
    }
    for (const { p, q } of qPlan) {
      const rd = ROUND_OK(Number(q.round)) ? Number(q.round) : null;
      const detail = { page: p.page, label: p.label, round: rd, why: String(q.why || "").slice(0, 500), student_answer: String(q.student_answer ?? "").slice(0, 200),
        correct_answer: String(q.correct_answer ?? "").slice(0, 200), candidates: Array.isArray(q.candidates) ? q.candidates.slice(0, 4) : undefined, scan_id: q.scan_id ?? null, title: c.x.title };
      const saved = must(await T("tt_questions").insert({ kind: q.kind, student_id: c.sid, print_id: c.x.id, item_id: p.id, mark_id: rd ? markIds.get(`${p.id}|${rd}`) || null : null, detail }).select("*").single());
      rows.push({ table: "tt_questions", row_id: saved.id, before: null, after: snapQ(saved) });
    }
    const analyzed = (o.analyzed_scans || []).map(Number).filter((id) => scanIds.has(id));
    if (analyzed.length) must(await T("tt_scans").update({ analyzed_at: nowIso() }).in("id", analyzed));
    const events = [];
    const eid = await logRow("book_import", c.sid, c.x.id, { table: "multi", rows, title: c.x.title, summary: { ...summary, skipped: bad.length } });
    if (eid) events.push(eid);
    for (const g of o.graded_days || []) {                // 채점한 날 → 교재 기록
      if (!/^\d{4}-\d{2}-\d{2}$/.test(g.day || "")) continue;
      try { events.push(...(await bookLogPut(c, { kind: "graded", day: g.day, round: ROUND_OK(Number(g.round)) ? Number(g.round) : null, pages: String(g.pages || "") })).events); } catch { /* 쪽을 못 읽으면 건너뜀 */ }
    }
    return { ok: true, copy: c.x.code, master: c.master.code, summary, events };
  } catch (e) { anaFail(e); }
}
// 포스트잇 문항 바로 매기기 — 다음 차(또는 고른 차)를 오늘 날짜 · 선생님 채점으로
async function bookMarkSet(b) {
  if (!anaTable) throw new Error(ANA_SQL);
  const c = await bookCopyByCode(b.copy);
  try {
    const it = must(await T("tt_book_items").select("*").eq("id", Number(b.item_id)).eq("print_id", c.master.id).maybeSingle());
    if (!it) throw new Error("그런 문항이 없어요");
    const rd = Number(b.round);
    if (!ROUND_OK(rd) || !["O", "X", "U", "T"].includes(b.result)) throw new Error("몇 차 · 결과를 골라 주세요");
    const old = must(await T("tt_book_marks").select("*").eq("print_id", c.x.id).eq("item_id", it.id).eq("round", rd).maybeSingle());
    // T = 풀어 줌(맞음 + 표시 box). 다른 결과로 바꾸면 box 표시는 뗌
    const mk = b.result === "T" ? "box" : old && old.mark !== "box" ? old.mark : "";
    const row = { result: b.result === "T" ? "O" : b.result, unsolved: !!b.unsolved && b.result === "X", graded_by: "teacher", day: cleanDay(b.day || todayStr()), mark: mk, note: old ? old.note : "" };
    if (old && sameBy(MARK_F)(old, { ...old, ...row })) return { ok: true, events: [] };
    const saved = old ? must(await T("tt_book_marks").update({ ...row, updated_at: nowIso() }).eq("id", old.id).select("*").single())
      : must(await T("tt_book_marks").insert({ print_id: c.x.id, student_id: c.sid, item_id: it.id, round: rd, ...row }).select("*").single());
    const eid = await logRow("book_mark", c.sid, c.x.id, { table: "tt_book_marks", row_id: saved.id, title: c.x.title, page: it.page, label: it.label, before: snapMark(old), after: snapMark(saved) });
    return { ok: true, events: eid ? [eid] : [] };
  } catch (e) { anaFail(e); }
}
// 물어볼 것 목록 — 열린 것 · 이유를 나중에 적기로 한 것 · 모은 이유
async function questionsView() {
  const qs = await anaRows("tt_questions", () => T("tt_questions").select("*").order("id", { ascending: false }).limit(1000));
  const sm = await studentsMap(qs.map((q) => q.student_id));
  const pids = [...new Set(qs.map((q) => q.print_id).filter(Boolean))], iids = [...new Set(qs.map((q) => q.item_id).filter(Boolean))], mids = [...new Set(qs.map((q) => q.mark_id).filter(Boolean))];
  const [ps, its, ms] = await Promise.all([
    pids.length ? must(await T("tt_prints").select("id,code,title,options").in("id", pids)) : [],
    iids.length ? anaRows("tt_book_items", () => T("tt_book_items").select("*").in("id", iids)) : [],
    mids.length ? anaRows("tt_book_marks", () => T("tt_book_marks").select("*").in("id", mids)) : []]);
  const pm = new Map(ps.map((x) => [x.id, x])), itm = new Map(its.map((x) => [x.id, x])), mm = new Map(ms.map((x) => [x.id, x]));
  const out = qs.map((q) => {
    const p = pm.get(q.print_id), it = itm.get(q.item_id), mk = mm.get(q.mark_id), bk = bookOf(p);
    return { id: q.id, kind: q.kind, kind_ko: QKIND[q.kind], status: q.status, detail: q.detail || {}, answer: q.answer, reason: q.reason || "", reason_later: !!q.reason_later,
      created_at: q.created_at, answered_at: q.answered_at, sid: q.student_id, name: sm.get(q.student_id)?.name || "?",
      copy: p ? p.code : null, master: bk ? bk.master_code || "" : "", title: p ? p.title : "",
      item: it ? { id: it.id, page: it.page, label: it.label, answer: it.answer || "", crop: it.crop || null } : null,
      mark: mk ? { id: mk.id, round: mk.round, result: mk.result, unsolved: !!mk.unsolved, mark: mk.mark || "", answer: mk.answer || "", day: mk.day } : null };
  });
  return { ok: anaTable, open: out.filter((q) => q.status === "open"), later: out.filter((q) => q.status === "accepted" && q.reason_later && !q.reason),
    reasons: out.filter((q) => q.status === "accepted" && q.reason), done: out.filter((q) => q.status !== "open").slice(0, 100) };
}
// 물어볼 것에 답하기 — fix(내 실수: 틀림으로) · accept(맞다고 인정 + 이유 · 나중에) · reason(이유만 적기) · set(결과 고르기: O · X · U · T 풀어 줌 · wrong_unsolved) · dismiss
async function questionAnswer(id, b) {
  if (!anaTable) throw new Error(ANA_SQL);
  try {
    const q = must(await T("tt_questions").select("*").eq("id", id).maybeSingle());
    if (!q) throw new Error("그런 물어볼 것이 없어요");
    const rows = [];
    const setMark = async (patch) => {
      if (!q.mark_id) return;
      const old = must(await T("tt_book_marks").select("*").eq("id", q.mark_id).maybeSingle());
      if (!old || sameBy(MARK_F)(old, { ...old, ...patch })) return;
      const saved = must(await T("tt_book_marks").update({ ...patch, updated_at: nowIso() }).eq("id", old.id).select("*").single());
      rows.push({ table: "tt_book_marks", row_id: saved.id, before: snapMark(old), after: snapMark(saved) });
    };
    const up = { updated_at: nowIso() };
    const reason = String(b.reason || "").trim().slice(0, 1000);
    if (b.action === "fix") { await setMark({ result: "X", unsolved: false, note: "선생님 실수로 고침" }); Object.assign(up, { status: "fixed", answer: { action: "fix" }, answered_at: nowIso() }); }
    else if (b.action === "accept") Object.assign(up, { status: "accepted", answer: { action: "accept" }, reason, reason_later: !reason, answered_at: nowIso() });
    else if (b.action === "reason") { if (!reason) throw new Error("이유를 적어 주세요"); Object.assign(up, { reason, reason_later: false }); }
    else if (b.action === "set") {
      const v = b.result;
      if (!["O", "X", "U", "T", "wrong_unsolved"].includes(v)) throw new Error("결과를 골라 주세요");
      await setMark(v === "wrong_unsolved" ? { result: "X", unsolved: true } : v === "T" ? { result: "O", unsolved: false, mark: "box" } : { result: v, unsolved: false });
      Object.assign(up, { status: "answered", answer: { action: "set", result: v }, answered_at: nowIso() });
    } else if (b.action === "dismiss") Object.assign(up, { status: "dismissed", answer: { action: "dismiss" }, answered_at: nowIso() });
    else throw new Error("무엇을 할지 몰라요");
    const saved = must(await T("tt_questions").update(up).eq("id", q.id).select("*").single());
    rows.push({ table: "tt_questions", row_id: saved.id, before: snapQ(q), after: snapQ(saved) });
    const eid = await logRow("question", q.student_id, q.print_id, { table: "multi", rows, title: (q.detail || {}).title || "", kind: q.kind,
      summary: { action: b.action, page: (q.detail || {}).page, label: (q.detail || {}).label } });
    return { ok: true, events: eid ? [eid] : [] };
  } catch (e) { anaFail(e); }
}

// ── 되돌리기 — 지금 모습이 그 기록의 「후」와 같을 때만 「전」으로 돌린다(그 뒤에 또 바뀌었으면 막음). 되돌릴 수 있는 표:
const UNDO = {
  tt_book_logs: {
    fields: (x) => ({ day: x.day, page_to: x.page_to ?? null, pages: x.pages || "", round: x.round ?? null, note: x.note || "" }),
    keys: (ev, x) => ({ print_id: ev.print_id, student_id: ev.student_id, kind: x.kind }), same: sameLog, snap: snapLog, missing: noLogTable, sql: LOG_SQL, where: "교재 화면",
  },
  tt_student_months: {
    fields: (x) => ({ month: x.month, status: x.status, fee: x.fee ?? null, note: x.note || "", ...(perWeekCol ? { per_week: x.per_week ?? null } : {}) }),
    keys: (ev) => ({ student_id: ev.student_id }), same: sameMonth, snap: snapMonth, missing: noMonthTable, sql: MONTH_SQL, where: "재원 · 원비 화면",
    after: (ev) => syncActive(ev.student_id),
  },
  tt_attendance: {
    fields: (x) => ({ day: x.day, kind: x.kind, reason: x.reason || "", checked: x.checked ?? null, checked_at: x.checked ? nowIso() : null, source: x.source || "teacher" }),
    keys: (ev) => ({ student_id: ev.student_id }), same: sameAtt, snap: snapAtt, missing: noAttTable, sql: ATT_SQL, where: "오늘 화면",
  },
  tt_fee_plans: { fields: (x) => pick(x, FEE_F), keys: () => ({}), same: sameFee, snap: snapFee, missing: noFeeTable, sql: FEE_SQL, where: "원비표" },
  tt_book_items: { fields: (x) => pick(x, ITEM_F), keys: (ev, x) => ({ print_id: x.print_id }), same: sameBy(ITEM_F), snap: snapItem, missing: noAnaTable, sql: ANA_SQL, where: "교재 문항 화면" },
  tt_book_marks: { fields: (x) => pick(x, MARK_F), keys: (ev, x) => pick(x, ["print_id", "student_id", "item_id"]), same: sameBy(MARK_F), snap: snapMark, missing: noAnaTable, sql: ANA_SQL, where: "교재 문항 화면" },
  tt_questions: { fields: (x) => pick(x, Q_F), keys: (ev, x) => pick(x, Q_K), same: sameBy(Q_F), snap: snapQ, missing: noAnaTable, sql: ANA_SQL, where: "물어볼 것 화면" },
  tt_round_months: { fields: (x) => ({ month: x.month }), keys: (ev, x) => ({ grading_id: x.grading_id, round: x.round }), same: sameRM, snap: snapRM, missing: noRMTable, sql: RM_SQL, where: "채점 데이터 정리" },
};
// 한 줄 되돌리기 — 지금 모습이 그 줄의 「후」와 같은지 본 뒤 「전」으로 돌린다
async function undoCheck(r) {
  const U = UNDO[r.table];
  const cur = r.row_id ? must(await T(r.table).select("*").eq("id", r.row_id).maybeSingle()) : null;
  return { U, cur, ok: r.after ? U.same(cur, r.after) : !cur };
}
async function undoApply(r, ev, cur) {
  const U = UNDO[r.table];
  let restored = null;
  if (!r.before) { if (cur) must(await T(r.table).delete().eq("id", cur.id)); }
  else if (!r.after) {
    const x = await T(r.table).insert({ ...U.keys(ev, r.before), ...U.fields(r.before) }).select("*").single();
    if (x.error && /duplicate|unique/i.test(x.error.message || "")) throw new Error(`같은 기록이 이미 있어서 되돌릴 수 없어요 — ${U.where}에서 고쳐 주세요`);
    restored = must(x);
  } else restored = must(await T(r.table).update({ ...U.fields(r.before), updated_at: nowIso() }).eq("id", cur.id).select("*").single());
  if (U.after) await U.after(ev, restored);
  return { table: r.table, row_id: (restored || cur) ? (restored || cur).id : r.row_id, before: U.snap(cur), after: U.snap(restored) };
}
// 기록 하나(한 줄 또는 여러 줄 = table "multi") 되돌리기 — 여러 줄은 모두 되돌릴 수 있을 때만
async function undoEvent(id) {
  const ev = must(await T("tt_events").select("*").eq("id", id).maybeSingle());
  if (!ev) throw new Error("그런 기록이 없어요");
  const d = ev.detail || {};
  if (d.undone_by) throw new Error("이미 되돌린 기록이에요");
  if (ev.kind === "grading_pass") {               // 넘어가기 되돌리기 — DB 함수가 넘기기 전 상태로(그 뒤 다시 열었으면 안 됨)
    const r = await passFn(() => rpc("tt_unpass_grading", { p_event: ev.id }));
    return r && r.event;
  }
  if (ev.kind === "item_unpass" && !d.undo_of) return repassEvent(ev);      // 넘어감 풀기 되돌리기 — 다시 넘어감으로
  const rows = d.table === "multi" ? d.rows || [] : [{ table: d.table, row_id: d.row_id, before: d.before, after: d.after }];
  if (!rows.length || rows.some((r) => !UNDO[r.table])) throw new Error("이 기록은 되돌릴 수 없어요");
  try {
    const plan = [];
    for (const r of [...rows].reverse()) {              // 나중에 바뀐 줄부터
      const c = await undoCheck(r);
      if (!c.ok) throw new Error(`그 뒤에 또 바뀌어서 되돌릴 수 없어요 — ${c.U.where}에서 고쳐 주세요`);
      plan.push([r, c.cur]);
    }
    const out = [];
    for (const [r, cur] of plan) out.push(await undoApply(r, ev, cur));
    const keep = Object.fromEntries(["title", "name", "kind", "month", "day", "summary"].filter((k) => k in d).map((k) => [k, d[k]]));
    const nd = d.table === "multi" ? { ...keep, table: "multi", rows: out.reverse(), undo_of: ev.id } : { ...keep, ...out[0], undo_of: ev.id };
    const nid = await logRow(ev.kind, ev.student_id, ev.print_id, nd);
    must(await T("tt_events").update({ detail: { ...d, undone_by: nid || -1, undone_at: nowIso() } }).eq("id", ev.id));
    return nid;
  } catch (e) {
    const U = rows.map((r) => UNDO[r.table]).find((u) => u.missing(e));
    if (U) throw new Error(U.sql);
    throw e;
  }
}
// 넘어감 풀기(문항) — 지금 결과가 넘어감인 문항의 그 넘어감 기록을 지운다. 돌려주는 것: 채점 화면 정보 + unpass {event, seqs}
async function unpassItems(gid, seqsIn) {
  const seqs = [...new Set((seqsIn || []).map(Number).filter(Number.isInteger))];
  if (!seqs.length) throw new Error("넘어감을 풀 문항을 골라 주세요");
  const g = must(await T("tt_gradings").select("id,status,print_id,student_id").eq("id", gid).maybeSingle());
  if (!g) throw new Error("채점 기록이 없어요 (지웠을 수 있어요)");
  const ms = must(await T("tt_marks").select("id,seq,session_no,result").eq("grading_id", gid).in("seq", seqs).order("id"));
  const lastBy = new Map();
  for (const x of ms) lastBy.set(x.seq, x);
  const rows = [...lastBy.values()].filter((x) => x.result === "P").sort((a, b) => a.seq - b.seq);
  if (!rows.length) throw new Error("넘어감인 문항이 아니에요 — 그 뒤에 매겼을 수 있어요");
  must(await T("tt_marks").delete().in("id", rows.map((x) => x.id)));
  let st = g.status;
  if (st === "done" && (await rpc("tt_blank_count", { p_grading: gid })) > 0) {
    st = "paused_ungraded";
    must(await T("tt_gradings").update({ status: st, updated_at: nowIso() }).eq("id", gid));
  }
  const ev = await logRow("item_unpass", g.student_id, g.print_id, { grading: gid, n: rows.length, seqs: rows.map((x) => x.seq),
    rows: rows.map((x) => ({ seq: x.seq, session_no: x.session_no, id: x.id })), was: g.status, status: st });
  return { ...(await gradingDetail(gid)), unpass: { event: ev, seqs: rows.map((x) => x.seq), status: st } };
}
// 넘어감 풀기 되돌리기 — 푼 뒤 그 문항에 아무것도 매기지 않았을 때만 다시 넘어감으로
async function repassEvent(ev) {
  const d = ev.detail || {};
  const gid = Number(d.grading);
  const g = must(await T("tt_gradings").select("id,status,print_id,student_id").eq("id", gid).maybeSingle());
  if (!g) throw new Error("그 채점 기록이 지워져서 되돌릴 수 없어요");
  const rows = (d.rows || []).filter((r) => Number.isInteger(r.seq) && Number.isInteger(r.session_no));
  if (!rows.length) throw new Error("이 기록은 되돌릴 수 없어요");
  const pid = new Map(rows.map((r) => [r.seq, r.id || 0]));
  const after = must(await T("tt_marks").select("id,seq").eq("grading_id", gid).in("seq", rows.map((r) => r.seq)).gt("id", Math.min(...pid.values())));
  const busy = new Set(after.filter((x) => x.id > pid.get(x.seq)).map((x) => x.seq));
  if (busy.size) throw new Error("넘어감을 푼 뒤에 매긴 문항이 있어서 되돌릴 수 없어요 — 채점 화면에서 고쳐 주세요");
  const sess = new Set(must(await T("tt_sessions").select("no").eq("grading_id", gid)).map((x) => x.no));
  if (rows.some((r) => !sess.has(r.session_no))) throw new Error("그 회차가 지워져서 되돌릴 수 없어요");
  must(await T("tt_marks").insert(rows.map((r) => ({ grading_id: gid, session_no: r.session_no, seq: r.seq, result: "P" }))));
  let st = g.status;
  if (d.was === "done" && st === "paused_ungraded" && (await rpc("tt_blank_count", { p_grading: gid })) === 0) {
    st = "done";
    must(await T("tt_gradings").update({ status: st, updated_at: nowIso() }).eq("id", gid));
  }
  const nid = await logRow("item_unpass", ev.student_id, ev.print_id, { grading: gid, n: rows.length, seqs: rows.map((r) => r.seq), undo_of: ev.id, status: st });
  must(await T("tt_events").update({ detail: { ...d, undone_by: nid || -1, undone_at: nowIso() } }).eq("id", ev.id));
  return nid;
}
async function undoEvents(ids) {
  const list = [...new Set((ids || []).map(Number).filter(Boolean))].sort((a, b) => b - a);       // 나중 것부터
  if (!list.length) throw new Error("되돌릴 기록을 골라 주세요");
  const done = [];
  for (const id of list) done.push(await undoEvent(id));
  return { ok: true, n: done.length, events: done.filter(Boolean) };
}
// 수업 끝 진도 적기 — 그날 학생 × 교재 (다니는 학생만)
async function bookDay(date) {
  const day = cleanDay(date || todayStr());
  const { copies } = await bookCopies();
  const sel = copies.filter((c) => c.st.active !== false);
  const logs = await bookLogs(sel.map((c) => c.x.id));
  const by = new Map();
  for (const c of sel) {
    const mine = logs.filter((l) => l.print_id === c.x.id).sort(byDay);
    const prev = mine.filter((l) => l.kind === "solved" && l.day < day).pop() || null;
    const cur = mine.find((l) => l.kind === "solved" && l.day === day) || null;
    const gr = mine.filter((l) => l.kind === "graded" && l.day === day);
    if (!by.has(c.sid)) by.set(c.sid, { sid: c.sid, name: c.st.name, grade: c.st.grade || "", books: [] });
    by.get(c.sid).books.push({ code: c.x.code, title: c.x.title, master_code: c.master.code, publisher: bookOf(c.master).publisher || "",
      prev: prev ? { day: prev.day, page_to: prev.page_to } : null,
      today: cur ? { page_to: cur.page_to, pages: cur.pages || "" } : null,
      graded: gr.map((l) => ({ round: l.round, pages: l.pages || "" })) });
  }
  const students = [...by.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  students.forEach((x) => x.books.sort((a, b) => a.title.localeCompare(b.title, "ko")));
  return { date: day, logs_ok: bookLogTable, students };
}
async function bookDaySave(b) {
  if (!bookLogTable) throw new Error(LOG_SQL);
  const day = cleanDay(b.date);
  const { copies } = await bookCopies();
  const rows = (b.rows || []).map((r) => ({ ...r, c: copies.find((y) => y.x.code === normCode(r.code)) })).filter((r) => r.c);
  const bad = rows.filter((r) => ("progress" in r && !parseProgress(r.progress)) || ("graded" in r && !parsePages(r.graded)));
  if (bad.length) throw new Error(`알아볼 수 없는 칸이 ${bad.length}개 있어요 — 진도는 45 또는 30-45, 채점한 쪽은 12-20, 25 처럼`);
  const events = [];
  for (const r of rows) {
    if ("progress" in r) events.push(...(await bookLogPut(r.c, { kind: "solved", day, progress: r.progress })).events);
    if ("graded" in r) events.push(...(await bookLogPut(r.c, { kind: "graded", day, pages: r.graded, round: r.round ?? 1, replace: true })).events);
  }
  return { ok: true, n: rows.length, events };
}
// 교재 기록 데이터(학생별) — JSON · CSV 받기, 학생 학습 기록 JSON
async function booksData(sid = null) {
  const { copies } = await bookCopies();
  const sel = copies.filter((c) => !sid || c.sid === sid);
  const [logs, scans] = await Promise.all([bookLogs(sel.map((c) => c.x.id)), bookScans(sel.map((c) => c.g?.id).filter(Boolean))]);
  const today = todayStr();
  const by = new Map();
  for (const c of sel) {
    const st = bookState(c, logs, scans, today), mine = logs.filter((l) => l.print_id === c.x.id).sort(byDay), b = bookOf(c.master);
    if (!by.has(c.sid)) by.set(c.sid, { student: c.st.name, grade: c.st.grade || "", active: c.st.active !== false, books: [] });
    by.get(c.sid).books.push({
      title: c.x.title, publisher: b.publisher || "", grade: b.grade || "", since: st.since,
      progress: mine.filter((l) => l.kind === "solved").map((l) => ({ day: l.day, page_to: l.page_to, ...(l.pages ? { pages: l.pages } : {}), ...(l.note ? { note: l.note } : {}) })),
      graded: mine.filter((l) => l.kind === "graded").map((l) => ({ day: l.day, round: l.round, pages: l.pages || "", ...(l.note ? { note: l.note } : {}) })),
      scans: c.g ? scans.filter((s) => s.grading_id === c.g.id).map((s) => ({ day: localDay(s.created_at), round: s.round ?? null, name: s.name, pages: s.pages || 1 })) : [],
      solution_given: st.solution ? st.solution.day : null,
      last_solved: st.last_solved, last_graded: st.last_graded, idle_days: st.idle_days,
      unchecked_pages_guess: st.unchecked.known ? st.unchecked.text : null,
      wrong_pages: [],
    });
  }
  return {
    kind: "ashrain.books", version: 1, made: nowIso(), today,
    notes: ["idle_days = 마지막 채점(채점 기록 · 스캔본 올린 날)부터 오늘까지 날수, 채점이 없으면 교재를 붙인 날부터",
      "unchecked_pages_guess = 적은 진도와 채점한 쪽으로 어림한 「채점 기록이 없는 쪽」 (채점한 쪽을 적은 기록이 없으면 null)",
      "wrong_pages = 스캔본 분석 기능이 들어간 뒤 채워져요"],
    students: [...by.values()].sort((a, b) => a.student.localeCompare(b.student, "ko")),
  };
}
function booksCsv(d) {
  const head = ["학생", "교재", "출판사", "학년", "붙인 날", "진도 날짜", "진도(쪽까지)", "마지막 채점", "그대로 둔 날수", "채점 기록이 없는 쪽(어림)", "해설지 준 날", "스캔본 수", "오답 쪽"];
  const q = (v) => { const t = v == null ? "" : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const rows = [head];
  for (const s of d.students) for (const b of s.books) rows.push([s.student, b.title, b.publisher, b.grade, b.since, b.last_solved?.day || "", b.last_solved?.page_to ?? "",
    b.last_graded || "", b.idle_days, b.unchecked_pages_guess ?? "", b.solution_given || "", b.scans.length, (b.wrong_pages || []).join(" ")]);
  return "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
}
async function bookMaster(code) {
  const mst = await printRow(code);
  if (!mst || mst.shelf !== "active" || bookOf(mst)?.role !== "master") throw new Error("그런 교재가 없어요");
  return mst;
}
// 그 학생 몫(role student) 찾기 — 없으면 null
async function bookCopy(mst, sid) {
  const mine = (await bookPrints()).filter((x) => bookOf(x).role === "student" && bookOf(x).master === mst.id);
  const direct = mine.find((x) => bookOf(x).student === sid);
  if (direct) return direct;
  const old = mine.filter((x) => !bookOf(x).student);
  if (!old.length) return null;
  const tg = must(await T("tt_targets").select("print_id").in("print_id", old.map((x) => x.id)).eq("student_id", sid));
  return (tg.length && old.find((y) => y.id === tg[0].print_id)) || null;
}
// 학생에게 교재 붙이기: 그 학생 몫을 만들고 채점 기록(스캔본이 달릴 자리)을 연다 — 이미 붙였으면 그대로
async function bookAssign(mst, sid) {
  if (!must(await T("tt_students").select("id").eq("id", sid)).length) throw new Error("그런 학생이 없어요");
  const x = await bookCopy(mst, sid);
  if (x) {
    const g = must(await T("tt_gradings").select("id").eq("print_id", x.id).eq("student_id", sid).limit(1));
    return { code: x.code, gid: g.length ? g[0].id : await rpc("tt_open_grading", { p_print: x.id, p_student: sid, p_purpose: null }), existed: true };
  }
  const b = bookOf(mst);
  const code = await freeCode();
  const row = must(await T("tt_prints").insert({ code, title: mst.title, kind: "registered", label: "교재", shelf: "active",
    options: { textbook: { role: "student", master: mst.id, master_code: mst.code, student: sid, publisher: b.publisher || "", grade: b.grade || "" } } }).select("id,code").single());
  const gid = await rpc("tt_open_grading", { p_print: row.id, p_student: sid, p_purpose: null });
  log("book_assign", sid, row.id, { code, master: mst.code, title: mst.title });
  return { code, gid, existed: false };
}
async function bookCreate(b) {
  const title = String(b.title || "").trim().slice(0, 80);
  if (!title) throw new Error("교재 이름을 넣어 주세요");
  const pub = String(b.publisher || "").trim().slice(0, 40);
  const same = (await bookPrints()).find((x) => bookOf(x).role === "master" && x.title === title && (bookOf(x).publisher || "") === pub);
  if (same) throw new Error("같은 이름의 교재가 이미 있어요");
  const code = await freeCode();
  const tb = { role: "master", publisher: pub, grade: String(b.grade || "").trim().slice(0, 20), memo: String(b.memo || "").trim().slice(0, 200) };
  const row = must(await T("tt_prints").insert({ code, title, kind: "registered", label: "교재", shelf: "active", options: { textbook: tb } }).select("id,code,title,options").single());
  log("book_add", null, row.id, { code, title });
  const sids = [...new Set([...(b.student_ids || []).map(Number).filter(Boolean), ...(b.students?.length ? await ensureStudents(b.students) : [])])];
  for (const sid of sids) await bookAssign(row, sid);
  return { ok: true, code, n_students: sids.length };
}
async function bookEdit(code, b) {
  const mst = await bookMaster(code);
  const studs = (await bookPrints()).filter((x) => bookOf(x).role === "student" && bookOf(x).master === mst.id);
  if (b.assign) return { ok: true, ...(await bookAssign(mst, Number(b.assign))) };
  if (b.unassign) {
    const sid = Number(b.unassign);
    const x = await bookCopy(mst, sid);
    if (!x) return { ok: true };
    const gs = must(await T("tt_gradings").select("id").eq("print_id", x.id));
    const gids = gs.map((g) => g.id);
    const nScan = gids.length ? must(await T("tt_scans").select("id").in("grading_id", gids).eq("deleted", false)).length : 0;
    const nMark = gids.length ? must(await T("tt_marks").select("id").in("grading_id", gids).limit(1)).length : 0;
    if (nScan || nMark) throw new Error("올린 스캔본이나 채점 기록이 있어서 뺄 수 없어요 — 스캔본을 먼저 지워 주세요");
    if ((await bookLogs([x.id])).length) throw new Error("진도 · 채점 · 해설지 기록이 있어서 뺄 수 없어요 — 기록을 먼저 지워 주세요");
    await purgePrint(x.id);
    log("book_unassign", sid, mst.id, { code: x.code, master: mst.code, title: mst.title });
    return { ok: true };
  }
  if (b.delete) {
    if (studs.length) throw new Error("이 교재를 쓰는 학생이 있어서 지울 수 없어요 — 학생에게서 먼저 빼 주세요");
    await purgePrint(mst.id);
    log("book_delete", null, null, { code: mst.code, title: mst.title });
    return { ok: true };
  }
  const tb = { ...bookOf(mst) };
  const up = {};
  if ("title" in b) { const t = String(b.title || "").trim().slice(0, 80); if (!t) throw new Error("교재 이름을 넣어 주세요"); up.title = t; }
  for (const k of ["publisher", "grade", "memo"]) if (k in b) tb[k] = String(b[k] || "").trim().slice(0, k === "memo" ? 200 : k === "grade" ? 20 : 40);
  const dup = (await bookPrints()).find((x) => x.id !== mst.id && bookOf(x).role === "master" && x.title === (up.title || mst.title) && (bookOf(x).publisher || "") === (tb.publisher || ""));
  if (dup) throw new Error("같은 이름의 교재가 이미 있어요");
  must(await T("tt_prints").update({ ...up, options: { ...mst.options, textbook: tb }, updated_at: nowIso() }).eq("id", mst.id));
  for (const x of studs) {          // 학생 몫에도 이름 · 출판사 · 학년을 맞춘다
    const xb = { ...bookOf(x), publisher: tb.publisher || "", grade: tb.grade || "" };
    must(await T("tt_prints").update({ ...up, options: { ...x.options, textbook: xb }, updated_at: nowIso() }).eq("id", x.id));
  }
  log("book_edit", null, mst.id, { code: mst.code, ...up });
  return { ok: true };
}

async function gradingsList(q) {
  let qq = () => {
    let x = T("tt_gradings").select("id,status,updated_at,print_id,student_id,attempt").order("updated_at", { ascending: false }).limit(100);
    if (q.status === "unfinished") x = x.neq("status", "done");
    if (q.student) x = x.eq("student_id", Number(q.student));
    return x;
  };
  const gs = must(await qq());
  if (!gs.length) return [];
  await markLatest(gs);
  const prints = must(await T("tt_prints").select("id,code,title,n_items,shelf,options").in("id", [...new Set(gs.map((g) => g.print_id))]));
  const pm = new Map(prints.map((p) => [p.id, p]));
  const sm = await studentsMap(gs.map((g) => g.student_id));
  const gids = gs.map((g) => g.id);
  const [marks, sessions, pms] = await Promise.all([marksOf(gids), sessionsOf(gids), pointsMaps(prints)]);
  // 교재는 늘 열려 있는 기록(스캔본 자리)이라 「이어서 채점할 것」에는 넣지 않는다
  return gs.filter((g) => pm.get(g.print_id)?.shelf === "active" && !(q.status === "unfinished" && bookOf(pm.get(g.print_id)))).map((g) => {
    const p = pm.get(g.print_id), bk = bookOf(p);
    const gm = marks.filter((m) => m.grading_id === g.id), gss = sessions.filter((s) => s.grading_id === g.id);
    return { ...g, name: sm.get(g.student_id)?.name || "?", code: p.code, code_fmt: fmtCode(p.code), title: p.title, n_items: p.n_items,
             book: bk ? bk.master_code || p.code : null,
             ...gradingStats(gm, gss, p.n_items), ...scoreBrief(pms.get(p.id), gm, gss) };
  });
}

async function classView(date, sids, days) {
  const d0 = new Date(new Date(date + "T00:00:00").getTime() - days * 86400000);
  const from = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`;
  const out = [];
  const sm = await studentsMap(sids);
  for (const sid of sids) {
    const st = sm.get(sid);
    if (!st) continue;
    const tg = must(await T("tt_targets").select("print_id,issued_at").eq("student_id", sid)
      .gte("issued_at", from + "T00:00:00").lte("issued_at", date + "T23:59:59.999").order("issued_at", { ascending: false }));
    const prints = tg.length ? must(await T("tt_prints").select("id,code,title,n_items,shelf,options").in("id", tg.map((t) => t.print_id))) : [];
    const pm = new Map(prints.filter((p) => !bookOf(p)).map((p) => [p.id, p]));        // 교재는 수업 기록의 「받은 프린트」에서 뺌
    const gs = tg.length ? must(await T("tt_gradings").select("id,print_id,student_id,status,attempt").eq("student_id", sid).in("print_id", tg.map((t) => t.print_id))) : [];
    const lastG = lastAttempts(gs);
    const marks = await marksOf(gs.map((g) => g.id));
    const sessions = await sessionsOf(gs.map((g) => g.id));
    const pms = await pointsMaps([...pm.values()].filter((p) => gs.some((g) => g.print_id === p.id)));
    const issued = [];
    for (const t of tg) {
      const p = pm.get(t.print_id);
      if (!p || p.shelf !== "active") continue;
      const d = new Date(t.issued_at);
      const row = { id: p.id, code: p.code, code_fmt: fmtCode(p.code), title: p.title, n_items: p.n_items,
                    issued: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, grading: null };
      const g = lastG.get(p.id + ":" + sid);
      if (g) {
        row.grading = { id: g.id, status: g.status, attempt: g.attempt || 1, n_attempts: g.n_attempts || 1 };
        const gm = marks.filter((m) => m.grading_id === g.id), gss = sessions.filter((s) => s.grading_id === g.id);
        row.summary = summarize([...currentMarks(gm, gss).values()].map((m) => ({ mark: m })));
        Object.assign(row, scoreBrief(pms.get(p.id), gm, gss));
      }
      issued.push(row);
    }
    const recs = must(await T("tt_class_records").select("kind,print_id,created_at").eq("day", date).eq("student_id", sid));
    const records = Object.fromEntries(CLASS_KINDS.map((k) => [k, recs.filter((r) => r.kind === k).map((r) => r.print_id)]));
    const saved = Object.fromEntries(CLASS_KINDS.map((k) => [k, recs.some((r) => r.kind === k)]));
    out.push({ student: { id: st.id, name: st.name }, today: issued.filter((p) => p.issued === date), recent: issued, records, saved });
  }
  return out;
}
async function classSave(date, sid, kind, pids) {
  if (!CLASS_KINDS.includes(kind)) throw new Error("kind");
  const old = must(await T("tt_class_records").select("print_id").eq("day", date).eq("student_id", sid).eq("kind", kind)).map((r) => r.print_id);
  const want = new Set(pids.map(Number));
  const gone = old.filter((x) => !want.has(x));
  if (gone.length) must(await T("tt_class_records").delete().eq("day", date).eq("student_id", sid).eq("kind", kind).in("print_id", gone));
  const add = [...want].filter((x) => !old.includes(x)).map((pid) => ({ day: date, student_id: sid, kind, print_id: pid }));
  if (add.length) must(await T("tt_class_records").insert(add));
  log("class_" + kind, sid, null, { date, prints: [...want].sort(), edited: old.length > 0 });
}

// ── 오답 후보 (PC wrong_candidates)
async function transcriptsOf(keys) {
  if (!keys.length) return new Map();
  const rows = await all(() => T("tt_transcripts").select("item_key,question,solution").in("item_key", keys));
  return new Map(rows.filter((r) => r.question || r.solution).map((r) => [r.item_key, r]));
}
const itemKey = (code, it) => baseHash(it.hash) || `${code}:${it.seq}`;      // 하위 문제(「…#2」)는 문제 하나의 전사본을 같이 씀
export async function wrongCandidates(f) {
  const sids = (f.students || []).map(Number).filter(Boolean);
  const codes = (f.codes || []).map(normCode).filter((c) => c.length === 6);
  const which = ["final", "ever", "repeat"].includes(f.which) ? f.which : "final";
  const withU = !!f.include_u;
  let gq = T("tt_gradings").select("id,student_id,print_id,created_at").order("created_at").order("id");
  if (sids.length) gq = gq.in("student_id", sids);
  if (f.from) gq = gq.gte("created_at", f.from + "T00:00:00");
  if (f.to) gq = gq.lte("created_at", f.to + "T23:59:59.999");
  let gs = must(await gq.limit(1000));
  const prints = gs.length ? must(await T("tt_prints").select("id,code,title,kind,level,shelf").in("id", [...new Set(gs.map((g) => g.print_id))])) : [];
  const pm = new Map(prints.map((p) => [p.id, p]));
  gs = gs.filter((g) => pm.get(g.print_id)?.shelf === "active" && (!codes.length || codes.includes(pm.get(g.print_id).code)));
  const sm = await studentsMap(gs.map((g) => g.student_id));
  const gids = gs.map((g) => g.id);
  const [marks, sessions] = await Promise.all([marksOf(gids), sessionsOf(gids)]);
  const items = gs.length ? await all(() => T("tt_print_items").select(ITEM_COLS + ",print_id").in("print_id", [...new Set(gs.map((g) => g.print_id))]).order("seq")) : [];
  let hist = new Map();
  if (which === "repeat") {
    for (const sid of new Set(gs.map((g) => g.student_id))) {
      const hs = new Set(items.filter((i) => i.hash).map((i) => i.hash));
      hist.set(sid, await wrongHistory(sid, hs, null));
    }
  }
  const out = new Map(), order = [];
  for (const g of gs) {
    const p = pm.get(g.print_id);
    const gm = marks.filter((m) => m.grading_id === g.id), gsn = sessions.filter((s) => s.grading_id === g.id);
    const cur = currentMarks(gm, gsn), rm = roundMarks(gm, gsn);
    for (const it of items.filter((i) => i.print_id === g.print_id)) {
      const m = cur.get(it.seq) || {};
      const fin = m.result || "";
      const seqR = [...rm.keys()].sort((a, b) => a - b).filter((r) => rm.get(r).has(it.seq))
        .map((r) => { const x = rm.get(r).get(it.seq); return { round: r, result: x.result, ...(x.starred ? { starred: true } : {}) }; });
      const ever = seqR.some((x) => x.result === "X");
      const hit = which === "final" ? fin === "X" || (withU && fin === "U")
        : which === "ever" ? ever || (withU && fin === "U")
        : !!it.hash && (hist.get(g.student_id)?.get(it.hash) || 0) >= 2;
      if (!hit) continue;
      const key = it.hash || `${p.code}:${it.seq}`;          // 하위 문제마다 따로(「…#2」)
      if (!out.has(key)) {
        out.set(key, { key, code: p.code, code_fmt: fmtCode(p.code), title: p.title, level: p.level || "", kind: p.kind,
          seq: it.seq, label: it.label || String(it.src_no || it.seq), png: it.png ? `${p.code}/${it.png}` : null,
          answer: it.answer || "", answer_png: it.answer_png ? `${p.code}/${it.answer_png}` : null, sol_png: it.sol_png ? `${p.code}/${it.sol_png}` : null,
          choice: !!it.choice, points: it.points, topic: it.topic || "", tag: it.tag || "", rate: it.rate || "", scale: it.scale,
          students: [], n_wrong: 0 });
        order.push(key);
      }
      const e = out.get(key);
      e.students.push({ id: g.student_id, name: sm.get(g.student_id)?.name || "?", final: fin, rounds: seqR, answer: m.answer || "", when: (g.created_at || "").slice(0, 10) });
      e.n_wrong += seqR.filter((x) => x.result === "X").length;
    }
  }
  const tr = await transcriptsOf([...new Set(order.map((k) => baseHash(k) || k))]);
  for (const k of order) {
    const t = tr.get(baseHash(k) || k);
    if (t) Object.assign(out.get(k), { question: t.question, solution: t.solution });
  }
  return { items: order.map((k) => out.get(k)), n_gradings: gs.length,
    filter: { students: sids, codes: codes.map(fmtCode), from: f.from || "", to: f.to || "", which, include_u: withU } };
}

// ── 받기용 JSON (PC print_data · grading_data · student_data)
const CIRC_ANS = { 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤" };
const RES_KO = { O: "맞음", X: "틀림", U: "안 풂", P: "넘어감", T: "풀어 줌(맞음)", S: "별표(틀림)", "": "안 매김" };      // resCode → 말
const ansText = (it) => { const a = String(it.answer || ""); return (it.choice ? CIRC_ANS[a] || a : a) || (it.answer_png ? "(그림)" : ""); };

export async function printData(code) {
  const pr = await printRow(code);
  if (!pr) return null;
  const p = await printBrief(pr.id);
  const items = await itemsOf(pr.id);
  const gs = must(await T("tt_gradings").select("id").eq("print_id", pr.id));
  const marks = await marksOf(gs.map((g) => g.id)), sessions = await sessionsOf(gs.map((g) => g.id));
  const curs = gs.map((g) => currentMarks(marks.filter((m) => m.grading_id === g.id), sessions.filter((s) => s.grading_id === g.id)));
  const tr = await transcriptsOf(items.map((it) => itemKey(pr.code, it)));
  return {
    kind: "ashrain.print.data", version: 1, made: nowIso(), code: p.code_fmt, title: p.title, sub: p.sub || "", level: p.level || "",
    print_kind: p.kind || "", n_items: items.length, students_graded: gs.length,
    note: "문항 그림은 같은 코드의 시험지 PDF에 같은 번호로 있다. question/solution은 강사도구에 전사본이 있을 때만(mathir).",
    items: items.map((it) => {
      const res = curs.map((c) => c.get(it.seq)?.result || "");
      const key = itemKey(pr.code, it), t = tr.get(key);
      return { no: it.seq, label: it.label || String(it.src_no || it.seq), choice: !!it.choice, answer: ansText(it), points: it.points,
        topic: it.topic || "", tag: it.tag || "", rate: it.rate || "", key, origin: it.origin || null,
        image: it.png ? `시험지 ${splitLabel(it.label || String(it.seq)).base}번` : null, answer_image: !!it.answer_png, solution_image: !!it.sol_png,
        results: { graded: res.filter((x) => x && x !== "P").length, O: res.filter((x) => x === "O").length, X: res.filter((x) => x === "X").length, U: res.filter((x) => x === "U").length, P: res.filter((x) => x === "P").length },
        ...(t ? { question: t.question, solution: t.solution } : {}) };
    }),
  };
}
// 점수 요약(받기용) — { got, max } + 남음 · 부분점수 · 감점 · 어림이 있을 때만
const scoreOut = (s) => (!s ? null : { got: s.got, max: s.max, ...(s.left ? { left: s.left } : {}), ...(s.partial ? { partial: s.partial } : {}),
  ...(s.deduct ? { deduct: s.deduct } : {}), ...(s.est ? { est: true } : {}) });
export async function gradingData(gid) {
  const d = await gradingDetail(gid);
  const p = d.print;
  const wrongKeys = d.items.filter((it) => ["X", "U"].includes(it.mark?.result)).map((it) => itemKey(p.code, it));
  const tr = await transcriptsOf(wrongKeys);
  const pm = d.scoring ? pointsMap(d.items, partPointsOf(p.options)) : null;
  return {
    kind: "ashrain.grading", version: 1, made: nowIso(), student: d.student.name, code: p.code_fmt, title: p.title,
    status: d.grading.status, started: d.grading.created_at, updated: d.grading.updated_at, attempt: d.grading.attempt || 1,
    rounds: d.rounds.map((r) => ({ round: r.round, kind: r.kind, targets: r.targets, sessions: r.sessions, started_at: r.started_at, ended_at: r.ended_at, summary: r.summary,
      ...(r.month ? { month: r.month } : {}), ...(r.score ? { score: scoreOut(r.score) } : {}) })),
    summary: d.summary, scans: d.scans.length, ...(d.scans.length ? { scans_when: scanRoundsCount(d.scans) } : {}),
    // 배점 점수(문항 배점이 있는 시험): score = 지금(다시 풀기까지), score1 = 1차(처음 푼 점수)
    ...(pm ? { score: scoreOut(d.score), score1: scoreOut(d.score1), ...(pm.est ? { points_note: "하위 문제 배점을 몰라 문제 배점을 고르게 나눈 문항이 있어요(points_est)" } : {}) } : {}),
    items: d.items.map((it) => {
      const m = it.mark || {};
      const key = itemKey(p.code, it), t = ["X", "U"].includes(m.result) ? tr.get(key) : null;
      const fin = resCode(m);
      const ip = pm && pm.items.get(it.seq), got = ip ? itemScore(ip, it.mark) : null;
      const pts = ip ? { points: roundPts(ip.pts), ...(ip.est ? { points_est: true } : {}), got: got === null ? null : roundPts(got),
        ...(m.score != null ? { partial: m.score } : {}), ...(m.deduct ? { deduct: m.deduct } : {}) } : {};
      const rounds = (it.rounds || []).map(({ score, deduct, ...x }) => ({ ...x, ...(score != null ? { partial: score } : {}), ...(deduct ? { deduct } : {}) }));
      return { no: it.seq, label: it.label || String(it.src_no || it.seq), choice: !!it.choice, answer: ansText(it), final: fin,
        final_ko: RES_KO[fin], given: m.answer || "", ...pts, rounds, repeat_wrong: !!it.repeat, wrong_before: it.wrong_before || 0,
        tag: it.tag || it.topic || "", rate: it.rate || "", key, ...(t ? { question: t.question, solution: t.solution } : {}) };
    }),
  };
}
export async function studentData(sid, f = {}) {
  const st = must(await T("tt_students").select("id,name,grade,memo").eq("id", sid).maybeSingle());
  if (!st) return null;
  let q = T("tt_gradings").select("id,print_id,created_at").eq("student_id", sid).order("created_at");
  if (f.from) q = q.gte("created_at", f.from + "T00:00:00");
  if (f.to) q = q.lte("created_at", f.to + "T23:59:59.999");
  const gs = must(await q);
  const prints = gs.length ? must(await T("tt_prints").select("id,shelf,options").in("id", gs.map((g) => g.print_id))) : [];
  const ok = new Set(prints.filter((p) => p.shelf === "active" && !bookOf(p)).map((p) => p.id));        // 교재는 아래 books 로
  const gr = [];
  for (const g of gs.filter((g) => ok.has(g.print_id))) {
    const d = await gradingData(g.id);
    delete d.student; delete d.kind; delete d.version; delete d.made;
    gr.push(d);
  }
  const wr = (await wrongCandidates({ students: [sid], from: f.from, to: f.to, which: "ever" })).items;
  return {
    kind: "ashrain.student", version: 1, made: nowIso(), student: st.name, grade: st.grade || "", period: { from: f.from || "", to: f.to || "" },
    gradings: gr,
    books: ((await booksData(sid)).students[0] || { books: [] }).books,
    wrong_items: wr.map((w) => {
      const o = {};
      for (const k of ["code_fmt", "title", "seq", "label", "answer", "choice", "tag", "rate", "key", "question", "solution", "n_wrong"]) if (w[k] !== undefined && w[k] !== "" && w[k] !== null) o[k] = w[k];
      const rr = w.students[0].rounds || [];
      o.final = w.students[0].final === "X" && rr.length && rr[rr.length - 1].starred ? "S" : w.students[0].final;     // 별표(틀림) = S
      o.rounds = rr;
      return o;
    }),
  };
}

// ── 프린트 지우기·되살리기
async function purgePrint(pid) {
  const r = await rpc("tt_purge_print", { p_print: pid });
  try { await remove(r.paths || []); await removePrefix(r.code + "/"); } catch { /* 파일 지우기는 다음에 다시 */ }
  return { ok: true, gradings: r.gradings };
}

// ── 라우터 (PC /api/* 와 같은 경로·모양)
export async function api(path, body) {
  const [p, qs] = String(path).split("?");
  const q = Object.fromEntries(new URLSearchParams(qs || ""));
  const post = body !== undefined;
  let m;
  if (p === "ping") return { ok: true, version: "web-2026-11" };
  if (p === "settings") {
    if (post) { localStorage.setItem("tt:defaults", JSON.stringify(body.defaults || {})); return { ok: true }; }
    let d = {};
    try { d = JSON.parse(localStorage.getItem("tt:defaults") || "{}"); } catch { d = {}; }
    return { defaults: d, today: todayStr() };
  }
  if (p === "students") {
    if (post) return { ids: await ensureStudents(body.names || [], body.grade || "") };
    const sts = must(await T("tt_students").select("*").order("active", { ascending: false }).order("name"));
    const [tg, bk] = await Promise.all([all(() => T("tt_targets").select("student_id,print_id,issued_at")), bookPrints()]);
    const bids = new Set(bk.map((x) => x.id));
    const curM = monthStart(todayStr()), mrows = await monthRows(curM);
    return sts.map((s) => {
      const mine = tg.filter((t) => t.student_id === s.id && !bids.has(t.print_id));
      return { ...s, n_prints: mine.length, n_books: tg.filter((t) => t.student_id === s.id && bids.has(t.print_id)).length,
        last_issued: mine.map((t) => t.issued_at).sort().pop() || null,
        month: monthTable ? mflagOut(monthFlag(s, mrows, curM)) : null };          // 이번 달 재원 (표가 없으면 null)
    });
  }
  if (p === "alerts" && !post) return alertsView(q);                                                        // 알림(방학 숙제 채점이 들어온 것)
  if (p === "alerts/seen" && post) return alertsSeen(null);
  if ((m = /^alerts\/(\d+)\/seen$/.exec(p)) && post) return alertsSeen(Number(m[1]), !!body.unseen);
  if (p === "requests" && !post) return requestsView(q);                                                    // 채점 요청(학생앱에서 찍어 보낸 것)
  if ((m = /^requests\/(\d+)\/seen$/.exec(p)) && post) {
    const r = await T("tt_grade_requests").update({ seen_at: body.unseen ? null : nowIso() }).eq("id", Number(m[1]));
    if (r.error) throw new Error(noReqSql(r.error) ? REQ_SQL : r.error.message);
    return { ok: true };
  }
  if ((m = /^requests\/(\d+)\/assign$/.exec(p)) && post) {                                             // 보류된 요청 — 학생을 골라 넣기
    try { const r = await rpc("tt_req_assign", { p_request: Number(m[1]), p_student: Number(body.student) }); log("app_request_assign", Number(body.student), null, { request: Number(m[1]) }); await hwDoneNotice(Number(m[1])); return r; }
    catch (e) { throw noReqSql(e) && !/학생|요청/.test(String(e.message)) ? new Error(REQ_SQL) : e; }
  }
  if ((m = /^requests\/(\d+)\/drop$/.exec(p)) && post) {                                               // 보류된 요청 버리기(사진은 저장 공간에 남음)
    const r = await T("tt_grade_requests").update({ status: "canceled", updated_at: nowIso() }).eq("id", Number(m[1])).in("status", ["hold", "failed"]);
    if (r.error) throw new Error(noReqSql(r.error) ? REQ_SQL : r.error.message);
    return { ok: true };
  }
  if (p === "requests/guest/results" && post) return requestsResults(body.text);                         // 채점 요청함 — 결과 넣기
  if (p === "requests/seen" && post) {
    const r = await T("tt_grade_requests").update({ seen_at: nowIso() }).in("status", ["done", "hold"]).is("seen_at", null);
    if (r.error) throw new Error(noReqSql(r.error) ? REQ_SQL : r.error.message);
    return { ok: true };
  }
  if ((m = /^students\/(\d+)\/prints$/.exec(p))) return post ? studentAddPrint(Number(m[1]), body) : printPick(Number(m[1]), q.q);     // 학생 화면 「프린트 추가」
  if ((m = /^students\/(\d+)$/.exec(p))) {
    const sid = Number(m[1]);
    if (!post) return studentDetail(sid);
    const f = {};
    for (const k of ["name", "grade", "memo", "active"]) if (k in body) f[k] = k === "name" ? normName(body[k]) : k === "grade" ? normGrade(body[k]) : body[k];
    if (Object.keys(f).length) {
      must(await T("tt_students").update({ ...f, updated_at: nowIso() }).eq("id", sid));
      log("student_edit", sid, null, f);
    }
    return { ok: true };
  }
  if (p === "prints" && !post) {
    let x = T("tt_prints").select("*").eq("shelf", q.deleted === "1" ? "deleted" : q.shelf === "library" ? "library" : "active").order("id", { ascending: false }).limit(300);
    if (q.q) {
      const s = q.q.replace(/[%,()]/g, " ").trim();
      const c = normCode(s);
      x = x.or(`title.ilike.%${s}%,code.ilike.%${c || s}%,sub.ilike.%${s}%`);
    }
    let prints = must(await x).filter((pr) => !bookOf(pr));       // 교재는 교재 탭에서
    if (q.student) {
      const tg = must(await T("tt_targets").select("print_id").eq("student_id", Number(q.student)));
      const ids = new Set(tg.map((t) => t.print_id));
      prints = prints.filter((pr) => ids.has(pr.id));
    }
    return printBriefs(prints);
  }
  if ((m = /^prints\/([A-Za-z0-9-]+)\/parts$/.exec(p))) return printParts(m[1], post ? body : null);
  // 예전 프린트 다시 읽기(보고서 인계 ② · ⑤) — 채울 것 목록 · 문항 자리(시험지에서) · 유형 이름(매쓰플랫 원본에서, 한 프린트 · 맞는 프린트 찾아서)
  if (p === "prints/fix" && !post) return fixList();
  if ((m = /^prints\/([A-Za-z0-9-]+)\/boxes$/.exec(p)) && post) return fillBoxes(m[1]);
  if ((m = /^prints\/([A-Za-z0-9-]+)\/tags$/.exec(p)) && post) return fillTags(m[1], body.upload);
  if (p === "prints/tags" && post) return fillTagsAny(body.upload);
  if ((m = /^prints\/([A-Za-z0-9-]+)\/(restore|purge|unshelve)$/.exec(p))) {
    const pr = await printRow(m[1]);
    if (!pr) throw new Error("그런 코드의 프린트가 없어요");
    if (m[2] === "purge") return purgePrint(pr.id);
    must(await T("tt_prints").update({ shelf: "active", updated_at: nowIso() }).eq("id", pr.id));
    log(m[2] === "restore" ? "print_restore" : "library_register", null, pr.id, { code: pr.code });
    return { ok: true };
  }
  if ((m = /^prints\/([A-Za-z0-9-]+)$/.exec(p))) {
    const pr = await printRow(m[1]);
    if (!pr || (!post && pr.shelf !== "active")) throw new Error("그런 코드의 프린트가 없어요");
    if (!post) {
      const d = await printBrief(pr.id);
      d.items = await itemsOf(pr.id);
      const gs = must(await T("tt_gradings").select("id,status,updated_at,print_id,student_id,attempt").eq("print_id", pr.id).order("id", { ascending: false }));
      await markLatest(gs);
      const sm = await studentsMap(gs.map((g) => g.student_id));
      const marks = await marksOf(gs.map((g) => g.id)), sessions = await sessionsOf(gs.map((g) => g.id));
      const scans = gs.length ? await all(() => T("tt_scans").select("grading_id").in("grading_id", gs.map((g) => g.id)).eq("deleted", false)) : [];
      const ppm = pointsMap(d.items, partPointsOf(pr.options));
      if (ppm) d.scoring = { max: ppm.max, est: ppm.est };
      d.gradings = gs.map((g) => {
        const gm = marks.filter((x) => x.grading_id === g.id), gss = sessions.filter((x) => x.grading_id === g.id);
        return { ...g, name: sm.get(g.student_id)?.name || "?", n_scans: scans.filter((s) => s.grading_id === g.id).length,
          ...gradingStats(gm, gss, d.n_items), ...scoreBrief(ppm, gm, gss) };
      });
      d.answer_pages = d.answer_pdf ? await pagesOf(d.answer_pdf, pr.files?.answer_pages) : [];
      d.sheet_pages = d.items.some((it) => !it.png) && d.pdf ? await pagesOf(d.pdf, pr.pages) : [];
      return d;
    }
    const up = { updated_at: nowIso() };
    // 이름 고치기(잘못 등록했을 때) — 제목은 비울 수 없음, 부제는 비워도 됨. 종이 · PDF에 찍힌 제목은 그대로
    if ("title" in body || "sub" in body) {
      const before = { title: pr.title, sub: pr.sub || "" };
      if ("title" in body) {
        const t = String(body.title || "").replace(/\s+/g, " ").trim();
        if (!t) throw new Error("프린트 이름을 적어 주세요");
        if (t.length > 120) throw new Error("프린트 이름은 120자까지예요");
        up.title = t;
      }
      if ("sub" in body) up.sub = String(body.sub || "").replace(/\s+/g, " ").trim().slice(0, 200);
      if ((up.title ?? before.title) !== before.title || (up.sub ?? before.sub) !== before.sub)
        log("print_rename", null, pr.id, { code: pr.code, before, after: { title: up.title ?? before.title, sub: up.sub ?? before.sub } });
    }
    if (["초등", "중등", "고등"].includes(body.level)) up.level = body.level;
    // 학년 · 학기(· 단원) — 보고서의 학년 · 학기 찾기가 가장 먼저 본다. {g: 「초4-1」, no: 단원 번호 | null}, g "" = 지우기(제목 · 부제로 짐작)
    if ("curriculum" in body) {
      const c = body.curriculum || {}, g = String(c.g || "").trim();
      if (g && !TERMS.includes(g)) throw new Error("학년 · 학기는 초1-1 ~ 중3-2 · 고1 가운데 골라요");
      const no = g && c.no != null && c.no !== "" ? Number(c.no) : null;
      if (no != null && !unitName(g, no)) throw new Error("그 학기에 없는 단원이에요");
      const unit = no != null ? unitName(g, no) : "";
      const opt = { ...(pr.options || {}) };
      if (g) opt.curriculum = { g, no, unit }; else delete opt.curriculum;
      up.options = opt;
      if (g && !up.level) up.level = g[0] === "초" ? "초등" : g[0] === "중" ? "중등" : "고등";
      log("print_curriculum", null, pr.id, { code: pr.code, g, no, unit, before: (pr.options || {}).curriculum || null });
    }
    // 난이도(하 · 중 · 상) — 보고서가 매쓰플랫 정답률이 없는 문항을 이 난이도로 센다. "" = 지우기(난이도 모름)
    if ("difficulty" in body) {
      const dv = String(body.difficulty || "").trim();
      if (dv && !["하", "중", "상"].includes(dv)) throw new Error("난이도는 하 · 중 · 상 가운데 골라요");
      const opt = { ...(up.options || pr.options || {}) };
      const before = (pr.options || {}).difficulty || "";
      if (dv) opt.difficulty = dv; else delete opt.difficulty;
      up.options = opt;
      if (dv !== before) log("print_difficulty", null, pr.id, { code: pr.code, difficulty: dv, before });
    }
    if (Object.keys(up).length > 1) must(await T("tt_prints").update(up).eq("id", pr.id));
    if (body.answers) {
      for (const [seq, a] of Object.entries(body.answers)) must(await T("tt_print_items").update({ answer: String(a || "").trim() }).eq("print_id", pr.id).eq("seq", Number(seq)));
      log("answers_edit", null, pr.id, { n: Object.keys(body.answers).length });
    }
    if (body.targets) {
      const sids = await ensureStudents(body.targets);
      if (sids.length) must(await T("tt_targets").upsert(sids.map((s) => ({ print_id: pr.id, student_id: s })), { onConflict: "print_id,student_id", ignoreDuplicates: true }));
      log("targets_add", null, pr.id, { students: sids });
    }
    if (body.remove_target) must(await T("tt_targets").delete().eq("print_id", pr.id).eq("student_id", Number(body.remove_target)));
    if (body.delete) {
      if (body.purge) return purgePrint(pr.id);
      must(await T("tt_prints").update({ shelf: "deleted", updated_at: nowIso() }).eq("id", pr.id));
      log("print_delete", null, pr.id, { code: pr.code });
    }
    const res = { ok: true };
    if (body.answer_upload) res.quick = await (await engine()).attachAnswer(pr, await takeUpload(body.answer_upload), ctx());
    return res;
  }
  // 교재 — 등록 · 학생에게 붙이기 · 빼기 · 고치기 · 지우기 (스캔본은 학생 몫의 채점 기록에: gradings/<id>/scans 그대로)
  if (p === "months") return post ? monthsSave(body) : monthsView(q.month);            // 재원 · 원비
  if (p === "feeplans") return post ? feePlanSave(body) : feePlans();                // 원비표
  if (p === "today") return todayView(q.date);                                        // 오늘 대시보드
  if ((m = /^bookcopy\/([A-Za-z0-9-]+)$/.exec(p)) && !post) return bookCopyItems(m[1]);     // 학생 교재 문항 · 포스트잇
  if ((m = /^bookcopy\/([A-Za-z0-9-]+)\/pack$/.exec(p))) {                                   // 분석 맡기기 묶음
    const d = await bookPackData(m[1], !!(body && body.all));
    return (await engine()).exportBookPack(d, ctx());
  }
  if (p === "books/import" && post) return bookImport(body);                         // 분석 결과 넣기(dry = 미리 보기)
  if (p === "bookmarks" && post) return bookMarkSet(body);                            // 포스트잇 문항 바로 매기기
  if (p === "questions" && !post) return questionsView();                             // 물어볼 것
  if ((m = /^questions\/(\d+)$/.exec(p)) && post) return questionAnswer(Number(m[1]), body);
  if (p === "attendance" && post) return attPut(body);                                // 결석부 적기
  if ((m = /^attendance\/(\d+)$/.exec(p)) && post) return attEdit(Number(m[1]), body);  // 당일 확인 · 고치기 · 지우기
  if (p === "books") return post ? bookCreate(body) : booksList();
  if (p === "books/day") return post ? bookDaySave(body) : bookDay(q.date);          // 수업 끝 진도 적기
  if (p === "booklogs" && post) return bookLogPut(await bookCopyByCode(body.code), body);   // 교재 기록 하나 (진도 · 채점한 날 · 해설지)
  if ((m = /^booklogs\/(\d+)$/.exec(p)) && post && body.delete) return bookLogDelete(Number(m[1]));
  if (p === "undo" && post) return undoEvents(body.events);                         // 업무 기록 되돌리기
  if ((m = /^books\/([A-Za-z0-9-]+)$/.exec(p))) {
    if (post) return bookEdit(m[1], body);
    const mst = await bookMaster(m[1]);
    return (await booksList(mst.id))[0];
  }
  if (p === "gradings" && !post) return gradingsList(q);
  // 학생 · 프린트(· 응시)의 채점 기록 찾기 — 결과 화면. attempt 없으면 마지막 응시. 없으면 null
  if (p === "gradings/find" && !post) {
    const pr = await printRow(q.code);
    if (!pr) return null;
    let x = T("tt_gradings").select("id,attempt,status").eq("print_id", pr.id).eq("student_id", Number(q.student));
    x = Number(q.attempt) ? x.eq("attempt", Number(q.attempt)) : x.order("attempt", { ascending: false });
    const g = must(await x.limit(1))[0];
    if (!g) return null;
    const bk = bookOf(pr);
    return { ...g, code: pr.code, book: bk ? bk.master_code || pr.code : null };
  }
  // 응시 차례 바꾸기 — order = 그 학생 · 프린트의 채점 기록 id 를 1차 응시부터 차례로 모두 (supabase/2026-12_tt_attempt_order.sql)
  if (p === "gradings/attempts" && post) {
    const pr = await printRow(body.code);
    if (!pr) throw new Error("그런 코드의 프린트가 없어요");
    const order = (Array.isArray(body.order) ? body.order : []).map(Number).filter((x) => x > 0);
    try { return await rpc("tt_reorder_attempts", { p_print: pr.id, p_student: Number(body.student_id), p_order: order }); }
    catch (e) { if (/tt_reorder_attempts|schema cache|does not exist/i.test(String(e.message || e))) throw new Error(ORDER_SQL); throw e; }
  }
  if (p === "gradings" && post) {
    const pr = await printRow(body.code);
    if (!pr || pr.shelf !== "active") throw new Error("그런 코드의 프린트가 없어요");
    let sid = body.student_id;
    if (!sid && body.student_name) sid = (await ensureStudents([body.student_name]))[0];
    if (!sid) throw new Error("학생을 골라 주세요");
    const gid = await rpc("tt_open_grading", { p_print: pr.id, p_student: Number(sid), p_purpose: body.purpose || null });
    return gradingDetail(gid);
  }
  if ((m = /^gradings\/(\d+)$/.exec(p))) return gradingDetail(Number(m[1]));
  if ((m = /^gradings\/(\d+)\/scans$/.exec(p))) return scanList(Number(m[1]));
  // 채점 코멘트 — 채점(프린트 한 장 · 학생 한 명)마다 한 칸. 강사가 읽는 원본 메모 (supabase/2026-12_tt_taught_wrong_comment.sql)
  // {comment, by: "teacher" | "claude"} — 빈 글이면 지움
  if ((m = /^gradings\/(\d+)\/comment$/.exec(p)) && post) {
    const gid = Number(m[1]);
    const text = String(body.comment ?? "").replace(/\r\n/g, "\n").trim().slice(0, 2000);
    const by = body.by === "claude" ? "claude" : "teacher";
    const r = await T("tt_gradings").update({ comment: text || null, comment_at: text ? nowIso() : null, comment_by: text ? by : null }).eq("id", gid).select("id,comment,comment_at,comment_by");
    if (r.error) throw /comment/.test(String(r.error.message)) ? new Error(CMT_SQL) : r.error;
    if (!r.data || !r.data.length) throw new Error("채점 기록이 없어요");
    return r.data[0];
  }
  if ((m = /^gradings\/(\d+)\/delete$/.exec(p))) {
    const r = await rpc("tt_delete_grading", { p_grading: Number(m[1]), p_scope: body.scope || "all" });
    if (r.paths?.length) { try { await remove(r.paths); } catch { /* 다음에 */ } }
    if ((body.scope || "all") !== "all") await pruneRoundMonths(Number(m[1]));
    return r;
  }
  if ((m = /^gradings\/(\d+)\/mark$/.exec(p))) {
    const gid = Number(m[1]);
    let result = body.result;
    if (result === "auto") {
      const g = must(await T("tt_gradings").select("print_id").eq("id", gid).single());
      const it = must(await T("tt_print_items").select("answer").eq("print_id", g.print_id).eq("seq", Number(body.seq)).single());
      result = autoJudge(it.answer, body.answer);
      if (!result) return gradingDetail(gid);
    }
    if (!["O", "X", "U", "T", "TX", "S", ""].includes(result)) throw new Error("result");
    try { await rpc("tt_mark", { p_grading: gid, p_seq: Number(body.seq), p_result: result, p_answer: body.answer || "" }); }
    catch (e) { throw colSqlErr(result, e); }
    if (body.mode) await T("tt_gradings").update({ mode: body.mode }).eq("id", gid);
    if (body.light) return { ok: true };            // 화면이 먼저 적어 두고 차례로 보내는 경우 — 다 보낸 뒤 한 번만 다시 읽는다
    return gradingDetail(gid);
  }
  // 그 채점의 한 차를 몇 월 데이터로 — 채점 완료 때 · 결과 화면 (supabase/2026-12_tt_round_months.sql). month "" = 정한 달 지우기
  if ((m = /^gradings\/(\d+)\/month$/.exec(p)) && post) {
    const gid = Number(m[1]);
    const g = must(await T("tt_gradings").select("id,print_id,student_id").eq("id", gid).maybeSingle());
    if (!g) throw new Error("채점 기록이 없어요 (지웠을 수 있어요)");
    const [pr, st] = await Promise.all([T("tt_prints").select("title").eq("id", g.print_id).maybeSingle().then(must), studentsMap([g.student_id])]);
    return setRoundMonths([{ gid, round: Number(body.round) || 1 }], body.month, { sid: g.student_id, pid: g.print_id,
      single: { title: pr ? pr.title : "", name: st.get(g.student_id)?.name || "", round: Number(body.round) || 1 } });
  }
  // 채점 데이터 정리 — 읽기: 차마다 최신순(검색 · 안 정한 것만), 보내기: 고른 것들을 한 달로 {keys:["채점id:차"], month}
  if (p === "gradedata") {
    if (!post) return gradeDataList(q);
    return setRoundMonths((body.keys || []).map((k) => { const [gid, round] = String(k).split(":"); return { gid, round }; }), body.month);
  }
  // 부분점수 · 감점 — round 차의 seq 문항 기록(맞음 · 틀림)에 (supabase/2026-12_tt_mark_points.sql 의 tt_mark_points). 빈칸 = 지우기
  if ((m = /^gradings\/(\d+)\/points$/.exec(p)) && post) {
    const gid = Number(m[1]);
    const val = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
    const sc = val(body.score), dd = val(body.deduct);
    if ((sc !== null && !(sc >= 0)) || (dd !== null && !(dd >= 0))) throw new Error("부분점수 · 감점은 0 이상의 수로 적어요");
    try { await rpc("tt_mark_points", { p_grading: gid, p_round: Number(body.round) || 1, p_seq: Number(body.seq), p_score: sc, p_deduct: dd }); }
    catch (e) { if (/tt_mark_points|schema cache|\b(score|deduct)\b/i.test(String(e.message || e))) throw new Error(PTS_SQL); throw e; }
    if (body.light) return { ok: true };
    return gradingDetail(gid);
  }
  // 앞 차(1차 …) 결과 고치기 — 다음 차를 시작한 뒤에도 (supabase/2026-11_tt_round_fix.sql 의 tt_mark_round · tt_retry_add)
  if ((m = /^gradings\/(\d+)\/fix$/.exec(p))) {
    const gid = Number(m[1]);
    const result = String(body.result || "");
    if (!["O", "X", "U", "T", "TX", "S"].includes(result)) throw new Error("앞 차 결과는 O · X · 안 풂 · 별표 · 풀어 줌 중에서 골라 바꿔요");
    const r = await roundFn(() => rpc("tt_mark_round", { p_grading: gid, p_round: Number(body.round), p_seq: Number(body.seq), p_result: result, p_answer: body.answer ?? null }))
      .catch((e) => { throw colSqlErr(result, e); });
    if (body.light) return r;
    return { ...(await gradingDetail(gid)), fix: r };
  }
  // 채점 취소 — 읽기(GET): 무엇을 되돌릴지만, 보내기(POST): 지금 열린 회차와 그 뒤 매긴 것을 되돌림(처음 연 채점이면 기록째 없앰)
  // (supabase/2026-11_tt_round_follow.sql 의 tt_cancel_grading)
  if ((m = /^gradings\/(\d+)\/cancel$/.exec(p))) {
    const r = await roundFn(() => rpc("tt_cancel_grading", { p_grading: Number(m[1]), p_dry: !post }));
    if (post && r && r.paths?.length) { try { await remove(r.paths); } catch { /* 다음에 */ } }
    if (post && r && r.result !== "deleted") await pruneRoundMonths(Number(m[1]));
    return r;
  }
  // 푼 데까지만 채점 완료(넘어가기 · 패스) — 남은 문항은 다음 차에 풀 문제 — 남은 문항을 넘어감(1차) · 이번 차에서 뺌(2차부터)으로 두고 끝냄 (supabase/2026-11_tt_pass.sql)
  if ((m = /^gradings\/(\d+)\/pass$/.exec(p)) && post) {
    const seqs = [...new Set((body.seqs || []).map(Number).filter(Number.isInteger))];
    if (!seqs.length) throw new Error("넘길 문항이 없어요");
    return passFn(() => rpc("tt_pass_grading", { p_grading: Number(m[1]), p_seqs: seqs }));
  }
  // 동물 버전으로 찍어 준 학생 — 업무 기록 print_variant(채점 화면이 그 버전 글을 보임) {students:[id], animal, mode, pals}
  if ((m = /^prints\/([A-Za-z0-9-]+)\/variant$/.exec(p)) && post) {
    const pr = await printRow(m[1]);
    if (!pr) throw new Error("그런 코드의 프린트가 없어요");
    const ids = [...new Set((body.students || []).map(Number).filter(Number.isInteger))];
    for (const sid of ids) await logRow("print_variant", sid, pr.id, { code: pr.code, animal: String(body.animal || ""), mode: String(body.mode || ""), pals: (body.pals || []).map(String).slice(0, 4) });
    return { ok: true, n: ids.length };
  }
  // 넘어감 풀기 — 1차에 넘어감(P)으로 둔 문항을 다시 「안 매김」으로(그 넘어감 기록만 지움 · 업무 기록 「되돌리기」로 다시 넘어감).
  // 다 끝난 채점이면 '채점 덜 함'으로 바뀌어 이어서 매긴다. DB 함수 없이 표만(소유자 정책)
  if ((m = /^gradings\/(\d+)\/unpass$/.exec(p)) && post) return unpassItems(Number(m[1]), body.seqs);
  if ((m = /^gradings\/(\d+)\/close$/.exec(p))) {
    const st = await rpc("tt_close_grading", { p_grading: Number(m[1]), p_reason: body.reason || "done", p_untouched: !!body.untouched });
    return { status: st };
  }
  if ((m = /^scans\/(\d+)$/.exec(p)) && post && "round" in body && !body.delete) {      // 언제 스캔한 것인지 바꾸기
    const r = must(await T("tt_scans").select("id,grading_id,name").eq("id", Number(m[1])).maybeSingle());
    if (!r) throw new Error("없음");
    const rd = cleanRound(body.round);
    const u = await T("tt_scans").update({ round: rd }).eq("id", r.id);
    if (noRoundCol(u)) { scanRoundCol = false; throw new Error("차수를 적을 칸이 DB에 아직 없어요 — supabase/2026-11_tt_scans_round.sql 을 SQL Editor에서 한 번 실행해 주세요"); }
    must(u);
    const g = must(await T("tt_gradings").select("student_id,print_id").eq("id", r.grading_id).single());
    log("scan_round", g.student_id, g.print_id, { grading: r.grading_id, name: r.name, round: rd });
    return { scans: await scanList(r.grading_id) };
  }
  if ((m = /^scans\/(\d+)$/.exec(p)) && post && body.delete) {
    const r = must(await T("tt_scans").select("*").eq("id", Number(m[1])).maybeSingle());
    if (!r) throw new Error("없음");
    must(await T("tt_scans").update({ deleted: true }).eq("id", r.id));
    try { await remove([r.path]); } catch { /* 다음에 */ }
    const g = must(await T("tt_gradings").select("student_id,print_id").eq("id", r.grading_id).single());
    log("scan_delete", g.student_id, g.print_id, { grading: r.grading_id, name: r.name });
    return { scans: await scanList(r.grading_id) };
  }
  if (p === "class") {
    if (post) { await classSave(body.date, Number(body.student_id), body.kind, body.print_ids || []); return { ok: true }; }
    return classView(q.date || todayStr(), (q.students || "").split(",").filter((x) => /^\d+$/.test(x)).map(Number), Number(q.days || 7));
  }
  if (p === "events") {
    const lim = Math.min(Number(q.limit || 200), 2000);
    const ev = must(await T("tt_events").select("*").order("id", { ascending: false }).limit(lim));
    const sm = await studentsMap(ev.map((e) => e.student_id));
    const pids = [...new Set(ev.map((e) => e.print_id).filter(Boolean))];
    const prints = pids.length ? must(await T("tt_prints").select("id,code,title").in("id", pids)) : [];
    const pm = new Map(prints.map((x) => [x.id, x]));
    return ev.map((e) => ({ ...e, student: sm.get(e.student_id)?.name || null, code: pm.get(e.print_id)?.code || null, title: pm.get(e.print_id)?.title || null }));
  }
  if (p === "event" && post) { log("ui_" + String(body.kind || "x").replace(/[^a-z_]/g, "").slice(0, 30), body.student_id, body.print_id, body.detail || {}); return { ok: true }; }
  if (p === "wrongset/preview") return wrongCandidates(body || {});
  if (p === "wrongset/make") return (await engine()).wrongMake(body, ctx());
  if (p.startsWith("factory/")) return (await import("./factorybe.js")).factoryApi(p, q, body || {}, post, ctx());      // 공장(템플릿 옷장 · 문제 공장 · 변주 가이드)
  if (p.startsWith("survey/")) return surveyApi(p, q, body || {}, post, ctx());      // 설문 프린트 응답 기록(고른 기호 · 쓴 글 · 까닭)
  if (p === "convert/peek") return (await engine()).convertPeek(body, ctx());      // 넣은 PDF 미리 읽기(빠른정답인지 · 첫 장 머리글 제목)
  if (p === "convert") return (await engine()).convert(body, ctx());
  if (p === "register/analyze") return (await engine()).registerAnalyze(body, ctx());
  if (p === "register/commit") return (await engine()).registerCommit(body, ctx());
  if (p === "appset/register" && post) return appSetRegister(body.code, body);          // 앱 시험(exam_sets) 코드 → 채점 프린트
  if ((m = /^maker\/student\/(\d+)$/.exec(p))) return makerStudent(Number(m[1]));      // 시험 만들기 — 대상 학생
  if (p === "library") return libraryIndex();
  if (p === "library/register") return libraryRegister(body.code, body);
  if (p === "export/prints") return (await engine()).exportPrints(q, ctx());
  if (p === "export/transcribe") return (await engine()).exportTranscribe(body, ctx());
  if (p === "export/analysis") return (await engine()).exportAnalysis(body, ctx());
  if (p === "export/import") return (await engine()).importTranscripts(body, ctx());
  if (p === "inbox") return [];
  throw new Error("없는 요청: " + p);
}

// 앞 차 고치기 · 채점 취소 함수가 운영 DB에 아직 없으면 알아듣게
async function passFn(call) {
  try { return await call(); } catch (e) {
    const msg = e.message || "";
    if (/tt_(un)?pass_grading/.test(msg) && /function|schema cache/i.test(msg)) throw new Error(PASS_SQL);
    if (/tt_marks_result_check/.test(msg)) throw new Error(PASS_SQL);
    throw e;
  }
}
const PASS_SQL = "DB에 「넘어가기」가 아직 없어요 — supabase/2026-11_tt_pass.sql 을 넣어야 해요";
async function roundFn(call) {
  try { return await call(); } catch (e) {
    const msg = e.message || "";
    if (/tt_mark_round|tt_cancel_grading/.test(msg) && /function|schema cache/i.test(msg)) {
      throw new Error(/tt_cancel_grading/.test(msg)
        ? "DB에 「채점 취소」 함수가 아직 없어요 — supabase/2026-11_tt_round_follow.sql 을 한 번 실행해야 해요"
        : "DB에 「앞 차 고치기」 함수가 아직 없어요 — supabase/2026-11_tt_round_fix.sql 을 한 번 실행해야 해요");
    }
    throw e;
  }
}

// ── 하위 문제 (1)(2)(3) 따로 채점 — 이미 있는 프린트의 문항 줄 나누기 · 다시 묶기 (supabase/2026-11_tt_item_parts.sql 의 tt_relayout_items)
async function printParts(code, body) {
  const pr = await printRow(code);
  if (!pr || pr.shelf !== "active") throw new Error("그런 코드의 프린트가 없어요");
  const rows = await itemsOf(pr.id);
  if (!body) {
    // 문제마다 지금 하위 문제 + 찾은 하위 문제(정답 글자 「(1) … (2) …」 · 문제지 글자의 줄머리 (1) (2))
    let inSheet = {};
    if (pr.files && pr.files.sheet && rows.some((r) => r.page && r.bbox && !splitLabel(r.label).part)) {
      try { inSheet = await (await engine()).partsInSheet(await bytes(pr.files.sheet), rows.filter((r) => r.page && r.bbox)); } catch { inSheet = {}; }
    }
    const gs = must(await T("tt_gradings").select("id").eq("print_id", pr.id));
    return {
      print: await printBrief(pr.id), n_gradings: gs.length,
      groups: groupProblems(rows).map((g) => {
        const r0 = g.rows[0];
        const a = g.parts || r0.choice ? null : partsFromAnswer(r0.answer);
        const found = r0.choice ? 0 : Math.max(a ? a.length : 0, inSheet[r0.seq] || 0);
        return { base: g.base, seq: r0.seq, png: r0.png, choice: !!r0.choice, answer: g.parts ? "" : r0.answer || "", answer_png: r0.answer_png,
          parts: g.parts ? g.rows.map((r) => ({ seq: r.seq, label: partLabel(splitLabel(r.label).part), answer: r.answer || "" })) : null,
          found: found >= 2 ? found : 0, found_answers: a ? a.map((x) => x.answer) : [] };
      }),
    };
  }
  // body.plan: [[문제 첫 줄 seq, [{answer}, …](둘 이상) | null(나누지 않음)], …] — 적지 않은 문제는 그대로
  const plan = new Map((body.plan || []).map(([sq, v]) => [Number(sq), Array.isArray(v) && v.length >= 2
    ? v.map((x, k) => ({ label: partLabel(k + 1), answer: String((x && x.answer) || "").trim() })) : null]));
  const layout = relayout(rows, plan);
  try {
    const r = await rpc("tt_relayout_items", { p_print: pr.id, p_layout: layout });
    return { ok: true, items: r.items, marks: r.marks, parts: layout.filter((x) => splitLabel(x.label).part).length };
  } catch (e) {
    if (/tt_relayout_items|function|schema cache/i.test(e.message)) throw new Error("DB에 「문항 나누기」 함수가 아직 없어요 — supabase/2026-11_tt_item_parts.sql 을 한 번 실행해야 해요");
    throw e;
  }
}

// ── 보관함 (= shelf 'library' 인 프린트 — 옮겨 오기로 들어온 Claude 프린트 원본)
async function libraryIndex() {
  const rows = must(await T("tt_prints").select("id,code,title,sub,level,options,created_at,shelf,files,n_items").in("shelf", ["library", "active", "deleted"]).order("created_at", { ascending: false }).limit(2000));
  const lib = rows.filter((r) => r.shelf === "library" || (r.options && r.options.library));
  return { updated: lib[0]?.created_at || null, prints: lib.map((r) => ({
    code: r.code, code_fmt: fmtCode(r.code), title: r.title, sub: r.sub, level: r.level, grade: r.options?.library?.grade || "",
    made: r.options?.library?.made || (r.created_at || "").slice(0, 10), for: r.options?.library?.for || [],
    roles: (r.options?.library?.roles || []), n_files: (r.options?.library?.roles || []).length,
    registered: r.shelf === "active", deleted: r.shelf === "deleted" })) };
}
async function libraryRegister(code, opts = {}) {
  const pr = await printRow(code);
  if (!pr) throw new Error(`보관함에 ${fmtCode(normCode(code))} 코드가 없어요`);
  if (pr.shelf === "active") throw new Error("이미 등록한 코드예요");
  if (pr.shelf === "deleted") throw new Error("지운 프린트 목록에 같은 코드가 있어요. 프린트함 → 「지운 프린트」에서 되살리세요.");
  // 옮겨 오기 때 이미 문항을 나눠 두었으면 바로 꺼내고, 아니면 등록 확인 화면으로
  const items = must(await T("tt_print_items").select("seq").eq("print_id", pr.id).limit(1));
  if (items.length) {
    must(await T("tt_prints").update({ shelf: "active", updated_at: nowIso() }).eq("id", pr.id));
    log("library_register", null, pr.id, { code: pr.code });
    return { done: true, print: await printBrief(pr.id) };
  }
  // 등록 정보로 문항 자리를 다 찾으면 확인 화면 없이 바로 등록 (코드만 넣으면 끝) — opts.review 면 확인 화면
  if (opts.review) return (await engine()).libraryDraft(pr, ctx());
  const r = await (await engine()).libraryAuto(pr, ctx());
  if (!r.done) return r.draft;
  return { done: true, auto: true, print: r.print, n_items: r.n_items, n_answers: r.n_answers, n_sols: r.n_sols, targets: r.targets };
}

// 쪽 그림 (정답해설 보기 · 쪽 단위 시험지) — 「@page:<pdf rel>:<쪽>」 를 화면이 그림으로 바꿈
async function pagesOf(pdfRel, n) {
  let count = Number(n) || 0;
  if (!count) {
    try { count = await (await engine()).pageCount(await bytes(pdfRel)); } catch { count = 0; }
  }
  return Array.from({ length: count }, (_, i) => `@page:${pdfRel}:${i + 1}`);
}

// 엔진에 넘기는 손잡이
// ── 예전 프린트 다시 읽기 ─────────────────────────────────────────────
// 채울 것: 문항 자리(page · bbox)가 빈 문항이 있는 프린트(시험지 PDF가 있는 것) · 유형 이름(tag)이 빈 매쓰플랫 변환 프린트
async function fixList() {
  const prints = must(await T("tt_prints").select("id,code,title,kind,files,sources").eq("shelf", "active").order("id", { ascending: false }).limit(500));
  const ids = prints.map((x) => x.id);
  const items = ids.length ? await all(() => T("tt_print_items").select("print_id,tag,bbox").in("print_id", ids)) : [];
  const by = new Map(ids.map((id) => [id, { n: 0, nobox: 0, notag: 0 }]));
  for (const it of items) { const o = by.get(it.print_id); o.n++; if (!it.bbox) o.nobox++; if (!String(it.tag || "").trim()) o.notag++; }
  const row = (x) => ({ code: x.code, code_fmt: fmtCode(x.code), title: x.title, kind: x.kind, n: by.get(x.id).n });
  return {
    boxes: prints.filter((x) => x.files && x.files.sheet && by.get(x.id).nobox > 0).map((x) => ({ ...row(x), missing: by.get(x.id).nobox })),
    tags: prints.filter((x) => x.kind === "mathflat" && by.get(x.id).notag > 0).map((x) => ({ ...row(x), missing: by.get(x.id).notag, sources: (x.sources || []).length })),
  };
}
// 문항 자리 — 시험지 PDF에서 번호와 칸을 찾아 자리가 빈 문항에. 번호를 80% 넘게 못 찾으면 채우지 않음
async function fillBoxes(code) {
  const pr = await printRow(code);
  if (!pr || pr.shelf === "deleted") throw new Error("그런 코드의 프린트가 없어요");
  if (!(pr.files && pr.files.sheet)) throw new Error("시험지 PDF가 없어 문항 자리를 찾을 수 없어요");
  const items = await itemsOf(pr.id);
  const want = items.filter((it) => !it.bbox || !it.page);
  if (!want.length) return { ok: true, code: pr.code, n: items.length, filled: 0, found: 0, missing: [] };
  const found = await (await engine()).itemBoxes(await bytes(pr.files.sheet));
  const r = matchBoxes(want, found);
  for (const h of r.hits) must(await T("tt_print_items").update({ page: h.page, bbox: h.bbox }).eq("print_id", pr.id).eq("seq", h.seq));
  log("items_reread", null, pr.id, { what: "boxes", code: pr.code, filled: r.hits.length, found: found.length, missing: r.missing.slice(0, 40) });
  return { ok: r.ok, code: pr.code, n: items.length, want: want.length, filled: r.hits.length, found: found.length, missing: r.missing };
}
// 유형 이름 — 올린 매쓰플랫 원본 PDF에서 읽어, 그 프린트의 원본이 맞으면(문항 그림 지문) 유형 이름이 빈 문항에. 정답률도 비었으면 함께
async function tagsInto(pr, items, got, file) {
  const r = matchTags(items, got.items, { single: (pr.sources || []).length <= 1 });
  if (!r.ok) return { ok: false, code: pr.code, same: r.same, cmp: r.cmp, filled: 0 };
  for (const h of r.hits) {
    const it = items.find((x) => x.seq === h.seq);
    must(await T("tt_print_items").update({ tag: h.tag, ...(String(it.rate || "").trim() || !h.rate ? {} : { rate: h.rate }) }).eq("print_id", pr.id).eq("seq", h.seq));
  }
  log("items_reread", null, pr.id, { what: "tags", code: pr.code, filled: r.hits.length, same: r.same, cmp: r.cmp, file });
  return { ok: true, code: pr.code, title: pr.title, same: r.same, cmp: r.cmp, filled: r.hits.length, n: items.length };
}
async function fillTags(code, upId) {
  const pr = await printRow(code);
  if (!pr || pr.shelf === "deleted") throw new Error("그런 코드의 프린트가 없어요");
  const up = await takeUpload(upId);
  const got = await (await engine()).readTags(up.bytes);
  if (!got.items.length) throw new Error("이 PDF에서 매쓰플랫 문항을 못 찾았어요 — 매쓰플랫에서 받은 원본(문제지) PDF인지 봐 주세요");
  const r = await tagsInto(pr, await itemsOf(pr.id), got, up.name);
  if (!r.ok) throw new Error(`이 프린트의 원본이 아닌 것 같아요 — 문항 그림이 ${r.cmp}개 중 ${r.same}개만 같아요`);
  return r;
}
// 여러 원본을 한꺼번에 — 파일마다 문항 그림이 가장 많이 같은 프린트(유형 이름이 빈 매쓰플랫 변환 프린트 가운데)를 찾아 채움
async function fillTagsAny(upId) {
  const up = await takeUpload(upId);
  const got = await (await engine()).readTags(up.bytes);
  if (!got.items.length) return { ok: false, file: up.name, why: "매쓰플랫 문항을 못 찾았어요" };
  const hs = new Set(got.items.map((x) => x.hash).filter(Boolean));
  const cands = (await fixList()).tags;
  let best = null;
  for (const c of cands) {
    const pr = await printRow(c.code);
    const items = await itemsOf(pr.id);
    const same = items.filter((it) => it.hash && hs.has(baseHash(it.hash))).length;
    if (!best || same > best.same) best = { pr, items, same };
  }
  if (!best || !best.same) return { ok: false, file: up.name, why: "문항 그림이 같은 프린트가 없어요(유형 이름이 빈 매쓰플랫 변환 프린트 가운데)" };
  const r = await tagsInto(best.pr, best.items, got, up.name);
  return r.ok ? { ...r, file: up.name } : { ok: false, file: up.name, code: best.pr.code, title: best.pr.title, why: `문항 그림이 ${r.cmp}개 중 ${r.same}개만 같아요` };
}

function ctx() {
  return { T, all, must, rpc, put, get, bytes, sign, remove, log, uid, takeUpload, ensureStudents, knownNames, printBrief, printRow, itemsOf, gradingDetail,
    wrongCandidates, printData, gradingData, studentData, newCode, normCode, fmtCode, guessLevel, safeName, cleanName, stripNames, nowIso, todayStr };
}

// ── 화면 주소 풀기: 저장 공간 파일 → 서명 주소, 「@page:」 → 그린 그림
const pageCache = new Map();
export async function resolve(rels) {
  const out = {};
  const drafts = rels.filter((r) => r.startsWith("_draft/"));
  if (drafts.length) { const E = await engine(); for (const r of drafts) { const u = E.draftUrl(r); if (u) out[r] = u; } }
  const files = rels.filter((r) => !r.startsWith("@page:") && !r.startsWith("_draft/"));
  if (files.length) Object.assign(out, await sign(files));
  for (const r of rels.filter((x) => x.startsWith("@page:"))) {
    if (!pageCache.has(r)) {
      const [, pdf, no] = /^@page:(.+):(\d+)$/.exec(r) || [];
      pageCache.set(r, (async () => {
        const blob = await (await engine()).renderPagePng(await bytes(pdf), Number(no), 2);
        return URL.createObjectURL(blob);
      })());
    }
    try { out[r] = await pageCache.get(r); } catch { pageCache.delete(r); }
  }
  return out;
}

// ── /dl · /out · /scan 주소 (PC가 내려 주던 것) → 브라우저에서 만들어 열거나 받기
export async function link(href) {
  const u = new URL(href, location.origin);
  const q = Object.fromEntries(u.searchParams);
  let m;
  if ((m = /^\/dl\/(print|grading|student)\/([A-Za-z0-9-]+)\.(json|pdf)$/.exec(u.pathname))) {
    const [, what, key, ext] = m;
    const f = { from: q.from || "", to: q.to || "" };
    if (ext === "json") {
      if (what === "print") { const d = await printData(key); return { json: d, name: `${safeName(d.title)}_${d.code}_문항.json` }; }
      if (what === "grading") { const d = await gradingData(Number(key)); return { json: d, name: `${d.student}_${safeName(d.title)}_${d.code}_채점결과.json` }; }
      const d = await studentData(Number(key), f);
      return { json: d, name: `${d.student}_학습기록_${todayStr()}.json` };
    }
    const E = await engine();
    if (what === "grading") { const d = await gradingData(Number(key)); return { pdf: await E.gradingPdf(d), name: `${d.student}_${safeName(d.title)}_${d.code}_채점결과.pdf`, view: q.view === "1" }; }
    const d = await studentData(Number(key), f);
    return { pdf: await E.studentPdf(d), name: `${d.student}_학습기록_${todayStr()}.pdf`, view: q.view === "1" };
  }
  if ((m = /^\/dl\/books\.(json|csv)$/.exec(u.pathname))) {                 // 교재 기록 받기 (?student=학생)
    const sid = /^\d+$/.test(q.student || "") ? Number(q.student) : null;
    const d = await booksData(sid);
    const who = sid ? (d.students[0]?.student || "학생") + "_" : "";
    if (m[1] === "json") return { json: d, name: `${who}교재기록_${todayStr()}.json` };
    return { blob: new Blob([booksCsv(d)], { type: "text/csv;charset=utf-8" }), name: `${who}교재기록_${todayStr()}.csv`, view: false };
  }
  if ((m = /^\/out\/([A-Za-z0-9-]+)\/sheet\.pdf$/.exec(u.pathname))) {
    const pr = await printRow(m[1]);
    if (!pr) throw new Error("그런 코드의 프린트가 없어요");
    const sids = (q.sid || "").split(",").filter((x) => /^\d+$/.test(x)).map(Number);
    const sm = await studentsMap(sids);
    const names = sids.map((s) => sm.get(s)?.name).filter(Boolean);
    if (q.blank === "1" || !names.length) names.unshift("");
    const E = await engine();
    const out = await E.stampNames(await bytes(pr.files.sheet), pr.name_boxes || [], names, pr.template, pr.kind);
    if (sids.length && q.record !== "0") {
      must(await T("tt_targets").upsert(sids.map((s) => ({ print_id: pr.id, student_id: s })), { onConflict: "print_id,student_id", ignoreDuplicates: true }));
      log("print_out", null, pr.id, { students: sids, blank: q.blank === "1" });
    }
    return { pdf: out, name: `${safeName(pr.title)}_${fmtCode(pr.code)}${names.filter(Boolean).length === 1 ? "_" + names.filter(Boolean)[0] : ""}.pdf`, view: true };
  }
  if ((m = /^\/scan\/all\/(\d+)\.pdf$/.exec(u.pathname))) {
    const scans = await scanList(Number(m[1]));
    const files = await Promise.all(scans.map(async (s) => ({ name: s.name, mime: s.mime, bytes: await bytes(s.path) })));
    const E = await engine();
    return { pdf: await E.mergeScans(files), name: `스캔본_${m[1]}.pdf`, view: q.dl !== "1" };
  }
  if ((m = /^\/scan\/(\d+)$/.exec(u.pathname))) {
    const r = must(await T("tt_scans").select("*").eq("id", Number(m[1])).single());
    const url = (await sign([r.path]))[r.path];
    return { url, name: r.name, view: q.dl !== "1" };
  }
  throw new Error("없는 주소: " + u.pathname);
}

// 스캔본 한 쪽 그림(문항 그림 자리 보기) — PDF면 그 쪽을 그림으로, 사진이면 그대로. 한 번 만든 것은 기억
const scanImgCache = new Map();
export async function scanImage(scanId, pageIndex = 0) {
  const k = `${scanId}:${pageIndex}`;
  if (!scanImgCache.has(k)) scanImgCache.set(k, (async () => {
    const r = must(await T("tt_scans").select("path,mime,name").eq("id", Number(scanId)).single());
    const buf = await bytes(r.path);
    if (/pdf/.test(r.mime || "") || /\.pdf$/i.test(r.name || "")) return (await engine()).renderPagePng(buf, Number(pageIndex) + 1, 2);
    return new Blob([buf], { type: r.mime || "image/jpeg" });
  })());
  try { return await scanImgCache.get(k); } catch (e) { scanImgCache.delete(k); throw e; }
}

// 스캔본 올리기 — round: 1 = 1차 채점 때, 2 = 2차 채점 때 …, null = 확실하지 않음
export async function uploadScan(gid, file, round = null) {
  const rd = cleanRound(round);
  const g = must(await T("tt_gradings").select("id,print_id,student_id").eq("id", gid).single());
  const pr = must(await T("tt_prints").select("code").eq("id", g.print_id).single());
  const name = cleanName(file.name);
  const ext = (/\.[A-Za-z0-9]{1,5}$/.exec(name) || [".bin"])[0].toLowerCase();
  const n = must(await T("tt_scans").select("id").eq("grading_id", gid)).length + 1;
  const rel = `${pr.code}/scans/${gid}/${String(n).padStart(2, "0")}_${Date.now().toString(36)}${ext}`;
  const buf = new Uint8Array(await file.arrayBuffer());
  let pages = 1;
  if (ext === ".pdf") { try { pages = await (await engine()).pageCount(buf); } catch { pages = 1; } }
  await put(rel, file, file.type || (ext === ".pdf" ? "application/pdf" : "application/octet-stream"));
  const row = { grading_id: gid, path: rel, name, size: file.size, mime: file.type || "", pages };
  let r = await T("tt_scans").insert(scanRoundCol ? { ...row, round: rd } : row);
  if (scanRoundCol && noRoundCol(r)) { scanRoundCol = false; r = await T("tt_scans").insert(row); }
  must(r);
  log("scan_upload", g.student_id, g.print_id, { grading: gid, name, pages, round: scanRoundCol ? rd : undefined });
  return { scans: await scanList(gid) };
}
