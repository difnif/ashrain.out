// ashrain.out — 숙제 QR 사용 방법 (#/hw/guide[/부분], Park 2026-12-24)
// 부분마다 차례 · 그림(프린트 · 화면) · 도움말. 아래 도우미에게 물으면 그 부분으로 옮겨 주고, 준비된 내용이 없으면 짧게 답한다(서버 task hwguide).
import { useEffect, useRef, useState } from "react";
import SolveShell from "../solve/SolveShell";
import { GUIDE, matchGuide, plainlyOff } from "../../lib/hwguide";

const CSS = `
.hg-toc { display:flex; flex-wrap:wrap; gap:7px; }
.hg-toc button { padding:8px 11px; border-radius:999px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font:inherit; font-size:13px; font-weight:800; cursor:pointer; }
.hg-s { scroll-margin-top:12px; transition:box-shadow .3s; }
.hg-s.hit { box-shadow:0 0 0 3px var(--accent); }
.hg-s h3 { margin:0 0 4px; font-size:17px; font-weight:800; line-height:1.4; word-break:keep-all; }
.hg-lead { margin:0 0 10px; font-size:13.5px; color:var(--muted); line-height:1.6; word-break:keep-all; }
.hg-s ol { margin:0; padding:0; list-style:none; counter-reset:n; }
.hg-s ol li { counter-increment:n; position:relative; padding:0 0 9px 34px; font-size:14.5px; line-height:1.65; word-break:keep-all; }
.hg-s ol li::before { content:counter(n); position:absolute; left:0; top:1px; width:24px; height:24px; border-radius:50%; background:var(--accent); color:#fff; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; }
.hg-im { display:flex; gap:10px; overflow-x:auto; margin:6px 0 12px; padding-bottom:4px; }
.hg-im figure { margin:0; flex:0 0 auto; width:min(250px, 68vw); }
.hg-pr { margin:6px 0 12px; } .hg-pr img { display:block; width:100%; height:auto; border-radius:10px; border:1.5px solid var(--border); background:#fff; } .hg-pr figcaption { font-size:12px; color:var(--muted); margin-top:5px; line-height:1.5; }
.hg-x { align-self:flex-end; border:none; background:none; color:var(--muted); font:inherit; font-size:12px; padding:2px 4px; cursor:pointer; }
.hg-im img { display:block; width:100%; height:auto; border-radius:12px; border:1.5px solid var(--border); background:#fff; }
.hg-im figcaption { font-size:12px; color:var(--muted); margin-top:5px; line-height:1.5; word-break:keep-all; }
.hg-tip { margin:8px 0 0; padding:10px 12px; border-radius:12px; background:var(--surface2); border:1px solid var(--border); font-size:13.5px; line-height:1.65; word-break:keep-all; }
.hg-tip b { display:block; margin-bottom:3px; }
.hg-tip ul { margin:0; padding-left:17px; }
.hg-use { margin-top:10px; display:grid; gap:8px; }
.hg-use div { padding:11px 12px; border-radius:12px; border:1.5px solid var(--accent); font-size:13.5px; line-height:1.65; word-break:keep-all; }
.hg-use b { display:block; font-size:14.5px; margin-bottom:2px; }
.hg-qa dt { font-weight:800; font-size:14px; margin-top:10px; word-break:keep-all; } .hg-qa dd { margin:3px 0 0; font-size:13.5px; line-height:1.65; color:var(--text); word-break:keep-all; }
.hg-pad { height:150px; }
.hg-bot { position:fixed; left:0; right:0; bottom:0; z-index:30; padding:8px 10px calc(8px + env(safe-area-inset-bottom)); background:var(--surface); border-top:1.5px solid var(--border); }
.hg-bot .in { max-width:560px; margin:0 auto; }
.hg-log { max-height:38vh; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding:2px 0 8px; }
.hg-log p { margin:0; max-width:88%; padding:8px 11px; border-radius:14px; font-size:13.5px; line-height:1.6; word-break:keep-all; }
.hg-log .me { align-self:flex-end; background:var(--accent); color:#fff; border-bottom-right-radius:4px; }
.hg-log .bot { align-self:flex-start; background:var(--surface2); border:1px solid var(--border); border-bottom-left-radius:4px; }
.hg-log .bot button { display:inline-block; margin-top:5px; padding:5px 10px; border-radius:999px; border:1.5px solid var(--accent); background:none; color:var(--accent); font:inherit; font-size:12.5px; font-weight:800; cursor:pointer; }
.hg-f { display:flex; gap:7px; }
.hg-f input { flex:1; min-width:0; font:inherit; font-size:15px; padding:10px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); }
.hg-chips { display:flex; gap:6px; overflow-x:auto; padding-bottom:7px; }
.hg-chips button { flex:0 0 auto; padding:6px 10px; border-radius:999px; border:1px solid var(--border); background:var(--surface2); color:var(--text); font:inherit; font-size:12.5px; cursor:pointer; }
`;
const QUICK = ["프린트 코드는 어디 있어요?", "틀린 문제는 어떻게 해요?", "출처 코드는 뭐예요?", "해설지를 받고 싶어요", "이름이 없다고 나와요"];
const titleOf = (id) => GUIDE.find((s) => s.id === id)?.title || "";

async function ask(q) {
  const r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "hwguide", q }) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.error || "지금은 답하지 못했어요");
  return j || { kind: "none" };
}

export default function HwGuide({ to = "" }) {
  const [hit, setHit] = useState(""), [log, setLog] = useState([]), [q, setQ] = useState(""), [busy, setBusy] = useState(false);
  const end = useRef(null);
  const go = (id) => { const el = document.getElementById(`hg-${id}`); if (!el) return; el.scrollIntoView({ behavior: "smooth", block: "start" }); setHit(id); setTimeout(() => setHit((h) => (h === id ? "" : h)), 2600); };
  useEffect(() => { if (to) setTimeout(() => go(to), 120); }, [to]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [log]);
  const say = (m) => setLog((l) => l.concat(m).slice(-12));
  async function send(text) {
    const t = String(text ?? q).trim().slice(0, 200);
    if (!t || busy) return;
    setQ(""); say({ me: true, t });
    if (plainlyOff(t)) return say({ t: "숙제 QR 화면을 쓰는 방법을 물어봐 주세요. 예: 「틀린 문제는 어떻게 해요?」" });
    const local = matchGuide(t);
    if (local) { say({ t: `「${titleOf(local)}」 부분에 있어요. 그쪽으로 옮겼어요.`, id: local }); return go(local); }
    setBusy(true);
    try {
      const j = await ask(t);
      if (j.kind === "section" && j.section) { say({ t: `「${titleOf(j.section)}」 부분에 있어요. 그쪽으로 옮겼어요.`, id: j.section }); go(j.section); }
      else if (j.kind === "answer") say({ t: j.answer, id: j.section || "" });
      else if (j.kind === "off") say({ t: j.answer });
      else say({ t: j.busy ? "오늘은 도우미가 답할 수 있는 양이 다 찼어요. 위의 목차에서 찾아보거나 선생님께 물어봐 주세요." : "준비된 답을 찾지 못했어요. 위의 목차에서 찾아보거나 선생님께 물어봐 주세요." });
    } catch (e) { say({ t: e.message }); }
    finally { setBusy(false); }
  }
  return (
    <SolveShell title="사용 방법" back="#/hw" sub="">
      <style>{CSS}</style>
      <div className="sv-card">
        <p className="hg-lead" style={{ margin: "0 0 10px", color: "var(--text)" }}>QR 하나로 채점 · 해설 · 파일 받기 · 진척도를 모두 써요. 궁금한 부분을 누르거나, 맨 아래 도우미에게 물어보세요.</p>
        <div className="hg-toc">{GUIDE.map((s) => <button key={s.id} type="button" onClick={() => go(s.id)}>{s.icon} {s.title.split(" — ")[0]}</button>)}</div>
      </div>
      {GUIDE.map((s) => (
        <section key={s.id} id={`hg-${s.id}`} className={`sv-card hg-s ${hit === s.id ? "hit" : ""}`}>
          <h3>{s.icon} {s.title}</h3>
          <p className="hg-lead">{s.lead}</p>
          {(s.imgs || []).filter((m) => /^print/.test(m.src)).map((m) => <figure key={m.src} className="hg-pr"><img src={`/hw-guide/${m.src}`} alt={m.alt} /><figcaption>{m.cap}</figcaption></figure>)}
          {(s.imgs || []).some((m) => /^screen/.test(m.src)) && <div className="hg-im">{s.imgs.filter((m) => /^screen/.test(m.src)).map((m) => <figure key={m.src}><img src={`/hw-guide/${m.src}`} alt={m.alt} loading="lazy" /><figcaption>{m.cap}</figcaption></figure>)}</div>}
          {s.steps && <ol>{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>}
          {s.uses && <div className="hg-use">{s.uses.map(([a, b]) => <div key={a}><b>✔ {a}</b>{b}</div>)}</div>}
          {s.qa && <dl className="hg-qa" style={{ margin: 0 }}>{s.qa.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
          {s.tips?.length > 0 && <div className="hg-tip"><b>알아 두면 좋아요</b><ul>{s.tips.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        </section>
      ))}
      <div className="hg-pad" aria-hidden="true" />
      <div className="hg-bot">
        <div className="in">
          {log.length > 0 && (
            <div className="hg-log" role="log" aria-live="polite">
              <button type="button" className="hg-x" onClick={() => setLog([])}>대화 닫기 ✕</button>
              {log.map((m, k) => <p key={k} className={m.me ? "me" : "bot"}>{m.t}{!m.me && m.id ? <><br /><button type="button" onClick={() => go(m.id)}>「{titleOf(m.id).split(" — ")[0]}」 보기</button></> : null}</p>)}
              {busy && <p className="bot">찾아보는 중…</p>}
              <span ref={end} />
            </div>
          )}
          {!log.length && <div className="hg-chips">{QUICK.map((x) => <button key={x} type="button" onClick={() => send(x)}>{x}</button>)}</div>}
          <form className="hg-f" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="사용 방법 도우미에게 물어보기" maxLength={200} aria-label="사용 방법 질문" />
            <button className="sv-btn pri" type="submit" disabled={!q.trim() || busy}>묻기</button>
          </form>
        </div>
      </div>
    </SolveShell>
  );
}
