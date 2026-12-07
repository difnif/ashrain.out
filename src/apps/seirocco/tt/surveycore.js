// 시록고 강사도구 — 정답 없는 설문 프린트(등록 정보 survey: true — 「어떤 질문이 더 좋을까?」 JAY-D9B · 7FQ-8M7 …) 도우미(순수 함수)
//   설문 프린트는 O/X 채점(tt_gradings · tt_marks)을 열지 않고, 학생이 고른 기호 · 쓴 글 · 까닭을 문항마다 tt_responses 한 줄로 남긴다
//   (supabase/2026-12_tt_responses.sql). 학생이 무엇을 골랐는지가 데이터 — 맞음 · 틀림을 매기지 않는다.
//   정답이 있는 문항(중등판의 숨은 문해력 확인 · 함정 문항)만 고른 것을 정답과 견줘 「확인 문항」으로 따로 센다.
//   문항 정보는 등록할 때 options.survey(간추린 것), 그 전에 등록한 것이면 보관함 등록 정보(options.library.manifest)에서 읽는다.

const CIRC = { "①": "1", "②": "2", "③": "3", "④": "4", "⑤": "5", "⑥": "6", "⑦": "7", "⑧": "8", "⑨": "9" };
export const PICK_MAX = 20, TEXT_MAX = 2000, WHY_MAX = 1000;
const cut = (s, n) => String(s ?? "").slice(0, n);

/** 등록 정보(manifest) → 간추린 설문 정보 { v, items:[{ no, rec:"pick"|"free", opts:[], txt:[] }] } — 설문이 아니면 null */
export function compactSurvey(man) {
  if (!man || !man.survey || !Array.isArray(man.items) || !man.items.length) return null;
  return {
    v: 1,
    items: man.items.map((mi, i) => {
      const opts = (Array.isArray(mi.options) ? mi.options : []).map((o) => String(o));
      const free = mi.record === "free" || (!opts.length && mi.record !== "pick");
      return { no: String(mi.no ?? i + 1), rec: free || !opts.length ? "free" : "pick", opts: free ? [] : opts,
        txt: free ? [] : (Array.isArray(mi.option_text) ? mi.option_text : []).map((t) => String(t ?? "")) };
    }),
  };
}
/** 설문 정보 — options.survey, 없으면 보관함 등록 정보에서. 설문이 아니면 null */
export function surveyInfo(opts) {
  if (!opts || typeof opts !== "object") return null;
  if (opts.survey && Array.isArray(opts.survey.items) && opts.survey.items.length) return opts.survey;
  return compactSurvey(opts.library && opts.library.manifest);
}
/** 설문 프린트인가 (프린트 줄의 options) */
export const surveyOn = (opts) => !!surveyInfo(opts);

/** 문항 줄(tt_print_items, seq 차례) + 설문 정보 → 화면 문항 [{ seq, label, png, rec, opts, optl, answer }]
 *  번호(label = 등록 정보 no)로 맞추고, 없으면 같은 차례. answer 는 정답이 있는 확인 문항만(고르는 문항은 「1」~「5」로 들어 있음) */
export function surveyItems(opts, items) {
  const sv = surveyInfo(opts);
  if (!sv) return [];
  const byNo = new Map(sv.items.map((x) => [String(x.no), x]));
  return (items || []).map((it, k) => {
    const s = byNo.get(String(it.label)) || sv.items[k] || null;
    const opts2 = s && s.rec === "pick" ? s.opts || [] : [];
    const txt = (s && s.txt) || [];
    return {
      seq: it.seq, label: String(it.label || it.seq), png: it.png || null,
      rec: opts2.length ? "pick" : "free", opts: opts2,
      optl: opts2.map((o, j) => (txt[j] && txt[j] !== o ? `${o} ${txt[j]}` : o)),
      answer: String(it.answer ?? "").trim(),
    };
  });
}

/** 응답 한 줄을 넣을 꼴로 — 길이 자르기 · 고를 수 없는 기호는 비움. 다 비었으면 null(그 줄을 지움) */
export function cleanResponse(it, b = {}) {
  const pick = it && it.rec === "pick" && it.opts.includes(String(b.pick ?? "")) ? String(b.pick) : "";
  const row = { pick: cut(pick, PICK_MAX), text: cut(it && it.rec === "free" ? String(b.text ?? "").trim() : "", TEXT_MAX),
    why: cut(String(b.why ?? "").trim(), WHY_MAX), blank: !!b.blank && !pick && !String(b.text ?? "").trim() };
  return row.pick || row.text || row.why || row.blank ? row : null;
}
/** 기록했나 — 고른 기호 · 쓴 글이 있거나, 학생이 비워 둔 것으로 적었으면 */
export const isRecorded = (it, r) => !!r && (!!r.blank || (it.rec === "pick" ? !!r.pick : !!String(r.text || "").trim()));

/** 확인 문항(정답이 있는 고르는 문항) 견주기 — 맞음 true · 틀림 false · 견줄 수 없음 null */
export function checkPick(it, pick) {
  if (!it || it.rec !== "pick" || !it.answer || !pick) return null;
  const a = String(it.answer).trim(), p = String(pick).trim();
  return a === p || CIRC[p] === a || CIRC[a] === p;
}
/** 정답이 있는 문항 — 고르는 문항(①~⑤로 견줌) · 쓰는 문항(예상 답을 옆에 보여 줌) */
export const isCheck = (it) => !!(it && it.answer);

/** 한 학생 응답 요약 — resp: Map(seq → 줄) 또는 [줄] */
export function surveySummary(items, resp) {
  const m = resp instanceof Map ? resp : new Map((resp || []).map((r) => [r.seq, r]));
  let done = 0, blank = 0, chk = 0, ok = 0;
  const nCheck = items.filter((it) => isCheck(it) && it.rec === "pick").length;
  for (const it of items) {
    const r = m.get(it.seq);
    if (isRecorded(it, r)) done++;
    if (r && r.blank) blank++;
    const c = r ? checkPick(it, r.pick) : null;
    if (c !== null) { chk++; if (c) ok++; }
  }
  return { total: items.length, done, blank, n_check: nCheck, chk, ok };
}

/** 문항별 모아 보기 — rows: [{ student_id, seq, pick, text, why, blank }] → [{ seq, label, rec, counts:[[기호, 수]], blank, notes:[{ sid, pick, text, why }] }] */
export function tallyItems(items, rows) {
  const by = new Map(items.map((it) => [it.seq, { seq: it.seq, label: it.label, rec: it.rec, answer: it.answer, counts: new Map(it.opts.map((o) => [o, 0])), blank: 0, notes: [] }]));
  for (const r of rows || []) {
    const t = by.get(r.seq);
    if (!t) continue;
    if (r.blank) t.blank++;
    if (r.pick && t.counts.has(r.pick)) t.counts.set(r.pick, t.counts.get(r.pick) + 1);
    if ((r.text && String(r.text).trim()) || (r.why && String(r.why).trim())) t.notes.push({ sid: r.student_id, pick: r.pick || "", text: r.text || "", why: r.why || "" });
  }
  return [...by.values()].map((t) => ({ ...t, counts: [...t.counts.entries()] }));
}

/** 표 내려받기(CSV) — 학생 · 문항마다 한 줄. names: Map(sid → 이름) */
export function responsesCsv(items, rows, names) {
  const q = (v) => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const byItem = new Map(items.map((it) => [it.seq, it]));
  const out = [["학생", "번호", "고른 것", "쓴 글", "까닭", "비움", "확인 문항"].join(",")];
  const sorted = (rows || []).slice().sort((a, b) => String(names.get(a.student_id) || "").localeCompare(String(names.get(b.student_id) || ""), "ko") || a.seq - b.seq);
  for (const r of sorted) {
    const it = byItem.get(r.seq);
    if (!it) continue;
    const c = checkPick(it, r.pick);
    out.push([names.get(r.student_id) || r.student_id, it.label, r.pick || "", r.text || "", r.why || "", r.blank ? "비움" : "", c === null ? "" : c ? "맞음" : "틀림"].map(q).join(","));
  }
  return "﻿" + out.join("\r\n") + "\r\n";
}
