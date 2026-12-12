// ashrain.out — 개념 카드 「수직선 세트」의 수직선 그림 계산 (lib/numline.js · 2026-12-11) — 그리기는 components/NumLinePanel.jsx
// 자료: public/concept-numline/<학기>.json(printav/tools/concept_numline.py — 프린트 자료에서 만든 것).
//   nl = { lo, hi, every?, segs?: [[a, a포함, b, b포함]](a/b 가 null 이면 그쪽 끝까지), dots?: [[값, "f"|"r"|"o", 글자?]], arcs?: [[from, to, 글자?]] }
//   수: 정수 · "p/q" 문자열. 글자: 무대 수식 글자(「−{12/4}」 · 「1.7」 — 분수는 {p/q}).
//   점 "f" 주어진 수 · "r" 답(고리) · "o" 지운 후보. 띠 = 범위(포함 ● · 빠짐 ○ · 끝까지 화살). 호 = 원점까지의 거리(축 아래).
// 순수 함수 — 그리는 쪽(SVG)과 테스트(tests/concept-numline.test.mjs)가 같은 좌표를 쓴다.

/** 수 → 실수 (2 · "-5/2" · "1.5" · null) */
export function numVal(v) {
  if (v == null) return null;
  if (typeof v === "number") return v;
  const m = String(v).trim().match(/^([-−]?)(\d+)\/(\d+)$/);
  if (m) return (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3]));
  return Number(String(v).replace("−", "-"));
}

/** 글자 폭 어림(px) — 분수는 분자 · 분모 중 긴 쪽 */
export function labelWidth(s, fs = 13) {
  const m = String(s ?? "").match(/^([−+-]?)(\d*)\{(\d+)\/(\d+)\}$/);
  if (m) return (0.62 * m[1].length + 0.6 * m[2].length + 0.58 * Math.max(m[3].length, m[4].length) + 0.4) * fs;
  return 0.6 * String(s ?? "").length * fs;
}
export const isFrac = (s) => /\{\d+\/\d+\}/.test(String(s ?? ""));

/** 눈금 글자(정수) */
const intText = (k) => (k < 0 ? `−${-k}` : String(k));

/**
 * 수직선 한 장의 좌표. W = viewBox 폭(높이는 내용에 맞춰 H).
 * 돌려주는 것: { W, H, ay, x0, x1, ticks[{x, v, big, lab}], bands[{xa, xb, a, b, ac, bc, rayL, rayR}], dots[{x, kind, lab, ly}], arcs[{xa, xb, d, depth, lab, lx, ly}] }
 */
export function nlGeom(nl, { W = 280, pad = 20, fs = 14 } = {}) {
  const lo = Math.floor(nl.lo), hi = Math.ceil(nl.hi), n = Math.max(1, hi - lo);
  const every = Math.max(nl.every || 1, n <= 12 ? 1 : n <= 20 ? 2 : 4);   // 카드가 좁아 프린트보다 성기게(0은 늘)
  const x0 = pad, x1 = W - pad;
  const X = (v) => +(x0 + ((numVal(v) - lo) * (x1 - x0)) / n).toFixed(2);

  // 점 글자 — 왼쪽부터 가장 낮은 층에(앞 글자와 가로로 겹치면 한 층 위로). 같은 자리 · 같은 글자는 한 번만.
  const dots = [];
  const levels = [];
  const seen = new Map();
  const raw = (nl.dots || []).map(([v, kind, lab]) => ({ x: X(v), v: numVal(v), kind, lab: lab ?? null }))
    .sort((a, b) => a.x - b.x);
  let fracTop = false;
  for (const d of raw) {
    let lv = -1;
    if (d.lab) {
      const key = `${d.x}|${d.lab}`;
      if (seen.has(key)) lv = seen.get(key);
      else {
        const w = labelWidth(d.lab, fs), a = d.x - w / 2 - 4, b = d.x + w / 2 + 4;
        lv = 0;
        while (lv < levels.length && levels[lv].some(([p, q]) => !(b < p || a > q))) lv++;
        if (lv === levels.length) levels.push([]);
        levels[lv].push([a, b]);
        seen.set(key, lv);
      }
      if (isFrac(d.lab)) fracTop = true;
    }
    dots.push({ ...d, lv });
  }
  // 글자 가운데 높이: 보통 글자는 축 위 16, 분수는 25(분모가 점의 고리 위로) · 층마다 위로 step
  const step = fracTop ? 30 : 19;
  const off = (d) => (isFrac(d.lab) ? 26 : 17) + d.lv * step;
  const need = Math.max(0, ...dots.filter((d) => d.lv >= 0).map((d) => off(d) + (isFrac(d.lab) ? 14 : 9)));
  const ay = Math.max(16, 6 + need);
  for (const d of dots) d.ly = d.lv < 0 ? null : +(ay - off(d)).toFixed(1);

  // 눈금
  const ticks = [];
  for (let k = lo; k <= hi; k++) {
    const lab = (k - lo) % every === 0 || k === 0;
    ticks.push({ x: X(k), v: k, big: k === 0, lab: lab ? intText(k) : null });
  }

  // 범위 띠
  const bands = (nl.segs || []).map(([a, ac, b, bc]) => ({
    xa: a == null ? x0 - 14 : X(a), xb: b == null ? x1 + 14 : X(b),
    a: a == null ? null : numVal(a), b: b == null ? null : numVal(b), ac: !!ac, bc: !!bc, rayL: a == null, rayR: b == null,
  }));

  // 원점까지의 거리 — 축 아래로 휜 점선 + 글자
  const arcs = (nl.arcs || []).map(([a, b, lab]) => {
    const xa = X(a), xb = X(b), dx = Math.abs(xb - xa);
    const depth = Math.min(30, 12 + dx * 0.12);
    const y = ay + 5;
    return { xa, xb, depth, lab: lab ?? null, d: `M${xa} ${y} Q${((xa + xb) / 2).toFixed(1)} ${(y + depth * 2).toFixed(1)} ${xb} ${y}`,
      lx: +((xa + xb) / 2).toFixed(1), ly: +(y + depth + (isFrac(lab) ? 16 : 13)).toFixed(1) };
  });
  const bottom = Math.max(ay + 25, ...arcs.map((r) => r.ly + (isFrac(r.lab) ? 13 : 6)));
  return { W, H: Math.ceil(bottom + 4), ay, x0, x1, lo, hi, ticks, bands, dots, arcs };
}

/** 범위 띠 → 부등호 글자(검산용 — 화면 글자는 자료의 a 를 쓴다) */
export function segText([a, ac, b, bc], fmt = (v) => String(v)) {
  if (a == null && b == null) return "x";
  if (a == null) return `x ${bc ? "≤" : "<"} ${fmt(b)}`;
  if (b == null) return `x ${ac ? "≥" : ">"} ${fmt(a)}`;
  return `${fmt(a)} ${ac ? "≤" : "<"} x ${bc ? "≤" : "<"} ${fmt(b)}`;
}

/** 글자 → 조각(분수 {p/q} · 대분수 w{p/q} · 변수 x a · 나머지) — 화면 글자 그리기용 */
export function mathParts(s) {
  const out = [];
  const re = /([−+]?)(\d*)\{(\d+)\/(\d+)\}|(?<![A-Za-z])([xa])(?![A-Za-z])/g;
  let i = 0, m;
  const str = String(s ?? "");
  while ((m = re.exec(str))) {
    if (m.index > i) out.push({ t: str.slice(i, m.index) });
    if (m[5]) out.push({ v: m[5] });
    else out.push({ sg: m[1], w: m[2], n: m[3], d: m[4] });
    i = m.index + m[0].length;
  }
  if (i < str.length) out.push({ t: str.slice(i) });
  return out;
}
