// ashrain.out — 숙제 「개념 · 예제 보기」 — 문제마다 푸는 방법 대신 개념 설명과 단계별 예제(등록 정보 hw.help) (Park 2026-12-23)
// 예제의 수는 프린트 문제에 없는 수만 쓴다(답이 새지 않게 — 만드는 쪽에서 검사). 근호 · 분수는 lib/radical.js radHtml 로 그린다.
import { useState } from "react";
import { radHtml, RAD_CSS } from "../../lib/radical";

const CSS = `
.hp-c { padding:12px 14px; border-radius:14px; border:1px solid var(--border); background:var(--surface2); margin-bottom:10px; }
.hp-c b { display:block; font-size:14.5px; margin-bottom:4px; }
.hp-c p { margin:3px 0; font-size:14.5px; line-height:1.95; }
.hp-s { border:1px solid var(--border); border-radius:14px; background:var(--surface); margin-bottom:8px; overflow:hidden; }
.hp-s > button { display:flex; align-items:center; gap:10px; width:100%; text-align:left; padding:13px 14px; background:none; border:none; color:var(--text); font-family:inherit; cursor:pointer; }
.hp-s > button b { flex:1; min-width:0; font-size:15px; line-height:1.45; }
.hp-s > button .n { flex:none; min-width:26px; height:26px; border-radius:13px; background:var(--accent); color:#fff; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; }
.hp-s > button .a { flex:none; color:var(--muted); font-size:15px; }
.hp-b { padding:0 14px 13px; }
.hp-b .ru { margin:0 0 10px; font-size:14px; line-height:1.75; }
.hp-e { border-left:3px solid var(--accent); padding:4px 0 4px 12px; margin:0 0 10px; overflow-x:auto; }
.hp-e div { font-size:16.5px; line-height:1.9; white-space:nowrap; padding:5px 0; }
.hp-e div:first-child { font-weight:700; }
${RAD_CSS}
`;
const M = ({ t, as: T = "span", ...p }) => <T {...p} dangerouslySetInnerHTML={{ __html: radHtml(t) }} />;

export default function HwHelp({ help }) {
  const [open, setOpen] = useState(() => new Set([0]));
  const flip = (i) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <>
      <style>{CSS}</style>
      {help.concept.map((c, i) => <div key={i} className="hp-c"><b>{c.t}</b>{c.lines.map((l, k) => <M key={k} as="p" t={l} />)}</div>)}
      {help.steps.length > 0 && <div className="sv-sec">단계별 예제</div>}
      {help.steps.map((s, i) => (
        <div key={i} className="hp-s">
          <button type="button" aria-expanded={open.has(i)} onClick={() => flip(i)}><span className="n">{i + 1}</span><b>{s.t}</b><span className="a" aria-hidden="true">{open.has(i) ? "▲" : "▼"}</span></button>
          {open.has(i) && (
            <div className="hp-b">
              {s.rule && <M as="p" className="ru" t={s.rule} />}
              {s.ex.map((e, k) => <div key={k} className="hp-e">{e.map((l, q) => <M key={q} as="div" t={l} />)}</div>)}
            </div>
          )}
        </div>
      ))}
      <p className="sv-small" style={{ lineHeight: 1.7, marginTop: 10 }}>예제와 같은 차례로 숙제 문제를 풀어 보세요. 답은 직접 구해요.</p>
    </>
  );
}
