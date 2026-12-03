// ashrain.out — 고2-1(대수) 개념 장면(움직이는 그림) — 지수와 로그 · 지수함수와 로그함수 · 삼각함수 · 수열
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형체는 예전 이미지 슬롯(public/slots.json — 종이 뭉치 · 동전 · 지폐 · 눈덩이 · 거울 · 키 제한 막대 · 수레바퀴 · 등대 · 배 · 블록 · 보따리 · 망원경 · 도미노)을 따른다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, check, cross, tv, scene2, capList, polarS, angMark } from "./parts";

const R2D = 180 / Math.PI;
const polarR = (c, r, a) => [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)];
const rect = (x, y, w, h) => [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]];
const box = (d, c, w, h, s, o = {}) => <g opacity={o.op ?? 1}>{d.poly(rect(c[0], c[1], w, h), { fill: o.fill || (d.art ? "pig:lapis" : "sky"), fo: d.art ? undefined : (o.fo ?? 0.16), k: 0.45, color: o.color || "line", w: o.lw || 2.6 })}{s != null && d.eq(c[0], c[1] + (o.size || 34) * 0.34, s, { size: o.size || 34, anchor: "middle", color: o.tc || "ink" })}</g>;
const arcPath = (a, b, lift, n = 16) => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift]; return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * m[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * m[1] + k * k * b[1]]; }); };
const fmt = (v, n = 2) => (Math.abs(v) < 0.5 * 10 ** -n ? (0).toFixed(n) : v.toFixed(n).replace("-", "−"));
const exp2 = (k) => `2^{${k < 0 ? `−${-k}` : k}}`;
// 눈덩이 — 굴러간 만큼 무늬가 돈다
const snow = (d, c, r, o = {}) => <g opacity={o.op ?? 1}>{d.circle(c, r, { fill: "pig:white", k: 0.88, color: "line", w: 2.2 })}{[0, 1, 2].map((i) => { const p = polarS(c, r * 0.55, (o.rot || 0) + i * 120); return <circle key={i} cx={p[0]} cy={p[1]} r={Math.max(1.6, r * 0.08)} fill={d.col("soft")} fillOpacity={0.55} />; })}</g>;
// 밧줄 — 그림판은 굵은 황토 줄에 꼬임 무늬, 수식판은 색 선
const rope = (d, pts, math, o = {}) => (math ? d.curve(pts, { color: o.color || "coral", w: 5, op: o.op ?? 1 })
  : <g opacity={o.op ?? 1}>{d.curve(pts, { color: "pig:ochre", w: 10 })}{d.curve(pts, { color: o.color || "coral", w: 3, dash: "3 9" })}</g>);
// 작은 배 — c = 배 밑 가운데, s = 길이
const boat = (d, c, s, o = {}) => <g opacity={o.op ?? 1}>
  {d.poly([[c[0] - s * 0.5, c[1] - s * 0.2], [c[0] + s * 0.5, c[1] - s * 0.2], [c[0] + s * 0.34, c[1]], [c[0] - s * 0.34, c[1]]], { fill: "pig:wood", color: "line", w: 2.2 })}
  {d.line([[c[0], c[1] - s * 0.2], [c[0], c[1] - s * 0.92]], { color: "line", w: 2.4 })}
  {d.poly([[c[0] + 4, c[1] - s * 0.88], [c[0] + 4, c[1] - s * 0.28], [c[0] + s * 0.4, c[1] - s * 0.28]], { fill: "pig:white", k: 0.85, color: "line", w: 2 })}
</g>;

/* ══════════ 01 지수의 확장 — 접기의 반대는 펴기 ══════════ */
const ROWS1 = [[3, "8"], [2, "4"], [1, "2"], [0, "1"], [-1, "{1/2}"]];
const unfoldDraw = (math) => (t, d, A) => {
  if (math) {
    const T = [300, 1000, 1700, A(1), A(2)], base = 520, u = 40, bw = 84, X = (i) => 180 + i * 150;
    const top = (i) => base - u * 2 ** ROWS1[i][0], fin = ease(t, A(3), A(3) + 900);
    return <g>
      {d.line([[90, base], [880, base]], { color: "line", w: 2.6 })}
      {ROWS1.map(([k, v], i) => { const g = ease(t, T[i], T[i] + 700), h = (base - top(i)) * g, hi = k <= 0;
        return <g key={k} opacity={t >= T[i] ? 1 : 0}>
          {d.poly(rect(X(i), base - h / 2, bw, Math.max(h, 1)), { fill: hi ? "gold" : "sky", fo: hi ? 0.3 : 0.2, color: hi ? "gold" : "line", w: 2.4 })}
          {d.eq(X(i), base - h - (k < 0 ? 34 : 18), v, { size: 32, anchor: "middle", color: hi ? "gold" : "ink", op: g })}
          {d.eq(X(i), base + 48, exp2(k), { size: 32, anchor: "middle", color: hi ? "gold" : "ink" })}
        </g>; })}
      {ROWS1.slice(1).map((_, j) => { const i = j + 1, g = ease(t, T[i], T[i] + 700), a = [X(i - 1) + 30, top(i - 1) - 50], b = [X(i) - 12, top(i) - 50];
        return <g key={i} opacity={g}>{d.curve(arcPath(a, b, 34), { color: "coral", w: 2.6 })}{d.label([(a[0] + b[0]) / 2 + 12, Math.min(a[1], b[1]) - 44], "÷2", { size: 26, color: "coral" })}</g>; })}
      {d.word([480, 92], "지수가 0, 음수로 확장", { size: 30, color: "gold", op: fin })}
    </g>;
  }
  const kk = tv(t, [[0, 0], [300, 0], [2500, 3], [A(1) + 200, 3], [A(1) + 2300, 1], [A(2) + 100, 1], [A(2) + 1000, 0], [A(3) + 100, 0], [A(3) + 1000, -1]]);
  const K = Math.round(kk), cx = 300, base = 440, W = 560;
  const n = kk >= 0 ? 2 ** Math.max(0, K) : 1, w = kk >= 0 ? W / 2 ** kk : W * 2 ** kk, th = Math.max(12, n * 14), x0 = kk >= 0 ? cx - w / 2 : cx - W / 2;
  return <g>
    {P.PaperStack(d, [x0, base], w, th, { n: Math.max(1, n) })}
    {kk < 0 && d.line([[x0 + w, base], [x0 + W, base], [x0 + W, base - 12], [x0 + w, base - 12]], { color: "soft", w: 2, dash: "6 6" })}
    {d.word([cx, 506], K >= 0 ? `${K}번 접음 · ${2 ** K}겹` : "반 장", { size: 28, color: K >= 0 ? "ink" : "gold" })}
    {ROWS1.map(([k, v], i) => { const op = t >= A(1) ? clamp((k + 0.5 - kk) / 0.3) * ease(t, A(1), A(1) + 500) : 0, cur = t >= A(1) && K === k;
      return <g key={k} opacity={op}>{d.eq(740, 124 + i * 86, `${exp2(k)} = ${v}`, { size: 36, anchor: "middle", color: cur ? "gold" : "ink" })}
        {i > 0 && d.label([892, 124 + i * 86 - 50], "÷2", { size: 26, color: "coral" })}</g>; })}
  </g>;
};

/* ══════════ 02 로그의 뜻 — 몇 번 접었나 ══════════ */
const logDraw = (math) => (t, d, A) => {
  const vals = [1, 2, 4, 8, 16, 32, 64, 128], X0 = math ? 116 : 300, dx = math ? 104 : 88, Y = math ? 300 : 330;
  const X = (i) => X0 + i * dx, hopT = (i) => A(1) + 200 + i * 330, hop = (i) => ease(t, hopT(i), hopT(i) + 300);
  const done = t >= hopT(6) + 300, seven = ease(t, A(2), A(2) + 800), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {!math && <g>{P.PaperStack(d, [60, 470], 180, 230, { n: 32 })}{d.word([150, 520], "128겹", { size: 30, color: "ink" })}
      {d.label([150, 196], "?", { size: 64, color: "gold", op: 1 - seven })}</g>}
    {math && d.eq(480, 150, done ? "128 = 2^{7}" : "128 = 2^{?}", { size: 48, anchor: "middle", color: done ? "gold" : "ink" })}
    {vals.map((v, i) => <g key={i} opacity={i === 0 ? ease(t, 200, 800) : hop(i - 1)}>{d.label([X(i), Y], `${v}`, { size: 30, color: i === 7 ? "gold" : "ink" })}</g>)}
    {vals.slice(1).map((_, i) => <g key={i} opacity={hop(i)}>{d.curve(arcPath([X(i) + 8, Y - 26], [X(i + 1) - 8, Y - 26], 30), { color: "teal", w: 2.6 })}
      {d.label([(X(i) + X(i + 1)) / 2, Y - 70], `${i + 1}`, { size: 22, color: "gold" })}</g>)}
    {d.word([(X(0) + X(7)) / 2, Y + 60], "×2 를 몇 번?", { size: 24, color: "soft", op: ease(t, A(1), A(1) + 500) * (1 - seven) })}
    <g opacity={seven}>{d.eq(math ? 480 : 610, math ? 410 : 132, "log_{2}128 = 7", { size: 44, anchor: "middle", color: "gold" })}
      {d.word([math ? 480 : 610, math ? 458 : 180], "‘몇 번’을 읽는 기호 — 로그", { size: 24, color: "soft" })}</g>
    <g opacity={fin}>{d.plate(math ? 150 : 270, 500, math ? 660 : 640, 110)}
      {d.eq(math ? 330 : 440, 568, "2^{7} = 128", { size: 36, anchor: "middle", color: "teal" })}
      {d.label([math ? 480 : 590, 556], "⇔", { size: 40, color: "gold" })}
      {d.eq(math ? 630 : 740, 568, "log_{2}128 = 7", { size: 36, anchor: "middle", color: "coral" })}</g>
  </g>;
};

/* ══════════ 03 상용로그 — 동전이 지폐가 되는 횟수 ══════════ */
const decDraw = (math) => (t, d, A) => {
  if (!math) {
    const b1 = ease(t, A(1), A(1) + 900), b2 = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900), Y = 300;
    return <g>
      {P.Coin(d, [150, Y], 96, { mark: "1" })}
      <g opacity={b1}>{P.Bill(d, [430, Y], 200, { mark: "10" })}</g>
      <g opacity={b2}>{P.Bill(d, [740, Y], 220, { mark: "100" })}</g>
      {[[150, 430, b1], [430, 740, b2]].map(([a, b, o], i) => <g key={i} opacity={o}>{d.curve(arcPath([a + 50, Y - 70], [b - 60, Y - 70], 36), { color: "gold", w: 3 })}{d.label([(a + b) / 2, Y - 132], "×10", { size: 28, color: "gold" })}</g>)}
      {[[150, "10^{0}", 1], [430, "10^{1}", b1], [740, "10^{2}", b2]].map(([x, s, o], i) => <g key={i} opacity={o}>{d.eq(x, Y + 110, s, { size: 32, anchor: "middle", color: "teal" })}</g>)}
      {d.word([480, 466], "10배를 두 번", { size: 28, color: "soft", op: b2 })}
      <g opacity={fin}>{d.plate(250, 500, 460, 116)}{d.eq(480, 554, "log 100 = 2", { size: 40, anchor: "middle", color: "gold" })}
        {d.word([480, 596], "10배 한 횟수 — 상용로그", { size: 22, color: "soft" })}</g>
    </g>;
  }
  const cols = [["1", "10^{0}", "0"], ["10", "10^{1}", "1"], ["100", "10^{2}", "2"], ["1000", "10^{3}", "3"]];
  const X = (i) => 290 + i * 170, ap = (i) => ease(t, 200 + i * 600, 700 + i * 600), ex = ease(t, A(1), A(1) + 900), hl = ease(t, A(2), A(2) + 800), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {[["수", 210], ["거듭제곱", 300], ["log", 390]].map(([s, y], i) => <g key={s} opacity={i === 0 ? 1 : ex}>{d.word([120, y - 10], s, { size: 24, color: "soft" })}</g>)}
    <g opacity={hl}>{d.poly(rect(X(3), 300, 130, 260), { fill: "gold", fo: 0.14, color: "gold", w: 2.6 })}</g>
    {cols.map(([v, p, l], i) => <g key={i}>
      {d.eq(X(i), 210, v, { size: 34, anchor: "middle", color: "ink", op: ap(i) })}
      {d.eq(X(i), 300, p, { size: 32, anchor: "middle", color: "teal", op: ex })}
      {d.eq(X(i), 390, l, { size: 34, anchor: "middle", color: i === 3 ? "gold" : "coral", op: ex })}
      {i > 0 && <g opacity={ap(i)}>{d.curve(arcPath([X(i - 1) + 30, 166], [X(i) - 30, 166], 26), { color: "gold", w: 2.4 })}{d.label([(X(i - 1) + X(i)) / 2, 122], "×10", { size: 22, color: "gold" })}</g>}
    </g>)}
    {d.eq(480, 492, "log 1000 = 3", { size: 42, anchor: "middle", color: "gold", op: hl })}
    <g opacity={fin}>{d.eq(480, 562, "log_{10}1000 → log 1000", { size: 32, anchor: "middle", color: "ink" })}
      {d.word([480, 608], "밑이 10이면 밑을 생략 — 상용로그", { size: 24, color: "soft" })}</g>
  </g>;
};

/* ══════════ 04 지수함수의 그래프 — 구를수록 불어나는 눈덩이 ══════════ */
const expDraw = (math) => (t, d, A) => {
  const O = [480, 540], u = 64, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const L1 = Math.log(1.5), f1 = (x) => 1.5 ** x, f2 = (x) => (2 / 3) ** x;
  const ax = d.axes({ o: O, u, xr: [-7.2, 7.2], yr: [-0.6, 7.6], labels: false });
  const e1 = tv(t, math ? [[0, -7], [300, -7], [2400, 1], [A(1) + 200, 1], [A(2) - 300, 4.9]] : [[0, 0], [400, 0], [2400, 1], [A(1) + 200, 1], [A(2) - 300, 4.6]]);
  const e2 = tv(t, math ? [[0, -4.9], [A(2) + 200, -4.9], [A(3) - 300, 7]] : [[0, -4.6], [A(3), -4.6], [A(3) + 2600, 6.6]]);
  const c2 = ease(t, A(2), A(2) + 600), pt = ease(t, A(3), A(3) + 800);
  const seg = (f, a, b) => (b - a < 0.05 ? null : Array.from({ length: 50 }, (_, i) => { const x = a + ((b - a) * i) / 49; return Q(x, f(x)); }));
  const onCurve = (f, df, x, r) => { const p = Q(x, f(x)), m = df(x), n = Math.hypot(1, m); return [p[0] - (m / n) * r, p[1] - r / n]; };
  const s1 = seg(f1, -7.2, e1), s2 = seg(f2, -4.9, e2);
  const r1 = 10 + 10 * f1(e1) ** 0.7, r2 = 6 + 10 * f2(e2) ** 0.7;
  return <g>
    {ax.node}
    {s1 && (math ? d.curve(s1, { color: "teal", w: 4.2 }) : d.curve(s1, { color: "pig:lapis", w: 6 }))}
    {s2 && <g opacity={c2}>{math ? d.curve(s2, { color: "coral", w: 4.2 }) : d.curve(s2, { color: "pig:red", w: 6 })}</g>}
    {[0, 1, 2, 3, 4].map((x) => (e1 >= x ? <g key={x}>{d.dot(Q(x, f1(x)), { r: 6, color: "teal" })}
      {x > 0 && d.label([Q(x - 0.5, f1(x - 0.5))[0] - 34, Q(x - 0.5, f1(x - 0.5))[1] - 16], "×1.5", { size: 20, color: "gold" })}</g> : null))}
    {!math && snow(d, onCurve(f1, (x) => L1 * f1(x), e1, r1), r1, { rot: -e1 * 60 })}
    {!math && t >= A(2) && snow(d, onCurve(f2, (x) => -L1 * f2(x), e2, r2), r2, { rot: e2 * 80, op: c2 })}
    {d.eq(Q(3.2, 6.8)[0], Q(3.2, 6.8)[1], "*a* > 1", { size: 30, anchor: "end", color: math ? "teal" : "ink", op: ease(t, A(1), A(1) + 700) })}
    {d.eq(Q(-3.2, 6.8)[0], Q(-3.2, 6.8)[1], "0 < *a* < 1", { size: 30, anchor: "start", color: math ? "coral" : "ink", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 700) })}
    <g opacity={pt}>{d.dot(Q(0, 1), { r: 11, color: "gold" })}{d.label([Q(0, 1)[0] + 56, Q(0, 1)[1] + 30], "(0, 1)", { size: 26, color: "gold" })}</g>
  </g>;
};

/* ══════════ 05 로그함수의 그래프 — 거울에 비친 지수함수 ══════════ */
const mirrorDraw = (math) => (t, d, A) => {
  const O = [300, 470], u = 50, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-3.6, 8.4], yr: [-3.4, 8.4], labels: false });
  const tc = math ? A(1) : 200, tm = math ? 200 : A(1);
  const g1 = ease(t, tc, tc + 1600), mi = ease(t, tm, tm + 900), fl = ease(t, A(2), A(2) + 1700), fin = ease(t, A(3), A(3) + 900);
  const orig = Array.from({ length: 61 }, (_, i) => { const x = -3.2 + (6.2 * i) / 60; return [x, 2 ** x]; });
  const curve = (k) => orig.map(([x, y]) => Q(lerp(x, y, k), lerp(y, x, k)));
  const c0 = curve(0), shown = c0.slice(0, Math.max(2, Math.round(61 * g1)));
  const tip = shown[shown.length - 1];
  return <g>
    {ax.node}
    {math ? d.line([Q(-3.2, -3.2), Q(8.2, 8.2)], { color: "lilac", w: 2.6, dash: "8 8", op: mi }) : <g opacity={mi}>{P.Mirror(d, Q(-3, -3), Q(8, 8), { w: 14 })}</g>}
    {d.eq(Q(7.4, 8.1)[0], Q(7.4, 8.1)[1], "*y* = *x*", { size: 26, anchor: "end", color: math ? "lilac" : "soft", op: mi })}
    {g1 > 0 && (math ? d.curve(shown, { color: "teal", w: 4.2, op: 1 - 0.5 * fin }) : d.curve(shown, { color: "pig:lapis", w: 6 }))}
    {!math && g1 > 0 && snow(d, [tip[0] - 14, tip[1] - 6], 8 + 8 * g1, { op: 1 - ease(t, A(1), A(1) + 600), rot: g1 * 300 })}
    {d.eq(Q(1.4, 5.4)[0], Q(1.4, 5.4)[1], "*y* = 2^{*x*}", { size: 30, anchor: "end", color: math ? "teal" : "ink", op: g1 })}
    {fl > 0 && (math ? d.curve(curve(fl), { color: "coral", w: 4.2 }) : d.curve(curve(fl), { color: "pig:red", w: 6 }))}
    {[[0, 1], [1, 2], [2, 4]].map(([x, y], i) => { const a = Q(x, y), b = Q(lerp(x, y, fl), lerp(y, x, fl));
      return <g key={i} opacity={ease(t, A(2) - 400, A(2))}>{d.line([a, b], { color: "gold", w: 2, dash: "5 6" })}{d.dot(a, { r: 7, color: "teal" })}{fl > 0 && d.dot(b, { r: 7, color: "coral" })}</g>; })}
    {d.eq(Q(6.2, 1.6)[0], Q(6.2, 1.6)[1], "*y* = log_{2}*x*", { size: 30, anchor: "middle", color: math ? "coral" : "ink", op: ease(t, A(2) + 1300, A(2) + 1900) })}
    <g opacity={fin}>{d.plate(560, 500, 380, 128)}
      {d.word([750, 546], "정의역 · 치역이 맞바뀌어요", { size: 24, color: "gold" })}
      {d.eq(750, 598, "(0, 1) → (1, 0) · 점근선 *x*축 → *y*축", { size: 22, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 06 지수방정식 — 같은 단위로 맞추고 비교 ══════════ */
const expEqDraw = (math) => (t, d, A) => {
  const row = ease(t, A(1), A(1) + 400), cv = ease(t, A(1) + 1400, A(1) + 2100), cmp = ease(t, A(2), A(2) + 900), sol = ease(t, A(3), A(3) + 900);
  const drop = (i) => ease(t, A(1) + 150 + i * 260, A(1) + 550 + i * 260, E.drop), fadeRow = 1 - 0.88 * cmp;
  const mix = 1 - ease(t, A(1), A(1) + 500);
  return <g>
    {d.eq(440, 140, "2^{*x*+1}", { size: 58, anchor: "end", color: "ink" })}
    {d.eq(480, 140, "=", { size: 58, anchor: "middle", color: "ink" })}
    {d.eq(520, 140, "16", { size: 58, anchor: "start", color: "ink", op: 1 - cv })}
    {d.eq(520, 140, "2^{4}", { size: 58, anchor: "start", color: "gold", op: cv })}
    {!math && <g opacity={mix}>
      {P.Bill(d, [330, 300], 200, { mark: "2ˣ⁺¹" })}
      {Array.from({ length: 16 }, (_, i) => <g key={i}>{P.Coin(d, [570 + (i % 4) * 44, 236 + Math.floor(i / 4) * 44], 38, { mark: "1" })}</g>)}
      {d.word([480, 450], "지폐와 동전이 섞인 셈", { size: 26, color: "soft" })}
    </g>}
    <g opacity={row * fadeRow}>
      {d.eq(420, 314, "16 =", { size: 36, anchor: "end", color: "ink" })}
      {[0, 1, 2, 3].map((i) => { const x = 480 + i * 96, k = drop(i), y = lerp(220, 300, k);
        return <g key={i} opacity={k > 0 ? 1 : 0}>{math ? <>{d.circle([x, y], 30, { color: "teal", w: 3, fill: "teal", fo: 0.15 })}{d.label([x, y], "2", { size: 30 })}</> : P.Coin(d, [x, y], 62, { mark: "2" })}
          {i < 3 && d.label([x + 48, 302], "×", { size: 28, color: "soft", op: k })}</g>; })}
      {d.eq(800, 314, "= 2^{4}", { size: 36, anchor: "start", color: "gold", op: cv })}
    </g>
    <g opacity={cmp}>
      <ellipse cx={418} cy={104} rx={34} ry={24} fill="none" stroke={d.col("gold")} strokeWidth={3} />
      <ellipse cx={560} cy={104} rx={22} ry={24} fill="none" stroke={d.col("gold")} strokeWidth={3} />
      {d.line([[420, 130], [446, 404]], { color: "gold", w: 2.4, dash: "6 7" })}{d.line([[558, 130], [524, 404]], { color: "gold", w: 2.4, dash: "6 7" })}
      {d.eq(480, 446, "*x* + 1 = 4", { size: 44, anchor: "middle", color: "ink" })}
      {d.word([760, 432], "지수끼리 비교", { size: 24, color: "soft" })}
    </g>
    {d.eq(480, 530, "*x* = 3", { size: 54, anchor: "middle", color: "gold", op: sol })}
    {d.word([480, 600], "밑 통일이 첫수", { size: 28, color: "gold", op: sol })}
  </g>;
};

/* ══════════ 07 로그방정식 — 진수 조건 검문소 ══════════ */
const gateDraw = (math) => (t, d, A) => {
  const NY = math ? 420 : 596, px = (v) => 140 + v * 62;
  const nl = d.numberLine({ x0: px(-1), x1: px(11), y: NY, from: -1, to: 11, size: 20 });
  const cond = ease(t, A(1), A(1) + 800), rej = ease(t, A(2) + 1000, A(2) + 1400), ok = ease(t, A(3) + 1000, A(3) + 1400), fin = ease(t, A(3) + 600, A(3) + 1400);
  const zone = <g opacity={cond}>{d.line([[px(1), NY], [px(11), NY]], { color: "teal", w: 10, op: 0.55 })}{d.circle([px(1), NY], 10, { color: "teal", w: 3 })}</g>;
  const marks = <g>
    <g opacity={rej}>{d.dot([px(0), NY], { r: 9, color: "coral" })}{cross(d, [px(0), NY - 46], 30, { color: "coral" })}</g>
    <g opacity={ok}>{d.dot([px(9), NY], { r: 9, color: "teal" })}{check(d, [px(9), NY - 46], 34, { color: "teal" })}</g>
  </g>;
  if (math) {
    const dropA = ease(t, A(2), A(2) + 900, E.drop), dropB = ease(t, A(3), A(3) + 900, E.drop);
    return <g>
      {d.eq(480, 96, "log_{2}(*x* − 1) = 3", { size: 44, anchor: "middle", color: "ink" })}
      {nl.node}{zone}
      <g opacity={cond}>{d.line([[px(1), NY - 150], [px(1), NY + 4]], { color: "coral", w: 7 })}{d.eq(px(1) + 16, NY - 160, "*x* − 1 > 0 → *x* > 1", { size: 28, anchor: "start", color: "coral" })}</g>
      <g opacity={dropA > 0 ? 1 - 0.5 * rej : 0}>{d.eq(px(0), lerp(220, NY - 90, dropA), "*x* = 0", { size: 28, anchor: "middle", color: "coral" })}</g>
      <g opacity={dropB > 0 ? 1 : 0}>{d.eq(px(9), lerp(220, NY - 90, dropB), "*x* = 9", { size: 28, anchor: "middle", color: "teal" })}</g>
      {marks}
      <g opacity={fin}>{d.eq(480, 540, "2^{3} = *x* − 1 → *x* = 9", { size: 36, anchor: "middle", color: "gold" })}{d.word([480, 590], "조건을 통과 — 해", { size: 24, color: "soft" })}</g>
    </g>;
  }
  const BAR = 380, floor = 520;
  const xa = tv(t, [[0, 170], [A(2), 170], [A(2) + 900, 370], [A(3), 370], [A(3) + 600, 250]]);
  const xb = tv(t, [[0, 70], [A(3) + 300, 70], [A(3) + 1100, 380], [A(3) + 1500, 380], [A(3) + 2500, 780]]);
  const walkA = (t > A(2) && t < A(2) + 900) || (t > A(3) && t < A(3) + 600), walkB = (t > A(3) + 300 && t < A(3) + 1100) || (t > A(3) + 1500 && t < A(3) + 2500);
  return <g>
    {d.eq(480, 76, "log_{2}(*x* − 1) = 3", { size: 40, anchor: "middle", color: "ink" })}
    {d.line([[40, floor], [920, floor]], { color: "soft", w: 3 })}
    {P.Post(d, [460, floor], [460, BAR - 40], { w: 16 })}{P.Post(d, [610, floor], [610, BAR - 40], { w: 16 })}
    {d.line([[452, BAR], [618, BAR]], { color: "pig:yellow", w: 9 })}
    <g opacity={0.35 + 0.65 * cond}>{d.plate(450, BAR - 110, 170, 56)}{d.eq(535, BAR - 72, "*x* − 1 > 0", { size: 28, anchor: "middle", color: "gold" })}</g>
    <g opacity={1 - 0.55 * ease(t, A(3), A(3) + 600)}>{P.Kid(d, [xa, floor], 112, { color: "pig:red", walk: walkA ? (t / 300) % 1 : null })}{d.eq(xa, floor - 132, "*x* = 0", { size: 26, anchor: "middle", color: "coral" })}</g>
    {P.Kid(d, [xb, floor], 190, { color: "pig:verdi", walk: walkB ? (t / 300) % 1 : null })}{d.eq(xb, floor - 212, "*x* = 9", { size: 26, anchor: "middle", color: "teal" })}
    <g opacity={rej * (1 - 0.55 * ease(t, A(3), A(3) + 600))}>{cross(d, [xa, floor - 178], 32, { color: "coral" })}{d.word([xa - 30, floor - 172], "탈락", { size: 24, color: "coral", anchor: "end" })}</g>
    <g opacity={ok}>{check(d, [xb + 76, floor - 196], 36, { color: "teal" })}{d.word([xb + 76, floor - 140], "통과", { size: 24, color: "teal" })}</g>
    {nl.node}{zone}{marks}
  </g>;
};

/* ══════════ 08 호도법과 일반각 — 바퀴에 감은 밧줄 ══════════ */
const ropeAt = (Cc, R, a0, len, w) => {
  const arc = Array.from({ length: 24 }, (_, i) => polarR(Cc, R, a0 + (w * i) / 23));
  const e = arc[arc.length - 1], rest = Math.max(0, len - w * R), tt = [-Math.sin(a0 + w), -Math.cos(a0 + w)];
  return rest > 0.5 ? [...arc, [e[0] + tt[0] * rest, e[1] + tt[1] * rest]] : arc;
};
const radDraw = (math) => (t, d, A) => {
  const Cc = [340, 340], R = 190;
  const r0 = ease(t, 200, 900), w1 = ease(t, A(1), A(1) + 1500), one = ease(t, A(2), A(2) + 800);
  const T3 = A(3), segs = [[1, 1], [2, 1], [3, Math.PI - 3]].map(([a0, l], i) => ({ a0, l, k: ease(t, T3 + i * 450, T3 + i * 450 + 400) }));
  const piM = ease(t, T3 + 1100, T3 + 1700), gT = math ? A(4) : T3 + 1900, spin = Math.max(0, t - gT) * 0.0024, RR = math ? R : R + 13;
  const gen = ease(t, gT, gT + 600), ph = Math.PI + spin, Pm = polarR(Cc, R, ph);
  const ropes = [{ a0: 0, l: 1, k: w1 }, ...segs];
  return <g>
    {math ? <>{d.circle(Cc, R, { color: "teal", w: 3.6 })}{d.dot(Cc, { r: 6, color: "line" })}</> : P.Wheel(d, Cc, R, { spin: -spin * R2D })}
    <g opacity={r0 * (1 - one)}>{d.line([Cc, [Cc[0] + R, Cc[1]]], { color: "teal", w: 3, dash: "8 7" })}{d.label([Cc[0] + R / 2, Cc[1] + 24], "*r*", { size: 28, color: "teal" })}</g>
    <g opacity={1 - gen}>
      {ropes.map((o, i) => (i === 0 || o.k > 0 ? <g key={i} opacity={i === 0 ? r0 : ease(t, T3 + (i - 1) * 450 - 150, T3 + (i - 1) * 450)}>{rope(d, ropeAt(Cc, RR, o.a0, o.l * RR, o.k * o.l), math, { color: ["coral", "gold", "lilac", "teal"][i] })}</g> : null))}
      {d.label([Cc[0] + RR + 34, Cc[1] - R / 2], "*r*", { size: 28, color: "coral", op: r0 * (1 - w1) })}
      <g opacity={one * (1 - piM)}>{d.line([Cc, polarR(Cc, R, 0)], { color: "gold", w: 3 })}{d.line([Cc, polarR(Cc, R, 1)], { color: "gold", w: 3 })}{d.arc(Cc, 56, 0, R2D, { color: "gold", w: 3 })}{d.label(polarR(Cc, 84, 0.5), "1", { size: 26, color: "gold" })}</g>
      <g opacity={piM}>{d.line([polarR(Cc, R, 0), polarR(Cc, R, Math.PI)], { color: "gold", w: 3 })}{d.arc(Cc, 48, 0, 180, { color: "gold", w: 3 })}{d.label([Cc[0], Cc[1] - 74], "π", { size: 30, color: "gold" })}</g>
    </g>
    <g opacity={gen}>{d.line([Cc, Pm], { color: "gold", w: 3.4 })}{math ? d.dot(Pm, { r: 11, color: "gold" }) : P.Ball(d, Pm, 34, { color: "pig:red" })}</g>
    {d.eq(780, 150, "1 라디안 ≈ 57.3°", { size: 34, anchor: "middle", color: "gold", op: one })}
    {d.word([780, 196], "반지름만큼 감긴 호의 중심각", { size: 22, color: "soft", op: one })}
    {d.eq(780, 280, "π 라디안 = 180°", { size: 36, anchor: "middle", color: "gold", op: piM })}
    <g opacity={gen}>{d.eq(780, 380, `θ = ${Math.round(ph * R2D)}°`, { size: 34, anchor: "middle", color: "ink" })}
      {d.word([780, 430], math ? "일반각 — 360°마다 같은 자리" : "한 바퀴를 넘어 계속 돌아요", { size: 24, color: "soft" })}</g>
  </g>;
};

/* ══════════ 09 삼각함수 — 바퀴 위 한 점의 높이 ══════════ */
const trigDraw = (math) => (t, d, A) => {
  const Cc = [320, 330], R = 200;
  const th = tv(t, math ? [[0, 40], [A(2), 40], [A(2) + 1600, 150], [A(3), 150], [A(3) + 2300, 400]] : [[0, 40], [A(2), 40], [A(2) + 1800, 220], [A(3), 220], [A(3) + 2300, 400]]);
  const a = th / R2D, Pp = polarR(Cc, R, a), foot = [Pp[0], Cc[1]], sv = Math.sin(a), cv = Math.cos(a);
  const sOn = ease(t, A(1), A(1) + 700), cT = math ? A(2) : A(1) + 500, cOn = ease(t, cT, cT + 700), fin = ease(t, A(3), A(3) + 900);
  const ax = d.axes({ o: Cc, u: R, xr: [-1.3, 1.3], yr: [-1.3, 1.3], labels: false });
  const spiral = Array.from({ length: 80 }, (_, i) => { const b = (a * i) / 79; return polarR(Cc, 40 + (9 * b) / (2 * Math.PI), b); });
  return <g>
    {ax.node}
    {math ? d.circle(Cc, R, { color: "teal", w: 3.4 }) : P.Wheel(d, Cc, R, { spin: -th })}
    {d.curve(spiral, { color: "gold", w: 2.6 })}
    {d.label([Cc[0] + R + 18, Cc[1] + 26], "1", { size: 22, color: "soft" })}{d.label([Cc[0] - R - 22, Cc[1] + 26], "−1", { size: 22, color: "soft" })}
    {d.line([Cc, Pp], { color: math ? "line" : "pig:white", w: 3 })}
    <g opacity={sOn}>{d.line([foot, Pp], { color: "coral", w: 5 })}</g>
    <g opacity={cOn}>{d.line([Cc, foot], { color: "teal", w: 5 })}</g>
    {math ? d.dot(Pp, { r: 11, color: "gold" }) : P.Ball(d, Pp, 36, { color: "pig:red" })}
    {!math && sv < -0.05 && d.word([Pp[0] + (cv < 0 ? -18 : 18), (Pp[1] + Cc[1]) / 2], "높이 음수", { size: 22, color: "coral", anchor: cv < 0 ? "end" : "start" })}
    {math && cv < -0.05 && t > A(2) && d.word([(Cc[0] + Pp[0]) / 2, Cc[1] + 36], "왼쪽 → 음수", { size: 22, color: "teal" })}
    {d.plate(600, 110, 330, 240)}
    {d.eq(765, 170, `θ = ${Math.round(th)}°`, { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(765, 236, `sin θ = ${fmt(sv)}`, { size: 32, anchor: "middle", color: "coral", op: sOn })}
    {d.eq(765, 302, `cos θ = ${fmt(cv)}`, { size: 32, anchor: "middle", color: "teal", op: cOn })}
    {d.word([765, 410], "모든 각으로 확장", { size: 28, color: "gold", op: fin })}
    {d.word([765, 450], "360°를 넘어도 같은 규칙", { size: 22, color: "soft", op: fin })}
  </g>;
};

/* ══════════ 10 사인함수의 그래프 — 바퀴 높이가 그리는 물결 ══════════ */
const waveDraw = (math) => (t, d, A) => {
  const W = [170, 330], R = 110, G = [330, 330], ux = 290 / (2 * Math.PI);
  const tEnd = math ? A(2) - 300 : A(3) - 300, th = 4 * Math.PI * ease(t, 500, tEnd, E.lin);
  const Pp = polarR(W, R, th), gx = (a) => G[0] + a * ux, gy = (a) => W[1] - R * Math.sin(a);
  const con = ease(t, A(1), A(1) + 700), per = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900), more = ease(t, A(2), A(2) + 900);
  const nw = Math.max(2, Math.round(th * 20)), wave = Array.from({ length: nw }, (_, i) => { const b = (th * i) / (nw - 1); return [gx(b), gy(b)]; });
  const brace = (a0, a1, y) => [[gx(a0), y + 14], [gx(a0) + 10, y], [gx((a0 + a1) / 2) - 10, y], [gx((a0 + a1) / 2), y - 12], [gx((a0 + a1) / 2) + 10, y], [gx(a1) - 10, y], [gx(a1), y + 14]];
  return <g>
    {d.arrow([G[0] - 6, G[1]], [940, G[1]], { color: "line", w: 2.4, h: 13 })}{d.line([[G[0], 200], [G[0], 460]], { color: "line", w: 2.4 })}
    {[1, 2, 3, 4].map((k) => <g key={k}>{d.line([[gx(k * Math.PI), G[1] - 6], [gx(k * Math.PI), G[1] + 6]], { color: "line", w: 2 })}{d.label([gx(k * Math.PI), G[1] + 30], k === 1 ? "π" : `${k}π`, { size: 22, color: "soft" })}</g>)}
    {math ? <>{d.circle(W, R, { color: "teal", w: 3.4 })}{d.line([[W[0] - R - 20, W[1]], [W[0] + R + 20, W[1]]], { color: "soft", w: 1.6 })}</> : P.Wheel(d, W, R, { spin: -th * R2D })}
    {Array.from({ length: 17 }, (_, k) => (th >= (k * Math.PI) / 4 - 1e-6 ? <g key={k}>{d.dot([gx((k * Math.PI) / 4), gy((k * Math.PI) / 4)], { r: 6, color: "gold" })}</g> : null))}
    <g opacity={con}>{d.curve(wave, { color: math ? "coral" : "pig:red", w: math ? 4 : 5 })}</g>
    {d.line([Pp, [gx(th), gy(th)]], { color: "gold", w: 2, dash: "5 6" })}
    {math ? d.dot(Pp, { r: 10, color: "gold" }) : P.Ball(d, Pp, 30, { color: "pig:red" })}
    {d.dot([gx(th), gy(th)], { r: 8, color: "coral" })}
    {!math && d.label([935, G[1] - 40], "⋯", { size: 34, color: "soft", op: more })}
    <g opacity={per}>{d.curve(brace(0, 2 * Math.PI, 196), { color: "gold", w: 3 })}{d.label([gx(Math.PI), 160], "주기 2π", { size: 26, color: "gold" })}
      {d.curve(brace(2 * Math.PI, 4 * Math.PI, 196), { color: "gold", w: 3, op: 0.5 })}{d.label([gx(3 * Math.PI), 160], "또 2π", { size: 22, color: "gold", op: 0.7 })}</g>
    {d.word([600, 560], "2π마다 같은 모양 — 주기함수", { size: 28, color: "gold", op: per })}
  </g>;
};

/* ══════════ 11 사인법칙과 코사인법칙 — 등대 두 개로 배의 위치를 ══════════ */
const lhDraw = (math) => (t, d, A) => {
  const Aa = [200, 500], Bb = [720, 500], Cc = [530, 170];
  const base = ease(t, 200, 900), sight = ease(t, A(1), A(1) + 1200), tri = ease(t, A(2), A(2) + 900), law = ease(t, A(3), A(3) + 900);
  return <g>
    {!math && <g>{d.fillShape([[0, 500], [960, 500], [960, 640], [0, 640]], { color: "pig:ochre", k: 0.25 })}
      {[[120, 260], [300, 120], [760, 300], [860, 160], [380, 330]].map(([x, y], i) => <g key={i}>{d.curve([[x - 30, y], [x - 15, y - 7], [x, y], [x + 15, y - 7], [x + 30, y]], { color: "pig:lapis", w: 3 })}</g>)}</g>}
    {math && d.line([[40, 500], [920, 500]], { color: "soft", w: 2, dash: "4 8" })}
    <g opacity={tri}>{d.fillShape([Aa, Bb, Cc], { color: math ? "coral" : "pig:red", k: 0.18, fo: math ? 0.08 : undefined })}{d.line([Bb, Cc, Aa], { color: "coral", w: 3.4 })}</g>
    {d.line([Aa, Bb], { color: "teal", w: 4, op: base })}
    <g opacity={base}>{d.eq(460, 546, "*c* = 10 km", { size: 28, anchor: "middle", color: "teal" })}</g>
    {d.line([Aa, lerp2(Aa, Cc, sight)], { color: "gold", w: 3, dash: "10 8", op: 1 - tri })}
    {d.line([Bb, lerp2(Bb, Cc, sight)], { color: "gold", w: 3, dash: "10 8", op: 1 - tri })}
    {angMark(d, Aa, Bb, Cc, { r: 62, color: "gold", label: "45°", size: 24, op: ease(t, A(1) + 900, A(1) + 1500) })}
    {angMark(d, Bb, Cc, Aa, { r: 62, color: "gold", label: "60°", size: 24, op: ease(t, A(1) + 900, A(1) + 1500) })}
    {angMark(d, Cc, Aa, Bb, { r: 50, color: "lilac", label: "75°", size: 24, op: tri })}
    {math ? <>{d.dot(Aa, { r: 9, color: "ink" })}{d.dot(Bb, { r: 9, color: "ink" })}{d.dot(Cc, { r: 10, color: "coral" })}</>
      : <>{P.Lighthouse(d, Aa, 120, { lit: 0.5 + 0.5 * Math.sin(t / 300) })}{P.Lighthouse(d, Bb, 120, { lit: 0.5 + 0.5 * Math.sin(t / 300 + 1) })}{boat(d, [Cc[0], Cc[1] + 14], 70)}</>}
    {d.label([Aa[0] - 30, Aa[1] + 30], "A", { size: 28, color: "ink" })}{d.label([Bb[0] + 30, Bb[1] + 30], "B", { size: 28, color: "ink" })}{d.label([Cc[0] - 44, Cc[1] - 26], "C", { size: 28, color: "coral" })}
    {d.word([480, 606], "직각이 없어도 삼각형이 정해져요", { size: 26, color: "gold", op: tri * (1 - law) })}
    <g opacity={law}>{d.plate(600, 24, 340, 170)}
      {d.eq(770, 92, "{*a*/sin *A*} = {*b*/sin *B*} = {*c*/sin *C*}", { size: 26, anchor: "middle", color: "ink" })}
      {d.eq(770, 162, "*c*^{2} = *a*^{2} + *b*^{2} − 2*ab* cos *C*", { size: 22, anchor: "middle", color: "ink" })}
      {d.word([480, 606], "측량과 항해의 원리", { size: 26, color: "gold" })}</g>
  </g>;
};

/* ══════════ 12 등차수열 — 한 층씩 높아지는 블록 계단 ══════════ */
const stairDraw = (math) => (t, d, A) => {
  const s = 50, base = 540, X = (n) => 150 + (n - 1) * 118;
  const colT = (n) => (math ? 200 + (n - 1) * 400 : n <= 3 ? 200 + (n - 1) * 850 : A(1) + (n - 4) * 850);
  const plusT = math ? A(1) : A(1) + 300, plus = ease(t, plusT, plusT + 700), dd = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800), fm = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const cubes = [];
  for (let n = 1; n <= 6; n++) for (let j = 0; j < n; j++) {
    const k = ease(t, colT(n) + (j * 380) / n, colT(n) + (j * 380) / n + 300, E.drop);
    if (k <= 0) continue;
    const y = base - j * s - (1 - k) * 60, top = n > 1 && j === n - 1;
    cubes.push(<g key={`${n}-${j}`}>{math ? d.poly(rect(X(n), y - s / 2, s - 4, s - 4), { fill: top ? "gold" : "sky", fo: top ? 0.4 : 0.22, color: top ? "gold" : "line", w: 2.2 })
      : P.Cube(d, [X(n), y], s, { color: top ? "pig:yellow" : "pig:wood" })}</g>);
  }
  return <g>
    {d.line([[80, base], [880, base]], { color: "soft", w: 3 })}
    {cubes}
    {[1, 2, 3, 4, 5, 6].map((n) => <g key={n} opacity={ease(t, colT(n), colT(n) + 400)}>{d.eq(X(n), 584, `*a*_{${n}} = ${n}`, { size: 24, anchor: "middle", color: "ink" })}
      {n > 1 && d.label([X(n), base - n * s - 34], "+1", { size: 24, color: "gold", op: plus })}</g>)}
    <g opacity={dd}>{d.line([[X(1) + s / 2 - 0.5 * 118, base - 0.5 * s - 8], [X(1) + s / 2 + 5.6 * 118, base - 6.6 * s - 8]], { color: "teal", w: 2.6, dash: "8 7" })}
      {d.word([X(6) + 70, base - 6 * s - 60], "공차 *d* = 1".replace(/\*/g, ""), { size: 24, color: "teal" })}
      {d.word([480, 150], "일정한 수를 계속 더하는 규칙 — 등차수열", { size: 26, color: "soft" })}</g>
    <g opacity={fm}>{d.eq(480, 92, "*a*_{*n*} = *a* + (*n* − 1)*d*", { size: 42, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 13 등비수열 — 접을수록 곱하기 ══════════ */
const geomDraw = (math) => (t, d, A) => {
  const u = 19, base = 540, Wd = 90, X = (i) => 130 + i * 150, vals = [1, 2, 4, 8, 16];
  const colT = (i) => 200 + i * 520, g = (i) => ease(t, colT(i), colT(i) + 450);
  const rr = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800), last = A(math ? 2 : 3), fin = ease(t, last, last + 900), shoot = ease(t, last + 500, last + 1900, E.in);
  const col = (x, h, n, hi) => (math ? d.poly(rect(x, base - h / 2, Wd, Math.max(1, h)), { fill: hi ? "gold" : "sky", fo: hi ? 0.32 : 0.22, color: hi ? "gold" : "line", w: 2.2 })
    : P.PaperStack(d, [x - Wd / 2, base], Wd, Math.max(2, h), { n: Math.min(n, 32) }));
  return <g>
    {d.line([[60, base], [940, base]], { color: "soft", w: 3 })}
    {vals.map((v, i) => <g key={i} opacity={g(i) > 0 ? 1 : 0}>{col(X(i), v * u * g(i), v, false)}
      {d.label([X(i), base - v * u - 24], `${v}`, { size: 28, color: "ink", op: g(i) })}
      {d.eq(X(i), 580, `*a*_{${i + 1}}`, { size: 26, anchor: "middle", color: "soft", op: g(i) })}
      {i > 0 && <g opacity={g(i)}>{d.curve(arcPath([X(i - 1) + 24, base - vals[i - 1] * u - 54], [X(i) - 24, base - v * u - 54], 26), { color: "coral", w: 2.6 })}
        {d.label([(X(i - 1) + X(i)) / 2 - 6, base - v * u - 70], "×2", { size: 22, color: "coral" })}</g>}</g>)}
    {d.word([380, 150], "공비 *r* = 2 — 일정한 수를 계속 곱해요".replace(/\*/g, ""), { size: 26, color: "teal", op: rr })}
    <g opacity={fin}>{d.eq(380, 92, "*a*_{*n*} = *a* · *r*^{*n*−1}", { size: 42, anchor: "middle", color: "gold" })}
      {d.line(vals.concat(32).map((_, i) => [X(i), base - (i + 1) * u]), { color: "teal", w: 2.4, dash: "7 7", op: 0.7 })}
      {d.word([X(5), base - 6 * u - 22], "+1씩이면", { size: 20, color: "teal" })}</g>
    {shoot > 0 && <g>{col(X(5), 32 * u * shoot, 32, true)}{d.label([X(5), Math.max(40, base - 32 * u * shoot - 22)], "32 ↑", { size: 28, color: "gold" })}</g>}
    {d.word([X(5) - 10, 610], "폭발적 성장", { size: 24, color: "gold", op: shoot })}
  </g>;
};

/* ══════════ 14 합의 기호 ∑ — 덧셈을 한 보자기로 ══════════ */
const tokRow = (toks, y, xc, size) => { const ws = toks.map((s) => (s === "+" ? 0.7 : s === "⋯" ? 1 : s.length * 0.6) * size + 10), W = ws.reduce((a, b) => a + b, 0); let x = xc - W / 2; return toks.map((s, i) => { const c = [x + ws[i] / 2, y]; x += ws[i]; return [s, c]; }); };
const SUM_TOKS = [...tokRow(Array.from({ length: 12 }, (_, i) => [`${i + 1}`, "+"]).flat(), 170, 480, 30), ...tokRow(["⋯", "+", "97", "+", "98", "+", "99", "+", "100"], 240, 480, 30)];
const sigmaDraw = (math) => (t, d, A) => {
  const B0 = [480, math ? 400 : 470];
  const gather = (i) => ease(t, A(1) + i * 18, A(1) + 900 + i * 18), bag = ease(t, A(1), A(1) + 500), tie = ease(t, A(1) + 900, A(1) + 1900);
  const sig = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {SUM_TOKS.map(([s, c], i) => { const k = gather(i), ap = ease(t, 150 + i * 72, 400 + i * 72); if (k >= 1 || ap <= 0) return null;
      return <g key={i} opacity={ap * (1 - k)}>{d.eq(lerp(c[0], B0[0], k), lerp(c[1], B0[1] - 20, k), s, { size: lerp(30, 14, k), anchor: "middle", color: s === "+" ? "soft" : "ink" })}</g>; })}
    {d.word([480, 310], "다 쓰면 길어요", { size: 24, color: "soft", op: ease(t, 1500, 2100) * (1 - bag) })}
    {math ? <g opacity={bag}><rect x={B0[0] - 190} y={B0[1] - 110} width={380} height={190} rx={36} fill={d.col("sky")} fillOpacity={0.12} stroke={d.col("teal")} strokeWidth={3} strokeDasharray="10 8" /></g>
      : <g opacity={bag}>{P.Bundle(d, [B0[0], B0[1] + 100], 280, { tight: tie, wraps: Math.round(tie * 3) })}</g>}
    {d.eq(B0[0], math ? B0[1] + 22 : 300, "∑_{*k*=1}^{100} *k*", { size: 64, anchor: "middle", color: "gold", op: sig })}
    {math && d.eq(480, 560, "= 1 + 2 + 3 + ⋯ + 100", { size: 30, anchor: "middle", color: "ink", op: fin })}
    {d.word([480, math ? 140 : 140], "∑(시그마) — 덧셈의 묶음", { size: 32, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 15 여러 가지 수열의 합 — 망원경처럼 접히는 합 ══════════ */
const SEC = [["1", "{1/2}", 150, 170, 130], ["{1/2}", "{1/3}", 340, 170, 116], ["{1/3}", "{1/4}", 530, 170, 102], ["{1/*n*}", "{1/(*n*+1)}", 800, 210, 90]];
const teleDraw = (math) => (t, d, A) => {
  const Y = 340, ap = (i) => ease(t, 300 + i * 550, 800 + i * 550), cut = (j) => ease(t, A(1) + j * 330, A(1) + j * 330 + 300);
  const fold = ease(t, A(2), A(2) + 1500), res = ease(t, A(3), A(3) + 900);
  const xs = SEC.map(([, , x], i) => (i === 0 ? x : i === 3 ? lerp(x, 150 + 85 + 105, fold) : lerp(x, 150, fold)));
  const dotsOp = ap(3) * (1 - fold);
  // 지워지는 짝: 앞 칸의 뒤 항 · 다음 칸의 앞 항
  const slash = (c, j) => <g key={`s${j}`} opacity={cut(j) * (1 - fold)}>{d.line([[c[0] - 22, c[1] + 26], [c[0] + 22, c[1] - 28]], { color: "gold", w: 4 })}</g>;
  return <g>
    {d.eq(480, 110, "{1/1·2} + {1/2·3} + {1/3·4} + ⋯ + {1/*n*(*n*+1)}", { size: 30, anchor: "middle", color: "ink", op: ease(t, 100, 700) })}
    {d.word([480, 196], "항을 쪼개면", { size: 22, color: "soft", op: ease(t, 600, 1100) * (1 - fold) })}
    {[3, 2, 1, 0].map((i) => { const [L, Rr, , w, h] = SEC[i], x = xs[i], inner = i === 1 || i === 2, op = ap(i) * (inner ? 1 - fold : 1);
      const dead = (j) => 1 - 0.6 * cut(j) - 0.25 * fold;
      return <g key={i} opacity={op}>
        {math ? d.poly(rect(x, Y, w, h), { fill: "sky", fo: 0.14, color: "line", w: 2.4 })
          : <>{d.poly(rect(x, Y, w, h), { fill: "pig:ochre", color: "line", w: 2.4 })}{d.line([[x - w / 2 + 9, Y - h / 2 + 3], [x - w / 2 + 9, Y + h / 2 - 3]], { color: "pig:wood", w: 7 })}</>}
        <g opacity={i === 0 ? 1 : dead(2 * i - 1)}>{d.eq(x - (i === 3 ? 58 : 44), Y + 11, L, { size: 30, anchor: "middle", color: "ink" })}</g>
        {d.label([x - (i === 3 ? 18 : 6), Y], "−", { size: 30, color: "ink", op: i === 3 ? 1 - 0.6 * cut(5) * (1 - fold) : 1 })}
        <g opacity={i === 3 ? 1 : dead(2 * i)}>{d.eq(x + (i === 3 ? 44 : 40), Y + 11, Rr, { size: 30, anchor: "middle", color: i === 3 ? "coral" : "ink" })}</g>
      </g>; })}
    {[245, 435].map((x, i) => <g key={i} opacity={ap(i + 1) * (1 - fold)}>{d.label([x, Y], "+", { size: 30, color: "soft" })}</g>)}
    <g opacity={dotsOp}>{d.label([630, Y], "+", { size: 30, color: "soft" })}{d.label([668, Y], "⋯", { size: 30, color: "ink", op: 1 - 0.6 * cut(5) })}{d.label([700, Y], "+", { size: 30, color: "soft" })}</g>
    {[[xs[0] + 40, Y], [xs[1] - 44, Y], [xs[1] + 40, Y], [xs[2] - 44, Y], [xs[2] + 40, Y], [xs[3] - 58, Y]].map((c, j) => slash(c, j))}
    {d.word([480, 470], "이웃끼리 부호가 반대 — 서로 지워져요", { size: 24, color: "gold", op: ease(t, A(1), A(1) + 600) * (1 - fold) })}
    {d.word([480, 470], "망원경처럼 접혀요", { size: 24, color: "soft", op: fold * (1 - res) })}
    <g opacity={res}>{d.eq(480, 540, "= 1 − {1/(*n*+1)}", { size: 50, anchor: "middle", color: "gold" })}{d.word([480, 604], "양 끝만 남아요", { size: 26, color: "soft" })}</g>
  </g>;
};

/* ══════════ 16 수열의 귀납적 정의 — 앞 칸을 보고 다음 칸을 ══════════ */
const recurDraw = (math) => (t, d, A) => {
  const s = 24, base = 520, X = (i) => 170 + i * 170, vals = [1, 4, 7, 10];
  const T = math ? [200, A(1), A(1) + 900, A(1) + 1800] : [200, A(1), A(2), A(3)];
  const built = (i) => t >= T[i] + 900, cur = [0, 1, 2, 3].filter(built).length - 1;
  const topY = (i) => base - vals[i] * s - (math ? 0 : s * 0.25);
  const blocks = [];
  vals.forEach((v, i) => { const prev = i ? vals[i - 1] : 0;
    for (let j = 0; j < v; j++) {
      const nw = i > 0 && j >= prev, k = nw ? ease(t, T[i] + 300 + (j - prev) * 160, T[i] + 560 + (j - prev) * 160, E.drop) : ease(t, T[i], T[i] + 300);
      if (k <= 0) continue;
      const y = base - j * s - (nw ? (1 - k) * 50 : 0);
      blocks.push(<g key={`${i}-${j}`} opacity={nw ? 1 : k}>{math ? d.poly(rect(X(i), y - s / 2, s - 3, s - 3), { fill: nw ? "gold" : "sky", fo: nw ? 0.45 : 0.25, color: nw ? "gold" : "line", w: 1.8 })
        : P.Cube(d, [X(i), y], s, { color: nw ? "pig:yellow" : "pig:wood" })}</g>);
    } });
  // 아이 — 다 쌓인 칸 꼭대기로 깡충
  const hopK = cur >= 1 ? ease(t, T[cur] + 900, T[cur] + 1400) : 1;
  const from = [X(Math.max(0, cur - 1)), topY(Math.max(0, cur - 1))], to = [X(Math.max(0, cur)), topY(Math.max(0, cur))];
  const kp = cur >= 0 ? [lerp(from[0], to[0], hopK), lerp(from[1], to[1], hopK) - 60 * Math.sin(Math.PI * hopK)] : null;
  const rule = ease(t, A(math ? 2 : 3) + (math ? 0 : 900), A(math ? 2 : 3) + (math ? 900 : 1800));
  return <g>
    {d.line([[80, base], [900, base]], { color: "soft", w: 3 })}
    {blocks}
    {vals.map((v, i) => <g key={i} opacity={ease(t, T[i], T[i] + 400)}>{d.eq(X(i), 566, `*a*_{${i + 1}} = ${v}`, { size: 26, anchor: "middle", color: i === cur ? "gold" : "ink" })}
      {i > 0 && d.label([X(i) + 44, base - (vals[i - 1] + 1.5) * s], "+3", { size: 24, color: "gold", op: ease(t, T[i] + 300, T[i] + 700) })}</g>)}
    {d.label([X(4) - 20, base - 60], "⋯", { size: 34, color: "soft", op: ease(t, T[3] + 900, T[3] + 1300) })}
    {!math && kp && P.Kid(d, kp, 76, { color: "pig:lapis", arms: hopK < 1 ? "up" : null })}
    {math && cur >= 0 && d.dot([to[0], to[1] - 14], { r: 9, color: "coral" })}
    <g opacity={rule}>{d.plate(260, 60, 440, 120)}{d.eq(480, 112, "*a*_{1} = 1,  *a*_{*n*+1} = *a*_{*n*} + 3", { size: 32, anchor: "middle", color: "gold" })}
      {d.word([480, 158], "앞 항에서 다음 항을 — 점화식", { size: 22, color: "soft" })}</g>
  </g>;
};

/* ══════════ 17 수학적 귀납법 — 도미노 논법 ══════════ */
const LAB17 = ["1", "2", "3", "4", "5", "⋯", "*k*", "*k*+1", "⋯"];
const dominoDraw = (math) => (t, d, A) => {
  const base = 460, w = 24, h = 120, X = (i) => 130 + i * 82, N = LAB17.length;
  const lean0 = Math.asin((82 - w) / h) * R2D, restA = Math.acos(w / 82) * R2D;
  const push = ease(t, A(1) + 300, A(1) + 900), ii = ease(t, A(2), A(2) + 800);
  const casc = (i) => ease(t, A(3) + 200 + i * 230, A(3) + 560 + i * 230);
  const raw = Array.from({ length: N }, (_, i) => (i === 0 ? lean0 * push + (restA - lean0) * casc(0) : (i === N - 1 ? 90 : restA) * casc(i)));
  const ang = raw.slice();
  for (let i = N - 2; i >= 0; i--) ang[i] = Math.min(raw[i], ang[i + 1] + lean0);
  const dom = (i) => { const a = ang[i] / R2D, pv = [X(i) + w / 2, base], ca = Math.cos(a), sa = Math.sin(a);
    const pts = [[-w, 0], [0, 0], [0, -h], [-w, -h]].map(([dx, dy]) => [pv[0] + dx * ca - dy * sa, pv[1] + dx * sa + dy * ca]);
    const hi = ii > 0 && (i === 6 || i === 7);
    return <g key={i} opacity={ease(t, 150 + i * 200, 450 + i * 200)}>{d.poly(pts, { fill: hi ? (math ? "gold" : "pig:yellow") : math ? "sky" : "pig:paper", fo: math ? (hi ? 0.4 : 0.2) : undefined, k: 0.8, color: "line", w: 2.4 })}
      {!math && d.line([lerp2(pts[0], pts[3], 0.5), lerp2(pts[1], pts[2], 0.5)], { color: "line", w: 1.6, op: 0.6 })}</g>; };
  return <g>
    {d.line([[60, base], [900, base]], { color: "soft", w: 3 })}
    {Array.from({ length: N }, (_, j) => dom(N - 1 - j))}
    {LAB17.map((s, i) => <g key={i} opacity={ease(t, 150 + i * 200, 450 + i * 200)}>{d.eq(X(i), base + 40, s, { size: 24, anchor: "middle", color: i === 6 || i === 7 ? "gold" : "ink" })}</g>)}
    <g opacity={ease(t, A(1), A(1) + 400) * (1 - ease(t, A(2), A(2) + 500))}>{d.arrow([X(0) - 96, base - 150], [X(0) - w / 2 - 8, base - 108], { color: "coral", w: 3.4, h: 15 })}
      {d.word([X(0) - 64, base - 176], "(i) 첫 도미노", { size: 22, color: "coral" })}</g>
    <g opacity={ii}>{d.curve(arcPath([X(6), base - h - 20], [X(7), base - h - 20], 40), { color: "gold", w: 3 })}
      {d.eq((X(6) + X(7)) / 2, base - h - 80, math ? "*P*(*k*) ⇒ *P*(*k*+1)" : "*k* 가 넘어지면 *k*+1 도", { size: 24, anchor: "middle", color: "gold" })}
      {d.word([(X(6) + X(7)) / 2, base - h - 120], "(ii)", { size: 24, color: "gold" })}</g>
    {d.arrow([X(N - 1) + 40, base - 30], [X(N - 1) + 110, base - 30], { color: "soft", w: 2.6, h: 13, op: ease(t, 1800, 2300) })}
    {d.word([480, 580], math ? "전부 쓰러져요 — 수학적 귀납법" : "전부 쓰러져요 — 모든 자연수 n에서 성립", { size: 28, color: "gold", op: ease(t, A(3) + 1800, A(3) + 2600) })}
  </g>;
};

const S = scene2, C = capList;
export const SCENES = {
  "h2-1-01:u": S("접기의 반대는 펴기", C("접을 때마다 ×2였으니 | 펼 때마다 ÷2 | 0번 접으면 1장 — 2⁰ = 1 | 거꾸로 더 펴면 반 장 — 2⁻¹ = 1/2"), C("접을 때마다 ×2였으니 펼 때마다 ÷2 | 0번 접으면 1장 — 2⁰ = 1 | 거꾸로 더 펴면 2⁻¹ = 1/2 | 지수가 0, 음수로 확장"), unfoldDraw, { mt: "지수의 확장 — 0과 음수" }),
  "h2-1-02:l": S("몇 번 접었나 — 로그", C("128겹 종이 — 몇 번 접은 걸까? | 2를 몇 번 곱해야 128이 되지? | 7번 — 그 '몇 번'을 읽는 기호가 로그 | log₂128 = 7 — 같은 사실의 반대 방향 읽기"), C("128겹 — 몇 번 접은 걸까 | 2를 7번 | 그 '몇 번'을 읽는 기호가 로그 | 지수와 로그는 같은 사실의 두 방향"), logDraw, { mt: "로그의 뜻" }),
  "h2-1-03:d": S("동전이 지폐가 되는 횟수", C("동전 1개 | 10배 하면 지폐 10 | 또 10배면 100 — 10배를 두 번 | 10배 한 횟수가 자릿수 — 상용로그 log"), C("동전 1, 지폐 10, 100… | 10배를 몇 번 했나 | log 1000 = 3 | 밑이 10이면 밑을 생략 — 상용로그"), decDraw, { mt: "상용로그" }),
  "h2-1-04:g": S("구를수록 불어나는 눈덩이", C("구르는 눈덩이 — 한 바퀴마다 같은 배율로 | ×1.5, ×1.5, ×1.5… 폭발적 증가 (a > 1) | 배율이 1보다 작으면? | 녹아 사라지듯 감소 (0 < a < 1)"), C("한 바퀴마다 같은 배율로 | 배율이 1보다 크면 폭발적 증가 | 배율이 1보다 작으면 녹아 사라지듯 | 둘 다 (0, 1)을 지나요"), expDraw, { mt: "지수함수의 그래프" }),
  "h2-1-05:m": S("거울에 비친 지수함수", C("지수함수 y = aˣ — 눈덩이가 커지는 곡선 | y = x 거울에 비추면 | 로그함수 y = logₐx — 역함수 | 성질을 전부 뒤집어 물려받아요"), C("y = x 거울 | 지수함수 y = 2ˣ | 거울에 비추면 로그함수 | 역함수라 정의역·치역이 맞바뀌어요"), mirrorDraw, { mt: "로그함수 — 지수함수의 역함수" }),
  "h2-1-06:c": S("같은 단위로 맞추고 비교", C("2ˣ⁺¹ = 16 — 지폐와 동전이 섞인 것처럼 | 16을 2⁴로, 같은 단위(밑)로 바꾸면 | 지수끼리 비교 — x + 1 = 4 | x = 3 — 밑 통일이 첫수"), C("지폐와 동전이 섞인 것처럼 | 16을 2⁴로 바꾸면 | 지수끼리 비교 | x = 3"), expEqDraw, { mt: "지수방정식 — 밑 통일" }),
  "h2-1-07:g": S("진수 조건 검문소", C("log₂(x − 1) = 3 — 풀기 전에 검문소 | 진수 조건: x − 1 > 0 | x = 0은 못 넘어요 — 탈락 | x = 9는 통과 — 조건과 교집합"), C("풀기 전에 검문소 | 진수 조건 x − 1 > 0 | 막대를 못 넘는 값은 탈락 | 2³ = x − 1 → x = 9, 통과"), gateDraw, { mt: "로그방정식 — 진수 조건" }),
  "h2-1-08:r": S("바퀴에 감은 밧줄 — 라디안", C("반지름 길이의 밧줄을 | 바퀴 테두리에 감으면 | 벌어진 각이 1라디안 ≈ 57.3° | π 라디안 = 180° — 한 바퀴를 넘어 계속 돌아요"), C("반지름 길이의 밧줄을 | 테두리에 감으면 | 벌어진 각이 1라디안 | π 라디안 = 180° | 바퀴는 계속 돌아요 — 일반각"), radDraw, { mt: "호도법과 일반각", ta: 4600 }),
  "h2-1-09:w": S("바퀴 위 한 점의 높이", C("바퀴 위의 한 점 | 점의 높이가 sin, 옆 위치가 cos | 반 바퀴를 넘으면 높이가 음수 — 자연스럽게 | 모든 각으로 확장된 삼각함수"), C("바퀴(단위원) 위의 한 점 | 점의 높이가 sin θ | 옆 위치가 cos θ — 왼쪽이면 음수 | 모든 각으로 확장된 삼각함수"), trigDraw, { mt: "삼각함수의 정의" }),
  "h2-1-10:v": S("바퀴 높이가 그리는 물결", C("바퀴가 돌 때 점의 높이를 | 시간 순으로 찍어 이으면 | 끝없이 반복되는 물결 | 주기함수 — 주기 2π"), C("바퀴가 돌 때 점의 높이를 시간 순으로 | 찍어 이으면 물결 | 2π마다 반복 — 주기함수"), waveDraw, { mt: "사인함수의 그래프 — 주기" }),
  "h2-1-11:n": S("등대 두 개로 배의 위치를", C("등대 두 개 사이의 거리를 알아요 | 각 등대에서 배를 본 각을 재면 | 직각이 없어도 삼각형이 정해져요 | 사인법칙·코사인법칙 — 측량과 항해의 원리"), C("등대 두 개 사이 거리를 알아요 | 각 등대에서 배를 본 각을 재면 | 직각이 없어도 삼각형이 정해져요 | 사인법칙·코사인법칙 — 측량과 항해"), lhDraw, { mt: "사인법칙과 코사인법칙" }),
  "h2-1-12:s": S("한 층씩 높아지는 블록 계단", C("블록 계단 — 옆 칸마다 하나씩 더 | 1, 2, 3, 4 … 일정한 수를 계속 더하는 규칙 | 등차수열 — 공차 d | aₙ = a + (n−1)d"), C("옆 칸마다 블록 하나씩 더 | 일정한 수를 계속 더하는 규칙 — 등차수열 | aₙ = a + (n−1)d"), stairDraw, { mt: "등차수열" }),
  "h2-1-13:f": S("접을수록 곱하기", C("종이를 접을 때마다 두께 ×2 | 1, 2, 4, 8 — 일정한 수를 계속 곱하는 규칙 | 등비수열 — 공비 r | aₙ = a·rⁿ⁻¹ — 폭발적 성장"), C("접을 때마다 두께 ×2 | 일정한 수를 계속 곱하는 규칙 | 등비수열 — 폭발적 성장"), geomDraw, { mt: "등비수열" }),
  "h2-1-14:b": S("덧셈을 한 보자기로", C("1부터 100까지 다 쓰면 길어요 | 한 보자기에 싸서 묶으면 | 기호 하나 — ∑ₖ₌₁¹⁰⁰ k | ∑(시그마)는 덧셈의 묶음"), C("1부터 100까지 다 쓰면 길어요 | 한 보자기에 싸서 | ∑ 기호 하나 | 시그마 = 덧셈의 묶음"), sigmaDraw, { mt: "합의 기호 ∑" }),
  "h2-1-15:t": S("망원경처럼 접히는 합", C("항을 쪼개면 (1−½) + (½−⅓) + (⅓−¼) + ⋯ | 가운데가 서로 지워져요 | 망원경처럼 접히고 | 양 끝만 남아요 — 1 − 1/(n+1)"), C("항을 쪼개면 | 이웃끼리 부호가 반대 | 망원경처럼 접히고 | 양 끝만 남아요"), teleDraw, { mt: "여러 가지 수열의 합 — 소거" }),
  "h2-1-16:k": S("앞 칸을 보고 다음 칸을", C("첫 칸은 1 — a₁ = 1 | 앞 칸에 3을 더해 다음 칸 — 4 | 또 3을 더해 — 7 | 앞 항에서 다음 항을 만드는 규칙 — 점화식"), C("첫 칸은 1 | 앞 칸에 3을 더해 다음 칸 | 앞 항에서 다음 항을 만드는 규칙 — 점화식"), recurDraw, { mt: "수열의 귀납적 정의 — 점화식" }),
  "h2-1-17:d": S("도미노 논법", C("도미노를 세워요 | (i) 첫 도미노를 쓰러뜨리고 | (ii) 하나가 넘어지면 다음도 넘어짐을 보이면 | 전부 쓰러져요 — 모든 자연수 n에서 성립"), C("도미노를 세워요 | 첫 도미노를 쓰러뜨리고 | 하나가 넘어지면 다음도 넘어짐을 보이면 | 전부 쓰러져요 — 수학적 귀납법"), dominoDraw, { mt: "수학적 귀납법" }),
};
