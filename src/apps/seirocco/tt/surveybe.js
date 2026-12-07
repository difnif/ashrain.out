// 시록고 강사도구 — 설문 프린트 응답 기록의 서버 자리(tt_responses). 화면은 survey.js, 계산은 surveycore.js.
//   survey/<코드>/<학생id>  GET  한 학생 응답지(문항 · 고를 기호 · 이미 적은 것 · 요약)
//   survey/<코드>          GET  모아 보기(학생별 기록 수 · 문항별 고른 것 · 글)
//   survey/answer          POST 한 문항 적기 { code, student_id, seq, pick, text, why, blank, first } — 다 비우면 그 줄을 지움
import { T, all, must } from "./sb";
import { nowIso } from "./logic";
import { surveyOn, surveyItems, surveySummary, tallyItems, cleanResponse } from "./surveycore.js";

// 표가 아직 없을 때(supabase/2026-12_tt_responses.sql 전) 알아듣는 말로
const noTable = (e) => /tt_responses/.test(String(e && e.message)) && /does not exist|schema cache|relation|could not find/i.test(String(e && e.message));
export const RESP_SQL = "설문 응답 표가 아직 없어요 — supabase/2026-12_tt_responses.sql 을 먼저 넣어 주세요";
const ok = (res) => { if (res.error && noTable(res.error)) throw new Error(RESP_SQL); return must(res); };
const RESP_COLS = "student_id,seq,pick,text,why,blank,source,updated_at";
const slim = (p) => ({ code: p.code, code_fmt: p.code_fmt, title: p.title, sub: p.sub, level: p.level, n_items: p.n_items, pdf: p.pdf, targets: p.targets });

export async function surveyApi(p, q, body, post, ctx) {
  let m;
  if ((m = /^survey\/([A-Za-z0-9-]+)\/(\d+)$/.exec(p)) && !post) return studentSheet(m[1], Number(m[2]), ctx);
  if ((m = /^survey\/([A-Za-z0-9-]+)$/.exec(p)) && !post) return overview(m[1], ctx);
  if (p === "survey/answer" && post) return saveAnswer(body || {}, ctx);
  throw new Error("없는 요청: " + p);
}

async function printOf(code, ctx) {
  const pr = await ctx.printRow(code);
  if (!pr || pr.shelf !== "active") throw new Error("그런 코드의 프린트가 없어요");
  if (!surveyOn(pr.options)) throw new Error("설문 프린트가 아니에요 — 채점 화면에서 O/X로 매겨요");
  return { pr, items: surveyItems(pr.options, await ctx.itemsOf(pr.id)) };
}
// 표가 없으면 빈 응답 + table:false (화면이 SQL 안내를 띄움). read: 줄들을 돌려주는 함수(all · must 가 오류를 던짐)
async function readRows(read) {
  try { return { rows: await read(), table: true }; }
  catch (e) { if (e.message === RESP_SQL || noTable(e)) return { rows: [], table: false }; throw e; }
}

async function studentSheet(code, sid, ctx) {
  const { pr, items } = await printOf(code, ctx);
  const st = must(await T("tt_students").select("id,name,grade,active").eq("id", sid).maybeSingle());
  if (!st) throw new Error("그런 학생이 없어요");
  const { rows, table } = await readRows(() => all(() => T("tt_responses").select(RESP_COLS).eq("print_id", pr.id).eq("student_id", sid).order("seq")));
  const brief = await ctx.printBrief(pr.id);
  return { print: slim(brief), student: st, items, resp: rows, table, summary: surveySummary(items, rows),
    targeted: (brief.targets || []).some((t) => t.id === sid) };
}

async function overview(code, ctx) {
  const { pr, items } = await printOf(code, ctx);
  const { rows, table } = await readRows(() => all(() => T("tt_responses").select(RESP_COLS).eq("print_id", pr.id).order("student_id").order("seq")));
  const brief = await ctx.printBrief(pr.id);
  const ids = [...new Set([...rows.map((r) => r.student_id), ...(brief.targets || []).map((t) => t.id)])];
  const sts = ids.length ? must(await T("tt_students").select("id,name,grade,active").in("id", ids)) : [];
  const students = sts.map((s) => {
    const mine = rows.filter((r) => r.student_id === s.id);
    const last = mine.reduce((a, r) => (r.updated_at > a ? r.updated_at : a), "");
    return { id: s.id, name: s.name, grade: s.grade || "", target: (brief.targets || []).some((t) => t.id === s.id), last: last || null, ...surveySummary(items, mine) };
  }).sort((a, b) => (b.last || "").localeCompare(a.last || "") || a.name.localeCompare(b.name, "ko"));
  return { print: slim(brief), items, students, rows, table, tally: tallyItems(items, rows) };
}

async function saveAnswer(b, ctx) {
  const { pr, items } = await printOf(b.code, ctx);
  const sid = Number(b.student_id), seq = Number(b.seq);
  const it = items.find((x) => x.seq === seq);
  if (!sid || !it) throw new Error("학생 · 문항을 다시 골라 주세요");
  const row = cleanResponse(it, b);
  const at = nowIso();
  if (!row) {
    ok(await T("tt_responses").delete().eq("print_id", pr.id).eq("student_id", sid).eq("seq", seq));
    return { ok: true, cleared: true, at };
  }
  ok(await T("tt_responses").upsert({ print_id: pr.id, student_id: sid, seq, ...row, source: "teacher", updated_at: at }, { onConflict: "print_id,student_id,seq" }));
  // 처음 적을 때 — 그 학생이 받은 프린트로(학생 화면 「받은 프린트」에 보이게) · 업무 기록 한 줄
  if (b.first) {
    try { must(await T("tt_targets").upsert({ print_id: pr.id, student_id: sid }, { onConflict: "print_id,student_id", ignoreDuplicates: true })); } catch { /* 대상은 없어도 됨 */ }
    ctx.log("survey_start", sid, pr.id, { code: pr.code });
  }
  return { ok: true, at };
}

/** 학생 화면 「받은 프린트」 — 설문 프린트마다 기록한 문항 수 { print_id: n } (표가 없으면 빈 것) */
export async function surveyCounts(sid, pids) {
  if (!pids.length) return {};
  const { rows } = await readRows(() => all(() => T("tt_responses").select("print_id,seq,pick,text,blank").eq("student_id", sid).in("print_id", pids)));
  const out = {};
  for (const r of rows) if (r.blank || r.pick || String(r.text || "").trim()) out[r.print_id] = (out[r.print_id] || 0) + 1;
  return out;
}
