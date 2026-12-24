// ashrain.out — 방학 숙제 「질문하기」 한 문제씩 — 문제 번호 → 푸는 방법(등록 정보의 hint, 답이 나오기 직전까지). 정답은 보내지 않는다.
// 질문하기 화면(#/hw/ask, Homework.jsx)과 여러 차 채점 숙제 화면(#/hw/check/<코드>/ask, HwDesk.jsx)이 같이 쓴다 (2026-12-24 —
//   문제마다 푸는 방법을 둔 예전 숙제를 1 · 2 · 3차로 켜도, 숙제 화면에서 이름을 다시 넣지 않고 바로 물을 수 있게).
import { useState } from "react";

export const ASK_CSS = `
.hw-f { display:flex; flex-direction:column; gap:10px; }
.hw-f label { display:flex; flex-direction:column; gap:5px; font-size:12.5px; font-weight:800; color:var(--muted); }
.hw-f input { font-size:17px; font-weight:800; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; min-width:0; }
.hw-f input.code { letter-spacing:2px; }
.hw-f input::placeholder { letter-spacing:0; font-size:13.5px; font-weight:600; color:var(--muted); }
.hw-q { font-size:13.5px; line-height:1.7; padding:10px 12px; border-radius:12px; background:var(--surface2); border:1px solid var(--border); margin:10px 0; }
.hw-steps { display:flex; flex-direction:column; gap:8px; margin:0; padding:0; list-style:none; counter-reset:st; }
.hw-steps li { counter-increment:st; display:flex; gap:10px; align-items:flex-start; font-size:14.5px; line-height:1.65; padding:10px 12px; border-radius:12px; border:1px solid var(--border); background:var(--surface); }
.hw-steps li::before { content:counter(st); flex:none; width:24px; height:24px; border-radius:12px; background:var(--accent); color:#fff; font-size:12.5px; font-weight:800; display:flex; align-items:center; justify-content:center; margin-top:1px; }
.hw-steps li.last { border-style:dashed; font-weight:800; }
.hw-steps li.last::before { content:"✎"; }
.hw-more { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
`;

/** 서버에 묻기 — 코드 + 번호(빈 번호면 개념 · 예제가 있는 프린트일 때 그것) */
export async function askHint(code, no) {
  let r;
  try { r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "hwhint", code, no }) }); }
  catch { throw new Error("인터넷 연결을 확인해 주세요"); }
  let j = null;
  try { j = await r.json(); } catch { /* */ }
  if (!r.ok) throw new Error((j && j.error) || `요청 실패 (${r.status})`);
  return j;
}

/** 푸는 방법 한 장 — res { title, no, n, topic, q, hint[] } · onStep(±1) 앞뒤 번호 */
export function HintCard({ res, busy, onStep }) {
  const no = Number(res.no);
  return (
    <div className="sv-card">
      <div className="sv-sec" style={{ marginTop: 0 }}>{res.title} · {res.no}번{res.topic ? ` · ${res.topic}` : ""}</div>
      {res.q && <div className="hw-q">{res.q}</div>}
      <ol className="hw-steps">
        {res.hint.map((h, i) => <li key={i} className={i === res.hint.length - 1 && /마지막/.test(h) ? "last" : ""}>{h.replace(/^→\s*/, "")}</li>)}
      </ol>
      <p className="sv-small" style={{ marginTop: 10, lineHeight: 1.7 }}>여기까지 따라왔으면 마지막 계산은 직접! 답을 구한 뒤 빠른 정답이나 「숙제 검사」로 확인해요.</p>
      <div className="hw-more">
        <button className="sv-btn ghost" disabled={busy || no <= 1} onClick={() => onStep(-1)}>← {no - 1}번</button>
        <button className="sv-btn ghost" disabled={busy || no >= res.n} onClick={() => onStep(1)}>{no + 1}번 →</button>
      </div>
    </div>
  );
}

/** 숙제 화면 안의 질문하기 — 코드는 정해져 있고 번호만 넣는다 */
export default function HwAsk({ code, n = 0 }) {
  const [no, setNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState(null);
  async function go(k = no) {
    if (!String(k).trim() || busy) return;
    setBusy(true); setErr("");
    try { setRes(await askHint(code, String(k).trim())); }
    catch (e) { setErr(e.message); setRes(null); }
    finally { setBusy(false); }
  }
  const step = (d) => { const k = Number(res.no) + d; if (k < 1 || k > res.n) return; setNo(String(k)); go(k); };
  return (
    <>
      <style>{ASK_CSS}</style>
      <div className="sv-card">
        <form className="hw-f" onSubmit={(e) => { e.preventDefault(); go(); }}>
          <label>막힌 문제 번호<input value={no} onChange={(e) => { setNo(e.target.value.replace(/[^\d]/g, "").slice(0, 3)); setErr(""); }} inputMode="numeric" placeholder={n ? `1 ~ ${n}` : "예: 12"} autoFocus /></label>
          <button className="sv-btn pri" type="submit" disabled={!no.trim() || busy}>{busy ? "찾는 중…" : "푸는 방법 보기"}</button>
        </form>
        <p className="sv-small" style={{ margin: "8px 0 0", lineHeight: 1.6 }}>답이 나오기 바로 앞까지만 보여 줘요. 정답은 알려 주지 않아요.</p>
        {err && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)", lineHeight: 1.6 }}>{err}</p>}
      </div>
      {res && <HintCard res={res} busy={busy} onStep={step} />}
    </>
  );
}
