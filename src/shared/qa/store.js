// src/shared/qa/store.js — 정반합: 진행 상태(이 기기) + 응답 기록(서버 qa_responses로 올릴 대기열)
// 진행은 localStorage에 계정별로 둔다. 응답(고른 질문 · 이유 · 직접 쓴 질문)은 대기열에 쌓았다가 올리고,
// 표가 아직 없거나 오프라인이면 그대로 두고 다음에 다시 올린다(client_id로 중복 방지).

const KEY = (uid) => `ashrain.qa.v1.${uid || "anon"}`;
const QUEUE_MAX = 800;
const blank = () => ({ v: 1, units: {}, queue: [], last: null, sent: 0 });

export function loadState(uid, ls = globalThis.localStorage) {
  try { const s = JSON.parse(ls?.getItem(KEY(uid)) || "null"); return s?.v === 1 ? { ...blank(), ...s } : blank(); }
  catch { return blank(); }
}
export function saveState(uid, st, ls = globalThis.localStorage) {
  try { ls?.setItem(KEY(uid), JSON.stringify(st)); } catch { /* 저장 못 해도 학습은 계속 */ }
}

export const uuid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID()
  : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));

// 응답 한 줄 — stage: cog · comp · apply · solve
export function makeRow(subject, app, unitId, stage, f = {}) {
  return {
    client_id: uuid(), client_ts: new Date().toISOString(), subject, app, unit_id: unitId, stage,
    item: f.item ?? null, picked: f.picked ?? null, correct: f.correct ?? null,
    body: f.body ? String(f.body).slice(0, 1000) : null, shown: f.shown ?? null,
    none: !!f.none, self_type: f.self_type ?? null,
  };
}
export const enqueue = (queue, row) => [...queue, row].slice(-QUEUE_MAX);

// 대기열 올리기 → { left, sent, error }. 실패하면 남은 줄을 그대로 돌려준다.
export async function flush(sb, queue, size = 100) {
  let left = queue.slice(), sent = 0;
  while (left.length) {
    const batch = left.slice(0, size);
    const { error } = await sb.from("qa_responses").insert(batch);
    if (!error) { sent += batch.length; left = left.slice(batch.length); continue; }
    if (error.code !== "23505") return { left, sent, error: error.message || String(error) };
    // 이미 올라간 줄이 섞여 있다 — 한 줄씩, 중복은 올라간 것으로 친다
    for (const row of batch) {
      const { error: e } = await sb.from("qa_responses").insert(row);
      if (e && e.code !== "23505") return { left, sent, error: e.message || String(e) };
      sent++; left = left.slice(1);
    }
  }
  return { left, sent, error: null };
}
