// ashrain.out — 여러 차 채점 숙제(#/hw/check/<코드>, pages/hw/HwDesk.jsx) — 순수 부분 (2026-12-23)
// 흐름(Park 12-23): 이름 넣고 확인(선생님 명단에 있는 이름만 · 로그인할지 물어봄) → 푼 쪽을 찍어 1차 채점(정답은 안 보여 줌)
//   → 틀린 문항만 다시 풀어 2차 · 3차 채점(빈 종이에 번호와 답만 적어도 됨) → 다 맞으면 오답 풀이 끝: 선생님 강사도구에 알림이 쌓이고, 이어진 프린트가 열린다.
// 어느 프린트가 이 흐름인지는 등록 정보(manifest.hw)가 정한다:
//   hw: { until?: "2027-01-04"(그날 밤까지 — 없으면 늘 열림), flow: "rounds", form?: "simplest"(덜 간단히 한 답은 틀림), next?: "다 끝내면 열리는 프린트 코드",
//         need?: "먼저 끝내야 하는 프린트 코드", sheet?: "학생용"(앱에서 열어 줄 문제지 파일의 역할), help?: { concept: [{ t, lines[] }], steps: [{ t, rule, ex: [[줄…]…] }] } }
// 서버: api/_lib/gradereq.js(op desk · start · finish) — 이 파일은 DOM · 네트워크 없음.
import { currentMarks } from "../apps/seirocco/tt/logic.js";

export const DESK_FLOW = "rounds";
export const isDesk = (hw) => !!hw && hw.flow === DESK_FLOW;

/**
 * 강사도구 채점 기록 → 지금 어디까지 했나 (SQL tt_req_apply 가 차를 정하는 규칙과 같음)
 * items [{ seq, label }] · grading { id, status } | null · sessions [{ no, round, targets, ended_at }] · marks [{ id, seq, result, session_no }]
 * → { stage: "new"(아직) | "open"(이번 차에 남은 문항이 있음) | "retry"(다음 차를 받을 차례) | "done"(다 맞음), round(지금 · 다음에 받을 차), seqs(이번에 낼 문항), n, ok, last(마지막으로 끝난 차) }
 */
export function deskState({ items = [], grading = null, sessions = [], marks = [] }) {
  const all = items.map((it) => it.seq), has = new Set(all), n = all.length;
  if (!grading) return { stage: "new", round: 1, seqs: all, n, ok: 0, last: 0 };
  const cur = currentMarks(marks, sessions);
  const ok = all.filter((q) => cur.get(q)?.result === "O").length;
  const s = [...sessions].sort((a, b) => b.no - a.no)[0];
  const maxRound = Math.max(1, ...sessions.map((x) => x.round || 1));
  if ((s && !s.ended_at) || grading.status !== "done") {
    const round = s?.round || 1, nos = new Set(sessions.filter((x) => (x.round || 1) === round).map((x) => x.no));
    const got = new Set(marks.filter((m) => nos.has(m.session_no)).map((m) => m.seq));
    const seqs = (Array.isArray(s?.targets) && s.targets.length ? s.targets.filter((q) => has.has(q)) : all).filter((q) => !got.has(q));
    return { stage: got.size ? "open" : round > 1 ? "retry" : "new", round, seqs, n, ok, last: round - 1 };
  }
  const wrong = all.filter((q) => ["X", "U", "P"].includes(cur.get(q)?.result));
  return wrong.length ? { stage: "retry", round: maxRound + 1, seqs: wrong, n, ok, last: maxRound } : { stage: "done", round: maxRound, seqs: [], n, ok, last: maxRound };
}

/**
 * 화면에 보일 차수 — 끝낸 차(✓)와 지금 받을 차 하나만. 다음 차는 이번 차를 끝내고 틀린 문항이 남아야 생긴다(Park 2026-12-24:
 * 「처음에는 1차 채점만 보이고, 완료하면 2차 채점이 뜨고, 오답이 또 남으면 3차」). s: 서버가 준 상태 { stage, round, last }
 * → [{ r, st: "ok"(끝냄) | "on"(지금 받을 차) }]
 */
export function roundChips(s) {
  const done = s?.stage === "done", last = Math.max(0, Number(s?.last) || 0);
  const top = done ? Math.max(1, last) : Math.max(1, Number(s?.round) || 1, last);
  return Array.from({ length: top }, (_, i) => i + 1).map((r) => ({ r, st: r <= last ? "ok" : "on" }));
}

const str = (x, n) => String(x ?? "").slice(0, n);
/** 등록 정보의 개념 · 예제 — 모양을 가다듬어 화면에 보낼 것만 */
export function cleanHelp(h) {
  if (!h || typeof h !== "object") return null;
  const concept = (Array.isArray(h.concept) ? h.concept : []).map((c) => ({ t: str(c?.t, 60), lines: (c?.lines || []).map((l) => str(l, 300)).slice(0, 10) })).filter((c) => c.t || c.lines.length).slice(0, 12);
  const steps = (Array.isArray(h.steps) ? h.steps : []).map((s) => ({ t: str(s?.t, 60), rule: str(s?.rule, 300), ex: (s?.ex || []).map((e) => (e || []).map((l) => str(l, 300)).slice(0, 8)).filter((e) => e.length).slice(0, 4) })).filter((s) => s.t).slice(0, 14);
  return concept.length || steps.length ? { concept, steps } : null;
}
/** 해설(보관함 options.library.explain — 프린트 저장소 solutions/<코드>.json) — 문항마다 발문 · 답 · 풀이 줄. 둔 프린트만 「해설 확인하기」가 열린다(Park 2026-12-24, 저학년 — 어른이 봐 주는 숙제) */
export function cleanExplain(x) {
  const items = (Array.isArray(x?.items) ? x.items : []).slice(0, 300)
    .map((it) => ({ no: str(it?.no, 12), q: str(it?.q, 600), a: str(it?.a, 200), s: (Array.isArray(it?.s) ? it.s : []).map((l) => str(l, 300)).filter(Boolean).slice(0, 16) }))
    .filter((it) => it.no && (it.a || it.s.length));
  return items.length ? items : null;
}
/** 문항 번호 묶기 — [1,2,3,7] → 「1~3, 7」 (번호가 숫자인 것만 묶음) */
export function groupLabels(labels) {
  const out = [];
  for (const l of labels || []) {
    const v = /^\d+$/.test(l) ? Number(l) : null, p = out[out.length - 1];
    if (v != null && p && p.b != null && v === p.b + 1) p.b = v;
    else out.push(v != null ? { a: v, b: v } : { s: l });
  }
  return out.map((x) => (x.s != null ? x.s : x.a === x.b ? String(x.a) : x.b === x.a + 1 ? `${x.a}, ${x.b}` : `${x.a}~${x.b}`)).join(", ");
}
export const untilKo = (u) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(u || "")); return m ? `${+m[2]}월 ${+m[3]}일(${"일월화수목금토"[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]})` : ""; };
/** 마감까지 남은 날(한국 날짜) — 오늘이 마감이면 0 */
export const daysLeft = (u, now = Date.now()) => { const t = Date.parse(`${u}T00:00:00+09:00`); return Number.isFinite(t) ? Math.round((t - (Math.floor((now + 9 * 3600e3) / 864e5) * 864e5 - 9 * 3600e3)) / 864e5) : null; };

// ── 로그인하고 돌아오기 — 숙제 화면에서 「로그인하기」를 누르면 여기 적어 두고, 로그인이 끝나면 그 화면으로(App.jsx) ──
const BACK = "ash.back";
export function setBack(hash) { try { sessionStorage.setItem(BACK, JSON.stringify({ h: hash, t: Date.now() })); } catch { /* */ } }
export function backHash(now = Date.now()) {
  try { const b = JSON.parse(sessionStorage.getItem(BACK) || "null"); return b && /^#\/hw\//.test(b.h) && now - b.t < 30 * 60000 ? b.h : ""; } catch { return ""; }
}
export function clearBack() { try { sessionStorage.removeItem(BACK); } catch { /* */ } }
