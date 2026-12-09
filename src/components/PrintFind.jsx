// ashrain.out — 프린트 찾기 칸: 종이 프린트 오른쪽 위 코드를 넣으면 그 프린트가 놓인 곳으로 (2026-12-09, lib/printfind.js)
// 한 곳뿐이면 바로 이동, 여러 곳이면 곳마다 버튼. 우물 시트 · 시청각 학습 · #/print/<코드> 가 같은 칸을 쓴다.
import { useEffect, useRef, useState } from "react";
import { findPrint, fmtCode, normCode, hasConfusable } from "../lib/printfind";

const CSS = `
.pf { --pfb:#F3F5F7; --pfbd:#DFE3E8; --pfi:#1F2937; --pfm:#7A838E; --pfa:#0D9488; --pfc:#FFFFFF; font-family: inherit; }
.pf.pf-dark { --pfb:#1C1F26; --pfbd:#2A2E36; --pfi:#E2E8F0; --pfm:#8A929C; --pfa:#5EEAD4; --pfc:#15171C; }
.pf form { display:flex; gap:8px; }
.pf input { flex:1; min-width:0; font-size:17px; font-weight:800; letter-spacing:2px; text-transform:uppercase; padding:10px 12px;
  border-radius:12px; border:1.5px solid var(--pfbd); background:var(--pfb); color:var(--pfi); font-family:inherit; }
.pf input::placeholder { letter-spacing:0; font-weight:600; font-size:13.5px; color:var(--pfm); }
.pf form button { padding:0 15px; border-radius:12px; border:none; background:var(--pfa); color:#fff; font-weight:800; font-family:inherit; font-size:14px; }
.pf.pf-dark form button { color:#0B1F1C; }
.pf form button:disabled { opacity:.45; }
.pf .pf-hint { margin:6px 2px 0; font-size:11.5px; color:var(--pfm); line-height:1.5; }
.pf .pf-msg { margin:8px 2px 0; font-size:12.5px; color:var(--pfi); line-height:1.55; }
.pf .pf-list { display:flex; flex-direction:column; gap:7px; margin-top:9px; }
.pf .pf-go { display:flex; align-items:center; gap:10px; text-align:left; width:100%; padding:10px 12px; border-radius:12px;
  border:1px solid var(--pfbd); background:var(--pfc); color:var(--pfi); cursor:pointer; font-family:inherit; -webkit-tap-highlight-color:transparent; }
.pf .pf-go:active { transform:scale(.985); }
.pf .pf-go .ic { font-size:20px; flex:none; }
.pf .pf-go .nm { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.pf .pf-go .nm b { font-size:13.5px; font-weight:800; overflow-wrap:anywhere; }
.pf .pf-go .nm small { font-size:11px; color:var(--pfm); overflow-wrap:anywhere; }
.pf .pf-go .ar { color:var(--pfm); font-size:18px; flex:none; }
.pf .pf-alt { margin-top:8px; background:none; border:none; padding:4px 2px; color:var(--pfa); font-weight:800; font-size:12.5px; font-family:inherit; cursor:pointer; }
`;

/** 입력칸에 보이는 꼴 — 영문 · 숫자만 대문자로 6글자, 셋째 뒤에 「-」. 0 · O · 1 · I · L 도 지우지 않고 보여서 안내를 띄운다 */
export const shownInput = (s) => {
  const x = String(s || "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 6);
  return x.length > 3 ? `${x.slice(0, 3)}-${x.slice(3)}` : x;
};

/**
 * theme "light" | "dark" · initial 처음 넣어 둘 코드(있으면 바로 찾음) · autoGo 한 곳뿐이면 바로 이동(기본 true)
 * onGo(href) 이동 직전에(우물 시트를 닫으려고 — true 를 돌려주면 이동도 그쪽이) · placeholder 입력칸 안내 · hint 아래 안내 줄
 */
export default function PrintFind({ theme = "light", initial = "", autoGo = true, onGo, placeholder = "프린트 코드 (예: X3K-56Q)", hint = true }) {
  const [v, setV] = useState(initial || "");
  const [st, setSt] = useState(null);          // null | { busy } | { code, places, failed }
  const seq = useRef(0);
  const code = normCode(v);
  const go = (href) => { if (onGo?.(href) === true) return; location.hash = href; };   // onGo 가 true 를 돌려주면 이동은 그쪽이 한다

  const run = async (c) => {
    const my = ++seq.current;
    setSt({ busy: true, code: c });
    let r;
    try { r = await findPrint(c); } catch { r = { code: c, places: [], failed: ["목록"] }; }
    if (my !== seq.current) return;
    setSt(r);
    if (autoGo && r.places.length === 1) go(r.places[0].href);
  };
  useEffect(() => { if (normCode(initial).length === 6) run(normCode(initial)); }, [initial]);   // eslint-disable-line react-hooks/exhaustive-deps

  const shown = st && !st.busy && st.code === code ? st : null;
  return (
    <div className={`pf pf-${theme === "dark" ? "dark" : "light"}`}>
      <style>{CSS}</style>
      <form onSubmit={(e) => { e.preventDefault(); if (code.length === 6) run(code); }} role="search" aria-label="프린트 코드로 찾기">
        <input value={shownInput(v)} onChange={(e) => { setV(shownInput(e.target.value)); if (st && !st.busy) setSt(null); }}
          placeholder={placeholder} aria-label="프린트 코드 6글자" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} inputMode="text" />
        <button type="submit" disabled={code.length !== 6 || st?.busy}>{st?.busy ? "찾는 중" : "찾기"}</button>
      </form>
      {hasConfusable(v)
        ? <p className="pf-hint">코드에는 0 · O · 1 · I · L 이 없어요 — 비슷한 글자를 다시 확인해 주세요.</p>
        : hint && !shown && <p className="pf-hint">종이 프린트 오른쪽 위 「코드 ○○○-○○○」를 넣으면 그 프린트의 해설 · 문제 화면으로 가요.</p>}
      {shown && shown.places.length > 1 && (
        <>
          <p className="pf-msg"><b>{fmtCode(shown.code)}</b> 프린트는 {shown.places.length}곳에 있어요 — 갈 곳을 고르세요.</p>
          <div className="pf-list">
            {shown.places.map((p) => (
              <button key={p.href} type="button" className="pf-go" onClick={() => go(p.href)}>
                <span className="ic" aria-hidden="true">{p.icon}</span>
                <span className="nm"><b>{p.title}</b><small>{p.where}{p.sub ? ` · ${p.sub}` : ""}</small></span>
                <span className="ar" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </>
      )}
      {shown && shown.places.length === 1 && !autoGo && (
        <div className="pf-list">
          {shown.places.map((p) => (
            <button key={p.href} type="button" className="pf-go" onClick={() => go(p.href)}>
              <span className="ic" aria-hidden="true">{p.icon}</span>
              <span className="nm"><b>{p.title}</b><small>{p.where}{p.sub ? ` · ${p.sub}` : ""}</small></span>
              <span className="ar" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}
      {shown && shown.places.length === 0 && (
        <>
          <p className="pf-msg">
            {shown.failed.length
              ? `목록 일부(${shown.failed.join(" · ")})를 불러오지 못했어요 — 잠시 뒤 다시 찾아 주세요.`
              : <><b>{fmtCode(shown.code)}</b> 프린트는 아직 앱에 올라오지 않았어요. 코드를 다시 확인하거나, 선생님께 여쭤 보세요.</>}
          </p>
          <button type="button" className="pf-alt" onClick={() => go(`#/solve/test/code/${shown.code}`)}>시험 코드라면 → 코드로 시험 보기</button>
        </>
      )}
    </div>
  );
}
