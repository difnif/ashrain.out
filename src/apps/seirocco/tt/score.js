// 시록고 강사도구 — 배점 점수(모의고사 · 시험): 문항 배점으로 점수 환산 · 부분점수 · 감점 (순수 함수, node --test tests/ttscore.test.mjs)
//
// 점수를 세는 프린트 = 문항 배점이 있고 모두 1점은 아닌 것(모두 1점이면 맞은 개수와 같아 따로 보이지 않음).
// 문항 줄 하나의 점수:
//   맞음(O · 풀어 줌) = 배점, 틀림(X) · 안 풂(U) = 0.
//   부분점수(score)를 적었으면 맞음 · 틀림과 상관없이 그 점수(0 ~ 배점). 감점(deduct)은 그 점수에서 뺀다(0 아래로는 안 감).
//   안 매김 · 넘어감(P)은 아직 세지 않는다(남음).
// 하위 문제로 나눈 문제(「서2 (1)」 「서2 (2)」 — 같은 문제 그림):
//   줄마다 배점이 있으면 그대로. 첫 줄에만 문제 배점이 있으면(나누기 전 배점) 보관함 등록 정보의 하위 문제 배점(part_points)으로 나누고,
//   그것도 없으면 고르게 나눈 어림(est). 문제 점수는 문제 배점을 넘지 않는다.
import { groupProblems } from "./parts.js";
import { currentMarks, roundOfSession } from "./logic.js";

export const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
export const roundPts = (x) => Math.round((Number(x) || 0) * 100) / 100;
export const fmtPts = (x) => (x === null || x === undefined || x === "" ? "" : String(roundPts(x)));

// 보관함 등록 정보(tt_prints.options.library.manifest)의 하위 문제 배점 — { "서2": [3, 4] }
export function partPointsOf(options) {
  const items = options && options.library && options.library.manifest && options.library.manifest.items;
  const out = {};
  if (!Array.isArray(items)) return out;
  for (const mi of items) {
    if (!mi || !Array.isArray(mi.part_points)) continue;
    const pp = mi.part_points.map(num);
    if (pp.length >= 2 && pp.every((x) => x !== null && x >= 0)) out[String(mi.no ?? "").trim()] = pp;
  }
  return out;
}

// 문항 줄 → 배점 지도. 점수를 세지 않는 프린트면 null.
// { items: Map(seq → { pts, est, cap, g }), groups: Map(문제 첫 줄 seq → { max, seqs, est, base }), max, est }
//   pts = 그 줄 배점, cap = 부분점수로 적을 수 있는 가장 큰 점수(어림이면 문제 배점), g = 그 줄의 문제(첫 줄 seq)
export function pointsMap(items, partPts = {}) {
  const rows = (items || []).filter((it) => it && Number.isInteger(Number(it.seq)));
  const known = rows.map((it) => num(it.points)).filter((x) => x !== null);
  if (!known.length || known.every((x) => x === 1) || !(known.reduce((a, b) => a + b, 0) > 0)) return null;
  const byItem = new Map(), groups = new Map();
  let max = 0, est = false;
  for (const g of groupProblems(rows)) {
    const own = g.rows.map((r) => num(r.points));
    const first = g.rows[0].seq;
    const P = own.reduce((a, x) => a + (x || 0), 0);
    let pts, ge = false;
    if (!g.parts || own.every((x) => x !== null)) pts = own.map((x) => x || 0);
    else {
      const pp = partPts && partPts[g.base];
      if (pp && pp.length === g.rows.length && Math.abs(pp.reduce((a, b) => a + b, 0) - P) < 1e-6) pts = pp.slice();
      else { pts = g.rows.map(() => P / g.rows.length); ge = P > 0; }
    }
    g.rows.forEach((r, k) => byItem.set(r.seq, { pts: pts[k], est: ge, cap: ge ? P : pts[k], g: first }));
    groups.set(first, { max: P, seqs: g.rows.map((r) => r.seq), est: ge, base: g.base });
    max += P;
    if (ge) est = true;
  }
  return { items: byItem, groups, max: roundPts(max), est };
}

// 한 문항 줄의 점수 — 셀 수 없으면(안 매김 · 넘어감) null. ip = 배점 지도의 그 줄
export function itemScore(ip, mk) {
  const r = mk && mk.result;
  if (r === "U") return 0;
  if (r !== "O" && r !== "X") return null;
  const pts = ip ? ip.pts : 0, cap = ip ? ip.cap : 0;
  const sc = num(mk.score);
  const base = sc !== null ? Math.min(Math.max(sc, 0), cap) : r === "O" ? pts : 0;
  return Math.max(0, base - Math.max(0, num(mk.deduct) || 0));
}
// 부분점수 · 감점을 적을 수 있는 기록(맞음 · 틀림)
export const canPoint = (mk) => !!mk && (mk.result === "O" || mk.result === "X");

// 점수 — markOf(seq) → 그 문항 줄의 기록(없으면 null).
// { got, max, n(센 줄), left(안 매김 · 넘어감 줄), partial(부분점수 적은 줄), deduct(감점 합), est(어림 배점이 점수에 들어감) }
export function scoreOf(pm, markOf) {
  if (!pm) return null;
  let got = 0, n = 0, left = 0, partial = 0, deduct = 0, est = false;
  for (const G of pm.groups.values()) {
    let gs = 0, plain = 0;
    for (const seq of G.seqs) {
      const mk = markOf(seq);
      const v = itemScore(pm.items.get(seq), mk);
      if (v === null) { left++; continue; }
      n++;
      gs += v;
      if (!canPoint(mk)) continue;
      if (num(mk.score) !== null) partial++;
      else if (mk.result === "O") plain++;
      deduct += Math.max(0, num(mk.deduct) || 0);
    }
    got += Math.min(gs, G.max);
    if (G.est && plain > 0 && plain < G.seqs.length) est = true;      // 맞은 하위 문제의 점수가 고르게 나눈 어림
  }
  return { got: roundPts(got), max: pm.max, n, left, partial, deduct: roundPts(deduct), est };
}

// r차까지의 기록으로 본 문항마다의 결과(r차 이하에서 기록이 있는 가장 늦은 차) — Map(seq → 기록)
export function marksUpTo(marks, sessions, r) {
  const rs = roundOfSession(sessions);
  return currentMarks(marks.filter((m) => (rs.get(m.session_no) || 1) <= r), sessions);
}
// 차마다의 점수(그 차까지 매긴 결과로) — 1차 = 처음 푼 점수, 마지막 차 = 지금 점수. 점수를 세지 않는 프린트면 null
export function gradingScores(pm, marks, sessions) {
  if (!pm) return null;
  const nr = Math.max(1, ...(sessions || []).map((s) => s.round || 1));
  const rounds = [];
  for (let r = 1; r <= nr; r++) {
    const cm = marksUpTo(marks, sessions || [], r);
    rounds.push({ round: r, ...scoreOf(pm, (seq) => cm.get(seq) || null) });
  }
  return { score1: rounds[0], score: rounds[rounds.length - 1], rounds };
}
// 목록용 — { score(지금), score1(1차) } · 점수를 세지 않는 프린트면 {}
export function scoreBrief(pm, marks, sessions) {
  const s = gradingScores(pm, marks, sessions);
  return s ? { score: s.score, score1: s.score1 } : {};
}

// 화면이 들고 있는 문항(it.mark · it.rounds[{round, result, score, deduct …}])으로 — r 없으면 지금, 있으면 r차까지
export function itemsScore(pm, items, r = null) {
  if (!pm) return null;
  const by = new Map((items || []).map((it) => [it.seq, it]));
  return scoreOf(pm, (seq) => {
    const it = by.get(seq);
    if (!it) return null;
    if (r === null) return it.mark || null;
    const xs = (it.rounds || []).filter((x) => x.round <= r);
    return xs.length ? xs[xs.length - 1] : null;
  });
}

// 「72점」 · 「72.5 / 100점」
export const scoreText = (s, withMax = false) => (!s ? "" : `${fmtPts(s.got)}${withMax ? ` / ${fmtPts(s.max)}` : ""}점`);
