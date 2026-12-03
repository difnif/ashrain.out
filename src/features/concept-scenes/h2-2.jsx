// ashrain.out — 고2-2(미적분Ⅰ) 개념 장면(움직이는 그림) — 함수의 극한과 연속 · 미분 · 적분
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형체는 예전 이미지 슬롯(public/slots.json — 걷는 아이 · 작은 집 · 자물쇠 · 열쇠 · 붓펜 · 둥근 언덕 · 속도계 · 착즙기 ·
// 넓은 사발 · 눈금 없는 자 · 버스 · 못 · 깃발 · 유리병 · 수도꼭지 · 정사각 타일)을 따른다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, check, cross, tv, scene2, capList, polarS } from "./parts";

const rect = (x, y, w, h) => [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]];
const box = (d, c, w, h, s, o = {}) => <g opacity={o.op ?? 1}>{d.poly(rect(c[0], c[1], w, h), { fill: o.fill || (d.art ? "pig:lapis" : "sky"), fo: d.art ? undefined : (o.fo ?? 0.16), k: 0.45, color: o.color || "line", w: o.lw || 2.6 })}{s != null && d.eq(c[0], c[1] + (o.size || 34) * 0.34, s, { size: o.size || 34, anchor: "middle", color: o.tc || "ink" })}</g>;
const arcPath = (a, b, lift, n = 16) => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift]; return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * m[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * m[1] + k * k * b[1]]; }); };
const sample = (f, a, b, Q, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return Q(x, f(x)); });
const axes2 = (d, O, x1, y0, y1, o = {}) => <g opacity={o.op ?? 1}>{d.arrow([O[0] - 14, O[1]], [x1, O[1]], { color: "line", w: 2.4, h: 13 })}{d.arrow([O[0], y0], [O[0], y1], { color: "line", w: 2.4, h: 13 })}
  {o.xn && d.eq(x1 - 4, O[1] + 34, o.xn, { size: 24, anchor: "end", color: "soft" })}{o.yn && d.eq(O[0] + 14, y1 + 10, o.yn, { size: 24, anchor: "start", color: "soft" })}</g>;
// 속도계 — c 가운데, R 반지름, v 바늘 값, vmax 눈금 끝
const gauge = (d, c, R, v, vmax, o = {}) => {
  const ang = (val) => 210 - 240 * clamp(val / vmax), step = o.step || vmax / 6, n = Math.round(vmax / step);
  return <g opacity={o.op ?? 1}>
    {d.circle(c, R + 12, { fill: d.art ? "pig:dark" : "pig:white", fo: d.art ? undefined : 0.7, k: 0.55, color: "line", w: 2.4 })}
    {d.arc(c, R, -30, 210, { color: "line", w: 3 })}
    {Array.from({ length: n + 1 }, (_, i) => { const a = ang(i * step); return <g key={i}>{d.line([polarS(c, R - 14, a), polarS(c, R, a)], { color: "line", w: 2.4 })}{d.label(polarS(c, R - 34, a), `${Math.round(i * step)}`, { size: Math.round(R * 0.15), color: "soft" })}</g>; })}
    {d.line([c, polarS(c, R - 22, ang(v))], { color: o.color || "coral", w: 5 })}{d.dot(c, { r: 8, color: "line" })}
    {o.label && d.word([c[0], c[1] + R * 0.48], o.label, { size: Math.round(R * 0.16), color: "soft" })}
  </g>;
};
// 언덕 — 그림판은 풀빛으로 칠한 둥근 언덕, 수식판은 곡선
const hillShape = (d, pts, base, math, o = {}) => (math ? d.curve(pts, { color: o.color || "teal", w: 4.2, op: o.op ?? 1 })
  : <g opacity={o.op ?? 1}>{d.fillShape([[pts[0][0], base], ...pts, [pts[pts.length - 1][0], base]], { color: "pig:green", k: 0.32 })}{d.curve(pts, { color: "pig:green", w: 6 })}</g>);

/* ══════════ 01 함수의 극한 — 집에 한없이 가까워지기 ══════════ */
const STOPS = [0, 4, 6, 7, 7.5, 7.75, 7.875, 7.9375, 7.96875];
const limDraw = (math) => (t, d, A) => {
  const px = (v) => 100 + v * 90, Y = 470, ix = (v) => 540 + (v - 7) * 340, IY = 196;
  const ST = math ? [0, 400, 1300, 2200, A(1), A(1) + 700, A(1) + 1300, A(1) + 1800, A(1) + 2300] : [0, 400, 1500, A(1) + 100, A(1) + 900, A(1) + 1500, A(1) + 2000, A(1) + 2400, A(2) + 400];
  let pos = 0, moving = false;
  for (let i = 1; i < STOPS.length; i++) { const k = ease(t, ST[i], ST[i] + 550); if (k > 0) { pos = lerp(STOPS[i - 1], STOPS[i], k); moving = k < 1; } }
  const reached = STOPS.filter((_, i) => i > 0 && t >= ST[i] + 550);
  const zoom = ease(t, A(1), A(1) + 700), goal = ease(t, A(math ? 2 : 2), A(math ? 2 : 2) + 800), lim = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const nl = d.numberLine({ x0: px(0), x1: px(9), y: Y, from: 0, to: 9, size: 22 });
  return <g>
    {nl.node}
    {!math && P.House(d, [px(8) + 4, Y - 4], 96, { lit: goal })}
    {math && <g>{d.circle([px(8), Y], 15, { color: "gold", w: 3 })}</g>}
    {reached.map((v, i) => <g key={i}>{d.dot([px(v), Y], { r: 6, color: "gold" })}</g>)}
    {d.line([[px(pos), Y - 110], [px(8), Y - 110]], { color: "coral", w: 2.4, dash: "6 6", op: pos < 7.99 ? 1 : 0 })}
    {d.word([(px(pos) + px(8)) / 2, Y - 128], "남은 거리", { size: 20, color: "coral", op: pos > 0.5 && pos < 7.2 ? 1 : 0 })}
    {math ? d.dot([px(pos), Y - 34], { r: 10, color: "coral" }) : P.Kid(d, [px(pos) - 18, Y - 4], 92, { color: "pig:red", walk: moving ? (t / 260) % 1 : null })}
    <g opacity={zoom}>
      <circle cx={px(7.5)} cy={Y} r={58} fill="none" stroke={d.col("gold")} strokeWidth={2.4} />
      {d.line([[px(7.5) - 40, Y - 42], [ix(7) - 30, IY + 64]], { color: "gold", w: 1.4, op: 0.6 })}{d.line([[px(7.5) + 40, Y - 42], [ix(8) + 30, IY + 64]], { color: "gold", w: 1.4, op: 0.6 })}
      {d.plate(500, 104, 420, 160)}
      {d.word([560, 132], "7 ~ 8 확대", { size: 20, color: "soft" })}
      {d.line([[ix(7) - 10, IY], [ix(8) + 10, IY]], { color: "line", w: 2.4 })}
      {[7, 7.5, 8].map((v) => <g key={v}>{d.line([[ix(v), IY - 8], [ix(v), IY + 8]], { color: "line", w: 2 })}{d.label([ix(v), IY + 32], `${v}`, { size: 20, color: v === 8 ? "gold" : "soft" })}</g>)}
      {reached.filter((v) => v >= 7).map((v, i) => <g key={i}>{d.dot([ix(v), IY], { r: 6, color: "gold" })}</g>)}
      {pos >= 7 && d.dot([ix(pos), IY - 22], { r: 8, color: "coral" })}
      {d.word([780, 132], "절반, 또 절반…", { size: 20, color: "gold" })}
    </g>
    <g opacity={goal}>{d.circle([px(8), Y], 26, { color: "gold", w: 3.4 })}{d.word([px(8), Y + 64], "목적지 8", { size: 24, color: "gold" })}</g>
    {d.eq(250, 160, "lim_{*n*→∞} *x*_{*n*} = 8", { size: 40, anchor: "middle", color: "gold", op: lim })}
    {d.word([250, 210], "닿지 않아도 다가가는 값 — 극한값", { size: 22, color: "soft", op: lim })}
  </g>;
};

/* ══════════ 02 0/0 꼴의 극한 — 0/0을 여는 세 열쇠 ══════════ */
const KEYS = ["인수분해", "유리화", "최고차항"];
const keyDraw = (math) => (t, d, A) => {
  const zero = ease(t, 400, 1200), keys = ease(t, A(1), A(1) + 900), go = ease(t, A(2), A(2) + 1000), open = ease(t, A(2) + 1000, A(2) + 1600), fin = ease(t, A(3), A(3) + 900);
  if (math) return <g>
    {d.eq(480, 104, "lim_{*x*→1} {*x*^{2} − 1/*x* − 1}", { size: 44, anchor: "middle", color: "ink" })}
    <g opacity={zero}>{d.eq(480, 198, "*x* = 1 을 넣으면 {1 − 1/1 − 1} = {0/0}", { size: 32, anchor: "middle", color: "coral" })}</g>
    <g opacity={keys * (1 - 0.5 * go)}>{d.plate(330, 236, 300, 64)}{d.word([480, 276], "부정형 — 막혔어요", { size: 26, color: "coral" })}</g>
    <g opacity={go}>{d.eq(480, 360, "= lim_{*x*→1} {‹(*x* − 1)›(*x* + 1)/‹*x* − 1›}", { size: 34, anchor: "middle", color: "ink" })}
      {d.eq(480, 452, "= lim_{*x*→1} (*x* + 1) = 2", { size: 36, anchor: "middle", color: "gold", op: open })}</g>
    <g opacity={fin}>{KEYS.map((k, i) => <g key={k}>{d.poly(rect(220 + i * 260, 560, 200, 56), { fill: i === 0 ? "gold" : "sky", fo: i === 0 ? 0.3 : 0.14, color: i === 0 ? "gold" : "line", w: 2.4 })}{d.word([220 + i * 260, 570], k, { size: 26, color: i === 0 ? "gold" : "ink" })}</g>)}
      {d.word([480, 612], "열쇠는 셋", { size: 20, color: "soft" })}</g>
  </g>;
  const L = [480, 470], hole = [480, 430], kx = (i) => 200 + i * 280;
  const k0 = lerp2([kx(0) - 60, 590], [hole[0] - 128, hole[1]], go);
  return <g>
    {d.eq(400, 100, "lim_{*x*→1} {*x*^{2} − 1/*x* − 1}", { size: 42, anchor: "middle", color: "ink" })}
    {d.eq(640, 100, "= {0/0} ?", { size: 38, anchor: "start", color: "coral", op: zero * (1 - open) })}
    {d.eq(640, 100, "= 2", { size: 40, anchor: "start", color: "gold", op: open })}
    {P.Lock(d, L, 190, { open, label: open > 0.5 ? "" : "0/0" })}
    <g opacity={open}>{d.eq(480, 200, "{(*x* − 1)(*x* + 1)/*x* − 1} = *x* + 1", { size: 30, anchor: "middle", color: "gold" })}{d.word([480, 244], "약분하면 열려요", { size: 22, color: "soft" })}</g>
    {KEYS.map((k, i) => { const at = i === 0 ? k0 : [kx(i) - 60, 590], glow = fin;
      return <g key={k} opacity={keys}>{P.Key(d, at, 120, { rot: i === 0 ? -go * 18 : 0, color: i === 0 ? "pig:yellow" : "pig:metal" })}
        <g opacity={i === 0 ? 1 - go : 1}>{d.word([kx(i), 548], k, { size: 24, color: i === 0 ? "gold" : "ink" })}</g>
        {glow > 0 && i > 0 && <circle cx={kx(i)} cy={590} r={72} fill="none" stroke={d.col("gold")} strokeWidth={2.4} opacity={glow} />}</g>; })}
    {d.word([770, 420], "부정형은 셋 중 하나로", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 03 함수의 연속 — 펜을 떼지 않고 ══════════ */
const penDraw = (math) => (t, d, A) => {
  const O = [110, 540], ux = 85, uy = 60, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy];
  const f1 = (x) => 1 + 0.5 * x, f2 = (x) => 4.2 + 0.15 * (x - 4);
  const p1 = ease(t, 300, 2500, E.lin), lift = ease(t, A(1), A(1) + 700), p2 = ease(t, A(1) + 800, A(1) + 2500, E.lin);
  const brk = ease(t, A(2), A(2) + 800), chk = ease(t, A(math ? 2 : 3) + (math ? 900 : 0), A(math ? 2 : 3) + (math ? 1700 : 900));
  const x1 = 4 * p1, x2 = 4 + 4 * p2;
  const tip = p2 > 0 ? Q(x2, f2(x2)) : lift > 0 ? lerp2(Q(4, f1(4)), Q(4, f2(4)), lift) : Q(x1, f1(x1));
  const lifted = lift > 0 && lift < 1 && p2 === 0 ? 1 : 0;
  const ink = (pts) => (math ? d.curve(pts, { color: "teal", w: 4.4 }) : d.curve(pts, { color: "pig:white", w: 6 }));
  return <g>
    {axes2(d, O, 860, O[1] + 14, 96, { xn: "*x*", yn: "*y*" })}
    {x1 > 0.02 && ink(sample(f1, 0, x1, Q, 30))}
    {p2 > 0 && ink(sample(f2, 4, x2, Q, 30))}
    {d.line([Q(4, 0), Q(4, 0.01)], { color: "line", w: 2 })}{d.eq(Q(4, 0)[0], O[1] + 34, "*a*", { size: 24, anchor: "middle", color: "soft" })}
    <g opacity={ease(t, 1400, 2000) * (1 - brk)}>{check(d, [Q(2, 2.6)[0], Q(2, 2.6)[1]], 34, { color: "teal" })}{d.word([Q(2, 3.2)[0], Q(2, 3.2)[1]], "연속", { size: 24, color: "teal" })}</g>
    {lifted > 0 && d.line([Q(4, f1(4)), tip], { color: "soft", w: 2, dash: "4 6" })}
    <g opacity={brk}>
      {d.line([Q(4, f1(4)), Q(4, f2(4))], { color: "coral", w: 2.4, dash: "6 6" })}
      <circle cx={Q(4, f1(4))[0]} cy={Q(4, f1(4))[1]} r={9} fill={d.col(d.art ? "paper" : "paper")} stroke={d.col(math ? "teal" : "pig:white")} strokeWidth={3} />
      {d.dot(Q(4, f2(4)), { r: 9, color: math ? "teal" : "ink" })}
      {cross(d, [Q(4, 3.6)[0] - 46, Q(4, 3.6)[1]], 30, { color: "coral" })}{d.word([Q(4, 3.6)[0] - 46, Q(4, 3.6)[1] + 46], "끊김", { size: 24, color: "coral" })}
    </g>
    {!math && P.BrushPen(d, [tip[0], tip[1] - lifted * 10], 130, { rot: 0 })}
    {math && d.dot(tip, { r: 7, color: "coral" })}
    <g opacity={chk}>{d.plate(560, 30, 380, 214)}
      {[["① *f*(*a*)가 있다", true], ["② 극한값이 있다", false], ["③ 함숫값 = 극한값", false]].map(([s, ok], i) => <g key={i}>
        {d.eq(600, 82 + i * 52, s, { size: 24, anchor: "start", color: "ink" })}
        {ok ? check(d, [900, 74 + i * 52], 26, { color: "teal" }) : cross(d, [900, 74 + i * 52], 22, { color: "coral" })}</g>)}
      {d.word([750, 226], "왼쪽에서 3, 오른쪽에서 4.2 — 극한이 없어요", { size: 18, color: "coral" })}</g>
  </g>;
};

/* ══════════ 04 사잇값 정리 — 산을 넘으면 중간 높이를 지난다 ══════════ */
const ivtDraw = (math) => (t, d, A) => {
  const O = [110, 560], ux = 105, uy = 72, K = 2.1;
  const sh = K * ease(t, A(3), A(3) + 1300), Q = (x, y) => [O[0] + x * ux, O[1] - (y - sh) * uy];
  const f = (x) => 0.6 + 0.75 * (x - 1) + 0.9 * Math.sin(1.7 * (x - 1));
  const xs = Array.from({ length: 241 }, (_, i) => 1 + (6 * i) / 240), roots = [];
  for (let i = 0; i < 240; i++) { const a = f(xs[i]) - K, b = f(xs[i + 1]) - K; if (a * b <= 0 && a !== b) roots.push(xs[i] + ((xs[i + 1] - xs[i]) * a) / (a - b)); }
  const kOn = ease(t, A(1), A(1) + 700), xk = 1 + 6 * ease(t, 400, A(2) + 1400, E.lin), walking = t > 400 && t < A(2) + 1400;
  const pts = sample(f, 1, 7, Q, 90), ground = O[1] - (0 - sh) * uy;
  return <g>
    {axes2(d, [O[0], Math.min(ground, 600)], 900, 620, 96, { xn: "*x*", yn: "*y*" })}
    {hillShape(d, pts, Math.min(ground, 640), math)}
    <g opacity={kOn}>{d.line([[O[0], Q(0, K)[1]], [880, Q(0, K)[1]]], { color: sh > 0.01 ? "gold" : "teal", w: 2.6, dash: "8 7" })}
      {d.eq(890, Q(0, K)[1] - 12, sh > K - 0.01 ? "*y* = 0" : "*y* = *k*", { size: 24, anchor: "end", color: sh > 0.01 ? "gold" : "teal" })}</g>
    {[[1, "*a*"], [7, "*b*"]].map(([x, s]) => <g key={s}>{d.line([Q(x, f(x)), [Q(x, 0)[0], Math.min(ground, 600)]], { color: "soft", w: 1.8, dash: "4 6" })}{d.dot(Q(x, f(x)), { r: 8, color: "ink" })}
      {d.eq(Q(x, 0)[0], Math.min(ground, 600) + 30, s, { size: 24, anchor: "middle", color: "soft" })}</g>)}
    {roots.map((r, i) => { const on = xk >= r ? ease(t, 0, 1) : 0; return <g key={i} opacity={on}>{d.dot(Q(r, f(r)), { r: 10, color: "gold" })}
      {d.line([Q(r, f(r)), [Q(r, 0)[0], Math.min(ground, 600)]], { color: "gold", w: 2, dash: "4 6" })}{d.eq(Q(r, 0)[0], Math.min(ground, 600) + 30, `*c*_{${i + 1}}`, { size: 22, anchor: "middle", color: "gold" })}</g>; })}
    {math ? d.dot(Q(xk, f(xk)), { r: 9, color: "coral" }) : P.Kid(d, Q(xk, f(xk)), 70, { color: "pig:red", walk: walking ? (t / 260) % 1 : null })}
    {d.word([480, 90], sh > 0.01 ? "양 끝 부호가 반대면 *f*(*c*) = 0 인 근".replace(/\*/g, "") : "끊기지 않은 길 — 중간 높이 k를 반드시 지나요", { size: 26, color: "gold", op: ease(t, A(math ? 2 : 1), A(math ? 2 : 1) + 800) })}
    {d.eq(480, 140, sh > 0.01 ? "*f*(*a*) < 0 < *f*(*b*) → *f*(*c*) = 0" : "*f*(*c*) = *k* 인 *c*가 있어요", { size: 28, anchor: "middle", color: "ink", op: ease(t, A(2), A(2) + 800) })}
  </g>;
};

/* ══════════ 05 미분계수 — 바로 그 순간의 속도계 바늘 ══════════ */
const instDraw = (math) => (t, d, A) => {
  const O = [110, 560], ux = 140, uy = 2.6, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], s = (x) => 15 * x * x;
  const h = tv(t, [[0, 2], [A(2), 2], [A(2) + 2300, 0]]), m = 30 + 15 * h;
  const P1 = Q(1, s(1)), P2 = Q(1 + h, s(1 + h)), tan = h < 0.05;
  const lineAt = (x) => Q(x, s(1) + m * (x - 1)), qn = ease(t, A(1), A(1) + 700), fin = ease(t, A(3), A(3) + 900);
  const x0 = Math.max(-0.1, 1 - 15 / m), x1 = Math.min(3.25, 1 + 125 / m);
  return <g>
    {axes2(d, O, math ? 860 : 600, O[1] + 14, 80, { xn: "*t*", yn: "*s*" })}
    {d.curve(sample(s, 0, 3.15, Q), { color: math ? "teal" : "pig:lapis", w: math ? 4.2 : 6 })}
    {d.line([lineAt(x0), lineAt(x1)], { color: tan ? "gold" : "coral", w: 3.2 })}
    {d.dot(P1, { r: 9, color: "gold" })}{h > 0.05 && d.dot(P2, { r: 8, color: "coral" })}
    <g opacity={h > 0.05 ? 1 : 0}>{d.line([[P1[0], O[1] + 18], [P2[0], O[1] + 18]], { color: "coral", w: 4 })}{d.eq((P1[0] + P2[0]) / 2, O[1] + 46, h > 1.5 ? "[1, 3]" : "[1, 1+*h*]", { size: 22, anchor: "middle", color: "coral" })}</g>
    {d.word([P1[0] - 6, P1[1] - 40], "지금 이 순간 (t = 1)", { size: 22, color: "gold", op: qn, anchor: "end" })}
    {d.word([lineAt(x1)[0] - 10, lineAt(x1)[1] + 4], tan ? "접선" : "할선", { size: 24, color: tan ? "gold" : "coral", anchor: "end", op: math ? ease(t, A(1), A(1) + 600) : 1 })}
    {math ? <g>{d.plate(600, 120, 330, 170)}{d.word([765, 168], tan ? "순간 변화율" : "평균 변화율", { size: 24, color: tan ? "gold" : "coral" })}
      {d.eq(765, 236, `기울기 = ${Math.round(m * 10) / 10}`, { size: 34, anchor: "middle", color: tan ? "gold" : "coral" })}</g>
      : <g>{gauge(d, [790, 300], 140, m, 120, { step: 20, color: tan ? "gold" : "coral", label: "km/h" })}
        {d.word([790, 506], tan ? `순간 ${Math.round(m)} km/h` : `평균 ${Math.round(m)} km/h`, { size: 28, color: tan ? "gold" : "coral" })}</g>}
    <g opacity={fin}>{d.plate(math ? 520 : 150, math ? 400 : 40, 420, 120)}
      {d.eq(math ? 730 : 360, math ? 452 : 92, "*f*′(1) = lim_{*h*→0} {*f*(1+*h*) − *f*(1)/*h*}", { size: 26, anchor: "middle", color: "ink" })}
      {d.word([math ? 730 : 360, math ? 500 : 140], "바로 그 순간 — 미분계수 30", { size: 22, color: "gold" })}</g>
  </g>;
};

/* ══════════ 06 도함수 — 기울기를 뽑아 주는 기계 ══════════ */
const derivDraw = (math) => (t, d, A) => {
  const O = [90, 560], ux = 105, uy = 40, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x;
  const tg = (i) => ease(t, 300 + i * 650, 800 + i * 650), inT = math ? A(1) : A(1), outT = math ? A(1) + 1300 : A(2), fm = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const M = math ? [700, 400] : [700, 520], mouth = math ? [600, 400] : [700, 300], spout = math ? [800, 400] : [868, 420];
  const ins = [1, 2, 3].map((x, i) => ease(t, inT + i * 500, inT + i * 500 + 600)), outs = [2, 4, 6].map((v, i) => ease(t, outT + i * 500, outT + i * 500 + 700, E.drop));
  return <g>
    {axes2(d, O, 470, O[1] + 14, 110, { xn: "*x*", yn: "*y*" })}
    {d.curve(sample(f, 0, 3.15, Q), { color: math ? "teal" : "pig:lapis", w: math ? 4.2 : 6 })}
    {[1, 2, 3].map((x, i) => { const m = 2 * x, a = Q(x - 0.42, f(x) - 0.42 * m), b = Q(x + 0.42, f(x) + 0.42 * m);
      return <g key={x} opacity={tg(i)}>{d.line([a, b], { color: "coral", w: 3 })}{d.dot(Q(x, f(x)), { r: 7, color: "gold" })}
        {d.word([Q(x, f(x))[0] - 50, Q(x, f(x))[1] - 4], "lim…", { size: 18, color: "soft", op: 1 - ease(t, A(1), A(1) + 600) })}
        {d.label([Q(x, f(x))[0] + 30, Q(x, f(x))[1] + 26], `${m}`, { size: 20, color: "coral", op: ease(t, outT + i * 500 + 500, outT + i * 500 + 900) })}</g>; })}
    {math ? <g>{box(d, M, 150, 120, "*f*′", { size: 44 })}{d.arrow([500, 400], [620, 400], { color: "soft", w: 2.4, h: 12 })}{d.arrow([780, 400], [880, 400], { color: "soft", w: 2.4, h: 12 })}</g>
      : P.Juicer(d, M, 230, { label: "f′", spin: t / 60 })}
    {[1, 2, 3].map((x, i) => { const k = ins[i]; if (k <= 0 || k >= 1) return null; const p = lerp2([470, math ? 300 : 210], mouth, k);
      return <g key={x}>{d.circle(p, 24, { fill: "pig:yellow", fo: 0.3, k: 0.7, color: "gold", w: 2.4 })}{d.label(p, `${x}`, { size: 24 })}</g>; })}
    {d.word([520, math ? 290 : 200], "x를 넣으면", { size: 22, color: "soft", op: ease(t, inT, inT + 400) * (1 - ease(t, inT + 1700, inT + 2100)) })}
    {[2, 4, 6].map((v, i) => { const k = outs[i]; if (k <= 0) return null; const end = math ? [760 + i * 60, 520] : [760 + i * 62, 598], p = lerp2(spout, end, k);
      return <g key={v}>{d.circle(p, 24, { fill: "pig:red", fo: 0.3, k: 0.7, color: "coral", w: 2.4 })}{d.label(p, `${v}`, { size: 24 })}</g>; })}
    {d.eq(math ? 820 : 820, math ? 300 : 230, "*f*′(*x*) = 2*x*", { size: 34, anchor: "middle", color: "gold", op: ease(t, outT + 1200, outT + 1900) })}
    <g opacity={fm}>{d.plate(math ? 300 : 520, math ? 40 : 36, 400, 116)}{d.eq(math ? 500 : 720, math ? 92 : 88, "(*x*^{*n*})′ = *nx*^{*n*−1}", { size: 34, anchor: "middle", color: "gold" })}
      {d.word([math ? 500 : 720, math ? 136 : 132], "공식이면 3초 — (x²)′ = 2x", { size: 20, color: "soft" })}</g>
  </g>;
};

/* ══════════ 07 접선의 방정식 — 사발에 스치는 자 ══════════ */
const tangentDraw = (math) => (t, d, A) => {
  const O = [300, 520], u = 70, Q = (x, y) => [O[0] + x * u, O[1] - y * u], f = (x) => (x - 1) ** 2, Pt = Q(2, 1);
  const pt = ease(t, 300, 900), come = ease(t, A(1), A(1) + 1400), slope = ease(t, A(1) + 1400, A(1) + 2100);
  const two = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800), fm = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const T = [0.4472, -0.8944], N = [0.8944, 0.4472], th = 22, off = th / 2 + 3 + 160 * (1 - come);
  const ax = d.axes({ o: O, u, xr: [-1.2, 4.2], yr: [-0.6, 6.2], labels: false });
  return <g>
    {ax.node}
    {math ? d.curve(sample(f, -1.4, 3.4, Q), { color: "teal", w: 4.2 }) : <g>{d.curve(sample(f, -1.4, 3.4, Q), { color: "pig:ochre", w: 13 })}{d.curve(sample(f, -1.4, 3.4, Q), { color: "line", w: 1.6, op: 0.7 })}</g>}
    {math ? d.line([[Pt[0] - T[0] * 230 * come, Pt[1] - T[1] * 230 * come], [Pt[0] + T[0] * 230 * come, Pt[1] + T[1] * 230 * come]], { color: "coral", w: 3.2 })
      : <g opacity={come > 0 ? 1 : 0}>{P.Ruler(d, [Pt[0] + N[0] * off, Pt[1] + N[1] * off], 420, { rot: -63.43, th })}</g>}
    <g opacity={slope}>{d.line([Pt, Q(3, 1), Q(3, 3)], { color: "gold", w: 2.6, dash: "6 6" })}{d.label([Q(2.5, 1)[0], Q(2.5, 1)[1] + 24], "1", { size: 22, color: "gold" })}{d.label([Q(3, 2)[0] + 22, Q(3, 2)[1]], "2", { size: 22, color: "gold" })}</g>
    {d.dot(Pt, { r: 10, color: "gold", op: pt })}
    {d.eq(Pt[0] - 26, Pt[1] + 8, "(2, 1)", { size: 26, anchor: "end", color: "gold", op: pt })}
    <g opacity={two}>{d.plate(560, 214, 380, 120)}{d.word([750, 256], "재료는 둘", { size: 22, color: "soft" })}
      {d.eq(750, 306, "접점 (2, 1) · 기울기 *f*′(2) = 2", { size: 26, anchor: "middle", color: "ink" })}</g>
    <g opacity={fm}>{d.plate(560, 40, 380, 150)}{d.eq(750, 98, "*y* − *f*(*a*) = *f*′(*a*)(*x* − *a*)", { size: 26, anchor: "middle", color: "gold" })}
      {d.eq(750, 156, "*y* − 1 = 2(*x* − 2)", { size: 30, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 08 평균값 정리 — 평균 시속과 똑같았던 순간 ══════════ */
const mvtDraw = (math) => (t, d, A) => {
  const s = (x) => 100 * x + 30 * Math.sin(Math.PI * x), v = (x) => 100 + 30 * Math.PI * Math.cos(Math.PI * x);
  const tau = 2 * ease(t, A(1), A(3) - 100, E.lin), O = [100, 590], ux = 260, uy = 1.3, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy];
  const road = (x) => 100 + (s(x) / 200) * 520, hits = [0.5, 1.5].map((c) => (tau >= c ? ease(t, A(1) + (c / 2) * (A(3) - 100 - A(1)), A(1) + (c / 2) * (A(3) - 100 - A(1)) + 500) : 0));
  const near = Math.abs(v(tau) - 100) < 9 && tau > 0.05 && tau < 1.95, fin = ease(t, A(3), A(3) + 900);
  return <g>
    {!math && <g>{d.line([[80, 214], [660, 214]], { color: "soft", w: 3 })}{d.label([100, 248], "A", { size: 26, color: "ink" })}{d.label([620, 248], "B", { size: 26, color: "ink" })}
      {P.Bus(d, [road(tau), 210], 120, { roll: tau * 400 })}</g>}
    {math && <g>{d.line([[100, 200], [620, 200]], { color: "soft", w: 3 })}{d.dot([road(tau), 200], { r: 10, color: "coral" })}{d.label([100, 234], "A", { size: 24 })}{d.label([620, 234], "B", { size: 24 })}</g>}
    {gauge(d, [810, 200], 110, tau > 0 && tau < 2 ? v(tau) : 0, 200, { step: 40, color: near ? "gold" : "coral", label: "km/h" })}
    {near && <circle cx={810} cy={200} r={128} fill="none" stroke={d.col("gold")} strokeWidth={4} />}
    {axes2(d, O, 700, O[1] + 10, 300, { xn: "*t*", yn: "*s*" })}
    {d.line([Q(0, 0), Q(2, 200)], { color: "gold", w: 2.6, dash: "8 7" })}
    {d.word([Q(1.4, 110)[0] + 10, Q(1.4, 110)[1] + 30], "평균 기울기 100", { size: 20, color: "gold", anchor: "start" })}
    {tau > 0.01 && d.curve(sample(s, 0, tau, Q, 50), { color: math ? "teal" : "pig:lapis", w: math ? 4 : 5 })}
    {[0.5, 1.5].map((c, i) => <g key={c} opacity={hits[i]}>{d.line([Q(c - 0.32, s(c) - 32), Q(c + 0.32, s(c) + 32)], { color: "coral", w: 3.4 })}{d.dot(Q(c, s(c)), { r: 8, color: "coral" })}
      {d.eq(Q(c, 0)[0], O[1] + 30, `*c*_{${i + 1}}`, { size: 22, anchor: "middle", color: "coral" })}</g>)}
    {d.word([380, 110], "느릴 때도 빠를 때도", { size: 24, color: "soft", op: ease(t, A(1), A(1) + 600) * (1 - ease(t, A(2), A(2) + 500)) })}
    {d.word([380, 110], "어느 순간 바늘이 정확히 100", { size: 24, color: "gold", op: ease(t, A(2), A(2) + 600) * (1 - fin) })}
    <g opacity={fin}>{d.plate(700, 360, 240, 150)}{d.word([820, 402], "평균값 정리", { size: 24, color: "gold" })}
      {d.eq(820, 468, "*f*′(*c*) = {*f*(*b*) − *f*(*a*)/*b* − *a*}", { size: 22, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 09 증가와 감소 · 극대와 극소 — 오르막 · 꼭대기 · 내리막 · 골짜기 ══════════ */
const upDownDraw = (math) => (t, d, A) => {
  const O = [480, 330], ux = 130, uy = 60, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x * x - 3 * x, df = (x) => 3 * x * x - 3;
  const xk = tv(t, [[0, -1.85], [300, -1.85], [A(1) - 200, -1.25], [A(1) + 600, -1], [A(2) - 100, -1], [A(3) - 300, 0.85], [A(3) + 500, 1], [A(3) + 1400, 1], [A(3) + 2600, 1.7]]);
  const walking = Math.abs(tv(t + 40, [[0, -1.85], [300, -1.85], [A(1) - 200, -1.25], [A(1) + 600, -1], [A(2) - 100, -1], [A(3) - 300, 0.85], [A(3) + 500, 1], [A(3) + 1400, 1], [A(3) + 2600, 1.7]]) - xk) > 0.001;
  const m = df(xk), col = Math.abs(m) < 0.25 ? "gold" : m > 0 ? "teal" : "coral";
  const lab = (i) => ease(t, A(i), A(i) + 700);
  const pts = sample(f, -1.9, 1.9, Q, 90);
  const P0 = Q(xk, f(xk)), tl = 0.38, Ta = Q(xk - tl, f(xk) - tl * m), Tb = Q(xk + tl, f(xk) + tl * m);
  return <g>
    {d.line([[120, O[1]], [840, O[1]]], { color: "soft", w: 2 })}
    {hillShape(d, pts, 560, math)}
    {d.line([Ta, Tb], { color: col, w: 3.4 })}
    {math ? d.dot(P0, { r: 10, color: col }) : P.Kid(d, P0, 64, { color: "pig:red", walk: walking ? (t / 260) % 1 : null, face: 1 })}
    <g opacity={lab(0)}>{d.eq(Q(-1.75, 0)[0] - 30, Q(-1.75, 0)[1] - 70, "*f*′ > 0", { size: 26, anchor: "end", color: "teal" })}{d.word([Q(-1.75, 0)[0] - 30, Q(-1.75, 0)[1] - 34], "오르막 · 증가", { size: 22, color: "teal", anchor: "end" })}</g>
    <g opacity={lab(1)}>{d.eq(Q(-1, 2)[0], Q(-1, 2)[1] - 80, "*f*′ = 0", { size: 26, anchor: "middle", color: "gold" })}{d.word([Q(-1, 2)[0], Q(-1, 2)[1] - 50], "꼭대기 · 극대", { size: 22, color: "gold" })}</g>
    <g opacity={lab(2)}>{d.eq(Q(0.2, 0)[0] + 40, Q(0.2, 0)[1] - 40, "*f*′ < 0", { size: 26, anchor: "start", color: "coral" })}{d.word([Q(0.2, 0)[0] + 40, Q(0.2, 0)[1] - 8], "내리막 · 감소", { size: 22, color: "coral", anchor: "start" })}</g>
    <g opacity={lab(3)}>{d.eq(Q(1, -2)[0], Q(1, -2)[1] + 56, "*f*′ = 0", { size: 26, anchor: "middle", color: "gold" })}{d.word([Q(1, -2)[0], Q(1, -2)[1] + 86], "골짜기 · 극소", { size: 22, color: "gold" })}</g>
    {d.word([480, 600], "오르다 내리면 극대, 내리다 오르면 극소", { size: 24, color: "soft", op: ease(t, A(3) + 1200, A(3) + 2000) })}
  </g>;
};

/* ══════════ 10 함수의 그래프 — 극값 자리에 못을 박고 잇기 ══════════ */
const nailDraw = (math) => (t, d, A) => {
  const O = [480, 430], ux = 120, uy = 45, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x * x - 3 * x;
  const tb = ease(t, 300, 1200), nail = ease(t, A(1), A(1) + 900), arr = ease(t, A(2), A(2) + 500), drawP = ease(t, A(2) + 400, A(3) + 200, E.lin), fin = ease(t, A(3), A(3) + 900);
  const cols = [190, 290, 390, 490, 590, 690], rows = [["*x*", "⋯", "−1", "⋯", "1", "⋯"], ["*f*′(*x*)", "+", "0", "−", "0", "+"], ["*f*(*x*)", "↗", "2", "↘", "−2", "↗"]];
  const pts = sample(f, -2.1, 2.1, Q, 90), shown = pts.slice(0, Math.max(2, Math.round(91 * drawP)));
  return <g>
    <g opacity={tb}>{d.plate(120, 30, 640, 170)}
      {rows.map((r, i) => r.map((s, j) => <g key={`${i}${j}`}>{d.eq(cols[j] + (j === 0 ? -10 : 0), 78 + i * 50, s, { size: 26, anchor: "middle", color: j === 0 ? "soft" : (i === 2 && (j === 2 || j === 4)) ? "gold" : i === 1 && j % 2 === 1 ? (s === "+" ? "teal" : "coral") : "ink" })}</g>))}
      {d.line([[250, 46], [250, 186]], { color: "soft", w: 1.6 })}{d.line([[140, 96], [740, 96]], { color: "soft", w: 1.6 })}</g>
    {d.line([[180, O[1]], [800, O[1]]], { color: "soft", w: 2 })}{d.line([[O[0], 250], [O[0], 600]], { color: "soft", w: 2 })}
    {[[-1, 2], [1, -2]].map(([x, y], i) => <g key={i} opacity={nail}>{math ? d.dot(Q(x, y), { r: 10, color: "gold" }) : P.Nail(d, Q(x, y), 26)}
      {d.eq(Q(x, y)[0] + (i ? 28 : -28), Q(x, y)[1] + (i ? 30 : -16), i ? "(1, −2)" : "(−1, 2)", { size: 22, anchor: i ? "start" : "end", color: "gold" })}</g>)}
    <g opacity={arr * (1 - fin * 0.6)}>{[[-1.7, "↗", "teal"], [0, "↘", "coral"], [1.7, "↗", "teal"]].map(([x, s, c]) => <g key={x}>{d.label([Q(x, f(x))[0] + (x === 0 ? 34 : x < 0 ? -30 : 30), Q(x, f(x))[1]], s, { size: 34, color: c })}</g>)}</g>
    {drawP > 0 && (math ? d.curve(shown, { color: "teal", w: 4.2 }) : d.curve(shown, { color: "pig:white", w: 5 }))}
    {d.word([480, 612], "삼차함수의 개형 — 못 두 개와 화살표 셋", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 11 방정식에의 활용 — 수면과 언덕이 만나는 횟수 ══════════ */
const cubicRoots = (k) => {
  if (Math.abs(k) < 2 - 1e-3) { const th = Math.acos(k / 2); return [0, 1, 2].map((j) => 2 * Math.cos((th + 2 * Math.PI * j) / 3)); }
  if (Math.abs(k) <= 2 + 1e-3) { const s = Math.sign(k) || 1; return [-s, 2 * s]; }
  const q = Math.sqrt(k * k - 4); return [Math.cbrt((k + q) / 2) + Math.cbrt((k - q) / 2)];
};
const levelDraw = (math) => (t, d, A) => {
  if (math) {
    const O = [480, 360], ux = 120, uy = 50, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], f = (x) => x * x * x - 3 * x;
    const k = tv(t, [[0, -3.6], [300, -3.6], [A(1) - 300, -0.6], [A(2), -0.6], [A(2) + 900, 2], [A(3), 2], [A(3) + 900, 3]]), rs = cubicRoots(k).filter((x) => x > -2.3 && x < 2.3);
    return <g>
      {d.line([[150, O[1]], [810, O[1]]], { color: "soft", w: 2 })}{d.line([[O[0], 160], [O[0], 590]], { color: "soft", w: 2 })}
      {d.curve(sample(f, -2.2, 2.2, Q, 90), { color: "teal", w: 4.2 })}
      {d.line([[120, Q(0, k)[1]], [840, Q(0, k)[1]]], { color: "lilac", w: 3 })}{d.eq(850, Q(0, k)[1] + 8, "*y* = *k*", { size: 24, anchor: "start", color: "lilac" })}
      {rs.map((x, i) => <g key={i}>{d.dot(Q(x, k), { r: 9, color: "coral" })}</g>)}
      {d.plate(40, 40, 300, 100)}{d.eq(190, 104, `실근 ${rs.length}개`, { size: 34, anchor: "middle", color: rs.length === 2 ? "gold" : "coral" })}
      {d.eq(190, 612, "*x*^{3} − 3*x* = *k*", { size: 26, anchor: "middle", color: "soft" })}
    </g>;
  }
  const O = [480, 560], ux = 110, uy = 90, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], h = (x) => 4 * Math.exp(-(x * x) / 3);
  const k = tv(t, [[0, 0.3], [300, 0.3], [A(1) - 400, 1.6], [A(1) + 200, 1.6], [A(1) + 1200, 4], [A(2), 4], [A(2) + 900, 4.8], [A(3), 4.8], [A(3) + 1100, 2.4], [A(3) + 2100, 4], [A(3) + 2900, 1]]);
  const rs = k < 4 - 1e-3 ? [-1, 1].map((sg) => sg * Math.sqrt(3 * Math.log(4 / k))) : Math.abs(k - 4) <= 1e-3 ? [0] : [];
  return <g>
    {hillShape(d, sample(h, -3.9, 3.9, Q, 90), O[1], false)}
    <path d={`M0 ${Q(0, k)[1]}H960V640H0Z`} fill={d.col("pig:lapis")} fillOpacity={0.42} />
    {d.line([[0, Q(0, k)[1]], [960, Q(0, k)[1]]], { color: "pig:lapis", w: 5 })}{d.eq(930, Q(0, k)[1] - 12, "*y* = *k*", { size: 24, anchor: "end", color: "ink" })}
    {rs.map((x, i) => <g key={i}>{d.dot(Q(x, k), { r: 10, color: "gold" })}</g>)}
    {d.plate(40, 40, 300, 100)}{d.eq(190, 104, `만나는 점 ${rs.length}개`, { size: 32, anchor: "middle", color: rs.length === 1 ? "gold" : "coral" })}
    {d.word([660, 90], "수면을 올리고 내리며 실근 개수를 세요", { size: 22, color: "soft", op: ease(t, A(3), A(3) + 800) })}
  </g>;
};

/* ══════════ 12 속도와 가속도 — 버스와 두 개의 바늘 ══════════ */
const busDraw = (math) => (t, d, A) => {
  const tau = 4 * ease(t, 300, A(math ? 2 : 3) - 100, E.lin), x = (u) => 2 * u * u, v = (u) => 4 * u;
  const vOn = ease(t, A(1), A(1) + 700), aOn = ease(t, A(2), A(2) + 700), fin = ease(t, A(math ? 2 : 3) + (math ? 1200 : 0), A(math ? 2 : 3) + (math ? 2000 : 900));
  if (math) {
    const G = [[70, 520, "*x*(*t*)", 32, (u) => x(u), "teal", 1], [380, 520, "*v*(*t*) = *x*′(*t*)", 16, (u) => v(u), "coral", vOn], [690, 520, "*a*(*t*) = *v*′(*t*)", 8, () => 4, "lilac", aOn]];
    return <g>
      {G.map(([x0, y0, nm, ymax, fn, c, op], i) => { const Q = (u, y) => [x0 + u * 55, y0 - (y / ymax) * 300];
        return <g key={i} opacity={op}>{axes2(d, [x0, y0], x0 + 250, y0 + 10, y0 - 330)}{d.eq(x0 + 125, 150, nm, { size: 26, anchor: "middle", color: c })}
          {d.curve(sample(fn, 0, 4, Q, 40), { color: c, w: 2.4, op: 0.35 })}{tau > 0.01 && d.curve(sample(fn, 0, tau, Q, 40), { color: c, w: 4 })}{d.dot(Q(tau, fn(tau)), { r: 8, color: c })}
          {d.line([[Q(tau, 0)[0], y0], [Q(tau, 0)[0], y0 - 320]], { color: "soft", w: 1.4, dash: "4 6" })}
          {i < 2 && d.word([x0 + 285, 360], "미분 →", { size: 20, color: "soft", op: i === 0 ? vOn : aOn })}</g>; })}
      {d.word([480, 600], "미분의 고향은 물리", { size: 26, color: "gold", op: fin })}
    </g>;
  }
  const rx = (u) => 90 + (x(u) / 32) * 760;
  return <g>
    {d.line([[60, 214], [900, 214]], { color: "soft", w: 3 })}
    {[1, 2, 3, 4].map((u) => <g key={u} opacity={tau >= u ? 1 : 0}>{d.line([[rx(u), 222], [rx(u), 236]], { color: "gold", w: 3 })}{d.word([rx(u), 262], `${u}초`, { size: 20, color: "gold" })}</g>)}
    {P.Bus(d, [rx(tau) - 40, 210], 120, { roll: tau * 300 })}
    {d.eq(160, 110, "*x*(*t*) = 2*t*^{2}", { size: 32, anchor: "middle", color: "ink" })}
    {d.word([480, 110], "점점 빨라져요 — 간격이 벌어져요", { size: 22, color: "soft", op: ease(t, 1500, 2200) })}
    <g opacity={vOn}>{gauge(d, [300, 450], 115, v(tau), 16, { step: 4, color: "coral", label: "속도" })}{d.eq(300, 612, "*v* = *x*′(*t*) = 4*t*", { size: 26, anchor: "middle", color: "coral" })}</g>
    <g opacity={aOn}>{gauge(d, [660, 450], 115, 4, 8, { step: 2, color: "lilac", label: "가속도" })}{d.eq(660, 612, "*a* = *v*′(*t*) = 4", { size: 26, anchor: "middle", color: "lilac" })}</g>
    {d.word([480, 292], "미분의 고향은 물리", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 13 부정적분 — 발자국에서 걸음을 되짚다 ══════════ */
const antiDraw = (math) => (t, d, A) => {
  const O = [400, 520], ux = 88, uy = 45, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy], F = (x) => x * x;
  const fp = ease(t, 200, 1600), walk = ease(t, A(1), A(1) + 2400, E.lin), xw = -2.2 + 4.4 * walk, fam = ease(t, A(2), A(2) + 1200), fm = ease(t, A(3), A(3) + 900);
  const marks = [];
  for (let i = -4; i <= 4; i++) for (const y0 of [0, 2, 4, 6]) { const x = i * 0.5, m = 2 * x, c = Q(x, y0), n = Math.hypot(ux, uy * m), dx = (ux / n) * 16, dy = (-uy * m / n) * 16;
    marks.push(<g key={`${i}_${y0}`}>{math ? d.line([[c[0] - dx, c[1] - dy], [c[0] + dx, c[1] + dy]], { color: "soft", w: 2.4 }) : <ellipse cx={c[0]} cy={c[1]} rx={9} ry={5} transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI} ${c[0]} ${c[1]})`} fill={d.col("pig:white")} fillOpacity={0.5} />}</g>); }
  const Cs = [-1, 1, 2.5];
  return <g>
    {d.line([[O[0] - 260, O[1]], [O[0] + 260, O[1]]], { color: "soft", w: 2 })}{d.line([[O[0], O[1] + 60], [O[0], 120]], { color: "soft", w: 2 })}
    <g opacity={fp}>{marks}</g>
    {d.word([170, 110], math ? "기울기 *f*(*x*) = 2*x*".replace(/\*/g, "") : "발자국 = 기울기 2x", { size: 24, color: "soft", op: fp })}
    {walk > 0 && d.curve(sample(F, -2.2, xw, Q, 60), { color: math ? "teal" : "pig:yellow", w: 4.4 })}
    {!math && walk > 0 && walk < 1 && P.Kid(d, Q(xw, F(xw)), 60, { color: "pig:red", walk: (t / 260) % 1 })}
    {!math && P.Flag(d, Q(-2.2, F(-2.2)), 60, { wave: t / 900, op: ease(t, A(1) - 300, A(1)) })}
    {Cs.map((c, i) => <g key={c} opacity={fam}>{d.curve(sample((x) => F(x) + c, -2.2 + (c > 2 ? 0.25 : 0), 2.2 - (c > 2 ? 0.25 : 0), Q, 60), { color: math ? "teal" : "pig:yellow", w: 2.6, dash: "7 7", op: 0.75 })}
      {!math && P.Flag(d, Q(-2.2 + (c > 2 ? 0.25 : 0), F(-2.2 + (c > 2 ? 0.25 : 0)) + c), 46, { wave: t / 900 + i, color: "pig:lapis" })}</g>)}
    {math && d.eq(780, 300, "(*x*^{2} + *C*)′ = 2*x* ✓", { size: 26, anchor: "middle", color: "ink", op: ease(t, A(2), A(2) + 800) })}
    {d.word([780, math ? 350 : 300], "어디서 출발했는지는 몰라요", { size: 22, color: "coral", op: fam })}
    <g opacity={fm}>{d.plate(600, 60, 330, 120)}{d.eq(765, 134, "∫ 2*x* *dx* = *x*^{2} + ‹*C*›", { size: 34, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 14 정적분 — 끝 눈금에서 시작 눈금을 빼기 ══════════ */
const jarDraw = (math) => (t, d, A) => {
  const a = 1, b = 4, rate = (u) => 1 + 0.4 * u, Fv = (u) => u + 0.2 * u * u + 0.3;  // F(1) = 1.5, F(4) = 7.5
  const run = ease(t, A(1), A(2) + 300, E.lin), tc = a + (b - a) * run, level = Fv(t < A(1) ? a : tc);
  const J = [250, 580], JW = 170, JH = 400, ly = (L) => J[1] - 4 - ((JH - 10) * L) / 8, endM = ease(t, A(2), A(2) + 700), diff = ease(t, A(3), A(3) + 900);
  const O = [520, 540], ux = 70, uy = 60, Q = (x, y) => [O[0] + x * ux, O[1] - y * uy];
  const area = [Q(a, 0), ...sample(rate, a, tc, Q, 30), Q(tc, 0)];
  return <g>
    {math ? <g>{d.line([[J[0] - JW / 2, J[1] - JH], [J[0] - JW / 2, J[1]], [J[0] + JW / 2, J[1]], [J[0] + JW / 2, J[1] - JH]], { color: "line", w: 2.8 })}
      {d.fillShape([[J[0] - JW / 2 + 3, J[1] - 3], [J[0] + JW / 2 - 3, J[1] - 3], [J[0] + JW / 2 - 3, ly(level)], [J[0] - JW / 2 + 3, ly(level)]], { color: "sky", fo: 0.35 })}</g>
      : <g>{P.Jar(d, J, JW, JH, { level: level / 8 })}{P.Faucet(d, [J[0], J[1] - JH - 40], 70, { flow: run > 0 && run < 1 ? 1 : 0, fall: 40 + (ly(level) - (J[1] - JH - 40)) })}</g>}
    {math && run > 0 && run < 1 && d.arrow([J[0], J[1] - JH - 50], [J[0], J[1] - JH + 20], { color: "lilac", w: 3.4, h: 14 })}
    {[0, 2, 4, 6, 8].map((L) => <g key={L}>{d.line([[J[0] + JW / 2, ly(L)], [J[0] + JW / 2 + 14, ly(L)]], { color: "line", w: 2 })}{d.label([J[0] + JW / 2 + 34, ly(L)], `${L}`, { size: 18, color: "soft" })}</g>)}
    <g>{d.line([[J[0] - JW / 2 - 30, ly(1.5)], [J[0] + JW / 2 + 4, ly(1.5)]], { color: "teal", w: 2.6, dash: "6 5" })}{d.eq(J[0] - JW / 2 - 36, ly(1.5) + 8, "*F*(*a*)", { size: 24, anchor: "end", color: "teal" })}</g>
    <g opacity={endM}>{d.line([[J[0] - JW / 2 - 30, ly(7.5)], [J[0] + JW / 2 + 4, ly(7.5)]], { color: "coral", w: 2.6, dash: "6 5" })}{d.eq(J[0] - JW / 2 - 36, ly(7.5) + 8, "*F*(*b*)", { size: 24, anchor: "end", color: "coral" })}</g>
    <g opacity={diff}>{d.line([[J[0] + JW / 2 + 60, ly(1.5)], [J[0] + JW / 2 + 60, ly(7.5)]], { color: "gold", w: 4 })}{d.line([[J[0] + JW / 2 + 52, ly(1.5)], [J[0] + JW / 2 + 68, ly(1.5)]], { color: "gold", w: 4 })}{d.line([[J[0] + JW / 2 + 52, ly(7.5)], [J[0] + JW / 2 + 68, ly(7.5)]], { color: "gold", w: 4 })}
      {d.label([J[0] + JW / 2 + 86, (ly(1.5) + ly(7.5)) / 2], "6", { size: 30, color: "gold" })}</g>
    {axes2(d, O, 900, O[1] + 10, 330, { xn: "*t*", yn: "*f*" })}
    {d.curve(sample(rate, 0, 5, Q, 30), { color: math ? "teal" : "pig:lapis", w: 4 })}
    {run > 0 && d.fillShape(area, { color: math ? "gold" : "pig:yellow", k: 0.35, fo: math ? 0.3 : undefined })}
    {[[a, "*a*"], [b, "*b*"]].map(([u, s]) => <g key={s}>{d.line([Q(u, 0), Q(u, rate(u))], { color: "soft", w: 1.8, dash: "4 5" })}{d.eq(Q(u, 0)[0], O[1] + 30, s, { size: 24, anchor: "middle", color: "soft" })}</g>)}
    {d.word([710, 200], "흘러든 양 = 넓이", { size: 22, color: "soft", op: ease(t, A(1) + 600, A(1) + 1200) })}
    <g opacity={diff}>{d.plate(530, 40, 400, 120)}{d.eq(730, 96, "∫_{*a*}^{*b*} *f*(*t*) *dt* = *F*(*b*) − *F*(*a*)", { size: 26, anchor: "middle", color: "ink" })}
      {d.word([730, 140], math ? "받은 양 = 6" : "받은 양 6 — 정적분은 하나의 수", { size: 22, color: "gold" })}</g>
  </g>;
};

/* ══════════ 15 넓이 — 곡선 아래를 타일로 ══════════ */
const areaDraw = (math) => (t, d, A) => {
  const O = [480, 520], u = 90, Q = (x, y) => [O[0] + x * u, O[1] - y * u], bowlF = (x) => 0.5 * x * x, top = 2;
  const reg = ease(t, 200, 1000), tile = ease(t, A(1), A(1) + 1500, E.lin), fm = ease(t, A(math ? 3 : 2), A(math ? 3 : 2) + 900), fin = ease(t, A(3), A(3) + 900);
  const cells = [];
  for (let i = -4; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = i * 0.5, y0 = j * 0.5; if (y0 + 0.5 <= top + 1e-9 && bowlF(Math.max(Math.abs(x0), Math.abs(x0 + 0.5))) <= y0 + 1e-9) cells.push([x0, y0]); }
  const nStrip = math ? Math.round(tv(t, [[0, 4], [A(2), 4], [A(2) + 700, 8], [A(2) + 1400, 16], [A(2) + 2100, 48]])) : 0, stripOn = math ? ease(t, A(2), A(2) + 400) : 0;
  const regPts = [...sample(bowlF, -2, 2, Q, 60), Q(2, top), Q(-2, top)];
  return <g>
    {d.line([[O[0] - 270, O[1]], [O[0] + 270, O[1]]], { color: "soft", w: 2 })}{d.line([[O[0], O[1] + 50], [O[0], 210]], { color: "soft", w: 2 })}
    <g opacity={reg}>{d.fillShape(regPts, { color: math ? "sky" : "pig:lapis", k: 0.22, fo: math ? 0.18 : undefined })}</g>
    {math ? d.curve(sample(bowlF, -2.4, 2.4, Q, 60), { color: "teal", w: 4.2 }) : <g>{d.curve(sample(bowlF, -2.4, 2.4, Q, 60), { color: "pig:ochre", w: 13 })}{d.curve(sample(bowlF, -2.4, 2.4, Q, 60), { color: "line", w: 1.6, op: 0.7 })}</g>}
    {d.line([Q(-2.5, top), Q(2.5, top)], { color: "coral", w: 3.4 })}
    {d.eq(Q(2.5, top)[0] + 10, Q(2.5, top)[1] + 8, "*y* = 2", { size: 24, anchor: "start", color: "coral" })}{d.eq(Q(2.3, bowlF(2.3))[0] + 14, Q(2.3, bowlF(2.3))[1] + 30, "*y* = {1/2}*x*^{2}", { size: 24, anchor: "start", color: math ? "teal" : "ink" })}
    {cells.map(([x0, y0], i) => { const k = clamp(tile * cells.length - i); if (k <= 0) return null; const c = Q(x0 + 0.25, y0 + 0.25);
      return <g key={i} opacity={k * (1 - stripOn)}>{d.poly(rect(c[0], c[1], u * 0.5 - 4, u * 0.5 - 4), { fill: math ? "gold" : (i % 2 ? "pig:yellow" : "pig:ochre"), fo: math ? 0.35 : undefined, k: 0.6, color: "line", w: 1.6 })}</g>; })}
    {d.word([200, 110], `타일 ${Math.min(cells.length, Math.ceil(tile * cells.length))}장 — 빈틈이 남아요`, { size: 22, color: "soft", op: tile > 0 ? 1 - stripOn - fm : 0 })}
    {stripOn > 0 && Array.from({ length: nStrip }, (_, i) => { const w = 4 / nStrip, xm = -2 + (i + 0.5) * w, y0 = bowlF(xm), c = Q(xm, (y0 + top) / 2);
      return <g key={i} opacity={stripOn}>{d.poly(rect(c[0], c[1], w * u - (nStrip > 20 ? 0.6 : 2), (top - y0) * u), { fill: "gold", fo: 0.35, color: nStrip > 20 ? "gold" : "line", w: nStrip > 20 ? 0.6 : 1.6 })}</g>; })}
    {math && d.word([200, 110], `가늘게 — ${nStrip}칸`, { size: 22, color: "gold", op: stripOn * (1 - fm) })}
    <g opacity={fm}>{d.plate(560, 40, 380, 130)}{d.eq(750, 100, "∫_{−2}^{2} (2 − {1/2}*x*^{2}) *dx* = {16/3}", { size: 26, anchor: "middle", color: "ink" })}
      {d.word([750, 146], "위 함수 − 아래 함수를 적분", { size: 22, color: "gold" })}</g>
    {!math && d.word([480, 600], "직선 도형만 재던 넓이가 곡선 영역까지", { size: 24, color: "gold", op: fin })}
  </g>;
};

const S = scene2, C = capList;
export const SCENES = {
  "h2-2-01:a": S("집에 한없이 가까워지기", C("집까지 남은 거리의 절반씩 걸어요 | 절반, 또 절반, 또 절반… | 닿지는 않아도 목적지는 정해져 있어요 | 그 목적지가 극한값 — lim"), C("남은 거리의 절반씩 | 4, 6, 7, 7.5, 7.75 … | 목적지 8이 극한값"), limDraw, { mt: "함수의 극한 — 다가가는 값" }),
  "h2-2-02:k": S("0/0을 여는 세 열쇠", C("그냥 대입하면 0/0 — 막혀요 | 열쇠 셋: 인수분해·유리화·최고차항 | 인수분해 열쇠로 약분하면 열려요 | 부정형은 셋 중 하나로"), C("x → 1로 대입하면 0/0 | 부정형 — 막혔어요 | 인수분해 열쇠로 약분 | = 2 — 열쇠는 셋: 인수분해·유리화·최고차항"), keyDraw, { mt: "함수의 극한 — 0/0 꼴" }),
  "h2-2-03:p": S("펜을 떼지 않고", C("펜을 떼지 않고 그려지면 연속 | 펜을 뗐다가 다른 높이에서 이어 그리면? | 끊김 — 불연속 | 함숫값·극한값·둘의 일치, 세 검문"), C("펜을 떼지 않고 그려지면 연속 | 펜을 뗐다가 다른 높이에서 이으면 | 끊김 — 함숫값·극한값·일치, 세 검문"), penDraw, { mt: "함수의 연속" }),
  "h2-2-04:h": S("산을 넘으면 중간 높이를 지난다", C("낮은 곳에서 높은 곳까지 끊기지 않은 길로 가면 | 중간 높이 k를 반드시 지나요 — f(c) = k | 사잇값 정리 | 양 끝 부호가 반대면 f(c) = 0인 근이 있어요"), C("낮은 곳에서 높은 곳까지 끊기지 않은 길 | 중간 높이 k | 반드시 지나요 — f(c) = k | 양 끝 부호가 반대면 근이 있다"), ivtDraw, { mt: "사잇값 정리" }),
  "h2-2-05:v": S("바로 그 순간의 속도계 바늘", C("1시간에 60km — 구간의 평균 속도 | 그런데 지금 이 순간의 속도는? | 구간을 쪼그라뜨린 극한 — 순간변화율 | 바로 그 순간의 바늘 — 미분계수"), C("구간 [1, 3]의 평균 기울기 | 할선 — 1시간에 60km 같은 평균 | 구간을 한 점으로 쪼그라뜨리면 | 바로 그 순간 — 미분계수"), instDraw, { mt: "미분계수 — 순간변화율" }),
  "h2-2-06:j": S("기울기를 뽑아 주는 기계", C("점마다 극한을 계산하는 대신 | x를 넣으면 | 기울기가 나오는 기계 — 도함수 f'(x) | (xⁿ)′ = nxⁿ⁻¹ — 공식이면 3초"), C("점마다 극한을 계산하는 대신 | x를 넣으면 기울기가 나오는 기계 | 도함수 f'(x) — (xⁿ)′ = nxⁿ⁻¹"), derivDraw, { mt: "도함수 — 기울기 기계" }),
  "h2-2-07:t": S("사발에 스치는 자", C("곡선 위의 한 점 | 자를 스치듯 대면 접선 — 기울기는 미분계수 | 접점과 기울기, 재료는 둘 | y − f(a) = f'(a)(x − a)"), C("곡선 위의 한 점 (2, 1) | 자를 스치듯 — 접선, 기울기는 f'(2) | y − f(a) = f'(a)(x − a)"), tangentDraw, { mt: "접선의 방정식" }),
  "h2-2-08:m": S("평균 시속과 똑같았던 순간", C("A에서 B까지 평균 시속 100km | 느릴 때도 빠를 때도 있었지만 | 어느 순간엔 바늘이 정확히 100을 가리켰어요 | 평균값 정리 — 평균 기울기와 같은 접선이 존재"), C("A에서 B까지 평균 시속 100 | 느릴 때도 빠를 때도 있었지만 | 어느 순간 바늘이 정확히 100 | 평균값 정리"), mvtDraw, { mt: "평균값 정리" }),
  "h2-2-09:h": S("오르막 · 꼭대기 · 내리막 · 골짜기", C("오르막 — f' > 0, 증가 | 꼭대기 — f' = 0, 오르다 내리는 극대 | 내리막 — f' < 0, 감소 | 골짜기는 내리다 오르는 극소"), C("오르막 — f' > 0, 증가 | 꼭대기 — 오르다 내리는 극대 | 내리막 — f' < 0, 감소 | 골짜기 — 내리다 오르는 극소"), upDownDraw, { mt: "증가와 감소 · 극대와 극소", ta: 4400, tm: 4400 }),
  "h2-2-10:n": S("극값 자리에 못을 박고 잇기", C("증감표에서 극값점을 찾아 | 그 자리에 못을 박고 | 화살표 방향대로 매끈하게 이으면 | 삼차함수의 개형"), C("증감표에서 극값점을 찾아 | 그 자리에 못을 박고 | 화살표 방향대로 매끈하게 이으면 | 삼차함수의 개형"), nailDraw, { mt: "함수의 그래프 — 증감표" }),
  "h2-2-11:w": S("수면과 언덕이 만나는 횟수", C("언덕(그래프)에 수면 y = k를 올려요 — 낮으면 두 번 | 꼭대기에 딱 닿으면 1번 | 넘어가면 0번 | k를 위아래로 움직이며 실근 개수를 세요"), C("언덕에 수면 y = k를 올려요 | 낮으면 세 번 만나고 | 꼭대기에 닿으면 두 번 | 넘어가면 한 번 — 실근 개수"), levelDraw, { mt: "방정식의 실근 개수" }),
  "h2-2-12:s": S("버스와 두 개의 바늘", C("위치 x(t) — 버스가 점점 빨라져요 | 미분하면 속도 — 첫 번째 바늘이 올라가요 | 한 번 더 미분하면 가속도 — 두 번째 바늘 | 미분의 고향은 물리"), C("위치 x(t) — 버스가 점점 빨라져요 | 미분하면 속도 | 한 번 더 미분하면 가속도 — 미분의 고향은 물리"), busDraw, { mt: "속도와 가속도" }),
  "h2-2-13:r": S("발자국에서 걸음을 되짚다", C("발자국(도함수 f)만 남아 있어요 | 걸음(원함수 F)을 되짚어 복원해요 | 그런데 어디서 출발했는지는 몰라요 | 잃어버린 상수 C를 꼭 붙여요"), C("도함수 f만 남아 있어요 | 원함수 F를 되짚어 복원 | 미분하면 f가 되는지 확인 | 출발점은 몰라요 — C를 꼭 붙여요"), antiDraw, { mt: "부정적분 — 적분상수 C" }),
  "h2-2-14:j": S("끝 눈금에서 시작 눈금을 빼기", C("시작 눈금 F(a)에서 물을 받기 시작 | 구간 [a, b] 동안 받으면 | 끝 눈금 F(b) | 받은 양 = F(b) − F(a) — 정적분은 하나의 수"), C("시작 눈금 F(a)에서 물을 받기 시작 | 구간 [a, b] 동안 | 끝 눈금 F(b) | 받은 양 = F(b) − F(a)"), jarDraw, { mt: "정적분 — 받은 양" }),
  "h2-2-15:a": S("곡선 아래를 타일로", C("곡선으로 둘러싸인 영역의 넓이는? | 타일을 채워 보면 | 위 함수에서 아래 함수를 빼서 적분 | 직선 도형만 재던 넓이가 곡선 영역까지"), C("곡선 아래 넓이는? | 타일을 채워 보면 | 타일을 한없이 가늘게 — 곡선 아래 딱 | 위 함수에서 아래 함수를 빼서 적분"), areaDraw, { mt: "넓이 — 위 함수 − 아래 함수" }),
};
