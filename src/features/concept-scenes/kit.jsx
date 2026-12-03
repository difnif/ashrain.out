// ashrain.out — 개념 장면(움직이는 그림) 그리기 도구 (features/concept-scenes/kit.jsx)
// 개념 카드의 「[[fig:씬]]」 자리에 놓이는 장면을 시청각 콘텐츠(교실 모니터 · 해설 액자)와 같은 방식으로 그린다:
//   장면 = 시간 t(ms) → 그림의 순수 함수(features/display/core.js 의 seg · beats · E), 재생기는 components/SceneAv.jsx.
// 두 그림체 — 테마에 귀속(09-16 결정 그대로):
//   math(라이트) = 시청각 콘텐츠 렌더러 그대로 — 한지 바탕, 먹선, 색 강조, 수식 글자(draw.jsx MText).
//   art(다크)   = 강사도구 카드 그림체 — 감지 바탕에 금니 붓획(시록고 격언 그림 gyScene 의 붓: 굵기가 살아 있는 획 · 옅은 떨림),
//                 물건은 예전 그림 파일(public/slots.json 의 모양 설명)을 보고 붓으로 다시 그렸다(props.jsx).
// 같은 장면 코드가 두 그림체로 그려진다: kit(look, C) 가 돌려주는 도구(d.line · d.poly · d.circle …)가 그림체를 맡는다.
// 무대: 960 × 640(3 : 2), 아래로 +y. 자막은 무대 밖(재생기의 HTML 한 줄)이라 무대에는 그림과 식만 둔다.
import { MText, mathWidth, PALETTE as AVP, SANS, TITLE } from "../display/draw.jsx";
import { arcPts, partial, polar, add2, sub2, mul2, len2, clamp, lerp } from "../display/core";

export const SW = 960, SH = 640;

/* ══════════ 팔레트 ══════════ */
// math = 시청각 콘텐츠 라이트(한지) 그대로 + 물건 칠(옅은 색), art = 감지 · 금니 + 예전 그림의 물감(청금 · 녹청 · 황토 · 주)
const PIG_ART = {
  red: "#C9573F", ochre: "#C8913F", lapis: "#4E6FB8", verdi: "#3E9483", wood: "#B07A45", paper: "#E9DDBF",
  metal: "#9AA6B8", green: "#6E9E4E", yellow: "#D9B24A", pink: "#D98A8A", dark: "#0F1630", white: "#EDE3CB",
};
const PIG_MATH = {
  red: "#E2685A", ochre: "#E0A64A", lapis: "#6E95D6", verdi: "#58AE9B", wood: "#D29A5E", paper: "#FFFDF6",
  metal: "#B7C0CC", green: "#8CBB62", yellow: "#EEC24A", pink: "#EBA3A3", dark: "#5A4B36", white: "#FFFFFF",
};
export const PALETTE = {
  art: {
    ...AVP.dark, name: "art",
    bg: ["#222c50", "#1B2340", "#161d38"], halo: "#1B2340", paper: "#1B2340",
    ink: "#F2E8D0", soft: "#BDB3A0", line: "#DDBE6E", gold: "#F0CB62", ju: "#E8735A",
    coral: "#EE8670", teal: "#6FCDBD", sky: "#93B6F2", lilac: "#C9AEF2", leaf: "#A9D78A",
    faint: "rgba(242,232,208,0.18)", grid: "rgba(221,190,110,0.13)",
    pig: PIG_ART, pigO: 0.9, washO: 0.13, mixK: 0.34,
  },
  math: {
    ...AVP.light, name: "math",
    line: "#3B3021", ju: "#C34E3E",
    pig: PIG_MATH, pigO: 0.55, washO: 0.2,
  },
};
export const lookOf = (theme) => (theme === "dark" ? "art" : "math");

/* ══════════ 붓 (시록고 격언 그림 gyScene 의 붓을 옮김) ══════════ */
const PROF = {
  even: [[0, 0.82], [0.5, 1], [1, 0.82]],
  line: [[0, 0.55], [0.12, 1], [0.75, 0.82], [1, 0.32]],
  taper: [[0, 0.2], [0.2, 1], [0.7, 0.7], [1, 0]],
  soft: [[0, 0.15], [0.3, 1], [0.7, 1], [1, 0.15]],
};
const easeP = (pts, t) => {
  for (let j = 1; j < pts.length; j++) if (t <= pts[j][0]) {
    const [t0, v0] = pts[j - 1], [t1, v1] = pts[j], u = (t - t0) / (t1 - t0 || 1);
    return v0 + ((v1 - v0) * (1 - Math.cos(Math.PI * u))) / 2;
  }
  return pts[pts.length - 1][1];
};
const hashOf = (arr) => { let h = 2166136261; for (const v of arr) { h ^= Math.round(v * 8) | 0; h = Math.imul(h, 16777619); } return h >>> 0; };
const xrng = (seed) => { let x = seed || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const f1 = (v) => Math.round(v * 10) / 10;
/** 캣멀롬 곡선 — 점마다 [x, y, 방향] */
function spline(pts, closed, k = 8) {
  const n = pts.length, out = [], g = (j) => (closed ? pts[(j + n) % n] : pts[Math.max(0, Math.min(n - 1, j))]);
  if (n < 2) return pts.map((p) => [p[0], p[1], 0]);
  for (let j = 0; j < (closed ? n : n - 1); j++) {
    const p0 = g(j - 1), p1 = g(j), p2 = g(j + 1), p3 = g(j + 2);
    for (let u = 0; u < k; u++) {
      const t = u / k, t2 = t * t, t3 = t2 * t;
      const f = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(closed ? out[0].slice() : pts[n - 1].slice());
  return out.map((p, j) => {
    const a = out[Math.min(out.length - 1, j + 1)], b = out[Math.max(0, j - 1)];
    return [p[0], p[1], Math.atan2(a[1] - b[1], a[0] - b[0])];
  });
}
/** 곧은 획을 손으로 그은 듯 — 가운데 두 점을 조금 비튼다(같은 획이면 늘 같게) */
function wobble(a, b, amt) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1) return [a, b];
  const r = xrng(hashOf([a[0], a[1], b[0], b[1]]));
  const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, w = Math.min(4, L * amt);
  const m = (k, o) => [a[0] + (b[0] - a[0]) * k + nx * o, a[1] + (b[1] - a[1]) * k + ny * o];
  return [a, m(0.33, (r() - 0.5) * w), m(0.67, (r() - 0.5) * w), b];
}
const BCACHE = new Map();
/** 붓획 윤곽(채움 경로) — pts 를 지나는 획, 굵기 W, 굵기 모양 prof, 앞쪽 p 만큼 */
function brushD(pts, W, prof, closed, p) {
  const key = `${pts.map((q) => `${f1(q[0])},${f1(q[1])}`).join(" ")}|${W}|${prof}|${closed ? 1 : 0}`;
  let hit = BCACHE.get(key);
  if (!hit) {
    const c = spline(pts, closed, Math.max(3, Math.min(10, Math.round(8))));
    const r = xrng(hashOf(pts.flat()) ^ (W * 97));
    const P = PROF[prof] || PROF.line;
    const w = c.map((_, j) => W * easeP(P, j / (c.length - 1 || 1)) * (1 + 0.24 * (r() - 0.5)));
    hit = { c, w };
    if (BCACHE.size > 6000) BCACHE.clear();
    BCACHE.set(key, hit);
  }
  const m = p >= 1 ? hit.c.length : Math.max(2, Math.round(hit.c.length * p));
  const c = hit.c.slice(0, m), w = hit.w.slice(0, m);
  const A = [], B = [];
  c.forEach(([x, y, a], j) => {
    const nx = -Math.sin(a), ny = Math.cos(a);
    A.push(`${f1(x + nx * w[j])} ${f1(y + ny * w[j])}`);
    B.push(`${f1(x - nx * w[j])} ${f1(y - ny * w[j])}`);
  });
  return `M${A.join("L")}L${B.reverse().join("L")}Z`;
}
/** 물 번짐 칠 — 둘레를 조금 흔든 닫힌 곡선 */
function washD(pts, jag) {
  const r = xrng(hashOf(pts.flat()) ^ 0x5bd1);
  const dense = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26));
    for (let j = 0; j < n; j++) dense.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  const q = dense.map(([x, y]) => [x + (r() - 0.5) * jag, y + (r() - 0.5) * jag]);
  return `M${q.map((v) => `${f1(v[0])} ${f1(v[1])}`).join("L")}Z`;
}
const hexRgb = (h) => { const s = h.replace("#", ""); const v = s.length === 3 ? s.split("").map((c) => c + c).join("") : s; return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)); };
const mixHex = (a, b, k) => { const p = hexRgb(a), q = hexRgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(",")})`; };
const pathOf = (pts, closed) => (pts && pts.length ? `M${pts.map((v) => `${f1(v[0])} ${f1(v[1])}`).join("L")}${closed ? "Z" : ""}` : "");

/* ══════════ 그리기 도구 한 벌 ══════════ */
/**
 * d = kit(look, C) — 장면 코드는 이 도구로만 그린다(그림체는 도구가 맡음).
 *   색 이름: "line"(기본 선) · "ink"(글자) · "gold" · "ju" · "teal" · "sky" · "coral" · "lilac" · "leaf" · "soft" 또는 "#hex",
 *           물건 칠은 "pig:red" · "pig:ochre" … (art = 짙은 물감, math = 옅은 칠)
 */
export function kit(look, C) {
  const art = look === "art";
  const col = (c) => {
    if (!c) return C.line;
    if (c[0] === "#" || c.startsWith("rgb")) return c;
    if (c.startsWith("pig:")) return C.pig[c.slice(4)] || C.line;
    return C[c] || c;
  };
  const SWK = art ? 1.18 : 1;   // 붓은 조금 굵게
  /** 물건 칠: art 는 감지와 물감을 k 만큼 섞은 불투명 색(선이 주인공), math 는 옅은 칠 그대로 */
  const fillOf = (c, fo, k) => {
    if (!art) return { fill: col(c), fo: fo ?? 0.5 };
    const hex = col(c);
    if (fo != null) return { fill: k != null && hex && hex[0] === "#" ? mixHex(C.paper, hex, k) : hex, fo };
    if (!hex || hex[0] !== "#") return { fill: hex, fo: 0.4 };
    return { fill: mixHex(C.paper, hex, k ?? C.mixK), fo: 1 };
  };
  const d = {
    art, C, col,
    /** art: 감지와 섞은 색(물건 칠과 같은 규칙) · math: 그 색 그대로 */
    mix: (c, k) => { const h = col(c); return art && h && h[0] === "#" ? mixHex(C.paper, h, k ?? C.mixK) : h; },
    /** 꺾은선(모서리는 꺾인 채) — 붓이면 변마다 따로 긋는다. p: 앞쪽부터 그려진 정도 */
    line(pts, o = {}) {
      const { p = 1, color, w = 4, dash, op = 1, closed = false, prof } = o;
      if (p <= 0 || op <= 0.001 || !pts || pts.length < 2) return null;
      const P = partial(pts, p, closed);
      const c = col(color);
      if (!art || dash) {
        return <path d={pathOf(P, closed && p >= 1)} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash}
          strokeLinecap="round" strokeLinejoin="round" opacity={op} />;
      }
      const out = [];
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.6) continue;
        out.push(<path key={i} d={brushD(wobble(a, b, 0.006), (w * SWK) / 2, prof || "line", false, 1)} fill={c} fillOpacity={0.94} />);
      }
      return <g opacity={op}>{out}</g>;
    },
    /** 닫힌 다각형 — fill 이 있으면 칠 먼저 */
    poly(pts, o = {}) {
      const { fill, fo, p = 1, op = 1, k } = o;
      if (op <= 0.001) return null;
      const F = fill ? fillOf(fill, fo, k) : null;
      return (
        <g opacity={op}>
          {F && p > 0 && <path d={pathOf(pts, true)} fill={F.fill} fillOpacity={F.fo * Math.min(1, p * 1.5)} />}
          {d.line(pts, { ...o, op: 1, closed: true })}
        </g>
      );
    },
    /** 칠만(선 없이) */
    fillShape(pts, o = {}) {
      const { color, fo, curve = false, k } = o;
      const F = fillOf(color, fo, k);
      if (F.fo <= 0.001) return null;
      const dd = curve ? `M${spline(pts, true, 6).map((v) => `${f1(v[0])} ${f1(v[1])}`).join("L")}Z` : pathOf(pts, true);
      return <path d={dd} fill={F.fill} fillOpacity={F.fo} />;
    },
    /** 매끈한 곡선(점들을 지나는) — 열린/닫힌 */
    curve(pts, o = {}) {
      const { p = 1, color, w = 4, op = 1, closed = false, fill, fo, prof, dash, k } = o;
      if (op <= 0.001 || p <= 0 || !pts || pts.length < 2) return null;
      const c = col(color);
      const F = fill ? fillOf(fill, fo, k) : null;
      const fillEl = F ? <path d={`M${spline(pts, true, 6).map((v) => `${f1(v[0])} ${f1(v[1])}`).join("L")}Z`} fill={F.fill} fillOpacity={F.fo * Math.min(1, p * 1.5)} /> : null;
      if (!art || dash) {
        const s = spline(pts, closed, 8).map((v) => [v[0], v[1]]);
        return <g opacity={op}>{fillEl}<path d={pathOf(partial(s, p), false)} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" /></g>;
      }
      return <g opacity={op}>{fillEl}<path d={brushD(pts, (w * SWK) / 2, prof || (closed ? "even" : "line"), closed, p)} fill={c} fillOpacity={0.94} /></g>;
    },
    /** 원(호) — a0 부터 반시계로 p 만큼. fill 이 있으면 칠 */
    circle(c, r, o = {}) {
      const { p = 1, a0 = 90, fill, fo, k, ...rest } = o;
      if (p <= 0) return null;
      const n = Math.max(16, Math.round(r / 3));
      const pts = arcPts(c, r, a0, a0 + 360 * Math.min(1, p), n);
      if (p >= 1) pts.pop();
      const F = fill ? fillOf(fill, fo, k) : null;
      return (
        <g>
          {F && <circle cx={c[0]} cy={c[1]} r={r} fill={F.fill} fillOpacity={F.fo * Math.min(1, p * 1.5)} />}
          {p >= 1 ? d.curve(pts, { ...rest, closed: true }) : d.curve(pts, { ...rest })}
        </g>
      );
    },
    arc(c, r, a0, a1, o = {}) { return d.curve(arcPts(c, r, a0, a1, Math.max(6, Math.round(Math.abs(a1 - a0) / 6))), o); },
    dot(p, o = {}) {
      const { r = 7, color, op = 1, ring } = o;
      if (op <= 0.001) return null;
      return <circle cx={p[0]} cy={p[1]} r={r} fill={col(color)} opacity={op} stroke={ring ? col(ring) : undefined} strokeWidth={ring ? 3 : 0} />;
    },
    /** 화살표 */
    arrow(p, q, o = {}) {
      const { color, w = 4, h = 15, op = 1, dash, prog = 1 } = o;
      if (op <= 0.001 || prog <= 0) return null;
      const e = [p[0] + (q[0] - p[0]) * prog, p[1] + (q[1] - p[1]) * prog];
      const a = Math.atan2(e[1] - p[1], e[0] - p[0]);
      const tail = [e[0] - h * 0.55 * Math.cos(a), e[1] - h * 0.55 * Math.sin(a)];
      const hd = [[e[0] - h * Math.cos(a - 0.45), e[1] - h * Math.sin(a - 0.45)], e, [e[0] - h * Math.cos(a + 0.45), e[1] - h * Math.sin(a + 0.45)]];
      return (
        <g opacity={op}>
          {d.line([p, tail], { color, w, dash })}
          <path d={pathOf(hd, true)} fill={col(color)} stroke={col(color)} strokeWidth={2} strokeLinejoin="round" />
        </g>
      );
    },
    /** 각 표시(작은 쪽) — V 에서 A · B 방향 */
    angle(V, A, B, o = {}) {
      const { r = 40, color = "gold", p = 1, label, size = 30, lr, fo = 0.2, op = 1, w = 3.4 } = o;
      if (p <= 0 || op <= 0.001) return null;
      const aA = (Math.atan2(-(A[1] - V[1]), A[0] - V[0]) * 180) / Math.PI;
      const aB = (Math.atan2(-(B[1] - V[1]), B[0] - V[0]) * 180) / Math.PI;
      let dd = aB - aA;
      while (dd > 180) dd -= 360;
      while (dd < -180) dd += 360;
      const arc = arcPts(V, r, aA, aA + dd * p);
      const lp = polar(V, lr || r + size * 0.9, aA + dd / 2);
      return (
        <g opacity={op}>
          <path d={pathOf([V, ...arc], true)} fill={col(color)} fillOpacity={fo} />
          {d.curve(arc, { color, w })}
          {label && p >= 1 && d.label(lp, label, { color, size })}
        </g>
      );
    },
    /** 직각 표시 */
    right(V, A, B, o = {}) {
      const { s = 20, color, op = 1, w = 2.6 } = o;
      const u = mul2(sub2(A, V), 1 / len2(sub2(A, V))), v = mul2(sub2(B, V), 1 / len2(sub2(B, V)));
      const p1 = add2(V, mul2(u, s)), p2 = add2(p1, mul2(v, s)), p3 = add2(V, mul2(v, s));
      return d.line([p1, p2, p3], { color, w, op });
    },
    /** 같은 길이 표시 n 개 */
    ticks(A, B, n = 1, o = {}) {
      const { color, op = 1, s = 11, w = 3 } = o;
      const m = mul2(add2(A, B), 0.5), dv = sub2(B, A), L = len2(dv), u = [dv[0] / L, dv[1] / L], nr = [-u[1], u[0]];
      const out = [];
      for (let i = 0; i < n; i++) {
        const c = add2(m, mul2(u, (i - (n - 1) / 2) * 8));
        out.push(<g key={i}>{d.line([add2(c, mul2(nr, s)), add2(c, mul2(nr, -s))], { color, w })}</g>);
      }
      return <g opacity={op}>{out}</g>;
    },
    /** 수식 · 이름표(바탕 테두리로 선 위에서도 읽힘). s 는 draw.jsx 수식 표기(‹강조› · {분자/분모} · ^{지수} …) */
    label(p, s, o = {}) {
      const { size = 32, anchor = "middle", color = "ink", weight = 600, op = 1, halo = true } = o;
      if (op <= 0.001 || s == null || s === "") return null;
      return <MText x={p[0]} y={p[1] + size * 0.34} s={s} size={size} anchor={anchor} weight={weight}
        fill={col(color)} accent={col("gold")} halo={halo ? C.halo : undefined} opacity={op} C={C} />;
    },
    /** 한 줄 식(바탕 테두리 없음, 기준선 y) */
    eq(x, y, s, o = {}) {
      const { size = 40, anchor = "start", color = "ink", weight = 560, op = 1, accent } = o;
      if (op <= 0.001) return null;
      return <MText x={x} y={y} s={s} size={size} anchor={anchor} weight={weight} fill={col(color)} accent={col(accent || "gold")} opacity={op} C={C} />;
    },
    /** 한글 글자(그림 속 팻말 · 이름) — art 는 새론체, math 는 본문 글꼴 */
    word(p, s, o = {}) {
      const { size = 30, anchor = "middle", color = "ink", weight = 600, op = 1, halo = true } = o;
      if (op <= 0.001 || !s) return null;
      return (
        <text x={p[0]} y={p[1] + size * 0.34} fontSize={size} textAnchor={anchor} fontWeight={art ? 500 : weight}
          fontFamily={art ? TITLE : SANS} fill={col(color)} opacity={op}
          style={halo ? { paintOrder: "stroke", stroke: C.halo, strokeWidth: size * 0.18, strokeLinejoin: "round", whiteSpace: "pre" } : { whiteSpace: "pre" }}>{s}</text>
      );
    },
    /** 옅은 칠(강조 영역) — art 는 물 번짐 */
    wash(pts, o = {}) {
      const { color = "gold", op = 1, fo } = o;
      if (op <= 0.001) return null;
      const a = (fo ?? C.washO) * op;
      return art ? <path d={washD(pts, 6)} fill={col(color)} fillOpacity={a} /> : <path d={pathOf(pts, true)} fill={col(color)} fillOpacity={a} />;
    },
    /** 형광 번짐(지나간 길 강조) */
    glow(pts, o = {}) {
      const { color = "gold", op = 1, w = 16 } = o;
      if (op <= 0.01) return null;
      return <path d={pathOf(pts, false)} fill="none" stroke={col(color)} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={0.26 * op} />;
    },
    /** 판(식을 올려 두는 둥근 칸) */
    plate(x, y, w, h, o = {}) {
      const { op = 1, color = "line", fill } = o;
      if (op <= 0.001) return null;
      const r = Math.min(18, h / 2);
      return (
        <g opacity={op}>
          <rect x={x} y={y} width={w} height={h} rx={r} fill={fill ? col(fill) : (art ? "rgba(242,232,208,0.07)" : "rgba(255,252,243,0.72)")}
            stroke={col(color)} strokeOpacity={art ? 0.55 : 0.28} strokeWidth={2} />
        </g>
      );
    },
  };
  /** 수직선 — x0..x1 에 from..to, 눈금 step, 이름 every 마다. 돌려주는 at(v) 로 값의 자리 */
  d.numberLine = ({ x0, x1, y, from, to, step = 1, every = 1, p = 1, op = 1, size = 28, color = "line", tick = 12, labels = true, fmtv = (v) => (v < 0 ? `−${-v}` : `${v}`) }) => {
    const at = (v) => [lerp(x0, x1, (v - from) / (to - from)), y];
    if (op <= 0.001) return { at, node: null };
    const n = Math.round((to - from) / step);
    const node = (
      <g opacity={op}>
        {d.arrow([x0 - 18, y], [x1 + 30, y], { color, w: 3.2, prog: p })}
        {Array.from({ length: n + 1 }, (_, i) => {
          const v = from + i * step, q = at(v);
          if ((q[0] - x0) / (x1 - x0 || 1) > p + 0.001) return null;
          const lab = labels && Math.round((v - from) / step) % every === 0;
          return (
            <g key={i}>
              {d.line([[q[0], y - tick / 2], [q[0], y + tick / 2]], { color, w: 2.6 })}
              {lab && d.label([q[0], y + size * 1.05], fmtv(Math.round(v * 100) / 100), { size, color: "soft", weight: 500, halo: false })}
            </g>
          );
        })}
      </g>
    );
    return { at, node };
  };
  /** 좌표평면 — 원점 o(무대 좌표), 한 칸 u px, x · y 범위. P(x, y) → 무대 좌표 */
  d.axes = ({ o, u, xr, yr, p = 1, op = 1, grid = true, labels = true, size = 24, every = 1, names = true }) => {
    const P = (x, y) => [o[0] + x * u, o[1] - y * u];
    if (op <= 0.001) return { P, node: null };
    const gl = [];
    if (grid) {
      for (let x = Math.ceil(xr[0]); x <= xr[1]; x++) if (x) gl.push(<line key={`gx${x}`} x1={P(x, yr[0])[0]} y1={P(x, yr[0])[1]} x2={P(x, yr[1])[0]} y2={P(x, yr[1])[1]} stroke={C.grid} strokeWidth={1.4} />);
      for (let y = Math.ceil(yr[0]); y <= yr[1]; y++) if (y) gl.push(<line key={`gy${y}`} x1={P(xr[0], y)[0]} y1={P(xr[0], y)[1]} x2={P(xr[1], y)[0]} y2={P(xr[1], y)[1]} stroke={C.grid} strokeWidth={1.4} />);
    }
    const lab = [];
    if (labels) {
      for (let x = Math.ceil(xr[0]); x <= Math.floor(xr[1]); x++) if (x && x % every === 0) lab.push(<g key={`lx${x}`}>{d.label([P(x, 0)[0], P(x, 0)[1] + size * 0.95], x < 0 ? `−${-x}` : `${x}`, { size, color: "soft", weight: 500 })}</g>);
      for (let y = Math.ceil(yr[0]); y <= Math.floor(yr[1]); y++) if (y && y % every === 0) lab.push(<g key={`ly${y}`}>{d.label([P(0, y)[0] - size * 0.8, P(0, y)[1]], y < 0 ? `−${-y}` : `${y}`, { size, color: "soft", weight: 500 })}</g>);
      lab.push(<g key="o">{d.label([P(0, 0)[0] - size * 0.7, P(0, 0)[1] + size * 0.85], "O", { size, color: "soft", weight: 500 })}</g>);
    }
    const node = (
      <g opacity={op}>
        <g opacity={clamp(p * 2)}>{gl}</g>
        {d.arrow(P(xr[0], 0), [P(xr[1], 0)[0] + 26, P(xr[1], 0)[1]], { color: "line", w: 3, prog: clamp(p * 1.4) })}
        {d.arrow(P(0, yr[0]), [P(0, yr[1])[0], P(0, yr[1])[1] - 26], { color: "line", w: 3, prog: clamp(p * 1.4 - 0.2) })}
        {names && <g opacity={clamp(p * 2 - 1)}>
          {d.label([P(xr[1], 0)[0] + 30, P(xr[1], 0)[1] + 26], "x", { size: size + 4, color: "soft" })}
          {d.label([P(0, yr[1])[0] + 24, P(0, yr[1])[1] - 24], "y", { size: size + 4, color: "soft" })}
        </g>}
        <g opacity={clamp(p * 2 - 1)}>{lab}</g>
      </g>
    );
    return { P, node };
  };
  return d;
}

/** 수식 폭(가운데 맞춤 계산용) */
export const eqW = (s, size = 40, weight = 560) => mathWidth(s, size, weight);
/** 종이 결 — 짧고 가는 섬유 자국(같은 무대면 늘 같은 자리) */
const FIBERS = (() => {
  const r = xrng(0x9e3779b1), out = [];
  for (let i = 0; i < 70; i++) {
    const x = r() * SW, y = r() * SH, a = r() * Math.PI, L = 8 + r() * 22, bend = (r() - 0.5) * 8;
    out.push({ d: `M${f1(x)} ${f1(y)}q${f1(Math.cos(a) * L / 2 + bend)} ${f1(Math.sin(a) * L / 2 - bend)} ${f1(Math.cos(a) * L)} ${f1(Math.sin(a) * L)}`, o: 0.05 + r() * 0.06 });
  }
  return out;
})();
/** 무대 바탕(그라데이션 · art 는 감지 결, math 는 한지) */
export function Paper({ C, uid }) {
  const id = `csp${uid || "x"}${C.name}`;
  const fib = C.name === "art" ? "#E9D9A8" : "#8A7350";
  return (
    <>
      <defs>
        <radialGradient id={id} cx="50%" cy="10%" r="115%">
          <stop offset="0%" stopColor={C.bg[0]} />
          <stop offset="58%" stopColor={C.bg[1]} />
          <stop offset="100%" stopColor={C.bg[2]} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={SW} height={SH} fill={`url(#${id})`} />
      <g fill="none" stroke={fib} strokeWidth={1} strokeLinecap="round">
        {FIBERS.map((f, i) => <path key={i} d={f.d} strokeOpacity={f.o * (C.name === "art" ? 1 : 0.8)} />)}
      </g>
    </>
  );
}
