// ashrain.out — 방학 숙제 검사 · 질문하기 (#/hw, 로그인 없이 — Park 2026-12-21)
// 프린트 마지막 쪽 QR 이 이 화면으로 온다(학생 · 프린트마다 따로 만들지 않음).
//   #/hw          — 고르기: 📷 숙제 검사 · ❓ 질문하기
//   #/hw/check    — 숙제 검사: 「선생님께 채점 요청」과 같은 흐름(AskGrade hw) — 이름은 강사도구 학생 이름 그대로, 쪽 사진 → AI 채점 → 2중 대조면 강사도구에 바로
//   #/hw/ask[/코드] — 질문하기: 프린트 코드 + 문제 번호 → 푸는 방법(답이 나오기 직전까지, 등록 정보의 hint). 정답은 보여 주지 않는다.
// 어느 프린트가 열리는지 · 기간은 서버가 프린트 등록 정보(hw)로 가린다(api/_lib/gradereq.js hwOpen · hwHintCore).
import { lazy, Suspense, useState } from "react";
import SolveShell from "../solve/SolveShell";
import { shownInput } from "../../components/PrintFind";
import { normCode, fmtCode } from "../../lib/testmaker";

const AskGrade = lazy(() => import("../photo/AskGrade"));

const CSS = `
.hw-hero { border:1px solid var(--border); background:var(--surface2); border-radius:16px; padding:16px; margin-bottom:12px; }
.hw-hero h2 { margin:0 0 6px; font-size:19px; }
.hw-hero p { margin:0; font-size:13px; line-height:1.7; color:var(--muted); }
.hw-go { display:flex; flex-direction:column; gap:10px; }
.hw-go button { display:flex; align-items:center; gap:14px; text-align:left; width:100%; padding:16px; border-radius:16px; border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; cursor:pointer; }
.hw-go button.main { border-color: color-mix(in srgb, var(--accent) 55%, var(--border)); background: color-mix(in srgb, var(--accent) 8%, var(--surface)); }
.hw-go .ic { font-size:30px; }
.hw-go b { display:block; font-size:16px; }
.hw-go small { display:block; font-size:12.5px; color:var(--muted); line-height:1.55; margin-top:3px; }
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

function Hub() {
  return (
    <>
      <div className="hw-hero">
        <h2>방학 숙제, 끝까지 왔어요!</h2>
        <p>다 푼 쪽을 찍어 올리면 바로 채점돼요. 모르는 문제는 프린트 코드와 문제 번호만 넣으면 푸는 방법을 볼 수 있어요 — 답은 직접 구해 봐요.</p>
      </div>
      <div className="hw-go">
        <button className="main" onClick={() => (location.hash = "#/hw/check")}>
          <span className="ic">📷</span><span><b>숙제 검사</b><small>이름 · 프린트 코드를 넣고 푼 쪽을 찍어 올려요. 선생님 명단의 이름 그대로 넣어야 해요.</small></span>
        </button>
        <button onClick={() => (location.hash = "#/hw/ask")}>
          <span className="ic">❓</span><span><b>질문하기</b><small>프린트 코드와 문제 번호를 넣으면 푸는 방법을 차례로 보여 줘요(답이 나오기 직전까지).</small></span>
        </button>
      </div>
    </>
  );
}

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
  const ok = normCode(code).length === 6 && /^\d{1,3}$/.test(no.trim());
  async function go(n = no) {
    setBusy(true); setErr("");
    try { setRes(await hint(normCode(code), String(n).trim())); }
    catch (e) { setErr(e.message); setRes(null); }
    finally { setBusy(false); }
  }
  const step = (d) => { const n = Number(res.no) + d; if (n < 1 || n > res.n) return; setNo(String(n)); go(n); };
  return (
    <>
      <div className="sv-card">
        <form className="hw-f" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) go(); }}>
          <label>프린트 코드<input className="code" value={code} onChange={(e) => { setCode(shownInput(e.target.value)); setErr(""); }} placeholder="종이 오른쪽 위 코드 (예: X3K-56Q)"
            autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>
          <label>문제 번호<input value={no} onChange={(e) => { setNo(e.target.value.replace(/[^\d]/g, "").slice(0, 3)); setErr(""); }} inputMode="numeric" placeholder="예: 12" /></label>
          <button className="sv-btn pri" type="submit" disabled={!ok || busy}>{busy ? "찾는 중…" : "푸는 방법 보기"}</button>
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
  const parts = String(hash).split("?")[0].split("/");       // #, hw, check|ask, 코드
  const page = parts[2] || "";
  if (page === "check") return <Suspense fallback={null}><AskGrade hw initial={decodeURIComponent(parts[3] || "")} /></Suspense>;
  return (
    <SolveShell title={page === "ask" ? "질문하기" : "방학 숙제"} back={page ? "#/hw" : ""} sub="">
      <style>{CSS}</style>
      {page === "ask" ? <Ask initial={decodeURIComponent(parts[3] || "")} /> : <Hub />}
    </SolveShell>
  );
}
