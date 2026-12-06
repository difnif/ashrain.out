// ashrain.out — 강사도구 「동물 버전 출력」 (animalprint.js) — #/tt/animal/<코드>
// 키위새판 13세트(animalsets.js)를 동물 102종(src/lib/animals.js) 가운데 하나로 바꿔 그 자리에서 A4 로 찍는다(PDF를 미리 만들지 않음).
//   방식: 레이아웃만(일반판 글 + 동물 그림) · 레이아웃 + 문제 표현(종 이름) · 레이아웃 + 문제 표현(무리 이름 — 강아지 · 고양이 · 앵무새 …)
//   크리스마스 양식(키위새판과 같은 자리 · 같은 칸 높이 — 문항 자리가 같아 키위새판 코드로 채점 · 스캔본 그대로).
//   머리: 주인공 앞모습, 아래 띠: 트리 · 함께 나오는 동물 둘(옆모습) · 주인공 — 몸집(S · M · L)과 그림 비율(asp)로 크기 · 자리를 미리 셈.
//   🎲 랜덤 조합: 모니터로 아이들에게 보여 주며 — 동물이 돌다가 멈추고 이름이 크게.
//   받는 학생을 고르면 업무 기록 print_variant 로 남겨 채점 화면이 같은 버전 글을 보여 준다.
//   흑백으로 뽑으면 흐린 그림(animals.js 의 faint — 하얗거나 아주 옅은 종)은 고를 수 없게 빼 둔다(그림을 고쳐 넣으면 풀림).
import { ANIMALS, GROUPS, animalById, animalImg, canText, textName, kiwiItemTo, randomCombo, printable } from "../../../lib/animals";
import { art, treeSvg, lightsSvg } from "../../../lib/animalArt";
import { ANIMAL_SETS, animalSetOf } from "./animalsets";

const LOAD = import.meta.glob("../../../features/display/basics/m-*.js");
const setCache = new Map();
export async function loadSet(id) {
  if (!setCache.has(id)) {
    const f = LOAD[`../../../features/display/basics/${id}.js`];
    if (!f) throw new Error("문항 자료가 없어요: " + id);
    setCache.set(id, (await f()).SET);
  }
  return setCache.get(id);
}
export { animalSetOf, ANIMAL_SETS };

// 실제로 쓸 방식 — 그 동물이 문제 표현을 못 하면 무리 이름 · 레이아웃만으로 내린다
export function effMode(a, mode) {
  if (mode === "layout" || !a) return "layout";
  if (mode === "species" && a.text === true) return "species";
  if (canText(a, "group")) return "group";
  return "layout";
}
const MODE_NAME = { layout: "레이아웃만", species: "레이아웃 + 문제 표현", group: "레이아웃 + 문제 표현(무리 이름)" };
export const modeName = (m) => MODE_NAME[m] || m;

/** 그 버전의 문항들(no · st · q · ans · plan · lines)과 제목 */
export async function variantItems(S, a, mode) {
  const m = effMode(a, mode);
  if (m === "layout") return { mode: m, title: S.base_title, items: (await loadSet(S.base)).items, tips: (await loadSet(S.base)).tips };
  const K = await loadSet(S.kw);
  const nm = textName(a, m);
  return { mode: m, title: S.title.replace("키위새", nm), name: nm, items: K.items.map((it) => kiwiItemTo(it, a, { mode: m })), tips: K.tips };
}

// ───────────── 글 꾸밈(보관함 생성 코드 M()과 같음): {a/b} 분수 · ^{} 위첨자 · ‹› 굵게 · x 기울임
const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function M(s) {
  let t = escH(s);
  for (let i = 0; i < 3; i++) t = t.replace(/\{([^{}/]*)\/([^{}]*)\}/g, '<span class="fr"><span>$1</span><span>$2</span></span>');
  t = t.replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>").replace(/‹/g, "<b>").replace(/›/g, "</b>").replace(/`/g, "");
  return t.replace(/(^|[^A-Za-z가-힣])x(?![A-Za-z])/g, "$1<i>x</i>");
}
const fmt = (c) => c.slice(0, 3) + "-" + c.slice(3);

// ───────────── 그림 자리(미리 셈) — 몸집 → 높이(mm), 그림 비율 → 너비
const HB = { S: 13, M: 15.5, L: 18 };        // 아래 띠 주인공
const HH = { S: 17, M: 19.5, L: 21.5 };      // 머리 칸
const mmW = (a, view, h) => +(h * ((a.asp || [1, 1])[view === "s" ? 1 : 0] || 1)).toFixed(1);
function pic(a, view, h, flip = false, hat = true) {
  if (a.img === "pet") return `<img src="${location.origin}${animalImg(a, view)}" alt="" style="height:${h}mm;width:auto;display:block${flip ? ";transform:scaleX(-1)" : ""}">`;
  return art(a.id, { h: h + "mm", flip, hat });
}
/** 아래 띠: 트리 · 함께 1(왼쪽, 오른쪽 보기) · … · 주인공(앞) · 함께 2(왼쪽 보기) — 오른쪽 끝에서부터 너비만큼 비켜 놓음 */
export function bandLayout(main, pals) {
  const hm = HB[main.size] || 15, out = [];
  const p1 = pals[0], p2 = pals[1];
  let right = 6;
  if (p2) { const h = +((HB[p2.size] || 15) * 0.82).toFixed(1); out.push({ a: p2, view: "s", h, flip: true, right }); right += mmW(p2, "s", h) + 4; }
  out.push({ a: main, view: "f", h: hm, flip: false, right }); right += mmW(main, "f", hm) + 4;
  if (p1) { const h = +((HB[p1.size] || 15) * 0.82).toFixed(1); out.push({ a: p1, view: "s", h, flip: false, left: 28 }); }
  return out;
}

const TEAL = "rgb(33,148,135)", DOTS = ["rgb(33,148,135)", "rgb(245,120,140)", "rgb(250,168,51)", "rgb(92,133,227)"];
const CSS = `
@page { size: A4; margin: 0; }
html, body { margin:0; background:#fff; }
body { font-family:"Pretendard","Malgun Gothic","맑은 고딕","Apple SD Gothic Neo","Noto Sans KR",sans-serif; color:#111; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
.fr { display:inline-flex; flex-direction:column; align-items:center; vertical-align:middle; font-size:0.82em; line-height:1.05; margin:0 1px; }
.fr span:first-child { border-bottom:1px solid currentColor; padding:0 2px; }
i { font-family:"Times New Roman",serif; }
.page { width:210mm; height:297mm; box-sizing:border-box; position:relative; page-break-after:always; overflow:hidden; }
.page:last-child { page-break-after:auto; }
.lights { position:absolute; left:10mm; top:1mm; }
.frame { position:absolute; left:11mm; top:11mm; right:11mm; bottom:17mm; border:1.6pt solid ${TEAL}; border-radius:5mm; overflow:hidden; }
.band { position:absolute; left:0; right:0; bottom:0; height:24mm; background:#efefef; border-top:1px solid #777; border-radius:0 0 50% 50% / 0 0 8% 8%; }
.band .tr { position:absolute; left:5mm; bottom:2mm; } .band .an { position:absolute; bottom:2mm; }
.cont { position:absolute; right:5mm; top:1mm; font-size:8.5pt; font-weight:700; color:${TEAL}; }
.hd { margin:2.5mm; height:26mm; background:rgb(230,247,242); border-radius:4mm; display:flex; align-items:center; padding:0 4mm; gap:4mm; }
.hd .t { flex:1; } .hd h1 { font-size:13.5pt; margin:0; color:rgb(23,69,69); } .hd .sb { font-size:9pt; color:rgb(140,153,163); } .hd .mt { font-size:8pt; color:${TEAL}; margin-top:1mm; }
.pill { border:1.1pt solid ${TEAL}; border-radius:5mm; background:#fff; padding:1mm 4mm; font-size:9pt; font-weight:700; color:${TEAL}; width:42mm; margin:1mm 0; }
.stamp { width:19mm; height:19mm; border-radius:50%; border:1.1pt dashed rgb(245,120,140); background:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:7pt; font-weight:700; color:rgb(245,120,140); outline:3px dotted #9a9a9a; outline-offset:2px; }
.body { position:absolute; left:4mm; right:4mm; bottom:26mm; }
.cols { display:grid; grid-template-columns:1fr 1fr; column-gap:6mm; }
.cols > div:first-child { border-right:1px dashed rgb(204,219,224); padding-right:3mm; }
.it { display:flex; gap:1.5mm; font-size:10pt; line-height:1.55; box-sizing:border-box; border-bottom:1px dotted #ccc; padding:1.2mm 0; overflow:hidden; }
.bd { flex:0 0 6.2mm; height:6.2mm; border-radius:50%; color:#fff; font-weight:800; font-size:8.6pt; display:flex; align-items:center; justify-content:center; }
.tipk { font-size:8.6pt; color:rgb(23,69,69); background:#f4fbf9; border-radius:2mm; padding:1mm 2.5mm; margin-bottom:1mm; }
.ft { position:absolute; bottom:6mm; left:13mm; right:13mm; display:flex; justify-content:space-between; font-size:8.5pt; color:rgb(140,153,163); }
.ft b { color:${TEAL}; }
table.a { border-collapse:collapse; width:100%; font-size:8.6pt; } table.a td { border:1px solid #bbb; padding:0.9mm 1.4mm; }
.sl { font-size:8.6pt; line-height:1.45; border-bottom:1px dotted #ccc; padding:1mm 0; } .sl .ln { padding-left:3mm; } .sl .memo { color:#666; font-size:7.8pt; }
@media screen { body { background:#e5e7eb; } .page { margin:0 auto 6mm; background:#fff; box-shadow:0 2px 10px rgba(0,0,0,.15); } }
`;
function kPage(o, inner, pno, tot, first, last) {
  const hd = first ? `<div class="hd"><div>${pic(o.main, "f", HH[o.main.size] || 19)}</div><div class="t"><h1>${escH(o.title)}</h1><div class="sb">${escH(o.sub)}</div>
      <div class="mt">${escH(o.meta)} · 코드 ${fmt(o.code)}</div></div>
      <div><div class="pill">이름</div><div class="pill">날짜 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일</div></div><div class="stamp">참 잘했어요<span style="color:#999;font-weight:400">도장</span></div></div>` : "";
  const band = o.band.map((b) => `<div class="an" style="${b.left != null ? `left:${b.left}mm` : `right:${b.right}mm`}">${pic(b.a, b.view, b.h, b.flip, b.a.id === o.main.id)}</div>`).join("");
  return `<div class="page"><div class="lights">${lightsSvg()}</div><div class="frame">${hd}<div class="body" style="top:${first ? "33mm" : "4mm"}">${inner}</div>
    <div class="band"><div class="tr">${treeSvg("17mm")}</div>${band}${last ? "" : `<div class="cont">다음 쪽에 계속</div>`}</div></div>
    <div class="ft"><span>수학</span><b>${pno} / ${tot}</b><span>코드 ${fmt(o.code)}</span></div></div>`;
}
// 해설 칸 높이 어림으로 쪽 나누기(2단) — 생성 코드 chunk_sol 과 같음
function chunkSol(items, room = 168) {
  const h = (it) => 4.4 * (Math.max(1, Math.ceil(it.q.length / 40)) + (it.lines || []).length + 1) + 3.5;
  const pages = [];
  let cur = [[], []], colh = [0, 0], col = 0;
  for (const it of items) {
    const hh = h(it);
    if (colh[col] + hh > room) {
      if (col === 0) col = 1;
      else { pages.push(cur); cur = [[], []]; colh = [0, 0]; col = 0; }
    }
    cur[col].push(it); colh[col] += hh;
  }
  if (cur[0].length) pages.push(cur);
  return pages;
}
/** 인쇄할 HTML 한 벌. sheets: ["q","a","s"] (문제지 · 빠른정답 · 해설) */
export async function printHtml(S, main, pals, mode, sheets = ["q"]) {
  const v = await variantItems(S, main, mode);
  const sub = v.mode === "layout" ? "중1 일차방정식의 활용 · 5단계 100문항" : `중1 일차방정식의 활용 · ${v.name} 이야기 · 5단계 100문항`;
  const o = { code: S.code, title: v.title, sub, meta: "모두 100문제 (서답형 100)", main, band: bandLayout(main, pals) };
  const its = v.items, pages = [];
  if (sheets.includes("q")) {
    const groups = [];
    for (let i = 0; i < its.length;) { const n = groups.length ? 10 : 8; groups.push(its.slice(i, i + n)); i += n; }
    groups.forEach((g, pg) => {
      const half = Math.ceil(g.length / 2), hh = ((pg === 0 ? 200 : 228) / Math.max(half, 1)).toFixed(1);
      const col = (lst) => lst.map((it) => `<div class="it" style="height:${hh}mm"><div class="bd" style="background:${DOTS[(it.no - 1) % 4]}">${it.no}</div>
        <div class="tx">${M(it.q)}<div style="text-align:right;margin-top:1mm">답: __________</div></div></div>`).join("");
      const st = g[0].st;
      const tip = `<div class="tipk"><b>${st}단계 · ${escH(S.stages[st] || "")}</b> — ${M((v.tips || {})[st] || "")}</div>`;
      pages.push(kPage(o, tip + `<div class="cols"><div>${col(g.slice(0, half))}</div><div>${col(g.slice(half))}</div></div>`, pg + 1, groups.length, pg === 0, pg === groups.length - 1));
    });
  }
  if (sheets.includes("a")) {
    const rows = Array.from({ length: 25 }, (_, r) => "<tr>" + [0, 1, 2, 3].map((c) => { const it = its[c * 25 + r]; return it ? `<td><b>${it.no}.</b> ${M(it.ans)}</td>` : "<td></td>"; }).join("") + "</tr>").join("");
    pages.push(kPage({ ...o, title: "빠른 정답 — " + o.title }, `<table class="a">${rows}</table>`, 1, 1, true, true));
  }
  if (sheets.includes("s")) {
    const sp = chunkSol(its);
    const cell = (it) => `<div class="sl"><b>${it.no}.</b> ${M(it.q)}${(it.lines || []).map((l) => `<div class="ln">${M(l.s)}${l.memo ? ` <span class="memo">(${M(l.memo)})</span>` : ""}</div>`).join("")}<div><b>답: ${M(it.ans)}</b></div></div>`;
    sp.forEach(([L, R], i) => pages.push(kPage({ ...o, title: "해설 — " + o.title }, `<div class="cols"><div>${L.map(cell).join("")}</div><div>${R.map(cell).join("")}</div></div>`, i + 1, sp.length, i === 0, i === sp.length - 1)));
  }
  // 칸에 넘치는 문항은 글자를 조금씩 줄인다(문항 자리는 그대로)
  const fit = `<script>(function(){function f(){document.querySelectorAll('.it').forEach(function(e){var s=10;while(e.scrollHeight>e.clientHeight+1&&s>7.4){s-=0.3;e.style.fontSize=s+'pt';e.style.lineHeight='1.42';}});document.body.dataset.ready='1';}
    var imgs=[].slice.call(document.images),n=imgs.length;if(!n)return f();imgs.forEach(function(i){if(i.complete){if(--n===0)f();}else{i.onload=i.onerror=function(){if(--n===0)f();};}});})();<\/script>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escH(o.title)}</title><style>${CSS}</style></head><body>${pages.join("")}${fit}</body></html>`;
}

// ───────────────────────────── 화면
const GROUP_TABS = [["all", "전체"], ...GROUPS.map((g) => [g.id, g.id === "extra" ? "키위새 · 그 밖" : g.name])];
const thumb = (a, h = 64) => (a.img === "pet" ? `<img src="${animalImg(a, "f")}" alt="" loading="lazy" style="height:${h}px;width:auto">` : art(a.id, { h: h + "px" }));
const tag = (a, mode) => (!printable(a) ? `<span class="aptag f">흑백 흐림</span>` : mode === "layout" ? "" : a.text === false ? `<span class="aptag">레이아웃만</span>` : a.text === "group" || mode === "group" ? `<span class="aptag g">${escH(a.gname)}</span>` : "");

export async function animalView(ctx, code) {
  const { view, $, $$, esc, toast, api } = ctx;
  const S = animalSetOf(String(code || "").toUpperCase());
  if (!S) {
    view.innerHTML = `<div class="card"><h2>🐾 동물 버전 출력</h2><p class="sub">동물 버전으로 찍을 수 있는 프린트예요 — 프린트를 고르세요.</p>
      <div class="chips">${ANIMAL_SETS.map((s) => `<a class="chip" href="#/tt/animal/${s.code}">${esc(s.title.replace("키위새 ", ""))} <span class="code sub small">${fmt(s.code)}</span></a>`).join("")}</div></div>`;
    return;
  }
  let p = null;
  try { p = await api("prints/" + S.code); } catch { p = null; }
  const st = { mode: "species", main: animalById("kiwi"), pals: [animalById("golden-retriever"), animalById("calico")], tab: "all", q: "", sheets: new Set(["q"]), who: new Set() };
  try { const s0 = JSON.parse(localStorage.getItem("tt:animal") || "null"); if (s0) { st.mode = s0.mode || st.mode; st.main = animalById(s0.main) || st.main; st.pals = (s0.pals || []).map(animalById).filter(Boolean).slice(0, 2); if (st.pals.length < 2) st.pals = [animalById("golden-retriever"), animalById("calico")]; } } catch { /* */ }
  const okP = (a) => (a && printable(a) ? a : null);
  st.main = okP(st.main) || animalById("kiwi");
  st.pals = st.pals.map(okP).filter(Boolean);
  while (st.pals.length < 2) st.pals.push(randomCombo(Math.random, 1, "species", { print: true }).pals[0]);
  const save = () => { try { localStorage.setItem("tt:animal", JSON.stringify({ mode: st.mode, main: st.main.id, pals: st.pals.map((a) => a.id) })); } catch { /* */ } };
  view.innerHTML = `
    <div class="row ptitle"><h1 style="margin-right:auto">🐾 동물 버전 출력 <span class="sub small">${esc(S.title.replace("키위새 ", ""))} · 코드 ${fmt(S.code)}</span></h1>
      <a class="btn ghost small" href="#/tt/print/${S.code}">프린트 화면</a></div>
    <div class="card apbox">
      <div class="row"><b>방식</b><div id="apMode"></div></div>
      <div class="row" style="margin-top:8px"><b>찍을 것</b>
        <label class="small"><input type="checkbox" data-sh="q" checked> 문제지</label><label class="small"><input type="checkbox" data-sh="a"> 빠른 정답</label><label class="small"><input type="checkbox" data-sh="s"> 해설</label>
        <span class="sub small">코드는 키위새판과 같아요(${fmt(S.code)}) — 문항 자리가 같아 그대로 채점해요</span></div>
      <div class="apcombo" id="apCombo"></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="apRand">🎲 랜덤 조합</button><button class="btn ghost" id="apPals">함께 나올 동물만 바꾸기</button>
        <span style="margin-left:auto"></span><button class="btn ghost" id="apPrev">미리 보기</button><button class="btn" id="apPrint">인쇄</button></div>
      ${p && p.targets && p.targets.length ? `<div class="row" style="margin-top:10px"><b>받는 학생</b><div class="chips" id="apWho">${p.targets.map((t) => `<button type="button" class="chip pick" data-sid="${t.id}">${esc(t.name)}</button>`).join("")}</div>
        <span class="sub small">고르면 채점 화면이 이 버전 글로 보여요</span></div>` : ""}
    </div>
    <div class="card"><div class="row"><div id="apTabs"></div><input class="tin" id="apQ" placeholder="이름으로 찾기" style="max-width:200px"></div>
      <p class="sub small" style="margin:6px 0 0">누르면 주인공 · <b>Shift</b>를 누른 채 누르면 함께 나올 동물로. 「레이아웃만」 딱지가 붙은 동물은 그림만 바뀌고 글은 일반판이에요.</p>
      <div class="apgrid" id="apGrid"></div></div>
    <div class="card" id="apPrevBox" hidden><iframe id="apFrame" title="미리 보기" style="width:100%;height:80vh;border:0;background:#e5e7eb"></iframe></div>
    <div class="apshow" id="apShow" hidden></div>`;
  const segMode = () => {
    $("#apMode").innerHTML = `<div class="seg">${["layout", "species", "group"].map((m) => `<button type="button" class="${st.mode === m ? "on" : ""}" data-m="${m}">${MODE_NAME[m]}</button>`).join("")}</div>`;
    $$("#apMode [data-m]").forEach((b) => (b.onclick = () => { st.mode = b.dataset.m; save(); draw(); }));
  };
  const drawCombo = () => {
    const m = effMode(st.main, st.mode);
    const card = (a, role) => `<div class="apcard ${role === "주인공" ? "main" : ""}"><div class="apimg">${thumb(a, role === "주인공" ? 110 : 80)}</div><div class="apnm">${esc(a.name)}</div><div class="sub small">${role}</div></div>`;
    $("#apCombo").innerHTML = `${card(st.main, "주인공")}${st.pals.map((a) => card(a, "함께")).join("")}
      <div class="apnote small">${m === "layout" ? (st.mode === "layout" ? "글은 일반판 그대로 · 그림만 동물" : `<b>${esc(st.main.name)}</b>은 문제 표현이 어색해 <b>레이아웃만</b> 바꿔요`)
        : `문제 글: 「${esc(textName(st.main, m))}」${m === "group" && st.mode === "species" ? " (무리 이름으로)" : ""} — 예) ${esc(sampleQ)}`}</div>`;
  };
  let sampleQ = "";
  const refreshSample = async () => {
    const v = await variantItems(S, st.main, st.mode);
    const it = v.items[Math.min(v.items.length - 1, 20)];
    sampleQ = it ? it.q.replace(/[{}‹›`]/g, "").slice(0, 70) + (it.q.length > 70 ? "…" : "") : "";
    drawCombo();
  };
  const drawTabs = () => {
    $("#apTabs").innerHTML = `<div class="seg">${GROUP_TABS.map(([k, n]) => `<button type="button" class="${st.tab === k ? "on" : ""}" data-t="${k}">${esc(n)}</button>`).join("")}</div>`;
    $$("#apTabs [data-t]").forEach((b) => (b.onclick = () => { st.tab = b.dataset.t; drawTabs(); drawGrid(); }));
  };
  const drawGrid = () => {
    const q = st.q.trim();
    const list = ANIMALS.filter((a) => (st.tab === "all" || a.g === st.tab) && (!q || a.name.includes(q) || a.gname.includes(q)));
    $("#apGrid").innerHTML = list.map((a) => `<button type="button" class="aptile ${a.id === st.main.id ? "on" : ""} ${st.pals.some((x) => x.id === a.id) ? "pal" : ""} ${printable(a) ? "" : "off"}" data-a="${a.id}"
      title="${esc(a.name)}${printable(a) ? "" : " — 흑백으로 뽑으면 흐려서 프린트에서는 빼 두었어요(그림을 고쳐 넣으면 고를 수 있어요)"}" ${printable(a) ? "" : "disabled"}>
      <div class="apimg">${thumb(a, 58)}</div><div class="apnm">${esc(a.name)}</div>${tag(a, st.mode)}</button>`).join("") || `<div class="empty">찾는 동물이 없어요</div>`;
    $$("#apGrid [data-a]").forEach((b) => (b.onclick = (e) => {
      const a = animalById(b.dataset.a);
      if (e.shiftKey) { st.pals = [a, ...st.pals.filter((x) => x.id !== a.id && x.id !== st.main.id)].slice(0, 2); }
      else { st.main = a; st.pals = st.pals.filter((x) => x.id !== a.id); while (st.pals.length < 2) st.pals.push(randomCombo(Math.random, 1, "species", { print: true }).pals[0]); }
      save(); draw();
    }));
  };
  const draw = () => { segMode(); drawGrid(); refreshSample(); if (!$("#apPrevBox").hidden) preview(); };
  $("#apQ").oninput = (e) => { st.q = e.target.value; drawGrid(); };
  $$("[data-sh]").forEach((c) => (c.onchange = () => { if (c.checked) st.sheets.add(c.dataset.sh); else st.sheets.delete(c.dataset.sh); if (!$("#apPrevBox").hidden) preview(); }));
  $$("#apWho [data-sid]").forEach((b) => (b.onclick = () => { const id = +b.dataset.sid; if (st.who.has(id)) st.who.delete(id); else st.who.add(id); b.classList.toggle("on", st.who.has(id)); }));
  const html = () => printHtml(S, st.main, st.pals, st.mode, [...st.sheets].sort((x, y) => "qas".indexOf(x) - "qas".indexOf(y)));
  async function preview() {
    $("#apPrevBox").hidden = false;
    $("#apFrame").srcdoc = await html();
  }
  $("#apPrev").onclick = () => { preview(); setTimeout(() => $("#apPrevBox").scrollIntoView({ behavior: "smooth" }), 50); };
  $("#apPrint").onclick = async () => {
    if (!st.sheets.size) return toast("찍을 것을 골라 주세요");
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
    document.body.appendChild(f);
    f.srcdoc = await html();
    await new Promise((r) => { const t0 = Date.now(); const tick = () => { const d = f.contentDocument; if ((d && d.body && d.body.dataset.ready) || Date.now() - t0 > 8000) r(); else setTimeout(tick, 120); }; f.onload = tick; });
    f.contentWindow.focus();
    f.contentWindow.print();
    setTimeout(() => f.remove(), 60000);
    if (st.who.size) {
      try { await api(`prints/${S.code}/variant`, { students: [...st.who], animal: st.main.id, mode: effMode(st.main, st.mode), pals: st.pals.map((a) => a.id) }); toast(`받는 학생 ${st.who.size}명에게 「${st.main.name}」 버전으로 기록했어요`); }
      catch (e) { toast(e.message, 5000); }
    }
  };
  // 🎲 랜덤 조합 — 화면 가득: 동물들이 돌다가 주인공 · 함께 나올 동물이 멈춤
  $("#apRand").onclick = () => spin(st.mode === "layout" ? "species" : st.mode, false);
  $("#apPals").onclick = () => spin(null, true);
  function spin(textMode, palsOnly) {
    const combo = randomCombo(Math.random, 2, textMode || "species", { print: true });
    if (!palsOnly) st.main = combo.main;
    st.pals = combo.pals.filter((a) => a.id !== st.main.id).slice(0, 2);
    while (st.pals.length < 2) st.pals.push(randomCombo(Math.random, 1, "species", { print: true }).pals[0]);
    const box = $("#apShow");
    box.hidden = false;
    box.innerHTML = `<div class="apshow-in"><div class="apslots">${(palsOnly ? [1, 2] : [0, 1, 2]).map((i) => `<div class="apslot ${i === 0 ? "main" : ""}" data-i="${i}"><div class="apimg"></div><div class="apnm"></div></div>`).join("")}</div>
      <div class="sub" style="margin-top:14px">아무 데나 누르면 닫혀요</div></div>`;
    const slots = $$(".apslot", box), final = [st.main, ...st.pals];
    slots.forEach((el, k) => {
      const i = +el.dataset.i, stop = 900 + k * 650;
      const t0 = performance.now();
      const step = () => {
        const done = performance.now() - t0 > stop;
        const P = ANIMALS.filter(printable), a = done ? final[i] : P[Math.floor(Math.random() * P.length)];
        $(".apimg", el).innerHTML = thumb(a, i === 0 ? 220 : 150);
        $(".apnm", el).textContent = a.name;
        el.classList.toggle("stop", done);
        if (!done) setTimeout(step, 70 + (performance.now() - t0) / 18);
      };
      step();
    });
    box.onclick = () => { box.hidden = true; };
    save(); draw();
  }
  drawTabs();
  draw();
}
