// 사회복지실천론 › 공부하기 › 콘텐츠 — 강의안 · 부교재 파일별 구조도 · 첫음절 암기 · 그림 사례 카드
// 데이터: src/data/silcheon/content.json — cards[{ f 파일, type, t 제목, ... }]
//   mnemo(첫음절 암기) · tree(갈래 구조) · flow(흐름) · cycle(순환) · ladder(층) · compare(표) · case(그림 사례) · code(부호 읽기) · calc(계산)
// 첫음절 · 계산 값은 lib/silcheon.js(keyOf · calcRows)가 만들고 tests/silcheon.test.mjs 가 검산한다.
import { keyOf, calcRows, labelOf } from "../lib/silcheon";

export const CONTENT_CSS = `
.ct-card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 14px 15px; margin-top: 12px; min-width: 0; }
.ct-kind { display: inline-block; font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; background: var(--pri-soft); color: var(--pri); }
.ct-kind.mnemo { background: var(--warm-soft); color: var(--warm); }
.ct-kind.case { background: color-mix(in srgb, var(--ok) 16%, transparent); color: var(--ok); }
.ct-t { font-weight: 800; font-size: 16px; margin: 6px 0 10px; overflow-wrap: anywhere; }
.ct-note { margin-top: 10px; font-size: 13px; color: var(--mut); background: var(--soft); border-radius: 10px; padding: 8px 10px; overflow-wrap: anywhere; }
/* 첫음절 암기 */
.ct-hook { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 4px; }
.ct-syl { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-weight: 900; font-size: 19px;
  color: #fff; background: var(--warm); box-shadow: 0 2px 0 color-mix(in srgb, var(--warm) 60%, #000); }
.ct-sep { color: var(--mut); font-weight: 800; }
.ct-hint { font-size: 13px; color: var(--mut); margin: 2px 0 8px; }
.ct-mi { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 2px 8px; padding: 6px 0; border-top: 1px dashed var(--bd); align-items: baseline; }
.ct-mi .no { color: var(--mut); font-size: 12px; font-weight: 700; text-align: right; }
.ct-mi .w { font-size: 15.5px; overflow-wrap: anywhere; }
.ct-mi .w b { color: var(--warm); font-size: 1.3em; font-weight: 900; }
.ct-mi .d { grid-column: 2; font-size: 13px; color: var(--mut); }
/* 갈래 구조 */
.ct-root { text-align: center; }
.ct-root span { display: inline-block; background: var(--pri); color: #fff; font-weight: 800; padding: 6px 16px; border-radius: 99px; }
.ct-branches { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 14px; position: relative; }
.ct-br { border: 1.5px solid var(--pri); border-radius: 12px; padding: 8px 9px 9px; position: relative; min-width: 0; }
.ct-br::before { content: ""; position: absolute; top: -15px; left: 50%; width: 2px; height: 13px; background: var(--pri); }
.ct-br > .h { font-weight: 800; color: var(--pri); text-align: center; overflow-wrap: anywhere; }
.ct-br > .d { font-size: 12px; color: var(--mut); text-align: center; margin-top: 1px; }
.ct-kids { display: grid; gap: 5px; margin-top: 7px; }
.ct-kid { background: var(--soft); border-radius: 8px; padding: 5px 8px; font-size: 14px; overflow-wrap: anywhere; }
.ct-kid small { display: block; color: var(--mut); font-size: 12px; }
/* 흐름 · 층 */
.ct-flow { display: flex; flex-wrap: wrap; gap: 6px; align-items: stretch; }
.ct-step { background: var(--soft); border-radius: 10px; padding: 7px 10px; min-width: 0; max-width: 100%; display: flex; flex-direction: column; justify-content: center; }
.ct-step .h { font-weight: 800; overflow-wrap: anywhere; }
.ct-step .d { font-size: 12.5px; color: var(--mut); overflow-wrap: anywhere; }
.ct-arrow { align-self: center; color: var(--pri); font-weight: 900; }
.ct-pair { display: inline-flex; gap: 6px; align-items: stretch; max-width: 100%; min-width: 0; }
.ct-ladder { display: grid; gap: 5px; justify-items: center; }
.ct-rung { background: var(--pri-soft); border: 1.5px solid var(--pri); border-radius: 10px; padding: 7px 10px; text-align: center; max-width: 100%; }
.ct-rung .h { font-weight: 800; color: var(--pri); } .ct-rung .d { font-size: 12.5px; color: var(--mut); }
.ct-end { font-size: 12px; color: var(--mut); font-weight: 700; }
/* 표 */
.ct-tw { overflow-x: auto; }
.ct-table { border-collapse: collapse; width: 100%; font-size: 14px; }
.ct-table th, .ct-table td { border: 1px solid var(--bd); padding: 6px 8px; text-align: left; vertical-align: top; word-break: keep-all; overflow-wrap: anywhere; }
.ct-table th { background: var(--soft); font-size: 13px; }
.ct-table td:first-child { font-weight: 800; white-space: nowrap; }
/* 그림 사례 */
.ct-who { font-weight: 700; color: var(--mut); font-size: 13.5px; margin-bottom: 8px; }
.ct-scenes { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; counter-reset: sc; }
.ct-scene { background: var(--soft); border-radius: 12px; padding: 8px 9px; position: relative; counter-increment: sc; min-width: 0; }
.ct-scene::after { content: counter(sc); position: absolute; top: 6px; right: 8px; font-size: 11px; color: var(--mut); font-weight: 800; }
.ct-scene .e { font-size: 30px; line-height: 1.15; }
.ct-scene .t { font-size: 13.5px; margin-top: 3px; overflow-wrap: anywhere; }
.ct-hookbox { margin-top: 10px; border: 2px solid var(--ok); border-radius: 12px; padding: 9px 11px; font-weight: 800; overflow-wrap: anywhere; }
.ct-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ct-links span { font-size: 12.5px; background: var(--pri-soft); color: var(--pri); border-radius: 99px; padding: 4px 10px; overflow-wrap: anywhere; }
/* 부호 · 계산 */
.ct-code { display: flex; gap: 3px; align-items: flex-start; }
.ct-dig { text-align: center; flex: 1 1 0; min-width: 0; word-break: keep-all; }
.ct-dig .s { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 24px; font-weight: 900; background: var(--soft); border-radius: 8px; padding: 2px 0; }
.ct-dig.dot { flex: 0 0 10px; } .ct-dig.dot .s { background: transparent; }
.ct-dig .h { font-size: 11.5px; color: var(--pri); font-weight: 800; margin-top: 3px; } .ct-dig .d { font-size: 11.5px; color: var(--mut); }
.ct-sum td { font-weight: 900; color: var(--pri); }
`;

function Kind({ type }) {
  const L = { mnemo: "첫음절 암기", case: "그림 사례", tree: "구조도", flow: "흐름도", cycle: "순환도", ladder: "층 구조", compare: "비교표", code: "부호 읽기", calc: "계산" };
  return <span className={`ct-kind ${type}`}>{L[type] || type}</span>;
}

function Mnemo({ c }) {
  const syl = c.items.map(keyOf);
  return (
    <>
      <div className="ct-hook">{syl.map((s, i) => <span key={i} className="ct-syl">{s}</span>)}</div>
      <div className="ct-hint">{c.hook}{c.hint ? ` · ${c.hint}` : ""}</div>
      {c.items.map((it, i) => {
        const k = keyOf(it), at = it.w.indexOf(k);
        return (
          <div className="ct-mi" key={i}>
            <span className="no">{i + 1}</span>
            <span className="w">{it.w.slice(0, at)}<b>{k}</b>{it.w.slice(at + k.length)}</span>
            {it.d ? <span className="d">{it.d}</span> : null}
          </div>
        );
      })}
    </>
  );
}

function Tree({ c }) {
  return (
    <>
      <div className="ct-root"><span>{c.root}</span></div>
      <div className="ct-branches">
        {c.kids.map((b, i) => (
          <div className="ct-br" key={i}>
            <div className="h">{b.h}</div>
            {b.d ? <div className="d">{b.d}</div> : null}
            {b.kids ? <div className="ct-kids">{b.kids.map((k, j) => <div className="ct-kid" key={j}>{k.h}{k.d ? <small>{k.d}</small> : null}</div>)}</div> : null}
          </div>
        ))}
      </div>
    </>
  );
}

function Flow({ c, loop }) {
  return (
    <div className="ct-flow">
      {c.steps.map((s, i) => (
        <span key={i} className="ct-pair">{/* 화살표는 다음 칸에 붙여서 줄이 바뀌어도 화살표만 남지 않게 */}
          {i ? <span className="ct-arrow">→</span> : null}
          <div className="ct-step"><span className="h">{s.h}</span>{s.d ? <span className="d">{s.d}</span> : null}</div>
        </span>
      ))}
      {loop ? <span className="ct-pair"><span className="ct-arrow">↺</span><div className="ct-step"><span className="d">다시 처음으로</span></div></span> : null}
    </div>
  );
}

// 순환 — 원 위에 단계를 고르게 놓고 화살표로 잇는다(SVG)
function Cycle({ c }) {
  const n = c.steps.length, R = 108, cx = 160, cy = 140;
  const pt = (i, r = R) => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)];
  return (
    <svg viewBox="0 0 320 280" style={{ width: "100%", maxWidth: 360, display: "block", margin: "0 auto" }} role="img" aria-label={c.t}>
      <defs><marker id="ct-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--pri)" /></marker></defs>
      {c.steps.map((_, i) => {
        const a = (2 * Math.PI * (i + 0.28)) / n, b = (2 * Math.PI * (i + 0.72)) / n;
        const [x1, y1] = [cx + R * Math.sin(a), cy - R * Math.cos(a)], [x2, y2] = [cx + R * Math.sin(b), cy - R * Math.cos(b)];
        return <path key={i} d={`M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2}`} fill="none" stroke="var(--pri)" strokeWidth="2" markerEnd="url(#ct-ah)" />;
      })}
      {c.steps.map((s, i) => {
        const [x, y] = pt(i);
        return (
          <g key={i}>
            <rect x={x - 46} y={y - 16} width="92" height="32" rx="16" fill="var(--pri-soft)" stroke="var(--pri)" strokeWidth="1.5" />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="13.5" fontWeight="800" fill="var(--ink)">{s.h}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Ladder({ c }) {
  const n = c.steps.length;
  return (
    <div className="ct-ladder">
      <span className="ct-end">▲ {c.top}</span>
      {c.steps.map((s, i) => (
        <div className="ct-rung" key={i} style={{ width: `${55 + (45 * i) / Math.max(1, n - 1)}%` }}>
          <div className="h">{s.h}</div>{s.d ? <div className="d">{s.d}</div> : null}
        </div>
      ))}
      <span className="ct-end">▼ {c.bottom}</span>
    </div>
  );
}

function Compare({ c }) {
  return (
    <div className="ct-tw">
      <table className="ct-table">
        <thead><tr><th></th>{c.cols.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{c.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Case({ c }) {
  return (
    <>
      <div className="ct-who">👤 {c.who}</div>
      <div className="ct-scenes">{c.scenes.map((s, i) => <div className="ct-scene" key={i}><div className="e" aria-hidden="true">{s.e}</div><div className="t">{s.t}</div></div>)}</div>
      <div className="ct-hookbox">🔑 {c.hook}</div>
      <div className="ct-links">{c.links.map((l, i) => <span key={i}>{l}</span>)}</div>
    </>
  );
}

function Code({ c }) {
  return (
    <div className="ct-code">
      {c.parts.map((p, i) => (
        <div key={i} className={`ct-dig${p.s === "." ? " dot" : ""}`}>
          <div className="s">{p.s}</div>
          {p.h ? <div className="h">{p.h}</div> : null}{p.d ? <div className="d">{p.d}</div> : null}
        </div>
      ))}
    </div>
  );
}

function Calc({ c }) {
  const { rows, sum } = calcRows(c.rows);
  return (
    <div className="ct-tw">
      <table className="ct-table">
        <thead><tr><th></th><th>가중치</th><th>성과</th><th>곱</th></tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i}><td>{r.h}</td><td>{r.w}</td><td>{r.v}</td><td>{r.p}</td></tr>)}
          <tr className="ct-sum"><td>합</td><td colSpan="2">Σ 가중치 × 성과</td><td>{sum}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

const BODY = { mnemo: Mnemo, tree: Tree, flow: Flow, ladder: Ladder, compare: Compare, case: Case, code: Code, calc: Calc };

export function ContentCard({ c }) {
  const Body = c.type === "cycle" ? Cycle : BODY[c.type];
  return (
    <div className="ct-card">
      <Kind type={c.type} />
      <div className="ct-t">{c.t}</div>
      {Body ? <Body c={c} /> : null}
      {c.note ? <div className="ct-note">💡 {c.note}</div> : null}
    </div>
  );
}

export default function SilcheonContent({ data, file }) {
  const cards = data.cards.filter((c) => c.f === file);
  return (
    <>
      <div className="sc-row" style={{ marginTop: 10 }}>
        <span className="sc-note">{labelOf(file)} · 카드 {cards.length}장</span>
      </div>
      {cards.map((c, i) => <ContentCard key={i} c={c} />)}
    </>
  );
}
