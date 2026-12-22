// 강사도구 학부모 보고서 — 인쇄용 HTML 문서 짜기(순수 함수: 글 · 숫자 → HTML 글자). 브라우저 「인쇄 → PDF로 저장」으로 내보낸다.
// 2026-12-01 섹션 방식: 보고서는 섹션(SECTIONS)을 고른 차례대로 흘려 넣고, 문서 안 작은 스크립트가 A4 쪽으로 나눈다(넘치면 다음 쪽).
//   강사는 1차 생성(미리 보기) 뒤 섹션을 빼거나 더하고 차례를 바꾼다. 자가진단 용지는 늘 마지막 앞뒤 한 장(학생용이 홀수 쪽).
// 「성적표」가 아니다: 수업 중 연습 기록이라는 말을 문서에 늘 적는다.
// 원천(매쓰플랫 · 강사도구 · 교재)은 강사만 고르고 보며, 문서에는 어디서 온 숫자인지 적지 않는다.

import { gradeWords } from "./curriculum.js";
import { qrSvg } from "../../../lib/qrmatrix.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c || "");
const md = (d) => (d ? `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : "");
const pct = (v) => (v == null ? "–" : `${v}%`);
export const REASON_C = { fixed: "#16a34a", still: "#d97706", repeat: "#dc2626", taught: "#2563eb", praise: "#0f766e" };
// 팔레트 — 컬러와 흑백(d.mono). 흑백은 회색 단계 + 무늬(「pat:이름」 → 문서 안 SVG 무늬)로 색 없이도 가려지게
const PAL = {
  color: {
    C: { ext: "#94a3b8", prints: "#0f766e", books: "#d97706", wrong: "#e76f51", soft: "#f1f5f9", ink: "#1f2937", mute: "#64748b", line: "#e2e8f0" },
    DIFF: { 하: "#99f6e4", 중: "#2dd4bf", 상: "#0f766e", 모름: "#e2e8f0" },
    // 단원 색 — 띠그래프 두 개가 같은 단원을 같은 색으로
    UNIT: ["#0f766e", "#2563eb", "#d97706", "#9333ea", "#dc2626", "#0891b2", "#65a30d", "#db2777", "#475569", "#ca8a04", "#4f46e5", "#16a34a"],
    // 학년 · 학기 색 — 낮은 학기는 옅게, 높은 학기는 짙게
    GRADE: ["#ccfbf1", "#99f6e4", "#5eead4", "#2dd4bf", "#14b8a6", "#0d9488", "#0f766e", "#115e59", "#134e4a"],
    REST: "#cbd5e1", REASON: REASON_C,
    words: { same: "같은 색", trend: "초록 선", up: "빨간 숫자" },
  },
  mono: {
    C: { ext: "#9ca3af", prints: "#111827", books: "#6b7280", wrong: "#374151", soft: "#f3f4f6", ink: "#111827", mute: "#4b5563", line: "#d1d5db" },
    DIFF: { 하: "#e5e7eb", 중: "#9ca3af", 상: "#374151", 모름: "pat:dot" },
    UNIT: ["#1f2937", "#9ca3af", "pat:diag", "#d1d5db", "pat:cross", "#4b5563", "pat:horz", "#f3f4f6", "pat:vert", "#6b7280", "pat:dot", "pat:rdiag"],
    GRADE: ["#f3f4f6", "#e5e7eb", "#d1d5db", "#9ca3af", "#6b7280", "#4b5563", "#374151", "#1f2937", "#111827"],
    REST: "pat:dot", REASON: { fixed: "#111827", still: "#4b5563", repeat: "#4b5563", taught: "#6b7280", praise: "#374151" },
    words: { same: "같은 무늬", trend: "실선", up: "밑줄 친 숫자" },
  },
};
let P = PAL.color, C = P.C, DIFF_C = P.DIFF, UNIT_C = P.UNIT, GRADE_C = P.GRADE;
const usePalette = (mono) => { P = mono ? PAL.mono : PAL.color; ({ C, DIFF: DIFF_C, UNIT: UNIT_C, GRADE: GRADE_C } = P); };
// 무늬 — SVG 채우기와 CSS 배경(범례 네모)
const PAT = {
  diag: ["<path d='M-1 1l2-2M0 6l6-6M5 7l2-2' stroke='#111' stroke-width='1.2'/>", "repeating-linear-gradient(45deg,#111 0 1.2px,#fff 1.2px 4px)"],
  rdiag: ["<path d='M-1 5l2 2M0 0l6 6M5 -1l2 2' stroke='#111' stroke-width='1.2'/>", "repeating-linear-gradient(-45deg,#111 0 1.2px,#fff 1.2px 4px)"],
  cross: ["<path d='M-1 1l2-2M0 6l6-6M5 7l2-2M-1 5l2 2M0 0l6 6M5 -1l2 2' stroke='#111' stroke-width='.9'/>", "repeating-linear-gradient(45deg,#111 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,#111 0 1px,#fff 1px 4px)"],
  horz: ["<path d='M0 3h6' stroke='#111' stroke-width='1.3'/>", "repeating-linear-gradient(0deg,#111 0 1.3px,#fff 1.3px 4px)"],
  vert: ["<path d='M3 0v6' stroke='#111' stroke-width='1.3'/>", "repeating-linear-gradient(90deg,#111 0 1.3px,#fff 1.3px 4px)"],
  dot: ["<circle cx='3' cy='3' r='1.1' fill='#111'/>", "radial-gradient(#111 1px,#fff 1.2px) 0 0/4px 4px"],
};
const fillOf = (c) => (String(c).startsWith("pat:") ? `url(#pt-${c.slice(4)})` : c);
const cssOf = (c) => (String(c).startsWith("pat:") ? PAT[c.slice(4)][1] : c);
const isDark = (c) => !String(c).startsWith("pat:") && /^#(0|1|2|3|4)/i.test(c) && !/^#(9|a|b|c|d|e|f)/i.test(c);
const patDefs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(PAT).map(([k, [g]]) => `<pattern id="pt-${k}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/>${g}</pattern>`).join("")}</defs></svg>`;

// ───────────────────────────── 섹션 — 차례 · 기본으로 넣을지. 보고서마다 options.sections 로 빼고 더하고 차례를 바꾼다.
export const SECTIONS = [
  { id: "kpi", label: "한눈에 숫자", on: true },
  { id: "gyeokeon", label: "이번 기간의 격언 그림", on: true },
  { id: "comment", label: "선생님 코멘트", on: true },
  { id: "change", label: "두 달 사이의 변화", on: true },
  { id: "units", label: "단원별 분석", on: true },
  { id: "errors", label: "틀린 문제의 모양", on: true },
  { id: "excerpts", label: "풀이 발췌", on: true },
  { id: "teacher", label: "선생님의 고민 · 프린트를 내는 방식", on: true },
  { id: "printlog", label: "프린트별 기록과 선생님 분석", on: true },
  { id: "grade", label: "학년 · 학기 비중(띠)", on: true },
  { id: "months", label: "달마다 푼 문항(꺾은선)", on: true },
  { id: "corr", label: "출제 비중과 오답률의 관계(점그래프)", on: true },
  { id: "bands", label: "단원별 출제 비중 · 오답 비중(띠 두 줄)", on: true },
  { id: "tests", label: "최근 6개월 테스트", on: true },
  { id: "focus", label: "집중 학습", on: true },
  { id: "flow", label: "수업 흐름", on: true },
  { id: "prints", label: "주요 출제 프린트", on: true },
  { id: "research", label: "함께 읽어 볼 연구", on: false },
  { id: "guide", label: "새 보고서 읽는 법", on: true },
  { id: "selfcheck", label: "자가진단 용지(앞뒤 1장)", on: true },
  { id: "wrongs", label: "오답이 모인 단원(막대)", on: false },
  { id: "table", label: "단원 표(비중 · 오답률 · 난이도)", on: false },
];
// 저장된 고름 [{id, on}] + 새로 생긴 섹션 → 전체 차례
export function sectionOrder(saved) {
  const out = [], seen = new Set();
  for (const x of saved || []) { const s = SECTIONS.find((y) => y.id === x.id); if (s && !seen.has(s.id)) { out.push({ id: s.id, label: s.label, on: !!x.on }); seen.add(s.id); } }
  // 저장한 차례에 없는(새로 생긴) 섹션은 기본 차례에서 바로 앞 섹션 뒤에 끼운다(맨 뒤로 몰리지 않게)
  SECTIONS.forEach((s, i) => {
    if (seen.has(s.id)) return;
    const prev = SECTIONS.slice(0, i).reverse().find((y) => seen.has(y.id));
    const at = prev ? out.findIndex((y) => y.id === prev.id) + 1 : 0;
    out.splice(at, 0, { id: s.id, label: s.label, on: s.on });
    seen.add(s.id);
  });
  return out;
}

// ───────────────────────────── 계산(그림에 쓰는 것)
// 단원 단위 줄(학년 · 학기 단원표에 맞춘 것; 범위 프린트는 「초6-2 1~6단원」, 못 맞춘 것은 프린트 제목) — curriculum.gradeBand 가 이미 모아 둠
export function unitRows(summary) {
  return (summary?.grades?.units || []).map((u) => ({ key: u.key, g: u.g, label: u.label, single: u.no != null, n: u.n, wrong: u.wrong || 0,
    rate: u.rate ?? (u.n ? Math.round((1000 * (u.wrong || 0)) / u.n) / 10 : 0) }));
}
// 띠그래프용 — 단원이 많으면 문항 수가 적은 것부터 「그 밖」으로(색 10개까지)
export function bandUnits(units, max = 10) {
  if (units.length <= max) return units.map((u) => ({ ...u }));
  const keep = new Set([...units].sort((a, b) => b.n - a.n).slice(0, max - 1).map((u) => u.key));
  const out = units.filter((u) => keep.has(u.key)).map((u) => ({ ...u }));
  const rest = units.filter((u) => !keep.has(u.key));
  out.push({ key: "__rest", g: "", label: `그 밖 ${rest.length}개`, n: rest.reduce((a, u) => a + u.n, 0), wrong: rest.reduce((a, u) => a + u.wrong, 0), rest: true });
  return out;
}
// 오답률(x, %)과 출제 비중(y, %)의 상관 — 「오답률이 높은 단원을 더 많이 냈는가」. 단원 하나로 맞춘 줄만(범위 프린트 · 못 찾은 이름은 빼고), 문항 3개 넘는 단원만.
// 단원이 셋보다 적으면 r 없음(그림도 안 그림)
export function corrOf(units) {
  const tot = units.reduce((a, u) => a + u.n, 0) || 1;
  const pts = units.filter((u) => u.single !== false && u.n >= 3).map((u) => ({ x: u.rate, y: Math.round((1000 * u.n) / tot) / 10, n: u.n }));
  if (pts.length < 3) return { pts, r: null, slope: null, icpt: null, verdict: "단원이 적어 관계를 보기 어려워요." };
  const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length, my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (const p of pts) { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; }
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const slope = sxx ? sxy / sxx : 0, icpt = my - slope * mx;
  const verdict = r >= 0.5 ? "오답률이 높은 단원을 더 많이 냈어요 — 틀린 곳을 다시 내는 수업이 숫자로 보여요."
    : r >= 0.2 ? "오답률이 높은 단원을 조금 더 많이 냈어요."
    : r > -0.2 ? "오답률과 출제 비중 사이에 뚜렷한 관계는 없어요 — 많이 틀린 단원이라고 더 내거나 덜 내지는 않았어요."
    : "오답률이 낮은 단원을 더 많이 냈어요 — 많이 연습한 단원일수록 덜 틀렸다고도 볼 수 있어요.";
  return { pts, r: Math.round(r * 100) / 100, slope, icpt, verdict, mx, my, few: pts.length < 5 };
}

// ───────────────────────────── 그림(SVG)
// 달마다 푼 문항 — 꺾은선. months = [{month, n(없으면 ext + prints + books), cur: 이 보고서 기간의 달}] — 이번 달 점은 채워서
const monthN = (m) => m.n ?? (m.ext || 0) + (m.prints || 0) + (m.books || 0);
export function monthChart(months, w = 330, h = 150) {
  const vals = months.map(monthN);
  const max = Math.max(1, ...vals);
  const X = (i) => 28 + (i + 0.5) * ((w - 36) / months.length), Y = (v) => 22 + (1 - v / max) * (h - 52);
  let g = `<line x1="22" x2="${w - 4}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.line}"/>`;
  const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
  if (months.length > 1) g += `<polyline points="${pts.join(" ")}" fill="none" stroke="${C.prints}" stroke-width="2.2" stroke-linejoin="round"/>`;
  vals.forEach((v, i) => {
    const cur = months[i].cur !== false;
    g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${cur ? 4.2 : 3.4}" fill="${cur ? C.prints : "#fff"}" stroke="${C.prints}" stroke-width="2"/>`;
    g += `<text x="${X(i).toFixed(1)}" y="${(Y(v) - 8).toFixed(1)}" font-size="${cur ? 10 : 9}" font-weight="700" text-anchor="middle" fill="${C.ink}">${v.toLocaleString("ko-KR")}</text>`;
    g += `<text x="${X(i).toFixed(1)}" y="${h - 14}" font-size="10" ${cur ? 'font-weight="700"' : ""} text-anchor="middle" fill="${cur ? C.ink : C.mute}">${+months[i].month.slice(5, 7)}월</text>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="달마다 푼 문항 수">${g}</svg>`;
}
// 띠 하나 — segs [{label, pct, color}], 넓은 칸에는 글자를 안에
function strip(segs, w = 640, h = 26, inside = 9) {
  let x = 0, g = "";
  for (const s of segs) {
    const ww = (s.pct / 100) * w; if (ww <= 0) continue;
    g += `<rect x="${x.toFixed(1)}" y="0" width="${ww.toFixed(1)}" height="${h}" fill="${fillOf(s.color)}" stroke="#fff" stroke-width="${P === PAL.mono ? 1 : 0}"/>`;
    if (s.pct >= inside) {
      const pat = String(s.color).startsWith("pat:"), tx = (x + ww / 2).toFixed(1);
      if (pat) g += `<rect x="${(x + ww / 2 - 17).toFixed(1)}" y="${h / 2 - 7}" width="34" height="13" rx="3" fill="#fff"/>`;     // 무늬 위 글자가 읽히게
      g += `<text x="${tx}" y="${h / 2 + 3.5}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${s.dark && !pat ? "#fff" : C.ink}">${esc(s.text ?? s.label)}</text>`;
    }
    x += ww;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="none" style="border-radius:6px;overflow:hidden;display:block">${g}</svg>`;
}
// 학년 · 학기 띠 — 띠 안에는 「초6-2 62%」, 아래 풀이에는 「초등 6학년 2학기 62%」. 못 찾은 것은 「그 밖」
export function gradeStrip(band) {
  const known = band.filter((b) => b.g);
  const segs = band.map((b) => {
    const i = known.indexOf(b), col = b.g ? GRADE_C[Math.min(GRADE_C.length - 1, Math.round((i + 1) * (GRADE_C.length - 1) / Math.max(1, known.length)))] : C.line;
    const dark = !!b.g && GRADE_C.indexOf(col) >= (P === PAL.mono ? 5 : 4);
    return { label: b.g ? gradeWords(b.g) || b.g : "그 밖", pct: b.pct, color: col, dark, text: `${b.g || "그 밖"} ${Math.round(b.pct)}%` };
  });
  return { svg: strip(segs, 640, 30, 11), segs };
}
const lg = (segs) => `<div class="lg wrap">${segs.map((s) => `<span><i style="background:${cssOf(s.color)}"></i>${esc(s.label)} <b>${Math.round(s.pct)}%</b></span>`).join("")}</div>`;
// 점그래프 — 가로: 처음 풀 때 오답률, 세로: 출제 비중. 점 하나 = 단원 하나(이름은 적지 않는다). 점선 = 평균, 초록 선 = 전체 흐름
export function corrChart(c, w = 640, h = 230) {
  const nice = (v) => { for (const st of [5, 10, 15, 20, 25]) if (v <= st * 4) return st * 4; return 100; };     // 눈금 네 칸이 5 · 10 · 15 … 로 떨어지게
  const maxX = nice(Math.max(...c.pts.map((p) => p.x), 0)), maxY = nice(Math.max(...c.pts.map((p) => p.y), 0));
  const L = 46, B = h - 34, T = 10, R = w - 12;
  const X = (x) => L + (x / maxX) * (R - L), Y = (y) => B - (y / maxY) * (B - T);
  let g = "";
  for (let i = 0; i <= 4; i++) {
    const xv = (maxX / 4) * i, yv = (maxY / 4) * i;
    g += `<line x1="${X(xv).toFixed(1)}" x2="${X(xv).toFixed(1)}" y1="${T}" y2="${B}" stroke="${C.soft}"/><text x="${X(xv).toFixed(1)}" y="${B + 12}" font-size="8.5" text-anchor="middle" fill="${C.mute}">${Math.round(xv)}%</text>`;
    g += `<line x1="${L}" x2="${R}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}" stroke="${C.soft}"/><text x="${L - 5}" y="${(Y(yv) + 3).toFixed(1)}" font-size="8.5" text-anchor="end" fill="${C.mute}">${Math.round(yv)}%</text>`;
  }
  g += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="${C.line}"/><line x1="${L}" x2="${L}" y1="${T}" y2="${B}" stroke="${C.line}"/>`;
  if (c.mx != null) {
    g += `<line x1="${X(c.mx).toFixed(1)}" x2="${X(c.mx).toFixed(1)}" y1="${T}" y2="${B}" stroke="${C.mute}" stroke-dasharray="3 3"/><line x1="${L}" x2="${R}" y1="${Y(c.my).toFixed(1)}" y2="${Y(c.my).toFixed(1)}" stroke="${C.mute}" stroke-dasharray="3 3"/>`;
    g += `<text x="${R - 4}" y="${T + 11}" font-size="8.5" text-anchor="end" fill="${C.wrong}">많이 틀린 단원을 · 많이 냄</text>`;
  }
  if (c.r != null) {
    // 흐름 선 — 그림 안에 들어오는 구간만
    const yAt = (x) => c.icpt + c.slope * x;
    let x0 = 0, x1 = maxX;
    if (c.slope) { const xa = (0 - c.icpt) / c.slope, xb = (maxY - c.icpt) / c.slope; x0 = Math.max(0, Math.min(xa, xb)); x1 = Math.min(maxX, Math.max(xa, xb)); }
    if (x1 > x0) g += `<line x1="${X(x0).toFixed(1)}" y1="${Y(yAt(x0)).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(yAt(x1)).toFixed(1)}" stroke="${C.prints}" stroke-width="2" opacity=".75"/>`;
  }
  for (const p of c.pts) g += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="5.5" fill="${C.wrong}" fill-opacity=".5" stroke="${C.wrong}" stroke-width="1.2"/>`;
  g += `<text x="${(L + R) / 2}" y="${h - 4}" font-size="9" text-anchor="middle" fill="${C.ink}">처음 풀 때 오답률 →</text>`;
  g += `<text x="12" y="${(T + B) / 2}" font-size="9" text-anchor="middle" fill="${C.ink}" transform="rotate(-90 12 ${(T + B) / 2})">출제 비중 →</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="오답률과 출제 비중">${g}</svg>`;
}
// 가로 막대 한 줄
const hbar = (v, max, color, w = 110) => {
  const bw = max ? Math.max(v ? 2 : 0, (v / max) * w) : 0;
  return `<svg viewBox="0 0 ${w} 10" width="${w}" height="10"><rect x="0" y="0" width="${w}" height="10" fill="${C.soft}" rx="3"/><rect x="0" y="0" width="${bw.toFixed(1)}" height="10" fill="${color}" rx="3"/></svg>`;
};
const diffBar = (d, w = 150) => {
  const tot = Object.values(d).reduce((a, b) => a + b, 0) || 1;
  let x = 0, out = "";
  for (const k of ["하", "중", "상", "모름"]) { const ww = (d[k] / tot) * w; if (!ww) continue; out += `<rect x="${x.toFixed(1)}" y="0" width="${ww.toFixed(1)}" height="10" fill="${fillOf(DIFF_C[k])}"/>`; x += ww; }
  return `<svg viewBox="0 0 ${w} 10" width="${w}" height="10">${out}</svg>`;
};

// 최근 6개월 테스트 — 달마다 대표 테스트(그달 첫 테스트) 점수를 백분율로 잇고, 아래에 이름 · 점수 · 석차(숨김이 아니면)
export function testChart(trend, hideRank = false, w = 640, h = 150) {
  const pts = trend.map((m, i) => ({ i, m, it: m.items[0] || null }));
  const X = (i) => 30 + (i + 0.5) * ((w - 40) / trend.length), Y = (p) => 18 + (1 - p / 100) * (h - 48);
  let g = "";
  for (const p of [0, 50, 100]) g += `<line x1="26" x2="${w - 6}" y1="${Y(p)}" y2="${Y(p)}" stroke="${C.line}" ${p === 50 ? 'stroke-dasharray="3 3"' : ""}/><text x="22" y="${Y(p) + 3}" font-size="8" text-anchor="end" fill="${C.mute}">${p}</text>`;
  const ok = pts.filter((p) => p.it && p.it.pct != null);
  if (ok.length > 1) g += `<polyline points="${ok.map((p) => `${X(p.i).toFixed(1)},${Y(p.it.pct).toFixed(1)}`).join(" ")}" fill="none" stroke="${C.prints}" stroke-width="2"/>`;
  for (const p of pts) {
    const x = X(p.i);
    g += `<text x="${x}" y="${h - 14}" font-size="9.5" text-anchor="middle" fill="${C.ink}">${+p.m.month.slice(5, 7)}월</text>`;
    if (!p.it) { g += `<text x="${x}" y="${h - 3}" font-size="7.5" text-anchor="middle" fill="${C.mute}">테스트 없음</text>`; continue; }
    if (p.it.absent) { g += `<text x="${x}" y="${Y(50)}" font-size="8.5" text-anchor="middle" fill="${C.mute}">결시</text>`; continue; }
    if (p.it.pct == null) continue;
    g += `<circle cx="${x}" cy="${Y(p.it.pct)}" r="3.6" fill="#fff" stroke="${C.prints}" stroke-width="2"/>`;
    g += `<text x="${x}" y="${Y(p.it.pct) - 7}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${C.ink}">${p.it.score}${p.it.max !== 100 ? `/${p.it.max}` : "점"}</text>`;
    const r = !hideRank && !p.it.hideRank && p.it.rank ? `${p.it.rank}/${p.it.total}등` : "";
    if (r) g += `<text x="${x}" y="${h - 3}" font-size="8" text-anchor="middle" fill="${C.mute}">${r}</text>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="최근 6개월 테스트 점수">${g}</svg>`;
}
function testBox(d) {
  const tr = d.tests;
  if (!tr || !tr.some((m) => m.items.length)) return "";
  const names = tr.flatMap((m) => m.items.map((it) => ({ m: m.month, it })));
  return `<div class="box"><h3>최근 6개월 테스트</h3>${testChart(tr, d.hideRank)}
    <p class="note">${names.map(({ m, it }) => (it.name.includes(`${+m.slice(5, 7)}월`) ? esc(it.name) : `${+m.slice(5, 7)}월 ${esc(it.name)}`)).join(" · ")}. 점수 높이는 만점에 대한 비율로 맞췄어요.</p></div>`;
}

// 수업 흐름: 풀기 → 채점 · 다시 풀기 → 고침 → 오답 모아 다시 내기
function flowBox(s) {
  const sh = s.sheets || { n: 0, wrong: 0, retried: 0 }, r = s.rates;
  const step = (n, big, lab) => `<div class="st"><span class="sn">${n}</span><b>${big}</b><span>${lab}</span></div>`;
  return `<div class="box"><h3>이번 기간 수업 흐름</h3><div class="flow">
    ${step(1, `${sh.n}장`, "프린트를 풀었어요")}<i>→</i>
    ${r.resolved == null ? `${step(2, `${r.wrong1}문항`, "처음에 틀려 다시 풀었어요")}<i>→</i>
    ${step(3, `${r.fixedN}문항`, "다시 풀어 스스로 고쳤어요")}<i>→</i>` : r.resolved >= 5 ? `${step(2, pct(Math.round((100 * r.fixedN) / r.resolved)), "2차 채점 정답률 — 틀린 문제를 다시 풀어 맞힌 비율")}<i>→</i>` : ""}
    ${step(r.resolved >= 5 ? 3 : 2, `${sh.wrong}장`, "남은 문제는 오답 프린트로")}</div>
    <p class="note">틀린 문제는 바로 답을 알려 주지 않고 다음 시간에 다시 풀게 해요. 선생님과 함께 푼 ${r.taught || 0}문항은 방법을 익힌 뒤 다음 프린트에 다시 섞어 냅니다.</p></div>`;
}
// 자가진단 용지 — 앞뒤 1장. 앞: 학생 간단 설문(극히 일부만 점검) · 뒤: 학부모 교육관 설문 + 상담 가능 시간. 학원에 다시 낸다.
const box = (t) => `<span class="cb"><i></i>${esc(t)}</span>`;
const q = (no, text, opts, wide = false) => `<div class="sq"><p>${no ? `<b>${no}.</b> ` : ""}${esc(text)}</p><div class="ops${wide ? " w" : ""}">${opts.map(box).join("")}</div></div>`;
function pageSelfStudent(d, n) {
  return `<section class="page sc">${head(d, true)}
  <h2>이번 달 돌아보기 · 학생용 <small>앞면</small></h2>
  <p class="lead">정답은 없어요. 내 모습에 가장 가까운 것 하나에 ✓ 해 주세요.</p>
  <div class="box">
    ${q(1, "이번 달 수학 공부는 어땠나요?", ["재미있었다", "보통이었다", "힘들었다"])}
    ${q(2, "모르는 문제가 나오면 나는 먼저…", ["혼자 더 생각해 본다", "선생님께 바로 묻는다", "넘어가고 나중에 본다"])}
    ${q(3, "틀린 문제를 다시 풀 때 나는…", ["왜 틀렸는지 먼저 찾는다", "처음부터 다시 푼다", "답을 보고 고친다"])}
    ${q(4, "숙제는 어떻게 했나요?", ["나눠서 했다", "하루에 몰아서 했다", "다 못 했다"])}
  </div>
  <div class="box"><h3>어떤 질문이 더 좋을까?</h3>
    <p>문제를 풀다 막혔어요. 선생님께 한 가지만 물어볼 수 있다면 어떤 질문을 할까요? 하나에 ✓ 해 주세요.</p>
    <div class="ops col">${["답이 뭐예요?", "이 공식 쓰면 돼요?", "여기까지 이렇게 했는데, 다음에 무엇을 구해야 할지 모르겠어요."].map(box).join("")}</div></div>
  <div class="box"><h3>한 줄 쓰기</h3>
    <p class="mini">이번 달 가장 자신 있어진 것</p><div class="line"></div>
    <p class="mini">아직 어려운 것 · 선생님께 하고 싶은 말</p><div class="line"></div><div class="line"></div></div>
  ${foot()}</section>`;
}
function pageSelfParent(d, n) {
  const sv = d.survey || {};
  return `<section class="page sc">${head(d, true)}
  <h2>학부모님께 드리는 짧은 질문 <small>뒷면</small></h2>
  <p class="lead">바쁘신 중에 시간 내어 주셔서 감사합니다. 아이에게 더 잘 맞는 수업을 준비하는 데 소중히 참고하겠습니다. 편하신 만큼만 가까운 것에 ✓ 표시해 주시고, 다음 수업 때 아이 편에 보내 주시면 감사하겠습니다.</p>
  <div class="box">
    ${q(1, "수학 공부에서 조금 더 중요하게 생각하시는 것이 있으신가요?", ["진도를 빠르게 나가는 것", "깊이 이해하는 것", "두 가지 모두 비슷하게"])}
    ${q(2, "아이가 문제를 틀렸을 때 어떤 방식을 더 바라시나요?", ["풀이를 바로 알려 주는 방식", "스스로 다시 생각해 보게 하는 방식"])}
    ${q(3, "선행 학습과 현재 학년 심화 가운데 어느 쪽을 더 원하시나요?", ["선행 위주로", "현재 학년 심화 위주로", "아이에게 맞춰서"])}
    ${q(4, "지금 숙제 양은 어떻게 느끼시나요?", ["조금 더 많았으면 합니다", "지금 정도가 좋습니다", "조금 줄었으면 합니다"])}
    ${q(5, "보고서에서 더 자세히 보고 싶으신 내용이 있으신가요?", ["점수와 결과", "풀이 과정과 공부 태도", "두 가지 모두"])}
  </div>
  ${sv.counsel === false ? "" : `<div class="box"><h3>상담</h3>
    ${q("", "상담을 원하시면 편하게 알려 주세요.", ["상담을 원합니다", "지금은 괜찮습니다"])}
    ${q("", "편하신 요일", ["평일(월~금)", "토요일", "일요일"])}
    ${q("", "편하신 시간대", ["오전", "오후(12~18시)", "저녁(18시 이후)"])}
    ${q("", "편하신 방법", ["전화", "학원 방문", "문자"])}
    <p class="mini">따로 편하신 날짜나 시간이 있으시면 적어 주세요. 맞춰서 연락드리겠습니다.</p><div class="line"></div></div>`}
  <div class="box"><h3>선생님께 전하고 싶으신 말씀</h3><p class="mini">궁금하신 점이나 바라시는 점, 아이에 대해 알려 주실 것이 있으시면 무엇이든 편하게 적어 주세요.</p><div class="line"></div><div class="line"></div><div class="line"></div></div>
  <p class="ret">보내 주신 내용은 오른쪽 위 코드 <b>${esc(fmtCode(d.code))}</b>로 이번 보고서와 함께 잘 보관하겠습니다. 감사합니다.</p>
  ${foot()}</section>`;
}

// ───────────────────────────── 쪽 머리 · 꼬리(쪽 번호는 문서 스크립트가 채움)
const head = (d, small = false) => `<div class="hd"><div><div class="ttl${small ? " s" : ""}">${esc(d.title)}</div>
  <div class="sub">${esc(d.student.name)}${d.student.grade ? ` · ${esc(d.student.grade)}` : ""} · ${md(d.period.start)} ~ ${md(d.period.end)}</div></div>
  <div class="code">${esc(fmtCode(d.code))}</div></div>`;
const foot = () => `<div class="ft"><span>수업 중 연습 기록으로 만든 보고서예요 · 성적표가 아닙니다</span><span>@ashrain.out · <span class="pg"></span></span></div>`;

// ───────────────────────────── 섹션 → 흘려 넣을 덩어리(쪽 넘김 단위). keep = 다음 덩어리와 같은 쪽에
const B = (sec, html, o = {}) => ({ sec, html, keep: !!o.keep });
const SEC = {
  kpi(d) {
    if (d.cover) return [];
    const s = d.summary, v = s.vol, r = s.rates;
    const kpi = (big, lab, sub = "") => `<div class="kpi"><b>${big}</b><span>${lab}</span>${sub ? `<i>${sub}</i>` : ""}</div>`;
    // 다시 풀기 · 함께 푼 기록이 없으면(외부 보고서만 넣은 달) 그 칸은 뺀다
    const tiles = [kpi(v.total.toLocaleString("ko-KR"), "이번 기간 푼 문항", s.sheets?.n ? `프린트 · 테스트 ${s.sheets.n}장 포함` : ""),
      kpi(pct(r.all ?? r.first), "처음 풀 때 맞힌 비율", "채점한 문항 전체")];
    // r.resolved = 다시 풀기(2차 · 3차) 기록이 있는 틀린 문항 수 — 있으면 그 안에서 고친 비율을 보인다
    if (r.resolved != null) { if (r.resolved >= 5) tiles.push(kpi(pct(Math.round((100 * r.fixedN) / r.resolved)), "2차 채점 정답률", "틀린 문제를 다시 풀었을 때 맞힌 비율")); }
    else if (r.wrong1) tiles.push(kpi(pct(r.fixed), "틀린 뒤 다시 풀어 고친 비율", `틀린 ${r.wrong1}문항 중 ${r.fixedN}문항`));
    if (r.taught) tiles.push(kpi(r.taught, "선생님과 함께 푼 문항", "방법을 함께 익힌 문제"));
    return [B("kpi", `<div class="kpis" style="grid-template-columns:repeat(${tiles.length},1fr)">${tiles.join("")}</div>`)];
  },
  grade(d) {
    const band = d.summary.grades?.band || [];
    if (!band.length) return [];
    const { svg, segs } = gradeStrip(band);
    const lead = d.summary.range?.length > 1 || band.filter((b) => b.g).length > 1;
    return [B("grade", `<div class="box"><h3>어느 학년 · 학기 문제를 풀었나</h3>${svg}${lg(segs)}
      <p class="note">${lead ? "여러 학기를 함께 공부했어요. " : ""}푼 문항을 단원이 속한 학년 · 학기로 나눈 비율이에요.</p></div>`)];
  },
  months(d) {
    const ms = d.months || [];
    if (ms.filter((m) => monthN(m) > 0).length < 2) return [];                 // 한 달뿐이면 꺾은선이 안 됨 — 위 숫자 칸으로 충분
    return [B("months", `<div class="box"><h3>달마다 푼 문항</h3>${monthChart(ms, 640, 150)}<p class="note">숙제를 늦게 채점해도 푼 달에 들어가도록 맞췄어요.</p></div>`)];
  },
  corr(d) {
    const c = corrOf(unitRows(d.summary));
    if (c.r == null) return [];
    return [B("corr", `<div class="box"><h3>오답률이 높은 단원을 더 많이 냈을까?</h3>${corrChart(c)}
      <p class="vd">${esc(c.verdict)} <span class="note">(상관 ${c.r > 0 ? "+" : ""}${c.r}${c.few ? " · 단원이 적어 참고만 해 주세요" : ""})</span></p>
      <p class="note">점 하나가 단원 하나예요. 오른쪽일수록 처음 풀 때 많이 틀린 단원, 위쪽일수록 많이 낸 단원이에요. ${P.words.trend}이 오른쪽 위로 올라가면 많이 틀린 단원을 더 많이 낸 것이에요. 점선은 평균이에요.</p></div>`)];
  },
  bands(d) {
    const us = bandUnits(unitRows(d.summary));
    const n = us.reduce((a, u) => a + u.n, 0), w = us.reduce((a, u) => a + u.wrong, 0);
    if (!n || us.length < 2) return [];
    const col = (u, i) => (u.rest ? P.REST : UNIT_C[i % UNIT_C.length]);
    const pn = (u) => Math.round((100 * u.n) / n), pw = (u) => (w ? Math.round((100 * u.wrong) / w) : 0);
    const seg = (v, tot) => us.map((u, i) => ({ label: u.label, pct: tot ? (100 * v(u)) / tot : 0, color: col(u, i), dark: !u.rest && (P === PAL.color || isDark(col(u, i))), text: `${Math.round(tot ? (100 * v(u)) / tot : 0)}%` }));
    return [B("bands", `<div class="box"><h3>단원별 출제 비중과 오답 비중</h3>
      <div class="bandrow"><span>출제 비중</span>${strip(seg((u) => u.n, n), 640, 24, 6)}</div>
      <div class="bandrow"><span>오답 비중</span>${w ? strip(seg((u) => u.wrong, w), 640, 24, 6) : `<i class="note">처음 풀 때 틀린 문항이 없어요</i>`}</div>
      <div class="ulg">${w ? `<span class="h"><em></em><b>출제</b><b>오답</b></span>${us.length > 1 ? `<span class="h"><em></em><b>출제</b><b>오답</b></span>` : ""}` : ""}${us.map((u, i) => `<span><i style="background:${cssOf(col(u, i))}"></i><em>${esc(u.label)}</em><b>${pn(u)}%</b>${w ? `<b class="${pw(u) > pn(u) + 4 ? "up" : ""}">${pw(u)}%</b>` : ""}</span>`).join("")}</div>
      <p class="note">${P.words.same}이 같은 단원이에요. 이름 옆 숫자는 출제 비중 · 오답 비중 차례예요. 출제 비중은 전체 문항 가운데 그 단원의 몫, 오답 비중은 처음 풀 때 틀린 문항 가운데 그 단원의 몫이에요. 아래 띠가 위 띠보다 넓은 단원(${P.words.up})은 낸 것에 비해 많이 틀린 단원이에요.</p></div>`)];
  },
  tests(d) { const h = testBox(d); return h ? [B("tests", h)] : []; },
  focus(d) {
    const s = d.summary;
    if (!s.focus.length) return [];
    return [B("focus", `<div class="box"><h3>집중 학습</h3><div class="focus">
      ${s.focus.map((f) => `<div class="fc"><b>${esc(f.name)}</b><span>${f.n}문항 연습</span>
        <div class="arrow"><em>${pct(f.first)}</em><small>처음</small>${f.final != null ? `<span>→</span><em class="up">${pct(f.final)}</em><small>마지막</small>` : ""}</div></div>`).join("")}</div>
      <p class="note">이번 기간 가장 많이 낸 두 유형이에요. 「처음」은 처음 풀 때 맞힌 비율, 「마지막」은 다시 풀기까지 마친 뒤 맞힌 비율이에요.</p></div>`)];
  },
  flow(d) { return [B("flow", flowBox(d.summary))]; },
  prints(d) {
    const mp = d.mainPrints || [];
    if (!mp.length) return [];
    const card = (p) => `<div class="mp">${p.thumb ? `<img src="${p.thumb}" alt="">` : `<div class="noth">${esc(p.kind === "wrong" ? "오답 프린트" : "프린트")}</div>`}
        <b>${esc(p.title)}</b><span>${p.n}문항${p.day ? ` · ${md(p.day)}` : ""}</span>
        <span>처음 ${pct(p.first)}${p.final != null && p.final !== p.first ? ` → 마지막 ${pct(p.final)}` : ""}</span>${p.note ? `<p class="mpn">${esc(p.note)}</p>` : ""}</div>`;
    if (d.roomy) {
      const out = [B("prints", `<h3 class="sh">주요 출제 프린트 — 이렇게 수업했어요</h3><p class="lead">${esc(d.method || "새 단원 문제와 지난 오답을 섞어 내고, 틀린 문제는 다음 시간에 다시 풀게 해요. 다시 틀리면 따로 모아 오답 프린트로 냅니다.")} 프린트 첫 쪽을 그대로 실었어요.</p>`, { keep: true })];
      for (let i = 0; i < mp.length; i += 2) out.push(B("prints", `<div class="mps">${mp.slice(i, i + 2).map(card).join("")}</div>`));
      return out;
    }
    return [B("prints", `<div class="box"><h3>주요 출제 프린트 — 이렇게 수업했어요</h3>
      <div class="mps">${mp.map((p) => `<div class="mp">${p.thumb ? `<img src="${p.thumb}" alt="">` : `<div class="noth">${esc(p.kind === "wrong" ? "오답 프린트" : "프린트")}</div>`}
        <b>${esc(p.title)}</b><span>${p.n}문항${p.day ? ` · ${md(p.day)}` : ""}</span>
        <span>처음 ${pct(p.first)}${p.final != null && p.final !== p.first ? ` → 마지막 ${pct(p.final)}` : ""}</span></div>`).join("")}</div>
      <p class="note">${esc(d.method || "새 단원 문제와 지난 오답을 섞어 내고, 틀린 문제는 다음 시간에 다시 풀게 해요. 다시 틀리면 따로 모아 오답 프린트로 냅니다.")}</p></div>`)];
  },
  excerpts(d) {
    const ex = d.excerpts || [];
    if (!ex.length) return [];
    const out = [B("excerpts", `<h3 class="sh">아이의 풀이에서</h3><p class="lead">아이가 직접 쓴 풀이에서 골라 왔어요. 맞힌 답보다 <b>어떻게 생각했는지</b>를 봐 주세요.</p>`, { keep: true })];
    // 같은 프린트의 발췌가 처음 나올 때 그 프린트에 대한 선생님 분석(e.note)을 한 번 붙인다
    const seenNote = new Set();
    const noteOf = (e) => { if (!e.note || seenNote.has(e.title)) return ""; seenNote.add(e.title); return `<p class="exn"><i>선생님 분석</i>${esc(e.note)}</p>`; };
    const per = d.roomy ? 1 : 2;
    for (let i = 0; i < ex.length; i += per) out.push(B("excerpts", `<div class="exs">${ex.slice(i, i + per).map((e, k) => `<figure class="ex">
      <figcaption><span class="no">${i + k + 1}</span><span class="rs" style="background:${P.REASON[e.reason] || C.mute}">${esc(e.reason_ko || "")}</span>
        <span class="src">${esc(e.title)} ${esc(e.label)}번</span></figcaption>
      <div class="im"><img src="${e.img}" alt=""></div><p>${esc(e.cap)}</p>${noteOf(e)}</figure>`).join("")}</div>`));
    return out;
  },
  // 두 달 사이의 변화 — d.analysis.change = {rows:[[달, 문항, 처음 맞힌 비율, 공부한 것]], text}
  change(d) {
    const c = d.analysis?.change;
    if (!c) return [];
    return [B("change", `<div class="box"><h3>두 달 사이의 변화</h3><table class="pl"><tr><th>달</th><th>푼 문항</th><th>처음 맞힌 비율</th><th>주로 공부한 것</th></tr>
      ${c.rows.map((r) => `<tr><td class="pl-n" style="text-align:left"><b>${esc(r[0])}</b></td><td class="pl-n">${esc(r[1])}</td><td class="pl-r">${esc(r[2])}</td><td class="pl-m">${esc(r[3])}</td></tr>`).join("")}</table>
      <p class="cp" style="margin-top:8px">${esc(c.text)}</p></div>`)];
  },
  // 단원별 분석 — d.analysis.units = [{title, meta, good, fix, next}] · 카드 하나가 한 덩어리
  units(d) {
    const U = d.analysis?.units || [];
    if (!U.length) return [];
    return [B("units", `<h3 class="sh">단원별 분석</h3><p class="lead">이번 기간에 공부한 단원을 하나씩 살펴봤어요. 비율은 처음 풀 때 맞힌 비율이에요.</p>`, { keep: true }),
      ...U.map((u) => B("units", `<div class="box ucard"><div class="uh"><b>${esc(u.title)}</b><span>${esc(u.meta)}</span></div>
        <dl><dt>잘한 점</dt><dd>${esc(u.good)}</dd><dt>짚을 점</dt><dd>${esc(u.fix)}</dd><dt>다음 수업</dt><dd>${esc(u.next)}</dd></dl></div>`))];
  },
  // 틀린 문제의 모양 — d.analysis.errors = [{title, where, how}]
  errors(d) {
    const E = d.analysis?.errors || [];
    if (!E.length) return [];
    return [B("errors", `<h3 class="sh">틀린 문제의 모양</h3><p class="lead">틀린 문항을 모아 보면 몇 가지 모양으로 묶여요. 어디서 보였는지와 수업에서 어떻게 잡아 가는지 적었어요.</p>`, { keep: true }),
      ...E.map((e, i) => B("errors", `<div class="box ucard"><div class="uh"><b><span class="en">${i + 1}</span>${esc(e.title)}</b></div>
        <dl><dt>어디서</dt><dd>${esc(e.where)}</dd><dt>이렇게 잡아요</dt><dd>${esc(e.how)}</dd></dl></div>`))];
  },
  // 선생님의 고민 · 프린트를 내는 방식 — 강사가 쓰는 글(d.teacherNote). 「## 제목」 줄로 소제목, 빈 줄로 문단
  teacher(d) {
    const raw = String(d.teacherNote || "").trim();
    if (!raw) return [];
    const parts = raw.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    return parts.map((p, i) => {
      const h = p.match(/^##\s*(.+?)(?:\n|$)([\s\S]*)$/);
      const body = h ? h[2].trim() : p;
      const html = `${i === 0 ? `<h3 class="sh">선생님의 고민 · 프린트를 내는 방식</h3>` : ""}${h ? `<h4 class="th">${esc(h[1])}</h4>` : ""}${body ? `<p class="cp">${esc(body).replace(/\n/g, "<br>")}</p>` : ""}`;
      return B("teacher", html, { keep: !!h && !body });
    });
  },
  // 프린트별 기록과 선생님 분석 — d.printLog = [{title, kind:"print"|"book"|"sheet", n, first, final, day, note}]
  printlog(d) {
    const L = d.printLog || [];
    if (!L.length) return [];
    const row = (r) => `<tr><td class="pl-t"><b>${esc(r.title)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</td><td class="pl-n">${r.n.toLocaleString("ko-KR")}</td>
      <td class="pl-r">${pct(r.first)}${r.final != null && r.final !== r.first ? `<small>→ ${pct(r.final)}</small>` : ""}</td><td class="pl-m">${esc(r.note || "")}</td></tr>`;
    const head = `<tr><th>프린트 · 교재</th><th>문항</th><th>처음 맞힌 비율</th><th>선생님 분석</th></tr>`;
    const out = [B("printlog", `<h3 class="sh">프린트별 기록과 선생님 분석</h3><p class="lead">이번 기간에 푼 프린트와 교재를 하나씩 적었어요. 오른쪽 칸은 채점하면서 선생님이 본 것이에요. 「→」 뒤 숫자는 다시 풀기를 마친 뒤의 비율이에요.</p>`, { keep: true })];
    for (let i = 0; i < L.length; i += 4) out.push(B("printlog", `<table class="pl">${i === 0 ? head : ""}${L.slice(i, i + 4).map(row).join("")}</table>`));
    return out;
  },
  // 이번 기간의 격언 그림 — 매쓰플랫 보고서의 등급 자리. d.gyeokeon = reportgy.gyeokeonOf 의 결과
  gyeokeon(d) {
    const g = d.gyeokeon;
    if (!g || d.cover) return [];
    const obs = g.who === "P" ? "선생님이 코멘트를 쓴 달은 실선" : "코멘트를 쓴 달은 실선";
    return [B("gyeokeon", `<div class="box gy"><h3>이번 기간의 격언 그림</h3><div class="gyw"><div class="gyp">${g.svg}</div>
      <div class="gyt"><div class="gyl"><b>${esc(g.label)}</b><span>${esc(g.eum)}</span></div><p class="gys">${esc(g.src)}</p>
        <p class="gyq">${esc(g.story)}</p>
        <p class="gyk"><i>${esc(g.short)}에게</i>${esc(g.kid)}</p>
        <p class="gyr"><i>선생님의 한 줄</i>${esc(g.report)}</p></div></div>
      <p class="note">등급이나 점수가 아니에요. 가운데 원은 ${esc(g.short)}의 학습 기록이 달마다 한 겹씩 쌓인 것이고(${g.nMonths}겹 · ${obs}, 코멘트가 없는 달은 점선), 원의 크기는 지금까지 푼 문항 수, 둘레의 표시는 이번 기간 학습량을 따라 달라져요. 격언은 이번 기간의 학습 모습에 맞춰 옛 책에서 골랐어요.</p></div>`)];
  },
  // 새 보고서 읽는 법(1~2쪽) — 항목마다 덩어리(쪽을 넘겨도 항목이 반으로 갈리지 않게)
  guide(d) {
    const nm = esc(d.student?.name ? d.student.name.slice(1) || d.student.name : "아이");
    const items = [
      ["이 보고서는 성적표가 아니에요", "수업과 숙제에서 실제로 푼 문항의 기록으로 만든 과정 보고서예요. 등급 · 전국 평균 · 석차는 싣지 않아요. 아이마다 푼 문제와 조건이 달라서, 그런 숫자로 견주면 오히려 잘못 읽히기 때문이에요. 성적은 따로 치르는 시험으로 알려 드릴게요."],
      ["두 곳의 기록을 하나로 합쳤어요", "매쓰플랫(교재 · 학습지) 기록과 학원의 강사도구(학원 프린트 채점) 기록을 함께 셌어요. 같은 프린트를 두 곳에서 모두 채점한 것은 한 번만 셌어요. 달은 프린트를 낸 날을 기준으로 나눴어요 — 채점이 늦어져도 원래 공부한 달에 들어가고, 27일 이후에 낸 프린트는 다음 달 몫으로 봤어요."],
      ["새로 들어간 것 ① 풀이 발췌", "아이가 직접 쓴 풀이를 스캔본에서 잘라 실었어요. 정답 여부보다 어떻게 생각했는지를 보시라는 뜻이에요. 「고친 풀이」는 처음에 틀렸다가 다시 풀어 스스로 고친 풀이, 「다지는 중」은 아직 연습하고 있는 풀이예요."],
      ["새로 들어간 것 ② 2차 · 3차 채점", "틀린 문제를 다시 풀린 기록(2차 · 3차 채점)까지 반영했어요. 「처음 풀 때 맞힌 비율」은 처음 한 번의 결과로, 「2차 채점 정답률」은 틀린 문제를 다시 풀었을 때 맞힌 비율로 셌어요. 한 번에 맞히는 것만큼, 틀린 문제를 스스로 고쳐 내는 과정을 중요하게 봐요."],
      ["아직 다듬는 중인 것", "교재 채점(매쓰플랫)은 아직 2차 · 3차 채점이 구분되지 않아, 처음 푼 기록과 다시 푼 기록이 한 숫자에 섞여 있어요. 그래서 교재 정답률은 참고로만 봐 주세요. 스캔본이 없는 프린트는 풀이 발췌에서 빠졌어요. 기록 방식을 고쳐 가며 다음 보고서부터 정확도를 높여 갈 예정이에요."],
      ["그래프 읽는 법", `학년 · 학기 띠: 푼 문항이 몇 학년 몇 학기 내용인지(선행 · 복습의 비중). 달마다 푼 문항: 지난 몇 달과 견준 학습량의 흐름. 점그래프: 점 하나가 단원 하나 — 오른쪽 위로 갈수록 많이 틀린 단원을 더 많이 냈다는 뜻이에요(틀린 곳을 다시 내는 수업). 띠 두 줄: ${P.words.same}이 같은 단원, 아래 띠가 더 넓으면 낸 것에 비해 많이 틀린 단원이에요.`],
      ["격언 그림 읽는 법", `매쓰플랫 보고서의 등급 자리에 넣었어요. 가운데 원은 ${nm}의 기록이 달마다 한 겹씩 쌓인 것이라 줄어들지 않고, 격언은 이번 기간의 학습 모습에 맞춰 골랐어요. 정답률은 그림에도 문장에도 넣지 않았어요.${d.cover ? " 원을 읽는 법은 3쪽에 적었어요." : ""}${d.share?.url ? " 3쪽의 QR로 들어가면 원이 달마다 자라는 모습과 그림 해설을 움직이는 그림으로 볼 수 있어요." : ""}`],
      [d.share?.url ? "종이 보고서와 상세 보고서" : "앞으로 바뀔 것", `종이 보고서는 한눈에 보실 수 있게 20쪽 안으로 줄였어요.${d.mono ? " 이번 보고서는 흑백으로 인쇄해 그래프를 무늬와 회색 단계로 나눠 그렸어요. 다음 보고서부터는 컬러로 보내 드릴게요." : ""}${d.share?.url
        ? " 더 자세한 기록과 더 많은 풀이 발췌는 3쪽의 QR로 들어가 휴대폰에서 바로 보실 수 있어요. 이번에는 로그인 없이 열리고, 1월 보고서부터는 로그인한 뒤에 볼 수 있게 바뀔 예정이에요."
        : " 앞으로는 단원별 기록을 더 자세히, 풀이 발췌도 더 풍부하게 담아 웹페이지에서 바로 읽어 보실 수 있게 할 예정이에요."}`],
      ["맨 뒤 자가진단 용지", "앞면은 아이가, 뒷면은 부모님이 적어 학원으로 보내 주시는 한 장이에요. 상담을 원하시면 편하신 시간을 함께 적어 주세요."],
    ];
    return [B("guide", `<h3 class="sh">새 보고서 읽는 법</h3><p class="note" style="margin:0 0 6px">이번 보고서부터 모양이 바뀌었어요. 처음 한 번만 읽어 보시면 다음부터는 바로 보실 수 있어요.</p>`, { keep: true }),
      ...items.map(([t, b], i) => B("guide", `<div class="gd"><b><span>${i + 1}</span>${esc(t)}</b><p>${esc(b)}</p></div>`))];
  },
  comment(d) {
    const paras = String(d.comment || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    if (!paras.length) return [];
    return paras.map((p, i) => B("comment", `${i === 0 ? `<h3 class="sh">선생님 코멘트</h3>` : ""}<p class="cp">${esc(p).replace(/\n/g, "<br>")}</p>`, { keep: i === 0 && paras.length > 1 }));
  },
  research(d) {
    const R = d.research || [];
    if (!R.length) return [];
    return [B("research", `<h3 class="sh">함께 읽어 볼 연구</h3><p class="note" style="margin:0 0 6px">연구 결과는 평균의 이야기라 모든 아이에게 똑같이 들어맞지는 않아요. 요약은 선생님이 우리말로 줄인 것이에요.</p>`, { keep: true }),
      ...R.map((r) => B("research", `<div class="rs1"><b>${esc(r.title)}</b><p>${esc(r.gist)}</p><p class="ap">수업에서는 — ${esc(r.apply)}</p>
        <p class="ct">${esc(r.cite)}${r.doi ? ` https://doi.org/${esc(r.doi)}` : ""}</p></div>`))];
  },
  wrongs(d) {
    const us = unitRows(d.summary).filter((u) => u.wrong).sort((a, b) => b.wrong - a.wrong);
    if (!us.length) return [];
    const top = us.slice(0, 8), max = Math.max(...top.map((u) => u.wrong));
    return [B("wrongs", `<div class="box"><h3>오답이 모인 단원</h3><table class="bars">${top.map((u) => `<tr><td class="nm">${esc(u.label)}</td><td>${hbar(u.wrong, max, C.wrong, 300)}</td><td class="nv">${u.wrong}</td></tr>`).join("")}</table></div>`)];
  },
  table(d) {
    const s = d.summary, T = s.types.slice(0, 10);
    if (!T.length) return [];
    const nTot = s.types.reduce((a, t) => a + t.n, 0) || 1;
    const shareMax = Math.max(1, ...T.map((t) => t.n / nTot));
    const known = s.types.reduce((a, t) => a + t.n - (t.diff?.모름 || 0), 0), showDiff = known / nTot >= 0.4;
    return [B("table", `<div class="box"><h3>단원 · 유형별 출제 비중과 오답률</h3>
      <table class="cmp"><tr><th>단원 · 유형</th><th>낸 비중</th><th></th><th>처음 풀 때 오답률</th><th></th>${showDiff ? "<th>난이도(하 · 중 · 상)</th>" : ""}</tr>
      ${T.map((t) => `<tr><td class="nm">${esc(t.name)}</td><td>${hbar(t.n / nTot, shareMax, C.prints, 90)}</td><td class="nv">${Math.round((100 * t.n) / nTot)}%<small> ${t.n}</small></td>
        <td>${hbar(t.rate, 100, C.wrong, 90)}</td><td class="nv">${t.rate}%</td>${showDiff ? `<td>${diffBar(t.diff, 120)}</td>` : ""}</tr>`).join("")}</table></div>`)];
  },
};

// d = {title, code, student, period, summary, months, mainPrints, excerpts, comment, research, tests, hideRank, survey, sections:[{id,on}] (없으면 기본)}
// → {flow: 흘려 넣을 덩어리, fixed: 마지막 고정 쪽(자가진단 앞 · 뒤)}
export function reportBlocks(d) {
  const order = sectionOrder(d.sections).filter((s) => s.on);
  const flow = [], fixed = [];
  for (const s of order) {
    if (s.id === "selfcheck") { fixed.push(pageSelfStudent(d), pageSelfParent(d)); continue; }
    flow.push(...(SEC[s.id] ? SEC[s.id](d) : []));
  }
  return { flow, fixed };
}

// 이 자료로는 내용이 없어 문서에서 빠지는 섹션 id들(켜 둔 것 · 꺼 둔 것 모두) — 강사 화면의 섹션 목록에 「자료 없음」으로 알려 준다
export function emptySections(d) {
  return SECTIONS.filter((s) => SEC[s.id] && !SEC[s.id](d).length).map((s) => s.id);
}

// 쪽 나누기 — 덩어리를 차례로 넣다가 넘치면 다음 쪽(keep 덩어리는 다음 덩어리와 함께). 자가진단은 학생용이 홀수 쪽에 오게 빈 쪽을 끼움
const PAGINATE = `(function(){function run(){
var flow=document.getElementById('flow'),out=document.getElementById('pages'),tpl=document.getElementById('tpl');
var heads=[tpl.content.querySelector('.h1').innerHTML,tpl.content.querySelector('.h2').innerHTML],foot=tpl.content.querySelector('.f').innerHTML;
function page(first){var p=document.createElement('section');p.className='page';p.innerHTML=heads[first?0:1]+'<div class="pc"></div>'+foot;out.appendChild(p);return p.querySelector('.pc');}
function over(pc){return pc.scrollHeight>pc.clientHeight+1;}
var all=[].slice.call(flow.children),MAX=+(flow.dataset.max||0),fxn=document.getElementById('fixed').children.length;
var DROP=['research','prints','flow','table','wrongs','focus','tests','corr','bands','grade','months','excerpts'];
var cv=document.getElementById('cover');
function lay(bs){out.innerHTML=cv?cv.innerHTML:'';var pc=page(true),i=0;
while(i<bs.length){var grp=[bs[i]];while(grp[grp.length-1].dataset.keep==='1'&&i+grp.length<bs.length)grp.push(bs[i+grp.length]);
 grp.forEach(function(b){pc.appendChild(b);});
 if(over(pc)&&pc.children.length>grp.length){grp.forEach(function(b){pc.removeChild(b);});pc=page(false);grp.forEach(function(b){pc.appendChild(b);});}
 i+=grp.length;}
if(!pc.children.length&&out.children.length>1)out.removeChild(out.lastChild);
return out.children.length;}
var bs=all.slice(),need=function(n){return n+(fxn?(n%2)+fxn:0);};
while(MAX&&need(lay(bs))>MAX){var cut=-1;for(var k=0;k<DROP.length&&cut<0;k++){for(var j=bs.length-1;j>=0;j--){if(bs[j].dataset.sec===DROP[k]&&!(bs[j].dataset.keep==='1')){cut=j;break;}}}
 if(cut<0)break;bs.splice(cut,1);
 for(var q=bs.length-1;q>=0;q--){var sc=bs[q].dataset.sec,left=bs.filter(function(b){return b.dataset.sec===sc&&b.dataset.keep!=='1';}).length;if(!left&&bs[q].dataset.keep==='1')bs.splice(q,1);}}
var fx=[].slice.call(document.getElementById('fixed').children);
if(fx.length){if(out.children.length%2===1){var bl=document.createElement('section');bl.className='page';bl.innerHTML=heads[1]+'<div class="blank">메모 — 다음 장(자가진단 용지)이 앞뒤 한 장이 되도록 비워 둔 쪽이에요.</div>'+foot;out.appendChild(bl);}
 fx.forEach(function(p){out.appendChild(p);});}
[].forEach.call(out.querySelectorAll('.pg'),function(e,k){e.textContent=k+1;});
var np=document.getElementById('np');if(np)np.textContent=out.children.length+'쪽';
if(document.body.className.indexOf('pv')>=0){
 var fr=window.frameElement,tell=function(k,v){if(fr)fr.dispatchEvent(new CustomEvent(k,{detail:v}));};
 var seen={},btn=function(host,sec){var x=document.createElement('button');x.type='button';x.className='rm';x.textContent='빼기 ✕';x.onclick=function(){tell('ttsec',sec);};host.appendChild(x);};
 [].forEach.call(out.querySelectorAll('.blk[data-sec]'),function(b){var s=b.dataset.sec;if(seen[s])return;seen[s]=1;btn(b,s);});
 var sc=out.querySelector('.page.sc');if(sc)btn(sc,'selfcheck');
 var fit=function(){var z=Math.min(1,(document.documentElement.clientWidth-6)/812);out.style.zoom=z;};fit();window.addEventListener('resize',fit);
 tell('ttpages',out.children.length);}
document.documentElement.dataset.ready='1';}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(run,run);
})();`;

export function reportHtml(d) {
  usePalette(!!d.mono);
  try { return reportHtmlIn(d); } finally { usePalette(false); }
}
// 3쪽의 QR — d.share = {url}: 상세 보고서(웹, 로그인 없이) 주소. tt/reportpub.js pubUrl
function shareBox(d) {
  const u = d.share?.url;
  if (!u) return "";
  return `<div class="c3-q"><div class="c3-qh"><div class="c3-qr">${qrSvg(u, { level: "M", margin: 2, title: "상세 보고서 QR" })}</div>
    <b>상세 보고서<br>움직이는<br>그림 해설</b></div>
    <p>휴대폰 카메라로 QR을 비추면 더 자세한 보고서와, 원이 달마다 자라는 모습 · 그림 해설을 아이와 함께 볼 수 있어요.</p>
    <p class="c3-qn">1월 보고서부터는 로그인한 뒤에 볼 수 있게 바뀔 예정이에요.</p></div>`;
}
// 받침에 따라 조사 고르기(「…」 · 괄호는 건너뛰고 마지막 글자를 봄)
const josa = (w, a, b) => { const t = String(w || "").replace(/[\s」』)\]"'.,!?~]+$/u, ""), c = t.charCodeAt(t.length - 1); return (c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(t)) ? a : b; };
const ymKo = (label, year) => { const [y, m] = String(label || "").split("."); return m ? `${year ? `${y}년 ` : ""}${+m}월` : ""; };   // 「2026.5」 → 2026년 5월
// 3쪽 「가운데 원 읽는 법」 — 원만 크게(g.ring · g.geom, reportgy.js) + 겹 · 크기 · 선 · 색 · 무늬 · 그림 속 원
function ringGuide(d, g) {
  if (!g?.ring || !g.geom?.rings?.length) return "";
  const { R, rings } = g.geom, V = R + 6, a = rings[0], z = rings[rings.length - 1], k = Math.SQRT1_2, f = (x) => Math.round(x * 10) / 10;
  const mark = (ch, bx, by, tx, ty) => `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(tx)}" y2="${f(ty)}" stroke="#111827" stroke-width=".6"/><circle cx="${f(tx)}" cy="${f(ty)}" r="1.1" fill="#111827"/>
    <circle cx="${f(bx)}" cy="${f(by)}" r="4.3" fill="#111827"/><text x="${f(bx)}" y="${f(by + 2)}" font-size="5.6" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">${ch}</text>`;
  const svg = g.ring.replace(/<\/svg>\s*$/, mark("가", -V + 5.5, -V + 5.5, a.ox - a.q * k, a.oy - a.q * k) + mark("나", V - 5.5, -V + 5.5, z.ox + z.q * k, z.oy - z.q * k) + "</svg>");
  const ms = g.months || [], has = (w) => ms.some((m) => m.who === w);
  const lines = [`실선은 선생님이 코멘트를 쓴 달`];
  if (has("O")) lines.push("끊은 선은 다른 선생님이 본 달");
  if (has("AI")) lines.push(`${has("O") ? "또는" : "끊은 선은"} 참고 기록으로 본 달`);
  if (has("E")) lines.push("점선은 코멘트 없이 넘어간 달");
  const li = (t, b) => `<li><b>${t}</b>${b}</li>`;
  return `<b class="c3-h">가운데 원 읽는 법</b><div class="c3-ri">${svg}</div><ol class="c3-o">
    ${li("한 겹이 한 달", `안쪽 <i class="mk">가</i>${g.firstLabel ? `가 첫 달(${ymKo(g.firstLabel, true)})` : "가 첫 달"}, 가장 바깥 <i class="mk">나</i>가 이번 달${g.monthLabel ? `(${ymKo(g.monthLabel)})` : ""}이에요. 지금 ${g.nMonths}겹이에요.`)}
    ${li("원의 크기", `푼 문항이 쌓일수록 커지고, 줄어들지 않아요${g.cum ? `(첫 달부터 약 ${Math.round(g.cum).toLocaleString("ko-KR")}문항)` : ""}.`)}
    ${li("선의 모양", `${lines.join(", ")}이에요.`)}
    ${li("선의 색", `그달 공부의 결이에요.${d.mono ? (d.share?.url ? " 흑백 인쇄에서는 짙기로만 보여서, 색과 그 뜻은 QR 화면에서 볼 수 있어요." : " 흑백 인쇄에서는 짙기로만 보여요.") : d.share?.url ? " 색마다의 뜻은 QR 화면에 있어요." : ""}`)}
    ${li("일렁이는 모양", "겹마다 조금씩 다르게 일렁여요. 이름과 그달의 격언으로 정해져서, 아이마다 하나뿐인 무늬가 돼요.")}
    ${g.circle ? li("그림 속 원", `이 그림에서 원은 「${esc(g.circle)}」${josa(g.circle, "이에요", "예요")}.${g.grows ? ` 「${esc(g.grows)}」${josa(g.grows, "은", "는")} 이번 달 공부한 양이 평소보다 많을수록 늘어나요.` : ""}`) : ""}
  </ol>`;
}
// 표지 3쪽(d.cover) — ① 표지: 기간 · Study Report · 이름만 ② 차례 ③ 격언 그림을 크게 + 큰 숫자 + 격언 글(작게)
const dot = (ymd) => String(ymd || "").replace(/-/g, ".");
function coverPage(d) {
  const st = d.student || {}, g = d.gyeokeon, s = d.summary, r = s.rates || {};
  const lg = String(st.grade || "").replace(/^초(\d)$/, "초등학교 $1학년").replace(/^중(\d)$/, "중학교 $1학년").replace(/^고(\d)$/, "고등학교 $1학년");
  const who = `${lg ? `${esc(lg)} ` : ""}${esc(st.name)} 학생`;
  const p1 = `<section class="page cover cv1"><div class="c1">
    <p class="c1-d">${dot(d.period.start)} — ${dot(d.period.end)}</p>
    <div class="c1-m"><p class="c1-e">Study Report</p><p class="c1-k">학습 결과 보고서</p></div>
    <p class="c1-n">${who}</p>
    <p class="c1-a">${esc(d.academy || "")}</p></div></section>`;
  const toc = sectionOrder(d.sections).filter((x) => x.on && !["kpi", "gyeokeon"].includes(x.id) && (x.id === "selfcheck" || (SEC[x.id] && SEC[x.id](d).length))).map((x) => x.label.replace(/\(.*\)$/, "").trim());
  const p2 = `<section class="page cover cv2"><div class="c2">
    <div class="c2-h"><p class="c2-k">${esc(d.title)}</p><p class="c2-n">${esc(st.name)}<small>${st.grade ? ` ${esc(st.grade)}` : ""}</small></p>
      <p class="c2-p">${md(d.period.start)} ~ ${md(d.period.end)}${d.teacher ? ` · 담당 ${esc(d.teacher)}` : ""}</p></div>
    <div class="c2-t"><b>차례</b><ol><li>이번 기간의 격언 그림과 숫자</li>${toc.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>
    <p class="c2-f">수업과 숙제에서 실제로 푼 문항의 기록으로 만든 과정 보고서예요. 등급이나 석차를 매기는 성적표가 아닙니다.</p></div></section>`;
  const res = r.resolved != null && r.resolved >= 5 ? Math.round((100 * r.fixedN) / r.resolved) : null;
  const big = (n, lab) => `<div class="hb"><b>${n}</b><span>${lab}</span></div>`;
  const p3 = `<section class="page cover cv3"><div class="c3">
    <p class="c3-k">이번 기간의 격언 그림</p>
    <div class="c3-a">${g ? `<div class="c3-g">${g.svg}</div>` : ""}
      <div class="c3-s"><div class="c3-n">${big(s.vol.total.toLocaleString("ko-KR"), "두 달 동안 푼 문항")}${big(pct(r.all ?? r.first), "처음 풀 때 맞힌 비율")}${res != null ? big(pct(res), "2차 채점 정답률") : ""}</div>${shareBox(d)}</div></div>
    ${g ? `<div class="c3-b"><div class="c3-t"><div class="c3-l"><b>${esc(g.label)}</b><span>${esc(g.eum)} · ${esc(g.src)}</span></div>
      ${g.story ? `<p><i>그림 속 이야기</i>${esc(g.story)}</p>` : ""}
      <p><i>${esc(g.short)}에게</i>${esc(g.kid)}</p><p><i>선생님의 한 줄</i>${esc(g.report)}</p></div>
      <div class="c3-r">${ringGuide(d, g)}</div></div>` : ""}
  </div></section>`;
  return p1 + p2 + p3;
}
function reportHtmlIn(d) {
  const { flow, fixed } = reportBlocks(d);
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(d.student.name)} ${esc(d.title)}</title>
<style>${CSS}</style></head><body class="${d.preview ? "pv" : ""}${d.mono ? " mono" : ""}${d.roomy ? " roomy" : ""}">${d.mono ? patDefs() : ""}
<div class="bar noprint"><b>${esc(d.student.name)} · ${esc(d.title)}</b> <span id="np"></span><span>${fixed.length ? "양면으로 찍으면 자가진단 용지가 한 장(앞 학생용 · 뒤 학부모용)" : ""}</span><button onclick="print()">인쇄 · PDF로 저장</button></div>
<template id="tpl"><div class="h1">${head(d)}</div><div class="h2">${head(d, true)}</div><div class="f">${foot()}</div></template>
<div id="pages"></div>
<div id="flow" data-max="${d.maxPages ?? 20}">${flow.map((b) => `<div class="blk" data-sec="${b.sec}"${b.keep ? ' data-keep="1"' : ""}>${b.html}</div>`).join("\n")}</div>
<div id="fixed" hidden>${fixed.join("\n")}</div>
<template id="cover">${d.cover ? coverPage(d) : ""}</template>
<script>${PAGINATE}</script></body></html>`;
}

const CSS = `
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;background:#e5e7eb;font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:${C.ink};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{position:sticky;top:0;z-index:2;display:flex;gap:12px;align-items:center;padding:10px 16px;background:#0f172a;color:#fff;font-size:14px}
.bar span{opacity:.75}.bar button{margin-left:auto;padding:7px 14px;border:0;border-radius:8px;background:#14b8a6;color:#fff;font-weight:700;cursor:pointer}
.page{position:relative;width:210mm;height:297mm;margin:10mm auto;padding:13mm 13mm 16mm;background:#fff;overflow:hidden;page-break-after:always;break-after:page;font-size:9.6pt;line-height:1.45;display:flex;flex-direction:column}
.pc{flex:1;min-height:0;overflow:hidden}
.mono .kpi b,.mono .st .sn,.mono .rs1 .ap,.mono .arrow em.up{color:#111827}
.mono .ulg b.up{color:#111827;text-decoration:underline;text-decoration-thickness:1.6px;text-underline-offset:2px}
.mono .gyp svg,.mono .ex img,.mono .mp img{filter:grayscale(1)}
.mono .rs{color:#fff}
.ucard dl{display:grid;grid-template-columns:22mm 1fr;gap:4px 8px;margin:6px 0 0}.ucard dt{font-weight:700;font-size:.9em;color:${C.mute}}.ucard dd{margin:0;line-height:1.6}
.uh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-bottom:1px solid ${C.line};padding-bottom:4px}.uh b{font-size:1.12em}.uh span{color:${C.mute};font-size:.86em}
.en{display:inline-flex;width:1.4em;height:1.4em;border-radius:50%;background:${C.ink};color:#fff;font-size:.8em;align-items:center;justify-content:center;margin-right:6px}
.cv1 .c1{height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:22mm 6mm 14mm}
.c1-d{margin:0;font-size:11pt;letter-spacing:.12em;color:${C.mute}}
.c1-m{border-top:1px solid ${C.ink};border-bottom:1px solid ${C.ink};padding:16mm 0}
.c1-e{margin:0;font-family:"Noto Serif KR","Noto Serif CJK KR",Georgia,serif;font-size:40pt;letter-spacing:.04em;font-weight:400;line-height:1.1}
.c1-k{margin:5mm 0 0;font-size:15pt;letter-spacing:.5em;color:${C.ink}}
.c1-n{margin:0;font-size:16pt;letter-spacing:.08em;text-align:right}.c1-a{margin:0;font-size:9.5pt;letter-spacing:.3em;color:${C.mute};text-align:right}
.cv2 .c2{height:100%;display:flex;flex-direction:column;gap:12mm;padding:16mm 4mm 10mm}
.c2-k{margin:0;font-size:11pt;letter-spacing:.2em;color:${C.mute}}.c2-n{margin:3mm 0 0;font-size:26pt;font-weight:700}.c2-n small{font-size:13pt;color:${C.mute};font-weight:400}
.c2-p{margin:2mm 0 0;font-size:11pt;color:${C.mute}}
.c2-t{border-top:2px solid ${C.ink};padding-top:7mm;flex:1}.c2-t b{font-size:12pt;letter-spacing:.2em}
.c2-t ol{margin:6mm 0 0;padding-left:8mm;font-size:12pt;line-height:2.2}.c2-f{margin:0;font-size:9.5pt;color:${C.mute}}
.cv3 .c3{height:100%;display:flex;flex-direction:column;gap:4mm;padding:1mm 0 0}
.c3-k{margin:0;font-size:11pt;letter-spacing:.3em;color:${C.mute};text-align:center}
.c3-a{display:flex;gap:6mm;flex:none;height:124mm}
.c3-g{width:124mm;flex:none}.c3-g svg{display:block;width:100%;height:100%;border-radius:8px}
.mono .c3-g svg,.mono .c3-ri svg{filter:grayscale(1)}
.c3-s{flex:1;min-width:0;display:flex;flex-direction:column;gap:3mm}
.c3-n{flex:1;display:flex;flex-direction:column;gap:3mm;min-height:0}
.hb{flex:1;border:1.5px solid ${C.ink};border-radius:10px;padding:1mm 2mm;text-align:center;display:flex;flex-direction:column;justify-content:center;min-height:0}
.hb b{display:block;font-size:31pt;line-height:1.05;letter-spacing:-.01em}.hb span{display:block;margin-top:1.2mm;font-size:10.2pt;color:${C.mute}}
.c3-q{flex:none;border:1px solid ${C.ink};border-radius:10px;padding:2.4mm 2.6mm}
.c3-qh{display:flex;gap:3mm;align-items:center}.c3-qr{flex:none;width:23mm;height:23mm}.c3-qr svg{display:block;width:100%;height:100%}
.c3-q b{font-size:10.4pt;line-height:1.35}.c3-q p{margin:1.4mm 0 0;font-size:8.2pt;line-height:1.45}.c3-q .c3-qn{color:${C.mute};font-size:7.6pt}
.c3-b{display:grid;grid-template-columns:1fr 1fr;gap:7mm;width:100%;flex:1;min-height:0;border-top:1px solid ${C.line};padding-top:4mm}
.c3-t{font-size:10.8pt;line-height:1.65;min-height:0}
.c3-l{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;margin-bottom:3mm}.c3-l b{font-size:23pt;line-height:1.1;font-family:"Noto Serif KR","Noto Serif CJK KR",serif;letter-spacing:.06em}.c3-l span{color:${C.mute};font-size:9.6pt}
.c3-t p{margin:0 0 3.2mm}.c3-t p i{display:block;font-style:normal;font-weight:700;color:${C.mute};font-size:8.8pt;letter-spacing:.04em;margin-bottom:.4mm}
.c3-r{font-size:9.4pt;line-height:1.55;min-height:0}
.c3-h{display:block;font-size:11pt;letter-spacing:.06em;margin-bottom:2mm}
.c3-ri{float:right;width:40mm;margin:0 0 2mm 3mm}.c3-ri svg{display:block;width:100%;height:auto}
.c3-o{margin:0;padding:0;list-style:none;counter-reset:c3}.c3-o li{counter-increment:c3;margin:0 0 2.2mm}
.c3-o li b{display:block;font-size:9.8pt}.c3-o li b::before{content:counter(c3);display:inline-flex;width:1.35em;height:1.35em;border-radius:50%;border:1px solid ${C.ink};font-size:.82em;align-items:center;justify-content:center;margin-right:5px}
.mk{display:inline-flex;width:1.45em;height:1.45em;border-radius:50%;background:${C.ink};color:#fff;font-style:normal;font-weight:700;font-size:.78em;align-items:center;justify-content:center;margin:0 1px;vertical-align:.08em}
.cover .cv{height:100%;display:flex;flex-direction:column;justify-content:space-between}.cv-top{display:flex;justify-content:space-between;font-size:11pt;color:${C.mute}}
.cv-top .code{border:1.5px solid ${C.ink};border-radius:6px;padding:1px 8px;color:${C.ink};font-weight:700}
.cv-mid{border-top:3px solid ${C.ink};padding-top:10mm}.cv-k{margin:0;font-size:12pt;letter-spacing:.3em;color:${C.mute}}.cv-mid h1{margin:3mm 0 6mm;font-size:30pt;line-height:1.2}
.cv-n{margin:0;font-size:20pt;font-weight:700}.cv-n small{font-size:12pt;color:${C.mute};font-weight:400}.cv-p{margin:2mm 0 0;font-size:12pt;color:${C.mute}}
.cv-g{display:flex;gap:6mm;align-items:center;margin-top:10mm}.cv-g svg{width:62mm;height:auto;border-radius:6px}.cv-g b{display:block;font-size:22pt;font-family:"Noto Serif KR","Noto Serif CJK KR",serif;letter-spacing:.06em}.cv-g span{font-size:10pt;color:${C.mute}}
.mono .cv-g svg{filter:grayscale(1)}
.cv-toc{border-top:1px solid ${C.line};padding-top:5mm}.cv-toc b{font-size:11pt}.cv-toc ol{columns:2;margin:3mm 0 0;padding-left:6mm;font-size:10.5pt;line-height:1.9}
.cv-foot{font-size:9pt;color:${C.mute}}
.pl{width:100%;border-collapse:collapse;font-size:9pt}.pl th{text-align:left;font-size:8pt;color:${C.mute};border-bottom:1.5px solid ${C.ink};padding:3px 5px}
.pl td{border-bottom:1px solid ${C.line};padding:6px 5px;vertical-align:top}.pl-t{width:30%}.pl-t small{display:block;color:${C.mute};font-size:7.8pt}.pl-n,.pl-r{width:9%;white-space:nowrap;text-align:right}.pl-r small{display:block;color:${C.mute}}.pl-m{line-height:1.5}
.mpn{margin:3px 0 0;font-size:9pt;line-height:1.5;color:${C.ink}}
.roomy .page{font-size:10.6pt;line-height:1.6}
.roomy .sh{font-size:13pt;margin:4px 0 8px}.roomy .cp{font-size:11pt;line-height:1.9}.roomy .lead{font-size:10.8pt;line-height:1.65}.roomy .note{font-size:8.8pt;line-height:1.55}
.roomy .box{padding:12px 14px}.roomy .box h3{font-size:12pt}.roomy .blk{margin-bottom:13px}
.roomy .exs{grid-template-columns:1fr;grid-auto-rows:84mm}.roomy .ex{padding:9px 12px;height:84mm}.roomy .ex .im{flex:1;min-height:0;padding:4px}.roomy .ex img{max-height:100%}
.roomy .ex figcaption{font-size:9.6pt}.roomy .ex .rs{font-size:8.6pt}.roomy .ex p{font-size:10pt;line-height:1.6;margin-top:3px}.roomy .exn{font-size:9.8pt}
.roomy .mps{grid-template-columns:1fr 1fr;gap:12px}.roomy .mp{font-size:9.4pt}.roomy .mp img,.roomy .mp .noth{height:118mm}.roomy .mp b{font-size:10.4pt}
.roomy .pl{font-size:10pt}.roomy .pl td{padding:8px 6px}.roomy .gd p{font-size:10pt}.roomy .gd b{font-size:11pt}
.roomy .gyq,.roomy .gyk,.roomy .gyr{font-size:10.2pt}
.exn{margin:3px 0 0;padding:4px 7px;border-left:3px solid ${C.ink};background:#f8fafc;font-size:8.8pt;line-height:1.5}.exn i{display:block;font-style:normal;font-weight:700;font-size:7.6pt;color:${C.mute}}
.th{margin:8px 0 2px;font-size:10.2pt}
.gyw{display:flex;gap:5mm;align-items:center}.gyp{flex:none;width:66mm}.gyp svg{display:block;width:100%;height:auto;border-radius:6px}
.gyt{flex:1;min-width:0}.gyl{display:flex;align-items:baseline;gap:8px}.gyl b{font-size:20pt;letter-spacing:.06em;font-family:"Noto Serif KR","Noto Serif CJK KR",serif}.gyl span{color:${C.mute};font-size:10.5pt}
.gys{margin:1px 0 6px;color:${C.mute};font-size:8.4pt}.gyq{margin:0 0 6px;font-size:9pt}
.gyk,.gyr{margin:0 0 5px;padding:5px 8px;border-radius:6px;background:#f8fafc;font-size:9.2pt}.gyk i,.gyr i{display:block;font-style:normal;font-weight:700;font-size:7.8pt;color:${C.mute};margin-bottom:1px}
.gd{margin:0 0 6px;padding:6px 9px;border:1px solid ${C.line};border-radius:7px}.gd b{display:flex;gap:7px;align-items:center;font-size:10pt}
.gd b span{display:inline-flex;width:17px;height:17px;border-radius:50%;background:${C.ink};color:#fff;font-size:8pt;align-items:center;justify-content:center}.gd p{margin:3px 0 0;font-size:9pt;line-height:1.55}
#flow{position:absolute;left:-9999px;top:0;visibility:hidden}
.blk{margin-bottom:9px}.blk .box{margin-bottom:0}
.sh{font-size:11pt;margin:2px 0 6px}.cp{font-size:10pt;line-height:1.75;margin:0}
.vd{font-size:10pt;font-weight:700;margin:6px 0 0}
.bandrow{display:grid;grid-template-columns:58px 1fr;align-items:center;gap:8px;margin:4px 0}.bandrow span{font-size:8.5pt;font-weight:700}
.lg.wrap{flex-wrap:wrap;gap:4px 12px;margin-top:6px}
.ulg{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin-top:7px;font-size:8pt}
.ulg span{display:flex;align-items:center;gap:5px;min-width:0}.ulg i{flex:none;width:9px;height:9px;border-radius:2px}
.ulg em{font-style:normal;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ulg b{flex:none;width:30px;text-align:right;font-variant-numeric:tabular-nums}.ulg b.up{color:#dc2626}
.ulg .h b{font-size:7pt;font-weight:600;color:${C.mute}}
.lg b{color:${C.ink}}
.pv .bar{display:none}.pv .page{margin:6px auto;box-shadow:0 1px 6px rgba(15,23,42,.18)}
.pv .blk{position:relative}.pv .page.sc{position:relative}
.pv .rm{position:absolute;top:1px;right:1px;z-index:3;border:0;border-radius:999px;padding:2px 9px;font-weight:700;font-size:8pt;line-height:1.5;font-family:inherit;background:rgba(15,23,42,.72);color:#fff;cursor:pointer}
.pv .page.sc>.rm{top:11mm;right:44mm}
.pv .rm:hover{background:#dc2626}
@media print{#flow{display:none}#pages{zoom:1!important}.rm{display:none!important}}
@media print{body{background:#fff}.noprint{display:none}.page{margin:0;box-shadow:none}}
.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${C.ink};padding-bottom:6px;margin-bottom:10px}
.ttl{font-size:17pt;font-weight:800;letter-spacing:-.02em}.ttl.s{font-size:12pt}
.sub{color:${C.mute};font-size:9pt;margin-top:2px}
.code{font-family:ui-monospace,Menlo,monospace;font-weight:700;font-size:10pt;border:1.5px solid ${C.ink};border-radius:6px;padding:2px 7px}
.ft{position:absolute;left:13mm;right:13mm;bottom:8mm;display:flex;justify-content:space-between;font-size:7.5pt;color:${C.mute};border-top:1px solid ${C.line};padding-top:4px}
h2{font-size:14pt;margin:4px 0 6px}h2 small{font-size:9pt;color:${C.mute};font-weight:600;margin-left:6px}
h3{font-size:10.5pt;margin:0 0 6px}
.box{border:1px solid ${C.line};border-radius:10px;padding:9px 11px;margin-bottom:9px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9px}.two .box{margin-bottom:9px}
.note{color:${C.mute};font-size:8pt;margin:5px 0 0}
.lead{margin:0 0 8px;font-size:10pt}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.kpi{background:${C.soft};border-radius:10px;padding:9px 10px;display:flex;flex-direction:column}
.kpi b{font-size:19pt;font-weight:800;color:#0f766e;line-height:1.1}.kpi span{font-size:8.5pt;font-weight:700;margin-top:3px}.kpi i{font-style:normal;font-size:7.5pt;color:${C.mute};margin-top:2px}
.lg{display:flex;gap:10px;font-size:7.5pt;color:${C.mute};margin-top:3px}.lg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:3px;vertical-align:-1px}
table{border-collapse:collapse}
.bars{width:100%}.bars td{padding:2px 3px;font-size:8.5pt}.bars .nm{max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nv{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.flow{display:flex;align-items:center;gap:6px}.flow i{font-style:normal;color:${C.mute};font-size:14pt}
.st{flex:1;background:${C.soft};border-radius:9px;padding:8px 10px;display:flex;flex-direction:column}.st .sn{font-size:7.5pt;font-weight:800;color:#0f766e}.st b{font-size:15pt;font-weight:800}.st span:last-child{font-size:8pt;color:${C.mute}}
.focus{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.fc{background:${C.soft};border-radius:9px;padding:8px 10px}.fc b{display:block;font-size:10pt}.fc>span{font-size:8pt;color:${C.mute}}
.arrow{display:flex;align-items:baseline;gap:5px;margin-top:4px}.arrow em{font-style:normal;font-size:15pt;font-weight:800}.arrow em.up{color:#16a34a}.arrow small{font-size:7.5pt;color:${C.mute}}
.cmp{width:100%}.cmp th{font-size:7.5pt;color:${C.mute};text-align:left;font-weight:600;padding:0 3px 3px}.cmp td{padding:3px;font-size:8.5pt;border-top:1px solid ${C.soft}}
.cmp .nm{max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cmp small{color:${C.mute};font-size:7pt}
.mps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.mp{display:flex;flex-direction:column;gap:2px;font-size:8pt}.mp img,.mp .noth{width:100%;height:64mm;object-fit:cover;object-position:top;border:1px solid ${C.line};border-radius:6px;background:${C.soft}}
.tight .mp img,.tight .mp .noth{height:50mm}
.mp .noth{display:flex;align-items:center;justify-content:center;color:${C.mute}}.mp b{font-size:8.5pt;line-height:1.3}.mp span{color:${C.mute}}
.exs{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:76mm;gap:7px}
.ex{margin:0;border:1px solid ${C.line};border-radius:9px;padding:6px 8px;display:flex;flex-direction:column;overflow:hidden}
.ex figcaption{display:flex;gap:5px;align-items:center;font-size:8pt}.ex .no{font-weight:800}.ex .rs{color:#fff;border-radius:999px;padding:0 7px;font-size:7.5pt;font-weight:700}.ex .src{color:${C.mute};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .im{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;margin:4px 0;background:#fafafa;border-radius:5px}
.ex img{max-width:100%;max-height:100%;object-fit:contain}
.ex p{margin:0;font-size:8.3pt;line-height:1.35}
.cm .ctext{font-size:10pt;line-height:1.7;white-space:normal}
.rs1{border-top:1px solid ${C.soft};padding:6px 0}.rs1:first-of-type{border-top:0}.rs1 b{font-size:9.5pt}.rs1 p{margin:2px 0}.rs1 .ap{color:#0f766e}.rs1 .ct{font-size:7.5pt;color:${C.mute}}
.blank{flex:1;border:1px dashed ${C.line};border-radius:10px;margin-top:6mm;padding:8px;color:${C.mute}}
.scale{width:100%;margin-bottom:9px}.scale th{font-size:7.5pt;color:${C.mute};font-weight:600;padding:3px;width:15%}.scale th:first-child{width:auto}
.scale td{border-top:1px solid ${C.line};padding:10px 4px;font-size:10pt}.scale .ck{text-align:center}.scale .ck i{display:inline-block;width:12px;height:12px;border:1.5px solid ${C.ink};border-radius:3px}
.qq{margin:4px 0 6px 18px;padding:0}.qq li{margin:4px 0}
.mini{font-size:8pt;color:${C.mute};margin:6px 0 2px}
.line{border-bottom:1px solid #94a3b8;height:11mm}
.sq{padding:5px 0;border-top:1px solid ${C.soft}}.sq:first-child{border-top:0}.sq p{margin:0 0 4px;font-size:10pt}
.ops{display:flex;flex-wrap:wrap;gap:6px 18px}.ops.col{flex-direction:column;gap:7px;margin-top:4px}
.cb{display:inline-flex;align-items:center;gap:6px;font-size:10pt}.cb i{display:inline-block;width:12px;height:12px;border:1.5px solid ${C.ink};border-radius:3px}
.opts{display:flex;flex-wrap:wrap;gap:16px;margin:4px 0}
.ret{font-size:9pt;margin-top:8px}
`;
