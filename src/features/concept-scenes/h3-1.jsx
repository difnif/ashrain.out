// ashrain.out — 고3-1(미적분Ⅱ) 개념 장면(움직이는 그림) — 수열의 극한 · 여러 가지 미분법 · 여러 가지 적분법
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형체는 예전 이미지 슬롯(public/slots.json — 걷는 아이 · 표지 기둥 · 작은 공 · 정사각 타일 · 유리병 · 동전 · 활 · 기차 ·
// 마트료시카 · 버스 · 수레바퀴 · 꼬리표 · 뱀 · 자 · 사발 · 언덕 · 자물쇠 · 열쇠 · 주머니 · 정류장 · 깃발)을 따른다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, check, cross, tv, scene2, capList } from "./parts";

const rect = (x, y, w, h) => [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]];
const box = (d, c, w, h, s, o = {}) => <g opacity={o.op ?? 1}>{d.poly(rect(c[0], c[1], w, h), { fill: o.fill || (d.art ? "pig:lapis" : "sky"), fo: d.art ? undefined : (o.fo ?? 0.16), k: 0.45, color: o.color || "line", w: o.lw || 2.6 })}{s != null && d.eq(c[0], c[1] + (o.size || 34) * 0.34, s, { size: o.size || 34, anchor: "middle", color: o.tc || "ink" })}</g>;
const sample = (f, a, b, Q, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return Q(x, f(x)); });
const axes2 = (d, O, x1, y0, y1, o = {}) => <g opacity={o.op ?? 1}>{d.arrow([o.x0 ?? O[0] - 14, O[1]], [x1, O[1]], { color: "line", w: 2.4, h: 13 })}{d.arrow([O[0], y0], [O[0], y1], { color: "line", w: 2.4, h: 13 })}
  {o.xn && d.eq(x1 - 4, O[1] + 34, o.xn, { size: 24, anchor: "end", color: "soft" })}{o.yn && d.eq(O[0] + 14, y1 + 10, o.yn, { size: 24, anchor: "start", color: "soft" })}</g>;
const ink = (d, pts, math, o = {}) => (math ? d.curve(pts, { color: o.color || "teal", w: o.w || 4.2, op: o.op ?? 1, dash: o.dash }) : d.curve(pts, { color: o.art || "pig:white", w: (o.w || 4.2) + 1, op: o.op ?? 1, dash: o.dash }));
const f2 = (v, n = 2) => (Math.abs(v) < 0.5 * 10 ** -n ? (0).toFixed(n) : v.toFixed(n).replace("-", "−"));

/* ══════════ 01 수열의 극한 — 반씩 좁혀 가는 걸음 ══════════ */
const seqLimDraw = (math) => (t, d, A) => {
  const px = (v) => 120 + v * 700, Y = 470, N = 9;
  const ST = Array.from({ length: N }, (_, i) => (math ? [0, 500, 1300, 2100, A(1), A(1) + 700, A(1) + 1300, A(1) + 1900, A(1) + 2400][i] : [0, 600, 1500, A(1) + 100, A(1) + 800, A(1) + 1400, A(1) + 1900, A(1) + 2400, A(2) + 300][i]));
  let pos = 1, moving = false;
  for (let n = 2; n <= N; n++) { const k = ease(t, ST[n - 1], ST[n - 1] + 500); if (k > 0) { pos = lerp(1 / (n - 1), 1 / n, k); moving = k < 1; } }
  const gr = ease(t, A(math ? 2 : 2), A(math ? 2 : 2) + 800), lim = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const GO = [600, 250], gx = (n) => GO[0] + n * 30, gy = (v) => GO[1] - v * 150;
  return <g>
    {d.line([[60, Y], [900, Y]], { color: "line", w: 2.4 })}
    {[0, 1].map((v) => <g key={v}>{d.line([[px(v), Y - 8], [px(v), Y + 8]], { color: "line", w: 2.4 })}{d.label([px(v), Y + 34], `${v}`, { size: 24, color: v === 0 ? "gold" : "soft" })}</g>)}
    {math ? d.circle([px(0), Y], 14, { color: "gold", w: 3 }) : P.Post(d, [px(0), Y], [px(0), Y - 170], { w: 16 })}
    {Array.from({ length: N }, (_, i) => { const n = i + 1; return t >= ST[i] + (n > 1 ? 500 : 0) ? <g key={n}>{d.dot([px(1 / n), Y], { r: 6, color: "gold" })}
      {n <= 4 && d.eq(px(1 / n), Y + (n === 1 ? 0 : 52), n === 1 ? "" : `{1/${n}}`, { size: 24, anchor: "middle", color: "ink" })}</g> : null; })}
    {math ? d.dot([px(pos), Y - 30], { r: 10, color: "coral" }) : P.Kid(d, [px(pos) + 16, Y - 4], 92, { color: "pig:red", face: -1, walk: moving ? (t / 260) % 1 : null })}
    {d.word([px(0) + 10, Y - 196], math ? "" : "기둥 = 0", { size: 22, color: "gold", anchor: "start", op: ease(t, A(1), A(1) + 600) })}
    {d.eq(300, 140, "1, {1/2}, {1/3}, {1/4}, ⋯", { size: 34, anchor: "middle", color: "ink", op: ease(t, 100, 700) })}
    <g opacity={gr}>{d.plate(560, 60, 380, 230)}{axes2(d, GO, 900, GO[1] + 10, 84, { xn: "*n*" })}
      {Array.from({ length: 10 }, (_, i) => <g key={i}>{d.dot([gx(i + 1), gy(1 / (i + 1))], { r: 5, color: "coral" })}</g>)}
      {d.line([[GO[0], GO[1]], [900, GO[1]]], { color: "gold", w: 2, dash: "5 5" })}{d.word([760, 112], "n이 커질수록 0으로", { size: 20, color: "soft" })}</g>
    {d.eq(300, 220, "lim_{*n*→∞} *a*_{*n*} = 0", { size: 40, anchor: "middle", color: "gold", op: lim })}
    {d.word([300, 268], math ? "" : "수렴", { size: 24, color: "gold", op: lim })}
  </g>;
};

/* ══════════ 02 등비수열의 극한 — 튀는 공의 운명 ══════════ */
const geoLimDraw = (math) => (t, d, A) => {
  const panels = [
    { x0: 50, r: 0.7, base: 440, sc: 220, on: ease(t, 200, 900), lab: "0 < *r* < 1 → 0", c: "teal" },
    { x0: 360, r: 1.3, base: 440, sc: 30, on: ease(t, A(2), A(2) + 800), lab: "*r* > 1 → 폭발", c: "coral" },
    { x0: 670, r: math ? -0.7 : -1, base: 300, sc: math ? 150 : 120, on: ease(t, A(3), A(3) + 800), lab: math ? "−1 < *r* < 0 → 진동하며 0" : "*r* = −1 → 진동", c: "lilac" },
  ];
  const map = ease(t, A(3) + 1400, A(3) + 2200), mx = (r) => 480 + r * 170;
  return <g>
    {panels.map((p, j) => { const X = (n) => p.x0 + 20 + n * 30, Yv = (v) => p.base - v * p.sc, n8 = Math.max(0, Math.min(8, (t - (j === 0 ? 300 : j === 1 ? A(2) : A(3))) / 260));
      const pts = Array.from({ length: Math.floor(n8) + 1 }, (_, n) => [X(n), Yv(p.r ** n)]);
      return <g key={j} opacity={p.on}>
        {d.line([[p.x0, p.base], [p.x0 + 270, p.base]], { color: "soft", w: 2 })}
        {j < 2 ? pts.slice(0, -1).map((q, n) => <g key={n}>{d.curve([q, [(q[0] + pts[n + 1][0]) / 2, Math.min(q[1], pts[n + 1][1]) - 26], pts[n + 1]], { color: p.c, w: 2, op: 0.5 })}</g>)
          : d.line(pts, { color: p.c, w: 2, op: 0.5 })}
        {pts.map((q, n) => <g key={n}>{math ? d.dot(q, { r: 6, color: p.c }) : P.Ball(d, q, 18, { color: j === 0 ? "pig:verdi" : j === 1 ? "pig:red" : "pig:lapis" })}</g>)}
        {d.eq(p.x0 + 135, 560, p.lab, { size: 24, anchor: "middle", color: p.c })}
      </g>; })}
    {d.word([480, 100], "rⁿ — 반발 배율 r 의 운명", { size: 28, color: "gold", op: ease(t, 200, 900) * (1 - map) })}
    <g opacity={map}>{d.line([[mx(-2.2), 96], [mx(2.2), 96]], { color: "line", w: 2.4 })}
      {d.line([[mx(-1), 96], [mx(1), 96]], { color: "teal", w: 8 })}{d.line([[mx(1), 96], [mx(2.2), 96]], { color: "coral", w: 8 })}{d.line([[mx(-2.2), 96], [mx(-1), 96]], { color: "lilac", w: 8 })}
      {[-1, 0, 1].map((r) => <g key={r}>{d.label([mx(r), 128], `${r}`, { size: 20, color: "soft" })}</g>)}
      {d.word([mx(0), 72], "−1 < r < 1 : 0으로", { size: 20, color: "teal" })}{d.word([mx(1.65), 72], "폭발", { size: 20, color: "coral" })}{d.word([mx(-1.65), 72], "진동 · 발산", { size: 20, color: "lilac" })}{d.word([mx(1), 156], "r = 1 : 1", { size: 18, color: "soft" })}</g>
  </g>;
};

/* ══════════ 03 급수 — 타일 반씩 채우기 ══════════ */
const PIECES = (() => { let x0 = 0, x1 = 1, y0 = 0, y1 = 1; const out = [];
  for (let i = 0; i < 10; i++) { if (i % 2 === 0) { const xm = (x0 + x1) / 2; out.push([x0, xm, y0, y1]); x0 = xm; } else { const ym = (y0 + y1) / 2; out.push([x0, x1, ym, y1]); y1 = ym; } }
  return out; })();
const halfTileDraw = (math) => (t, d, A) => {
  const T0 = [100, 140], S = 360, Mp = ([x0, x1, y0, y1]) => [[T0[0] + x0 * S, T0[1] + (1 - y0) * S], [T0[0] + x1 * S, T0[1] + (1 - y0) * S], [T0[0] + x1 * S, T0[1] + (1 - y1) * S], [T0[0] + x0 * S, T0[1] + (1 - y1) * S]];
  const pT = (i) => (i === 0 ? 400 : i < 4 ? A(1) + (i - 1) * 700 : A(1) + 2100 + (i - 4) * 250), last = A(math ? 2 : 3);
  const cols = d.art ? ["pig:red", "pig:ochre", "pig:verdi", "pig:lapis", "pig:yellow"] : ["gold", "teal", "coral", "lilac", "sky"];
  const sums = ["{1/2}", "{3/4}", "{7/8}", "{15/16}"];
  const lim = ease(t, last, last + 900), never = ease(t, A(2), A(2) + 800);
  return <g>
    {d.poly(Mp([0, 1, 0, 1]), { fill: d.art ? "pig:paper" : "sky", fo: d.art ? undefined : 0.08, k: 0.12, color: "line", w: 3 })}
    {PIECES.map((pc, i) => { const k = ease(t, pT(i), pT(i) + 450); if (k <= 0) return null; const pts = Mp(pc), c = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2];
      return <g key={i} opacity={k}>{d.poly(pts, { fill: cols[i % 5], fo: d.art ? undefined : 0.38, k: 0.6, color: "line", w: 1.8 })}
        {i < 4 && d.eq(c[0], c[1] + 10, `{1/${2 ** (i + 1)}}`, { size: i < 2 ? 32 : 24, anchor: "middle", color: "ink" })}</g>; })}
    {sums.map((s, i) => <g key={i} opacity={ease(t, pT(i) + 300, pT(i) + 700)}>{d.eq(720, 170 + i * 72, `*S*_{${i + 1}} = ${s}`, { size: 32, anchor: "middle", color: i === 3 ? "gold" : "ink" })}</g>)}
    <g opacity={never}>{d.word([720, 470], math ? "" : "한 장을 넘지 못해요", { size: 24, color: "coral" })}</g>
    <g opacity={lim}>{d.plate(540, 500, 380, 110)}{d.eq(730, 566, "{1/2} + {1/4} + {1/8} + ⋯ = 1", { size: 32, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 04 등비급수 — 튀는 공이 움직인 총 거리 ══════════ */
const BOUNCE = (() => { const segs = []; let tt = 300, x = 140; const drop = 700;
  segs.push({ t0: tt, t1: tt + drop, x0: x, x1: x + 40, h0: 1, h1: 0, kind: "fall" }); tt += drop; x += 40;
  for (let k = 1; k <= 12; k++) { const h = 0.5 ** k, dur = 2 * drop * Math.sqrt(h), dx = 90 * Math.sqrt(h) * 1.6; segs.push({ t0: tt, t1: tt + dur, x0: x, x1: x + dx, h, kind: "hop" }); tt += dur; x += dx; }
  return segs; })();
const bounceDraw = (math) => (t, d, A) => {
  const floor = 520, H = 320, yOf = (h) => floor - h * H;
  let pos = [BOUNCE[0].x0, yOf(1)], dist = 0;
  const trail = [];
  for (const s of BOUNCE) {
    const k = clamp((t - s.t0) / (s.t1 - s.t0));
    const at = (u) => (s.kind === "fall" ? [lerp(s.x0, s.x1, u), yOf(1 - u * u)] : [lerp(s.x0, s.x1, u), yOf(s.h * (1 - (2 * u - 1) ** 2))]);
    if (t >= s.t0) { for (let i = 0; i <= 20; i++) { const u = (i / 20) * k; trail.push(at(u)); } pos = at(k); dist += s.kind === "fall" ? k * k : (k < 0.5 ? s.h * (1 - (2 * k - 1) ** 2) : s.h + s.h * (2 * k - 1) ** 2); }
  }
  const sumOn = ease(t, A(1), A(1) + 700), fm = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900), fin = ease(t, A(math ? 3 : 2), A(math ? 3 : 2) + 800);
  const BX = 820, by = (v) => floor - (v / 3) * 330;
  return <g>
    {d.line([[60, floor], [700, floor]], { color: "soft", w: 3 })}
    {d.line([[110, yOf(1)], [130, yOf(1)]], { color: "soft", w: 2 })}{d.label([92, yOf(1)], "1", { size: 22, color: "soft" })}
    {trail.length > 1 && d.line(trail, { color: "gold", w: 2, dash: "4 6", op: 0.8 })}
    {math ? d.dot(pos, { r: 11, color: "coral" }) : P.Ball(d, [pos[0], pos[1] - 14], 28, { color: "pig:red" })}
    <g opacity={ease(t, 200, 700)}>{d.line([[BX, floor], [BX, by(3)]], { color: "soft", w: 14, op: 0.3 })}{d.line([[BX, floor], [BX, by(Math.min(3, dist))]], { color: "coral", w: 14 })}
      {d.line([[BX - 24, by(3)], [BX + 24, by(3)]], { color: "gold", w: 3, dash: "6 5" })}{d.label([BX + 48, by(3)], "3", { size: 26, color: "gold" })}
      {d.word([BX, floor + 34], `움직인 거리 ${f2(Math.min(3, dist), 2)}`, { size: 20, color: "coral" })}</g>
    <g opacity={sumOn}>{d.eq(380, 120, "1 + {1/2} + {1/2} + {1/4} + {1/4} + ⋯", { size: 28, anchor: "middle", color: "ink" })}</g>
    <g opacity={fin}>{d.word([380, 170], "무한히 튀어도 총 거리는 유한", { size: 24, color: "gold" })}</g>
    <g opacity={fm}>{d.plate(200, 210, 420, 100)}{d.eq(410, 270, "1 + {2 · {1/2}/1 − {1/2}} = 3", { size: 30, anchor: "middle", color: "gold" })}
      {d.word([410, 330], "첫째항 / (1 − 공비)", { size: 20, color: "soft" })}</g>
  </g>;
};

/* ══════════ 05 자연상수 e — 복리, 자기 자신만큼 자라는 수 ══════════ */
const NS = [[1, "1"], [2, "2"], [12, "12"], [365, "365"], [Infinity, "∞"]];
const eDraw = (math) => (t, d, A) => {
  const val = (n) => (n === Infinity ? Math.E : (1 + 1 / n) ** n), base = 540, H = 320, yv = (v) => base - (v / 3) * H, X = (i) => 140 + i * 150;
  const jT = (i) => (i === 0 ? 300 : math ? A(1) + (i - 1) * 600 : A(1) + (i - 1) * 600), lim = ease(t, A(math ? 3 : 2), A(math ? 3 : 2) + 800), self = ease(t, A(3) + (math ? 900 : 0), A(3) + (math ? 1700 : 900));
  return <g>
    {d.line([[60, base], [880, base]], { color: "soft", w: 3 })}
    <g opacity={lim}>{d.line([[70, yv(Math.E)], [870, yv(Math.E)]], { color: "gold", w: 2.6, dash: "8 7" })}{d.eq(876, yv(Math.E) - 12, "*e* ≈ 2.718", { size: 26, anchor: "end", color: "gold" })}</g>
    {d.line([[70, yv(1)], [870, yv(1)]], { color: "soft", w: 1.6, dash: "4 6", op: 0.6 })}{d.word([90, yv(1) - 12], "원금 1", { size: 18, color: "soft", anchor: "start" })}
    {NS.map(([n, s], i) => { const k = ease(t, jT(i), jT(i) + 700), v = 1 + (val(n) - 1) * k; if (t < jT(i)) return null;
      return <g key={s}>{math ? d.poly(rect(X(i), (base + yv(v)) / 2, 70, base - yv(v)), { fill: i === 4 ? "gold" : "sky", fo: 0.3, color: i === 4 ? "gold" : "line", w: 2.2 })
        : <>{P.Jar(d, [X(i), base], 90, H + 20, { level: v / 3 * (H / (H + 10)), liquid: "pig:yellow" })}{[0, 1, 2].map((c) => <g key={c}>{P.Coin(d, [X(i) - 18 + c * 18, base - 18 - c * 4], 26)}</g>)}</>}
        {d.eq(X(i), yv(v) - 18, i === 4 ? "*e*" : f2(v, n > 10 ? 3 : 2), { size: 24, anchor: "middle", color: i === 4 ? "gold" : "ink" })}
        {d.eq(X(i), base + 34, `*n* = ${s}`, { size: 22, anchor: "middle", color: "soft" })}</g>; })}
    {d.eq(480, 92, "(1 + {1/*n*})^{*n*}", { size: 38, anchor: "middle", color: "ink", op: ease(t, 200, 800) })}
    {d.word([480, 150], "1년에 n번 나눠 이자를 붙이면", { size: 22, color: "soft", op: ease(t, A(1), A(1) + 600) * (1 - self) })}
    <g opacity={self}>{d.plate(610, 18, 320, 104)}{d.eq(770, 70, "(*e*^{*x*})′ = *e*^{*x*}", { size: 32, anchor: "middle", color: "gold" })}{d.word([770, 106], "미분해도 자기 자신", { size: 20, color: "soft" })}</g>
  </g>;
};

/* ══════════ 06 삼각함수의 극한 — 작은 각에서 호와 현은 쌍둥이 ══════════ */
const sinxDraw = (math) => (t, d, A) => {
  const x = tv(t, math ? [[0, 1], [A(1) - 200, 1], [A(2) - 300, 0.15]] : [[0, 1], [A(2), 1], [A(3) - 300, 0.15]]);
  const R = 270 / Math.max(x, 0.15), O = [500 - R, 330], Pp = (a) => [O[0] + R * Math.cos(a), O[1] - R * Math.sin(a)];
  const arc = Array.from({ length: 40 }, (_, i) => Pp((x * i) / 39)), tip = Pp(x), foot = [tip[0], O[1]];
  const lab = ease(t, math ? 200 : A(1), (math ? 200 : A(1)) + 700), fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  return <g>
    {!math && P.Bow(d, O, R, -x * 57.2958, x * 57.2958, { pull: 0 })}
    {math && d.curve(Array.from({ length: 60 }, (_, i) => Pp(-x + (2 * x * i) / 59)), { color: "soft", w: 2.4 })}
    {math && d.line([Pp(-x), Pp(x)], { color: "soft", w: 2 })}
    <g opacity={lab}>{d.curve(arc, { color: "coral", w: 6 })}{d.line([foot, tip], { color: "teal", w: 6 })}
      {d.eq(Pp(x / 2)[0] + 18, Pp(x / 2)[1] - 10, "*x*", { size: 30, anchor: "start", color: "coral" })}
      {d.eq(foot[0] - 14, (foot[1] + tip[1]) / 2, "sin *x*", { size: 28, anchor: "end", color: "teal" })}</g>
    {d.word([200, 90], "호(활)와 현(시위)", { size: 26, color: "soft", op: ease(t, 200, 800) })}
    {d.plate(620, 110, 300, 200)}
    {d.eq(770, 160, `*x* = ${f2(x, 2)}`, { size: 30, anchor: "middle", color: "coral" })}
    {d.eq(770, 214, `sin *x* = ${f2(Math.sin(x), 3)}`, { size: 28, anchor: "middle", color: "teal" })}
    {d.eq(770, 274, `{sin *x*/*x*} = ${f2(Math.sin(x) / x, 3)}`, { size: 28, anchor: "middle", color: "gold" })}
    {d.word([770, 360], "살짝 당길수록 거의 같아요", { size: 22, color: "soft", op: ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 700) })}
    <g opacity={fin}>{d.plate(560, 420, 380, 110)}{d.eq(750, 488, "lim_{*x*→0} {sin *x*/*x*} = 1", { size: 34, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 07 몫의 미분법 — 앞 칸 미분, 뒤 칸 그대로 ══════════ */
const quotDraw = (math) => (t, d, A) => {
  const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 800), s3 = ease(t, A(3), A(3) + 900), Y = 300;
  const car = (c, lab, hi, fill) => <g>{math ? box(d, c, 170, 100, lab, { size: 40, fill: hi ? "gold" : "sky", fo: hi ? 0.3 : 0.16, color: hi ? "gold" : "line" })
    : <>{d.poly(rect(c[0], c[1], 170, 100), { fill: hi ? "pig:yellow" : fill, color: "line", w: 2.6 })}{d.eq(c[0], c[1] + 13, lab, { size: 40, anchor: "middle", color: "ink" })}
      {[-50, 50].map((dx) => <g key={dx}>{d.circle([c[0] + dx, c[1] + 64], 16, { fill: "pig:dark", color: "line", w: 2 })}</g>)}</>}</g>;
  const fHi = s1 > 0 && s2 === 0, gHi = s2 > 0 && s3 === 0;
  return <g>
    {d.line([[60, Y + 80], [900, Y + 80]], { color: "soft", w: 3 })}
    {!math && d.poly([[80, Y + 80], [230, Y + 80], [230, Y - 40], [160, Y - 40], [160, Y - 80], [120, Y - 80], [120, Y - 40], [80, Y - 20]], { fill: "pig:dark", k: 0.6, color: "line", w: 2.4 })}
    {car([360, Y], s1 > 0.5 && s2 < 0.5 ? "*f*′" : "*f*", fHi, "pig:red")}{car([560, Y], s2 > 0.5 && s3 < 0.5 ? "*g*′" : "*g*", gHi, "pig:lapis")}
    {d.word([460, Y - 90], "분자 f — 앞 칸 · 분모 g — 뒤 칸", { size: 24, color: "soft", op: ease(t, 200, 900) * (1 - s1) })}
    <g opacity={s1}>{d.eq(360, 470, "*f*′*g*", { size: 40, anchor: "middle", color: "teal" })}{d.word([360, 510], "앞 칸 미분 · 뒤 칸 그대로", { size: 20, color: "soft" })}</g>
    <g opacity={s2}>{d.eq(460, 470, "−", { size: 40, anchor: "middle", color: "coral" })}{d.eq(560, 470, "*fg*′", { size: 40, anchor: "middle", color: "coral" })}{d.word([560, 510], "앞 그대로 · 뒤 미분은 빼요", { size: 20, color: "soft" })}</g>
    <g opacity={s3}>{d.plate(210, 532, 540, 96)}{d.eq(480, 596, "({*f*/*g*})′ = {*f*′*g* − *fg*′/*g*^{2}}", { size: 34, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 08 합성함수의 미분법 — 겉 인형 열고 속 인형 열기 ══════════ */
const chainDraw = (math) => (t, d, A) => {
  const o1 = ease(t, A(1), A(1) + 1000), o2 = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const outer = lerp2([280, 560], [150, 580], o1), inner = lerp2([280, 560], [360, 580], o1);
  return <g>
    {math ? <g>
      <g opacity={1 - 0.6 * o1}>{d.poly(rect(outer[0], 400, 300 - 80 * o1, 260 - 60 * o1), { fill: "gold", fo: 0.12, color: "gold", w: 3 })}{d.eq(outer[0] + (110 - 40 * o1), 300 + 30 * o1, "( )^{3}", { size: 34, anchor: "middle", color: "gold" })}</g>
      {box(d, [inner[0], 410], 180, 90, "*x*^{2} + 1", { size: 32, fill: o2 > 0.5 ? "teal" : "sky", fo: 0.2, color: o2 > 0.5 ? "teal" : "line" })}</g>
      : <g>
        <g opacity={1 - 0.45 * o1}>{P.Doll(d, outer, 320 - 60 * o1, { color: "pig:red" })}{d.eq(outer[0], outer[1] - (320 - 60 * o1) * 0.3, "( )^{3}", { size: 34, anchor: "middle", color: "ink" })}</g>
        <g opacity={o1}>{P.Doll(d, inner, 210, { color: o2 > 0.5 ? "pig:verdi" : "pig:lapis" })}{d.eq(inner[0], inner[1] - 64, "*x*^{2} + 1", { size: 26, anchor: "middle", color: "ink" })}</g></g>}
    {d.eq(680, 150, "*y* = (*x*^{2} + 1)^{3}", { size: 38, anchor: "middle", color: "ink" })}
    <g opacity={o1}>{d.eq(680, 250, "3(*x*^{2} + 1)^{2}", { size: 34, anchor: "middle", color: "gold" })}{d.word([680, 290], "겉미분 — 속은 그대로", { size: 20, color: "soft" })}</g>
    <g opacity={o2}>{d.eq(680, 360, "× 2*x*", { size: 34, anchor: "middle", color: "teal" })}{d.word([680, 400], "속미분", { size: 20, color: "soft" })}</g>
    <g opacity={fin}>{d.plate(500, 440, 380, 120)}{d.eq(690, 500, "*y*′ = 6*x*(*x*^{2} + 1)^{2}", { size: 32, anchor: "middle", color: "gold" })}{d.word([690, 540], "겉미분 × 속미분 — 연쇄법칙", { size: 20, color: "soft" })}</g>
  </g>;
};

/* ══════════ 09 매개변수 미분법 — 시간표로 움직이는 버스 ══════════ */
const paramDraw = (math) => (t, d, A) => {
  const O = [120, 540], u = 110, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const X = (s) => 1.5 * s, Y = (s) => 3 - 0.75 * (s - 2) ** 2;
  const s = tv(t, [[0, 0], [300, 0], [A(1) - 200, 1], [A(3), 1], [A(3) + 2000, 3]]), Pt = Q(X(s), Y(s)), m = 2 - s;
  const vel = ease(t, A(1), A(1) + 800), tan = ease(t, A(2), A(2) + 800), fm = ease(t, A(3), A(3) + 900);
  const road = sample((x) => 3 - 0.75 * (x / 1.5 - 2) ** 2, 0, 6, Q, 60), ang = (-Math.atan(m) * 180) / Math.PI;
  const tl = (k) => Q(X(s) + k, Y(s) + m * k);
  return <g>
    {axes2(d, O, 860, O[1] + 14, 120, { xn: "*x*", yn: "*y*" })}
    {math ? d.curve(road, { color: "teal", w: 4.2 }) : <g>{d.curve(road, { color: "pig:dark", w: 18 })}{d.curve(road, { color: "pig:yellow", w: 2, dash: "10 10" })}</g>}
    <g opacity={tan}>{d.line([tl(-1.6), tl(1.6)], { color: "gold", w: 3 })}</g>
    <g opacity={vel * (1 - ease(t, A(3), A(3) + 500))}>{d.arrow(Pt, [Pt[0] + 1.5 * 70, Pt[1]], { color: "teal", w: 3.6, h: 14 })}{d.arrow(Pt, [Pt[0], Pt[1] - m * 1.5 * 70], { color: "coral", w: 3.6, h: 14 })}
      {d.eq(Pt[0] + 112, Pt[1] + 30, "{*dx*/*dt*} = 1.5", { size: 22, anchor: "start", color: "teal" })}{d.eq(Pt[0] - 10, Pt[1] - m * 105 - 16, `{*dy*/*dt*} = ${f2(1.5 * m, 1)}`, { size: 22, anchor: "end", color: "coral" })}</g>
    {math ? d.dot(Pt, { r: 11, color: "coral" }) : <g transform={`rotate(${ang} ${Pt[0]} ${Pt[1]})`}>{P.Bus(d, [Pt[0], Pt[1] - 8], 96, { roll: s * 300 })}</g>}
    {d.plate(600, 40, 330, 130)}
    {d.eq(765, 92, "*x* = 1.5*t*,  *y* = 3 − 0.75(*t* − 2)^{2}", { size: 20, anchor: "middle", color: "ink" })}
    {d.eq(765, 142, `*t* = ${f2(s, 1)}`, { size: 26, anchor: "middle", color: "gold" })}
    <g opacity={tan}>{d.eq(700, 240, `{*dy*/*dx*} = {*dy*/*dt*} ÷ {*dx*/*dt*} = ${f2(m, 1)}`, { size: 26, anchor: "middle", color: "gold" })}</g>
    <g opacity={fm}>{d.plate(150, 30, 380, 120)}{d.eq(340, 92, "{*dy*/*dx*} = {*dy*/*dt*} ÷ {*dx*/*dt*}", { size: 28, anchor: "middle", color: "ink" })}
      {d.word([340, 134], "매개변수 미분법", { size: 20, color: "gold" })}</g>
  </g>;
};

/* ══════════ 10 음함수의 미분법 — y를 만나면 꼬리표를 단다 ══════════ */
const implDraw = (math) => (t, d, A) => {
  const Cc = [270, 340], R = 200, Pt = [Cc[0] + 0.6 * R, Cc[1] - 0.8 * R], m = -0.75;
  const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 900), s3 = ease(t, A(3), A(3) + 900);
  const tl = (k) => [Pt[0] + k * R, Pt[1] - m * k * R];
  return <g>
    {d.line([[Cc[0] - 250, Cc[1]], [Cc[0] + 250, Cc[1]]], { color: "soft", w: 2 })}{d.line([[Cc[0], Cc[1] + 250], [Cc[0], Cc[1] - 250]], { color: "soft", w: 2 })}
    {math ? d.circle(Cc, R, { color: "teal", w: 3.6 }) : P.Wheel(d, Cc, R, { spin: t / 80 })}
    {d.dot(Pt, { r: 10, color: "gold" })}{d.eq(Pt[0] + 16, Pt[1] - 14, "({3/5}, {4/5})", { size: 22, anchor: "start", color: "gold" })}
    <g opacity={s3}>{d.line([tl(-0.75), tl(0.75)], { color: "coral", w: 3.4 })}</g>
    {d.eq(700, 120, "*x*^{2} + *y*^{2} = 1", { size: 40, anchor: "middle", color: "ink" })}
    {d.word([700, 172], "y = ⋯ 로 풀리지 않는 바퀴 식", { size: 22, color: "soft", op: ease(t, 300, 900) * (1 - s1) })}
    <g opacity={s1}>{d.word([700, 172], "양변을 x로 미분", { size: 22, color: "soft" })}
      {d.eq(740, 260, "2*x* + 2*y*", { size: 36, anchor: "end", color: "ink" })}
      <g opacity={s2}>{P.Tag(d, [786, 248], 74, { label: "y′" })}</g>
      {d.eq(830, 260, "= 0", { size: 36, anchor: "start", color: "ink" })}</g>
    <g opacity={s2}>{d.word([760, 320], "y를 만날 때마다 y′ 꼬리표", { size: 22, color: "gold" })}</g>
    <g opacity={s3}>{d.plate(540, 380, 380, 140)}{d.eq(730, 448, "*y*′ = −{*x*/*y*}", { size: 40, anchor: "middle", color: "gold" })}{d.eq(730, 500, "점 ({3/5}, {4/5})에서 −{3/4}", { size: 22, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 11 접선의 방정식 — 재료가 바뀌어도 같은 루틴 ══════════ */
const CURVES = [[(x) => 0.5 * Math.exp(x), "*y* = {1/2}*e*^{*x*}", -2.4, 2.2], [(x) => Math.log(x), "*y* = ln *x*", 0.08, 4], [(x) => 1.5 * Math.sin(x), "*y* = sin *x*", -2.4, 4]];
const tanRoutineDraw = (math) => (t, d, A) => {
  const O = [330, 420], u = 75, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const cycling = !math && t < 2400, cyc = cycling ? Math.min(2, Math.floor(t / 800)) : 0, wob = cycling ? ease(t, cyc * 800, cyc * 800 + 300) * (1 - ease(t, cyc * 800 + 600, cyc * 800 + 800)) : 1;
  const [f, nm, a0, a1] = CURVES[cyc], settle = math ? ease(t, 100, 700) : ease(t, 2400, 2800);
  const pt = ease(t, A(1), A(1) + 700), come = ease(t, A(1) + 400, A(1) + 1600), fm = ease(t, A(2), A(2) + 900), rt = ease(t, A(3), A(3) + 900);
  const P0 = Q(0, 0.5), T = [0.894, -0.447], N = [0.447, 0.894], th = 20, off = th / 2 + 3 + 150 * (1 - come);
  const pts = sample(f, a0, a1, Q, 70).filter((p) => p[1] > 70 && p[1] < 610);
  return <g>
    {d.line([[60, O[1]], [700, O[1]]], { color: "soft", w: 2 })}{d.line([[O[0], 600], [O[0], 80]], { color: "soft", w: 2 })}
    <g opacity={cycling ? wob : settle}>{math ? d.curve(pts, { color: "teal", w: 4.2 }) : P.Snake(d, pts, 16, { color: "pig:verdi" })}
      {d.eq(140, 110, nm, { size: 30, anchor: "middle", color: math ? "teal" : "ink" })}</g>
    <g opacity={pt}>{d.dot(P0, { r: 10, color: "gold" })}{d.eq(P0[0] - 16, P0[1] - 16, "(0, {1/2})", { size: 22, anchor: "end", color: "gold" })}</g>
    {math ? d.line([[P0[0] - T[0] * 260 * come, P0[1] - T[1] * 260 * come], [P0[0] + T[0] * 260 * come, P0[1] + T[1] * 260 * come]], { color: "coral", w: 3.2 })
      : <g opacity={come > 0 ? 1 : 0}>{P.Ruler(d, [P0[0] + N[0] * off, P0[1] + N[1] * off], 440, { rot: -26.57, th })}</g>}
    {d.eq(P0[0] + 200, P0[1] - 120, "기울기 *f*′(0) = {1/2}", { size: 24, anchor: "middle", color: "coral", op: ease(t, A(1) + 1400, A(1) + 2000) })}
    <g opacity={fm}>{d.plate(580, 60, 360, 130)}{d.eq(760, 116, "*y* − *f*(*a*) = *f*′(*a*)(*x* − *a*)", { size: 24, anchor: "middle", color: "gold" })}{d.eq(760, 166, "*y* − {1/2} = {1/2}*x*", { size: 28, anchor: "middle", color: "ink" })}</g>
    <g opacity={rt}>{d.word([760, 240], "미분해야 할 함수만 달라요", { size: 22, color: "soft" })}
      {["(*e*^{*x*})′ = *e*^{*x*}", "(ln *x*)′ = {1/*x*}", "(sin *x*)′ = cos *x*"].map((s, i) => <g key={i}>{d.poly(rect(760, 300 + i * 70, 300, 54), { fill: "sky", fo: 0.14, color: "line", w: 2, k: 0.3 })}{d.eq(760, 310 + i * 70, s, { size: 26, anchor: "middle", color: "ink" })}</g>)}</g>
  </g>;
};

/* ══════════ 12 함수의 그래프 — 사발처럼 휘는가, 언덕처럼 휘는가 ══════════ */
const concDraw = (math) => (t, d, A) => {
  const O = [480, 340], ux = 130, uy = 60, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x * x - 3 * x, df = (x) => 3 * x * x - 3;
  const sweep = -1.85 + 3.7 * ease(t, 300, A(1) - 200, E.lin), m = df(sweep), Pp = Q(sweep, f(sweep)), tl = 0.45;
  const bowlT = math ? A(2) : A(1), hillT = math ? A(1) : A(2), bw = ease(t, bowlT, bowlT + 800), hl = ease(t, hillT, hillT + 800), inf = ease(t, A(3), A(3) + 900);
  const left = sample(f, -1.9, 0, Q, 50), right = sample(f, 0, 1.9, Q, 50);
  return <g>
    {d.line([[150, O[1]], [810, O[1]]], { color: "soft", w: 2 })}
    {d.curve([...left, ...right.slice(1)], { color: math ? "teal" : "pig:white", w: 3, op: 0.55 })}
    <g opacity={hl}>{d.curve(left, { color: math ? "coral" : "pig:green", w: 7 })}{d.eq(Q(-1, 2)[0], Q(-1, 2)[1] - 50, "*f*″ < 0", { size: 26, anchor: "middle", color: math ? "coral" : "ink" })}
      {d.word([Q(-1, 2)[0], Q(-1, 2)[1] - 20], "위로 볼록 (언덕)", { size: 22, color: math ? "coral" : "pig:green" })}
      {!math && d.fillShape([[120, 190], ...sample((x) => 0.7 * (1 - x * x), -1, 1, (x, y) => [180 + x * 60, 190 - y * 60], 20), [240, 190]], { color: "pig:green", k: 0.4 })}</g>
    <g opacity={bw}>{d.curve(right, { color: math ? "lilac" : "pig:ochre", w: 7 })}{d.eq(Q(1, -2)[0], Q(1, -2)[1] + 50, "*f*″ > 0", { size: 26, anchor: "middle", color: math ? "lilac" : "ink" })}
      {d.word([Q(1, -2)[0], Q(1, -2)[1] + 80], "아래로 볼록 (사발)", { size: 22, color: math ? "lilac" : "pig:ochre" })}
      {!math && <g>{d.curve(sample((x) => 0.6 * x * x, -1, 1, (x, y) => [780 + x * 60, 520 - y * 60], 20), { color: "pig:ochre", w: 10 })}</g>}</g>
    {t < A(1) + 400 && <g opacity={1 - ease(t, A(1) - 200, A(1) + 400)}>{d.line([Q(sweep - tl, f(sweep) - tl * m), Q(sweep + tl, f(sweep) + tl * m)], { color: "gold", w: 3 })}{d.dot(Pp, { r: 8, color: "gold" })}</g>}
    {d.word([480, 600], "f′은 오르내림, f″은 휘어진 방향", { size: 24, color: "soft", op: ease(t, 400, 1000) * (1 - inf) })}
    <g opacity={inf}>{d.dot(Q(0, 0), { r: 12, color: "gold" })}<circle cx={Q(0, 0)[0]} cy={Q(0, 0)[1]} r={26} fill="none" stroke={d.col("gold")} strokeWidth={3} />
      {d.word([Q(0, 0)[0] + 40, Q(0, 0)[1] - 30], "변곡점 — 볼록이 바뀌는 점", { size: 24, color: "gold", anchor: "start" })}</g>
  </g>;
};

/* ══════════ 13 여러 가지 함수의 적분 — 비어 있던 마지막 자물쇠 ══════════ */
const LOCKS = [["*x*^{2}", "{*x*^{3}/3}"], ["*e*^{*x*}", "*e*^{*x*}"], ["cos *x*", "sin *x*"], ["{1/*x*}", "ln|*x*|"]];
const lockRowDraw = (math) => (t, d, A) => {
  const X = (i) => 150 + i * 220, LY = 330, openT = (i) => (math ? 300 + i * 700 : A(1) + i * 700), emp = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 700), lnT = A(math ? 2 : 3);
  const op = (i) => (i < 3 ? ease(t, openT(i) + 400, openT(i) + 900) : ease(t, lnT + 900, lnT + 1500)), keyIn = (i) => (i < 3 ? ease(t, openT(i), openT(i) + 500) : ease(t, lnT, lnT + 900));
  return <g>
    {d.word([480, 90], "미분 공식을 거꾸로 읽으면 적분 공식", { size: 28, color: "gold", op: ease(t, 200, 900) })}
    {LOCKS.map(([fx, Fx], i) => { const o = op(i), k = keyIn(i), ring = [X(i), lerp(610, LY + 86, k)];
      return <g key={i}>
        {(i < 3 || t >= lnT) && (math ? <g>{d.arrow([X(i), ring[1] - 30], [X(i), Math.max(LY + 10, ring[1] - 70)], { color: "teal", w: 2.4, h: 10, op: k })}{d.poly(rect(X(i), ring[1], 150, 50), { fill: "teal", fo: 0.15, color: "teal", w: 2 })}{d.eq(X(i), ring[1] + 9, Fx, { size: 24, anchor: "middle", color: "teal" })}</g>
          : <g>{P.Key(d, ring, 116, { rot: -90, color: i === 3 ? "pig:yellow" : "pig:metal" })}{d.eq(X(i) + 30, ring[1] + 10, Fx, { size: 24, anchor: "start", color: i === 3 ? "gold" : "ink" })}</g>)}
        {math ? <>{d.poly(rect(X(i), LY - 50, 150, 110), { fill: o > 0.5 ? "gold" : "sky", fo: o > 0.5 ? 0.3 : 0.14, color: o > 0.5 ? "gold" : "line", w: 2.6 })}{d.eq(X(i), LY - 38, fx, { size: 32, anchor: "middle", color: "ink" })}</>
          : <>{P.Lock(d, [X(i), LY], 150, { open: o })}{d.eq(X(i), LY - 36, fx, { size: 28, anchor: "middle", color: "ink" })}</>}
        {i === 3 && t < lnT && <g opacity={emp}><circle cx={X(3)} cy={500} r={34} fill="none" stroke={d.col("coral")} strokeWidth={2.4} strokeDasharray="6 6" />{d.label([X(3), 500], "?", { size: 30, color: "coral" })}
          {d.eq(X(3), 572, "{*x*^{0}/0} — 공식이 깨져요", { size: 18, anchor: "middle", color: "coral" })}</g>}
      </g>; })}
    {d.word([480, 134], "1/x 는 열쇠가 비어 있었어요", { size: 24, color: "coral", op: emp * (1 - ease(t, lnT, lnT + 600)) })}
    {d.word([480, 134], "ln|x| 가 마지막 자물쇠를 채워요", { size: 24, color: "gold", op: ease(t, lnT + 900, lnT + 1500) })}
  </g>;
};

/* ══════════ 14 치환적분법 — 속 덩어리에 꼬리표 t ══════════ */
const substDraw = (math) => (t, d, A) => {
  const rep = ease(t, 500, 1300), tag = ease(t, A(1), A(1) + 800), quick = ease(t, A(2), A(2) + 900), back = ease(t, A(3), A(3) + 900);
  return <g>
    {d.eq(480, 110, "∫ 2*x* (‹*x*^{2} + 1›)^{3} *dx*", { size: 46, anchor: "middle", color: "ink" })}
    {d.word([480, 168], "속 덩어리 x² + 1 이 반복돼요", { size: 24, color: "soft", op: rep * (1 - tag) })}
    {math ? <g opacity={rep}>{box(d, [250, 380], 220, 110, "*x*^{2} + 1", { size: 36, fill: "gold", fo: 0.18, color: "gold" })}</g>
      : <g opacity={rep}>{P.Pouch(d, [250, 470], 210, { color: "pig:red", label: "" })}{d.eq(250, 390, "*x*^{2} + 1", { size: 30, anchor: "middle", color: "ink" })}</g>}
    <g opacity={tag * (1 - back)}>{P.Tag(d, [math ? 400 : 390, math ? 300 : 300], 90, { label: "t" })}{d.line([[math ? 360 : 350, 300], [math ? 330 : 310, math ? 340 : 360]], { color: "line", w: 1.6 })}</g>
    <g opacity={tag}>{d.eq(700, 260, "*t* = *x*^{2} + 1", { size: 32, anchor: "middle", color: "teal" })}{d.eq(700, 310, "*dt* = 2*x* *dx*", { size: 30, anchor: "middle", color: "teal" })}</g>
    <g opacity={quick}>{d.eq(700, 410, "∫ *t*^{3} *dt* = {*t*^{4}/4} + *C*", { size: 34, anchor: "middle", color: "gold" })}{d.word([700, 456], "3초 문제", { size: 22, color: "soft" })}</g>
    <g opacity={back}>{d.plate(470, 490, 460, 110)}{d.eq(700, 556, "= {(*x*^{2} + 1)^{4}/4} + *C*", { size: 32, anchor: "middle", color: "ink" })}
      {d.word([700, 590], math ? "꼬리표를 떼고 원래대로" : "합성함수 미분법을 거꾸로 — 치환적분", { size: 18, color: "gold" })}</g>
  </g>;
};

/* ══════════ 15 부분적분법 — 다른 적분으로 갈아타기 ══════════ */
const transferDraw = (math) => (t, d, A) => {
  const S0 = [150, 250], STP = [470, 470], G = [810, 250];
  const block = ease(t, 300, 1000), b1 = ease(t, math ? 600 : 900, math ? 2200 : 2600), turn = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800);
  const b2 = ease(t, A(math ? 2 : 1), A(math ? 2 : 1) + 1700), fm = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900), fin = ease(t, A(3), A(3) + 900);
  const route2 = (k) => (k < 0.5 ? lerp2(STP, [640, 470], k * 2) : lerp2([640, 470], G, (k - 0.5) * 2));
  const busAt = b2 > 0 ? route2(b2) : lerp2(S0, STP, b1);
  return <g>
    {d.line([S0, G], { color: "soft", w: 3, dash: "8 8" })}
    <g opacity={block}>{cross(d, [480, 250], 40, { color: "coral" })}{d.word([480, 206], "곧장은 못 가요", { size: 22, color: "coral" })}</g>
    {d.line([S0, STP, [640, 470], G], { color: math ? "teal" : "pig:dark", w: math ? 3 : 16, op: 0.9 })}
    {math ? <g>{box(d, S0, 200, 70, "∫ *x*e^{*x*} *dx*", { size: 28 })}{box(d, G, 220, 70, "*x*e^{*x*} − e^{*x*} + *C*", { size: 24, fill: "gold", fo: 0.2, color: "gold" })}{d.dot(busAt, { r: 11, color: "coral" })}</g>
      : <g>{d.eq(S0[0], S0[1] - 60, "∫ *x*e^{*x*} *dx*", { size: 30, anchor: "middle", color: "ink" })}{P.Flag(d, [G[0] + 40, G[1]], 70, { wave: t / 900 })}
        {d.eq(G[0], G[1] - 70, "*x*e^{*x*} − e^{*x*} + *C*", { size: 24, anchor: "middle", color: "gold", op: fin })}
        {P.Post(d, [STP[0] - 40, STP[1] + 40], [STP[0] - 40, STP[1] - 80], { w: 12 })}{d.plate(STP[0] - 100, STP[1] - 140, 120, 46)}{d.word([STP[0] - 40, STP[1] - 110], "정류장", { size: 20, color: "ink" })}
        {P.Bus(d, [busAt[0], busAt[1] - 6], 100, { color: b2 > 0 ? "pig:red" : "pig:yellow", roll: t / 3 })}</g>}
    <g opacity={fm}>{d.plate(160, 520, 640, 100)}{d.eq(480, 568, "∫ *f g*′ *dx* = *f g* − ∫ *f*′ *g* *dx*", { size: 30, anchor: "middle", color: "gold" })}
      {d.word([480, 604], "곱의 미분법 (fg)′ = f′g + fg′ 을 뒤집어", { size: 18, color: "soft" })}</g>
    <g opacity={b2}>{d.eq(640, 420, "∫ e^{*x*} *dx*", { size: 24, anchor: "middle", color: "teal" })}</g>
    {d.word([480, 120], math ? "부분적분" : "다른 적분으로 갈아탄다", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 16 정적분과 급수의 합 — 잘게 썬 직사각형을 한없이 ══════════ */
const riemannDraw = (math) => (t, d, A) => {
  const O = [140, 540], ux = 520, uy = 400, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x;
  const n = Math.round(tv(t, [[0, 4], [A(1), 4], [A(1) + 600, 8], [A(2), 8], [A(2) + 800, 16], [A(2) + 1600, 64], [A(2) + 2400, 200]])), on = ease(t, 300, 1000);
  const Sn = ((n + 1) * (2 * n + 1)) / (6 * n * n), fm = ease(t, A(3), A(3) + 900);
  return <g>
    {axes2(d, O, 760, O[1] + 14, 100, { xn: "*x*", yn: "*y*" })}
    <g opacity={on}>{Array.from({ length: n }, (_, i) => { const x0 = i / n, h = f((i + 1) / n), c = Q(x0 + 0.5 / n, h / 2);
      return <g key={i}>{d.poly(rect(c[0], c[1], ux / n - (n > 40 ? 0 : 2), h * uy), { fill: math ? "gold" : (i % 2 ? "pig:yellow" : "pig:ochre"), fo: math ? 0.32 : undefined, k: 0.55, color: n > 40 ? (math ? "gold" : "pig:ochre") : "line", w: n > 40 ? 0.5 : 1.4 })}</g>; })}</g>
    {d.curve(sample(f, 0, 1.05, Q), { color: math ? "teal" : "pig:white", w: 4.4 })}
    {d.eq(Q(1, 0)[0], O[1] + 34, "1", { size: 22, anchor: "middle", color: "soft" })}
    {d.plate(640, 120, 290, 150)}{d.eq(785, 176, `*n* = ${n}`, { size: 30, anchor: "middle", color: "ink" })}{d.eq(785, 236, `합 ≈ ${f2(Sn, 3)}`, { size: 30, anchor: "middle", color: "coral" })}
    <g opacity={fm}>{d.plate(676, 300, 264, 220)}{d.eq(808, 368, "lim_{*n*→∞} ∑_{*k*=1}^{*n*} *f*({*k*/*n*}) · {1/*n*}", { size: 22, anchor: "middle", color: "gold" })}
      {d.eq(808, 440, "= ∫_{0}^{1} *f*(*x*) *dx*", { size: 24, anchor: "middle", color: "gold" })}{d.eq(808, 496, "= {1/3}", { size: 24, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 17 넓이 — 위에서 아래를 빼서 ══════════ */
const area2Draw = (math) => (t, d, A) => {
  const O = [200, 540], ux = 400, uy = 120, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], up = (x) => Math.exp(x), lo = (x) => x;
  const cyc = t < 2400 ? Math.min(2, Math.floor(t / 800)) : -1;
  const strip = ease(t, A(1), A(1) + 1400, E.lin), fm = ease(t, A(math ? 1 : 2) + (math ? 1400 : 0), A(math ? 1 : 2) + (math ? 2200 : 900)), last = ease(t, A(3), A(3) + 900);
  const ghosts = [(x) => 1 + Math.log(1 + 2.5 * x), (x) => 1.6 + Math.sin(4 * x)];
  const N = 20;
  return <g>
    {axes2(d, O, 760, O[1] + 14, 140, { xn: "*x*", yn: "*y*" })}
    {cyc >= 1 && <g opacity={0.8}>{math ? d.curve(sample(ghosts[cyc - 1], 0, 1.1, Q), { color: "lilac", w: 3, dash: "6 6" }) : P.Snake(d, sample(ghosts[cyc - 1], 0, 1.1, Q, 40), 12, { color: "pig:lapis" })}</g>}
    {d.word([560, 130], ["eˣ", "ln", "sin"][Math.max(0, cyc)] + " — 재료가 바뀌어도", { size: 24, color: "soft", op: cyc >= 0 ? 1 : 0 })}
    {Array.from({ length: N }, (_, i) => { const k = clamp(strip * N - i); if (k <= 0) return null; const x0 = i / N, xm = x0 + 0.5 / N, c = Q(xm, (up(xm) + lo(xm)) / 2);
      return <g key={i} opacity={k}>{d.poly(rect(c[0], c[1], ux / N - 2, (up(xm) - lo(xm)) * uy), { fill: math ? "gold" : (i % 2 ? "pig:yellow" : "pig:ochre"), fo: math ? 0.32 : undefined, k: 0.55, color: "line", w: 1.2 })}</g>; })}
    {math ? d.curve(sample(up, 0, 1.12, Q), { color: "teal", w: 4.2 }) : P.Snake(d, sample(up, 0, 1.12, Q, 40), 14, { color: "pig:verdi" })}
    {d.line([Q(0, 0), Q(1.15, 1.15)], { color: "coral", w: 3.4 })}
    {d.eq(Q(1.12, up(1.12))[0] + 12, Q(1.12, up(1.12))[1] + 10, "*y* = *e*^{*x*}", { size: 24, anchor: "start", color: math ? "teal" : "ink" })}{d.eq(Q(1.15, 1.15)[0] + 12, Q(1.15, 1.15)[1] + 10, "*y* = *x*", { size: 24, anchor: "start", color: "coral" })}
    {d.eq(Q(1, 0)[0], O[1] + 34, "1", { size: 22, anchor: "middle", color: "soft" })}
    {d.word([560, 180], "위 − 아래 를 세로 띠로", { size: 22, color: "gold", op: strip > 0 ? 1 - fm : 0 })}
    <g opacity={fm}>{d.plate(500, 60, 440, 130)}{d.eq(720, 118, "∫_{0}^{1} (*e*^{*x*} − *x*) *dx* = *e* − {3/2}", { size: 28, anchor: "middle", color: "gold" })}
      {d.word([720, 164], "원리는 그대로 ∫(위 − 아래)", { size: 20, color: "soft" })}</g>
    {!math && d.word([480, 610], "타일을 채우듯 적분", { size: 22, color: "soft", op: last })}
  </g>;
};

/* ══════════ 18 속도와 거리 — 갔다 온 길과 옮긴 거리 ══════════ */
const distDraw = (math) => (t, d, A) => {
  const px = (v) => 140 + v * 130, Y = 220, pos = tv(t, [[0, 0], [300, 0], [A(1) - 200, 3], [A(1) + 300, 3], [A(2) - 200, 2]]), walking = (t > 300 && t < A(1) - 200) || (t > A(1) + 300 && t < A(2) - 200);
  const O = [140, 470], ux = 130, uy = 60, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], tt = Math.max(0, Math.min(3, pos <= 3 && t < A(1) ? pos / 1.5 : 2 + (3 - pos)));
  const st = ease(t, A(2), A(2) + 800), fm = ease(t, A(3), A(3) + 900);
  return <g>
    {d.line([[80, Y], [820, Y]], { color: "line", w: 2.4 })}
    {[0, 1, 2, 3, 4, 5].map((v) => <g key={v}>{d.line([[px(v), Y - 8], [px(v), Y + 8]], { color: "line", w: 2 })}{d.label([px(v), Y + 30], `${v}`, { size: 20, color: "soft" })}</g>)}
    {!math && P.Flag(d, [px(0), Y], 70, { wave: t / 900 })}
    {d.arrow([px(0), Y - 92], [px(Math.min(3, Math.max(pos, t > A(1) ? 3 : pos))), Y - 92], { color: "teal", w: 3.4, h: 13, op: t > 400 ? 1 : 0 })}
    {t > A(1) + 300 && d.arrow([px(3), Y - 120], [px(pos), Y - 120], { color: "coral", w: 3.4, h: 13 })}
    {math ? d.dot([px(pos), Y - 30], { r: 10, color: "gold" }) : P.Kid(d, [px(pos), Y - 4], 80, { color: "pig:red", face: t > A(1) + 300 ? -1 : 1, walk: walking ? (t / 260) % 1 : null })}
    {axes2(d, O, 640, O[1] + 110, 330, { xn: "*t*", yn: "*v*" })}
    {[[0, 2, 1.5, "teal"], [2, 3, -1, "coral"]].map(([a, b, v, c], i) => { const cut = Math.min(b, Math.max(a, tt * 1.0)); if (tt < a) return null;
      return <g key={i}>{d.poly([Q(a, 0), Q(cut, 0), Q(cut, v), Q(a, v)], { fill: c, fo: 0.3, k: 0.4, color: c, w: 2.4 })}</g>; })}
    {tt >= 2 && <g>{d.eq(Q(1, 1.5)[0], Q(1, 1.5)[1] - 14, "+3", { size: 24, anchor: "middle", color: "teal" })}</g>}
    {tt >= 2.9 && <g>{d.eq(Q(2.5, -1)[0], Q(2.5, -1)[1] + 32, "−1", { size: 24, anchor: "middle", color: "coral" })}</g>}
    <g opacity={st}>{d.plate(640, 300, 300, 140)}{d.word([790, 344], "움직인 거리 3 + 1 = 4", { size: 22, color: "ink" })}{d.word([790, 396], "위치 변화량 3 − 1 = 2", { size: 22, color: "gold" })}</g>
    <g opacity={fm}>{d.plate(640, 460, 300, 140)}{d.eq(790, 512, "∫ *v* *dt* = 2", { size: 26, anchor: "middle", color: "gold" })}{d.eq(790, 568, "∫ |*v*| *dt* = 4", { size: 26, anchor: "middle", color: "ink" })}</g>
  </g>;
};

const S = scene2, C = capList;
export const SCENES = {
  "h3-1-01:a": S("반씩 좁혀 가는 걸음", C("1, 1/2, 1/3, 1/4 … 어디로 갈까? | 한 걸음마다 기둥(0)에 가까워져요 | n이 한없이 커질 때 수열이 가는 곳 — 0 | lim aₙ = 0 — 수렴"), C("1, 1/2, 1/3, 1/4 … | 한 걸음마다 0에 가까워져요 | n이 한없이 커질 때 가는 곳 — 0"), seqLimDraw, { mt: "수열의 극한" }),
  "h3-1-02:b": S("튀는 공의 세 가지 운명", C("튀는 공 — 반발 배율이 r | r이 1보다 작으면 점점 잦아들어 0 | 1보다 크면 폭발 | −1이면 위아래 진동 — rⁿ의 운명 지도"), C("rⁿ — 반발 배율 r | 0<r<1이면 잦아들어 0 | r>1이면 폭발 | −1<r<0이면 진동하며 0"), geoLimDraw, { mt: "등비수열의 극한", ta: 4200, tm: 4200 }),
  "h3-1-03:t": S("타일 반씩 채우기", C("타일 한 장을 반씩 채워요 | 1/2, 그다음 1/4, 1/8, 1/16 … | 아무리 더해도 한 장을 넘지 못해요 | 부분합의 극한이 급수 — 합은 1"), C("타일 한 장을 반씩 | 1/2, 1/4, 1/8, 1/16 … | 부분합의 극한 — 합은 1"), halfTileDraw, { mt: "급수 — 부분합의 극한" }),
  "h3-1-04:d": S("튀는 공이 움직인 총 거리", C("높이 1에서 떨어져 절반씩 튀어 올라요 | 움직인 거리를 다 더하면? | 무한히 튀어도 총 거리는 유한 | 첫째항/(1 − 공비) — 등비급수"), C("무한히 튀는 공 | 움직인 거리를 다 더하면 | 첫째항/(1 − 공비) | 무한히 튀어도 총 거리 3"), bounceDraw, { mt: "등비급수" }),
  "h3-1-05:e": S("복리 — 자기 자신만큼 자라는 수", C("원금에 이자를 붙여요 — 1년에 한 번이면 2배 | 이자를 더 잘게 쪼개 자주 붙일수록 불어나지만 | 한없이 쪼개도 한계가 있어요 — e ≈ 2.718 | 미분해도 자기 자신이 나오는 마법의 밑"), C("원금에 이자를 붙여요 | 더 잘게 쪼개 자주 붙일수록 | 불어나지만 | 한계가 있어요 — e, 미분해도 자기 자신"), eDraw, { mt: "자연상수 e" }),
  "h3-1-06:s": S("작은 각에서 호와 현은 쌍둥이", C("활(호)과 시위(현) | 호의 길이가 x, 현의 절반이 sin x | 활을 살짝만 당기면 호와 현이 거의 같아요 | lim sin x / x = 1 — 작은 각에서 쌍둥이"), C("활(호)의 길이 x, 시위(현)의 절반 sin x | 살짝만 당기면 호와 현이 거의 같아요 | x → 0에서 sin x / x → 1"), sinxDraw, { mt: "삼각함수의 극한" }),
  "h3-1-07:q": S("앞 칸 미분, 뒤 칸 그대로", C("분자 f, 분모 g — 기차 두 칸 | 앞 칸 미분, 뒤 칸 그대로 — f'g | 앞 칸 그대로, 뒤 칸 미분 — 빼요: f'g − fg' | 분모는 제곱 — 몫의 미분법"), C("분자 f, 분모 g — 기차 두 칸 | 앞 칸 미분, 뒤 칸 그대로 | 앞 그대로 뒤 미분은 빼요 | 분모는 제곱 — 몫의 미분법"), quotDraw, { mt: "몫의 미분법" }),
  "h3-1-08:m": S("겉 인형 열고 속 인형 열기", C("합성함수 — 인형 속의 인형 | 바깥 인형을 먼저 미분(겉미분) | 그 안의 인형을 이어서 미분(속미분) | 겉미분 × 속미분 — 연쇄법칙"), C("인형 속의 인형 | 바깥 인형을 먼저 미분 | 그 안의 인형을 이어서 미분 | 겉미분 × 속미분 — 연쇄법칙"), chainDraw, { mt: "합성함수의 미분법" }),
  "h3-1-09:t": S("시간표로 움직이는 버스", C("x도 y도 시간표 t로 주어져요 | t로 각각 미분해서 | 비율을 구하면 기울기 — dy/dx = (dy/dt)/(dx/dt) | 매개변수 미분법"), C("x도 y도 시간 t로 주어져요 | 각각 t로 미분해서 | 비율을 구하면 기울기 | 매개변수 미분법"), paramDraw, { mt: "매개변수 미분법" }),
  "h3-1-10:w": S("y를 만나면 꼬리표를 단다", C("x² + y² = 1 — y = ⋯로 풀리지 않는 바퀴 식 | 양변을 그냥 x로 미분하되 | y를 만날 때마다 y' 꼬리표를 달아요 | y' = −x/y — 음함수 미분법"), C("바퀴 식 — y = ⋯로 풀리지 않아요 | 양변을 그냥 x로 미분하되 | y를 만날 때마다 y′ 꼬리표 | y′ = −x/y — 음함수 미분법"), implDraw, { mt: "음함수의 미분법" }),
  "h3-1-11:t": S("재료가 바뀌어도 같은 루틴", C("곡선이 e, ln, sin으로 바뀌어도 | 접점과 기울기만 있으면 | y − f(a) = f'(a)(x − a) — 같은 루틴 | 달라진 건 미분해야 할 함수의 종류뿐"), C("곡선 y = ½eˣ 위의 점 | 접점과 기울기만 있으면 | y − f(a) = f′(a)(x − a) — 같은 루틴 | 달라진 건 미분해야 할 함수뿐"), tanRoutineDraw, { mt: "접선의 방정식 — 여러 함수" }),
  "h3-1-12:c": S("사발처럼, 언덕처럼 휘다", C("f'이 오르내림이라면 f''은 휘어진 방향 | f'' > 0: 사발처럼 아래로 볼록 | f'' < 0: 언덕처럼 위로 볼록 | 볼록이 바뀌는 점이 변곡점"), C("f′은 오르내림, f″은 휘어진 방향 | f″ < 0 — 위로 볼록 | f″ > 0 — 아래로 볼록 | 볼록이 바뀌는 점 — 변곡점"), concDraw, { mt: "오목 · 볼록과 변곡점" }),
  "h3-1-13:k": S("비어 있던 마지막 자물쇠", C("미분 공식을 거꾸로 읽으면 적분 공식 | x², x, eˣ … 자물쇠가 차례로 열려요 | 그런데 1/x 자물쇠는 열쇠가 비어 있었어요 | ln|x|가 마지막 자물쇠를 채워요"), C("x², eˣ, cos … 자물쇠가 차례로 | 그런데 1/x는 열쇠가 비어 있었어요 | ln|x|가 마지막 자물쇠를 채워요"), lockRowDraw, { mt: "여러 가지 함수의 적분" }),
  "h3-1-14:n": S("속 덩어리에 꼬리표 t", C("∫2x(x²+1)³dx — 속 덩어리가 반복돼요 | 속에 꼬리표 t를 달면 | ∫t³dt = t⁴/4 — 3초 문제 | 합성함수 미분법을 거꾸로 — 치환적분"), C("속 덩어리 x² + 1이 반복돼요 | 꼬리표 t를 달면 | 3초 문제 | 꼬리표를 떼고 원래대로 — 치환적분"), substDraw, { mt: "치환적분법" }),
  "h3-1-15:b": S("다른 적분으로 갈아타기", C("곧장 못 가면 정류장에서 | 다른 버스로 갈아타요 | ∫f·g' = f·g − ∫f'·g | 곱의 미분법을 뒤집어 다른 적분으로 갈아탄다"), C("곧장 못 가면 정류장에서 | 곱의 미분법을 뒤집어 | 다른 적분으로 갈아타요 | 부분적분"), transferDraw, { mt: "부분적분법" }),
  "h3-1-16:r": S("잘게 썬 직사각형을 한없이", C("곡선 아래를 가는 타일로 채우고 | 더 잘게, 더 잘게 | 한없이 잘게 썰어 다 더하면 | 급수의 극한 = 정적분"), C("곡선 아래를 가는 타일로 | 더 잘게 | 한없이 잘게 썰어 다 더하면 | 급수의 극한 = 정적분"), riemannDraw, { mt: "정적분과 급수의 합" }),
  "h3-1-17:a": S("위에서 아래를 빼서", C("재료가 e, ln, 삼각 곡선으로 바뀌어도 | 위 함수에서 아래 함수를 빼서 | 타일을 채우듯 적분 | 원리는 그대로 ∫(위 − 아래)"), C("재료가 e, ln, 삼각 곡선으로 바뀌어도 | 위 함수에서 아래 함수를 빼서 적분"), area2Draw, { mt: "넓이 — 여러 곡선", tm: 4400 }),
  "h3-1-18:v": S("갔다 온 길과 옮긴 거리", C("출발해서 3칸 갔다가 | 1칸 되돌아오면 | 움직인 거리는 4, 위치 변화량은 2 | ∫v dt는 변화량, ∫|v| dt는 거리"), C("출발해서 3칸 갔다가 | 1칸 되돌아오면 | 움직인 거리는 4 | 위치 변화량은 2 — ∫v와 ∫|v|"), distDraw, { mt: "속도와 거리" }),
};
