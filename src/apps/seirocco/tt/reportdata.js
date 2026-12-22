// 강사도구 학부모 보고서 — 자료 읽기 · 쓰기 (Supabase). 계산은 reportcore.js, 화면은 report.js, 문서는 reportdoc.js
// 표: tt_ext_reports(외부 보고서) · tt_reports(보고서) — supabase/2026-12_tt_reports.sql. 없으면 알려 주고 할 수 있는 것만 한다.
import { T, all, must, put, get, uid, remove, removePrefix } from "./sb";
import { publishBundle, closePub } from "./reportpub";
import { itemsOf, marksOf, sessionsOf, scanList, bookOf, roundMonthsOf } from "./backend";
import { roundMarks, gradedDays, localDay, nowIso, newCode } from "./logic";
import { parseExtText, summarize, keepRounds, itemStates, monthPlan, monthLine, pickCandidates, sameSheet, PRINT_DIFFS } from "./reportcore";
import { mergeRules } from "./commentgen";
import { trendFor } from "./tests";
import { ownMonth } from "./reportcore";

const engine = () => import("./engine/index.js");
export const REPORT_SQL = "보고서 표가 DB에 아직 없어요 — supabase/2026-12_tt_reports.sql 을 넣어야 저장할 수 있어요";
const BOOK_SQL = "교재 채점 결과 표(tt_book_marks)가 DB에 아직 없어 교재 채점은 고를 수 없어요 — supabase/2026-11_tt_book_analysis.sql";
const missing = (e, t) => { const s = String((e && e.message) || e || ""); return new RegExp(t).test(s) && /does not exist|schema cache|Could not find/i.test(s); };
let reportTables = true, bookTables = true;
export const tablesOk = () => ({ report: reportTables, book: bookTables });
async function rq(t, build) {
  if (!reportTables) throw new Error(REPORT_SQL);
  try { return must(await build()); }
  catch (e) { if (missing(e, t)) { reportTables = false; throw new Error(REPORT_SQL); } throw e; }
}
async function bq(build) {
  if (!bookTables) return null;
  try { return await all(build); }
  catch (e) { if (missing(e, "tt_book_marks|tt_book_items")) { bookTables = false; return null; } throw e; }
}

// ───────────────────────────── 학생 · 지난 보고서
export async function students() {
  return must(await T("tt_students").select("id,name,grade,active").order("name"));
}
export async function reportList(sid = null) {
  try {
    return await rq("tt_reports", () => {
      let q = T("tt_reports").select("id,student_id,title,period_start,period_end,status,updated_at,done_at,options").order("updated_at", { ascending: false }).limit(200);
      if (sid) q = q.eq("student_id", sid);
      return q;
    });
  } catch (e) { if (e.message === REPORT_SQL) return null; throw e; }
}
export async function reportGet(id) {
  return rq("tt_reports", () => T("tt_reports").select("*").eq("id", id).maybeSingle());
}
export async function reportSave(r) {
  const row = { student_id: r.student_id, title: r.title || "", period_start: r.period_start, period_end: r.period_end, picks: r.picks || {},
    scans: r.scans || {}, comment: r.comment || "", research: r.research || [], options: r.options || {}, status: r.status || "draft",
    done_at: r.status === "done" ? r.done_at || nowIso() : null, code: r.code || newCode(), updated_at: nowIso() };
  if (r.id) return rq("tt_reports", () => T("tt_reports").update(row).eq("id", r.id).select("*").single());
  return rq("tt_reports", () => T("tt_reports").insert(row).select("*").single());
}
export async function reportDelete(id) {
  return rq("tt_reports", () => T("tt_reports").delete().eq("id", id));
}

// ───────────────────────────── 등록본(최종 생성한 문서) — 저장 공간에 HTML 그대로. 다시 최종 생성하면 새 것을 넣고, 보고서에 적은 뒤 예전 것을 지운다
export async function snapshotSave(sid, id, html) {
  const path = `reports/out/${sid}/${id}_${Date.now().toString(36)}.html`;
  await put(path, new Blob([html], { type: "text/html" }), "text/html");
  return path;
}
// 예전 등록본 지우기(새 등록본을 보고서에 적은 뒤에 부른다)
export async function snapshotDrop(path) {
  if (!path || !/^reports\/out\//.test(path)) return;
  try { await remove([path]); } catch { /* 예전 것이 남아도 됨 */ }
}
export async function snapshotOpen(path) {
  const b = await get(path);
  return URL.createObjectURL(new Blob([await b.arrayBuffer()], { type: "text/html" }));
}

// ───────────────────────────── 상세 보고서(웹) 게시 — 종이 보고서 3쪽의 QR(/r#<표>)이 여는 화면의 자료. 차례 · 약속: reportpub.js · 읽는 쪽: api/_lib/reportpub.js
// 묶음(bundle)의 그림 · 내용을 저장 공간 reportpub/<보고서 id>/ 에 올리고, 보고서의 options.share 에 표를 적는다.
const pubIo = {
  get: (id) => reportGet(id),
  put: (rel, body, type) => put(rel, new Blob([body], { type }), type),
  setOptions: (id, options) => rq("tt_reports", () => T("tt_reports").update({ options, updated_at: nowIso() }).eq("id", id).select("id").single()),
  removeDir: (rel) => removePrefix(rel),
};
export const pubSave = (bundle, nameOf = null, onStep = null) => publishBundle(bundle, pubIo, { nameOf, onStep, now: nowIso });
export const pubOff = (id) => closePub(id, pubIo);

// ───────────────────────────── 코멘트 규칙 (강사마다 하나) — 표가 없으면 이 브라우저에
const RULES_LS = "tt:report:rules";
export async function rulesGet() {
  try {
    const r = await rq("tt_report_rules", () => T("tt_report_rules").select("rules").maybeSingle());
    if (r) return mergeRules(r.rules);
  } catch (e) { if (e.message !== REPORT_SQL) throw e; }
  try { return mergeRules(JSON.parse(localStorage.getItem(RULES_LS) || "null")); } catch { return mergeRules(null); }
}
export async function rulesSave(rules) {
  try { localStorage.setItem(RULES_LS, JSON.stringify(rules)); } catch { /* */ }
  const owner = await uid();
  await rq("tt_report_rules", () => T("tt_report_rules").upsert({ owner, rules, updated_at: nowIso() }, { onConflict: "owner" }));
  return true;
}

// ───────────────────────────── 외부 보고서 (매쓰플랫 PDF)
export async function extList(sid) {
  try {
    return await rq("tt_ext_reports", () => T("tt_ext_reports").select("id,student_id,source,period_start,period_end,month,template,path,name,totals,types,sheets,books,detail,comment,created_at")
      .eq("student_id", sid).eq("deleted", false).order("period_end", { ascending: false }));
  } catch (e) { if (e.message === REPORT_SQL) return null; throw e; }
}
// 올린 PDF → 읽은 초안 (저장 전 확인 · 고치기용)
export async function extParse(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const { text, pages } = await (await engine()).pdfText(buf);
  const d = parseExtText(text, file.name);
  return { ...d, raw_text: text.slice(0, 200000), pages, file_name: file.name };
}
export async function extSave(d, file = null) {
  if (!d.student_id) throw new Error("학생을 골라 주세요");
  if (!d.period_start || !d.period_end) throw new Error("기간을 넣어 주세요");
  let path = d.path || null;
  if (file && !path) {
    await uid();
    path = `reports/ext/${d.student_id}/${d.period_start}_${d.period_end}_${Date.now().toString(36)}.pdf`;
    await put(path, file, "application/pdf");
  }
  const row = { student_id: d.student_id, source: d.source || "mathflat", period_start: d.period_start, period_end: d.period_end,
    month: d.month || d.period_end.slice(0, 7), template: d.template || "", path, name: d.file_name || d.name || "", totals: d.totals || {}, types: d.types || [],
    sheets: d.sheets || [], books: d.books || [], detail: d.detail || {},
    comment: d.comment || "", updated_at: nowIso() };
  if (d.raw_text !== undefined) row.raw_text = d.raw_text || "";          // 고치기 때는 읽어 둔 원문을 그대로 둠
  if (d.id) return rq("tt_ext_reports", () => T("tt_ext_reports").update(row).eq("id", d.id).select("*").single());
  return rq("tt_ext_reports", () => T("tt_ext_reports").insert(row).select("*").single());
}
export async function extDelete(id) {
  return rq("tt_ext_reports", () => T("tt_ext_reports").update({ deleted: true, updated_at: nowIso() }).eq("id", id));
}

// ───────────────────────────── 원천 고르기 — 채점 데이터의 달(「몇 월 데이터」)을 먼저, 안 정한 것은 채점 일자를 보고
// 기간 앞뒤로 조금 넓게 보여 주고(늦게 채점한 것 · 미리 채점한 것), 넣은 달이 기간 안이거나(정한 것) 마지막 채점일이 기간 안이면(안 정한 것) 미리 골라 둔다.
const inside = (d, a, b) => !!d && d >= a && d <= b;
const inMonths = (m, a, b) => !!m && m >= String(a).slice(0, 7) && m <= String(b).slice(0, 7);
// 학생의 프린트 채점 전부(교재 말고) — 원천 고르기와 「달마다 푼 문항」이 함께 쓴다. 원천을 볼 때마다 새로 읽고, 2분 안에는 그것을 다시 쓴다
let smCache = null;
async function studentMarks(sid, fresh = false) {
  if (!fresh && smCache && smCache.sid === sid && Date.now() - smCache.at < 120000) return smCache.v;
  const gs = must(await T("tt_gradings").select("id,print_id,status,created_at,updated_at,attempt").eq("student_id", sid));
  const pids = [...new Set(gs.map((g) => g.print_id))];
  const prints = pids.length ? must(await T("tt_prints").select("id,code,title,kind,pages,shelf,options").in("id", pids)) : [];
  const pm = new Map(prints.map((p) => [p.id, p]));
  const gids = gs.filter((g) => pm.has(g.print_id) && !bookOf(pm.get(g.print_id))).map((g) => g.id);
  const [marks, sessions, months] = await Promise.all([marksOf(gids), sessionsOf(gids), roundMonthsOf(gids)]);
  const v = { gs, pm, gids, marks, sessions, months };
  smCache = { sid, at: Date.now(), v };
  return v;
}
export async function sources(sid, from, to) {
  const lo = shift(from, -45), hi = shift(to, 20);
  const { gs, pm, gids, marks, sessions, months } = await studentMarks(sid, true);
  const rounds = [];
  for (const gid of gids) {
    const g = gs.find((x) => x.id === gid), p = pm.get(g.print_id);
    const ms = marks.filter((m) => m.grading_id === gid), ss = sessions.filter((s) => s.grading_id === gid);
    const rm = roundMarks(ms, ss);
    for (const d of gradedDays(ms, ss)) {
      const month = months.get(`${gid}:${d.round}`)?.month || null;
      if (!inMonths(month, from, to) && (d.last < lo || d.first > hi)) continue;
      const n = [...(rm.get(d.round) || new Map()).values()].filter((x) => x.result !== "P").length;      // 넘어감 빼고
      if (!n) continue;
      rounds.push({ key: `${gid}:${d.round}`, gid, round: d.round, first: d.first, last: d.last, n, title: p.title + ((g.attempt || 1) > 1 ? ` (${g.attempt}차 응시)` : ""), attempt: g.attempt || 1, code: p.code, kind: p.kind,
        status: g.status, month, on: month ? inMonths(month, from, to) : inside(d.last, from, to) });
    }
  }
  rounds.sort((a, b) => a.last.localeCompare(b.last) || a.round - b.round);
  // 교재 채점 — 교재 · 채점한 날(기록에 넣을 날이 있으면 그날) · 차마다
  let books = null;
  const bm = await bq(() => T("tt_book_marks").select("print_id,item_id,round,result,day,report_day").eq("student_id", sid).gte("day", lo).lte("day", hi));
  if (bm) {
    const bpids = [...new Set(bm.map((m) => m.print_id))];
    const bp = bpids.length ? must(await T("tt_prints").select("id,code,title,options").in("id", bpids)) : [];
    const bpm = new Map(bp.map((p) => [p.id, p]));
    const by = new Map();
    for (const m of bm) {
      const day = m.report_day || m.day;
      const k = `${m.print_id}:${day}:${m.round}`;
      if (!by.has(k)) by.set(k, { key: k, pid: m.print_id, day, round: m.round, n: 0, x: 0, title: bpm.get(m.print_id)?.title || "교재", on: inside(day, from, to) });
      const o = by.get(k); o.n++; if (m.result === "X") o.x++;
    }
    books = [...by.values()].sort((a, b) => a.day.localeCompare(b.day) || a.round - b.round);
  }
  return { rounds, books, bookNote: bookTables ? "" : BOOK_SQL };
}
const shift = (d, k) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };

// ───────────────────────────── 달마다 푼 문항 — 지난달들(이 보고서 기간 앞)
// 그달로 등록한 보고서가 있으면 그 숫자(등록할 때 적어 둔 options.total), 없으면 기록에서:
//   그달 몫 외부 보고서의 푼 문항 + 강사도구에서 처음 채점한 문항(넣은 달, 안 정했으면 채점한 날; 외부 보고서 학습지와 같은 프린트는 뺌) + 교재 채점
// → Map(month → {n, from: "report" | "data"})
export async function monthHistory(sid, months, skipId = null) {
  const out = new Map();
  if (!months.length) return out;
  let reps = [];
  try { reps = await rq("tt_reports", () => T("tt_reports").select("id,status,options,period_start,period_end,done_at").eq("student_id", sid).eq("status", "done")); }
  catch (e) { if (e.message !== REPORT_SQL) throw e; }
  for (const r of [...reps].sort((a, b) => String(a.done_at || "").localeCompare(String(b.done_at || "")))) {
    if (r.id === skipId) continue;
    const m = r.options?.month || ownMonth(r.period_start, r.period_end, "");
    if (months.includes(m) && Number.isFinite(r.options?.total)) out.set(m, { n: r.options.total, from: "report" });
  }
  const need = months.filter((m) => !out.has(m)).sort();
  if (!need.length) return out;
  const cnt = new Map(need.map((m) => [m, 0]));
  const add = (m, n) => { if (cnt.has(m)) cnt.set(m, cnt.get(m) + n); };
  const exts = (await extList(sid)) || [];
  for (const e of exts) add(e.month || ownMonth(e.period_start, e.period_end, ""), e.totals?.n_items || 0);
  const sheets = exts.flatMap((e) => e.sheets || []);
  const { gs, pm, marks, sessions, months: rms } = await studentMarks(sid);
  const mBy = new Map(), sBy = new Map();
  for (const m of marks) { if (!mBy.has(m.grading_id)) mBy.set(m.grading_id, []); mBy.get(m.grading_id).push(m); }
  for (const x of sessions) { if (!sBy.has(x.grading_id)) sBy.set(x.grading_id, []); sBy.get(x.grading_id).push(x); }
  for (const g of gs) {
    const p = pm.get(g.print_id);
    if (!p || bookOf(p) || !mBy.has(g.id) || sheets.some((x) => sameSheet(x.name, p.title))) continue;
    const rm = roundMarks(mBy.get(g.id), sBy.get(g.id) || []);
    const seen = new Set();
    for (const r of [...rm.keys()].sort((a, b) => a - b)) for (const [seq, x] of rm.get(r)) {
      if (seen.has(seq) || x.result === "P") continue;         // 넘어감은 푼 것이 아님 — 나중 차에 처음 푼 달로 셈
      seen.add(seq);
      add(rms.get(`${g.id}:${r}`)?.month || String(localDay(x.at) || "").slice(0, 7), 1);
    }
  }
  const bm = await bq(() => T("tt_book_marks").select("print_id,item_id,round,day,report_day").eq("student_id", sid).gte("day", need[0] + "-01").lte("day", need[need.length - 1] + "-31"));
  if (bm) {
    const firstOf = new Map();
    for (const m of bm) { const k = `${m.print_id}:${m.item_id}`, o = firstOf.get(k); if (!o || m.round < o.round) firstOf.set(k, m); }
    for (const m of firstOf.values()) add(String(m.report_day || m.day).slice(0, 7), 1);
  }
  for (const [m, n] of cnt) out.set(m, { n, from: "data" });
  return out;
}

// 고른 채점들의 스캔본
export async function scansOf(gids) {
  const out = [];
  for (const gid of [...new Set(gids)]) for (const s of await scanList(gid)) out.push({ ...s, grading_id: gid });
  return out;
}

// ───────────────────────────── 짜기: 합산 · 달마다 · 발췌 후보 15
// picks = {ext:[id], rounds:["gid:r"], books:["pid:day:r"]}, off = 뺀 스캔 id
// opts = {anchor, gradeMap} — 학년 · 학기 비중용(curriculum.js) · reportId — 지난달 숫자에서 이 보고서 자신은 빼려고 · dupIds · history
export async function build(sid, period, picks, off = [], pool = 24, opts = {}) {
  const extAll = (await extList(sid)) || [];
  const ext = extAll.filter((e) => (picks.ext || []).includes(e.id));
  const chosen = new Set(picks.rounds || []);
  const gids = [...new Set([...chosen].map((k) => Number(k.split(":")[0])))];
  const gs = gids.length ? must(await T("tt_gradings").select("id,print_id,student_id,comment").in("id", gids)) : [];
  const prints = gs.length ? must(await T("tt_prints").select("id,code,title,sub,level,options,kind,pages,files").in("id", [...new Set(gs.map((g) => g.print_id))])) : [];
  const pm = new Map(prints.map((p) => [p.id, p]));
  const [marks, sessions, rmonths] = await Promise.all([marksOf(gids), sessionsOf(gids), roundMonthsOf(gids)]);
  const itemCache = new Map();
  const G = [];
  for (const g of gs) {
    const p = pm.get(g.print_id);
    if (!itemCache.has(p.id)) itemCache.set(p.id, await itemsOf(p.id));
    const rm = roundMarks(marks.filter((m) => m.grading_id === g.id), sessions.filter((s) => s.grading_id === g.id));
    const byRound = new Map();
    for (const [r, m] of keepRounds(rm, g.id, chosen)) {
      const mm = new Map();
      for (const [seq, x] of m) mm.set(seq, { result: x.result, taught: !!x.taught, starred: !!x.starred, day: localDay(x.at) });
      byRound.set(r, mm);
    }
    // 매쓰플랫에서도 채점해 외부 보고서에 이미 들어간 프린트 — 학습량에서는 뺀다
    // opts.dupIds = 강사가 「매쓰플랫과 겹침」으로 정한 채점(제목이 달라 자동으로 못 찾은 것)
    const dup = (opts.dupIds || []).includes(g.id) || ext.some((e) => (e.sheets || []).some((x) => sameSheet(x.name, p.title)));
    const mo = new Map([...byRound.keys()].map((r) => [r, rmonths.get(`${g.id}:${r}`)?.month || null]));     // 차마다 넣은 달
    // 프린트 표시 — 학년 · 학기 찾기에 씀(부제 「4-1 큰 수」 · 초등/중등 · 보관함 학년)
    const lv = p.level === "중등" ? "중" : p.level === "초등" ? "초" : "", gr = /^(초|중)[1-6]$/.test(p.options?.library?.grade || "") ? p.options.library.grade : "";
    const cu = p.options?.curriculum || {};            // 프린트 화면에서 정한 학년 · 학기(· 단원)
    const diff = PRINT_DIFFS.includes(p.options?.difficulty) ? p.options.difficulty : "";     // 프린트 화면에서 정한 난이도(정답률이 없는 문항에 씀)
    G.push({ id: g.id, dup, comment: g.comment || "", print: { title: p.title, sub: p.sub || "", lv, gr, set: cu.g || "", setNo: cu.g && cu.no != null ? cu.no : null, diff, code: p.code, kind: p.kind, pages: p.pages || 1 },
      items: itemCache.get(p.id), byRound, months: mo });
  }
  // 교재 채점
  const books = [], bookFiles = [];
  const bkeys = new Set(picks.books || []);
  if (bkeys.size && bookTables) {
    const bpids = [...new Set([...bkeys].map((k) => Number(k.split(":")[0])))];
    const bm = (await bq(() => T("tt_book_marks").select("print_id,item_id,round,result,day,report_day,scan_id").eq("student_id", sid).in("print_id", bpids))) || [];
    const sel = bm.filter((m) => bkeys.has(`${m.print_id}:${m.report_day || m.day}:${m.round}`));
    const iids = [...new Set(sel.map((m) => m.item_id))];
    const bi = iids.length ? (await bq(() => T("tt_book_items").select("id,print_id,page,label,topic,crop").in("id", iids))) || [] : [];
    const bim = new Map(bi.map((i) => [i.id, i]));
    const bp = must(await T("tt_prints").select("id,title").in("id", bpids));
    for (const p of bp) {
      const rows = sel.filter((m) => m.print_id === p.id);
      const per = new Map();
      for (const m of [...rows].sort((a, b) => a.round - b.round)) {
        const o = per.get(m.item_id) || { id: m.item_id, first: null, final: null, day: m.report_day || m.day };
        if (!o.first) o.first = m.result;
        o.final = m.result;
        per.set(m.item_id, o);
      }
      const items = [...per.values()].map((o) => ({ ...o, topic: bim.get(o.id)?.topic || "", label: `${bim.get(o.id)?.page ?? ""}쪽 ${bim.get(o.id)?.label || ""}`.trim() }));
      books.push({ title: p.title, items });
      // 교재 문항 그림 자리(crop)가 있는 것만 발췌 후보로
      const byScan = new Map();
      for (const it of items) {
        const c = bim.get(it.id)?.crop;
        if (!c || !c.scan_id || off.includes(c.scan_id)) continue;
        if (!byScan.has(c.scan_id)) byScan.set(c.scan_id, []);
        byScan.get(c.scan_id).push({ ...it, page_index: c.page_index || 0, box: c.box });
      }
      for (const [scanId, its] of byScan) bookFiles.push({ scan: { id: scanId, round: null }, title: p.title, items: its });
    }
  }
  // 다시 읽지 않고 합산만 다시(학년 · 학기를 정해 줄 때) — resum(opts)
  const resum = (o = opts) => {
    const sm = summarize(ext, G, books, o);
    for (const m of sm.mainPrints) m.sheet = prints.find((p) => p.code === m.code)?.files?.sheet || null;         // 첫 쪽 그림으로 보여 줄 시험지
    return sm;
  };
  const summary = resum(opts);
  // 달마다 학습량 — 외부 보고서는 기간 끝 달에, 강사도구 기록은 문항마다 처음 매긴 차의 넣은 달(「몇 월 데이터」), 안 정했으면 처음 채점한 날
  const rows = [];
  for (const e of ext) rows.push({ day: (e.month ? e.month + "-15" : e.period_end), src: "ext", n: e.totals?.n_items || 0 });   // 외부 보고서는 한 달 몫
  for (const g of G) if (!g.dup) for (const s of itemStates(g)) {
    const mo = s.first ? g.months.get(s.firstRound) : null;
    if (s.first && (mo || s.firstDay)) rows.push({ day: mo ? mo + "-15" : s.firstDay, src: "prints", n: 1 });
  }
  for (const b of books) for (const it of b.items) if (it.first) rows.push({ day: it.day, src: "books", n: 1 });
  // 여섯 달(꺾은선) — 이 보고서의 달은 고른 것으로, 그 앞의 달은 등록한 보고서(없으면 기록)로 (reportcore.monthPlan · monthLine)
  let hist = new Map();
  try { hist = await monthHistory(sid, monthPlan(period).past, opts.reportId || null); } catch { hist = new Map(); }
  // opts.history = {「2026-09」: 문항 수} — 앱 밖(예전 매쓰플랫 보고서)에서 옮겨 둔 지난달 숫자. 등록한 보고서가 있는 달은 그쪽이 먼저
  for (const [m, n] of Object.entries(opts.history || {})) if (Number.isFinite(n) && (!hist.has(m) || hist.get(m).from === "data")) hist.set(m, { n, from: "report" });
  const months = monthLine(rows, period, summary.vol, hist);
  // 발췌 후보 — 고른 채점의 스캔본(뺀 것 말고)
  const scans = (await scansOf(gids)).filter((s) => !off.includes(s.id));
  const repeat = await repeatMap(sid, gids);
  const files = [];
  for (const g of G) for (const s of scans.filter((x) => x.grading_id === g.id)) files.push({ scan: s, gid: g.id, comment: g.comment, print: g.print, states: itemStates(g), repeat });
  const cands = pickCandidates(files, bookFiles, pool);
  const detail = Object.assign({}, ...ext.map((e) => e.detail || {}));
  const tests = await trendFor(sid, ownMonth(period.start, period.end, ""), 6);     // 최근 6개월 테스트(표가 없으면 null)
  return { summary, resum, months, cands, detail, tests, dup: G.filter((g) => g.dup).map((g) => g.id),
    ext: ext.map((e) => ({ id: e.id, period_start: e.period_start, period_end: e.period_end, month: e.month, totals: e.totals, n_types: (e.types || []).length })),
    gradings: G.map((g) => ({ id: g.id, title: g.print.title, code: g.print.code })), n_scans: scans.length };
}

// 고른 채점 밖(같은 학생의 다른 채점)에서 같은 문항(해시)을 틀린 횟수
async function repeatMap(sid, gids) {
  const gs = must(await T("tt_gradings").select("id,print_id").eq("student_id", sid));
  const others = gs.filter((g) => !gids.includes(g.id));
  if (!others.length) return new Map();
  const xs = await all(() => T("tt_marks").select("grading_id,seq").in("grading_id", others.map((g) => g.id)).eq("result", "X"));
  if (!xs.length) return new Map();
  const pids = [...new Set(others.filter((g) => xs.some((x) => x.grading_id === g.id)).map((g) => g.print_id))];
  const items = await all(() => T("tt_print_items").select("print_id,seq,hash").in("print_id", pids));
  const hm = new Map(items.map((i) => [i.print_id + ":" + i.seq, i.hash]));
  const gp = new Map(others.map((g) => [g.id, g.print_id]));
  const seen = new Set(), out = new Map();
  for (const x of xs) {
    const h = hm.get(gp.get(x.grading_id) + ":" + x.seq);
    const k = x.grading_id + ":" + h;
    if (!h || seen.has(k)) continue;
    seen.add(k);
    out.set(h, (out.get(h) || 0) + 1);
  }
  return out;
}
