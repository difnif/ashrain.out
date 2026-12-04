// ashrain.out — 개념 읽기 자취 · 읽는 데 걸리는 시간 어림
// · 개념마다 본 단락(seen) · 마지막으로 머문 단락(last) · 끝까지 읽음(done)을 이 기기 localStorage 에 먼저 적는다.
//   칸은 계정마다 하나(ash.conceptRead.<uid>) — 로그인 전에 읽은 자취(ash.conceptRead)는 처음 로그인한 계정으로 옮긴다.
// · 서버 concept_reads(supabase/2026-12_concept_reads.sql)와는 lib/conceptReadSync.js 가 맞춘다(12-04) —
//   새로 적은 자취에 「보낼 것(dirty)」 표시를 하고, 보낸 뒤 지운다. 다른 기기의 자취는 받아서 합친다(mergeServerRows).
//   그래서 「단락 n/N」 · 「읽던 곳에서 이어 읽기」 · 개념 목록의 「✓ 읽음」이 기기를 바꿔도 이어지고, 학부모 보고서도 이 표를 읽는다.
// · 학원 공용 태블릿처럼 여러 학생이 번갈아 쓰면 최근 READ_USERS_MAX 명의 칸만 남긴다(서버에 있으니 다음 로그인 때 다시 받는다).
// · 순수 부분(readingStats · progressOf · pruneReads · mergeRead · rowToRec · pushArgs …)은 node 에서 그대로 import 된다(tests/concept-read.test.mjs).

export const READ_KEY = "ash.conceptRead";             // 로그인 전(계정 없음) 칸 — 계정 칸은 READ_KEY + "." + uid
export const READ_USERS_KEY = "ash.conceptReadUsers";  // 이 기기에서 읽은 계정들(최근 순)
export const READ_USERS_MAX = 6;       // 한 기기에 남기는 계정 칸 수
export const READ_MAX = 400;           // 기억하는 개념 수 — 넘치면 오래된 것부터 지운다
export const DONE_FRAC = 0.6;          // 단락의 60% 이상을 보고 끝 카드까지 오면 「끝까지 읽음」
export const CHARS_PER_MIN = 380;      // 학생이 수학 글을 읽는 빠르기(한글 글자/분) — 넉넉하게
export const FIG_MIN = 0.35;           // 움직이는 그림 · 예시 하나를 보는 데 드는 분
export const SEEN_MAX = 300;           // 서버 칸의 한도(concept_reads.seen · n) — 보낼 때 맞춘다
const ID_MAX = 80;                     // 서버 칸의 한도(concept_id · last_block 글자 수)

const store = (s) => { if (s) return s; try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };
const parse = (raw) => { try { const v = JSON.parse(raw || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };

let KEY = READ_KEY, UID = null;   // 지금 계정의 칸 — setReadUser 로 바꾼다
export const readKeyOf = (uid) => (uid ? `${READ_KEY}.${uid}` : READ_KEY);
/** 지금 자취를 적는 계정(로그인 전이면 null) */
export const readUser = () => UID;

/** 자취 한 칸을 고른 모양으로 — 깨졌으면 null */
function norm(r) {
  if (!r || typeof r !== "object") return null;
  const out = {
    seen: Array.isArray(r.seen) ? r.seen.filter((b) => typeof b === "string" && b) : [],
    n: Number(r.n) || 0,
    last: typeof r.last === "string" && r.last ? r.last : null,
    at: Number(r.at) || 0,
    done: !!r.done,
  };
  if (r.doneAt) out.doneAt = Number(r.doneAt) || 0;
  if (r.dirty) out.dirty = 1;
  return out;
}

/** { [개념 id]: { seen: [단락 id], n, last, at, done, doneAt?, dirty? } } — 지금 계정의 칸, 깨졌으면 {} */
export function loadReads(s) {
  const st = store(s);
  if (!st) return {};
  try { return parse(st.getItem(KEY)); } catch { return {}; }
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
  try { st.setItem(KEY, JSON.stringify(pruneReads(all))); } catch { /* 저장 공간이 없으면 조용히 */ }
}

/**
 * 자취를 적을 계정을 정한다(로그인 · 로그아웃 · 계정 바꿈 — lib/conceptReadSync.js 가 부른다).
 * 계정이 있으면 ① 로그인 전 자취를 이 계정 칸에 합치고(보낼 것으로 표시) ② 이 기기의 계정 칸을 최근 READ_USERS_MAX 명만 남긴다.
 */
export function setReadUser(uid, s) {
  const u = typeof uid === "string" && uid ? uid : null;
  UID = u; KEY = readKeyOf(u);
  const st = store(s);
  if (!u || !st) return;
  try {
    const anon = parse(st.getItem(READ_KEY)), ids = Object.keys(anon);
    if (ids.length) {
      const mine = parse(st.getItem(KEY));
      for (const id of ids) { const m = mergeRead(mine[id], anon[id]); if (m) mine[id] = { ...m, dirty: 1 }; }
      st.setItem(KEY, JSON.stringify(pruneReads(mine)));
      st.removeItem?.(READ_KEY);
    }
    let users = [];
    try { const v = JSON.parse(st.getItem(READ_USERS_KEY) || "[]"); if (Array.isArray(v)) users = v.filter((x) => typeof x === "string" && x); } catch { /* 깨졌으면 새로 */ }
    users = [u, ...users.filter((x) => x !== u)];
    for (const old of users.slice(READ_USERS_MAX)) st.removeItem?.(readKeyOf(old));
    st.setItem(READ_USERS_KEY, JSON.stringify(users.slice(0, READ_USERS_MAX)));
  } catch { /* 저장 공간 문제는 조용히 — 자취는 덤이다 */ }
}

export function getRead(id, s) {
  const r = norm(loadReads(s)[String(id)]);
  return r ? { seen: r.seen, n: r.n, last: r.last, at: r.at, done: r.done } : null;
}
/** 서버에 아직 안 보낸 자취(보낼 것 표시가 있으면) — 없으면 null */
export function dirtyRead(id, s) {
  const r = norm(loadReads(s)[String(id)]);
  return r && r.dirty ? r : null;
}
/** 보낼 것 표시가 있는 개념 id 들 — 최근 것부터 */
export function dirtyIds(s) {
  const all = loadReads(s);
  return Object.keys(all).filter((k) => all[k] && all[k].dirty).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
}
/** 보낸 뒤 — 보내는 사이에 바뀌지 않았으면(at 이 그대로면) 보낼 것 표시를 지운다 */
export function clearDirty(id, at, s) {
  const all = loadReads(s), k = String(id), r = all[k];
  if (!r || !r.dirty || (Number(r.at) || 0) !== at) return false;
  const { dirty: _d, ...rest } = r;
  all[k] = rest;
  save(all, s);
  return true;
}

/** 단락 하나를 봤다 — 새로 본 단락이면 적고 true(이미 본 단락이면 아무것도 적지 않는다) */
export function markSeen(id, blockId, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  const seen = Array.isArray(r.seen) ? r.seen : [];
  if (seen.includes(blockId)) return false;
  all[k] = { ...r, seen: [...seen, blockId], n: n || r.n || 0, last: blockId, at: Date.now(), dirty: 1 };
  save(all, s);
  return true;
}
/** 지금 머문 단락(이어 읽기 자리) — 바뀌었으면 적고 true */
export function setLast(id, blockId, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  if (r.last === blockId) return false;
  all[k] = { ...r, seen: Array.isArray(r.seen) ? r.seen : [], n: n || r.n || 0, last: blockId, at: Date.now(), dirty: 1 };
  save(all, s);
  return true;
}
export function markDone(id, n, s) {
  const all = loadReads(s), k = String(id), r = all[k] || { seen: [] };
  if (r.done) return false;
  all[k] = { ...r, seen: Array.isArray(r.seen) ? r.seen : [], n: n || r.n || 0, done: true, doneAt: Date.now(), at: Date.now(), dirty: 1 };
  save(all, s);
  return true;
}

/** 가장 최근에 읽은 개념 { id, at } — 서버 자취를 합친 뒤면 다른 기기에서 읽은 것까지. 없으면 null */
export function latestRead(s) {
  let best = null;
  for (const [id, r] of Object.entries(loadReads(s))) {
    const at = Number(r?.at) || 0;
    if (at && (!best || at > best.at)) best = { id, at };
  }
  return best;
}

// ── 서버와 맞추기(순수) ──

/** 두 자취를 하나로 — 본 단락은 합치고, 이어 읽기 자리(last) · 단락 수(n)는 더 나중 것, 끝까지 읽음은 한쪽만 그래도. 보낼 것 표시는 다루지 않는다 */
export function mergeRead(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) { const one = x || y; if (!one) return null; const { dirty: _d, ...rest } = one; return rest; }
  const [hi, lo] = y.at > x.at ? [y, x] : [x, y];
  const out = {
    seen: [...x.seen, ...y.seen.filter((k) => !x.seen.includes(k))],
    n: hi.n || lo.n,
    last: hi.last || lo.last,
    at: hi.at,
    done: x.done || y.done,
  };
  const da = [x.doneAt, y.doneAt].filter((v) => v > 0);
  if (da.length) out.doneAt = Math.min(...da);
  return out;
}
/** 이 기기 자취(loc)에 서버(srv)가 모르는 것이 있으면 true — 보내야 한다 */
export function aheadOf(loc, srv) {
  const x = norm(loc);
  if (!x) return false;
  const y = norm(srv);
  if (!y) return true;
  return x.seen.some((k) => !y.seen.includes(k)) || (x.done && !y.done) || (x.at > y.at && !!x.last && x.last !== y.last);
}
/** concept_reads 한 줄 → 자취 한 칸 */
export function rowToRec(row) {
  if (!row || typeof row !== "object") return null;
  const t = (v) => { const ms = Date.parse(v || ""); return Number.isFinite(ms) ? ms : 0; };
  const out = {
    seen: Array.isArray(row.seen) ? row.seen.filter((b) => typeof b === "string" && b) : [],
    n: Number(row.n) || 0,
    last: typeof row.last_block === "string" && row.last_block ? row.last_block : null,
    at: t(row.updated_at),
    done: !!row.done_at,
  };
  if (row.done_at) out.doneAt = t(row.done_at);
  return out;
}
/** 서버 줄들을 이 기기 자취에 합친다 → 바뀐 개념 id 들. 서버가 모르는 것이 남은 자취는 보낼 것으로 둔다 */
export function mergeServerRows(rows, s) {
  const all = loadReads(s), changed = [];
  const same = (p, q) => !!p && !!q && p.at === q.at && p.last === q.last && p.n === q.n && p.done === q.done
    && !!p.dirty === !!q.dirty && p.seen.length === q.seen.length && p.seen.every((k, i) => k === q.seen[i]);
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = row && typeof row.concept_id === "string" && row.concept_id ? row.concept_id : null;
    const srv = id ? rowToRec(row) : null;
    if (!srv) continue;
    const loc = norm(all[id]);
    const m = mergeRead(loc, srv);
    const next = loc && (loc.dirty || aheadOf(loc, srv)) ? { ...m, dirty: 1 } : m;
    if (!same(loc, norm(next))) { all[id] = next; changed.push(id); }
  }
  if (changed.length) save(all, s);
  return changed;
}
/** 서버 함수 concept_read_put 의 인자 — 서버 칸의 한도에 맞춰 자른다 */
export function pushArgs(id, rec) {
  const r = norm(rec) || { seen: [], n: 0, last: null, done: false };
  const ok = (b) => typeof b === "string" && b.length > 0 && b.length <= ID_MAX;
  return {
    p_concept_id: String(id),
    p_seen: [...new Set(r.seen.filter(ok))].slice(0, SEEN_MAX),
    p_n: Number.isInteger(r.n) && r.n > 0 && r.n <= SEEN_MAX ? r.n : null,
    p_last: ok(r.last) ? r.last : null,
    p_done: !!r.done,
  };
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
