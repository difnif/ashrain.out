// ashrain.out — 개념 카드 「수직선 세트」 패널 (components/NumLinePanel.jsx · 2026-12-11)
// 개념 단락의 접기 칸(패널) { kind: "numline", src: "m1-1-14-sets" } 이 이 카드들을 그린다(ConceptViewer 의 Panels).
//   자료: public/concept-numline/<학기>.json(printav/tools/concept_numline.py — 프린트 자료에서 만든 것) — 학기마다 한 번 받는다.
//   카드 하나 = 문장(또는 물음) 1 · 컬러 수직선 1 · 부등호(또는 답) 1 (+ 사례는 풀이 줄 · 도움말). 무리 · 사례마다 묶음 머리.
//   색: 범위 띠 · 경계 청록(포함 ● · 빠짐 ○ · 끝까지 화살) · 답 점 빨강(고리) · 주어진 수 보라 · 원점까지의 거리 주황 점선 · 지운 후보 회색 ○ ×
//   다크 · 라이트는 개념 화면의 테마를 따른다. 휴대폰 폭에서는 한 줄에 카드 하나, 넓으면 둘 이상(가로로 넘치지 않음).
import { useEffect, useState } from "react";
import { nlGeom, mathParts } from "../lib/numline.js";

const CACHE = new Map();
/** 학기 파일 받기(한 번) — 실패하면 다음에 다시 */
export function loadNumline(unit) {
  if (!CACHE.has(unit)) {
    CACHE.set(unit, fetch(`/concept-numline/${unit}.json`, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(`수직선 자료를 불러오지 못했어요 (${r.status})`); return r.json(); })
      .catch((e) => { CACHE.delete(unit); throw e; }));
  }
  return CACHE.get(unit);
}
export const numlineUnit = (src) => (String(src || "").match(/^([emh]\d-\d)-/) || [])[1] || null;

export const NL_COLORS = {
  light: { band: "#0D9488", ans: "#DC2626", given: "#7C3AED", arc: "#B45309", off: "#94A3B8", axis: "#334155", tick: "#64748B", ink: "#1F2937",
    chipBg: "#FEF2F2", chipBd: "#FECACA", chipTx: "#B91C1C", tip: "#0F766E", warn: "#B45309" },
  dark: { band: "#2DD4BF", ans: "#F87171", given: "#A78BFA", arc: "#FCD34D", off: "#64748B", axis: "#CBD5E1", tick: "#94A3B8", ink: "#E2E8F0",
    chipBg: "#2C1414", chipBd: "#5C2626", chipTx: "#FCA5A5", tip: "#5EEAD4", warn: "#FCD34D" },
};

const CSS = `
.nlp { margin-top: 8px; }
.nlp-legend { display: flex; flex-wrap: wrap; gap: 6px 12px; margin: 0 0 10px; font-size: 12.5px; color: var(--mut); line-height: 1.4; }
.nlp-legend span { display: inline-flex; align-items: center; gap: 5px; }
.nlp-legend svg { flex: none; }
.nlp-grp { margin: 14px 0 6px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; }
.nlp-grp:first-of-type { margin-top: 4px; }
.nlp-grp b { font-size: 14.5px; font-weight: 800; color: var(--ink); }
.nlp-grp i { font-style: normal; font-size: 12.5px; color: var(--mut); }
.nlp-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 8px; }
.nlp-card { min-width: 0; border-radius: 10px; padding: 9px 10px 8px; background: var(--surface); border: 1px solid var(--surface-bd); }
.nlp-q { display: flex; gap: 7px; align-items: baseline; font-size: 14px; line-height: 1.55; color: var(--ink); word-break: keep-all; overflow-wrap: anywhere; }
.nlp-no { flex: none; font-size: 11.5px; font-weight: 800; color: var(--mut); min-width: 18px; }
.nlp-svg { display: block; width: 100%; height: auto; margin: 4px 0 2px; }
.nlp-a { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px; padding: 3px 10px; border-radius: 8px; border: 1px solid;
  font-size: 14px; font-weight: 800; line-height: 1.6; max-width: 100%; }
.nlp-a small { font-size: 11px; font-weight: 700; opacity: .8; }
.nlp-steps { margin: 4px 0 2px; padding: 0; list-style: none; font-size: 12.8px; line-height: 1.55; color: var(--ink); }
.nlp-steps li { display: flex; gap: 6px; } .nlp-steps li::before { content: "·"; color: var(--mut); }
.nlp-tip { margin: 5px 0 0; font-size: 12.3px; line-height: 1.5; word-break: keep-all; overflow-wrap: anywhere; }
.nlp-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; line-height: 1.05; font-size: .86em; margin: 0 1px; }
.nlp-frac > span:first-child { border-bottom: 1.2px solid currentColor; padding: 0 2px; }
.nlp-frac > span:last-child { padding: 0 2px; }
.nlp-var { font-style: italic; font-family: 'Times New Roman', 'Noto Serif', serif; font-size: 1.08em; padding: 0 1px; }
.nlp-wait { height: 90px; border-radius: 10px; background: rgba(127,127,127,.08); }
.nlp-err { font-size: 13px; color: var(--mut); }
`;

/** 글자(분수 {p/q} · 대분수 · 변수 x a) — HTML */
export function MathText({ s }) {
  return (<>{mathParts(s).map((p, i) => {
    if (p.t != null) return <span key={i}>{p.t}</span>;
    if (p.v) return <span key={i} className="nlp-var">{p.v}</span>;
    return (
      <span key={i} style={{ whiteSpace: "nowrap" }}>{p.sg}{p.w}
        <span className="nlp-frac" aria-label={`${p.d}분의 ${p.n}`}><span>{p.n}</span><span>{p.d}</span></span>
      </span>
    );
  })}</>);
}

/** SVG 안 글자(분수는 위 · 아래로 쌓음) — y 는 글자 가운데 */
function SvgLabel({ x, y, s, size = 13, fill, weight = 800 }) {
  const m = String(s).match(/^([−+-]?)(\d*)\{(\d+)\/(\d+)\}$/);
  if (!m) return <text x={x} y={y + size * 0.36} fontSize={size} fontWeight={weight} textAnchor="middle" fill={fill}>{s}</text>;
  const head = m[1] + m[2], cw = size * 0.6, fsz = size * 0.86;
  const hw = head ? cw * head.length + 1.5 : 0, fw = cw * Math.max(m[3].length, m[4].length) + 3;
  const left = x - (hw + fw) / 2, xf = left + hw + fw / 2;
  return (
    <g fill={fill} fontWeight={weight}>
      {head && <text x={left} y={y + size * 0.36} fontSize={size}>{head}</text>}
      <text x={xf} y={y - 2.4} fontSize={fsz} textAnchor="middle">{m[3]}</text>
      <line x1={xf - fw / 2} y1={y} x2={xf + fw / 2} y2={y} stroke={fill} strokeWidth={1.1} />
      <text x={xf} y={y + fsz + 0.6} fontSize={fsz} textAnchor="middle">{m[4]}</text>
    </g>
  );
}

/** 수직선 한 장(SVG) */
export function NumLineSvg({ nl, theme = "light", title }) {
  const C = NL_COLORS[theme === "dark" ? "dark" : "light"];
  const G = nlGeom(nl);
  const { ay, x0, x1, W, H } = G;
  const tri = (x, dir, col, s = 6) => <path d={`M${x} ${ay} l${-dir * s * 1.6} ${-s} v${2 * s}z`} fill={col} />;
  const nR = G.dots.filter((d) => d.kind === "r").length;
  return (
    <svg className="nlp-svg" viewBox={`0 0 ${W} ${G.H}`} role="img" aria-label={title || "수직선"} xmlns="http://www.w3.org/2000/svg"
      fontFamily="'Pretendard Variable', Pretendard, 'Noto Sans KR', system-ui, sans-serif">
      <line x1={6} y1={ay} x2={W - 6} y2={ay} stroke={C.axis} strokeWidth={1.4} />
      {tri(W - 4, 1, C.axis, 4)}{tri(4, -1, C.axis, 4)}
      {G.ticks.map((t) => (
        <g key={t.v}>
          <line x1={t.x} y1={ay - (t.big ? 5.5 : 3.5)} x2={t.x} y2={ay + (t.big ? 5.5 : 3.5)} stroke={C.axis} strokeWidth={t.big ? 1.6 : 1} />
          {t.lab && <text x={t.x} y={ay + 18} fontSize={t.big ? 12 : 11} fontWeight={t.big ? 800 : 600} textAnchor="middle" fill={t.big ? C.ink : C.tick}>{t.lab}</text>}
        </g>
      ))}
      {G.bands.map((b, i) => (
        <g key={`b${i}`}>
          <line x1={b.xa} y1={ay} x2={b.xb} y2={ay} stroke={C.band} strokeWidth={5.5} strokeOpacity={0.6} strokeLinecap="butt" />
          {b.rayL && tri(b.xa - 3, -1, C.band)}
          {b.rayR && tri(b.xb + 3, 1, C.band)}
          {b.a != null && <circle cx={b.xa} cy={ay} r={4.6} stroke={C.band} strokeWidth={1.8} style={{ fill: b.ac ? C.band : "var(--surface)" }} />}
          {b.b != null && <circle cx={b.xb} cy={ay} r={4.6} stroke={C.band} strokeWidth={1.8} style={{ fill: b.bc ? C.band : "var(--surface)" }} />}
        </g>
      ))}
      {G.arcs.map((r, i) => (
        <g key={`a${i}`}>
          <path d={r.d} fill="none" stroke={C.arc} strokeWidth={1.4} strokeDasharray="3.5 2.5" />
          {r.lab && <SvgLabel x={r.lx} y={r.ly} s={r.lab} size={13} fill={C.arc} />}
        </g>
      ))}
      {G.dots.map((d, i) => {
        const col = d.kind === "r" ? C.ans : d.kind === "f" ? C.given : C.off;
        return (
          <g key={`d${i}`}>
            {d.kind === "r" && nR <= 2 && <circle cx={d.x} cy={ay} r={8} fill="none" stroke={C.ans} strokeWidth={1.4} />}
            {d.kind === "o"
              ? <g><circle cx={d.x} cy={ay} r={4.4} stroke={C.off} strokeWidth={1.6} style={{ fill: "var(--surface)" }} />
                  <path d={`M${d.x - 4.5} ${ay - 4.5} l9 9 M${d.x + 4.5} ${ay - 4.5} l-9 9`} stroke={C.ans} strokeWidth={1.8} strokeLinecap="round" /></g>
              : <circle cx={d.x} cy={ay} r={4.6} fill={col} />}
            {d.lab && <SvgLabel x={d.x} y={d.ly} s={d.lab} size={14} fill={col} />}
          </g>
        );
      })}
    </svg>
  );
}

function Legend({ C, cases }) {
  const dot = (fill, stroke) => <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4.6" fill={fill} stroke={stroke} strokeWidth="1.8" /></svg>;
  const bar = <svg width="22" height="10" viewBox="0 0 22 10"><line x1="1" y1="5" x2="21" y2="5" stroke={C.band} strokeWidth="5.5" strokeOpacity=".6" /></svg>;
  return (
    <div className="nlp-legend">
      <span>{bar} 범위</span>
      <span>{dot(C.band, C.band)} 포함</span>
      <span>{dot("var(--surface)", C.band)} 빠짐</span>
      <span>{dot(C.ans, C.ans)} 답</span>
      {cases && <span>{dot(C.given, C.given)} 주어진 수</span>}
      {cases && <span><svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 2 Q11 14 21 2" fill="none" stroke={C.arc} strokeWidth="1.4" strokeDasharray="3.5 2.5" /></svg> 원점까지의 거리</span>}
    </div>
  );
}

function Card({ it, kind, C, theme }) {
  const cases = kind === "cases";
  return (
    <div className="nlp-card">
      <div className="nlp-q"><span className="nlp-no">{cases ? `사례 ${it.no}` : it.no}</span><span><MathText s={it.s} /></span></div>
      <NumLineSvg nl={it.nl} theme={theme} title={it.s} />
      {cases && it.steps?.length > 0 && (
        <ul className="nlp-steps">{it.steps.map((s, i) => <li key={i}><span><MathText s={s} /></span></li>)}</ul>
      )}
      <div className="nlp-a" style={{ background: C.chipBg, borderColor: C.chipBd, color: C.chipTx }}>
        <small>{cases ? "답" : "부등호"}</small><span><MathText s={it.a} /></span>
      </div>
      {it.w && <p className="nlp-tip" style={{ color: C.warn }}>⚠️ <MathText s={it.w} /></p>}
      {it.t && <p className="nlp-tip" style={{ color: C.tip }}>💡 <MathText s={it.t} /></p>}
    </div>
  );
}

/** 자료를 받은 뒤의 몸통(테스트 · 서버 그리기용으로 따로) */
export function NumLineSets({ set, theme = "light" }) {
  const C = NL_COLORS[theme === "dark" ? "dark" : "light"];
  const cases = set.kind === "cases";
  return (
    <div className="nlp">
      <style>{CSS}</style>
      <Legend C={C} cases={cases} />
      {set.groups.map((g, gi) => (
        <div key={gi}>
          <div className="nlp-grp"><b>{g.h}</b><i>{g.items.length}{cases ? "가지" : "세트"} · {g.tip}</i></div>
          <div className="nlp-cards">{g.items.map((it) => <Card key={it.no} it={it} kind={set.kind} C={C} theme={theme} />)}</div>
        </div>
      ))}
    </div>
  );
}

/** 패널 — src 로 학기 파일을 받아 그린다 */
export default function NumLinePanel({ src, theme }) {
  const unit = numlineUnit(src);
  const [st, setSt] = useState({ data: null, err: null });
  useEffect(() => {
    let live = true;
    if (!unit) { setSt({ data: null, err: "자료 이름이 잘못됐어요" }); return undefined; }
    loadNumline(unit).then((d) => live && setSt({ data: d, err: null })).catch((e) => live && setSt({ data: null, err: e.message }));
    return () => { live = false; };
  }, [unit]);
  if (st.err) return <p className="nlp-err">{st.err}</p>;
  if (!st.data) return <div className="nlp-wait" aria-busy="true" />;
  const set = st.data.sets?.[src];
  if (!set) return <p className="nlp-err">수직선 자료가 아직 없어요</p>;
  return <NumLineSets set={set} theme={theme} />;
}
