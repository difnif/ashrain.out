// ashrain.out — 연습문제 출제 · 채굴 데이터 읽기 (Supabase) — 계산은 practiceMix.js(순수)
// 실패는 조용히: 기록을 못 읽으면 「새 문제만」, 채굴 함수가 없으면(마이그레이션 전) 채굴 칸을 숨긴다.
import { supabase } from "../supabaseClient";
import { fetchLiveItems, fetchItemsByIds, recentAttempts } from "./items";
import {
  quotas, neighborsOf, pickReview, digestHistory, spreadPick,
} from "./practiceMix";

const TTL = 5 * 60 * 1000;
let histMemo = null;          // { uid, at, digest }

/** 최근 180일 풀이(1000개까지) → digestHistory 결과. 로그인 안 했으면 빈 기록 */
export async function loadHistory(uid, { force = false } = {}) {
  const empty = { perItem: new Map(), tpl: new Map(), concept: new Map() };
  if (!uid) return empty;
  if (!force && histMemo && histMemo.uid === uid && Date.now() - histMemo.at < TTL) return histMemo.digest;
  try {
    const att = await recentAttempts(uid, { days: 180, limit: 1000 });
    const ids = [...new Set(att.map((a) => a.item_id).filter(Boolean))];
    const items = ids.length ? await fetchItemsByIds(ids) : [];
    const digest = digestHistory(att, new Map(items.map((i) => [i.id, i])));
    histMemo = { uid, at: Date.now(), digest };
    return digest;
  } catch {
    return empty;
  }
}
export const forgetHistory = () => { histMemo = null; };

/** 고른 개념 범위 안의 예전 풀이만 */
export function seenInScope(digest, conceptIds) {
  const set = new Set(conceptIds);
  const out = new Map();
  for (const [id, v] of digest.perItem) if ((v.item.concept_ids || []).some((c) => set.has(c))) out.set(id, v);
  return out;
}

/** 개념마다 열린 문항 표본 — 단계 몫을 채울 만큼 */
async function poolsByConcept(conceptIds, qtypes, n) {
  const per = Math.min(160, Math.max(40, Math.ceil((n * 3) / conceptIds.length)));
  return Promise.all(conceptIds.map((c) => fetchLiveItems({ conceptId: c, qtypes, n: per, pool: per }).catch(() => [])));
}

/**
 * 세트 만들기.
 *  cfg: { n, qtype → qtypes, pct, review }  · conceptIds  · digest(loadHistory)
 * 반환 { items, reviewN, borrowed, oldFill, short }
 *   borrowed: 이웃 단계에서 빌려 온 수 · oldFill: 새 문제가 모자라 예전 문제로 채운 수
 */
export async function buildSet({ conceptIds, qtypes, n, pct, review, digest, now = Date.now() }) {
  const q = quotas(n, pct);
  const seen = seenInScope(digest, conceptIds);
  const rev = review ? pickReview(seen, digest.tpl, n, q, now) : [];
  const left = q.slice();
  for (const r of rev) left[(r.item.difficulty || 3) - 1]--;
  const pools = await poolsByConcept(conceptIds, qtypes, n);
  const chosen = new Set(rev.map((r) => r.item.id));
  const fresh = pools.map((p) => p.filter((it) => !seen.has(it.id)));
  const byLevel = (list, d) => list.filter((it) => Number(it.difficulty) === d && !chosen.has(it.id));
  const picked = [];
  let borrowed = 0;
  for (let d = 1; d <= 5; d++) {
    let need = left[d - 1];
    if (need <= 0) continue;
    const got = spreadPick(fresh.map((p) => byLevel(p, d)), need);
    got.forEach((it) => chosen.add(it.id)); picked.push(...got); need -= got.length;
    for (const nd of neighborsOf(d)) {
      if (need <= 0) break;
      const more = spreadPick(fresh.map((p) => byLevel(p, nd)), need);
      more.forEach((it) => chosen.add(it.id)); picked.push(...more); need -= more.length; borrowed += more.length;
    }
  }
  // 새 문제가 다 떨어졌으면 예전에 푼 문제로(기억이 덜 남은 것부터) 채운다
  let oldFill = 0;
  const total = () => rev.length + picked.length;
  if (total() < n) {
    const olds = pools.flat().filter((it) => seen.has(it.id) && !chosen.has(it.id));
    for (const it of olds) { if (total() >= n) break; chosen.add(it.id); picked.push(it); oldFill++; }
  }
  const items = [...picked, ...rev.map((r) => ({ ...r.item, _review: { R: r.R, days: r.days, lastCorrect: r.lastCorrect } }))]
    .map((it) => [it, Math.random()])
    .sort((a, b) => (Number(a[0].difficulty) || 3) - (Number(b[0].difficulty) || 3) || a[1] - b[1])
    .map(([it]) => it);
  return { items, reviewN: rev.length, borrowed, oldFill, short: Math.max(0, n - items.length) };
}

/** 개념별 · 단계별 열린 문항 수 { cid: { 1: n, … } } — 함수가 없으면 null */
export async function openDiffCounts(conceptIds, qtypes) {
  try {
    const { data, error } = await supabase.rpc("open_diff_counts", { p_concepts: conceptIds, p_qtypes: qtypes || null });
    return error ? null : data || {};
  } catch { return null; }
}

/** ⛏ 채굴 카운터 — { dug, open, today, mine, recent:[{concept_id,title,opened,created_at}], veins } · 함수가 없으면 null */
export async function mineStats() {
  try {
    const { data, error } = await supabase.rpc("mine_stats");
    return error ? null : data;
  } catch { return null; }
}

/** 세트를 마친 뒤 — 서버가 그 세트의 첫 답 기록으로 다시 세어 90 % 이상 개념을 캔다 */
export async function mineDig(setId) {
  try {
    const { data, error } = await supabase.rpc("mine_dig", { p_set_id: setId });
    return error ? null : data;
  } catch { return null; }
}
