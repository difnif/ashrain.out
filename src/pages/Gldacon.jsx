// 글다콘(글로벌 시대의 다문화콘텐츠 이해) 토론 · 논술 대비 — /seirocco/gldacon (로그인 없이 · 링크를 아는 사람만 · 시록고 화면에는 안 보임)
// 📖 학습하기: 주제마다 배경자료(단락마다 🔖) · 주요 쟁점 · 입장별 의견과 논조 · 질문 사다리(인정 → 질문 → 반박) · 내 주장 뼈대
//    보기 모드 셋 — 주제별(한 주제를 섹션으로) · 섹션별(한 섹션을 모든 주제에서) · 한눈에(쟁점 · 입장 · 사다리 결론만)
// 🧠 상기하기: 단편 배경지식 → 어느 주제의 어느 입장에 유리한 근거인지(가리고 눌러 보기)
// 🔖 돌아보기: 책갈피한 단락을 주제별로
// 💭 생각하기: 주제별 노트 — 말하면(STT) 말하기 꾸러미 카드, summary · help · fight(Opus 5.5, api/ai.js task=gldacon)
//    모든 정리에는 동의 절차 — 동의하지 않으면 정리를 직접 고쳐야 다음으로 간다. 노트는 이 화면 메모리에만(새로고침하면 새 노트).
// 📜 족보: 기출 문항마다 모범 답안 A · B · C + ＋(돌아보기 · 생각하기 코퍼스로 새 안, Opus 5.5) — 색 각주(강의 파랑 · 강의 밖 주황) · 단락 책갈피(pages/GldaconJokbo.jsx)
//    생각하기에는 붙여넣기 · .txt · .docx 올리기로 꾸러미를 한꺼번에 넣을 수 있다.
// 데이터: src/data/gldacon/topics.json · recall.json · jokbo.json (강의 자료를 바탕으로 정리, 강의 단락이 먼저). 로직: lib/gldacon.js
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SWITCH } from "./subjects";
import { SC_CSS } from "./scStyle";
import { BUILD } from "./buildTag";
import { Jokbo, JokboBar, JokboReview, JB_CSS, useJbx, buildCorpus } from "./GldaconJokbo";
import { parseMarks } from "../lib/silcheon";
import { BM_KEY, HIDE_KEY, OPEN_KEY, SECTIONS, OPEN0, lecLabel, readJSON, writeJSON, toggleBm, groupBookmarks,
  bundlesHash, plan, inlineParts, parseAi, topicGroups, shuffled, splitBundles, docxText } from "../lib/gldacon";

const GD_CSS = `
.gd-q { background: var(--stem); border-left: 3px solid var(--pri); padding: 8px 11px; margin: 8px 0 0; font-size: 14px; border-radius: 0 8px 8px 0; overflow-wrap: anywhere; white-space: pre-line; }
.gd-lec { display: inline-block; font-size: 11px; font-weight: 800; color: var(--pri); background: var(--pri-soft); padding: 1px 7px; border-radius: 99px; margin-right: 6px; vertical-align: 1px; white-space: nowrap; }
.gd-sup { display: inline-block; font-size: 11px; font-weight: 800; color: var(--warm); background: var(--warm-soft); padding: 1px 7px; border-radius: 99px; margin-right: 6px; vertical-align: 1px; white-space: nowrap; }
.gd-bun { display: inline-block; font-size: 11px; font-weight: 700; color: var(--mut); background: var(--soft); padding: 0 6px; border-radius: 99px; white-space: nowrap; }
.gd-tt { font-size: 17px; font-weight: 800; margin: 2px 0 0; line-height: 1.4; overflow-wrap: anywhere; }
.gd-nav { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px; align-items: center; }
.gd-nav button { border: 0; background: var(--soft); color: var(--ink); font: inherit; font-weight: 800; padding: 8px 11px; border-radius: 10px; cursor: pointer; }
.gd-nav button:disabled { opacity: .35; cursor: default; }
.gd-sec { margin-top: 12px; background: var(--card); border: 1px solid var(--bd); border-radius: 14px; min-width: 0; }
.gd-sech { display: flex; width: 100%; align-items: center; gap: 8px; border: 0; background: transparent; color: var(--ink); font: inherit; font-weight: 800;
  font-size: 15px; padding: 12px 14px; cursor: pointer; text-align: left; }
.gd-sech small { color: var(--mut); font-weight: 700; font-size: 12px; }
.gd-sech i { margin-left: auto; font-style: normal; color: var(--mut); transition: transform .15s; }
.gd-sech[aria-expanded="true"] i { transform: rotate(90deg); }
.gd-secb { padding: 0 14px 12px; }
.gd-h { font-size: 13px; font-weight: 800; color: var(--pri); margin: 12px 0 2px; }
.gd-p { display: grid; grid-template-columns: minmax(0, 1fr) 34px; gap: 4px; align-items: start; padding: 8px 0; border-top: 1px dashed var(--bd); }
.gd-p:first-of-type { border-top: 0; }
.gd-p .tx { font-size: 14.5px; line-height: 1.65; overflow-wrap: anywhere; }
.gd-bm { width: 34px; height: 34px; border: 0; border-radius: 9px; background: transparent; cursor: pointer; font-size: 17px; filter: grayscale(1); opacity: .45; }
.gd-bm[aria-pressed="true"] { filter: none; opacity: 1; background: var(--warm-soft); }
.gd-mark { background: color-mix(in srgb, #facc15 45%, transparent); border-radius: 3px; padding: 0 1px; color: inherit; }
.gd-issue { padding: 9px 0; border-top: 1px dashed var(--bd); } .gd-issue:first-child { border-top: 0; }
.gd-issue b { display: block; font-size: 14.5px; } .gd-issue span { color: var(--mut); font-size: 14px; overflow-wrap: anywhere; }
.gd-st { border: 1.5px solid var(--bd); border-radius: 12px; padding: 10px 12px; margin-top: 10px; }
.gd-st h4 { margin: 0; font-size: 15px; display: flex; gap: 6px; align-items: baseline; flex-wrap: wrap; }
.gd-k { display: inline-grid; place-items: center; min-width: 22px; height: 22px; border-radius: 6px; background: var(--pri); color: #fff; font-size: 12px; font-weight: 800; padding: 0 5px; }
.gd-k.b { background: var(--warm); } .gd-k.c { background: var(--ok); } .gd-k.d { background: var(--ng); }
.gd-tone { margin-top: 6px; font-size: 13px; color: var(--mut); background: var(--soft); border-radius: 8px; padding: 6px 9px; overflow-wrap: anywhere; }
.gd-ul { margin: 6px 0 0; padding-left: 18px; } .gd-ul li { margin: 3px 0; font-size: 14px; overflow-wrap: anywhere; }
.gd-ld { border: 1.5px solid var(--bd); border-radius: 12px; padding: 10px 12px; margin-top: 10px; }
.gd-ldh { font-size: 13px; font-weight: 800; color: var(--mut); display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.gd-step { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: var(--soft); font-size: 14px; overflow-wrap: anywhere; animation: sc-pop .22s ease-out; }
.gd-step .lb { font-size: 11.5px; font-weight: 800; color: var(--mut); display: block; margin-bottom: 1px; }
.gd-step.acc { background: color-mix(in srgb, var(--ok) 12%, var(--card)); }
.gd-step.q { background: var(--pri-soft); }
.gd-step.q .sub { display: block; margin-top: 4px; font-size: 13px; color: var(--mut); }
.gd-step.q .sub b { color: var(--ok); font-weight: 800; }
.gd-step.turn { background: color-mix(in srgb, var(--ng) 11%, var(--card)); font-weight: 600; }
.gd-step.pre { background: transparent; border: 1.5px dashed var(--bd); color: var(--mut); font-size: 13px; }
.gd-ldb { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.gd-ldb button { border: 0; background: var(--pri); color: #fff; font: inherit; font-weight: 800; font-size: 13px; padding: 7px 12px; border-radius: 99px; cursor: pointer; }
.gd-ldb button.ghost { background: var(--soft); color: var(--ink); }
.gd-glance { cursor: default; }
.gd-glance .row { margin-top: 6px; font-size: 14px; overflow-wrap: anywhere; }
.gd-glance .row .lb { font-size: 11.5px; font-weight: 800; color: var(--mut); margin-right: 6px; }
.gd-open { border: 0; background: transparent; color: var(--pri); font: inherit; font-weight: 800; font-size: 13px; padding: 4px 0; cursor: pointer; }
.gd-thd { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.gd-thd b { font-size: 15.5px; }
.gd-rc .fact { font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }
.gd-rc .ans { margin-top: 8px; font-size: 14px; overflow-wrap: anywhere; }
.gd-rc .ans b { color: var(--pri); }
.gd-rc .why { margin-top: 4px; color: var(--mut); font-size: 13.5px; overflow-wrap: anywhere; }
.gd-x { border: 0; background: var(--soft); color: var(--mut); font: inherit; font-size: 12px; font-weight: 800; padding: 5px 10px; border-radius: 99px; cursor: pointer; }
.gd-empty { text-align: center; color: var(--mut); padding: 26px 10px; }
.gd-empty big { display: block; font-size: 30px; }
/* 생각하기 */
.gd-tbar { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.gd-act { display: inline-flex; gap: 4px; }
.gd-act button { border: 0; font: inherit; font-weight: 800; font-size: 12.5px; padding: 7px 10px; border-radius: 99px; cursor: pointer; color: #fff; letter-spacing: .01em; }
.gd-act .s { background: var(--pri); } .gd-act .h { background: var(--ok); } .gd-act .f { background: var(--ng); }
.gd-act button:disabled { opacity: .4; cursor: default; }
@media (max-width: 359px) { .gd-act button { padding: 6px 7px; font-size: 11.5px; } }
.gd-bd { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; align-items: start; background: var(--card); border: 1px solid var(--bd);
  border-left: 4px solid var(--pri); border-radius: 12px; padding: 9px 10px 9px 12px; margin-top: 8px; }
.gd-bd .no { font-size: 11px; font-weight: 800; color: var(--pri); display: block; }
.gd-bd .tx { font-size: 14.5px; overflow-wrap: anywhere; white-space: pre-wrap; }
.gd-bd .ops { display: inline-flex; gap: 2px; }
.gd-bd .ops button { width: 32px; height: 32px; border: 0; background: transparent; border-radius: 8px; cursor: pointer; font-size: 15px; }
.gd-bd .ops button:active { background: var(--soft); }
.gd-mic { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin-top: 12px; background: var(--card); border: 1.5px dashed var(--bd); border-radius: 14px; padding: 12px; }
.gd-micb { border: 0; font: inherit; font-weight: 800; font-size: 15.5px; padding: 13px; border-radius: 12px; cursor: pointer; background: var(--pri); color: #fff; }
.gd-micb.on { background: var(--ng); animation: gd-pulse 1.2s ease-in-out infinite; }
@keyframes gd-pulse { 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--ng) 25%, transparent); } }
.gd-live { font-size: 14px; color: var(--ink); min-height: 1.5em; overflow-wrap: anywhere; } .gd-live i { color: var(--mut); }
.gd-type { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; align-items: end; }
.gd-type textarea { font: inherit; font-size: 14.5px; padding: 8px 10px; border-radius: 10px; border: 1.5px solid var(--bd); background: var(--bg); color: var(--ink); min-height: 44px; resize: vertical; min-width: 0; }
.gd-type button { border: 0; background: var(--soft); color: var(--ink); font: inherit; font-weight: 800; font-size: 13px; padding: 10px 11px; border-radius: 10px; cursor: pointer; white-space: nowrap; }
.gd-out { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 12px 14px; margin-top: 12px; min-width: 0; }
.gd-out .hd { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 14px; }
.gd-out .hd span { font-size: 11px; font-weight: 800; padding: 2px 8px; border-radius: 99px; color: #fff; }
.gd-out.summary { border-color: var(--pri); } .gd-out.summary .hd span { background: var(--pri); }
.gd-out.help .hd span { background: var(--ok); } .gd-out.fight .hd span { background: var(--ng); }
.gd-ai h5 { margin: 10px 0 2px; font-size: 13.5px; color: var(--pri); }
.gd-out.help .gd-ai h5 { color: var(--ok); } .gd-out.fight .gd-ai h5 { color: var(--ng); }
.gd-ai p, .gd-ai li { font-size: 14.5px; line-height: 1.6; margin: 3px 0; overflow-wrap: anywhere; }
.gd-ai ul, .gd-ai ol { margin: 2px 0; padding-left: 20px; }
.gd-agree { margin-top: 10px; border-top: 1px dashed var(--bd); padding-top: 10px; }
.gd-agree p { margin: 0 0 8px; font-weight: 800; font-size: 14px; }
.gd-busy { color: var(--mut); font-size: 13px; margin-top: 6px; } .gd-busy::after { content: "▍"; animation: gd-blink 1s steps(2) infinite; }
@keyframes gd-blink { 50% { opacity: 0; } }
.gd-err { color: var(--ng); font-size: 13.5px; margin-top: 6px; font-weight: 700; }
.gd-lim { font-size: 11.5px; color: var(--mut); }
.gd-top { position: fixed; right: 14px; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); z-index: 20; width: 34px; height: 34px; border-radius: 50%;
  border: 1px solid var(--bd); background: var(--card); color: var(--ink); font-size: 15px; font-weight: 800; cursor: pointer; opacity: 0; pointer-events: none; transition: opacity .2s; box-shadow: 0 2px 8px rgba(0,0,0,.15); }
.gd-top.on { opacity: .9; pointer-events: auto; }
.sc-head h1, .sc-head p { word-break: keep-all; }
.gd-main button { padding-left: 2px; padding-right: 2px; }
.gd-main .em { margin-right: 3px; }
@media (max-width: 520px) { .gd-main button { font-size: 12.5px; line-height: 1.2; } .gd-main .em { display: block; margin: 0 0 1px; font-size: 16px; } }
.gd-up { margin-top: 8px; border: 1px dashed var(--bd); border-radius: 12px; padding: 10px; }
.gd-up textarea { width: 100%; box-sizing: border-box; min-height: 120px; border-radius: 10px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); padding: 8px 10px; font: inherit; font-size: 14px; resize: vertical; }
.gd-up .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
.gd-up label.file { font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 99px; border: 1px solid var(--bd); cursor: pointer; background: var(--card); color: var(--pri); }
.gd-up label.file input { display: none; }
.gd-up .hint { font-size: 12px; color: var(--mut); }
.gd-upb { margin-top: 8px; font: inherit; font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 99px; border: 1px solid var(--bd); background: var(--card); color: var(--pri); cursor: pointer; }
`;

const TABS = [
  { k: "learn", e: "📖", t: "학습하기" }, { k: "recall", e: "🧠", t: "상기하기" }, { k: "review", e: "🔖", t: "돌아보기" }, { k: "think", e: "💭", t: "생각하기" }, { k: "jokbo", e: "📜", t: "족보" },
];
const VIEWS = [{ k: "topic", t: "주제별", s: "한 주제씩" }, { k: "section", t: "섹션별", s: "모든 주제" }, { k: "glance", t: "한눈에", s: "핵심만" }];
const KCLS = ["", "b", "c", "d"];
const NAV0 = { t: "learn", v: "topic", p: "", s: "bg", l: 0, rs: 0, q: "", a: "A" };

function readNav() {
  const q = new URLSearchParams(location.search), n = { ...NAV0 };
  for (const k of Object.keys(NAV0)) if (q.has(k)) n[k] = typeof NAV0[k] === "number" ? Number(q.get(k)) || 0 : q.get(k);
  if (!TABS.some((x) => x.k === n.t)) n.t = "learn";
  if (!VIEWS.some((x) => x.k === n.v)) n.v = "topic";
  if (!SECTIONS.some((x) => x.k === n.s)) n.s = "bg";
  if (!["A", "B", "C", "D"].includes(n.a)) n.a = "A";
  return n;
}
function navURL(n) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(n)) if (v !== NAV0[k] && v !== "" && v !== 0) q.set(k, String(v));
  const s = q.toString();
  return location.pathname + (s ? `?${s}` : "");
}

/** **굵게** · ==형광펜== · [N강] 칩 */
const LEC_RE = /\[(\d{1,2})강\]/g;
function plain(x, key) {
  const out = []; let last = 0, m;
  LEC_RE.lastIndex = 0;
  while ((m = LEC_RE.exec(x))) {
    if (m.index > last) out.push(x.slice(last, m.index));
    out.push(<span key={`${key}-${m.index}`} className="gd-lec" style={{ marginLeft: 4, marginRight: 0 }}>{lecLabel(Number(m[1]))}</span>);
    last = LEC_RE.lastIndex;
  }
  if (last < x.length) out.push(x.slice(last));
  return out;
}
function M({ text }) {
  return parseMarks(text || "").map((p, i) => (p.t === "b" ? <b key={i}>{p.x}</b> : p.t === "m" ? <mark key={i} className="gd-mark">{p.x}</mark> : <Fragment key={i}>{plain(p.x, i)}</Fragment>));
}
const Src = ({ lec }) => (lec ? <span className="gd-lec">강의 {lecLabel(lec)}</span> : <span className="gd-sup">보충</span>);

function ToTop() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = () => setOn(scrollY > 600);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return <button type="button" className={`gd-top${on ? " on" : ""}`} aria-label="맨 위로" tabIndex={on ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>;
}

function TopicSelect({ topics, value, onChange, lectures }) {
  const groups = topicGroups(topics);
  return (
    <select className="sc-sel" value={value} onChange={(e) => onChange(e.target.value)} aria-label="주제 고르기">
      {groups.map((g) => (
        <optgroup key={g.l} label={`${lecLabel(g.l)} · ${lectures.find((x) => x.n === g.l)?.t || ""}`}>
          {g.list.map((t) => <option key={t.id} value={t.id}>{lecLabel(t.l)}{t.no ? ` ${t.no}` : ""} · {t.t}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function LecChips({ lectures, value, onChange, counts }) {
  return (
    <div className="sc-chips">
      <button className="sc-chip sm" aria-pressed={!value} onClick={() => onChange(0)}>전체</button>
      {lectures.filter((x) => !counts || counts[x.n]).map((x) => (
        <button key={x.n} className="sc-chip sm" aria-pressed={value === x.n} onClick={() => onChange(x.n)} title={x.t}>{lecLabel(x.n)}</button>
      ))}
    </div>
  );
}

// ── 섹션 내용 ──
function Background({ topic, bm, onBm }) {
  let lastH = null;
  return topic.bg.map((b) => {
    const head = b.h && b.h !== lastH ? <div className="gd-h">{b.h}</div> : null;
    lastH = b.h;
    return (
      <Fragment key={b.id}>
        {head}
        <div className="gd-p" id={`bg-${b.id}`}>
          <div className="tx"><Src lec={b.lec} /><M text={b.x} /></div>
          <button type="button" className="gd-bm" aria-pressed={!!bm[b.id]} aria-label={bm[b.id] ? "책갈피 빼기" : "책갈피"} onClick={() => onBm(b.id)}>🔖</button>
        </div>
      </Fragment>
    );
  });
}
const Issues = ({ topic }) => <div>{topic.issues.map((x, i) => <div key={i} className="gd-issue"><b>⚖️ <M text={x.t} /></b><span><M text={x.x} /></span></div>)}</div>;
function Stances({ topic }) {
  return topic.stances.map((s, i) => (
    <div key={s.k} className="gd-st">
      <h4><span className={`gd-k ${KCLS[i] || ""}`}>{s.k}</span><M text={s.t} /></h4>
      <ul className="gd-ul">{s.pts.map((p, j) => <li key={j}><M text={p} /></li>)}</ul>
      <div className="gd-tone">🎙 논조 — <M text={s.tone} /></div>
    </div>
  ));
}
function Ladder({ topic, ld, full }) {
  const total = ld.steps.length + 2; // 인정 · 질문들 · 반박
  const [k, setK] = useState(full ? total : 1);
  useEffect(() => { setK(full ? total : 1); }, [full, total]);
  const st = (key) => topic.stances.find((s) => s.k === key);
  const to = st(ld.to), from = st(ld.from);
  return (
    <div className="gd-ld">
      <div className="gd-ldh">🪜 {from ? <><span className="gd-k">{from.k}</span>쪽에서</> : null} <span className="gd-k d">{ld.to}</span> {to ? <M text={to.t} /> : null} 겨누기</div>
      <div className="gd-step acc"><span className="lb">① 먼저 인정</span><M text={ld.accept} /></div>
      {ld.steps.slice(0, Math.max(0, k - 1)).map((s, i) => (
        <div key={i} className="gd-step q">
          <span className="lb">질문 {i + 1}</span><M text={s.q} />
          <span className="sub">↳ 예상 답: <M text={s.a} /></span>
          <span className="sub"><b>✓ 인정하게 되는 것</b> <M text={s.gain} /></span>
        </div>
      ))}
      {k >= total ? (
        <>
          <div className="gd-step turn"><span className="lb">⚡ 그래서 반박</span><M text={ld.turn} /></div>
          <div className="gd-step pre"><span className="lb">🎯 노린 전제</span><M text={ld.premise} /></div>
        </>
      ) : null}
      {k < total ? (
        <div className="gd-ldb">
          <button onClick={() => setK(k + 1)}>{k < total - 1 ? `질문 ${k} 보기 ▸` : "반박 보기 ▸"}</button>
          <button className="ghost" onClick={() => setK(total)}>한 번에</button>
        </div>
      ) : full ? null : <div className="gd-ldb"><button className="ghost" onClick={() => setK(1)}>↺ 처음부터</button></div>}
    </div>
  );
}
const Ladders = ({ topic, full }) => (topic.ladders || []).map((ld, i) => <Ladder key={`${topic.id}-${i}`} topic={topic} ld={ld} full={full} />);
function Mine({ topic }) {
  const m = topic.mine;
  if (!m) return null;
  return (
    <div>
      <div className="sc-note">{m.note}</div>
      <div className="gd-st"><h4><span className="gd-k">주장</span><M text={m.claim} /></h4>
        <ul className="gd-ul">{m.pts.map((p, j) => <li key={j}><M text={p} /></li>)}</ul></div>
      {m.add?.length ? <div className="gd-st"><h4><span className="gd-k c">보강</span>강의로 더 단단하게</h4><ul className="gd-ul">{m.add.map((p, j) => <li key={j}><M text={p} /></li>)}</ul></div> : null}
      {m.weak?.length ? <div className="gd-st"><h4><span className="gd-k d">약점</span>예상 반론과 받아치기</h4><ul className="gd-ul">{m.weak.map((p, j) => <li key={j}><M text={p} /></li>)}</ul></div> : null}
    </div>
  );
}
const count = (topic, k) => (k === "bg" ? topic.bg.length : k === "is" ? topic.issues.length : k === "st" ? topic.stances.length : k === "ld" ? (topic.ladders || []).length : topic.mine ? 1 : 0);

function SectionBody({ k, topic, bm, onBm, full }) {
  if (k === "bg") return <Background topic={topic} bm={bm} onBm={onBm} />;
  if (k === "is") return <Issues topic={topic} />;
  if (k === "st") return <Stances topic={topic} />;
  if (k === "ld") return <Ladders topic={topic} full={full} />;
  return <Mine topic={topic} />;
}

function TopicHead({ topic, lectures, onOpen }) {
  return (
    <div className="sc-card">
      <span className="sc-num">{topic.e} {lecLabel(topic.l)}{topic.no ? ` · ${topic.no}` : ""}</span>
      <span className="sc-sec">{lectures.find((x) => x.n === topic.l)?.t}</span>
      <div className="gd-tt">{onOpen ? <button className="gd-open" style={{ fontSize: "inherit", padding: 0, textAlign: "left" }} onClick={onOpen}>{topic.t}</button> : topic.t}</div>
      <div className="gd-q">{topic.q}</div>
    </div>
  );
}

function TopicView({ topic, lectures, bm, onBm, open, setOpen }) {
  return (
    <>
      <TopicHead topic={topic} lectures={lectures} />
      {SECTIONS.filter((s) => count(topic, s.k)).map((s) => (
        <section key={s.k} className="gd-sec">
          <button type="button" className="gd-sech" aria-expanded={!!open[s.k]} onClick={() => setOpen({ ...open, [s.k]: !open[s.k] })}>
            {s.e} {s.t} <small>{s.k === "me" ? "" : count(topic, s.k)}</small><i>▸</i>
          </button>
          {open[s.k] ? <div className="gd-secb"><SectionBody k={s.k} topic={topic} bm={bm} onBm={onBm} /></div> : null}
        </section>
      ))}
    </>
  );
}

function Glance({ topics, lectures, onOpen }) {
  return topics.map((t) => (
    <div key={t.id} className="sc-card gd-glance">
      <span className="sc-num">{t.e} {lecLabel(t.l)}{t.no ? ` · ${t.no}` : ""}</span>
      <div className="gd-tt"><button className="gd-open" style={{ fontSize: "inherit", padding: 0, textAlign: "left" }} onClick={() => onOpen(t.id)}>{t.t} ›</button></div>
      <div className="row"><span className="lb">⚖️ 쟁점</span><M text={t.issues[0]?.t || ""} /></div>
      {t.stances.map((s, i) => <div key={s.k} className="row"><span className={`gd-k ${KCLS[i] || ""}`}>{s.k}</span> <M text={s.line || s.t} /></div>)}
      {(t.ladders || []).slice(0, 2).map((ld, i) => <div key={i} className="row"><span className="lb">🪜 {ld.from}→{ld.to}</span><M text={ld.short || ld.turn} /></div>)}
    </div>
  ));
}

// ── 상기하기 ──
function Recall({ cards, topics, hide, lec, seed }) {
  const byId = useMemo(() => Object.fromEntries(topics.map((t) => [t.id, t])), [topics]);
  const list = useMemo(() => {
    const l = cards.filter((c) => !lec || byId[c.topic]?.l === lec);
    return seed ? shuffled(l, seed) : l;
  }, [cards, lec, seed, byId]);
  const [shown, setShown] = useState({});
  useEffect(() => setShown({}), [hide, lec, seed]);
  if (!list.length) return <div className="sc-card gd-empty"><big>🧠</big>이 강에는 아직 카드가 없어요</div>;
  return list.map((c, i) => {
    const t = byId[c.topic], s = t?.stances.find((x) => x.k === c.stance);
    const open = !hide || shown[c.id];
    return (
      <div key={c.id} className="sc-card gd-rc">
        <span className="sc-num">{i + 1}</span><span className="sc-sec">이 사실은 어느 주제 · 어느 입장의 근거?</span>
        <div className="fact" style={{ marginTop: 6 }}><M text={c.fact} /></div>
        {open ? (
          <>
            <div className="ans">👉 <b>{t ? `${lecLabel(t.l)} ${t.t}` : c.topic}</b>{s ? <> · <span className="gd-k" style={{ marginRight: 4 }}>{s.k}</span><M text={s.t} /></> : null}</div>
            <div className="why"><M text={c.why} /></div>
          </>
        ) : <button className="sc-cover" onClick={() => setShown({ ...shown, [c.id]: true })}>눌러서 답 보기</button>}
      </div>
    );
  });
}

// ── 돌아보기 ──
function Review({ topics, bm, onBm, goTopic, extra }) {
  const groups = groupBookmarks(bm, topics);
  const hasJb = Object.keys(bm).some((id) => id.startsWith("jb-"));
  if (!groups.length && !hasJb) return <div className="sc-card gd-empty"><big>🔖</big>학습하기 배경자료나 족보 답안에서 🔖을 누르면 여기에 주제별로 모여요</div>;
  return <>{groups.map(({ topic, items }) => (
    <div key={topic.id}>
      <div className="gd-thd"><b>{topic.e} {lecLabel(topic.l)} · {topic.t}</b><button className="gd-open" onClick={() => goTopic(topic.id, items[0].id)}>주제로 가기 ›</button></div>
      <div className="sc-card" style={{ marginTop: 6 }}>
        {items.map((b) => (
          <div key={b.id} className="gd-p">
            <div className="tx">{b.h ? <div className="gd-h" style={{ marginTop: 0 }}>{b.h}</div> : null}<Src lec={b.lec} /><M text={b.x} /></div>
            <button type="button" className="gd-bm" aria-pressed="true" aria-label="책갈피 빼기" onClick={() => onBm(b.id)}>🔖</button>
          </div>
        ))}
      </div>
    </div>
  ))}{extra}</>;
}

// ── 생각하기 ──
function AiText({ text }) {
  const blocks = parseAi(text);
  const out = [];
  let list = null;
  const flush = () => { if (list) { out.push(list.k === "ol" ? <ol key={out.length}>{list.items}</ol> : <ul key={out.length}>{list.items}</ul>); list = null; } };
  const inl = (x) => inlineParts(x).map((p, i) => (p.k === "b" ? <b key={i}>{p.x}</b> : p.k === "lec" ? <span key={i} className="gd-lec" style={{ marginLeft: 4 }}>{p.x}</span>
    : p.k === "sup" ? <span key={i} className="gd-sup" style={{ marginLeft: 4 }}>보충</span> : p.k === "bun" ? <span key={i} className="gd-bun">{p.x}</span> : <Fragment key={i}>{p.x}</Fragment>));
  for (const b of blocks) {
    if (b.k === "li" || b.k === "ol") {
      if (!list || list.k !== b.k) { flush(); list = { k: b.k, items: [] }; }
      list.items.push(<li key={list.items.length}>{inl(b.x)}</li>);
    } else { flush(); out.push(b.k === "h" ? <h5 key={out.length}>{inl(b.x)}</h5> : <p key={out.length}>{inl(b.x)}</p>); }
  }
  flush();
  return <div className="gd-ai">{out}</div>;
}

async function askAI(body, onText) {
  const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "gldacon", ...body }) });
  if (!r.ok) {
    let m = ""; try { m = (await r.json()).error; } catch { /* 본문 없음 */ }
    throw new Error(m || `오류 ${r.status}`);
  }
  if (!r.body?.getReader) { const t = await r.text(); onText(t); return t; }
  const rd = r.body.getReader(), dec = new TextDecoder();
  let t = "";
  for (;;) { const { done, value } = await rd.read(); if (done) break; t += dec.decode(value, { stream: true }); onText(t); }
  return t;
}

const NOTE0 = () => ({ bundles: [], sum: null, outs: [], pending: null, busy: null, err: "" });
let seq = 0;
const uid = () => `${Date.now().toString(36)}${(++seq).toString(36)}`;
const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const LABEL = { summary: "summary · 정리", help: "help · 보충", fight: "fight · 반박" };

function Think({ topics, lectures, topicId, setTopic, notes, setNotes, slot }) {
  const topic = topics.find((t) => t.id === topicId) || topics[0];
  const note = notes[topic.id] || NOTE0();
  const noteRef = useRef(note); noteRef.current = note;
  const put = (patch) => setNotes((all) => ({ ...all, [topic.id]: { ...(all[topic.id] || NOTE0()), ...(typeof patch === "function" ? patch(all[topic.id] || NOTE0()) : patch) } }));
  const [rec, setRec] = useState(false);
  const [live, setLive] = useState({ fin: "", int: "" });
  const [typed, setTyped] = useState("");
  const [up, setUp] = useState(null); // 붙여넣기 · 파일 패널 { text, msg }
  const [edit, setEdit] = useState(null); // { id, text }
  const recRef = useRef(null), liveRef = useRef(live); liveRef.current = live;
  const endRef = useRef(null);
  const busy = !!note.busy;

  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* 무시 */ } }, []);
  useEffect(() => { try { recRef.current?.abort(); } catch { /* 무시 */ } setRec(false); setLive({ fin: "", int: "" }); setEdit(null); }, [topic.id]);

  const addBundle = (text) => { const t = text.replace(/\s+/g, " ").trim(); if (t) put((n) => ({ bundles: [...n.bundles, { id: uid(), text: t }] })); };
  const room = 30 - note.bundles.length;
  const upList = up ? splitBundles(up.text, 600, room) : [];
  const addMany = () => { if (!upList.length) return; put((n) => ({ bundles: [...n.bundles, ...upList.map((t) => ({ id: uid(), text: t }))] })); setUp(null); };
  const onFile = async (file) => {
    if (!file) return;
    if (file.size > 3e6) { setUp((u) => ({ ...(u || { text: "" }), msg: "3MB 이하 파일만 넣을 수 있어요" })); return; }
    try {
      const buf = await file.arrayBuffer();
      let text;
      if (/\.docx$/i.test(file.name)) text = await docxText(buf);
      else if (/\.(txt|md|text)$/i.test(file.name) || file.type.startsWith("text/")) {
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { text = new TextDecoder("euc-kr").decode(buf); } // 메모장 ANSI(한국어 윈도)
      } else throw new Error("메모장(.txt) · 워드(.docx) 파일만 넣을 수 있어요(.hwp 는 워드로 저장해서)");
      setUp({ text: text.replace(/^\uFEFF/, ""), msg: `「${file.name}」을 읽었어요 — 단락을 꾸러미로 나눴어요` });
    } catch (e) { setUp((u) => ({ ...(u || { text: "" }), msg: e.message })); }
  };

  const startRec = () => {
    if (!SR) return;
    const r = new SR();
    r.lang = "ko-KR"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let fin = "", int = "";
      for (let i = 0; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript; else int += x[0].transcript; }
      setLive({ fin, int });
    };
    r.onerror = (e) => { if (e.error === "not-allowed") put({ err: "마이크 권한이 없어요 — 브라우저 설정에서 마이크를 허용해 주세요" }); };
    r.onend = () => { const l = liveRef.current; addBundle(`${l.fin} ${l.int}`); setLive({ fin: "", int: "" }); setRec(false); recRef.current = null; };
    recRef.current = r;
    setLive({ fin: "", int: "" }); put({ err: "" });
    try { r.start(); setRec(true); } catch { setRec(false); }
  };
  const stopRec = () => { try { recRef.current?.stop(); } catch { setRec(false); } };

  const run = async (mode, summaryText, pending = null) => {
    const n = noteRef.current;
    const bundles = n.bundles.map((b) => b.text);
    const hash = bundlesHash(n.bundles);
    const out = { id: uid(), kind: mode, text: "", done: false };
    if (mode === "summary") put({ busy: mode, err: "", pending, sum: { text: "", status: "stream", hash } });
    else put((m) => ({ busy: mode, err: "", outs: [...m.outs, out] }));
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    try {
      const t = await askAI({ mode, topic: topic.id, bundles, summary: summaryText }, (txt) => {
        if (mode === "summary") put((m) => ({ sum: { ...m.sum, text: txt } }));
        else put((m) => ({ outs: m.outs.map((o) => (o.id === out.id ? { ...o, text: txt } : o)) }));
      });
      if (mode === "summary") put((m) => ({ busy: null, sum: { ...m.sum, text: t.trim(), status: "ask" } }));
      else put((m) => ({ busy: null, outs: m.outs.map((o) => (o.id === out.id ? { ...o, text: t, done: true } : o)) }));
    } catch (e) {
      if (mode === "summary") put({ busy: null, sum: null, pending: null, err: e.message });
      else put((m) => ({ busy: null, err: e.message, outs: m.outs.filter((o) => o.id !== out.id) }));
    }
  };

  const press = (btn) => {
    const n = noteRef.current;
    if (!n.bundles.length || n.busy) return;
    const p = plan(btn, n.sum, bundlesHash(n.bundles));
    if (p.reask) { put({ pending: p.pending, sum: { ...n.sum, status: "ask" } }); setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50); return; }
    if (p.run === "summary") run("summary", "", p.pending);
    else run(p.run, n.sum.text);
  };
  const agree = (text) => {
    const n = noteRef.current;
    const sum = { ...n.sum, text: text ?? n.sum.text, status: "agreed", draft: undefined };
    const next = n.pending;
    put({ sum, pending: null });
    if (next) setTimeout(() => run(next, sum.text), 0);
  };

  const newNote = () => {
    const n = noteRef.current;
    if ((n.bundles.length || n.outs.length) && !confirm("이 주제의 노트를 비우고 새로 열까요?")) return;
    put(NOTE0());
  };

  const canAct = note.bundles.length > 0 && !busy && !rec && note.sum?.status !== "edit";
  const bar = (
    <div className="gd-tbar">
      <TopicSelect topics={topics} lectures={lectures} value={topic.id} onChange={setTopic} />
      <span className="gd-act">
        <button className="s" disabled={!canAct} onClick={() => press("summary")}>summary</button>
        <button className="h" disabled={!canAct} onClick={() => press("help")}>help</button>
        <button className="f" disabled={!canAct} onClick={() => press("fight")}>fight</button>
      </span>
    </div>
  );

  return (
    <>
      {slot ? createPortal(bar, slot) : null}
      <div className="sc-card">
        <span className="sc-num">{topic.e} {lecLabel(topic.l)}{topic.no ? ` · ${topic.no}` : ""}</span>
        <div className="gd-tt">{topic.t}</div>
        <div className="gd-q">{topic.q}</div>
        <div className="sc-row" style={{ marginTop: 8 }}>
          <span className="gd-lim">help 근거 5 · 의견 3 / fight 질문 3 · 반박 3 · 새로고침하면 새 노트</span>
          <button className="gd-x" onClick={newNote}>🆕 새 노트</button>
        </div>
      </div>

      {note.bundles.length ? null : <div className="sc-note" style={{ marginTop: 12 }}>짧은 주장을 하나씩 말해 보세요. 말할 때마다 「말하기 꾸러미」 카드가 생겨요.</div>}
      {note.bundles.map((b, i) => (
        <div key={b.id} className="gd-bd">
          <div>
            <span className="no">🗣 꾸러미 {i + 1}</span>
            {edit?.id === b.id ? (
              <div className="gd-type" style={{ marginTop: 4 }}>
                <textarea value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} autoFocus />
                <button onClick={() => { const t = edit.text.trim(); put((n) => ({ bundles: t ? n.bundles.map((x) => (x.id === b.id ? { ...x, text: t } : x)) : n.bundles.filter((x) => x.id !== b.id) })); setEdit(null); }}>저장</button>
              </div>
            ) : <div className="tx">{b.text}</div>}
          </div>
          <span className="ops">
            <button aria-label={`꾸러미 ${i + 1} 고치기`} disabled={busy} onClick={() => setEdit(edit?.id === b.id ? null : { id: b.id, text: b.text })}>✏️</button>
            <button aria-label={`꾸러미 ${i + 1} 지우기`} disabled={busy} onClick={() => put((n) => ({ bundles: n.bundles.filter((x) => x.id !== b.id) }))}>🗑</button>
          </span>
        </div>
      ))}

      <div className="gd-mic">
        {SR ? (
          <>
            <button className={`gd-micb${rec ? " on" : ""}`} disabled={busy} onClick={rec ? stopRec : startRec}>{rec ? "⏹ 멈추고 꾸러미로" : "🎙 말하기"}</button>
            {rec ? <div className="gd-live">{live.fin}<i>{live.int}</i>{!live.fin && !live.int ? <i>듣고 있어요…</i> : null}</div> : null}
          </>
        ) : <div className="sc-note">이 브라우저는 음성 인식을 지원하지 않아요(크롬 · 사파리 · 삼성 인터넷에서 돼요). 아래에 적어서 넣을 수 있어요.</div>}
        <div className="gd-type">
          <textarea placeholder="적어서 꾸러미 넣기" value={typed} onChange={(e) => setTyped(e.target.value)} rows={1} />
          <button disabled={!typed.trim() || busy} onClick={() => { addBundle(typed); setTyped(""); }}>꾸러미로</button>
        </div>
        {up ? (
          <div className="gd-up">
            <textarea placeholder="긴 글을 붙여넣으세요 — 단락(빈 줄)마다 꾸러미 하나가 돼요" value={up.text} onChange={(e) => setUp({ ...up, text: e.target.value })} />
            <div className="row">
              <label className="file">📄 메모장 · 워드 파일<input type="file" accept=".txt,.md,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
              <span className="hint">{up.msg || `꾸러미 ${upList.length}개가 돼요${room < 30 ? ` · 남은 자리 ${room}개` : ""}`}</span>
            </div>
            <div className="sc-btns">
              <button className="sc-btn ghost" onClick={() => setUp(null)}>닫기</button>
              <button className="sc-btn" disabled={!upList.length || busy} onClick={addMany}>꾸러미 {upList.length}개 넣기</button>
            </div>
          </div>
        ) : <button className="gd-upb" disabled={busy || room <= 0} onClick={() => setUp({ text: "", msg: "" })}>📎 붙여넣기 · 메모장 · 워드 올리기</button>}
      </div>

      {note.err ? <div className="gd-err">⚠ {note.err}</div> : null}

      {note.sum ? (
        <div className="gd-out summary">
          <div className="hd"><span>summary</span>내 의견 정리{note.sum.status === "agreed" ? " · ✅ 동의함" : ""}</div>
          {note.sum.status === "edit" ? (
            <>
              <textarea className="sc-ta" style={{ minHeight: 220 }} value={note.sum.draft ?? note.sum.text} onChange={(e) => put((m) => ({ sum: { ...m.sum, draft: e.target.value } }))} />
              <div className="sc-btns">
                <button className="sc-btn ghost" onClick={() => put((m) => ({ sum: { ...m.sum, status: "ask", draft: undefined } }))}>취소</button>
                <button className="sc-btn" disabled={!(note.sum.draft ?? note.sum.text).trim()} onClick={() => agree((note.sum.draft ?? note.sum.text).trim())}>고친 정리로 동의</button>
              </div>
            </>
          ) : <AiText text={note.sum.text} />}
          {note.sum.status === "stream" ? <div className="gd-busy">정리하는 중</div> : null}
          {note.sum.status === "ask" ? (
            <div className="gd-agree">
              <p>{note.pending === "fight" ? "이 정리가 내 의견 맞나요? 동의하면 반박을 시작해요." : note.pending === "help" ? "이 정리가 맞나요? 동의하면 보충 근거를 가져와요." : "이 정리가 내 의견 맞나요?"}</p>
              <div className="sc-btns">
                <button className="sc-btn ghost" onClick={() => put((m) => ({ sum: { ...m.sum, status: "edit", draft: m.sum.text } }))}>아니요, 직접 고칠게요</button>
                <button className="sc-btn ok" onClick={() => agree()}>네, 동의해요</button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {note.outs.map((o) => (
        <div key={o.id} className={`gd-out ${o.kind}`}>
          <div className="hd"><span>{o.kind}</span>{LABEL[o.kind].split(" · ")[1]}</div>
          <AiText text={o.text} />
          {!o.done ? <div className="gd-busy">{o.kind === "help" ? "강의 노트에서 근거 찾는 중" : "반박 준비 중"}</div> : null}
        </div>
      ))}
      <div ref={endRef} />
    </>
  );
}

export default function Gldacon({ theme = "light" }) {
  const [data, setData] = useState(null);
  const [nav, setNav] = useState(readNav);
  const [bm, setBm] = useState(() => readJSON(BM_KEY, {}));
  const [hide, setHide] = useState(() => { try { return localStorage.getItem(HIDE_KEY) !== "0"; } catch { return true; } });
  const [open, setOpenState] = useState(() => ({ ...OPEN0, ...readJSON(OPEN_KEY, {}) }));
  const [notes, setNotes] = useState({});
  const [jbx, saveJbx] = useJbx();
  const [gen, setGen] = useState({ q: "", live: null, err: "" }); // 족보 ＋ 새 안 쓰는 중
  const [slot, setSlot] = useState(null); // 생각하기의 주제 · summary · help · fight 줄이 들어갈 고정 막대 자리
  const navRef = useRef(nav); navRef.current = nav;

  useEffect(() => {
    document.title = "글로벌 시대의 다문화콘텐츠 이해 — 토론 · 논술 대비";
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    Promise.all([import("../data/gldacon/topics.json"), import("../data/gldacon/recall.json"), import("../data/gldacon/jokbo.json")])
      .then(([a, b, c]) => setData({ ...a.default, recall: b.default.cards, jokbo: c.default.items }));
    const onPop = (e) => setNav(e.state?.nav || readNav());
    window.addEventListener("popstate", onPop);
    return () => { meta.remove(); window.removeEventListener("popstate", onPop); };
  }, []);

  // 노트가 있으면 새로고침 · 닫기 전에 한 번 묻는다(노트는 메모리에만 있다)
  useEffect(() => {
    const has = Object.values(notes).some((n) => n.bundles.length || n.outs.length);
    if (!has) return undefined;
    const f = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [notes]);

  const go = (patch, { push = true, top = true } = {}) => {
    const next = { ...navRef.current, ...patch };
    if (push) history.pushState({ nav: next }, "", navURL(next)); else history.replaceState({ nav: next }, "", navURL(next));
    setNav(next);
    if (top) requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };
  const onBm = (id) => setBm((b) => { const n = toggleBm(b, id); writeJSON(BM_KEY, n); return n; });
  const setOpen = (o) => { setOpenState(o); writeJSON(OPEN_KEY, o); };
  const toggleHide = (v) => { setHide(v); try { localStorage.setItem(HIDE_KEY, v ? "1" : "0"); } catch { /* 무시 */ } };

  const topics = data?.topics || [];
  const lectures = data?.lectures || [];
  const topic = topics.find((t) => t.id === nav.p) || topics[0];
  const idx = topic ? topics.indexOf(topic) : 0;
  const lecCount = useMemo(() => topics.reduce((m, t) => ({ ...m, [t.l]: (m[t.l] || 0) + 1 }), {}), [topics]);
  const filtered = nav.l ? topics.filter((t) => t.l === nav.l) : topics;
  const bmN = Object.keys(bm).filter((id) => id.startsWith("jb-") || topics.some((t) => t.bg.some((b) => b.id === id))).length;
  const items = data?.jokbo || [];
  const jq = items.find((x) => x.id === nav.q) || items[0];
  const goLearn = (f) => (f.topic ? openTopic(f.topic, f.bg >= 0 ? `${f.topic}-${f.bg}` : null) : go({ t: "learn", v: "glance", l: f.n }));
  const onPlus = async () => {
    if (!jq || gen.live != null) return;
    if (jbx[jq.id] && !confirm("이 문항의 D안을 새로 만들까요? 지금 D안은 바뀌어요.")) return;
    const corpus = buildCorpus({ notes, topics, bm, items, jbx });
    const qid = jq.id;
    setGen({ q: qid, live: "", err: "" });
    go({ a: "D" }, { push: false });
    try {
      const t = await askAI({ mode: "draft", jokbo: qid, corpus, avoid: jq.ans.map((x) => x.t) }, (txt) => setGen((g) => ({ ...g, live: txt })));
      saveJbx(qid, { text: t.trim(), at: Date.now(), n: corpus.length });
      setGen({ q: "", live: null, err: "" });
    } catch (e) {
      setGen({ q: qid, live: null, err: e.message });
      if (!jbx[qid]) go({ a: "A" }, { push: false });
    }
  };
  const openTopic = (id, para) => {
    go({ t: "learn", v: "topic", p: id }, { top: !para });
    if (para) { setOpen({ ...open, bg: true }); setTimeout(() => document.getElementById(`bg-${para}`)?.scrollIntoView({ block: "center" }), 120); }
  };

  return (
    <div className={`sc-root sc-${theme === "dark" ? "dark" : "light"}`}>
      <style>{SC_CSS + GD_CSS + JB_CSS}</style>
      <ToTop />
      <div className="sc-wrap">
        <div className="sc-head">
          <h1>
            글로벌 시대의 다문화콘텐츠 이해
            <span className="sc-subj">
              {SWITCH.filter((x) => x.slug !== "gldacon").map((x) => (
                <a key={x.slug} href={`/seirocco/${x.slug}`} title={`${x.title} 예상문제로`} aria-label={`${x.title}로 가기`}>{x.mark}</a>
              ))}
            </span>
          </h1>
          <p>글다콘 토론 · 논술 대비 · 주제 {topics.length || ""} · 배경 {topics.reduce((s, t) => s + t.bg.length, 0) || ""}단락 · 상기 카드 {data?.recall.length || ""}{data?.jokbo ? ` · 족보 ${data.jokbo.length}문항` : ""}</p>
          <span className="sc-ver" title="배포 버전 — 머지가 반영됐는지 볼 때">{BUILD}</span>
        </div>
        <div className="sc-bar">
          <div className="sc-seg gd-main" style={{ "--n": TABS.length }}>
            {TABS.map((x) => <button key={x.k} aria-pressed={nav.t === x.k} onClick={() => go({ t: x.k })}><span className="em">{x.e}</span>{x.t}{x.k === "review" && bmN ? <small>{bmN}개</small> : null}</button>)}
          </div>
          {nav.t === "learn" ? (
            <>
              <div className="sc-seg sub" style={{ "--n": 3 }}>
                {VIEWS.map((x) => <button key={x.k} aria-pressed={nav.v === x.k} onClick={() => go({ v: x.k })}>{x.t}<small>{x.s}</small></button>)}
              </div>
              {nav.v === "topic" && topic ? (
                <div className="gd-nav">
                  <button disabled={idx <= 0} aria-label="이전 주제" onClick={() => go({ p: topics[idx - 1].id })}>‹</button>
                  <TopicSelect topics={topics} lectures={lectures} value={topic.id} onChange={(id) => go({ p: id })} />
                  <button disabled={idx >= topics.length - 1} aria-label="다음 주제" onClick={() => go({ p: topics[idx + 1].id })}>›</button>
                </div>
              ) : null}
              {nav.v === "section" ? (
                <div className="sc-chips">
                  {SECTIONS.map((s) => <button key={s.k} className="sc-chip sm" aria-pressed={nav.s === s.k} onClick={() => go({ s: s.k })}>{s.e} {s.t.replace("입장별 의견과 논조", "입장 · 논조")}</button>)}
                </div>
              ) : null}
              {nav.v !== "topic" ? <LecChips lectures={lectures} value={nav.l} counts={lecCount} onChange={(l) => go({ l })} /> : null}
            </>
          ) : null}
          {nav.t === "recall" ? (
            <div className="sc-chips">
              <LecChips lectures={lectures} value={nav.l} counts={lecCount} onChange={(l) => go({ l, rs: 0 }, { top: true })} />
              <button className="sc-chip sm" aria-pressed={!!nav.rs} onClick={() => go({ rs: nav.rs ? 0 : (Date.now() % 99991) + 1 }, { push: false })}>🔀 섞기</button>
              <label className="sc-hide" title="답 가리기 — 카드마다 눌러서 보기">
                <input type="checkbox" checked={hide} onChange={(e) => toggleHide(e.target.checked)} />hide
              </label>
            </div>
          ) : null}
          {nav.t === "think" ? <div ref={setSlot} /> : null}
          {nav.t === "jokbo" && jq ? <JokboBar items={items} q={jq} a={nav.a} go={go} gen={!!jbx[jq.id] || gen.q === jq.id} busy={gen.live != null} onPlus={onPlus} /> : null}
        </div>

        {!data ? <div className="sc-card sc-note">불러오는 중…</div>
          : nav.t === "learn" && nav.v === "topic" ? <TopicView topic={topic} lectures={lectures} bm={bm} onBm={onBm} open={open} setOpen={setOpen} />
          : nav.t === "learn" && nav.v === "section" ? (
            filtered.filter((t) => count(t, nav.s)).map((t) => (
              <Fragment key={t.id}>
                <div className="gd-thd"><b>{t.e} {lecLabel(t.l)}{t.no ? ` · ${t.no}` : ""} · {t.t}</b><button className="gd-open" onClick={() => openTopic(t.id)}>주제로 ›</button></div>
                <div className="sc-card" style={{ marginTop: 6 }}><SectionBody k={nav.s} topic={t} bm={bm} onBm={onBm} full /></div>
              </Fragment>
            ))
          )
          : nav.t === "learn" ? <Glance topics={filtered} lectures={lectures} onOpen={(id) => openTopic(id)} />
          : nav.t === "recall" ? <Recall cards={data.recall} topics={topics} hide={hide} lec={nav.l} seed={nav.rs} />
          : nav.t === "review" ? <Review topics={topics} bm={bm} onBm={onBm} goTopic={openTopic} extra={<JokboReview items={items} jbx={jbx} bm={bm} onBm={onBm} go={go} M={M} />} />
          : nav.t === "jokbo" ? (jq ? <Jokbo q={jq} a={nav.a} topics={topics} bm={bm} onBm={onBm} go={go} goLearn={goLearn} M={M}
              gen={jbx[jq.id]} genLive={gen.q === jq.id ? gen.live : null} err={gen.q === jq.id ? gen.err : ""} /> : null)
          : <Think topics={topics} lectures={lectures} topicId={nav.p || topics[0].id} setTopic={(id) => go({ p: id }, { push: false, top: false })} notes={notes} setNotes={setNotes} slot={slot} />}
      </div>
    </div>
  );
}
