// ashrain.out — 숙제 화면으로 풀기 (#/hw/check/<코드>/solve, 등록 정보 hw.screen) (Park 2026-12-23: 링크로 열어 풀거나 내려받게)
// 문제(등록 정보 items[].q)를 보고 답을 숫자판으로 넣는다 — 근호 · 분수까지. 사진 · AI 없이 서버가 바로 정답과 맞댄다(정답은 안 보냄).
// 쓴 문항만 채점하고, 안 쓴 문항은 이번 차에 남는다. 쓰던 답은 이 기기에 남아서 닫았다 열어도 이어진다.
import { useEffect, useMemo, useRef, useState } from "react";
import { radHtml, parseRad, radValue, RAD_CSS } from "../../lib/radical";
import { normName } from "../../lib/gradereq";
import { deskCall, ls } from "../../lib/hwapi";

const CSS = `
.hs-l { display:flex; flex-direction:column; gap:10px; padding-bottom:300px; }
.hs-st { font-size:13px; font-weight:800; color:var(--muted); margin:10px 0 9px; }
.hs-q { display:block; width:100%; text-align:left; padding:13px 14px; border-radius:14px; border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; cursor:pointer; scroll-margin:80px 0 320px; }
.hs-q.on { border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent); }
.hs-q.bad { border-color:var(--bad); }
.hs-q .e { display:flex; align-items:center; gap:12px; font-size:20px; line-height:2; overflow-x:auto; }
.hs-q .e b { flex:none; font-size:14px; min-width:26px; }
.hs-q .a { display:flex; align-items:center; gap:8px; margin-top:6px; min-height:42px; padding:4px 12px; border-radius:11px; background:var(--surface2); border:1px solid var(--border); font-size:19px; line-height:1.9; }
.hs-q .a small { font-size:12.5px; color:var(--muted); flex:none; }
.hs-q .a i { display:inline-block; width:2px; height:1.15em; background:var(--accent); margin-left:1px; vertical-align:middle; animation:hsb 1s steps(2) infinite; }
.hs-q .w { margin:6px 0 0; font-size:12.5px; color:var(--bad); }
@keyframes hsb { 50% { opacity:0; } }
@media (prefers-reduced-motion: reduce) { .hs-q .a i { animation:none; } }
.hs-pad { position:fixed; left:0; right:0; bottom:0; z-index:40; background:var(--surface); border-top:1px solid var(--border); padding:8px 10px calc(10px + env(safe-area-inset-bottom)); }
.hs-pad .g { display:grid; grid-template-columns:repeat(5, 1fr); gap:6px; max-width:560px; margin:0 auto; }
.hs-pad button.k { height:46px; border-radius:11px; border:1px solid var(--border); background:var(--surface2); color:var(--text); font-size:19px; font-weight:700; font-family:inherit; cursor:pointer; touch-action:manipulation; }
.hs-pad button.k.f { background: color-mix(in srgb, var(--accent) 13%, var(--surface2)); }
.hs-pad button.k:active { transform:scale(.96); }
.hs-pad .go { max-width:560px; margin:7px auto 0; display:flex; gap:8px; }
.hs-pad .go .sv-btn { flex:1; }
${RAD_CSS}
`;
// 숫자판 — [보이는 것, 들어가는 글자, 읽어 주는 말]
const KEYS = [["7"], ["8"], ["9"], ["√", "√", "근호"], ["⌫", "<", "지우기"], ["4"], ["5"], ["6"], ["분수", "/", "분수 — 분자 다음에 눌러요"], ["−", "-", "빼기"],
  ["1"], ["2"], ["3"], ["("], ["+", "+", "더하기"], ["0"], [".", ".", "소수점"], ["다 지움", "x", "이 답 모두 지우기"], [")"], ["다음", ">", "다음 문항"]];
const okAns = (t) => { const e = parseRad(t); return !!e && !!radValue(e); };
const H = ({ t }) => <span dangerouslySetInnerHTML={{ __html: radHtml(t) }} />;

export default function HwSolve({ code, name, onExit, onDone }) {
  const key = `ash.hw.draft.${code}.${normName(name)}`;
  const [req, setReq] = useState(null);
  const [ans, setAns] = useState(() => { try { return JSON.parse(ls.get(key) || "{}") || {}; } catch { return {}; } });
  const [cur, setCur] = useState(null);               // 지금 답을 쓰는 문항 seq
  const [bad, setBad] = useState(() => new Set());
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);             // 안 쓴 문항이 있을 때 한 번 더 묻기
  const begun = useRef(false), list = useRef(null);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    deskCall("start", { code, name, screen: true }).then((j) => {
      setReq(j);
      setCur(j.items?.[0]?.seq ?? null);
    }).catch((e) => setErr(e.message));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => req?.items || [], [req]);
  const wrote = items.filter((it) => (ans[it.seq] || "").trim());
  const put = (seq, t) => {
    const n = { ...ans, [seq]: t };
    if (!t) delete n[seq];
    setAns(n); ls.set(key, JSON.stringify(n)); setSure(false);
    if (bad.has(seq)) { const b = new Set(bad); b.delete(seq); setBad(b); }
  };
  const go = (seq) => { setCur(seq); requestAnimationFrame(() => list.current?.querySelector(`[data-q="${seq}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" })); };
  function press(k) {
    if (cur == null) return;
    const t = ans[cur] || "";
    if (k === ">") { const i = items.findIndex((it) => it.seq === cur); const nx = items[i + 1] || items.find((it) => !(ans[it.seq] || "").trim()); if (nx) go(nx.seq); return; }
    if (k === "<") return put(cur, t.slice(0, -1));
    if (k === "x") return put(cur, "");
    if (t.length < 40) put(cur, t + k);
  }
  // 글쇠판(PC)으로도 — r 은 근호
  useEffect(() => {
    const on = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !req) return;
      const k = e.key === "Backspace" ? "<" : e.key === "Enter" || e.key === "Tab" ? ">" : /^[0-9.()+\-/√]$/.test(e.key) ? e.key : /^[rR]$/.test(e.key) ? "√" : "";
      if (!k || (e.key === "Enter" && e.target?.tagName === "BUTTON" && !e.target.closest(".hs-q"))) return;
      e.preventDefault(); press(k);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  async function submit() {
    if (busy) return;
    const wrong = new Set(wrote.filter((it) => !okAns(ans[it.seq])).map((it) => it.seq));
    if (wrong.size) { setBad(wrong); go([...wrong][0]); return; }
    if (wrote.length < items.length && !sure) { setSure(true); return; }
    setBusy(true); setErr("");
    try {
      const j = await deskCall("finish", { id: req.id, answers: wrote.map((it) => ({ seq: it.seq, text: ans[it.seq] })) });
      const left = { ...ans };
      for (const it of wrote) delete left[it.seq];
      ls.set(key, JSON.stringify(left));
      onDone(j);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }
  if (!req) return (
    <div className="sv-card">
      {err ? <><p style={{ margin: "0 0 12px", fontSize: 14.5, lineHeight: 1.7 }}>{err}</p><button className="sv-btn pri" onClick={onExit}>숙제 첫 화면으로</button></> : <p className="sv-small" style={{ margin: 0 }}>문제를 여는 중…</p>}
    </div>
  );
  let stage = "";
  return (
    <>
      <style>{CSS}</style>
      <p className="sv-small" style={{ margin: "0 0 10px", lineHeight: 1.7 }}>{req.plan.round > 1 ? `${req.plan.round}차 채점 · 다시 풀 문항 ${items.length}개예요. ` : ""}종이에 풀고 답을 눌러 넣어요. 분모에 근호가 없게, 근호 안은 가장 작은 자연수로 써요.</p>
      <div className="hs-l" ref={list}>
        {items.map((it) => {
          const st = String(it.topic || "").split(" · ")[0], head = st && st !== stage ? (stage = st) : "";
          const t = ans[it.seq] || "", on = cur === it.seq;
          return (
            <div key={it.seq}>
              {head && <p className="hs-st">{head}</p>}
              <button type="button" className={`hs-q${on ? " on" : ""}${bad.has(it.seq) ? " bad" : ""}`} data-q={it.seq} aria-label={`${it.label}번 답 쓰기`} onClick={() => go(it.seq)}>
                <span className="e"><b>{it.label}</b><H t={it.q} /></span>
                <span className="a"><small>답</small>{t ? <H t={t} /> : null}{on && <i />}</span>
                {bad.has(it.seq) && <p className="w">답을 다시 봐 주세요. 식이 덜 끝난 것 같아요.</p>}
              </button>
            </div>
          );
        })}
      </div>
      <div className="hs-pad">
        {err && <p className="sv-small" role="alert" style={{ color: "var(--bad)", textAlign: "center", margin: "0 0 6px" }}>{err}</p>}
        {sure && <p className="sv-small" style={{ textAlign: "center", margin: "0 0 6px", color: "var(--text)" }}>아직 답을 안 쓴 문항이 {items.length - wrote.length}개 있어요. 쓴 문항만 채점할까요?</p>}
        <div className="g">{KEYS.map(([s, v = s, l]) => <button key={s} type="button" className={`k${/^\d$/.test(s) ? "" : " f"}`} style={s.length > 1 ? { fontSize: 14 } : undefined} aria-label={l || s} onClick={() => press(v)}>{s}</button>)}</div>
        <div className="go"><button className="sv-btn pri" disabled={!wrote.length || busy} onClick={submit}>{busy ? "채점하는 중…" : sure ? `쓴 ${wrote.length}문항만 채점받기` : `채점받기 (${wrote.length}/${items.length})`}</button></div>
      </div>
    </>
  );
}
