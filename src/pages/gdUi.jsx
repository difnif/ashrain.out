// 글다콘 · 중독복지(addictbok) 화면이 함께 쓰는 조각 — 스타일(GD_CSS) · 글 표시(M) · 맨 위로 · 음성 인식 · AI 스트림 · 파일 읽기
import { Fragment, useEffect, useState } from "react";
import { parseMarks } from "../lib/silcheon";
import { lecLabel, docxText } from "../lib/gldacon";

export const GD_CSS = `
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
export function M({ text }) {
  return parseMarks(text || "").map((p, i) => (p.t === "b" ? <b key={i}>{p.x}</b> : p.t === "m" ? <mark key={i} className="gd-mark">{p.x}</mark> : <Fragment key={i}>{plain(p.x, i)}</Fragment>));
}

export function ToTop() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = () => setOn(scrollY > 600);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return <button type="button" className={`gd-top${on ? " on" : ""}`} aria-label="맨 위로" tabIndex={on ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>;
}

export const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** /api/ai 에 { task, ...body } 를 보내고 글이 오는 대로 onText(지금까지의 글) — 끝나면 전체 글 */
export async function askStream(task, body, onText) {
  const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task, ...body }) });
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

/** 메모장(.txt · .md — UTF-8, 아니면 한국어 윈도 ANSI) · 워드(.docx) → 글 */
export async function readTextFile(file) {
  const buf = await file.arrayBuffer();
  let text;
  if (/\.docx$/i.test(file.name)) text = await docxText(buf);
  else if (/\.(txt|md|text)$/i.test(file.name) || file.type.startsWith("text/")) {
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { text = new TextDecoder("euc-kr").decode(buf); }
  } else throw new Error("메모장(.txt) · 워드(.docx) 파일만 넣을 수 있어요(.hwp 는 워드로 저장해서)");
  return text.replace(/^\uFEFF/, "");
}
