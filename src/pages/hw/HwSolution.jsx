// ashrain.out — 숙제 「해설 확인하기」 (Park 2026-12-24) — 저학년 방학 숙제는 어른이 함께 보니 「질문하기」 대신 답까지 든 해설을 바로 보여 준다.
//   · 문항별로 보기: 번호를 누르면 그 문항만(앞 · 뒤 번호 단추) · 전체 보기: 한 화면에 모두(번호로 바로 가기)
//   해설은 프린트 저장소 solutions/<코드>.json → 보관함 options.library.explain → 서버 hwHintCore 가 기간 안에만 보낸다. 분수는 lib/radical.js radHtml.
import { useEffect, useRef, useState } from "react";
import { radHtml, RAD_CSS } from "../../lib/radical";
import { fmtCode } from "../../lib/testmaker";
import { ls } from "../../lib/hwapi";

const CSS = `
.sl-t { font-size:17px; font-weight:800; line-height:1.45; margin:0 0 2px; word-break:keep-all; }
.sl-m { font-size:12.5px; color:var(--muted); margin:0 0 12px; }
.sl-tab { display:grid; grid-template-columns:1fr 1fr; gap:6px; padding:5px; border-radius:14px; background:var(--surface2); border:1px solid var(--border); margin-bottom:12px; }
.sl-tab button { min-height:44px; border:none; border-radius:10px; background:none; color:var(--muted); font-family:inherit; font-size:14.5px; font-weight:800; cursor:pointer; }
.sl-tab button[aria-pressed="true"] { background:var(--accent); color:#fff; }
.sl-nos { display:grid; grid-template-columns:repeat(auto-fill, minmax(44px, 1fr)); gap:6px; margin-bottom:12px; }
.sl-nos button { min-height:44px; border-radius:11px; border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; font-size:14.5px; font-weight:800; cursor:pointer; }
.sl-nos button[aria-current="true"] { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 16%, var(--surface)); }
.sl-c { border:1px solid var(--border); border-radius:14px; background:var(--surface); padding:14px; margin-bottom:10px; scroll-margin-top:70px; }
.sl-h { display:flex; align-items:baseline; gap:10px; margin-bottom:6px; }
.sl-h b { flex:none; font-size:16px; }
.sl-h span { flex:1; min-width:0; text-align:right; font-size:16px; font-weight:800; line-height:1.7; color:var(--accent); overflow-wrap:anywhere; word-break:keep-all; }
.sl-q { font-size:14.5px; line-height:1.8; margin:0 0 8px; padding:9px 11px; border-radius:11px; background:var(--surface2); word-break:keep-all; overflow-wrap:anywhere; }
.sl-s { margin:0; padding:0; list-style:none; }
.sl-s li { font-size:15px; line-height:1.8; padding:4px 0 4px 14px; border-left:3px solid var(--border); word-break:keep-all; overflow-wrap:anywhere; }
.sl-s li + li { margin-top:3px; }
.sl-two { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.sl-up { position:sticky; bottom:12px; display:flex; justify-content:flex-end; pointer-events:none; }
.sl-up button { pointer-events:auto; min-height:44px; padding:0 16px; border-radius:22px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; font-size:13.5px; font-weight:800; box-shadow:0 3px 12px rgba(0,0,0,.18); cursor:pointer; }
${RAD_CSS}
`;
const M = ({ t, as: T = "span", ...p }) => <T {...p} dangerouslySetInnerHTML={{ __html: radHtml(t) }} />;
const MODE = "ash.hw.sol";      // 마지막에 고른 보기(문항별 · 전체)

function Card({ it }) {
  return (
    <section className="sl-c" data-no={it.no}>
      <div className="sl-h"><b>{it.no}번</b><span>답 <M t={it.a} /></span></div>
      {it.q && <M as="p" className="sl-q" t={it.q} />}
      <ul className="sl-s">{it.s.map((l, i) => <M key={i} as="li" t={l} />)}</ul>
    </section>
  );
}

export default function HwSolution({ code, data = null, at = "" }) {
  const [d, setD] = useState(data);
  const [err, setErr] = useState("");
  const [all, setAll] = useState(() => !at && ls.get(MODE) === "all");
  const [no, setNo] = useState(at || "");
  const top = useRef(null), list = useRef(null);
  useEffect(() => {
    if (data) return undefined;
    let live = true;
    (async () => {
      try {
        const r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "hwhint", code, no: "" }) });
        const j = await r.json().catch(() => ({}));
        if (!live) return;
        if (j.sol) setD(j); else setErr(j.error && r.status !== 400 ? j.error : "이 프린트에는 아직 해설이 없어요.");
      } catch { if (live) setErr("인터넷 연결을 확인해 주세요."); }
    })();
    return () => { live = false; };
  }, [code, data]);
  if (err) return <><style>{CSS}</style><div className="sv-card"><p className="sv-small" role="alert" style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>{err}</p></div></>;
  if (!d) return <p className="sv-small">해설을 불러오는 중…</p>;
  const its = d.sol, k = Math.max(0, its.findIndex((x) => x.no === String(no))), cur = its[k];
  const mode = (v) => { setAll(v); ls.set(MODE, v ? "all" : "one"); };
  const pick = (n) => { if (all) list.current?.querySelector(`[data-no="${n}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }); else setNo(n); };
  return (
    <div ref={top} style={{ scrollMarginTop: 80 }}>
      <style>{CSS}</style>
      <h2 className="sl-t">{d.title}</h2>
      <p className="sl-m">{fmtCode(d.code)} · {its.length}문항</p>
      <div className="sl-tab"><button type="button" aria-pressed={!all} onClick={() => mode(false)}>문항별로 보기</button><button type="button" aria-pressed={all} onClick={() => mode(true)}>전체 보기</button></div>
      <div className="sl-nos" aria-label="문항 번호">{its.map((x) => <button key={x.no} type="button" aria-label={`${x.no}번`} aria-current={!all && x === cur ? "true" : undefined} onClick={() => pick(x.no)}>{x.no}</button>)}</div>
      {all ? (
        <div ref={list}>
          {its.map((x) => <Card key={x.no} it={x} />)}
          <div className="sl-up"><button type="button" onClick={() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>↑ 번호 고르기</button></div>
        </div>
      ) : (
        <>
          <Card it={cur} />
          <div className="sl-two">
            <button className="sv-btn ghost" disabled={k <= 0} onClick={() => setNo(its[k - 1].no)}>← {k > 0 ? `${its[k - 1].no}번` : "처음"}</button>
            <button className="sv-btn ghost" disabled={k >= its.length - 1} onClick={() => setNo(its[k + 1].no)}>{k < its.length - 1 ? `${its[k + 1].no}번` : "끝"} →</button>
          </div>
        </>
      )}
    </div>
  );
}
