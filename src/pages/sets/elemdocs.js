// ashrain.out — 컨셉 문제 초등부: 문제지 · 해설지 HTML (인쇄 창 · 해설지 바로 보기)
// 세트 JSON(public/concept-sets/elem/NN.json — printav/cbuild.py)의 문항(av: 발문 · 방침 · 판서 줄 · 답 · 그림 DSL)에서 바로 만든다 —
// 저장소에 인쇄 HTML 을 따로 두지 않는다. 그림은 화면과 같은 그림 DSL 을 흑백 팔레트로 찍은 SVG(frames/avfig.jsx), 그림이 차지하는 네모만 잘라 쓴다.
// 이름 자리(＿＿)는 부르는 쪽이 이미 보는 사람 이름으로 채운 세트를 넘긴다(common.viewerSet).
// 흑백 인쇄: 색으로만 가르는 표시가 없게 — 메모는 왼쪽 세로줄 + 작은 회색 글자, 답 · 단계 머리는 굵게.
// 해설지는 「해설지 바로 보기」(SolView)가 그대로 펼친다 — 빠른 정답의 번호 칸(.keyt td.n = 문항 차례 no) · 문항 자리 id="s-<id>".
import { mathHtml, AV_PRINT_FONTS, fmtCode } from "../../features/display/frames/avprint.js";
import { figSvg, PRINT_C } from "../../features/display/frames/avfig.jsx";
import { dslBox } from "../../features/display/frames/figdsl.jsx";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const MM = 0.165;          // 그림 DSL 한 칸 → mm (660 칸 ≈ 109 mm)

/** 그림 SVG — 그림이 차지하는 네모만(viewBox 잘라 내기) · 폭 mm */
export function figHtml(av, when, maxW = 110) {
  if (!av?.fig || av.fig.kind !== "dsl") return { html: "", w: 0, h: 0 };
  let s = figSvg(av, when, PRINT_C);
  if (!s) return { html: "", w: 0, h: 0 };
  const b = dslBox(av.fig);
  const pad = 6;
  const x0 = Math.floor(b.x0 - pad), y0 = Math.floor(b.y0 - pad), w = Math.ceil(b.x1 - b.x0 + pad * 2), h = Math.ceil(b.y1 - b.y0 + pad * 2);
  s = s.replace(/viewBox="[^"]*"/, `viewBox="${x0} ${y0} ${w} ${h}"`);
  let mw = w * MM, mh = h * MM;
  const cap = w / h < 1.35 ? Math.min(maxW, 62) : maxW;            // 시계 · 그림처럼 네모난 것은 작게, 표 · 막대처럼 넓은 것은 넓게
  if (mw > cap) { mh *= cap / mw; mw = cap; }
  if (mh > 70) { mw *= 70 / mh; mh = 70; }
  return { html: s.replace(/<svg\b/, `<svg style="width:${mw.toFixed(1)}mm;height:${mh.toFixed(1)}mm"`), w: mw, h: mh };
}

const CSS = (code) => `@page{size:A4;margin:12mm 13mm 13mm 13mm;
@top-right{content:"코드 ${fmtCode(code)}";font-family:'Noto Sans KR',sans-serif;font-size:8pt;color:#666;vertical-align:bottom;padding-bottom:2mm}
@bottom-center{content:"@ashrain.out  ·  " counter(page);font-family:'Noto Sans KR',sans-serif;font-size:7.5pt;color:#666;letter-spacing:.4px}}
@page:first{@top-right{content:none}}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{font-family:'Noto Sans KR',sans-serif;color:#111;font-size:10pt;line-height:1.6;word-break:keep-all;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.mi{font-family:'Noto Serif','Times New Roman',serif;font-style:italic;font-weight:400;padding:0 .04em}
b .mi{font-weight:400}
.fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.08;font-size:.84em;margin:0 .35mm}
.fr>.n{border-bottom:.22mm solid currentColor;padding:0 .6mm .15mm}
.fr>.d{padding:.15mm .6mm 0}
sup,sub{font-size:.68em;line-height:0}
svg{display:block}
.hd{display:flex;align-items:flex-end;justify-content:space-between;gap:6mm;border-bottom:.5mm solid #222;padding:0 0 2.2mm;margin:0 0 3mm}
.hd .t1{font-size:15pt;font-weight:700;letter-spacing:-.01em;line-height:1.3}
.hd .t2{font-size:8.6pt;color:#555;margin-top:.8mm}
.hd .hr{text-align:right;flex:none}
.hd .code{font-size:8pt;color:#555}
.hd .who{font-size:9pt;color:#333;margin-top:1.6mm;white-space:nowrap}
.hd .who u{display:inline-block;width:24mm;border-bottom:.25mm solid #777;margin:0 3mm 0 1.2mm;text-decoration:none}
.stg{display:flex;align-items:baseline;gap:2.4mm;padding:1.2mm 2.4mm;border:.3mm solid #444;border-radius:1.6mm;margin:3mm 0 2mm;font-size:9pt;break-after:avoid}
.stg .sn{font-weight:700;font-size:10pt;white-space:nowrap}
.no{display:inline-block;min-width:8mm;font-weight:700}
.opts{display:flex;flex-wrap:wrap;gap:1mm 5mm;margin:1.2mm 0 0 8mm;font-size:9.6pt}
.opts span{white-space:nowrap}
.fig{margin:1.6mm 0 0 8mm}
.q{break-inside:avoid;border-top:.25mm solid #aaa;padding:2.2mm .6mm 2.6mm}
.q.side{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:5mm;align-items:start}
.q.side .fig{margin:0}
.ab{margin:2mm 0 0 8mm;font-size:9pt;color:#333;display:flex;flex-wrap:wrap;gap:1.5mm 6mm}
.ab span{display:inline-flex;align-items:flex-end;gap:1.5mm}
.ab u{display:inline-block;width:34mm;border-bottom:.25mm solid #777;text-decoration:none}
.ab i{font-style:normal;color:#666}
`;
const S_CSS = `.keyt{width:100%;border-collapse:collapse;margin:0 0 4mm;font-size:8.8pt;break-inside:avoid}
.keyt td{border:.25mm solid #555;padding:.8mm 1.4mm;vertical-align:middle}
.keyt td.n{width:9mm;text-align:center;font-weight:700;background:#f1f1f1}
.keyt td.a{min-width:0}
.keyt td.a small{color:#666;margin-right:1.2mm}
.sol{break-inside:avoid;border-top:.25mm solid #aaa;padding:2.2mm .6mm 2.6mm}
.sol.side{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:5mm;align-items:start}
.sol.side .fig{margin:1mm 0 0}
.sq{font-size:9pt;color:#333;line-height:1.6}
.sq .no{color:#111}
.lb{display:inline-block;font-size:7.6pt;font-weight:700;border:.25mm solid #555;border-radius:1mm;padding:0 1.2mm;margin-right:1.6mm;line-height:1.5;vertical-align:.1em}
.sp{font-size:9pt;margin:1mm 0 .6mm;color:#222}
.sl{margin:0;padding:0 0 0 2mm;list-style:none}
.sl li{font-size:9.6pt;line-height:1.72;padding-left:2mm}
.memo{display:inline-block;font-size:7.8pt;color:#555;margin-left:2.6mm;padding-left:1.6mm;border-left:.35mm solid #888;line-height:1.35}
.ck{font-size:8.8pt;color:#333;margin:.8mm 0 0}
.sa{margin-top:.8mm;font-size:9.8pt;font-weight:700}
`;

function head(title, css) {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title>`
    + AV_PRINT_FONTS.map((u) => `<link rel="stylesheet" href="${u}">`).join("") + `<style>${css}</style></head>`;
}
function header(set, kind, who) {
  return `<header class="hd"><div class="hl"><div class="t1">${esc(set.title)}</div>`
    + `<div class="t2">컨셉 문제 초등부 · ${esc(set.grade || "")} · ${kind} · ${set.items.length}문항</div></div>`
    + `<div class="hr"><div class="code">코드 ${fmtCode(set.code)}</div>${who ? '<div class="who">이름<u></u>날짜<u></u></div>' : ""}</div></header>`;
}
/** 단계가 바뀔 때마다 머리 띠 — 단계가 하나뿐이거나 단계가 섞여 나오는 세트(연습 테스트처럼 단원이 번갈아)는 띠 없이 */
function withStages(set, f) {
  let runs = 0, prev = null;
  for (const it of set.items) { if (it.av?.st !== prev) { runs++; prev = it.av?.st; } }
  const many = Object.keys(set.stages || {}).length > 1 && runs === Object.keys(set.stages || {}).length;
  let cur = null, out = "";
  for (const it of set.items) {
    const st = it.av?.st;
    if (many && st !== cur) {
      cur = st;
      out += `<div class="stg"><span class="sn">${st}단계 · ${esc(set.stages[String(st)] || "")}</span></div>`;
    }
    out += f(it);
  }
  return out;
}
/** 발문 — 보기는 따로(opt), 아니면 문항 글 그대로 */
const stemOf = (it) => it.stem || it.av.q;
const optsHtml = (it) => (it.a?.k === "opt" && (it.a.o || []).some((o) => o.t)
  ? `<div class="opts">${it.a.o.map((o) => `<span>${esc(o.m)} ${mathHtml(o.t)}</span>`).join("")}</div>` : "");
function blanks(it) {
  const a = it.a || {};
  if (a.k === "multi") {
    return `<div class="ab">${(a.parts || []).map((p) => `<span>${mathHtml(p.l || "")}${p.k === "open" ? "<i>(그리기 · 쓰기)</i>" : "<u></u>"}${p.u ? esc(p.u) : ""}</span>`).join("")}</div>`;
  }
  if (a.k === "open") return `<div class="ab"><span><i>✍ 종이에 그리거나 써 보세요</i></span></div>`;
  return `<div class="ab"><span>답<u></u>${a.u ? esc(a.u) : ""}</span></div>`;
}

/* ══════════ 문제지 ══════════ */
export function problemsHtml(set) {
  const body = withStages(set, (it) => {
    const F = figHtml(it.av, "q", 100);
    const side = F.html && F.w <= 62;
    const text = `<div class="tx"><div class="qt"><span class="no">${esc(it.lab)}.</span>${mathHtml(stemOf(it))}</div>${optsHtml(it)}${blanks(it)}</div>`;
    return side ? `<div class="q side">${text}<div class="fig">${F.html}</div></div>`
      : `<div class="q">${text.replace(/<div class="ab">/, `${F.html ? `<div class="fig">${F.html}</div>` : ""}<div class="ab">`)}</div>`;
  });
  return head(`${set.short} 문제지`, CSS(set.code)) + `<body><div class="av av-p">${header(set, "문제지", true)}${body}</div></body></html>`;
}

/* ══════════ 해설지 ══════════ */
export function solutionsHtml(set) {
  const rows = [];
  for (let i = 0; i < set.items.length; i += 4) rows.push(set.items.slice(i, i + 4));
  const key = `<table class="keyt"><tbody>${rows.map((r) => `<tr>${r.map((it) => `<td class="n">${it.no}</td><td class="a">${it.lab !== String(it.no) ? `<small>${esc(it.lab)}</small>` : ""}${mathHtml(it.av.ans)}</td>`).join("")}${"<td></td><td></td>".repeat(4 - r.length)}</tr>`).join("")}</tbody></table>`;
  const body = withStages(set, (it) => {
    const av = it.av;
    const F = figHtml(av, "end", 90);
    const side = F.html && F.w <= 58;
    const lines = av.lines.map((ln) => `<li>${mathHtml(ln.s)}${ln.memo ? `<span class="memo">${mathHtml(ln.memo)}</span>` : ""}</li>`).join("");
    const text = `<div class="st"><div class="sq"><span class="no">${esc(it.lab)}.</span>${mathHtml(stemOf(it))}</div>${optsHtml(it)}`
      + `<div class="sp"><span class="lb">방침</span>${mathHtml(av.plan)}</div><ol class="sl">${lines}</ol>`
      + (it.check ? `<div class="ck"><span class="lb">확인</span>${mathHtml(it.check)}</div>` : "")
      + `<div class="sa"><span class="lb">답</span>${mathHtml(av.ans)}</div></div>`;
    return `<div class="sol${side ? " side" : ""}" id="s-${esc(it.id)}">${text}${F.html ? `<div class="fig">${F.html}</div>` : ""}</div>`;
  });
  return head(`${set.short} 해설지`, CSS(set.code) + S_CSS) + `<body><div class="av av-s">${header(set, "해설지", false)}${key}${body}</div></body></html>`;
}

/** 문서 하나 — doc: problems · solutions */
export function elemDocHtml(set, doc) {
  if (doc === "problems") return problemsHtml(set);
  if (doc === "solutions") return solutionsHtml(set);
  throw new Error(`알 수 없는 문서: ${doc}`);
}
