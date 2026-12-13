// 예상문제 페이지 › 공부하기 › 콘텐츠 — 파일별(실천론: 강의안 · 부교재) 또는 대제목별(의료사회복지론 · 장애인복지론: 요약본) 구조도 · 첫음절 암기 · 그림 사례 카드
// 데이터: src/data/<과목>/content.json — files(파일 이름 또는 대제목) · keys(주소용) · short?(대제목 줄임말) · cards[{ f, type, t 제목, ... }] · gloss · toc
//   model(모델 카드) · mnemo(첫음절 암기) · tree(갈래 구조) · flow(흐름) · cycle(순환) · ladder(층) · compare(표) · case(그림 사례) · code(부호 읽기) · calc(계산)
// 첫음절 · 계산 값은 lib/silcheon.js(keyOf · calcRows)가 만들고 tests/silcheon.test.mjs 가 검산한다.
import { Fragment, useEffect, useRef, useState } from "react";
import { keyOf, calcRows, labelOf, PETS, glossFor } from "../lib/silcheon";
import { animalImg } from "../lib/animals";
import Art, { ART_CSS, artFor } from "./SilcheonArt";

// 넓은 화면: 위 줄기 → 가로 막대 → 가지(┬) — 갈래 수(n)만큼 한 줄에 들어갈 때만(컨테이너 폭 기준)
const ROW_CSS = [[2, 300], [3, 500], [4, 660], [5, 820]].map(([n, w]) => {
  const t = `.ct-tree[data-n="${n}"]`;
  return `@container (min-width: ${w}px) {
  ${t} > .ct-root { text-align: center; }
  ${t} > .ct-root::after { left: calc(50% - 1px); }
  ${t} > .ct-branches { grid-template-columns: repeat(${n}, minmax(0, 1fr)); padding-left: 0; margin-top: calc(var(--st) * 2); }
  ${t} > .ct-branches::before { content: ""; position: absolute; top: calc(-1 * var(--st) - 1px); height: 2px; background: var(--ln);
    left: calc((100% - ${n - 1} * var(--g)) / ${2 * n}); right: calc((100% - ${n - 1} * var(--g)) / ${2 * n}); }
  ${t} > .ct-branches > .ct-br::before { left: calc(50% - 1px); top: calc(-1 * var(--st) - 2px); width: 2px; height: var(--st); }
  ${t} > .ct-branches > .ct-br::after { display: none; }
  ${t} > .ct-branches > .ct-bub { margin-left: 0; width: 100%; }
  ${t} .ct-br > .h, ${t} .ct-br > .d { text-align: center; }
}`;
}).join("\n");

export const CONTENT_CSS = ART_CSS + `
.ct-card { scroll-margin-top: 190px; background: var(--card); border: 1px solid var(--bd); border-radius: 18px; margin-top: 14px; min-width: 0; overflow: hidden;
  box-shadow: 0 6px 18px -10px color-mix(in srgb, var(--tc) 60%, transparent); }
.ct-head { position: relative; padding: 13px 15px 12px; background:
  radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--tc) 34%, transparent), transparent 60%),
  linear-gradient(135deg, color-mix(in srgb, var(--tc) 18%, var(--card)), var(--card)); border-bottom: 1px solid color-mix(in srgb, var(--tc) 25%, var(--bd)); }
.ct-trow { display: flex; align-items: flex-start; gap: 8px; margin-top: 6px; }
.ct-trow .ct-t { flex: 1 1 auto; min-width: 0; margin: 0; padding: 0; }
.ct-sticker { flex: 0 0 auto; font-size: 30px; letter-spacing: -5px; line-height: 1.1; margin-top: -4px; white-space: nowrap;
  filter: drop-shadow(0 3px 4px rgba(0,0,0,.18)); transform: rotate(-6deg); pointer-events: none; }
.ct-headimg { display: block; width: 100%; max-height: 170px; object-fit: contain; margin-top: 6px; }
.ct-bodyin { padding: 13px 15px 15px; }
.ct-head > .ct-t { margin: 6px 0 0; }
.ct-kind { display: inline-block; font-size: 11px; font-weight: 800; padding: 2px 9px; border-radius: 99px; background: var(--tc); color: #fff; letter-spacing: .02em; }
.ct-t { font-weight: 900; font-size: 17.5px; line-height: 1.35; overflow-wrap: anywhere; letter-spacing: -.01em; }
.ct-note { margin-top: 10px; font-size: 13px; color: var(--mut); background: var(--soft); border-radius: 10px; padding: 8px 10px; overflow-wrap: anywhere; }
/* 첫음절 암기 */
.ct-hook { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 4px; }
.ct-syl { width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; font-weight: 900; font-size: 21px;
  color: #fff; background: var(--sc); box-shadow: 0 3px 0 color-mix(in srgb, var(--sc) 55%, #000); transform: rotate(var(--rot)); animation: ct-bob .5s ease-out both; animation-delay: var(--dl); }
@keyframes ct-bob { from { transform: translateY(-10px) rotate(var(--rot)); opacity: 0; } to { transform: rotate(var(--rot)); opacity: 1; } }
.ct-sep { color: var(--mut); font-weight: 800; }
.ct-hint { font-size: 14px; color: var(--ink); margin: 6px 0 8px; font-weight: 700; }
.ct-hint small { color: var(--mut); font-weight: 400; }
.ct-mi { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 2px 8px; padding: 6px 0; border-top: 1px dashed var(--bd); align-items: baseline; }
.ct-mi .no { color: var(--mut); font-size: 12px; font-weight: 700; text-align: right; }
.ct-mi .w { font-size: 15.5px; overflow-wrap: anywhere; }
.ct-mi .w b { color: var(--sc); font-size: 1.35em; font-weight: 900; }
.ct-mi .d { grid-column: 2; font-size: 13px; color: var(--mut); }
/* 갈래 구조 — 줄기 → 가로 막대 → 가지(┬). 좁으면 왼쪽 줄기에 가지가 달린 꼴(├) */
.ct-tree { container-type: inline-size; --g: 10px; --st: 16px; --ln: color-mix(in srgb, var(--tc) 70%, var(--mut)); }
.ct-root { text-align: center; position: relative; }
.ct-root span { display: inline-block; position: relative; z-index: 1; background: var(--tc); color: #fff; font-weight: 900; padding: 7px 18px; border-radius: 99px; box-shadow: 0 3px 0 color-mix(in srgb, var(--tc) 55%, #000); }
.ct-branches { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--g); position: relative; margin-top: var(--st); padding-left: 22px; }
.ct-br { border: 2px solid var(--bc); background: color-mix(in srgb, var(--bc) 8%, var(--card)); border-radius: 14px; padding: 8px 9px 9px; position: relative; min-width: 0; }
/* 좁은 화면: 왼쪽 줄기(├) */
.ct-tree .ct-root { text-align: left; }
.ct-tree .ct-root::after { content: ""; position: absolute; left: 9px; top: 100%; width: 2px; height: var(--st); background: var(--ln); }
.ct-branches > .ct-br::before { content: ""; position: absolute; left: -15px; top: 18px; width: 13px; height: 2px; background: var(--ln); }
.ct-branches > .ct-br::after { content: ""; position: absolute; left: -15px; top: calc(-1 * var(--g) - 2px); width: 2px; height: calc(100% + var(--g) + 4px); background: var(--ln); }
.ct-branches > .ct-br:first-child::after { top: calc(-1 * var(--st) - 2px); height: calc(100% + var(--st) + 4px); }
.ct-branches > .ct-br.last::after { height: calc(var(--g) + 22px); }
.ct-branches > .ct-br.last:first-child::after { height: calc(var(--st) + 22px); }
.ct-branches > .ct-bub { margin-left: -22px; width: calc(100% + 22px); }
.ct-br > .h, .ct-br > .d { text-align: left; }
${ROW_CSS}
.ct-br > .h { font-weight: 900; color: var(--bc); overflow-wrap: anywhere; }
.ct-br > .d { font-size: 12px; color: var(--mut); margin-top: 1px; }
.ct-kids { display: grid; gap: 5px; margin-top: 7px; }
.ct-kid { background: var(--card); border: 1px solid color-mix(in srgb, var(--bc) 30%, var(--bd)); border-radius: 9px; padding: 5px 8px; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.ct-kid small { display: block; color: var(--mut); font-size: 12px; }
.ct-kid.tap { position: relative; text-align: left; font: inherit; font-size: 14px; font-weight: 700; color: var(--ink); cursor: pointer; padding-right: 26px; width: 100%; }
.ct-kid.tap i { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); font-style: normal; font-size: 13px; opacity: .75; }
.ct-kid.tap:hover, .ct-kid.tap[aria-expanded="true"] { border-color: var(--bc); background: color-mix(in srgb, var(--bc) 16%, var(--card)); }
.ct-bub { grid-column: 1 / -1; position: relative; margin-top: 10px; width: 100%; box-sizing: border-box; background: var(--card); border: 2px solid var(--mc); border-radius: 14px; padding: 10px 11px 11px;
  box-shadow: 0 8px 20px -8px rgba(0,0,0,.35); animation: ct-pop .18s ease-out; text-align: left; }
.ct-bub::before { content: ""; position: absolute; top: -9px; left: calc(var(--ax) - 9px); width: 14px; height: 14px; background: var(--card);
  border-left: 2px solid var(--mc); border-top: 2px solid var(--mc); transform: rotate(45deg); }
@keyframes ct-pop { from { opacity: 0; transform: translateY(-6px) scale(.98); } to { opacity: 1; transform: none; } }
.ct-bub .x { position: absolute; right: 6px; top: 6px; border: 0; background: transparent; color: var(--mut); font-size: 14px; cursor: pointer; padding: 2px 6px; }
.ct-bub .hd { display: flex; align-items: center; gap: 6px; padding-right: 20px; }
.ct-bub .hd .ic { font-size: 20px; } .ct-bub .hd b { color: var(--mc); font-size: 15px; overflow-wrap: anywhere; }
.ct-bub .one { margin-top: 6px; font-size: 14px; font-weight: 700; line-height: 1.6; overflow-wrap: anywhere; }
.ct-bub .row { margin-top: 8px; font-size: 13.5px; line-height: 1.6; overflow-wrap: anywhere; display: grid; gap: 1px; }
.ct-bub .row .lb { font-size: 11.5px; font-weight: 800; color: var(--mc); }
.ct-bub .ks { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.ct-bub .ks span { font-size: 11.5px; font-weight: 700; padding: 2px 7px; border-radius: 99px; color: var(--mc); background: color-mix(in srgb, var(--mc) 12%, var(--card)); }
.ct-bub .see { margin-top: 7px; font-size: 12.5px; color: var(--mut); overflow-wrap: anywhere; }
.ct-bub .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.ct-bub .go { border: 0; background: var(--mc); color: #fff; font: inherit; font-size: 12.5px; font-weight: 800; padding: 6px 11px; border-radius: 99px; cursor: pointer; }
.ct-bub .go.ghost { background: color-mix(in srgb, var(--mc) 14%, var(--card)); color: var(--ink); border: 1px solid color-mix(in srgb, var(--mc) 40%, transparent); }
.ct-tap { border: 0; background: transparent; color: inherit; font: inherit; padding: 0; cursor: pointer; text-align: inherit;
  text-decoration: underline dotted color-mix(in srgb, var(--tc) 70%, transparent); text-underline-offset: 3px; }
.ct-tap i { font-style: normal; font-size: .72em; margin-left: 3px; opacity: .7; vertical-align: 1px; }
.ct-tap[aria-expanded="true"] { color: var(--tc); }
.ct-bubrow td { background: transparent !important; border-left: 0; border-right: 0; padding: 4px 0 8px; }
.ct-flow + .ct-bub, .ct-ladder .ct-bub, svg + .ct-bub { margin-top: 12px; }
/* 흐름 · 층 */
.ct-flow { display: flex; flex-wrap: wrap; gap: 6px; align-items: stretch; }
.ct-step { background: color-mix(in srgb, var(--tc) calc(8% + var(--i) * 4%), var(--card)); border: 1.5px solid color-mix(in srgb, var(--tc) 40%, var(--bd)); border-radius: 12px; padding: 7px 10px; min-width: 0; max-width: 100%; display: flex; flex-direction: column; justify-content: center; }
.ct-step .h { font-weight: 800; overflow-wrap: anywhere; }
.ct-step .d { font-size: 12.5px; color: var(--mut); overflow-wrap: anywhere; }
.ct-arrow { align-self: center; color: var(--tc); font-weight: 900; font-size: 18px; }
.ct-pair { display: inline-flex; gap: 6px; align-items: stretch; max-width: 100%; min-width: 0; }
.ct-ladder { display: grid; gap: 5px; justify-items: center; }
.ct-rung { background: color-mix(in srgb, var(--tc) calc(10% + var(--i) * 6%), var(--card)); border: 1.5px solid var(--tc); border-radius: 10px; padding: 7px 10px; text-align: center; max-width: 100%; }
.ct-rung .h { font-weight: 900; color: var(--tc); } .ct-rung .d { font-size: 12.5px; color: var(--mut); }
.ct-end { font-size: 12px; color: var(--mut); font-weight: 700; }
/* 표 */
.ct-tw { overflow-x: auto; }
.ct-table { border-collapse: collapse; width: 100%; font-size: 14px; }
.ct-table th, .ct-table td { border: 1px solid var(--bd); padding: 6px 8px; text-align: left; vertical-align: top; word-break: keep-all; overflow-wrap: anywhere; }
.ct-table th { background: color-mix(in srgb, var(--tc) 18%, var(--card)); font-size: 13px; }
.ct-table tbody tr:nth-child(even) td { background: color-mix(in srgb, var(--tc) 5%, transparent); }
.ct-table td:first-child { font-weight: 800; white-space: nowrap; }
/* 그림 사례 */
.ct-who { font-weight: 700; color: var(--mut); font-size: 13.5px; margin-bottom: 8px; }
.ct-scenes { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; counter-reset: sc; }
.ct-scene { background: var(--soft); border-radius: 12px; padding: 8px 9px; position: relative; counter-increment: sc; min-width: 0; }
.ct-scene::after { content: counter(sc); position: absolute; top: 6px; right: 8px; font-size: 11px; color: var(--mut); font-weight: 800; }
.ct-scene .e { font-size: 30px; line-height: 1.15; }
.ct-scene .t { font-size: 13.5px; margin-top: 3px; overflow-wrap: anywhere; }
.ct-hookbox { margin-top: 10px; border: 2px solid var(--tc); background: color-mix(in srgb, var(--tc) 10%, var(--card)); border-radius: 12px; padding: 9px 11px; font-weight: 800; overflow-wrap: anywhere; }
.ct-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ct-links span { font-size: 12.5px; background: var(--pri-soft); color: var(--pri); border-radius: 99px; padding: 4px 10px; overflow-wrap: anywhere; }
/* 부호 · 계산 */
.ct-code { display: flex; gap: 3px; align-items: flex-start; }
.ct-dig { text-align: center; flex: 1 1 0; min-width: 0; word-break: keep-all; }
.ct-dig .s { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 24px; font-weight: 900; background: var(--soft); border-radius: 8px; padding: 2px 0; }
.ct-dig.dot { flex: 0 0 10px; } .ct-dig.dot .s { background: transparent; }
.ct-dig .h { font-size: 11.5px; color: var(--pri); font-weight: 800; margin-top: 3px; } .ct-dig .d { font-size: 11.5px; color: var(--mut); }
.ct-sum td { font-weight: 900; color: var(--tc); }
/* 파일 머리 */
.ct-hero { display: flex; align-items: flex-end; gap: 10px; margin-top: 12px; padding: 14px 14px 0; border-radius: 20px; overflow: hidden;
  background: linear-gradient(135deg, color-mix(in srgb, var(--hc) 30%, var(--card)), color-mix(in srgb, var(--hc) 8%, var(--card))); border: 1px solid color-mix(in srgb, var(--hc) 30%, var(--bd)); }
.ct-hero .wk { font-size: 30px; font-weight: 900; color: var(--hc); line-height: 1; }
.ct-hero .tt { font-size: 17px; font-weight: 900; margin-top: 4px; overflow-wrap: anywhere; }
.ct-hero .sub { font-size: 12.5px; color: var(--mut); margin: 3px 0 14px; }
.ct-hero img { width: 92px; height: 112px; object-fit: contain; flex: 0 0 auto; margin-left: auto; filter: drop-shadow(0 4px 6px rgba(0,0,0,.2)); }
.ct-hero .txt { min-width: 0; flex: 1; }
.ct-hero { scroll-margin-top: 190px; }
.ct-sec + .ct-sec { margin-top: 26px; }
/* 맨 위로 — 모든 화면 오른쪽 아래, 작은 반투명 화살표. 보이는 원은 27px, 누르는 자리는 둘레까지 45px */
.ct-top { position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 40;
  width: 27px; height: 27px; padding: 0; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
  background: color-mix(in srgb, var(--card) 62%, transparent); color: var(--ink); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  box-shadow: 0 3px 9px rgba(0,0,0,.2); display: grid; place-items: center; cursor: pointer; font: inherit;
  opacity: 0; transform: translateY(8px) scale(.9); pointer-events: none; transition: opacity .2s, transform .2s; }
.ct-top::before { content: ""; position: absolute; inset: -9px; border-radius: 50%; }
.ct-top.on { opacity: .82; transform: none; pointer-events: auto; }
.ct-top.on:hover { opacity: 1; }
.ct-top span { font-size: 14px; font-weight: 900; line-height: 1; }
/* 한 번에 보기 목차 */
.ct-toc { margin-top: 12px; background: var(--card); border: 1px solid var(--bd); border-radius: 18px; padding: 12px 13px 4px; }
.ct-toc-h { font-weight: 900; font-size: 16px; } .ct-toc-h small { display: block; font-weight: 400; font-size: 12px; color: var(--mut); margin-top: 2px; }
.ct-toc-f { padding: 10px 0; border-top: 1px dashed var(--bd); margin-top: 8px; }
.ct-toc-t { border: 0; background: transparent; font: inherit; font-weight: 900; font-size: 14.5px; color: var(--hc); padding: 0; cursor: pointer; text-align: left; overflow-wrap: anywhere; }
.ct-toc-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.ct-toc-chips .on { border: 1.5px solid color-mix(in srgb, var(--hc) 55%, transparent); background: color-mix(in srgb, var(--hc) 14%, var(--card)); color: var(--ink);
  font: inherit; font-size: 12.5px; font-weight: 700; padding: 4px 9px; border-radius: 99px; cursor: pointer; text-align: left; overflow-wrap: anywhere; }
.ct-toc-chips .on:hover { background: color-mix(in srgb, var(--hc) 26%, var(--card)); }
.ct-toc-chips .off { border: 1px dashed var(--bd); color: var(--mut); font-size: 12.5px; padding: 4px 9px; border-radius: 99px; overflow-wrap: anywhere; }
.ct-toc-chips .off small { margin-left: 4px; font-size: 10.5px; opacity: .8; }
.ct-jump { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.ct-jump a { font-size: 12.5px; font-weight: 700; text-decoration: none; color: var(--ink); background: var(--card); border: 1px solid var(--bd); border-radius: 99px; padding: 4px 10px; }
/* 모델 카드 */
.ct-model .ax { display: inline-block; font-size: 11.5px; font-weight: 800; color: #fff; background: var(--tc); border-radius: 99px; padding: 2px 9px; }
.ct-mtop { display: flex; gap: 12px; align-items: center; }
.ct-micon { width: 58px; height: 58px; border-radius: 18px; display: grid; place-items: center; font-size: 32px; flex: 0 0 auto;
  background: color-mix(in srgb, var(--tc) 22%, var(--card)); border: 2px solid var(--tc); }
.ct-one { margin-top: 10px; font-size: 15.5px; font-weight: 800; line-height: 1.5; padding: 10px 12px; border-left: 4px solid var(--tc);
  background: color-mix(in srgb, var(--tc) 8%, var(--card)); border-radius: 0 12px 12px 0; overflow-wrap: anywhere; }
.ct-keys { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.ct-keys span { font-size: 13px; font-weight: 700; padding: 4px 10px; border-radius: 99px; color: var(--tc); background: color-mix(in srgb, var(--tc) 12%, var(--card)); border: 1px solid color-mix(in srgb, var(--tc) 35%, transparent); }
.ct-mrow { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 2px 8px; margin-top: 10px; align-items: start; }
.ct-mrow .ic { font-size: 18px; line-height: 1.3; } .ct-mrow .lb { font-size: 12px; font-weight: 800; color: var(--mut); }
.ct-mrow .tx { grid-column: 2; font-size: 14.5px; overflow-wrap: anywhere; }
.ct-who2 { margin-top: 10px; font-size: 12.5px; color: var(--mut); overflow-wrap: anywhere; }
`;

const KIND = { model: "모델 카드", mnemo: "첫음절 암기", case: "그림 사례", tree: "구조도", flow: "흐름도", cycle: "순환도", ladder: "층 구조", compare: "비교표", code: "부호 읽기", calc: "계산" };
// 카드 모양마다 색 — 한눈에 무슨 카드인지
const TC = { mnemo: "#F59E0B", tree: "#3B82F6", flow: "#14B8A6", cycle: "#6366F1", ladder: "#8B5CF6", compare: "#EC4899", case: "#22C55E", code: "#06B6D4", calc: "#F97316" };
const AXC = { 질서: "#3B82F6", 임파워먼트: "#F97316", 변화: "#E11D48" };
const SYL = ["#F97316", "#EAB308", "#22C55E", "#06B6D4", "#6366F1", "#A855F7", "#EC4899", "#EF4444"];
const BRC = ["#3B82F6", "#F97316", "#E11D48", "#22C55E", "#A855F7"];
const colorOf = (c) => (c.type === "model" ? AXC[c.ax] : TC[c.type]) || "#64748B";

function Mnemo({ c, ctx }) {
  const syl = c.items.map(keyOf);
  const sc = (i) => ({ "--sc": SYL[i % SYL.length], "--rot": `${((i * 7) % 5) - 2}deg`, "--dl": `${i * 60}ms` });
  return (
    <>
      <div className="ct-hook">{syl.map((s, i) => <span key={i} className="ct-syl" style={sc(i)}>{s}</span>)}</div>
      <div className="ct-hint">🗣 {c.hook}{c.hint ? <small> · {c.hint}</small> : null}</div>
      {c.items.map((it, i) => {
        const k = keyOf(it), at = it.w.indexOf(k);
        return (
          <div className="ct-mi" key={i} style={sc(i)}>
            <span className="no">{i + 1}</span>
            <span className="w"><Tap ctx={ctx} at={`m${i}`} text={it.w}>{it.w.slice(0, at)}<b>{k}</b>{it.w.slice(at + k.length)}</Tap></span>
            {it.d ? <span className="d">{it.d}</span> : null}
            {ctx?.bub?.at === `m${i}` ? <div style={{ gridColumn: "1 / -1" }}><Bubble ctx={ctx} /></div> : null}
          </div>
        );
      })}
    </>
  );
}

// ── 말풍선: 카드 속 낱말(모델 이름 · 과정 단계 · 원칙 등)을 누르면 짧은 설명 + [파일 열기] [카드로 이동] + ✕
// 사전은 content.json 의 gloss. 자기 카드로 이어지는 낱말은 누를 수 없게 둔다.
function tapOf(ctx, at, text) {
  const g = ctx && glossFor(text, ctx.gloss);
  if (!g || g.id === ctx.self) return null;
  return { g, open: ctx.bub?.at === at, onClick: (e) => { e.stopPropagation(); ctx.tap(at, g, e.currentTarget); } };
}

// 누를 수 있는 낱말 — 점선 밑줄 + 💬
function Tap({ ctx, at, text, children, className = "" }) {
  const t = tapOf(ctx, at, text);
  if (!t) return children ?? text;
  return (
    <button type="button" className={`ct-tap ${className}`} aria-expanded={t.open} onClick={t.onClick}>
      {children ?? text}<i aria-hidden="true">💬</i>
    </button>
  );
}

function Bubble({ ctx }) {
  const b = ctx.bub;
  if (!b) return null;
  const { g } = b;
  const card = ctx.cards.find((c) => c.id === g.id);
  if (!card) return null;
  return (
    <div className="ct-bub" style={{ "--mc": AXC[card.ax] || colorOf(card), "--ax": `${b.ax}px` }} role="dialog" aria-label={`${b.label} 설명`}>
      <button type="button" className="x" onClick={ctx.close} aria-label="닫기">✕</button>
      <div className="hd"><span className="ic">{g.icon || card.e.slice(0, 2)}</span><b>{b.label}</b></div>
      <div className="one">{g.m}</div>
      {g.keys ? <div className="ks">{g.keys.map((k, i) => <span key={i}>{k}</span>)}</div> : null}
      <div className="row"><span className="lb">💡 예 · 시험 포인트</span><span>{g.ex}</span></div>
      {g.cf ? <div className="row"><span className="lb">📌 헷갈리기 쉬운 것</span><span>{g.cf}</span></div> : null}
      <div className="btns">
        <button type="button" className="go ghost" onClick={() => ctx.openFile(card.f)}>📂 {ctx.fileBtn(card.f)}</button>
        <button type="button" className="go" onClick={() => ctx.go(card)}>카드로 이동 →</button>
      </div>
    </div>
  );
}
const bubAt = (ctx, prefix) => (ctx?.bub && String(ctx.bub.at).startsWith(prefix) ? <Bubble ctx={ctx} /> : null);

function Tree({ c, ctx }) {
  return (
    <div className="ct-tree" data-n={c.kids.length} style={{ "--n": c.kids.length }}>
      <div className="ct-root"><span>{c.root}</span></div>
      <div className="ct-branches">
        {c.kids.map((b, i) => (
          <Fragment key={i}>
          <div className={`ct-br${i === c.kids.length - 1 ? " last" : ""}`} style={{ "--bc": BRC[i % BRC.length] }}>
            <div className="h">{b.h}</div>
            {b.d ? <div className="d">{b.d}</div> : null}
            {b.kids ? (
              <div className="ct-kids">
                {b.kids.map((k, j) => {
                  const t = tapOf(ctx, `b${i}-${j}`, k.h);
                  return t ? (
                    <button type="button" className="ct-kid tap" key={j} aria-expanded={t.open} onClick={t.onClick}>
                      <span>{t.g.icon ? `${t.g.icon} ` : ""}{k.h}</span>{k.d ? <small>{k.d}</small> : null}<i aria-hidden="true">💬</i>
                    </button>
                  ) : <div className="ct-kid" key={j}>{k.h}{k.d ? <small>{k.d}</small> : null}</div>;
                })}
              </div>
            ) : null}
          </div>
          {bubAt(ctx, `b${i}-`)}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function Flow({ c, loop, ctx }) {
  return (
    <>
    <div className="ct-flow">
      {c.steps.map((s, i) => (
        <span key={i} className="ct-pair">{/* 화살표는 다음 칸에 붙여서 줄이 바뀌어도 화살표만 남지 않게 */}
          {i ? <span className="ct-arrow">→</span> : null}
          <div className="ct-step" style={{ "--i": Math.min(i, 6) }}><span className="h"><Tap ctx={ctx} at={`f${i}`} text={s.h} /></span>{s.d ? <span className="d">{s.d}</span> : null}</div>
        </span>
      ))}
      {loop ? <span className="ct-pair"><span className="ct-arrow">↺</span><div className="ct-step"><span className="d">다시 처음으로</span></div></span> : null}
    </div>
    {bubAt(ctx, "f")}
    </>
  );
}

// 순환 — 원 위에 단계를 고르게 놓고 화살표로 잇는다(SVG)
function Cycle({ c, ctx }) {
  const n = c.steps.length, R = 108, cx = 160, cy = 140;
  const pt = (i, r = R) => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)];
  return (
    <>
    <svg viewBox="0 0 320 280" style={{ width: "100%", maxWidth: 360, display: "block", margin: "0 auto" }} role="img" aria-label={c.t}>
      <defs><marker id="ct-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--tc)" /></marker></defs>
      {c.steps.map((_, i) => {
        const a = (2 * Math.PI * (i + 0.28)) / n, b = (2 * Math.PI * (i + 0.72)) / n;
        const [x1, y1] = [cx + R * Math.sin(a), cy - R * Math.cos(a)], [x2, y2] = [cx + R * Math.sin(b), cy - R * Math.cos(b)];
        return <path key={i} d={`M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2}`} fill="none" stroke="var(--tc)" strokeWidth="2.5" markerEnd="url(#ct-ah)" />;
      })}
      {c.steps.map((s, i) => {
        const [x, y] = pt(i);
        const t = tapOf(ctx, `c${i}`, s.h);
        return (
          <g key={i} onClick={t ? t.onClick : undefined} style={t ? { cursor: "pointer" } : undefined} role={t ? "button" : undefined} aria-label={t ? `${s.h} 설명` : undefined}>
            <rect x={x - 46} y={y - 16} width="92" height="32" rx="16" fill="var(--card)" stroke="var(--tc)" strokeWidth="2" />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="13.5" fontWeight="800" fill="var(--ink)" textDecoration={t ? "underline dotted" : undefined}>{s.h}{t ? " 💬" : ""}</text>
          </g>
        );
      })}
    </svg>
    {bubAt(ctx, "c")}
    </>
  );
}

function Ladder({ c, ctx }) {
  const n = c.steps.length;
  return (
    <div className="ct-ladder">
      <span className="ct-end">▲ {c.top}</span>
      {c.steps.map((s, i) => (
        <div className="ct-rung" key={i} style={{ width: `${55 + (45 * i) / Math.max(1, n - 1)}%`, "--i": i }}>
          <div className="h"><Tap ctx={ctx} at={`l${i}`} text={s.h} /></div>{s.d ? <div className="d">{s.d}</div> : null}
        </div>
      ))}
      <span className="ct-end">▼ {c.bottom}</span>
      {bubAt(ctx, "l")}
    </div>
  );
}

function Compare({ c, ctx }) {
  return (
    <>
    <div className="ct-tw">
      <table className="ct-table">
        <thead><tr><th></th>{c.cols.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{c.rows.map((r, i) => (
          <Fragment key={i}>
            <tr>{r.map((v, j) => <td key={j}>{j === 0 ? <Tap ctx={ctx} at={`r${i}`} text={v} /> : v}</td>)}</tr>
          </Fragment>
        ))}</tbody>
      </table>
    </div>
    {bubAt(ctx, "r")}
    </>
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

function Model({ c, ctx }) {
  return (
    <div className="ct-model">
      <div className="ct-one">“{c.one}”</div>
      <div className="ct-keys">{c.keys.map((k, i) => <span key={i}><Tap ctx={ctx} at={`k${i}`} text={k} /></span>)}</div>
      {bubAt(ctx, "k")}
      {c.see ? <div className="ct-mrow"><span className="ic">🔍</span><span className="lb">{c.seeL || "민호 씨라면 — 문제는"}</span><span className="tx">{c.see}</span></div> : null}
      {c.do ? <div className="ct-mrow"><span className="ic">🛠️</span><span className="lb">이렇게 돕는다</span><span className="tx">{c.do}</span></div> : null}
      {c.watch ? <div className="ct-mrow"><span className="ic">📌</span><span className="lb">짚을 점</span><span className="tx">{c.watch}</span></div> : null}
      <div className="ct-who2">👤 {c.who}</div>
    </div>
  );
}

const BODY = { model: Model, mnemo: Mnemo, tree: Tree, flow: Flow, ladder: Ladder, compare: Compare, case: Case, code: Code, calc: Calc };

// 그림: content.json 의 img 가 true 면 public/silcheon/img/<id>.webp (미드저니로 만든 그림 — docs/silcheon-mj-prompts.md), 아니면 이모지 스티커
export function ContentCard({ c, ctx }) {
  const Body = c.type === "cycle" ? Cycle : BODY[c.type];
  const [bub, setBub] = useState(null); // { at, g, label, ax } — 이 카드에 열린 말풍선 하나
  const body = useRef(null);
  const cctx = ctx && {
    ...ctx, self: c.id, bub, close: () => setBub(null),
    tap: (at, g, el) => {
      if (bub && bub.at === at) return setBub(null);
      const r = el.getBoundingClientRect(), b0 = body.current?.getBoundingClientRect();
      setBub({ at, g, label: ((el.innerText || el.textContent || "").replace("💬", "").replace(g.icon || "\u0000", "").trim() || g.k[0]), ax: b0 ? Math.max(16, Math.min(r.left + r.width / 2 - b0.left - 15, b0.width - 46)) : 30 });
    },
  };
  return (
    <div className="ct-card" id={`ct-${c.id}`} style={{ "--tc": colorOf(c) }}>
      <div className="ct-head">
        <span className="ct-kind">{c.type === "model" ? `${KIND.model} · ${c.axis}` : KIND[c.type]}</span>
        {c.type === "model" ? (
          <div className="ct-mtop" style={{ marginTop: 8 }}>
            <span className="ct-micon" aria-hidden="true">{c.icon}</span>
            <div className="ct-t" style={{ padding: 0, fontSize: 20 }}>{c.t}</div>
          </div>
        ) : (
          <div className="ct-trow">
            <div className="ct-t">{c.t}</div>
            {c.img || artFor(c.t, ctx?.art) ? null : <span className="ct-sticker" aria-hidden="true">{c.e}</span>}
          </div>
        )}
        {c.img ? <img className="ct-headimg" src={`/silcheon/img/${c.id}.webp`} alt="" loading="lazy" /> : <Art title={c.t} map={ctx?.art} />}
      </div>
      <div className="ct-bodyin" ref={body}>
        {Body ? <Body c={c} ctx={cctx} /> : null}
        {c.note ? <div className="ct-note">💡 {c.note}</div> : null}
      </div>
    </div>
  );
}

const HUES = ["#F97316", "#3B82F6", "#E11D48", "#22C55E", "#A855F7", "#06B6D4", "#EAB308", "#EC4899", "#14B8A6", "#6366F1", "#F59E0B", "#84CC16", "#0EA5E9"];

// 파일 머리(주차 · 해우소 펫) — 대제목이면 번호(01 · 02 …)와 대제목
function FileHero({ data, file, count, unit }) {
  const fi = Math.max(0, data.files.indexOf(file));
  const label = labelOf(file);
  const m = unit === "chapter" ? [null, String(fi + 1).padStart(2, "0"), file] : /^([\d·]+주)\s*(.*)$/u.exec(label);
  const pet = PETS[(fi * 37 + 11) % PETS.length];
  const kinds = [...new Set(data.cards.filter((c) => c.f === file).map((c) => c.type))];
  return (
    <div className="ct-hero" id={`ctf-${data.keys[fi]}`} style={{ "--hc": HUES[fi % HUES.length] }}>
      <div className="txt">
        <div className="wk">{m ? m[1] : "📗"}</div>
        <div className="tt">{m ? m[2] : label}</div>
        <div className="sub">{unit === "chapter" && data.pages?.[fi] ? `요약본 ${data.pages[fi]} · ` : ""}카드 {count}장 · {kinds.map((k) => KIND[k]).join(" · ")}</div>
      </div>
      <img src={animalImg(pet, "f")} alt={pet.name} />
    </div>
  );
}

// 한 번에 보기 목차 — 파일마다 강의안 소제목 · 주요 소재. 카드가 있는 것은 눌러서 이동, 없는 것은 원본 쪽만
function Toc({ data, onPick, unit }) {
  return (
    <div className="ct-toc">
      <div className="ct-toc-h">📚 전체 목차 <small>{unit === "chapter" ? "색칠된 칸 = 카드로 이동 · 회색 칸 = 요약본의 그 쪽에서 보기" : "색칠된 칸 = 카드로 이동 · 회색 칸 = 원본 파일의 그 쪽에서 보기"}</small></div>
      {data.files.map((f, fi) => {
        const rows = data.toc?.[data.keys[fi]] || [];
        return (
          <div className="ct-toc-f" key={f} style={{ "--hc": HUES[fi % HUES.length] }}>
            <button type="button" className="ct-toc-t" onClick={() => onPick({ file: f })}>{unit === "chapter" ? `${fi + 1}. ${f}` : labelOf(f)}</button>
            <div className="ct-toc-chips">
              {rows.map((r, i) => r.id ? (
                <button type="button" key={i} className="on" onClick={() => onPick({ id: r.id, file: f })}>{r.t}</button>
              ) : (
                <span key={i} className="off" title="아직 카드가 없어요 — 원본 파일에서 보세요">{r.t}<small>{r.p}</small></span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// 맨 위로 — 모든 화면(공부하기 · 시험 보기 · 오답보기 · 콘텐츠)에서 600px 넘게 내려가면 오른쪽 아래에 작은 화살표
export function ToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(scrollY > 600);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button type="button" className={`ct-top${show ? " on" : ""}`} aria-label="맨 위로" tabIndex={show ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
      <span aria-hidden="true">↑</span>
    </button>
  );
}

export default function SilcheonContent({ data, file, nav, view = "all", unit = "file", art = null }) {
  const scrollTo = (id) => document.getElementById(`ct-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  // 카드 이동 · 파일 열기는 부모가 주소에 기록(뒤로가기 = 직전 자리)한 뒤 그 카드로 스크롤
  const shortOf = (f) => data.short?.[data.files.indexOf(f)] || f;
  const ctx = {
    cards: data.cards, gloss: data.gloss, art,
    fileBtn: (f) => (unit === "chapter" ? `${shortOf(f)} 대제목 보기` : `${labelOf(f).replace(/\s.*$/u, "")} 파일 열기`),
    go: (m) => { nav.go(m); setTimeout(() => scrollTo(m.id), view === "all" || m.f === file ? 0 : 150); },
    openFile: (f) => nav.open(f),
  };
  if (view === "all") {
    const pick = ({ id, file: f }) => {
      if (id) { nav.go({ id, f }); setTimeout(() => scrollTo(id), 0); }
      else { nav.mark(); document.getElementById(`ctf-${data.keys[data.files.indexOf(f)]}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    };
    return (
      <>
        <Toc data={data} onPick={pick} unit={unit} />
        {data.files.map((f) => {
          const cards = data.cards.filter((c) => c.f === f);
          return (
            <section key={f} className="ct-sec">
              <FileHero data={data} file={f} count={cards.length} unit={unit} />
              {cards.map((c) => <ContentCard key={c.id} c={c} ctx={ctx} />)}
            </section>
          );
        })}
      </>
    );
  }
  const cards = data.cards.filter((c) => c.f === file);
  return (
    <>
      <FileHero data={data} file={file} count={cards.length} unit={unit} />
      <div className="ct-jump">{cards.map((c) => <a key={c.id} href={`#ct-${c.id}`} onClick={(e) => { e.preventDefault(); scrollTo(c.id); }}>{c.e.slice(0, 2)} {c.t.replace(/ — .*$/u, "").slice(0, 14)}</a>)}</div>
      {cards.map((c) => <ContentCard key={c.id} c={c} ctx={ctx} />)}
    </>
  );
}
