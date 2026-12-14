// 약술하기 — 요약본 속 사례를 약술하게 하는 질문마다 세 관점의 답(사례 요약 · 개념 · 법 연결 · 개입 · 의의) + 「모두」(이어 붙인 답안),
// 한 줄 암기, 1~2컷 만화. 공부하기에만 있다.
// 데이터: src/data/<과목>/essay.json — { sections:[{t,e}], items:[{n,s,f,p,q,hook,toon,a:[요약,연결,개입]}] }
// 글 표시: **굵게** · ==형광펜== (lib/silcheon.js parseMarks), 줄머리 「• 」 = 목록, 「> 」 = 사례 상자
import { useEffect, useRef, useState } from "react";
import { parseMarks } from "../lib/silcheon";

export const ESSAY_CSS = `
.es-mini { position: fixed; left: 0; right: 0; z-index: 4; background: var(--bg); border-bottom: 1px solid var(--bd);
  box-shadow: 0 4px 10px -8px rgba(0,0,0,.35); animation: es-in .16s ease-out; }
@keyframes es-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.es-mini > div { max-width: 760px; margin: 0 auto; padding: 6px 16px; display: flex; align-items: center; gap: 4px; }
.es-mini button { flex: none; height: 30px; min-width: 30px; border: 1.5px solid var(--bd); background: var(--card); color: var(--ink);
  border-radius: 999px; font: inherit; font-size: 15px; line-height: 1; padding: 0 6px; cursor: pointer; }
.es-mini button.all { font-size: 12px; font-weight: 800; padding: 0 9px; }
.es-mini button[aria-pressed="true"] { background: var(--pri); border-color: var(--pri); color: #fff; }
.es-mini .sc-hide { margin-left: auto; padding-left: 4px; }
@media (max-width: 359px) { .es-mini > div { padding: 6px 10px; gap: 3px; } .es-mini button { height: 28px; min-width: 28px; font-size: 14px; padding: 0 4px; } .es-mini button.all { padding: 0 7px; } }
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
// 처음엔 섹션 칩을 글과 함께 크게 보여 주고, 그 카드가 위 고정 막대(.sc-bar) 밑으로 가려지면
// 막대 바로 아래에 All · 섹션 아이콘 · hide 만 있는 얇은 줄을 고정해 띄운다(흐름 밖이라 화면이 밀리지 않는다).
const MINI_H = 44; // 고정 줄 높이(대략) — 섹션 카드가 막대 + 이 높이 밑으로 들어가면 줄을 띄운다
export default function Essay({ data, section, onSection, hide, setHide }) {
  const [way, setWay] = useState(0);
  const [mini, setMini] = useState(null); // null = 숨김, 숫자 = 고정 줄의 top(px)
  const introRef = useRef(null);
  const sec = Math.min(Math.max(0, section || 0), data.sections.length);
  const list = sec ? data.items.filter((x) => x.s === sec - 1) : data.items;
  const count = (i) => data.items.filter((x) => x.s === i).length;
  const barBottom = () => Math.max(0, document.querySelector(".sc-bar")?.getBoundingClientRect().bottom || 0);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = introRef.current;
      if (!el) return;
      const top = barBottom();
      setMini(el.getBoundingClientRect().bottom <= top + MINI_H ? Math.round(top) : null);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(on) : null;
    const bar = document.querySelector(".sc-bar");
    if (ro && bar) ro.observe(bar);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); ro?.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);

  // 고정 줄에서 섹션을 바꾸면 맨 위로 가지 않고 첫 문제가 고정 줄 바로 밑에 오게(줄은 그대로 남는다)
  const pickMini = (i) => {
    onSection(i, true);
    requestAnimationFrame(() => {
      const el = introRef.current;
      if (!el) return;
      const y = el.getBoundingClientRect().bottom + scrollY - barBottom() - MINI_H + 4;
      window.scrollTo({ top: Math.max(0, y) });
    });
  };

  const hideBox = (
    <label className="sc-hide" title="답 가리기 — 질문만 보고 떠올린 뒤 카드마다 눌러서 보기">
      <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />hide
    </label>
  );
  return (
    <>
      {mini !== null ? (
        <div className="es-mini" style={{ top: mini }} role="toolbar" aria-label="섹션 바로 고르기">
          <div>
            <button className="all" aria-pressed={!sec} title={`전체 ${data.items.length}`} onClick={() => pickMini(0)}>All</button>
            {data.sections.map((s, i) => (
              <button key={i} aria-pressed={sec === i + 1} title={`${s.t} ${count(i)}`} aria-label={`${s.t} ${count(i)}문`} onClick={() => pickMini(i + 1)}>{s.e}</button>
            ))}
            {hideBox}
          </div>
        </div>
      ) : null}
      <div className="sc-card" style={{ padding: "10px 12px" }} ref={introRef}>
        <div className="sc-chips">
          {hideBox}
          <button className="sc-chip sm" aria-pressed={!sec} onClick={() => onSection(0)}>전체 {data.items.length}</button>
          {data.sections.map((s, i) => (
            <button key={i} className="sc-chip sm" aria-pressed={sec === i + 1} onClick={() => onSection(i + 1)}>
              {s.e} {s.t} {count(i)}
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
