// 시록고 · 강의실 모니터 — 격언 도우미(리모컨) ↔ 모니터 화면 잇기
// DB 표를 새로 만들지 않는다. 같은 계정으로 로그인한 기기끼리 Supabase Realtime 방송(broadcast) 채널 하나로 말을 주고받고,
// 같은 브라우저의 다른 탭은 BroadcastChannel로도 받는다(둘로 같은 말이 와도 번호 n으로 한 번만 쓴다).
// 모니터는 presence로 「켜져 있음」을 알린다 → 격언 도우미에 「모니터 n대 연결」이 보인다.
// 주고받는 말: { t: "pin", id } 격언 고정 · { t: "unpin" } 고정 풀기 · { t: "mode", mode } 재생 모드 바꾸기 · { t: "clock", on: true | false | "toggle" } 위쪽 시계
// 모니터는 받은 고정을 기기에 기억한다(껐다 켜도 이어서). 채널이 막혀도 모니터는 혼자 계속 돈다.
import { supabase } from "../../../supabaseClient";

const BC_NAME = "seirocco-monitor";
const PIN_KEY = "seirocco.mon.pin";

export const loadPin = () => { try { const o = JSON.parse(localStorage.getItem(PIN_KEY) || "null"); return o && o.id ? o : null; } catch { return null; } };
export const savePin = (pin) => { try { if (pin) localStorage.setItem(PIN_KEY, JSON.stringify(pin)); else localStorage.removeItem(PIN_KEY); } catch { /* 사생활 모드 */ } };

const nonce = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/**
 * role: "monitor" | "remote". onMsg(msg) — 받은 말. onPeers(모니터 수, 연결 상태 "on" | "off" | "local")
 * 돌려주는 것: { send(msg), close() }
 */
export function openLink({ role, onMsg, onPeers }) {
  const seen = new Set();
  const take = (msg) => {
    if (!msg || typeof msg !== "object" || !msg.t) return;
    if (msg.n) { if (seen.has(msg.n)) return; seen.add(msg.n); if (seen.size > 200) seen.delete(seen.values().next().value); }
    onMsg?.(msg);
  };
  let bc = null;
  try { if (typeof BroadcastChannel !== "undefined") { bc = new BroadcastChannel(BC_NAME); bc.onmessage = (ev) => take(ev.data); } } catch { bc = null; }

  let ch = null, closed = false;
  const me = role + "-" + nonce();
  onPeers?.(0, "local");
  (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid || closed) return;
      ch = supabase.channel(`seirocco-mon-${uid}`, { config: { broadcast: { self: false }, presence: { key: me } } });
      ch.on("broadcast", { event: "mon" }, ({ payload }) => take(payload));
      ch.on("presence", { event: "sync" }, () => {
        const st = ch.presenceState();
        const mons = Object.values(st).flat().filter((x) => x.role === "monitor").length;
        onPeers?.(mons, "on");
      });
      ch.subscribe(async (status) => {
        if (closed) return;
        if (status === "SUBSCRIBED") { try { await ch.track({ role, at: Date.now() }); } catch { /* 무시 */ } }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") onPeers?.(0, "off");
      });
    } catch { onPeers?.(0, "off"); }
  })();

  return {
    send(msg) {
      const m = { ...msg, n: nonce() };
      try { bc?.postMessage(m); } catch { /* 무시 */ }
      try { ch?.send({ type: "broadcast", event: "mon", payload: m }); } catch { /* 무시 */ }
      if (m.t === "pin") savePin({ id: m.id, at: Date.now() });   // 같은 기기에서 나중에 켠 모니터도 이어받게
      if (m.t === "unpin") savePin(null);
    },
    close() {
      closed = true;
      try { bc?.close(); } catch { /* 무시 */ }
      try { if (ch) supabase.removeChannel(ch); } catch { /* 무시 */ }
    },
  };
}
