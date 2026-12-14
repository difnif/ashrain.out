// 「중독과 사회복지」 주관식 · 약술 대비 — /seirocco/addictbok (로그인 없이 · 링크를 아는 사람만 · noindex)
// 📖 학습하기: 강마다 문서 자료 + 녹취록에서 뽑은 단락 — 교수님이 풀어 말한 설명 · 사례가 먼저, 🔥 = 교수님이 오래 · 사례로 · 되풀이해 설명한 정도
// 🧠 주관식: 카드(가리기 · 알아요/다시 · 섞기 · 강별 · 🔥만)
// ✍️ 약술: 예상 문항마다 A(개념) · B(교수님 사례) · C(내 경험) 안 — 색 각주(문서 파랑 · 녹취 보라 · 강의 밖 주황) · 단락 책갈피,
//          C안의 「경험 자리」에 내 경험을 골라 넣기, 써 보기(핵심어 체크 · 분량 · 시간), ＋ 로 내 경험을 녹인 D안(Opus 5.5 — 선생님 요청 예외)
// 🧩 내 경험: 말하기 · 적기 · 붙여넣기 · 파일 — 주제 자동 추천, 어울리는 문항 연결(이 기기에만 저장)
// 🔖 돌아보기: 책갈피 · 내가 쓴 답안 · 다시 볼 카드
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { SWITCH } from "./subjects";
import { SC_CSS } from "./scStyle";
import { GD_CSS, M, ToTop, SR, askStream, readTextFile } from "./gdUi";
import { JB_CSS } from "./GldaconJokbo";
import { BUILD } from "./buildTag";
import { splitBundles } from "../lib/gldacon";
import {
  BM_KEY, EXP_KEY, DRAFT_KEY, KNOWN_KEY, SLOT_KEY, GEN_KEY, OPEN_KEY, KINDS, THEMES, QTYPES, lines,
  readJSON, writeJSON, toggle, heat, lecLabel, clock, a4, count, suggestThemes, rankExps, fitQuestions, keyHits,
  citeParts, citeOrder, slotParts, answerText, bmId, draftParts, tagSentences, partList, cardQueue,
  secGroups,
} from "../lib/addict";

const AD_CSS = `
.ab-ph { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; margin-bottom: 3px; }
.ab-ph b { font-size: 14.5px; }
.ab-heat { font-size: 12px; letter-spacing: -2px; }
.ab-ref { display: inline-block; font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; white-space: nowrap; }
.ab-ref.rec { color: #7c3aed; background: rgba(139,92,246,.14); } .ab-ref.doc { color: #2563eb; background: rgba(59,130,246,.14); }
.sc-dark .ab-ref.rec { color: #c4b5fd; } .sc-dark .ab-ref.doc { color: #93c5fd; }
.ab-kind { font-size: 11px; font-weight: 800; color: var(--mut); }
.ab-qs { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.ab-qs button { border: 1px solid var(--bd); background: var(--card); color: var(--pri); font: inherit; font-size: 12px; font-weight: 800; padding: 3px 9px; border-radius: 99px; cursor: pointer; }
.ab-lh { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; font-size: 12.5px; color: var(--mut); }
.ab-cr { background: rgba(139,92,246,.15); border-bottom: 2px solid rgba(139,92,246,.6); border-radius: 3px; padding: 0 1px; }
.gd-fn.r { background: #7c3aed; }
.ab-cb { background: rgba(20,184,166,.16); border-bottom: 2px solid rgba(20,184,166,.65); border-radius: 3px; padding: 0 1px; }
.gd-fn.t { background: #0d9488; }
.ab-ref.book { color: #0f766e; background: rgba(20,184,166,.15); } .sc-dark .ab-ref.book { color: #5eead4; }
.ab-type { display: inline-block; font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; background: var(--ink); color: var(--bg); margin-right: 4px; }
.ab-slot { display: block; margin: 6px 0; padding: 8px 10px; border-radius: 10px; border: 1.5px dashed rgba(34,197,94,.7); background: rgba(34,197,94,.09); text-indent: 0; }
.ab-slot .lb { display: block; font-size: 11.5px; font-weight: 800; color: #16a34a; margin-bottom: 2px; }
.sc-dark .ab-slot .lb { color: #86efac; }
.ab-slot select { margin-top: 6px; max-width: 100%; font: inherit; font-size: 13px; padding: 5px 8px; border-radius: 8px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); }
.ab-why { margin-top: 8px; font-size: 13px; color: var(--mut); background: var(--soft); border-radius: 8px; padding: 6px 9px; overflow-wrap: anywhere; }
.ab-keys { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.ab-keys span { font-size: 12px; font-weight: 800; padding: 3px 9px; border-radius: 99px; border: 1px solid var(--bd); color: var(--mut); }
.ab-keys span.on { color: #fff; background: var(--ok); border-color: var(--ok); }
.ab-themes { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.ab-themes button, .ab-themes span { border: 1px solid var(--bd); background: transparent; color: var(--mut); font: inherit; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 99px; cursor: pointer; }
.ab-themes span { cursor: default; }
.ab-themes button[aria-pressed="true"], .ab-themes span.on { background: rgba(34,197,94,.14); color: #15803d; border-color: rgba(34,197,94,.6); }
.sc-dark .ab-themes button[aria-pressed="true"], .sc-dark .ab-themes span.on { color: #86efac; }
.ab-mode { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
.ab-mode button { border: 1px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-weight: 800; font-size: 13.5px; padding: 7px 0; border-radius: 10px; cursor: pointer; }
.ab-mode button[aria-pressed="true"] { background: var(--pri); color: #fff; border-color: var(--pri); }
.ab-mode button[aria-pressed="false"] { color: var(--mut); }
.ab-write textarea { width: 100%; box-sizing: border-box; min-height: 320px; font: inherit; font-size: 15px; line-height: 1.8; padding: 10px 12px; border-radius: 12px;
  border: 1.5px solid var(--bd); background: var(--bg); color: var(--ink); resize: vertical; }
.ab-meter { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 8px; font-size: 13px; color: var(--mut); }
.ab-meter b { color: var(--ink); font-variant-numeric: tabular-nums; }
.ab-bar { flex: 1 1 120px; height: 6px; border-radius: 99px; background: var(--soft); overflow: hidden; min-width: 80px; }
.ab-bar i { display: block; height: 100%; background: var(--ok); border-radius: 99px; transition: width .2s; }
.ab-tm { border: 1px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-size: 12.5px; font-weight: 800; padding: 4px 10px; border-radius: 99px; cursor: pointer; font-variant-numeric: tabular-nums; }
.ab-tm.on { background: var(--ng); color: #fff; border-color: var(--ng); }
.ab-ins { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; margin-top: 8px; }
.ab-ins select { min-width: 0; font: inherit; font-size: 13px; padding: 7px 8px; border-radius: 10px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); }
.ab-ins button { border: 0; background: var(--soft); color: var(--ink); font: inherit; font-weight: 800; font-size: 13px; padding: 7px 11px; border-radius: 10px; cursor: pointer; }
.ab-exp { background: var(--card); border: 1px solid var(--bd); border-left: 4px solid #22c55e; border-radius: 12px; padding: 10px 12px; margin-top: 10px; }
.ab-exp .tx { font-size: 14.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
.ab-exp textarea { width: 100%; box-sizing: border-box; min-height: 110px; font: inherit; font-size: 14.5px; padding: 8px 10px; border-radius: 10px; border: 1.5px solid var(--bd); background: var(--bg); color: var(--ink); }
.ab-exp .hd { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--mut); font-weight: 800; }
.ab-exp .hd .ops { margin-left: auto; display: inline-flex; gap: 2px; }
.ab-exp .hd .ops button { width: 30px; height: 30px; border: 0; background: transparent; border-radius: 8px; cursor: pointer; font-size: 14px; }
.ab-fit { margin-top: 8px; font-size: 12.5px; color: var(--mut); }
.ab-prompts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ab-prompts button { border: 1px dashed var(--bd); background: transparent; color: var(--ink); font: inherit; font-size: 12.5px; padding: 5px 10px; border-radius: 99px; cursor: pointer; }
.ab-note { font-size: 12.5px; color: var(--mut); margin-top: 6px; overflow-wrap: anywhere; }
.ab-card .front { font-size: 15.5px; font-weight: 700; overflow-wrap: anywhere; line-height: 1.55; }
.ab-card .back { margin-top: 10px; font-size: 14.5px; overflow-wrap: anywhere; line-height: 1.65; border-top: 1px dashed var(--bd); padding-top: 9px; }
.ab-card .ops { display: flex; gap: 6px; margin-top: 10px; }
.ab-card .ops button { flex: 1; border: 1px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-weight: 800; font-size: 13px; padding: 7px 0; border-radius: 10px; cursor: pointer; }
.ab-card .ops button.ok[aria-pressed="true"] { background: var(--ok); color: #fff; border-color: var(--ok); }
.ab-card .ops button.ag[aria-pressed="true"] { background: var(--warm); color: #fff; border-color: var(--warm); }
.ab-prog { font-size: 12.5px; color: var(--mut); margin-top: 8px; }
.ab-lh .ab-ref { white-space: normal; max-width: 100%; overflow-wrap: anywhere; line-height: 1.45; }
.ab-mini { position: fixed; left: 0; right: 0; z-index: 4; background: var(--bg); border-bottom: 1px solid var(--bd);
  box-shadow: 0 4px 10px -8px rgba(0,0,0,.35); animation: ab-in .16s ease-out; }
@keyframes ab-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.ab-mini > div { max-width: 760px; margin: 0 auto; padding: 6px 16px; display: flex; align-items: center; gap: 4px; }
.ab-mini button { flex: none; height: 30px; min-width: 30px; border: 1.5px solid var(--bd); background: var(--card); color: var(--ink);
  border-radius: 9px; font-size: 15px; padding: 0 6px; cursor: pointer; }
.ab-mini button[aria-pressed="true"] { background: var(--pri); border-color: var(--pri); color: #fff; }
.ab-mini .n { font-size: 11.5px; font-weight: 800; color: var(--mut); margin-left: 4px; white-space: nowrap; }
.ab-mini .q { font-size: 12px; font-weight: 800; color: var(--ink); margin-right: 4px; white-space: nowrap; }
.ab-mini .sc-hide { margin-left: auto; padding-left: 4px; }
@media (max-width: 359px) { .ab-mini > div { padding: 6px 10px; gap: 3px; } .ab-mini button { height: 28px; min-width: 28px; font-size: 14px; padding: 0 4px; } }
.ab-toc { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.ab-toc button { border: 1px solid var(--line); background: var(--card); color: var(--ink); border-radius: 999px; padding: 5px 10px; font-size: 12.5px; font-weight: 700; cursor: pointer; word-break: keep-all; }
.ab-toc button small { color: #7c3aed; font-weight: 800; }
.gd-p.ab-k-case, .gd-p.ab-k-talk, .gd-p.ab-k-star { border-left: 3px solid #8b5cf6; padding-left: 9px; }
.gd-p.ab-k-book { border-left: 3px solid #0d9488; padding-left: 9px; }
.ab-wait { text-align: center; color: var(--mut); padding: 30px 12px; line-height: 1.7; }
.ab-wait big { display: block; font-size: 32px; }
`;

const TABS = [
  { k: "learn", e: "📖", t: "학습하기" }, { k: "card", e: "🧠", t: "주관식" }, { k: "essay", e: "✍️", t: "예상문항" },
  { k: "exp", e: "🧩", t: "내 경험" }, { k: "review", e: "🔖", t: "돌아보기" },
];
const VIEWS = [{ k: "lec", t: "강별" }, { k: "hot", t: "🔥 중요" }, { k: "case", t: "🗂 사례" }];
const NAV0 = { t: "learn", v: "lec", n: 0, q: "", a: "A", m: "ans", c: 0, h: 0, g: 0, sd: 0 };
const ANS_T = { A: "개념", B: "교수님 사례", C: "내 경험", D: "＋ 새 안" };
const PROMPTS = [
  "무언가를 끊거나 줄여 보려다 다시 돌아간 적이 있다",
  "스마트폰 · 게임 · SNS를 생각보다 오래 붙잡고 있었던 날",
  "가족이나 친구가 무언가에 빠져 있던 모습을 본 적",
  "실습 · 봉사 · 아르바이트에서 만난 사람의 이야기",
  "누군가의 변화를 기다리거나 도와 본 경험",
  "스트레스를 풀려고 반복하게 되는 나만의 습관",
];

function readNav() {
  const q = new URLSearchParams(location.search), n = { ...NAV0 };
  for (const k of Object.keys(NAV0)) if (q.has(k)) n[k] = typeof NAV0[k] === "number" ? Number(q.get(k)) || 0 : q.get(k);
  if (!TABS.some((x) => x.k === n.t)) n.t = "learn";
  if (!VIEWS.some((x) => x.k === n.v)) n.v = "lec";
  if (!["A", "B", "C", "D"].includes(n.a)) n.a = "A";
  if (!["ans", "write"].includes(n.m)) n.m = "ans";
  return n;
}
function navURL(n) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(n)) if (v !== NAV0[k] && v !== "" && v !== 0) q.set(k, String(v));
  const s = q.toString();
  return location.pathname + (s ? `?${s}` : "");
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const Ref = ({ r }) => (r?.rec ? <span className="ab-ref rec" title="녹취록 시간">🎙 {r.rec}</span> : r?.book ? <span className="ab-ref book" title="책 · 토론">📚 {r.book}</span> : r?.doc ? <span className="ab-ref doc" title="문서 자료">📄 {r.doc}</span> : null);
const Wait = ({ what }) => (
  <div className="sc-card ab-wait"><big>🎙</big>{what}는 문서 자료와 녹취록을 받으면 채워져요.<br />교수님이 풀어 말하고 사례를 든 부분부터 정리할게요.</div>
);

// ── 📖 학습하기 ──
function Part({ p, bm, onBm, qById, goQ, showLec, showKind }) {
  const kind = KINDS.find((k) => k.k === p.k);
  return (
    <div className={`gd-p ab-k-${p.k}`} id={`p-${p.id}`}>
      <div className="tx">
        <div className="ab-ph">
          {showLec ? <span className="gd-lec">{lecLabel(p.n)}</span> : null}
          {p.heat ? <span className="ab-heat" title="교수님이 강조한 정도">{heat(p.heat)}</span> : null}
          <b><M text={p.h} /></b>
          <Ref r={p.ref} />
          {showLec || (showKind && p.k !== "concept") ? <span className="ab-kind">{kind?.e} {kind?.t}</span> : null}
        </div>
        <M text={p.x} />
        {p.qs?.length ? (
          <div className="ab-qs">{p.qs.filter((id) => qById[id]).map((id) => <button key={id} onClick={() => goQ(id)}>✍️ {(QTYPES[qById[id].type] || QTYPES.essay).t} {qById[id].no} · {qById[id].t}</button>)}</div>
        ) : null}
      </div>
      <button type="button" className="gd-bm" aria-pressed={!!bm[p.id]} aria-label={bm[p.id] ? "책갈피 빼기" : "책갈피"} onClick={() => onBm(p.id)}>🔖</button>
    </div>
  );
}
function Learn({ lectures, nav, bm, onBm, qById, goQ, open, setOpen }) {
  if (!lectures.length) return <Wait what="학습하기" />;
  if (nav.v !== "lec") {
    const list = partList(lectures, nav.v);
    return (
      <div className="sc-card">
        <div className="ab-note">{nav.v === "hot" ? "🔥 두 개 이상 — 교수님이 오래 풀어 말하거나 사례 · 강조를 겹쳐 쓴 부분, 뜨거운 순" : "교수님이 사례 · 경험담으로 설명한 부분만 강 순서대로"} · {list.length}개</div>
        {list.map((p) => <Part key={p.id} p={p} bm={bm} onBm={onBm} qById={qById} goQ={goQ} showLec />)}
      </div>
    );
  }
  const L = lectures.find((x) => x.n === nav.n) || lectures[0];
  const secs = secGroups(L);
  return (
    <>
      <div className="sc-card">
        <span className="sc-num">{lecLabel(L.n)}</span>
        <div className="gd-tt">{L.t}</div>
        <div className="ab-lh">
          {L.src?.rec ? <span className="ab-ref rec">🎙 {L.src.rec}</span> : null}
          {L.src?.doc ? <span className="ab-ref doc">📄 {L.src.doc}</span> : null}
          {L.src?.book ? <span className="ab-ref book">📚 {L.src.book}</span> : null}
        </div>
        {L.gist ? <div className="gd-q"><M text={L.gist} /></div> : null}
        {!L.src?.rec ? <div className="ab-note">🎙 녹취록이 들어오면 교수님이 풀어 말한 설명 · 사례가 🔥와 함께 추가돼요.</div> : null}
        {secs.length > 1 ? (
          <div className="ab-toc" aria-label="주제로 바로 가기">
            {secs.map((g, i) => <button key={g.sec} onClick={() => { setOpen({ ...open, [`${L.n}:${g.sec}`]: true }); setTimeout(() => document.getElementById(`sec-${L.n}-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); }}>{g.sec}{g.rec ? <small> 🎙{g.rec}</small> : null}</button>)}
          </div>
        ) : null}
      </div>
      {secs.map((g, i) => {
        const key = `${L.n}:${g.sec}`, on = open[key] !== false;
        return (
          <div className="gd-sec" key={g.sec} id={`sec-${L.n}-${i}`}>
            <button className="gd-sech" aria-expanded={on} onClick={() => setOpen({ ...open, [key]: !on })}>{g.sec} <small>{g.parts.length}{g.rec ? ` · 🎙 교수님 ${g.rec}` : ""}{g.hot ? ` · 🔥${g.hot}` : ""}</small><i>›</i></button>
            {on ? <div className="gd-secb">{g.parts.map((p) => <Part key={p.id} p={{ ...p, n: L.n }} bm={bm} onBm={onBm} qById={qById} goQ={goQ} showKind />)}</div> : null}
          </div>
        );
      })}
    </>
  );
}

// ── 작은 고정 줄 — 실천론 · 의사복 · 장복과 같은 방식 ──
// 조작 카드가 위 고정 막대(.sc-bar) 밑으로 가려지면 막대 바로 아래에 아이콘만 있는 얇은 줄을 띄운다(흐름 밖 — 화면이 밀리지 않음).
const MINI_H = 44;
const barBottom = () => Math.max(0, document.querySelector(".sc-bar")?.getBoundingClientRect().bottom || 0);
function useMini(ref) {
  const [top, setTop] = useState(null);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return setTop(null);
      const t = barBottom();
      setTop(el.getBoundingClientRect().bottom <= t + MINI_H ? Math.round(t) : null);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(on) : null;
    const bar = document.querySelector(".sc-bar");
    if (ro && bar) ro.observe(bar);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); ro?.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [ref]);
  return top;
}
const MiniBar = ({ top, label, children }) => (top === null ? null : (
  <div className="ab-mini" style={{ top }} role="toolbar" aria-label={label}><div>{children}</div></div>
));

// ── 🧠 주관식 ──
function Cards({ cards, nav, go, known, setKnown, hide, setHide }) {
  const [shown, setShown] = useState({});
  const ref = useRef(null);
  const mini = useMini(ref);
  if (!cards.length) return <Wait what="주관식 카드" />;
  const list = cardQueue(cards, { n: nav.c, hot: !!nav.h, again: !!nav.g, known, seed: nav.sd });
  const ok = list.filter((c) => known[c.id] === 1).length;
  const F = [
    { e: "🔥", t: "중요만", on: !!nav.h, f: () => go({ h: nav.h ? 0 : 1 }, { push: false }) },
    { e: "↺", t: "아직만", on: !!nav.g, f: () => go({ g: nav.g ? 0 : 1 }, { push: false }) },
    { e: "🔀", t: "섞기", on: !!nav.sd, f: () => go({ sd: nav.sd ? 0 : (Date.now() % 9973) + 1 }, { push: false }) },
  ];
  const hideBox = (
    <label className="sc-hide" title="답 가리기 — 앞면만 보고 떠올린 뒤 카드마다 눌러서 보기">
      <input type="checkbox" checked={hide} onChange={(e) => { setHide(e.target.checked); setShown({}); }} />hide
    </label>
  );
  return (
    <>
      <MiniBar top={mini} label="카드 거르기">
        {F.map((x) => <button key={x.t} aria-pressed={x.on} title={x.t} aria-label={x.t} onClick={x.f}>{x.e}</button>)}
        <span className="n">{ok}/{list.length}</span>
        {hideBox}
      </MiniBar>
      <div className="sc-card" style={{ padding: "10px 12px" }} ref={ref}>
        <div className="sc-chips">
          {hideBox}
          {F.map((x) => <button key={x.t} className="sc-chip sm" aria-pressed={x.on} onClick={x.f}>{x.e} {x.t}</button>)}
        </div>
        <div className="ab-prog" style={{ margin: "8px 0 0" }}>{list.length}장 · 알아요 {ok}장{list.length ? ` (${Math.round((ok / list.length) * 100)}%)` : ""}</div>
      </div>
      {list.map((c, i) => {
        const open = !hide || shown[c.id];
        return (
          <div key={c.id} className="sc-card ab-card" style={{ marginTop: 10 }}>
            <div className="ab-ph"><span className="gd-lec">{lecLabel(c.n)}</span>{c.heat ? <span className="ab-heat">{heat(c.heat)}</span> : null}<span className="ab-kind">{i + 1}/{list.length}</span><Ref r={c.ref} /></div>
            <div className="front"><M text={c.front} /></div>
            {open ? <div className="back"><M text={c.back} /></div>
              : <button className="sc-btn ghost" style={{ marginTop: 10, width: "100%" }} onClick={() => setShown({ ...shown, [c.id]: 1 })}>답 보기</button>}
            <div className="ops">
              <button className="ok" aria-pressed={known[c.id] === 1} onClick={() => setKnown(c.id, 1)}>✓ 알아요</button>
              <button className="ag" aria-pressed={known[c.id] === 2} onClick={() => setKnown(c.id, 2)}>↺ 다시</button>
            </div>
          </div>
        );
      })}
      {!list.length ? <div className="sc-card gd-empty" style={{ marginTop: 10 }}><big>🎉</big>조건에 맞는 카드가 없어요</div> : null}
    </>
  );
}

// ── ✍️ 약술 ──
function FnBody({ f, goPart, lectures }) {
  if (!f) return null;
  if (f.k === "ext") return (
    <><b>📙 강의 밖 근거 · {f.src}</b>{f.note}
      <div className="acts">{f.url ? <a href={f.url} target="_blank" rel="noreferrer">🔗 출처 열기</a> : null}<a href={`https://www.google.com/search?q=${encodeURIComponent(f.q || f.src)}`} target="_blank" rel="noreferrer">🔎 검색</a></div></>
  );
  const L = lectures.find((x) => x.n === f.n);
  return (
    <><b>{FN_T[f.k]} · {lecLabel(f.n)}{L ? ` ${L.t}` : ""}{f.at ? ` · ${f.at}` : ""}</b>{f.note}
      {f.part ? <div className="acts"><button onClick={() => goPart(f.n, f.part)}>📖 학습하기에서 보기</button></div> : null}</>
  );
}
const CLS = { doc: ["gd-cl", ""], rec: ["ab-cr", "r"], book: ["ab-cb", "t"], ext: ["gd-ce", "e"] };
const FN_T = { rec: "🎙 녹취 — 교수님 말", book: "📚 책 · 토론", doc: "📄 문서 자료" };
function AnsPara({ text, q, num, pid, bm, onBm, goPart, lectures, M: Mx, slotUI }) {
  const [open, setOpen] = useState(null);
  const fns = q.fn || {};
  return (
    <div className="gd-jrow" id={`jp-${pid}`}>
      <div>
        <p className="gd-jp">
          {slotParts(text).map((s, si) => (s.k === "slot" ? <Fragment key={`s${si}`}>{slotUI}</Fragment> : citeParts(s.x).map((p, i) => {
            if (p.k === "t") return <Mx key={`${si}-${i}`} text={p.x} />;
            const f = fns[p.f], [hl, fc] = CLS[f?.k] || CLS.ext;
            return (
              <Fragment key={`${si}-${i}`}>
                <span className={hl}><Mx text={p.x} /></span>
                <button type="button" className={`gd-fn ${fc}`} aria-expanded={open === p.f} aria-label={`각주 ${num[p.f]}`} onClick={() => setOpen(open === p.f ? null : p.f)}>{num[p.f]}</button>
              </Fragment>
            );
          })))}
        </p>
        {open && fns[open] ? <div className="gd-pop"><FnBody f={fns[open]} goPart={goPart} lectures={lectures} /></div> : null}
      </div>
      <button type="button" className="gd-bm" aria-pressed={!!bm[pid]} aria-label={bm[pid] ? "책갈피 빼기" : "책갈피"} onClick={() => onBm(pid)}>🔖</button>
    </div>
  );
}
function GenAnswer({ q, gen, live, bm, onBm, goLec }) {
  if (live != null) return <><div className="gd-atitle">D안 · 내 경험을 녹여 쓰는 중…</div><div className="gd-gen" style={{ marginTop: 8 }}>{live}</div><div className="gd-busy">쓰는 중</div></>;
  const d = draftParts(gen.text);
  const chars = count(d.paras.join("").replace(/\s*\[(?:\d{1,2}강|녹취|책|문서|경험|보충)\]/gu, ""));
  const cls = { lec: "gd-cl", doc: "gd-cl", rec: "ab-cr", book: "ab-cb", exp: "gd-cc", sup: "gd-ce" };
  return (
    <>
      <div className="gd-atitle">D안 · {d.title || "내 경험을 녹인 안"}</div>
      <div className="gd-ameta">{chars.toLocaleString()}자 · 손글씨 A4 약 {a4(chars)}쪽 · AI 작성(사실 확인 필요)</div>
      <div style={{ marginTop: 6 }}>
        {d.paras.map((p, i) => {
          const pid = bmId(q.id, "D", i);
          return (
            <div key={`${gen.at}-${i}`} className="gd-jrow" id={`jp-${pid}`}>
              <p className="gd-jp">{tagSentences(p).map((s, j) => {
                if (!s.tags.length) return <M key={j} text={s.x} />;
                const t = s.tags[0];
                return (
                  <Fragment key={j}>
                    <span className={cls[t.k]}><M text={s.x} /></span>
                    {s.tags.map((g, k) => (g.k === "lec" ? <button key={k} type="button" className="gd-fn" onClick={() => goLec(g.n)}>{g.n}강</button>
                      : <span key={k} className={`gd-fn ${{ rec: "r", book: "t", exp: "c", doc: "" }[g.k] ?? "e"}`} style={{ cursor: "default" }}>{{ rec: "녹취", book: "책", exp: "경험", doc: "문서", sup: "보충" }[g.k]}</span>))}
                  </Fragment>
                );
              })}</p>
              <button type="button" className="gd-bm" aria-pressed={!!bm[pid]} aria-label="책갈피" onClick={() => onBm(pid)}>🔖</button>
            </div>
          );
        })}
      </div>
    </>
  );
}
function Essay({ q, nav, go, lectures, bm, onBm, exps, slot, setSlot, draft, setDraft, gen, genLive, genErr, goPart }) {
  const [tick, setTick] = useState(null); // 타이머 시작 시각
  const [now, setNow] = useState(Date.now());
  const [pick, setPick] = useState("");
  const taRef = useRef(null);
  const headRef = useRef(null);
  const mini = useMini(headRef);
  useEffect(() => { if (tick == null) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [tick]);
  useEffect(() => { setTick(null); setPick(""); }, [q.id]);
  const ranked = rankExps(exps, q);
  const chosen = exps.find((e) => e.id === slot[q.id]);
  const ans = q.ans.find((x) => x.k === nav.a);
  const order = useMemo(() => (ans ? citeOrder(ans.p) : []), [ans]);
  const num = useMemo(() => Object.fromEntries(order.map((k, i) => [k, i + 1])), [order]);
  const goLec = (n) => go({ t: "learn", v: "lec", n });
  const mine = draft[q.id]?.text || "";
  const hits = keyHits(mine, q.keys);
  const used = tick != null ? Math.floor((now - tick) / 1000) : 0;
  const slotUI = (
    <span className="ab-slot">
      <span className="lb">{chosen ? "🧩 내 경험" : "🧩 경험 자리 — 예시"}</span>
      {chosen ? chosen.text : <M text={q.example || "(여기에 내 경험을 넣어요)"} />}
      <br />
      <select value={chosen?.id || ""} onChange={(e) => (e.target.value === "+" ? go({ t: "exp" }) : setSlot(q.id, e.target.value || null))} aria-label="경험 자리에 넣을 내 경험">
        <option value="">예시 경험 쓰기</option>
        {ranked.map((e) => <option key={e.id} value={e.id}>{e.fit ? "★ " : ""}{e.text.slice(0, 34)}{e.text.length > 34 ? "…" : ""}</option>)}
        <option value="+">＋ 내 경험 쓰러 가기</option>
      </select>
    </span>
  );
  const insert = () => {
    const e = exps.find((x) => x.id === pick);
    if (!e) return;
    const ta = taRef.current, at = ta ? ta.selectionStart : mine.length;
    const text = mine.slice(0, at) + (at && !/\s$/.test(mine.slice(0, at)) ? " " : "") + e.text + mine.slice(at);
    setDraft(q.id, text);
  };
  const chars = count(mine);
  const QT = QTYPES[q.type] || QTYPES.essay;
  const amount = QT.unit === "줄" ? lines(mine) : chars;
  const over = QT.unit === "줄" && amount > QT.goal;

  return (
    <>
      <MiniBar top={mini} label="보기 바꾸기">
        <span className="q"><span className="ab-type">{QT.t}</span>{q.no}번</span>
        <button aria-pressed={nav.m === "ans"} title="모범 답안" aria-label="모범 답안" onClick={() => go({ m: "ans" }, { push: false, top: false })}>📗</button>
        <button aria-pressed={nav.m === "write"} title="써 보기" aria-label="써 보기" onClick={() => go({ m: "write" }, { push: false, top: false })}>✏️</button>
        {nav.m === "write" ? <span className="n">{chars}자 · 핵심어 {hits.filter((h) => h.hit).length}/{hits.length}</span> : null}
      </MiniBar>
      <div className="sc-card" ref={headRef}>
        <span className="sc-num"><span className="ab-type">{QT.t}</span>{q.no}번{q.heat ? ` · ${heat(q.heat)}` : ""}</span>
        <div className="gd-jq">{q.t}</div>
        <div className="gd-q" style={{ marginTop: 6 }}><M text={q.q} /></div>
        {q.why ? <div className="ab-why">🎯 출제 근거 — <M text={q.why} /></div> : null}
        {q.keys?.length ? <div className="ab-keys" aria-label="핵심어">{(nav.m === "write" ? hits : q.keys.map((k) => ({ k: k[0], hit: false }))).map((h) => <span key={h.k} className={h.hit ? "on" : ""}>{h.hit ? "✓ " : ""}{h.k}</span>)}</div> : null}
        {q.themes?.length ? <div className="ab-themes">{q.themes.map((k) => <span key={k} className="on">🧩 {THEMES.find((t) => t.k === k)?.t}</span>)}</div> : null}
        <div className="ab-mode" role="group" aria-label="보기">
          <button aria-pressed={nav.m === "ans"} onClick={() => go({ m: "ans" }, { push: false, top: false })}>📗 모범 답안</button>
          <button aria-pressed={nav.m === "write"} onClick={() => go({ m: "write" }, { push: false, top: false })}>✏️ 써 보기{mine ? ` · ${chars}자` : ""}</button>
        </div>
      </div>
      {genErr ? <div className="gd-err">⚠ {genErr}</div> : null}

      {nav.m === "write" ? (
        <div className="sc-card ab-write" style={{ marginTop: 10 }}>
          <textarea ref={taRef} value={mine} style={q.type === "essay" ? null : { minHeight: q.type === "bonus" ? 150 : 200 }} placeholder={`${QT.hint}\n(이 기기에만 저장돼요)`} onChange={(e) => setDraft(q.id, e.target.value)} />
          <div className="ab-meter">
            {QT.unit === "줄" ? <span style={over ? { color: "var(--ng)" } : null}>약 <b>{amount}</b>줄 / {QT.goal}줄 · {chars}자</span>
              : <span><b>{chars.toLocaleString()}</b>자{q.type === "essay" ? <> · A4 약 <b>{a4(chars)}</b>쪽</> : null}</span>}
            <span className="ab-bar" title={`${QT.t} 기준 ${QT.goal}${QT.unit}`}><i style={{ width: `${Math.min(100, (amount / QT.goal) * 100)}%`, background: over ? "var(--ng)" : undefined }} /></span>
            <span>핵심어 <b>{hits.filter((h) => h.hit).length}/{hits.length}</b></span>
            <button className={`ab-tm${tick != null ? " on" : ""}`} onClick={() => { if (tick == null) { setTick(Date.now()); setNow(Date.now()); } else setTick(null); }}>⏱ {tick != null ? clock(used) : "시간 재기"}</button>
          </div>
          <div className="ab-ins">
            <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="넣을 내 경험">
              <option value="">🧩 커서 자리에 내 경험 넣기…</option>
              {ranked.map((e) => <option key={e.id} value={e.id}>{e.fit ? "★ " : ""}{e.text.slice(0, 40)}</option>)}
            </select>
            <button disabled={!pick} onClick={insert}>넣기</button>
          </div>
          {!exps.length ? <div className="ab-note">아직 모아 둔 경험이 없어요 — 🧩 내 경험 탭에서 말하거나 적어 두면 여기서 바로 넣을 수 있어요.</div> : null}
          <div className="ab-note">✓ 핵심어는 띄어쓰기와 상관없이 글에 들어 있으면 켜져요. 모범 답안은 위 「📗 모범 답안」에서 A · B · C 를 비교해 보세요.</div>
        </div>
      ) : nav.a === "D" ? (
        <div className="sc-card" id="ab-ans" style={{ marginTop: 10, scrollMarginTop: 8 }}>
          {gen || genLive != null ? <GenAnswer q={q} gen={gen} live={genLive} bm={bm} onBm={onBm} goLec={goLec} />
            : <div className="sc-note">＋ 를 누르면 고른 내 경험과 써 둔 답안을 바탕으로 D안을 만들어요.</div>}
        </div>
      ) : ans ? (
        <div className="sc-card" id="ab-ans" style={{ marginTop: 10, scrollMarginTop: 8 }}>
          <div className="gd-atitle">{ans.k}안 · {ans.t}</div>
          <div className="gd-ameta">{(() => { const t = answerText(ans.p, chosen?.text || q.example), c = count(t); return q.type === "bonus" ? `약 ${lines(t)}줄 · ${c}자` : `${c.toLocaleString()}자${q.type === "essay" ? ` · 손글씨 A4 약 ${a4(c)}쪽` : ""}`; })()} · 각주 {order.length}개</div>
          <div className="gd-leg"><span><i className="ab-cr">보라</i> 녹취(교수님 말)</span><span><i className="ab-cb">청록</i> 책 · 토론</span><span><i className="gd-cl">파랑</i> 문서 자료</span><span><i className="gd-ce">주황</i> 강의 밖</span>{ans.p.some((p) => p.includes("{{경험}}")) ? <span><i className="gd-cc">초록</i> 경험 자리</span> : null}</div>
          <div style={{ marginTop: 6 }}>
            {ans.p.map((p, i) => <AnsPara key={`${q.id}-${ans.k}-${i}`} text={p} q={q} num={num} pid={bmId(q.id, ans.k, i)} bm={bm} onBm={onBm} goPart={goPart} lectures={lectures} M={M} slotUI={slotUI} />)}
          </div>
          {order.length ? (
            <div className="gd-fns"><h5>각주</h5><ol>{order.map((k) => {
              const f = q.fn[k];
              if (!f) return null;
              const fc = (CLS[f.k] || CLS.ext)[1];
              return (
                <li key={k}><span className={`gd-fn ${fc}`} style={{ cursor: "default" }}>{num[k]}</span>{" "}
                  {f.k === "ext" ? <><a href={f.url || `https://www.google.com/search?q=${encodeURIComponent(f.q || f.src)}`} target="_blank" rel="noreferrer">{f.src}</a> — {f.note}</>
                    : <><button className="lk" onClick={() => (f.part ? goPart(f.n, f.part) : goLec(f.n))}>{FN_T[f.k]?.split(" — ")[0]} · {lecLabel(f.n)}{f.at ? ` · ${f.at}` : ""}</button> — {f.note}</>}
                </li>
              );
            })}</ol></div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
function EssayBar({ qs, q, nav, go, hasGen, busy, onPlus }) {
  const i = qs.findIndex((x) => x.id === q.id);
  // ＋ D안(AI, 1,000~1,400자 약술)은 약술 문항에만 — 주관식 · 5줄은 A · B(C) 두 안으로 충분
  const keys = [...q.ans.map((x) => x.k), ...(hasGen && q.type === "essay" ? ["D"] : [])];
  const pickAns = (k) => {
    go({ a: k, m: "ans" }, { push: false, top: false });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById("ab-ans");
      if (!el) return;
      const y = el.getBoundingClientRect().top + scrollY - barBottom() - MINI_H - 6; // 작은 고정 줄 높이까지 비워 둔다
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }));
  };
  const lab = (k) => (q.type === "short" ? { A: "핵심 답", B: "근거 · 사례" }[k] : q.type === "bonus" ? { A: "개념", C: "내 경험" }[k] : ANS_T[k]) || ANS_T[k];
  return (
    <>
      <div className="gd-jsel">
        <button disabled={i <= 0} aria-label="이전 문항" onClick={() => go({ q: qs[i - 1].id, a: "A" })}>‹</button>
        <select value={q.id} onChange={(e) => go({ q: e.target.value, a: "A" })} aria-label="문항 고르기">
          {Object.entries(QTYPES).map(([k, v]) => {
            const list = qs.filter((x) => (x.type || "essay") === k);
            return list.length ? <optgroup key={k} label={`${v.t} ${list.length}`}>{list.map((x) => <option key={x.id} value={x.id}>{x.no}. {x.heat >= 3 ? "🔥 " : ""}{x.t}</option>)}</optgroup> : null;
          })}
        </select>
        <button disabled={i >= qs.length - 1} aria-label="다음 문항" onClick={() => go({ q: qs[i + 1].id, a: "A" })}>›</button>
      </div>
      {nav.m === "ans" ? (
        <div className="gd-ans" role="group" aria-label="답안 고르기">
          {keys.map((k) => <button key={k} aria-pressed={nav.a === k} title={lab(k)} onClick={() => pickAns(k)}>{k}<small style={{ fontWeight: 700, fontSize: 10.5, marginLeft: 3 }}>{lab(k)}</small></button>)}
          {q.type !== "essay" ? null : <button className="plus" disabled={busy} aria-label="내 경험으로 새 안 만들기" title="내 경험 · 써 둔 답안으로 D안 만들기" onClick={onPlus}>＋</button>}
        </div>
      ) : null}
    </>
  );
}

// ── 🧩 내 경험 ──
function Exps({ exps, setExps, qs, goQwith }) {
  const [text, setText] = useState("");
  const [rec, setRec] = useState(false);
  const [live, setLive] = useState("");
  const [up, setUp] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState("");
  const recRef = useRef(null), liveRef = useRef(""); liveRef.current = live;
  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* 무시 */ } }, []);
  const add = (list) => {
    const items = list.map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean).map((t) => ({ id: uid(), text: t, tags: suggestThemes(t), at: Date.now() }));
    if (items.length) setExps([...items.reverse(), ...exps]);
  };
  const startRec = () => {
    if (!SR) return;
    const r = new SR();
    r.lang = "ko-KR"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => { let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; setLive(s); };
    r.onerror = (e) => { if (e.error === "not-allowed") setErr("마이크 권한이 없어요 — 브라우저 설정에서 허용해 주세요"); };
    r.onend = () => { const s = liveRef.current.trim(); if (s) setText((t) => (t ? `${t} ${s}` : s)); setLive(""); setRec(false); recRef.current = null; };
    recRef.current = r; setErr(""); setLive("");
    try { r.start(); setRec(true); } catch { setRec(false); }
  };
  const upList = up ? splitBundles(up.text, 900, 40) : [];
  const onFile = async (file) => {
    if (!file) return;
    if (file.size > 3e6) { setUp((u) => ({ ...(u || { text: "" }), msg: "3MB 이하 파일만 넣을 수 있어요" })); return; }
    try { const t = await readTextFile(file); setUp({ text: t, msg: `「${file.name}」을 읽었어요 — 단락마다 경험 하나가 돼요` }); }
    catch (e) { setUp((u) => ({ ...(u || { text: "" }), msg: e.message })); }
  };
  const put = (id, patch) => setExps(exps.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  return (
    <>
      <div className="sc-card">
        <b>🧩 시험은 「내 경험을 넣어 풀어 쓰는」 답을 원해요</b>
        <div className="ab-note">떠오르는 경험을 짧게라도 모아 두면, 약술 문항마다 어울리는 경험을 골라 C안의 「경험 자리」나 써 보기에 바로 넣을 수 있어요. 주제는 글을 보고 자동으로 붙고, 눌러서 고칠 수 있어요.</div>
        <div className="ab-note">🔒 이 기기(브라우저)에만 저장돼요. 약술의 ＋(AI 새 안)를 누를 때만 그 문항에 고른 경험이 AI로 보내져요.</div>
        <div className="ab-prompts">{PROMPTS.map((p) => <button key={p} onClick={() => setText((t) => (t ? t : `${p} — `))}>💡 {p}</button>)}</div>
      </div>
      <div className="gd-mic">
        {SR ? <button className={`gd-micb${rec ? " on" : ""}`} onClick={() => (rec ? recRef.current?.stop() : startRec())}>{rec ? "⏹ 그만 말하기" : "🎙 말로 적기"}</button> : null}
        {rec ? <div className="gd-live">{live || <i>듣고 있어요…</i>}</div> : null}
        <div className="gd-type">
          <textarea rows={3} placeholder="언제 · 누구와 · 무엇을 · 어떤 마음이었는지 · 지금 돌아보면" value={text} onChange={(e) => setText(e.target.value)} />
          <button disabled={!text.trim()} onClick={() => { add([text]); setText(""); }}>경험 넣기</button>
        </div>
        {err ? <div className="gd-err">⚠ {err}</div> : null}
        {up ? (
          <div className="gd-up">
            <textarea placeholder="글을 붙여넣으세요 — 단락(빈 줄)마다 경험 하나" value={up.text} onChange={(e) => setUp({ ...up, text: e.target.value })} />
            <div className="row">
              <label className="file">📄 메모장 · 워드 파일<input type="file" accept=".txt,.md,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
              <span className="hint">{up.msg || `경험 ${upList.length}개가 돼요`}</span>
            </div>
            <div className="sc-btns"><button className="sc-btn ghost" onClick={() => setUp(null)}>닫기</button><button className="sc-btn" disabled={!upList.length} onClick={() => { add(upList); setUp(null); }}>경험 {upList.length}개 넣기</button></div>
          </div>
        ) : <button className="gd-upb" onClick={() => setUp({ text: "", msg: "" })}>📎 붙여넣기 · 메모장 · 워드 올리기</button>}
      </div>
      {exps.length ? <div className="gd-thd"><b>모아 둔 경험 {exps.length}개</b></div> : <div className="sc-card gd-empty" style={{ marginTop: 10 }}><big>🧩</big>아직 경험이 없어요 — 위 💡 예시를 눌러 시작해 보세요</div>}
      {exps.map((e) => {
        const fits = fitQuestions(e, qs).slice(0, 3);
        return (
          <div key={e.id} className="ab-exp">
            <div className="hd">{new Date(e.at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })} · {count(e.text)}자
              <span className="ops">
                <button aria-label="고치기" onClick={() => setEdit({ id: e.id, text: e.text })}>✏️</button>
                <button aria-label="지우기" onClick={() => { if (confirm("이 경험을 지울까요?")) setExps(exps.filter((x) => x.id !== e.id)); }}>🗑</button>
              </span>
            </div>
            {edit?.id === e.id ? (
              <>
                <textarea value={edit.text} onChange={(ev) => setEdit({ ...edit, text: ev.target.value })} />
                <div className="sc-btns"><button className="sc-btn ghost" onClick={() => setEdit(null)}>취소</button><button className="sc-btn" disabled={!edit.text.trim()} onClick={() => { put(e.id, { text: edit.text.trim() }); setEdit(null); }}>저장</button></div>
              </>
            ) : <div className="tx">{e.text}</div>}
            <div className="ab-themes">{THEMES.map((t) => <button key={t.k} aria-pressed={e.tags.includes(t.k)} onClick={() => put(e.id, { tags: e.tags.includes(t.k) ? e.tags.filter((x) => x !== t.k) : [...e.tags, t.k] })}>{t.t}</button>)}</div>
            {fits.length ? <div className="ab-fit">어울리는 문항 → {fits.map((q) => <button key={q.id} className="gd-open" style={{ marginRight: 8 }} onClick={() => goQwith(q.id, e.id)}>{q.no}. {q.t}</button>)}</div>
              : <div className="ab-fit">주제를 고르면 어울리는 문항을 찾아 드려요</div>}
          </div>
        );
      })}
    </>
  );
}

// ── 🔖 돌아보기 ──
function Review({ lectures, qs, bm, onBm, draft, known, cards, gens, go, goPart }) {
  const parts = lectures.flatMap((L) => L.parts.map((p) => ({ ...p, n: L.n }))).filter((p) => bm[p.id]);
  const ansBm = Object.keys(bm).map((id) => id.match(/^ab-(.+)-([A-D])-(\d+)$/u)).filter(Boolean).map((m) => {
    const q = qs.find((x) => x.id === m[1]);
    if (!q) return null;
    let text = null;
    if (m[2] === "D") { const g = gens[q.id]; if (g) text = draftParts(g.text).paras[+m[3]]?.replace(/\s*\[(?:\d{1,2}강|녹취|책|문서|경험|보충)\]/gu, ""); }
    else { const p = q.ans.find((x) => x.k === m[2])?.p[+m[3]]; if (p) text = citeParts(p).map((x) => x.x).join("").split("{{경험}}").join("(경험 자리)"); }
    return text ? { id: m[0], q, a: m[2], i: +m[3], text } : null;
  }).filter(Boolean);
  const drafts = qs.filter((q) => draft[q.id]?.text?.trim());
  const again = cards.filter((c) => known[c.id] === 2).length;
  if (!parts.length && !ansBm.length && !drafts.length && !again) return <div className="sc-card gd-empty"><big>🔖</big>학습하기 단락 · 약술 답안의 🔖, 써 보기 답안, 「↺ 다시」 카드가 여기에 모여요</div>;
  return (
    <>
      {drafts.length ? (
        <><div className="gd-thd"><b>✏️ 내가 쓴 답안 {drafts.length}</b></div>
          <div className="sc-card" style={{ marginTop: 6 }}>{drafts.map((q) => {
            const c = count(draft[q.id].text);
            return <div key={q.id} className="gd-p"><div className="tx"><b>{q.no}. {q.t}</b><div className="ab-note">{c.toLocaleString()}자 · A4 약 {a4(c)}쪽 · 핵심어 {keyHits(draft[q.id].text, q.keys).filter((h) => h.hit).length}/{q.keys?.length || 0}</div></div><button className="gd-open" onClick={() => go({ t: "essay", q: q.id, m: "write" })}>›</button></div>;
          })}</div></>
      ) : null}
      {again ? <div className="gd-thd"><b>↺ 다시 볼 주관식 카드 {again}장</b><button className="gd-open" onClick={() => go({ t: "card", g: 1, c: 0 })}>카드로 ›</button></div> : null}
      {lectures.map((L) => {
        const list = parts.filter((p) => p.n === L.n);
        if (!list.length) return null;
        return (
          <div key={L.n}>
            <div className="gd-thd"><b>📖 {lecLabel(L.n)} · {L.t}</b></div>
            <div className="sc-card" style={{ marginTop: 6 }}>{list.map((p) => (
              <div key={p.id} className="gd-p"><div className="tx"><div className="ab-ph">{p.heat ? <span className="ab-heat">{heat(p.heat)}</span> : null}<b><M text={p.h} /></b><Ref r={p.ref} /></div><M text={p.x} />
                <div><button className="gd-open" onClick={() => goPart(L.n, p.id)}>학습하기에서 ›</button></div></div>
                <button type="button" className="gd-bm" aria-pressed="true" aria-label="책갈피 빼기" onClick={() => onBm(p.id)}>🔖</button></div>
            ))}</div>
          </div>
        );
      })}
      {qs.map((q) => {
        const list = ansBm.filter((r) => r.q.id === q.id);
        if (!list.length) return null;
        return (
          <div key={q.id}>
            <div className="gd-thd"><b>✍️ {q.no}. {q.t}</b><button className="gd-open" onClick={() => go({ t: "essay", q: q.id, a: list[0].a, m: "ans" })}>약술로 ›</button></div>
            <div className="sc-card" style={{ marginTop: 6 }}>{list.map((r) => (
              <div key={r.id} className="gd-p"><div className="tx"><span className="gd-lec">{r.a}안 {r.i + 1}단락</span><M text={r.text} /></div>
                <button type="button" className="gd-bm" aria-pressed="true" aria-label="책갈피 빼기" onClick={() => onBm(r.id)}>🔖</button></div>
            ))}</div>
          </div>
        );
      })}
    </>
  );
}

export default function Addict({ theme = "light" }) {
  const [data, setData] = useState(null);
  const [nav, setNav] = useState(readNav);
  const [bm, setBm] = useState(() => readJSON(BM_KEY, {}));
  const [exps, setExpsState] = useState(() => readJSON(EXP_KEY, []));
  const [draft, setDraftState] = useState(() => readJSON(DRAFT_KEY, {}));
  const [known, setKnownState] = useState(() => readJSON(KNOWN_KEY, {}));
  const [slot, setSlotState] = useState(() => readJSON(SLOT_KEY, {}));
  const [gens, setGens] = useState(() => readJSON(GEN_KEY, {}));
  const [open, setOpenState] = useState(() => readJSON(OPEN_KEY, {}));
  const [hide, setHide] = useState(true);
  const [gen, setGen] = useState({ q: "", live: null, err: "" });
  const navRef = useRef(nav); navRef.current = nav;

  useEffect(() => {
    document.title = "중독과 사회복지 — 주관식 · 약술 대비";
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    import("../data/addictbok/course.json").then((m) => setData(m.default));
    const onPop = (e) => setNav(e.state?.nav || readNav());
    window.addEventListener("popstate", onPop);
    return () => { meta.remove(); window.removeEventListener("popstate", onPop); };
  }, []);

  const go = (patch, { push = true, top = true } = {}) => {
    const next = { ...navRef.current, ...patch };
    if (push) history.pushState({ nav: next }, "", navURL(next)); else history.replaceState({ nav: next }, "", navURL(next));
    setNav(next);
    if (top) requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };
  const save = (key, setter) => (v) => { setter(v); writeJSON(key, v); };
  const onBm = (id) => setBm((b) => { const n = toggle(b, id); writeJSON(BM_KEY, n); return n; });
  const setExps = save(EXP_KEY, setExpsState);
  const setOpen = save(OPEN_KEY, setOpenState);
  const setDraft = (qid, text) => setDraftState((d) => { const n = { ...d, [qid]: { text, at: Date.now() } }; if (!text) delete n[qid]; writeJSON(DRAFT_KEY, n); return n; });
  const setKnown = (id, v) => setKnownState((k) => { const n = { ...k }; if (n[id] === v) delete n[id]; else n[id] = v; writeJSON(KNOWN_KEY, n); return n; });
  const setSlot = (qid, eid) => setSlotState((s) => { const n = { ...s }; if (eid) n[qid] = eid; else delete n[qid]; writeJSON(SLOT_KEY, n); return n; });

  const lectures = data?.lectures || [];
  const cards = data?.cards || [];
  const qs = data?.questions || [];
  const qById = useMemo(() => Object.fromEntries(qs.map((q) => [q.id, q])), [qs]);
  const q = qById[nav.q] || qs[0];
  const goQ = (id) => go({ t: "essay", q: id, a: "A", m: "ans" });
  const goQwith = (id, eid) => { setSlot(id, eid); go({ t: "essay", q: id, a: qById[id]?.ans.some((x) => x.k === "C") ? "C" : "A", m: "ans" }); };
  const goPart = (n, pid) => {
    go({ t: "learn", v: "lec", n }, { top: false });
    const kind = lectures.find((L) => L.n === n)?.parts.find((p) => p.id === pid)?.k;
    if (kind && open[kind] === false) setOpen({ ...open, [kind]: true });
    setTimeout(() => document.getElementById(`p-${pid}`)?.scrollIntoView({ block: "center" }), 120);
  };
  const bmN = Object.keys(bm).length;
  const curN = lectures.some((L) => L.n === nav.n) ? nav.n : lectures[0]?.n;

  const onPlus = async () => {
    if (!q || gen.live != null) return;
    if (gens[q.id] && !confirm("이 문항의 D안을 새로 만들까요? 지금 D안은 바뀌어요.")) return;
    const chosen = exps.find((e) => e.id === slot[q.id]);
    const picks = [...(chosen ? [chosen] : []), ...rankExps(exps, q).filter((e) => e.id !== chosen?.id && e.fit > 0)].slice(0, 3);
    const msg = picks.length ? `고른 경험 ${picks.length}개${draft[q.id]?.text ? "와 써 둔 답안" : ""}을 AI로 보내 D안을 만들어요. 계속할까요?` : "모아 둔 경험이 없어서 예시 경험으로 D안을 만들어요. 계속할까요?";
    if (!confirm(msg)) return;
    const qid = q.id;
    setGen({ q: qid, live: "", err: "" });
    go({ a: "D", m: "ans" }, { push: false, top: false });
    try {
      const t = await askStream("addictbok", { mode: "draft", q: qid, exps: picks.map((e) => e.text), mine: draft[qid]?.text || "", avoid: q.ans.map((x) => x.t) }, (txt) => setGen((g) => ({ ...g, live: txt })));
      const n = { ...gens, [qid]: { text: t.trim(), at: Date.now() } };
      setGens(n); writeJSON(GEN_KEY, n);
      setGen({ q: "", live: null, err: "" });
    } catch (e) {
      setGen({ q: qid, live: null, err: e.message });
      if (!gens[qid]) go({ a: "A" }, { push: false });
    }
  };

  const stats = data ? `강 ${lectures.length} · 단락 ${lectures.reduce((s, L) => s + L.parts.length, 0)} · 카드 ${cards.length} · 문항 ${qs.length}` : "";
  return (
    <div className={`sc-root sc-${theme === "dark" ? "dark" : "light"}`}>
      <style>{SC_CSS + GD_CSS + JB_CSS + AD_CSS}</style>
      <ToTop />
      <div className="sc-wrap">
        <div className="sc-head">
          <h1>
            중독과 사회복지
            <span className="sc-subj">
              {SWITCH.filter((x) => x.slug !== "addictbok").map((x) => (
                <a key={x.slug} href={`/seirocco/${x.slug}`} title={`${x.title}(으)로`} aria-label={`${x.title}로 가기`}>{x.mark}</a>
              ))}
            </span>
          </h1>
          <p>주관식 · 약술 대비{stats ? ` · ${stats}` : ""}</p>
          <span className="sc-ver" title="배포 버전 — 머지가 반영됐는지 볼 때">{BUILD}</span>
        </div>
        <div className="sc-bar">
          <div className="sc-seg gd-main" style={{ "--n": TABS.length }}>
            {TABS.map((x) => <button key={x.k} aria-pressed={nav.t === x.k} onClick={() => go({ t: x.k })}><span className="em">{x.e}</span>{x.t}{x.k === "review" && bmN ? <small>{bmN}개</small> : x.k === "exp" && exps.length ? <small>{exps.length}개</small> : null}</button>)}
          </div>
          {nav.t === "learn" && lectures.length ? (
            <>
              <div className="sc-seg" style={{ "--n": 3, marginTop: 8 }}>{VIEWS.map((v) => <button key={v.k} aria-pressed={nav.v === v.k} onClick={() => go({ v: v.k })}>{v.t}</button>)}</div>
              {nav.v === "lec" ? <div className="sc-chips" style={{ marginTop: 8 }}>{lectures.map((L) => <button key={L.n} className="sc-chip sm" aria-pressed={curN === L.n} onClick={() => go({ n: L.n })} title={L.t}>{lecLabel(L.n)}</button>)}</div> : null}
            </>
          ) : null}
          {nav.t === "card" && cards.length ? (
            <div className="sc-chips" style={{ marginTop: 8 }}>
              <button className="sc-chip sm" aria-pressed={!nav.c} onClick={() => go({ c: 0 }, { push: false })}>전체</button>
              {lectures.map((L) => <button key={L.n} className="sc-chip sm" aria-pressed={nav.c === L.n} onClick={() => go({ c: L.n }, { push: false })}>{lecLabel(L.n)}</button>)}
            </div>
          ) : null}
          {nav.t === "essay" && q ? <EssayBar qs={qs} q={q} nav={nav} go={go} hasGen={!!gens[q.id] || gen.q === q.id} busy={gen.live != null} onPlus={onPlus} /> : null}
        </div>

        {!data ? <div className="sc-card gd-empty"><big>⏳</big>불러오는 중</div>
          : nav.t === "learn" ? <Learn lectures={lectures} nav={{ ...nav, n: curN }} bm={bm} onBm={onBm} qById={qById} goQ={goQ} open={open} setOpen={setOpen} />
          : nav.t === "card" ? <Cards cards={cards} nav={nav} go={go} known={known} setKnown={setKnown} hide={hide} setHide={setHide} />
          : nav.t === "essay" ? (q ? <Essay q={q} nav={nav} go={go} lectures={lectures} bm={bm} onBm={onBm} exps={exps} slot={slot} setSlot={setSlot} draft={draft} setDraft={setDraft}
              gen={gens[q.id]} genLive={gen.q === q.id ? gen.live : null} genErr={gen.q === q.id ? gen.err : ""} goPart={goPart} /> : <Wait what="예상문항" />)
          : nav.t === "exp" ? <Exps exps={exps} setExps={setExps} qs={qs} goQwith={goQwith} />
          : <Review lectures={lectures} qs={qs} bm={bm} onBm={onBm} draft={draft} known={known} cards={cards} gens={gens} go={go} goPart={goPart} />}
      </div>
    </div>
  );
}
