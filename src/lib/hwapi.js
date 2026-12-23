// ashrain.out — 여러 차 채점 숙제(#/hw/check/<코드>) 화면의 서버 부르기 (2026-12-23)
// 로그인했으면 그 계정으로, 아니면 이 기기의 손님 표로 — 둘 다 desk 표시를 붙여 숙제 프린트만(서버 api/_lib/gradereq.js 가 가림).
import { supabase } from "../supabaseClient";
import { guestToken } from "./guest";

export const NAME_KEY = "ash.gradereq.name";      // 채점 요청 화면(AskGrade)과 같은 칸 — 마지막에 넣은 이름
export const ls = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* */ } } };

export async function deskCall(op, body = {}) {
  const headers = { "content-type": "application/json" }, extra = { desk: true };
  let token = "";
  try { const { data } = await supabase.auth.getSession(); token = data?.session?.access_token || ""; } catch { /* 로그인 안 한 것으로 */ }
  if (token) headers.authorization = `Bearer ${token}`; else extra.guest = guestToken();
  let r;
  try { r = await fetch("/api/photo", { method: "POST", headers, body: JSON.stringify({ task: "gradereq", op, ...extra, ...body }) }); }
  catch { throw Object.assign(new Error("인터넷 연결을 확인해 주세요"), { extra: {} }); }
  let j = null;
  try { j = await r.json(); } catch { /* 본문 없음 */ }
  if (!r.ok) { const { error, ...more } = j || {}; throw Object.assign(new Error(error || `요청 실패 (${r.status})`), { extra: more, status: r.status }); }
  return j;
}
