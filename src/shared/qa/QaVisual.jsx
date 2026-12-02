// src/shared/qa/QaVisual.jsx — 정반합 제시문의 시각 요소: 표 · 그래프(선 · 막대) · 흐름 + 화면 공통 CSS
import { Fragment } from "react";

export const QA_CSS = `
.qa-title{font-size:16.5px;line-height:1.5;margin:0}
.qa-p{font-size:14px;line-height:1.85;margin:0 0 10px}
.qa-fig{margin:4px 0 12px;padding:10px;border:1px solid var(--bd);border-radius:10px;background:var(--in)}
.qa-fig figcaption{font-size:11.5px;font-weight:800;color:var(--mut);margin-bottom:8px;line-height:1.5}
.qa-tw{overflow-x:auto}
.qa-tb{border-collapse:collapse;font-size:12.5px;width:100%;line-height:1.55}
.qa-tb th,.qa-tb td{border:1px solid var(--bd);padding:6px 8px;text-align:left;vertical-align:top;background:var(--card);font-weight:400}
.qa-tb thead th,.qa-tb tbody th{color:var(--mut);font-weight:800}
.qa-flow{display:flex;flex-direction:column;gap:2px}
.qa-step{background:var(--card);border:1px solid var(--bd);border-radius:8px;padding:7px 10px;font-size:12.5px;line-height:1.55}
.qa-arrow{text-align:center;color:var(--mut);font-size:12px;line-height:1.3}
.qa-svg{display:block;width:100%;height:auto;max-width:420px;margin:0 auto}
.qa-svg text{font-family:inherit;fill:var(--mut);font-size:10px}
.qa-svg .v{fill:var(--ink);font-weight:700}
.qa-steps{display:flex;gap:5px}
.qa-st{flex:1;min-width:0;border:1px solid var(--bd);border-radius:10px;background:var(--card);padding:7px 2px;font-size:12px;font-weight:800;color:var(--mut);cursor:pointer;font-family:inherit;text-align:center}
.qa-st small{display:block;font-size:9.5px;font-weight:700;margin-top:1px;opacity:.85}
.qa-st.done{color:var(--ok);border-color:var(--ok)}
.qa-st.on{border-color:var(--ac);color:var(--ac);box-shadow:var(--focus)}
.qa-st:disabled{opacity:.5;cursor:default}
.qa-q{font-size:14px;font-weight:700;line-height:1.65;margin:0 0 10px}
.qa-opt{display:block;width:100%;text-align:left;border:1px solid var(--bd);border-radius:10px;background:var(--card);color:var(--ink);padding:10px 12px;margin:0 0 8px;font-size:13.5px;line-height:1.6;cursor:pointer;font-family:inherit}
.qa-opt.sel{border-color:var(--ac);box-shadow:var(--focus)}
.qa-opt.ok{border-color:var(--ok)}
.qa-opt.no{border-color:var(--down)}
.qa-opt:disabled{cursor:default;opacity:1;color:var(--ink)}
.qa-why{display:block;font-size:12.5px;line-height:1.65;color:var(--mut);margin-top:5px}
.qa-fb{border-left:3px solid var(--ac);padding:1px 0 1px 10px;margin:10px 0;font-size:13px;line-height:1.7}
.qa-fb.ok{border-color:var(--ok)}
.qa-fb.no{border-color:var(--down)}
.qa-chips{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 6px}
.qa-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}
.qa-type{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;border:1.5px solid var(--ac);color:var(--ac);font-weight:800;font-size:13px;flex:none;margin-right:8px}
.qa-head{display:flex;align-items:center;margin:0 0 8px;font-size:12.5px;color:var(--mut);line-height:1.55}
.qa-mine{background:var(--in);border-radius:10px;padding:9px 11px;font-size:13px;line-height:1.65;margin:0 0 10px}
.qa-mine b{display:block;font-size:11px;color:var(--mut);margin-bottom:2px}
.qa-lock{border:1px dashed var(--bd);border-radius:12px;padding:14px;font-size:13px;line-height:1.75;color:var(--mut)}
.qa-three{display:grid;gap:8px}
.qa-three div{display:flex;align-items:flex-start;font-size:12.5px;line-height:1.6}
`;

const fmt = (n) => String(Math.round(n * 100) / 100);
function niceMax(m) {
  if (m <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(m));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v >= m);
}

function Chart({ b }) {
  const W = 320, H = 196, L = 40, R = 14, T = 26, B = 40;
  const n = b.pts.length, ys = b.pts.map((p) => p[1]);
  const top = niceMax(Math.max(...ys)), bot = Math.min(0, ...ys);
  const xn = b.pts.map((p) => Number(p[0]));
  const lin = b.kind === "line" && xn.every(Number.isFinite) && xn[n - 1] !== xn[0];
  const X = (i) => L + (W - L - R) * (b.kind === "bar" ? (i + 0.5) / n : lin ? (xn[i] - xn[0]) / (xn[n - 1] - xn[0]) : i / (n - 1));
  const Y = (v) => T + (H - T - B) * (1 - (v - bot) / (top - bot));
  const bw = Math.min(34, ((W - L - R) / n) * 0.6);
  return (
    <figure className="qa-fig">
      <figcaption>{b.cap}</figcaption>
      <svg className="qa-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${b.cap}: ${b.pts.map((p) => `${p[0]}일 때 ${p[1]}`).join(", ")}`}>
        {[bot, (top + bot) / 2, top].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--bd)" strokeWidth="1" />
            <text x={L - 5} y={Y(v) + 3} textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {b.y && <text x={4} y={12}>{b.y}</text>}
        {b.kind === "line" && <polyline fill="none" stroke="var(--ac)" strokeWidth="2" points={b.pts.map((p, i) => `${X(i)},${Y(p[1])}`).join(" ")} />}
        {b.pts.map((p, i) => (
          <g key={i}>
            {b.kind === "bar"
              ? <rect x={X(i) - bw / 2} y={Y(p[1])} width={bw} height={Y(bot) - Y(p[1])} fill="var(--ac)" rx="2" />
              : <circle cx={X(i)} cy={Y(p[1])} r="3.5" fill="var(--ac)" />}
            <text className="v" x={X(i)} y={Y(p[1]) - 7} textAnchor="middle">{fmt(p[1])}</text>
            <text x={X(i)} y={H - B + 14} textAnchor="middle">{p[0]}</text>
          </g>
        ))}
        {b.x && <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle">{b.x}</text>}
      </svg>
    </figure>
  );
}

export default function QaVisual({ b }) {
  if (b.t === "table") return (
    <figure className="qa-fig">
      <figcaption>{b.cap}</figcaption>
      <div className="qa-tw">
        <table className="qa-tb">
          <thead><tr>{b.rows[0].map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>
            {b.rows.slice(1).map((r, i) => (
              <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
  if (b.t === "flow") return (
    <figure className="qa-fig">
      <figcaption>{b.cap}</figcaption>
      <div className="qa-flow">
        {b.steps.map((s, i) => (
          <Fragment key={i}>{i > 0 && <span className="qa-arrow">↓</span>}<span className="qa-step">{s}</span></Fragment>
        ))}
      </div>
    </figure>
  );
  if (b.t === "chart") return <Chart b={b} />;
  return null;
}
