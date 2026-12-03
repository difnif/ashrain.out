// 시록고 · 격언 목소리 — Supabase(표 gy_voice_clips · gy_voice_entries, 저장 공간 gy-voice/<uid>/…) · 본인 것만(RLS)
// SQL: supabase/2026-12_gy_voice.sql
import { supabase } from "../../../supabaseClient";

export const VBUCKET = "gy-voice";

async function myId() {
  const { data } = await supabase.auth.getSession();
  const id = data?.session?.user?.id;
  if (!id) throw new Error("로그인이 필요해요");
  return id;
}
const must = (res, what) => { if (res.error) throw new Error(`${what}: ${res.error.message || res.error}`); return res.data; };

async function allRows(build) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = must(await build().range(from, from + 999), "목소리 목록");
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

/** 목소리 색인: Map 격언 번호 → { [컷]: { rec?: 줄, ai?: 줄 } }. 로그인 안 했거나 표가 없으면 빈 Map */
export async function loadVoiceIndex() {
  const idx = new Map();
  try {
    await myId();
    const rows = await allRows(() => supabase.from("gy_voice_clips").select("entry_id,seg_key,source,path,dur_ms,text,mime,updated_at").order("entry_id"));
    for (const r of rows) {
      if (!idx.has(r.entry_id)) idx.set(r.entry_id, {});
      const m = idx.get(r.entry_id);
      (m[r.seg_key] ??= {})[r.source] = r;
    }
  } catch { /* 목소리 없이 */ }
  return idx;
}

/** 녹음 상태: Map 격언 번호 → { status, done_at, updated_at } */
export async function loadEntryStatus() {
  const out = new Map();
  try {
    await myId();
    const rows = await allRows(() => supabase.from("gy_voice_entries").select("entry_id,status,done_at,updated_at"));
    for (const r of rows) out.set(r.entry_id, r);
  } catch { /* 없음 */ }
  return out;
}

/** 한 격언에 틀 컷: 녹음(rec) 먼저, 없으면 AI → { [컷]: 줄 } */
export function pickClips(idx, entryId) {
  const m = idx?.get(entryId);
  if (!m) return {};
  const out = {};
  for (const [k, v] of Object.entries(m)) { const r = v.rec || v.ai; if (r && r.dur_ms > 0) out[k] = r; }
  return out;
}

/** 서명 주소(1시간) — paths → { [path]: url } */
export async function signedUrls(paths) {
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return {};
  const { data, error } = await supabase.storage.from(VBUCKET).createSignedUrls(uniq, 3600);
  if (error) throw new Error("목소리 주소: " + error.message);
  const out = {};
  for (const d of data || []) if (d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

const extOf = (mime) => (/mpeg|mp3/.test(mime) ? "mp3" : /wav/.test(mime) ? "wav" : /ogg/.test(mime) ? "ogg" : /mp4|m4a|aac/.test(mime) ? "m4a" : "webm");

/** 컷 하나 저장(같은 컷이면 덮어씀) → 저장된 줄 */
export async function saveClip({ entryId, key, blob, text, durMs, source = "rec" }) {
  const uid = await myId();
  const mime = blob.type || "audio/webm";
  const path = `${uid}/${source}/${entryId}/${key}.${extOf(mime)}`;
  const up = await supabase.storage.from(VBUCKET).upload(path, blob, { contentType: mime, upsert: true, cacheControl: "60" });
  if (up.error) throw new Error("녹음 올리기: " + up.error.message);
  const row = { owner: uid, entry_id: entryId, seg_key: key, source, text: text || "", path, mime, dur_ms: Math.round(durMs || 0), updated_at: new Date().toISOString() };
  const res = await supabase.from("gy_voice_clips").upsert(row, { onConflict: "owner,entry_id,seg_key,source" }).select().single();
  return must(res, "녹음 기록");
}

/** 격언 녹음 상태 바꾸기 */
export async function markEntry(entryId, status) {
  const uid = await myId();
  const now = new Date().toISOString();
  const row = { owner: uid, entry_id: entryId, status, updated_at: now, done_at: status === "done" ? now : null };
  if (status === "partial") {
    // 이미 done이면 그대로 둔다(다시 녹음해도 완료는 유지)
    const cur = must(await supabase.from("gy_voice_entries").select("status").eq("entry_id", entryId).maybeSingle(), "녹음 상태");
    if (cur?.status === "done") { await supabase.from("gy_voice_entries").update({ updated_at: now }).eq("entry_id", entryId); return; }
  }
  must(await supabase.from("gy_voice_entries").upsert(row, { onConflict: "owner,entry_id" }), "녹음 상태");
}

/** 컷 지우기(파일과 줄) */
export async function deleteClip(row) {
  await supabase.storage.from(VBUCKET).remove([row.path]);
  must(await supabase.from("gy_voice_clips").delete().eq("entry_id", row.entry_id).eq("seg_key", row.seg_key).eq("source", row.source), "녹음 지우기");
}

/** 파일 받기(Blob) */
export async function downloadClip(path) {
  const { data, error } = await supabase.storage.from(VBUCKET).download(path);
  if (error) throw new Error("받기: " + (error.message || error));
  return data;
}

/** 소리 길이(ms) — 브라우저가 풀어서 잰다 */
export async function audioDurMs(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  try { const buf = await ac.decodeAudioData(await blob.arrayBuffer()); return Math.round(buf.duration * 1000); }
  finally { try { ac.close(); } catch { /* 무시 */ } }
}
