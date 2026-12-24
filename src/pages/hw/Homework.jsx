// ashrain.out — 방학 숙제 검사 · 질문하기 (#/hw, 로그인 없이 — Park 2026-12-21)
// 프린트 마지막 쪽 QR 이 이 화면으로 온다(학생 · 프린트마다 따로 만들지 않음).
//   #/hw          — 첫 화면(HwDesk): 이름 + 프린트 코드 → 그 숙제의 채점 · 개념 설명으로(어느 QR 로 들어와도 같음, Park 12-23) · 📷 숙제 검사 · ❓ 질문하기 바로 가기
//   #/hw/check    — 숙제 검사: 「선생님께 채점 요청」과 같은 흐름(AskGrade hw) — 이름은 강사도구 학생 이름 그대로, 쪽 사진 → AI 채점 → 2중 대조면 강사도구에 바로
//   #/hw/check/<코드>/sol — 해설 확인하기(해설을 둔 프린트만, Park 2026-12-24): 문항별 · 전체. #/hw/ask 에 그 코드를 넣어도 같은 화면
//   #/hw/check/<코드>[/grade | /help] — 코드가 든 QR: 여러 차 채점 숙제(HwDesk — 이름 확인 · 1차 · 2차 · 3차 채점 · 개념 예제 · 이어진 프린트, Park 2026-12-23). 그 밖의 프린트면 예전 숙제 검사
//   #/hw/ask[/코드] — 질문하기: 프린트 코드 + 문제 번호 → 푸는 방법(답이 나오기 직전까지, 등록 정보의 hint). 정답은 보여 주지 않는다.
//                     개념 · 단계별 예제를 둔 프린트(등록 정보 hw.help)면 번호 없이 그 내용을 바로 보여 준다.
// 어느 프린트가 열리는지 · 기간은 서버가 프린트 등록 정보(hw)로 가린다(api/_lib/gradereq.js hwOpen · hwHintCore).
import { lazy, Suspense, useEffect, useState } from "react";
import SolveShell from "../solve/SolveShell";
import { shownInput } from "../../components/PrintFind";
import { normCode, fmtCode } from "../../lib/testmaker";

const AskGrade = lazy(() => import("../photo/AskGrade"));
const HwDesk = lazy(() => import("./HwDesk"));
const HwHelp = lazy(() => import("./HwHelp"));
const HwSolution = lazy(() => import("./HwSolution"));

const CSS = `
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

async function hint(code, no) {
  let r;
  try { r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "hwhint", code, no }) }); }
  catch { throw new Error("인터넷 연결을 확인해 주세요"); }
  let j = null;
  try { j = await r.json(); } catch { /* */ }
  if (!r.ok) throw new Error((j && j.error) || `요청 실패 (${r.status})`);
  return j;
}

function Ask({ initial }) {
  const [code, setCode] = useState(initial ? fmtCode(normCode(initial)) : "");
  const [no, setNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState(null);
  const [sol, setSol] = useState(null);        // 해설을 둔 프린트
  const [help, setHelp] = useState(null);      // 개념 · 단계별 예제를 둔 프린트
  const ok = normCode(code).length === 6 && /^\d{0,3}$/.test(no.trim());      // 번호가 비면 개념 설명(그 프린트에 있을 때)
  /** 번호 없이 물어 개념 · 예제가 있으면 그것을, 잠긴 숙제면 숙제 화면으로. 없으면 false(번호로 묻는 프린트) */
  async function openHelp(c) {
    let r;
    try { r = await hint(c, ""); } catch { return false; }
    if (r.sol) { setSol(r); return true; }
    if (r.help) { setHelp(r); return true; }
    if (r.desk) { location.replace(`#/hw/check/${r.code}`); return true; }
    return false;
  }
  useEffect(() => { const c = normCode(initial); if (c.length === 6) openHelp(c); }, [initial]);
  async function go(n = no) {
    setBusy(true); setErr("");
    try { const r = await hint(normCode(code), String(n).trim()); if (r.sol) { setSol({ ...r, at: String(n).trim() }); return; } if (r.help || r.desk) { await openHelp(normCode(code)); return; } setRes(r); }
    catch (e) { setErr(e.message); setRes(null); }
    finally { setBusy(false); }
  }
  const step = (d) => { const n = Number(res.no) + d; if (n < 1 || n > res.n) return; setNo(String(n)); go(n); };
  if (sol) return <Suspense fallback={null}><HwSolution code={sol.code} data={sol} at={sol.at} /></Suspense>;
  if (help) return (
    <>
      <p style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 800, lineHeight: 1.45, wordBreak: "keep-all" }}>{help.title}</p>
      {help.desk && <button className="sv-btn pri full" style={{ marginBottom: 12 }} onClick={() => (location.hash = `#/hw/check/${help.code}`)}>📷 채점 받으러 가기</button>}
      <Suspense fallback={null}><HwHelp help={help.help} /></Suspense>
    </>
  );
  return (
    <>
      <div className="sv-card">
        <form className="hw-f" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) go(); }}>
          <label>프린트 코드<input className="code" value={code} onChange={(e) => { setCode(shownInput(e.target.value)); setErr(""); }} placeholder="종이 오른쪽 위 코드 (예: X3K-56Q)"
            autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>
          <label>문제 번호<input value={no} onChange={(e) => { setNo(e.target.value.replace(/[^\d]/g, "").slice(0, 3)); setErr(""); }} inputMode="numeric" placeholder="예: 12 (해설 · 개념 설명은 비워 두어요)" /></label>
          <button className="sv-btn pri" type="submit" disabled={!ok || busy}>{busy ? "찾는 중…" : no.trim() ? "푸는 방법 보기" : "보기"}</button>
        </form>
        {err && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)", lineHeight: 1.6 }}>{err}</p>}
      </div>
      {res && (
        <div className="sv-card">
          <div className="sv-sec" style={{ marginTop: 0 }}>{res.title} · {res.no}번{res.topic ? ` · ${res.topic}` : ""}</div>
          {res.q && <div className="hw-q">{res.q}</div>}
          <ol className="hw-steps">
            {res.hint.map((h, i) => <li key={i} className={i === res.hint.length - 1 && /마지막/.test(h) ? "last" : ""}>{h.replace(/^→\s*/, "")}</li>)}
          </ol>
          <p className="sv-small" style={{ marginTop: 10, lineHeight: 1.7 }}>여기까지 따라왔으면 마지막 계산은 직접! 답을 구한 뒤 빠른 정답이나 「숙제 검사」로 확인해요.</p>
          <div className="hw-more">
            <button className="sv-btn ghost" disabled={busy || Number(res.no) <= 1} onClick={() => step(-1)}>← {Number(res.no) - 1}번</button>
            <button className="sv-btn ghost" disabled={busy || Number(res.no) >= res.n} onClick={() => step(1)}>{Number(res.no) + 1}번 →</button>
          </div>
        </div>
      )}
    </>
  );
}

export default function Homework({ hash = "" }) {
  const [path, query = ""] = String(hash).split("?");
  const parts = path.split("/");                             // #, hw, check|ask, 코드, grade|help
  const page = parts[2] || "";
  const code = decodeURIComponent(parts[3] || "");
  if (!page || (page === "check" && normCode(code).length === 6))      // 첫 화면(이름 · 코드) ↔ 그 숙제 화면 — 같은 자리라 넣은 것이 이어진다
    return <Suspense fallback={null}><HwDesk code={page ? code : ""} view={page ? parts[4] || "" : ""} go={/(^|&)go=1/.test(query)} /></Suspense>;
  if (page === "check") return <Suspense fallback={null}><AskGrade hw /></Suspense>;
  return (
    <SolveShell title="해설 확인하기 · 질문하기" back="#/hw" sub="">
      <style>{CSS}</style>
      <Ask initial={code} />
    </SolveShell>
  );
}
