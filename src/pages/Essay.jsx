// 약술하기 — 요약본 속 사례를 약술하게 하는 질문마다 세 관점의 답(사례 요약 · 개념 · 법 연결 · 개입 · 의의) + 「모두」(이어 붙인 답안),
// 한 줄 암기, 1~2컷 만화. 공부하기에만 있다.
// 데이터: src/data/<과목>/essay.json — { sections:[{t,e}], items:[{n,s,f,p,q,hook,toon,a:[요약,연결,개입]}] }
// 글 표시: **굵게** · ==형광펜== (lib/silcheon.js parseMarks), 줄머리 「• 」 = 목록, 「> 」 = 사례 상자
import { useEffect, useState } from "react";
import { parseMarks } from "../lib/silcheon";

export const ESSAY_CSS = `
.es-ways { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; background: var(--soft); border-radius: 10px; padding: 3px; }
.es-ways button { border: 0; background: transparent; color: var(--mut); font: inherit; font-size: 13px; font-weight: 700; padding: 6px 2px; border-radius: 8px; cursor: pointer; min-width: 0; }
.es-ways button small { display: block; font-size: 10.5px; font-weight: 600; opacity: .8; }
.es-ways button[aria-pressed="true"] { background: var(--card); color: var(--pri); box-shadow: 0 1px 2px rgba(0,0,0,.12); }
.es-q { font-weight: 800; font-size: 15.5px; line-height: 1.5; overflow-wrap: anywhere; }
.es-no { display: inline-block; background: var(--pri); color: #fff; border-radius: 7px; font-size: 12px; padding: 1px 7px; margin-right: 6px; vertical-align: 2px; }
.es-meta { color: var(--mut); font-size: 12px; margin-top: 3px; }
.es-toon { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); gap: 6px; margin-top: 10px; }
@media (max-width: 359px) { .es-toon { grid-template-columns: minmax(0, 1fr); gap: 12px; } }
.es-pan { position: relative; border: 2px solid var(--ink); border-radius: 6px; padding: 8px 7px 7px; min-width: 0; background: var(--stem); }
.es-pan > i { position: absolute; top: -9px; left: 6px; font-style: normal; font-size: 10.5px; font-weight: 800; background: var(--card); color: var(--mut); padding: 0 4px; border-radius: 4px; }
.es-ln { display: flex; align-items: flex-end; gap: 5px; margin-top: 5px; min-width: 0; }
.es-ln:first-of-type { margin-top: 2px; }
.es-ln.r { flex-direction: row-reverse; }
.es-av { font-size: 24px; line-height: 1; flex: none; }
.es-bub { position: relative; background: var(--card); border: 1.5px solid var(--ink); border-radius: 11px; padding: 4px 8px; font-size: 12.5px; line-height: 1.4; min-width: 0; overflow-wrap: anywhere; word-break: keep-all; }
.es-cap { font-size: 11px; color: var(--mut); margin-top: 5px; text-align: center; overflow-wrap: anywhere; }
.es-hook { margin-top: 10px; background: var(--warm-soft); border-radius: 10px; padding: 8px 10px; font-size: 14px; font-weight: 700; line-height: 1.55; overflow-wrap: anywhere; }
.es-body { margin-top: 10px; font-size: 14.5px; line-height: 1.75; overflow-wrap: anywhere; }
.es-body p { margin: 6px 0 0; }
.es-h { font-size: 12.5px; font-weight: 800; color: var(--pri); margin-top: 12px; }
.es-h:first-child { margin-top: 0; }
.es-body ul { margin: 4px 0 0; padding-left: 18px; }
.es-body li { margin-top: 3px; }
.es-body li::marker { color: var(--pri); }
.es-case { background: var(--stem); border-left: 3px solid var(--pri); border-radius: 6px; padding: 7px 10px; margin-top: 6px; font-size: 13.5px; }
.es-body b, .es-hook b { font-weight: 800; color: var(--pri); }
.es-body mark, .es-hook mark, .es-bub mark { background: linear-gradient(transparent 45%, color-mix(in srgb, #FFD43B 62%, transparent) 45%); color: inherit; padding: 0 1px; border-radius: 2px; }
.sc-dark .es-body mark, .sc-dark .es-hook mark, .sc-dark .es-bub mark { background: linear-gradient(transparent 45%, color-mix(in srgb, #F59F00 48%, transparent) 45%); }
`;

const WAYS = [{ t: "요약", s: "사례 요약" }, { t: "연결", s: "개념 · 법" }, { t: "개입", s: "개입 · 의의" }, { t: "모두", s: "답안 전체" }];

export function Marked({ text }) {
  return parseMarks(text).map((x, i) => (x.t === "b" ? <b key={i}>{x.x}</b> : x.t === "m" ? <mark key={i}>{x.x}</mark> : <span key={i}>{x.x}</span>));
}

function Body({ text }) {
  const out = [];
  let ul = null;
  text.split("\n").forEach((ln, i) => {
    if (ln.startsWith("• ")) {
      if (!ul) { ul = []; out.push(<ul key={`u${i}`}>{ul}</ul>); }
      ul.push(<li key={i}><Marked text={ln.slice(2)} /></li>);
      return;
    }
    ul = null;
    if (ln.startsWith("> ")) out.push(<div key={i} className="es-case"><Marked text={ln.slice(2)} /></div>);
    else if (ln.trim()) out.push(<p key={i}><Marked text={ln} /></p>);
  });
  return <div className="es-body">{out}</div>;
}

function Toon({ panels }) {
  if (!panels?.length) return null;
  return (
    <div className="es-toon" style={{ "--n": panels.length }} aria-label="한 컷 만화">
      {panels.map((p, i) => (
        <div key={i} className="es-pan">
          {panels.length > 1 ? <i>{i + 1}</i> : null}
          {p.b.map(([e, t], j) => (
            <div key={j} className={`es-ln${j % 2 ? " r" : ""}`}>
              <span className="es-av" aria-hidden="true">{e}</span>
              <span className="es-bub"><Marked text={t} /></span>
            </div>
          ))}
          {p.cap ? <div className="es-cap">{p.cap}</div> : null}
        </div>
      ))}
    </div>
  );
}

function EssayCard({ it, sec, hide, way }) {
  const [w, setW] = useState(way);
  const [open, setOpen] = useState(false);
  useEffect(() => setW(way), [way]);
  useEffect(() => setOpen(false), [hide]);
  const show = !hide || open;
  return (
    <div className="sc-card" id={`es-${it.n}`}>
      <div className="es-q"><span className="es-no">Q{it.n}</span>{it.q}</div>
      <div className="es-meta">{sec?.e} {it.f} · 요약본 {it.p}</div>
      <Toon panels={it.toon} />
      {show ? (
        <>
          <div className="es-hook">💡 <Marked text={it.hook} /></div>
          <div className="es-ways" style={{ marginTop: 10 }}>
            {WAYS.map((x, i) => <button key={i} aria-pressed={w === i} onClick={() => setW(i)}>{x.t}<small>{x.s}</small></button>)}
          </div>
          {w < 3 ? <Body text={it.a[w]} /> : (
            <div className="es-body">
              {it.a.map((t, i) => <div key={i}><div className="es-h">{"①②③"[i]} {WAYS[i].s}</div><Body text={t} /></div>)}
            </div>
          )}
        </>
      ) : <button className="sc-cover" onClick={() => setOpen(true)}>답 보기</button>}
    </div>
  );
}

// section: 0 = 전체, 1.. = 섹션 번호
export default function Essay({ data, section, onSection, hide, setHide }) {
  const [way, setWay] = useState(0);
  const sec = Math.min(Math.max(0, section || 0), data.sections.length);
  const list = sec ? data.items.filter((x) => x.s === sec - 1) : data.items;
  return (
    <>
      <div className="sc-card" style={{ padding: "10px 12px" }}>
        <div className="sc-chips">
          <label className="sc-hide" title="답 가리기 — 질문만 보고 떠올린 뒤 카드마다 눌러서 보기">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />hide
          </label>
          <button className="sc-chip sm" aria-pressed={!sec} onClick={() => onSection(0)}>전체 {data.items.length}</button>
          {data.sections.map((s, i) => (
            <button key={i} className="sc-chip sm" aria-pressed={sec === i + 1} onClick={() => onSection(i + 1)}>
              {s.e} {s.t} {data.items.filter((x) => x.s === i).length}
            </button>
          ))}
        </div>
        <div className="sc-note" style={{ marginTop: 8 }}>사례를 먼저 떠올려 약술해 본 뒤 펼치기 · 답은 세 관점(+ 모두) — 한꺼번에 바꾸기</div>
        <div className="es-ways" style={{ marginTop: 6 }}>
          {WAYS.map((x, i) => <button key={i} aria-pressed={way === i} onClick={() => setWay(i)}>{x.t}<small>{x.s}</small></button>)}
        </div>
      </div>
      {list.map((it) => <EssayCard key={it.n} it={it} sec={data.sections[it.s]} hide={hide} way={way} />)}
    </>
  );
}
