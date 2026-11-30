// ashrain.out — 연습문제 출제 규칙 · 순수 함수 (DOM · Supabase 없음 · 결정적) — 2026-11-30
// 연습문제(#/solve/set/<개념[+개념…]>) 의 「출제하기」가 쓰는 계산을 한곳에 둔다 (node 테스트: tests/practiceMix.test.mjs).
//   ① 난이도 5단계(하 · 중하 · 중 · 중상 · 상 = difficulty 1 ~ 5) — 학생이 넣은 비율(%)을 문항 수로 나눈다(최대 나머지 방식)
//   ② 문항 수 5 ~ 40
//   ③ 복습 섞기 — 예전에 푼 문제를 망각 곡선 · 비슷한 유형(같은 틀) 오답률 · 난이도로 골라 다시 낸다
//   ④ 추천 조합 — 기록이 넉넉하면 약한 개념 5 ~ 10개, 아니면 꾹 누른 개념의 관련 개념(같은 단원 앞뒤)
//   ⑤ 출제 안내 문장 — 출제 전에 화면 하단에 그대로 보여 준다(무엇을 · 왜 다시 내는지)

export const LEVELS = [
  { d: 1, label: "하" }, { d: 2, label: "중하" }, { d: 3, label: "중" }, { d: 4, label: "중상" }, { d: 5, label: "상" },
];
export const N_MIN = 5, N_MAX = 40;
export const N_CHIPS = [5, 10, 20, 30, 40];
export const PCT_PRESETS = [
  { key: "even", label: "고르게", pct: [20, 20, 20, 20, 20] },
  { key: "base", label: "기초 다지기", pct: [40, 30, 20, 10, 0] },
  { key: "real", label: "실전", pct: [10, 20, 40, 20, 10] },
  { key: "hard", label: "도전", pct: [0, 10, 20, 35, 35] },
];
export const DEFAULT_MIX = { n: 10, qtype: "all", pct: [20, 20, 20, 20, 20], review: true };

const clampInt = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v) || 0)));

export function normalizeMix(raw) {
  const c = raw && typeof raw === "object" ? raw : {};
  const pct = Array.isArray(c.pct) && c.pct.length === 5 ? c.pct.map((x) => clampInt(x, 0, 100)) : DEFAULT_MIX.pct.slice();
  return {
    n: clampInt(c.n ?? DEFAULT_MIX.n, N_MIN, N_MAX),
    qtype: ["all", "choice", "short"].includes(c.qtype) ? c.qtype : "all",
    pct: pct.some((x) => x > 0) ? pct : DEFAULT_MIX.pct.slice(),
    review: c.review !== false,
  };
}
export const pctSum = (pct) => (pct || []).reduce((s, x) => s + (Number(x) || 0), 0);

/** 비율(%) → 단계별 문항 수 (합이 n). 비율 합이 100 이 아니어도 비율대로 나눈다(최대 나머지 방식) */
export function quotas(n, pct) {
  const p = (pct || []).map((x) => Math.max(0, Number(x) || 0));
  const s = p.reduce((a, b) => a + b, 0) || 1;
  const raw = p.map((x) => (x / s) * n);
  const q = raw.map(Math.floor);
  let left = n - q.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), p[i], i]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2] - b[2]);
  for (let k = 0; left > 0 && k < order.length; k++, left--) q[order[k][2]]++;
  return q;
}

/** 한 단계가 모자랄 때 빌려 올 이웃 차례 — 가까운 단계부터, 같은 거리면 쉬운 쪽 먼저 */
export const neighborsOf = (d) => [d - 1, d + 1, d - 2, d + 2, d - 3, d + 3, d - 4, d + 4].filter((x) => x >= 1 && x <= 5);

// ── 망각 곡선 ────────────────────────────────────────────────────────────────
const DAY = 86400000;
/**
 * 문항 하나의 풀이 기록 → 지금 기억이 남아 있을 정도 R(0 ~ 1) 와 안정도 S(일).
 *   R = exp(−경과일 / S)   (에빙하우스 꼴)
 *   S: 마지막이 오답이면 1일, 정답이면 3일에서 시작해 연속 정답마다 2.5배(3 → 7.5 → 19 …)
 *      어려운 문항(난이도 4 · 5)은 덜 오래 간다(× 0.8 · 0.65), 쉬운 문항(1)은 더(× 1.3)
 * history: [{ correct, ts }] (아무 순서)
 */
export function retention(history, difficulty = 3, now = Date.now()) {
  const h = (history || []).filter((x) => x && x.ts).slice().sort((a, b) => new Date(a.ts) - new Date(b.ts));
  if (!h.length) return null;
  const last = h[h.length - 1];
  let streak = 0;
  for (let i = h.length - 1; i >= 0 && h[i].correct; i--) streak++;
  const dmul = { 1: 1.3, 2: 1.1, 3: 1, 4: 0.8, 5: 0.65 }[Number(difficulty)] ?? 1;
  const S = (last.correct ? 3 * Math.pow(2.5, Math.max(0, streak - 1)) : 1) * dmul;
  const days = Math.max(0, (now - new Date(last.ts).getTime()) / DAY);
  return { R: Math.exp(-days / S), S, days, lastCorrect: !!last.correct, streak, n: h.length };
}

/** 같은 틀(template) · 같은 개념에서 이 학생의 오답률 — 베타(1, 1) 평균 */
export function errRate(stat) {
  if (!stat) return 0.5;
  return (stat.n - stat.ok + 1) / (stat.n + 2);
}

/**
 * 복습 후보 고르기.
 *  seen: Map(item_id → { item, hist:[{correct, ts}] })  — 고른 개념 범위 안에서 예전에 푼 문항
 *  tplStat: Map(template_id → { n, ok })
 *  n: 세트 문항 수 · quota: 단계별 수(복습도 그 단계 몫에서 쓴다)
 * 규칙
 *  · 기억 R ≥ 0.7(아직 생생함)이거나 24시간 안에 맞힌 문제는 다시 내지 않는다
 *  · 점수 = (1 − R) × (0.5 + 같은 틀 오답률) × (마지막이 오답이면 1.5) × 난이도 가중(1 + 0.05 × 난이도)
 *  · 세트의 최대 30 % (40문항이면 12문항)까지 — 후보가 적으면 그만큼만
 * 반환 [{ item, R, days, lastCorrect, score }] (점수 높은 순)
 */
export function pickReview(seen, tplStat, n, quota, now = Date.now()) {
  const cap = Math.floor(n * 0.3);
  if (!cap || !seen?.size) return [];
  const cand = [];
  for (const [, v] of seen) {
    const it = v.item;
    if (!it) continue;
    const r = retention(v.hist, it.difficulty, now);
    if (!r) continue;
    if (r.R >= 0.7) continue;
    if (r.lastCorrect && r.days < 1) continue;
    const e = errRate(tplStat?.get(it.template_id || it.math_key || it.id));
    const score = (1 - r.R) * (0.5 + e) * (r.lastCorrect ? 1 : 1.5) * (1 + 0.05 * (Number(it.difficulty) || 3));
    cand.push({ item: it, R: r.R, days: r.days, lastCorrect: r.lastCorrect, err: e, score });
  }
  cand.sort((a, b) => b.score - a.score || String(a.item.id).localeCompare(String(b.item.id)));
  // 단계 몫을 넘지 않게
  const left = (quota || [n, n, n, n, n]).slice();
  const out = [];
  for (const c of cand) {
    if (out.length >= cap) break;
    const di = clampInt(c.item.difficulty || 3, 1, 5) - 1;
    if (left[di] <= 0) continue;
    left[di]--; out.push(c);
  }
  return out;
}

/** 풀이 기록 → 문항별 기록 · 틀별 통계 · 개념별 숙달도 */
export function digestHistory(attempts, itemsById) {
  const perItem = new Map(), tpl = new Map(), concept = new Map();
  for (const a of attempts || []) {
    const it = itemsById.get(a.item_id);
    if (!it) continue;
    const v = perItem.get(a.item_id) || { item: it, hist: [] };
    v.hist.push({ correct: !!a.correct, ts: a.ts });
    perItem.set(a.item_id, v);
    const tk = it.template_id || it.math_key || it.id;
    const t = tpl.get(tk) || { n: 0, ok: 0 }; t.n++; if (a.correct) t.ok++; tpl.set(tk, t);
    for (const c of it.concept_ids || []) {
      const m = concept.get(c) || { n: 0, ok: 0 }; m.n++; if (a.correct) m.ok++; concept.set(c, m);
    }
  }
  return { perItem, tpl, concept };
}

/** 개념 숙달도 — 베타 평균, 3문항 미만이면 null */
export function masteryOf(stat) {
  if (!stat || stat.n < 3) return null;
  return (stat.ok + 1) / (stat.n + 2);
}

/**
 * 추천 조합.
 *  base: 꾹 누른 개념 { id, unit_id, sort_order }
 *  concepts: 개념 목록 · conceptStat: Map(id → {n, ok}) · hasOpen(id) → 열린 문항이 있나
 * 기록이 넉넉하면(이 학기 앞뒤 범위에서 숙달도 아는 개념 ≥ 3) 약한 개념(숙달도 < 0.6) 을 약한 순으로 5 ~ 10개,
 * 모자라면 관련 개념(같은 학기에서 차례가 가까운 순)으로 채운다. 약한 개념이 하나도 없으면 관련 개념만.
 * 반환 { mode: "weak" | "related", ids: [...], why: { id: "약함 42%" | "관련" } }
 */
export function recommendCombo(base, concepts, conceptStat, hasOpen = () => true, termsNear = null) {
  const list = (concepts || []).filter((c) => c && hasOpen(c.id));
  const near = termsNear || [base?.unit_id];
  const scope = list.filter((c) => near.includes(c.unit_id));
  const known = scope.map((c) => [c, masteryOf(conceptStat?.get(c.id))]).filter(([, m]) => m != null);
  const why = {};
  const ids = [];
  let mode = "related";
  if (known.length >= 3) {
    const weak = known.filter(([, m]) => m < 0.6).sort((a, b) => a[1] - b[1]).slice(0, 10);
    if (weak.length) {
      mode = "weak";
      for (const [c, m] of weak) { ids.push(c.id); why[c.id] = `약함 ${Math.round(m * 100)}%`; }
    }
  }
  if (ids.length < 5) {
    const same = list.filter((c) => c.unit_id === base?.unit_id)
      .map((c) => [c, Math.abs((c.sort_order ?? 0) - (base?.sort_order ?? 0))])
      .sort((a, b) => a[1] - b[1] || (a[0].sort_order ?? 0) - (b[0].sort_order ?? 0));
    const want = mode === "weak" ? 5 : 6;
    for (const [c] of same) {
      if (ids.length >= want) break;
      if (ids.includes(c.id)) continue;
      ids.push(c.id); why[c.id] = c.id === base?.id ? "고른 개념" : "관련";
    }
  }
  return { mode, ids, why };
}

/** 여러 개념에 고르게 — 개념마다 돌아가며 하나씩(같은 틀은 개념 안에서 최대 2개씩 먼저) */
export function spreadPick(pools, k, perTpl = 2) {
  const qs = pools.map((p) => p.slice());
  const out = [], seenId = new Set(), cnt = {};
  const take = (strict) => {
    let moved = true;
    while (out.length < k && moved) {
      moved = false;
      for (const q of qs) {
        if (out.length >= k) break;
        let idx = -1;
        for (let i = 0; i < q.length; i++) {
          const it = q[i];
          if (seenId.has(it.id)) { q.splice(i, 1); i--; continue; }
          const tk = it.template_id || it.math_key || it.id;
          if (strict && (cnt[tk] || 0) >= perTpl) continue;
          idx = i; break;
        }
        if (idx < 0) continue;
        const it = q.splice(idx, 1)[0];
        const tk = it.template_id || it.math_key || it.id;
        cnt[tk] = (cnt[tk] || 0) + 1; seenId.add(it.id); out.push(it); moved = true;
      }
    }
  };
  take(true); take(false);
  return out;
}

/** 출제 안내 — 출제 전에 하단에 보여 줄 문장들 */
export function mixNotes({ n, pct, review, reviewN = 0, hasHistory = false, conceptsN = 1 }) {
  const q = quotas(n, pct);
  const lines = [];
  lines.push(`난이도: ${LEVELS.map((l, i) => `${l.label} ${q[i]}`).filter((_, i) => q[i] > 0).join(" · ")}문항 (넣은 비율대로 나눠요. 한 단계 문항이 모자라면 가까운 단계에서 채워요)`);
  if (conceptsN > 1) lines.push(`개념 ${conceptsN}개에서 돌아가며 고르게 뽑아요 — 같은 유형(틀)은 한 개념에서 두 문제까지 먼저.`);
  if (!review) lines.push("복습 섞기 꺼짐: 처음 보는 문제만 내요(남은 새 문제가 모자랄 때만 예전에 푼 문제를 써요).");
  else if (!hasHistory) lines.push("복습 섞기: 아직 이 범위에서 푼 기록이 없어서 모두 새 문제예요. 풀고 나면 다음부터 기억이 흐려질 때쯤 다시 섞여요.");
  else {
    lines.push(`복습 섞기: 예전에 푼 문제 ${reviewN}개 + 새 문제 ${n - reviewN}개. ${reviewN ? "" : "(지금은 다시 낼 때가 된 문제가 없어요)"}`.trim());
    lines.push("다시 내는 기준 — 망각 곡선으로 기억이 70 % 아래로 떨어졌을 때쯤: 틀린 문제는 하루 뒤부터, 맞힌 문제는 3일 → 약 1주 → 약 3주로 간격이 늘어나요. 어려운 문제일수록 조금 일찍 돌아와요.");
    lines.push("먼저 고르는 문제 — 지난번에 틀린 문제, 비슷한 유형(같은 틀)에서 내 오답률이 높은 문제. 24시간 안에 맞힌 문제는 다시 내지 않고, 복습은 세트의 30 %까지만 섞어요.");
  }
  lines.push("⛏ 한 개념에서 5문제 이상 풀고 90 % 이상 맞히면 그 개념의 묻힌 문항 10개가 모두에게 열려요.");
  return lines;
}
