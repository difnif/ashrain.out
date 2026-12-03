// ashrain.out — 개념 읽기 자취를 서버(concept_reads)와 맞춘다 (2026-12-04)
// · 읽는 화면은 이 기기에 먼저 적고(lib/conceptRead.js) queuePush 를 부른다 → 몇 초 모아 서버 함수 concept_read_put 으로 보낸다.
//   서버는 본 단락을 합집합으로 합치고 끝까지 읽은 때는 처음 것을 지킨다(supabase/2026-12_concept_reads.sql) — 여러 번 보내도 안전하다.
// · 개념 목록 · 홈은 syncReads, 읽는 화면은 pullRead 로 서버 자취를 받아 이 기기 자취에 합친다 — 다른 기기에서 읽은 것도 보인다.
// · 실패는 조용히 — 「보낼 것」으로 남겨 두고 화면을 떠날 때(숨김) · 다음 방문 때 다시 보낸다. 로그인 전에는 보내지 않는다.
// · 같은 브라우저에서 계정이 바뀌면(로그아웃 → 다른 학생 로그인) 자취 칸도 바꾼다(setReadUser).
import { setReadUser, readUser, dirtyRead, dirtyIds, clearDirty, mergeServerRows, pushArgs, rowToRec, READ_MAX } from "./conceptRead.js";

export const PUSH_DELAY = 5000;        // 새 자취를 모았다가 보내는 틈(ms) — 단락을 넘길 때마다 보내지 않게
export const SYNC_TTL = 60 * 1000;     // 받아 합치기를 다시 하지 않는 틈 — 홈 → 개념 목록처럼 잇달아 열 때
const PENDING_MAX = 60;                // 한 번에 몰아 보내는 밀린 자취 수(처음 로그인 때 옮긴 자취 등)
const COLS = "concept_id, seen, n, last_block, done_at, updated_at";

// supabase 는 쓸 때 불러온다 — 테스트는 __setReadSyncClient 로 가짜를 꽂는다(tests/concept-read-sync.test.mjs)
let client = null;
const sb = async () => client || (client = (await import("../supabaseClient.js")).supabase);
export function __setReadSyncClient(c) { client = c; initP = null; syncP = null; syncAt = 0; timers.forEach(clearTimeout); timers.clear(); inflight.clear(); }

let initP = null, syncP = null, syncAt = 0, draining = null;
const timers = new Map(), inflight = new Map();

/** 지금 로그인한 계정으로 자취 칸을 맞춘다(한 번만 — 계정이 바뀌면 알아서 따라간다) */
export function initReads() {
  if (initP) return initP;
  initP = (async () => {
    try {
      const s = await sb();
      const { data } = await s.auth.getSession();
      setReadUser(data?.session?.user?.id || null);
      s.auth.onAuthStateChange((_e, sess) => {
        const u = sess?.user?.id || null;
        if (u === readUser()) return;
        setReadUser(u);
        syncP = null; syncAt = 0;
        // 콜백 안에서 supabase 를 기다리면 인증 잠금과 엇갈릴 수 있어 한 박자 뒤에
        if (u) setTimeout(() => { syncReads().catch(() => {}); }, 0);
      });
    } catch { setReadUser(null); }
    if (typeof document !== "undefined" && typeof window !== "undefined") {
      const onHide = () => { if (document.visibilityState === "hidden") flushReads(); };
      document.addEventListener("visibilitychange", onHide);
      window.addEventListener("pagehide", () => flushReads());
    }
  })();
  return initP;
}

/** 이 개념의 새 자취를 보내도록 예약 — 이미 예약돼 있으면 그때 최신 자취가 함께 간다 */
export function queuePush(id, delay = PUSH_DELAY) {
  const k = String(id ?? "");
  if (!k || timers.has(k)) return;
  timers.set(k, setTimeout(() => { timers.delete(k); pushOne(k); }, Math.max(0, delay)));
}

/** 한 개념의 보낼 자취를 서버로 → 성공(또는 보낼 것 없음) true */
export async function pushOne(id) {
  const k = String(id ?? "");
  await initReads();
  const uid = readUser();
  if (!uid || !k) return false;
  const prev = inflight.get(k);
  if (prev) { try { await prev; } catch { /* 앞선 것의 실패는 이번에 다시 */ } }
  const rec = dirtyRead(k);
  if (!rec) return true;
  const run = (async () => {
    try {
      const s = await sb();
      const { error } = await s.rpc("concept_read_put", pushArgs(k, rec));
      if (error) return false;
      if (readUser() === uid) clearDirty(k, rec.at);
      return true;
    } catch { return false; }
  })();
  inflight.set(k, run);
  try { return await run; } finally { if (inflight.get(k) === run) inflight.delete(k); }
}

/** 예약된 것을 기다리지 않고 지금 보낸다(화면을 숨길 때 · 떠날 때) */
export function flushReads() {
  const ks = [...timers.keys()];
  for (const k of ks) { clearTimeout(timers.get(k)); timers.delete(k); }
  return Promise.all(ks.map((k) => pushOne(k)));
}

/** 밀린 자취(보내다 실패 · 오프라인 · 로그인 전에 읽은 것)를 하나씩 보낸다 — 한 번 실패하면 다음 기회에 */
export function pushPending() {
  if (draining) return draining;
  draining = (async () => {
    await initReads();
    const uid = readUser();
    if (!uid) return 0;
    let ok = 0;
    for (const k of dirtyIds().slice(0, PENDING_MAX)) {
      if (readUser() !== uid || timers.has(k)) continue;
      if (!(await pushOne(k))) break;
      ok++;
    }
    return ok;
  })().finally(() => { draining = null; });
  return draining;
}

/** 서버의 내 자취(최근 READ_MAX 개)를 받아 이 기기 자취에 합친다 → 바뀐 개념 id 들 */
export async function pullReads() {
  await initReads();
  const uid = readUser();
  if (!uid) return [];
  try {
    const s = await sb();
    // 관리자는 RLS 로 모든 학생의 줄을 볼 수 있으니 user_id 로 꼭 거른다
    const { data, error } = await s.from("concept_reads").select(COLS).eq("user_id", uid)
      .order("updated_at", { ascending: false }).limit(READ_MAX);
    if (error || readUser() !== uid) return [];
    return mergeServerRows(data || []);
  } catch { return []; }
}

/** 한 개념의 서버 자취를 받아 합친다 → 서버 자취(없거나 실패하면 null) — 읽는 화면의 「이어 읽기」에 쓴다 */
export async function pullRead(id) {
  await initReads();
  const uid = readUser(), k = String(id ?? "");
  if (!uid || !k) return null;
  try {
    const s = await sb();
    const { data, error } = await s.from("concept_reads").select(COLS).eq("user_id", uid).eq("concept_id", k).maybeSingle();
    if (error || !data || readUser() !== uid) return null;
    mergeServerRows([data]);
    return rowToRec(data);
  } catch { return null; }
}

/** 받아 합치고 → 밀린 것 보내기. 잇달아 불려도 SYNC_TTL 안에는 한 번만 → 바뀐 개념 id 들 */
export function syncReads() {
  const now = Date.now();
  if (syncP && now - syncAt < SYNC_TTL) return syncP;
  syncAt = now;
  syncP = (async () => {
    const changed = await pullReads();
    pushPending().catch(() => {});
    return changed;
  })().catch(() => []);
  return syncP;
}
