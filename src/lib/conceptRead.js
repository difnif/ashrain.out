// ashrain.out — 개념 읽기 자취(이 기기) · 읽는 데 걸리는 시간 어림
// · 개념마다 본 단락(seen) · 마지막으로 머문 단락(last) · 끝까지 읽음(done)을 localStorage 한 칸(ash.conceptRead)에 둔다.
//   서버로 보내지 않는다 — 읽기 화면의 「단락 n/N」 · 「읽던 곳에서 이어 읽기」 · 개념 목록의 「✓ 읽음」 표시에만 쓴다.
// · 순수 부분(readingStats · progressOf · pruneReads)은 node 에서 그대로 import 된다(tests/concept-read.test.mjs).

export const READ_KEY = "ash.conceptRead";
export const READ_MAX = 400;           // 기억하는 개념 수 — 넘치면 오래된 것부터 지운다
export const DONE_FRAC = 0.6;          // 단락의 60% 이상을 보고 끝 카드까지 오면 「끝까지 읽음」
export const CHARS_PER_MIN = 380;      // 학생이 수학 글을 읽는 빠르기(한글 글자/분) — 넉넉하게
export const FIG_MIN = 0.35;           // 움직이는 그림 · 예시 하나를 보는 데 드는 분

const store = (s) => { if (s) return s; try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };

/** { [개념 id]: { seen: [단락 id], n, last, at, done } } — 깨졌으면 {} */
export function loadReads(s) {
  const st = store(s);
  if (!st) return {};
  try { const v = JSON.parse(st.getItem(READ_KEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
/** 오래된(at 이 작은) 것부터 지워 max 개만 남긴다 */
export function pruneReads(all, max = READ_MAX) {
  const ids = Object.keys(all || {});
  if (ids.length <= max) return all;
  const keep = ids.sort((a, b) => (all[b]?.at || 0) - (all[a]?.at || 0)).slice(0, max);
  return Object.fromEntries(keep.map((k) => [k, all[k]]));
}
function save(all, s) {
  const st = store(s);
  if (!st) return;
  try { st.setItem(READ_KEY, JSON.stringify(pruneReads(all))); } catch { /* 저장 공간이 없으면 조용히 */ }
}

export function getRead(id, s) {
  const r = loadReads(s)[String(id)];
  return r && typeof r === "object" ? { seen: Array.isArray(r.seen) ? r.seen : [], n: r.n || 0, last: r.last || null, at: r.at || 0, done: !!r.done } : null;
}
/** 단락 하나를 봤다 — 새로 본 단락이면 true */
export function markSeen(id, blockId, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  const seen = Array.isArray(r.seen) ? r.seen : [];
  const fresh = !seen.includes(blockId);
  all[k] = { ...r, seen: fresh ? [...seen, blockId] : seen, n: n || r.n || 0, last: blockId, at: Date.now() };
  save(all, s);
  return fresh;
}
/** 지금 머문 단락(이어 읽기 자리) */
export function setLast(id, blockId, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  if (r.last === blockId) return;
  all[k] = { ...r, seen: Array.isArray(r.seen) ? r.seen : [], n: n || r.n || 0, last: blockId, at: Date.now() };
  save(all, s);
}
export function markDone(id, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  if (r.done) return false;
  all[k] = { ...r, seen: Array.isArray(r.seen) ? r.seen : [], n: n || r.n || 0, done: true, doneAt: Date.now(), at: Date.now() };
  save(all, s);
  return true;
}

/** 목록 · 끝 카드에 쓰는 진척 — 지금 본문에 없는 단락(지워진 단락)은 세지 않는다 */
export function progressOf(rec, blockIds) {
  const ids = Array.isArray(blockIds) && blockIds.length ? blockIds : null;
  const n = ids ? ids.length : rec?.n || 0;
  const seen = !rec ? 0 : ids ? rec.seen.filter((b) => ids.includes(b)).length : rec.seen.length;
  return { seen, n, frac: n ? Math.min(1, seen / n) : 0, done: !!rec?.done };
}

/** 본문 단락(접힌 칸은 빼고)의 글자 수 · 그림 수 → 읽는 데 걸리는 분(최소 1) */
export function readingStats(blocks) {
  let chars = 0, figs = 0;
  const take = (l) => {
    if (typeof l !== "string" || !l) return;
    if (/^\[\[(fig|av):[^\]]+\]\]$/.test(l.trim())) { figs++; return; }
    chars += l.replace(/\*\*|==|\[\[\w+:|\]\]/g, "").replace(/\s+/g, "").length;
  };
  for (const b of Array.isArray(blocks) ? blocks : []) {
    if (!b || typeof b !== "object") continue;
    [b.term, b.text, b.question].forEach(take);
    (b.lines || []).forEach(take);
    (b.items || []).forEach(take);
    if (b.type === "image" && b.src) figs++;
  }
  const min = Math.max(1, Math.round(chars / CHARS_PER_MIN + figs * FIG_MIN));
  return { chars, figs, n: Array.isArray(blocks) ? blocks.length : 0, min };
}
