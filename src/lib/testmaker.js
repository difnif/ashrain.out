// ashrain.out — 시험 세트 · 강사도구 「시험 만들기」 순수 도우미 (DOM · Supabase 없음 — node tests/testmaker.test.mjs)
// · 코드: 프린트 코드와 같은 글자(0 · O · 1 · I · L 뺌) 6글자, 표시는 XXX-XXX
// · 난이도 분포: 비율(%) · 개수 · 자동(적당히 · 어렵게 · 매우 어렵게) → 난이도 1 ~ 5 별 문항 수
// · 예상 점수: 난이도별 기본 정답 확률 × 학생 실력(채점 기록 정답률) × 시간 · 문항 수 부담 → 키위새 표정 · 대사
// · 정렬: 난이도(설정 난이도 1 ~ 5 — 정답률이 아님, 같으면 단원 차례) · 단원 차례 · 섞기 · 손으로

export const CODE_ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const normCode = (s) => String(s || "").toUpperCase().split("").filter((c) => CODE_ALPHA.includes(c)).join("").slice(0, 6);
export const fmtCode = (c) => { const x = normCode(c); return x.length === 6 ? `${x.slice(0, 3)}-${x.slice(3)}` : x; };
export const isCode = (s) => normCode(s).length === 6;

// ── 난이도 ───────────────────────────────────────────────────────────────────
export const LEVELS = [1, 2, 3, 4, 5];
export const LEVEL_NAME = { 1: "하", 2: "중하", 3: "중", 4: "중상", 5: "상" };
/** 자동 분포(%) — 테스트라 쉬울 필요는 없다 (2026-12-07 Park: 적당히 · 어렵게 · 매우 어렵게) */
export const AUTO_PRESETS = {
  normal: { label: "적당히", pct: { 1: 5, 2: 20, 3: 40, 4: 25, 5: 10 } },
  hard: { label: "어렵게", pct: { 1: 0, 2: 10, 3: 35, 4: 35, 5: 20 } },
  vhard: { label: "매우 어렵게", pct: { 1: 0, 2: 0, 3: 25, 4: 40, 5: 35 } },
};

/** 비율(%) → 개수 (최대 나머지 방식 — 합이 정확히 n) */
export function pctToCounts(pct, n) {
  n = Math.max(0, Math.round(Number(n) || 0));
  const w = LEVELS.map((d) => Math.max(0, Number(pct?.[d]) || 0));
  const tot = w.reduce((a, b) => a + b, 0);
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  if (!n) return out;
  if (!tot) { out[3] = n; return out; }
  const raw = w.map((x) => (x / tot) * n);
  const base = raw.map(Math.floor);
  let left = n - base.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);   // 같으면 어려운 쪽부터
  for (const [, i] of order) { if (left <= 0) break; base[i]++; left--; }
  LEVELS.forEach((d, i) => { out[d] = base[i]; });
  return out;
}

/** 설정 → 난이도별 개수. cfg: { mode: "ratio"|"count"|"auto", n, pct{1..5}, counts{1..5}, auto: "normal"|"hard"|"vhard" } */
export function planCounts(cfg = {}) {
  if (cfg.mode === "count") {
    const out = {};
    for (const d of LEVELS) out[d] = Math.max(0, Math.round(Number(cfg.counts?.[d]) || 0));
    return out;
  }
  const pct = cfg.mode === "auto" ? (AUTO_PRESETS[cfg.auto] || AUTO_PRESETS.normal).pct : cfg.pct;
  return pctToCounts(pct, cfg.n);
}
export const sumCounts = (c) => LEVELS.reduce((a, d) => a + (Number(c?.[d]) || 0), 0);
export function countsOf(items) {
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const it of items || []) { const d = Number(it?.difficulty) || 3; out[Math.min(5, Math.max(1, d))]++; }
  return out;
}

/** 모자란 난이도는 가까운 난이도에서 채운다 — 같은 거리면 어려운 쪽 먼저(테스트) */
export function fallbackOrder(d) {
  const out = [];
  for (let k = 1; k <= 4; k++) { if (d + k <= 5) out.push(d + k); if (d - k >= 1) out.push(d - k); }
  return out;
}

// ── 문항 고르기(풀에서) ─────────────────────────────────────────────────────
/** 개념이 고르게 · 같은 틀은 perTpl 개까지. pool 은 이미 섞인 것으로 본다 */
export function spreadPick(pool, n, { exclude = new Set(), perTpl = 2, conceptOrder = [] } = {}) {
  const byC = new Map();
  const seen = new Set();
  for (const it of pool || []) {
    if (!it || exclude.has(it.id) || seen.has(it.id)) continue;
    seen.add(it.id);
    const c = (it.concept_ids && it.concept_ids[0]) || "";
    if (!byC.has(c)) byC.set(c, []);
    byC.get(c).push(it);
  }
  const keys = [...byC.keys()].sort((a, b) => {
    const ia = conceptOrder.indexOf(a), ib = conceptOrder.indexOf(b);
    return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib) || a.localeCompare(b);
  });
  const out = [], tpl = {};
  let progress = true;
  while (out.length < n && progress) {
    progress = false;
    for (const k of keys) {
      if (out.length >= n) break;
      const q = byC.get(k);
      while (q.length) {
        const it = q.shift();
        const t = it.template_id || it.math_key || it.id;
        if ((tpl[t] || 0) >= perTpl) continue;
        tpl[t] = (tpl[t] || 0) + 1; out.push(it); progress = true; break;
      }
    }
  }
  return out;
}

/** 추가 · 제거 필터. f: { concepts[], difficulty, qtype: ""|"choice"|"short", figure: ""|"yes"|"no" } */
export function matchItem(it, f = {}) {
  if (!it) return false;
  if (Array.isArray(f.concepts) && f.concepts.length && !(it.concept_ids || []).some((c) => f.concepts.includes(c))) return false;
  if (f.difficulty && Number(it.difficulty) !== Number(f.difficulty)) return false;
  if (f.qtype && it.qtype !== f.qtype) return false;
  if (f.figure === "yes" && !hasFigure(it)) return false;
  if (f.figure === "no" && hasFigure(it)) return false;
  return true;
}
export const hasFigure = (it) => !!(it && it.figure && (!Array.isArray(it.figure) || it.figure.length));

// ── 정렬 ─────────────────────────────────────────────────────────────────────
/** conceptRank: 개념 id → 교육과정 차례(학기 · sort_order) */
export function sortItems(items, how, conceptRank = {}) {
  const r = (it) => { const c = (it.concept_ids || [])[0]; return c in conceptRank ? conceptRank[c] : 1e9; };
  const a = (items || []).map((it, i) => [it, i]);
  if (how === "diff-asc") a.sort((x, y) => (x[0].difficulty || 3) - (y[0].difficulty || 3) || r(x[0]) - r(y[0]) || x[1] - y[1]);
  else if (how === "diff-desc") a.sort((x, y) => (y[0].difficulty || 3) - (x[0].difficulty || 3) || r(x[0]) - r(y[0]) || x[1] - y[1]);
  else if (how === "unit") a.sort((x, y) => r(x[0]) - r(y[0]) || (x[0].difficulty || 3) - (y[0].difficulty || 3) || x[1] - y[1]);
  return a.map((x) => x[0]);
}
export const SORT_NOTES = {
  "diff-asc": "설정 난이도(하 → 상) 차례 · 같은 난이도는 교육과정 단원 차례",
  "diff-desc": "설정 난이도(상 → 하) 차례 · 같은 난이도는 교육과정 단원 차례",
  unit: "교육과정 단원 차례 · 같은 단원은 쉬운 것부터",
  shuffle: "무작위 차례",
  manual: "손으로 바꾼 차례",
};
export function shuffleSeeded(items, seed = 1) {
  const a = (items || []).slice();
  let s = (Number(seed) >>> 0) || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function moveItem(items, from, to) {
  const a = (items || []).slice();
  if (from < 0 || from >= a.length || to < 0 || to >= a.length || from === to) return a;
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}

// ── 예상 점수 (시스템 어림 — 근거는 화면에 그대로 적는다) ────────────────────
export const BASE_P = { 1: 0.93, 2: 0.82, 3: 0.66, 4: 0.48, 5: 0.3 };
export const REF_ACC = 0.7;               // 학생 정답률이 이만큼이면 기본 확률 그대로
const logit = (p) => Math.log(p / (1 - p));
const sig = (x) => 1 / (1 + Math.exp(-x));
const clampP = (p) => Math.min(0.99, Math.max(0.01, p));
/** 문항 하나 예상 시간(초) — 문항의 time_limit, 없으면 난이도로 */
export const itemSec = (it) => Number(it?.time_limit) > 0 ? Number(it.time_limit) : 60 + 15 * (Number(it?.difficulty) || 3);

/**
 * items, { acc: 학생 채점 정답률(0~1, 없으면 null), nMarks, minutes: 제한 시간(분, 없으면 null) }
 * → { score: 0~100, need: 필요한 분, load: 0~1(힘듦), ratio, theta, n, notes[] }
 */
export function expectScore(items, { acc = null, nMarks = 0, minutes = null } = {}) {
  const list = (items || []).filter(Boolean);
  const n = list.length;
  if (!n) return { score: 0, need: 0, load: 0, ratio: 0, theta: 0, n: 0, notes: [] };
  const notes = [];
  // 학생 실력: 채점 기록이 적으면 기준 쪽으로 당긴다(20문항이면 반만 믿음)
  let theta = 0;
  if (acc != null && nMarks > 0) {
    const w = nMarks / (nMarks + 20);
    theta = w * (logit(clampP(acc)) - logit(REF_ACC));
    notes.push(`채점 기록 ${nMarks}문항 · 정답률 ${Math.round(acc * 100)}%`);
  } else notes.push("채점 기록이 없어 보통 학생으로 어림");
  // 문항 수 부담: 25문항을 넘으면 한 문항마다 조금씩(최대 0.4)
  const fatigue = Math.min(0.4, Math.max(0, n - 25) * 0.015);
  if (fatigue > 0) notes.push(`문항이 많아 집중력 감점(${n}문항)`);
  const needSec = list.reduce((a, it) => a + itemSec(it), 0);
  const need = Math.round(needSec / 60);
  const ratio = minutes > 0 ? needSec / (minutes * 60) : 0;
  let pts = 0, got = 0;
  list.forEach((it, i) => {
    const d = Math.min(5, Math.max(1, Number(it.difficulty) || 3));
    let p = sig(logit(BASE_P[d]) + theta - fatigue * (i / n) * 2);
    // 시간이 모자라면 뒤쪽 문항은 못 풀 수도 — 앞에서부터 시간이 넘는 몫만큼 깎는다
    if (ratio > 1) { const reach = Math.min(1, (1 / ratio) * n / (i + 0.5)); p *= Math.min(1, reach); }
    const w = Number(it.points) > 0 ? Number(it.points) : 1;
    pts += w; got += p * w;
  });
  if (ratio > 1) notes.push(`제한 시간 ${minutes}분 < 필요 시간 약 ${need}분`);
  const score = Math.round((got / pts) * 100);
  const load = Math.min(1, Math.max(0, (100 - score) / 100 * 0.7 + Math.min(1, (ratio || need / 60)) * 0.3));
  return { score, need, load, ratio, theta, n, notes };
}

// ── 키위새 기분 ───────────────────────────────────────────────────────────────
export const MOODS = [
  { id: "joy", min: 85, face: "신나요", lines: ["이 정도면 자신 있어요!", "가볍게 몸 풀기네요 🎵", "다 맞혀 볼게요!"] },
  { id: "ok", min: 70, face: "괜찮아요", lines: ["할 만해요. 집중하면 돼요.", "음, 해 볼 만한데요?", "조금 긴장되지만 괜찮아요."] },
  { id: "tense", min: 55, face: "긴장돼요", lines: ["어… 몇 문제는 어렵겠는데요.", "손에 땀이 나요…", "중간중간 고비가 있겠어요."] },
  { id: "hard", min: 40, face: "힘들어요", lines: ["이건 좀 버거워요…", "끝까지 버틸 수 있을까요…", "어려운 문제가 너무 많아요 😥"] },
  { id: "despair", min: 0, face: "엉엉", lines: ["선생님… 이건 너무해요 😭", "도망가고 싶어요…", "반도 못 풀 것 같아요…"] },
];
/** 예상 점수 · 부담 → 기분(문항이 아주 많거나 시간이 모자라면 한 단계 더 힘들게) */
export function moodOf(est) {
  if (!est || !est.n) return { ...MOODS[1], id: "idle", face: "기다려요", lines: ["문제를 만들면 풀어 볼게요!"] };
  let i = MOODS.findIndex((m) => est.score >= m.min);
  if (i < 0) i = MOODS.length - 1;
  if ((est.ratio > 1.15 || est.n >= 40) && i < MOODS.length - 1) i += 1;
  return MOODS[i];
}
/** 대사 고르기 — 같은 상태면 같은 대사(깜빡이지 않게), 상태가 바뀌면 다음 대사 */
export function lineOf(mood, key = 0) {
  const ls = mood?.lines || [];
  return ls.length ? ls[Math.abs(Math.round(key)) % ls.length] : "";
}
