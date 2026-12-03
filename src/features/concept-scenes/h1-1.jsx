// ashrain.out — 고1-1(공통수학1) 개념 장면(움직이는 그림) — 다항식 · 방정식과 부등식 · 경우의 수 · 행렬
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, check, cross, tv, scene2, capList, polarS } from "./parts";

const parab = (Q, a, p, q, x0, x1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return Q(x, a * (x - p) ** 2 + q); });
const bowl = (d, pts, math, o = {}) => (math ? d.curve(pts, { color: o.color || "teal", w: 4.4, op: o.op ?? 1 })
  : <g opacity={o.op ?? 1}>{d.curve(pts, { color: "pig:ochre", w: 13 })}{d.curve(pts, { color: "line", w: 1.6, op: 0.7 })}</g>);
const box = (d, c, w, h, s, o = {}) => <g opacity={o.op ?? 1}>{d.poly([[c[0] - w / 2, c[1] + h / 2], [c[0] + w / 2, c[1] + h / 2], [c[0] + w / 2, c[1] - h / 2], [c[0] - w / 2, c[1] - h / 2]], { fill: o.fill || (d.art ? "pig:lapis" : "sky"), fo: d.art ? undefined : 0.16, k: 0.45, color: o.color || "line", w: o.lw || 2.6 })}{d.eq(c[0], c[1] + (o.size || 34) * 0.34, s, { size: o.size || 34, anchor: "middle", color: o.tc || "ink" })}</g>;

/* ══════════ 01 다항식의 정리 — 내림차순 기차 ══════════ */
const orderDraw = (math) => (t, d, A) => {
  const cars = [["−*x*", 1, "pig:verdi"], ["2*x*^{3}", 3, "pig:red"], ["*x*^{2}", 2, "pig:lapis"]];
  const deg = ease(t, A(1), A(1) + 700), up = ease(t, A(2), A(2) + 500), sl = ease(t, A(2) + 400, A(2) + 1400), dn = ease(t, A(2) + 1300, A(2) + 1800), fin = ease(t, A(3), A(3) + 900);
  // −x 칸만 들어 올려 맨 뒤로 — 나머지 두 칸은 레일 위로 한 칸씩 당겨진다
  const pos = [[lerp(300, 700, sl), -150 * (up - dn)], [lerp(500, 300, sl), 0], [lerp(700, 500, sl), 0]];
  return <g>
    {d.line([[60, 470], [900, 470]], { color: "soft", w: 3 })}
    {!math && d.poly([[60, 470], [180, 470], [180, 370], [120, 370], [120, 340], [90, 340], [90, 370], [60, 390]], { fill: "pig:dark", k: 0.6, color: "line", w: 2.4 })}
    {cars.map(([s, dg, c], i) => { const [x, lift] = pos[i];
      return <g key={i}>
        {box(d, [x, 410 + lift], 170, 100, s, { fill: c, size: 36 })}
        {!math && [-50, 50].map((dx) => <g key={dx}>{d.circle([x + dx, 470 + lift], 16, { fill: "pig:dark", color: "line", w: 2 })}</g>)}
        {d.label([x, 330 + lift], `${dg}차`, { size: 24, color: "gold", op: deg })}
      </g>; })}
    {d.word([480, 140], "차수 높은 칸부터 — 내림차순", { size: 32, color: "gold", op: ease(t, A(2), A(2) + 800) })}
    {d.eq(480, 590, "2*x*^{3} + *x*^{2} − *x*", { size: 40, anchor: "middle", color: "ink", op: fin })}
  </g>;
};

/* ══════════ 02 나머지정리 — 대입 한 번 ══════════ */
const remDraw = (math) => (t, d, A) => {
  const feed = ease(t, A(1), A(1) + 1200), out = ease(t, A(2), A(2) + 900, E.drop), fin = ease(t, A(3), A(3) + 900);
  const ball = lerp2([160, 230], [480, 300], feed), ox = math ? 690 : 650;
  return <g>
    {math ? box(d, [480, 400], 260, 160, "*f*(*x*)", { size: 44 }) : P.Juicer(d, [480, 520], 240, { label: "f", spin: t / 70 })}
    {d.eq(480, 76, "*f*(*x*) = *x*^{3} − 2*x* + 1", { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(480, 126, "*x* − 2 로 나눈 나머지는?", { size: 26, anchor: "middle", color: "soft" })}
    {feed < 1 && <g>{d.circle(ball, 30, { fill: "pig:yellow", fo: 0.3, k: 0.7, color: "gold", w: 2.6 })}{d.label(ball, "2", { size: 30 })}</g>}
    {out > 0 && <g>{d.circle([ox, lerp(420, 530, out)], 34, { fill: "pig:red", fo: 0.3, k: 0.7, color: "coral", w: 2.6 })}{d.label([ox, lerp(420, 530, out)], "5", { size: 32 })}</g>}
    {d.eq(480, 196, "*f*(2) = 8 − 4 + 1 = 5", { size: 36, anchor: "middle", color: "gold", op: out })}
    {d.word([480, 612], "세로셈 없이 대입 한 번 — 나머지정리", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 03 인수정리 · 조립제법 — 부품 셋 ══════════ */
const synDraw = (math) => (t, d, A) => {
  const f1 = ease(t, A(1), A(1) + 800), sy = ease(t, A(2), A(2) + 1400, E.lin), sp = ease(t, A(3), A(3) + 1200);
  const X0 = 300, dx = 110, Y = 170;
  const top = [1, -3, -1, 3], mid2 = [null, 1, -2, -3], bot = [1, -2, -3, 0];
  const show = (i) => clamp(sy * 4 - i), num = (v) => `${v < 0 ? "−" : ""}${Math.abs(v)}`;
  const parts = [["*x* − 1", "pig:red"], ["*x* − 3", "pig:lapis"], ["*x* + 1", "pig:verdi"]];
  // 그림판: 머리 · 몸통 · 다리 세 부품이 쌓인 로봇 → 쪼개지면 아래 줄로 내려앉는다
  const robo = [[800, 250, 110, 80], [800, 345, 150, 110], [800, 445, 130, 90]];
  const rect = (x, y, w, h) => [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]];
  return <g>
    {d.eq(480, 80, "*x*^{3} − 3*x*^{2} − *x* + 3", { size: 38, anchor: "middle", color: "ink" })}
    {d.eq(480, 130, "*f*(1) = 1 − 3 − 1 + 3 = 0 → (*x* − 1) 이 인수", { size: 26, anchor: "middle", color: "teal", op: f1 })}
    <g opacity={sy > 0 ? 1 - sp * 0.85 : 0}>
      {d.label([X0 - 70, Y + 60], "1", { size: 30, color: "coral" })}
      {d.line([[X0 - 40, Y + 30], [X0 - 40, Y + 150]], { color: "line", w: 2.4 })}{d.line([[X0 - 40, Y + 150], [X0 + 3 * dx + 50, Y + 150]], { color: "line", w: 2.4 })}
      {top.map((v, i) => <g key={i}>{d.label([X0 + i * dx, Y + 60], num(v), { size: 30 })}</g>)}
      {mid2.map((v, i) => v == null ? null : <g key={i} opacity={show(i)}>{d.label([X0 + i * dx, Y + 120], num(v), { size: 28, color: "soft" })}</g>)}
      {bot.map((v, i) => <g key={i} opacity={show(i)}>{d.label([X0 + i * dx, Y + 190], num(v), { size: 30, color: i === 3 ? "gold" : "ink" })}</g>)}
      {d.eq(X0 + 1.5 * dx, Y + 240, "몫 *x*^{2} − 2*x* − 3", { size: 26, anchor: "middle", color: "teal", op: show(3) })}
    </g>
    {parts.map(([s, c], i) => {
      const [rx, ry, rw, rh] = math ? [480, 470, 200, 80] : robo[i];
      const x = lerp(rx, 220 + i * 260, sp), y = lerp(ry, 470, sp), w = lerp(rw, 200, sp), h = lerp(rh, 80, sp);
      return <g key={i} opacity={math ? sp : 1}>
        {math ? box(d, [x, y], w, h, s, { size: 32 }) : <>{d.poly(rect(x, y, w, h), { fill: c, color: "line", w: 2.6 })}{d.eq(x, y + 11, s, { size: 30, anchor: "middle", op: sp })}</>}
      </g>; })}
    {!math && <g opacity={1 - sp}>
      {d.line([[800, 210], [800, 182]], { color: "line", w: 3 })}{d.dot([800, 178], { r: 8, color: "gold" })}
      {d.dot([776, 246], { r: 9, color: "gold" })}{d.dot([824, 246], { r: 9, color: "gold" })}
      {d.line([[725, 320], [688, 378]], { color: "line", w: 6 })}{d.line([[875, 320], [912, 378]], { color: "line", w: 6 })}
      {d.word([800, 540], "3차식 로봇", { size: 24, color: "soft" })}
    </g>}
    {d.eq(480, 600, "= (*x* − 1)(*x* − 3)(*x* + 1)", { size: 34, anchor: "middle", color: "gold", op: sp })}
  </g>;
};

/* ══════════ 04 복소수 — 수직으로 세운 사다리 ══════════ */
const imagDraw = (math) => (t, d, A) => {
  const O = [420, 450], u = 110, lad = ease(t, A(1), A(1) + 1000), i1 = ease(t, A(2), A(2) + 600), i2 = ease(t, A(2) + 700, A(2) + 1300), fin = ease(t, A(3), A(3) + 900);
  const nl = d.numberLine({ x0: O[0] - 3 * u, x1: O[0] + 4 * u, y: O[1], from: -3, to: 4, size: 24 });
  return <g>
    {nl.node}
    {d.eq(780, 120, "*x*^{2} = −1", { size: 40, anchor: "middle", color: "ink" })}
    {d.word([780, 175], "수직선 위에는 답이 없어요", { size: 24, color: "coral", op: fade(t, 600, A(1) + 600) })}
    {math ? d.arrow([O[0], O[1]], [O[0], lerp(O[1], O[1] - 3.3 * u, lad)], { color: "lilac", w: 3.4, h: 15 }) : P.Ladder(d, [O[0], O[1]], [O[0], lerp(O[1], O[1] - 3.2 * u, lad)], { w: 40, n: 6 })}
    {[[1, i1, "*i*"], [2, i2, "2*i*"]].map(([k, o, s]) => <g key={k} opacity={o}>{d.dot([O[0], O[1] - k * u], { r: 10, color: "gold" })}{d.label([O[0] + 50, O[1] - k * u], s, { size: 34, color: "gold", anchor: "start" })}</g>)}
    {d.word([O[0] + 60, O[1] - 3.3 * u], "허수축", { size: 28, color: "lilac", anchor: "start", op: fin })}
    {d.word([780, 560], "새 방향에 새 수를 놓아요", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 05 이차방정식의 허근 ══════════ */
const cplxRootDraw = (math) => (t, d, A) => {
  const O = [300, 540], u = 60, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-3.2, 5.2], yr: [-1, 7.6], labels: false });
  const no = ease(t, A(1), A(1) + 800), im = ease(t, A(2), A(2) + 1000), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {ax.node}
    {bowl(d, parab(Q, 1, 1, 4, -0.85, 2.85), math)}
    {d.dot(Q(1, 4), { r: 8, color: "gold" })}
    <g opacity={no}>{d.line([Q(1, 3.8), Q(1, 0.15)], { color: "coral", w: 2.6, dash: "7 7" })}{d.word([Q(1, 2)[0] + 18, Q(1, 2)[1]], "x축에 닿지 않아요", { size: 22, color: "coral", anchor: "start" })}</g>
    {d.eq(760, 100, "*x*^{2} − 2*x* + 5 = 0", { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(760, 160, "*D* = 4 − 20 = −16 < 0", { size: 28, anchor: "middle", color: "coral", op: no })}
    {d.word([760, 216], "중3: 해가 없다", { size: 26, color: "coral", op: no * (1 - im) })}
    <g opacity={im}>{d.plate(600, 190, 320, 110)}{d.eq(760, 262, "*x* = 1 ± 2*i*", { size: 40, anchor: "middle", color: "gold" })}</g>
    {d.word([760, 336], "허근 두 개", { size: 28, color: "gold", op: im })}
    {!math && <g opacity={fin}>{d.word([760, 420], "실수 계수 이차방정식은", { size: 26, color: "gold" })}{d.word([760, 462], "반드시 근을 가져요", { size: 26, color: "gold" })}</g>}
  </g>;
};

/* ══════════ 06 근과 계수의 관계 — 주머니 속은 몰라도 ══════════ */
const vietaDraw = (math) => (t, d, A) => {
  const sum = ease(t, A(1), A(1) + 900), prod = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const B = P.Balance(d, [480, 560], 300, { tilt: 0 });
  return <g>
    {d.eq(480, 90, "2*x*^{2} − 6*x* + 4 = 0", { size: 38, anchor: "middle", color: "ink" })}
    {math ? <g>
      {d.eq(480, 220, "α + β = −{*b*/*a*} = 3", { size: 40, anchor: "middle", color: "teal", op: sum })}
      {d.eq(480, 330, "αβ = {*c*/*a*} = 2", { size: 40, anchor: "middle", color: "coral", op: prod })}
    </g> : <g opacity={sum}>
      {B.node}
      {P.Pouch(d, [B.pan(-1)[0] - 34, B.pan(-1)[1] - 4], 60, { label: "α" })}{P.Pouch(d, [B.pan(-1)[0] + 34, B.pan(-1)[1] - 4], 60, { label: "β", color: "pig:lapis" })}
      {[0, 1, 2].map((i) => <g key={i}>{P.Weight(d, [B.pan(1)[0] - 40 + i * 40, B.pan(1)[1] - 4], 34)}</g>)}
      {d.eq(480, 180, "α + β = 3", { size: 36, anchor: "middle", color: "teal" })}
    </g>}
    {!math && <g opacity={prod}>{d.plate(620, 220, 280, 70)}{d.eq(760, 266, "αβ = 2", { size: 34, anchor: "middle", color: "coral" })}</g>}
    {d.word([480, math ? 470 : 620], "풀지 않고 합과 곱을 — 근과 계수의 관계", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 07 이차함수와 직선 — 사발에 자 걸치기 ══════════ */
const bowlLineDraw = (math) => (t, d, A) => {
  const O = [480, 470], u = 60, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const k = tv(t, math ? [[0, 3], [A(2), 3], [A(2) + 900, 0], [A(3), 0], [A(3) + 900, -1.6]] : [[0, 3], [A(1), 3], [A(1) + 900, 0], [A(2), 0], [A(2) + 900, -1.6]]);
  const xs = k > 0.02 ? [-Math.sqrt(k), Math.sqrt(k)] : Math.abs(k) <= 0.02 ? [0] : [];
  return <g>
    {bowl(d, parab(Q, 1, 0, 0, -2.6, 2.6), math)}
    {math ? d.line([Q(-4, k), Q(4, k)], { color: "lilac", w: 3.4 }) : P.Ruler(d, [O[0], Q(0, k)[1] - 12], 520, { th: 24 })}
    {xs.map((x, i) => <g key={i}>{d.dot(Q(x, k), { r: 10, color: xs.length === 1 ? "gold" : "coral" })}</g>)}
    {d.plate(40, 40, 330, 110)}
    {d.eq(205, 90, `만나는 점 ${xs.length}개`, { size: 32, anchor: "middle", color: xs.length === 2 ? "coral" : xs.length ? "gold" : "soft" })}
    {d.eq(205, 134, xs.length === 2 ? "*D* > 0" : xs.length ? "*D* = 0" : "*D* < 0", { size: 28, anchor: "middle", color: "ink" })}
    {d.word([800, 150], "판별식 하나로 세 갈래", { size: 26, color: "gold", op: ease(t, A(math ? 4 : 3), A(math ? 4 : 3) + 900) })}
  </g>;
};

/* ══════════ 08 제한된 범위의 최대 · 최소 — 울타리 ══════════ */
const fenceRangeDraw = (math) => (t, d, A) => {
  const O = [200, 540], u = 66, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-1, 6.2], yr: [-0.6, 7], labels: true, size: 20 });
  const sh = ease(t, A(2), A(2) + 1300), lo = lerp(0, 3, sh), hi = lerp(3, 4, sh);
  const vIn = lo <= 2 && 2 <= hi, mx = vIn ? 2 : lo, my = (mx - 2) ** 2 + 1, M = Q(mx, my);
  const pts = parab(Q, 1, 2, 1, lo, hi, 30);
  return <g>
    {ax.node}
    {bowl(d, parab(Q, 1, 2, 1, -0.3, 4.4), math, { op: 0.3 })}
    {d.fillShape([Q(lo, 0), ...pts, Q(hi, 0)], { color: d.art ? "pig:green" : "teal", k: 0.2, fo: d.art ? undefined : 0.12 })}
    {bowl(d, pts, math)}
    {[lo, hi].map((x, i) => <g key={i}>{math ? d.line([Q(x, -0.3), Q(x, 6.6)], { color: "coral", w: 3, dash: "8 6" }) : <>{d.line([Q(x, 0), Q(x, 1.6)], { color: "pig:wood", w: 8 })}{d.line([Q(x, 1.6), Q(x, 0)], { color: "line", w: 1.4 })}</>}</g>)}
    {!math && d.line([Q(lo, 1.2), Q(hi, 1.2)], { color: "pig:wood", w: 5, op: 0.7 })}
    {d.line([M, Q(0, my)], { color: "gold", w: 2.4, dash: "6 6" })}
    <circle cx={M[0]} cy={M[1]} r={26} fill={d.col("gold")} fillOpacity={0.22} />{d.dot(M, { r: 11, color: "gold" })}
    {d.plate(620, 36, 316, 214)}
    {d.word([778, 80], vIn ? "꼭짓점이 울타리 안" : "꼭짓점이 울타리 밖", { size: 24, color: vIn ? "teal" : "coral" })}
    {d.word([778, 120], vIn ? "→ 꼭짓점이 최솟값" : "→ 울타리 끝이 최솟값", { size: 24, color: vIn ? "teal" : "coral" })}
    {d.eq(778, 172, "*y* = (*x* − 2)^{2} + 1", { size: 28, anchor: "middle", color: "soft" })}
    {d.eq(778, 226, `최솟값 = ${Math.round(my * 10) / 10}`, { size: 30, anchor: "middle", color: "gold" })}
  </g>;
};

/* ══════════ 09 삼차방정식과 사차방정식 — 인형 속 인형 ══════════ */
const dollEqDraw = (math) => (t, d, A) => {
  const o1 = ease(t, A(1), A(1) + 1100), o2 = ease(t, A(2), A(2) + 1100), fin = ease(t, A(3), A(3) + 900);
  const D = (at, s, c, lab, op, sz = 26) => <g opacity={op}>{math ? box(d, [at[0], at[1] - s / 2], s * 0.7, s * 0.7, lab, { size: sz }) : <>{P.Doll(d, at, s, { color: c })}{d.eq(at[0], at[1] - s * 0.27, lab, { size: sz, anchor: "middle" })}</>}</g>;
  return <g>
    {D([480, 560], 300, "pig:red", "3차", 1 - o1, 34)}
    {D(lerp2([480, 560], [260, 580], o1), 190, "pig:lapis", "*x* − 1", o1)}
    {D(lerp2([480, 560], [660, 580], o1), 230, "pig:verdi", "2차", o1 * (1 - o2))}
    {D(lerp2([660, 580], [600, 600], o2), 160, "pig:yellow", "*x* − 2", o2, 24)}
    {D(lerp2([660, 580], [800, 600], o2), 160, "pig:ochre", "*x* − 3", o2, 24)}
    {d.eq(480, 90, "*x*^{3} − 6*x*^{2} + 11*x* − 6 = 0", { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(480, 150, "(*x* − 1)(*x*^{2} − 5*x* + 6) = 0", { size: 30, anchor: "middle", color: "teal", op: o1 * (1 - o2) })}
    {d.eq(480, 150, "(*x* − 1)(*x* − 2)(*x* − 3) = 0", { size: 30, anchor: "middle", color: "gold", op: o2 })}
    {d.word([480, 220], "인수분해로 차수를 낮춰 아는 문제로", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 10 연립이차방정식 — 바퀴와 자의 교점 ══════════ */
const circLineDraw = (math) => (t, d, A) => {
  const O = [360, 340], u = 46, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-6.4, 6.4], yr: [-6.2, 6.4], labels: false });
  const ln = ease(t, A(1) - 1600, A(1)), pts = ease(t, A(1), A(1) + 800), sub = ease(t, A(math ? 3 : 2), A(math ? 3 : 2) + 900), sol = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  return <g>
    {ax.node}
    {math ? d.circle(O, 5 * u, { color: "teal", w: 4 }) : P.Wheel(d, O, 5 * u, { spin: t / 40 })}
    {math ? d.line([Q(-6, -5), Q(5.2, 6.2)], { color: "coral", w: 3.4, p: ln }) : <g opacity={ln}>{P.Ruler(d, mid(Q(-6, -5), Q(5.2, 6.2)), 720, { rot: -45, th: 18 })}</g>}
    <g opacity={pts}>{d.dot(Q(3, 4), { r: 10, color: "gold" })}{d.dot(Q(-4, -3), { r: 10, color: "gold" })}
      {d.label([Q(3, 4)[0] + 30, Q(3, 4)[1] - 16], "(3, 4)", { size: 26, color: "gold", anchor: "start", op: sol })}{d.label([Q(-4, -3)[0] - 20, Q(-4, -3)[1] + 30], "(−4, −3)", { size: 26, color: "gold", anchor: "end", op: sol })}</g>
    {d.plate(640, 60, 300, 230)}
    {d.eq(790, 110, "*x*^{2} + *y*^{2} = 25", { size: 28, anchor: "middle" })}{d.eq(790, 160, "*y* = *x* + 1", { size: 28, anchor: "middle" })}
    {d.eq(790, 220, "*x*^{2} + (*x* + 1)^{2} = 25", { size: 24, anchor: "middle", color: "teal", op: sub })}
    {d.eq(790, 266, "*x* = 3 또는 −4", { size: 26, anchor: "middle", color: "gold", op: sol })}
  </g>;
};

/* ══════════ 11 연립일차부등식 — 겹친 밧줄 ══════════ */
const ropeIneqDraw = (math) => (t, d, A) => {
  const X = { x0: 120, u: 70, y: 430 }, px = (v) => X.x0 + v * X.u;
  const nl = d.numberLine({ x0: px(0), x1: px(10), y: X.y, from: 0, to: 10, size: 22 });
  const r1 = ease(t, A(1) - 1400, A(1) + 200), r2 = ease(t, A(2) - 1400, A(2) + 200), ov = ease(t, A(3) - 800, A(3) + 400);
  // 그림판 밧줄 — 굵은 황토 줄에 꼬임 무늬
  const rope = (a, b, y, c, p) => { if (p <= 0) return null; const e = [px(a) + (px(b) - px(a)) * p, y];
    return math ? d.line([[px(a), y], e], { color: c, w: 6 }) : <g>{d.line([[px(a), y], e], { color: "pig:ochre", w: 11 })}{d.line([[px(a), y], e], { color: c, w: 3, dash: "3 9" })}</g>; };
  return <g>
    {nl.node}
    {rope(3, 10.3, 330, "teal", r1)}<g opacity={r1}>{d.circle([px(3), 330], 10, { fill: "teal", fo: 1, color: "teal", w: 2 })}{d.label([px(7), 296], "*x* ≥ 3", { size: 30, color: "teal" })}</g>
    {rope(6, -0.3, 250, "coral", r2)}<g opacity={r2}>{d.circle([px(6), 250], 10, { fill: "coral", fo: 1, color: "coral", w: 2 })}{d.label([px(2.5), 216], "*x* ≤ 6", { size: 30, color: "coral" })}</g>
    <g opacity={ov}>{d.line([[px(3), X.y], [px(6), X.y]], { color: "gold", w: 12, op: 0.7 })}{d.line([[px(3), 250], [px(3), X.y]], { color: "gold", w: 2, dash: "5 6" })}{d.line([[px(6), 250], [px(6), X.y]], { color: "gold", w: 2, dash: "5 6" })}
      {d.eq(px(4.5), 540, "3 ≤ *x* ≤ 6", { size: 40, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 12 절댓값 부등식 — 목줄 3칸 ══════════ */
const absIneqDraw = (math) => (t, d, A) => {
  const X = { x0: 130, u: 70, y: 450 }, px = (v) => X.x0 + (v + 5) * X.u;
  const nl = d.numberLine({ x0: px(-5), x1: px(5), y: X.y, from: -5, to: 5, size: 22 });
  const v = tv(t, [[0, 0], [A(1) - 1300, 0], [A(1) + 200, -2.9], [A(math ? 1 : 2) + 400, -2.9], [A(math ? 1 : 2) + 2400, 2.9]]);
  const span = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900), runs = t > A(1) - 1300 && t < A(math ? 1 : 2) + 2400;
  return <g>
    {nl.node}
    {math ? d.dot([px(0), X.y], { r: 9, color: "line" }) : P.House(d, [px(0), X.y - 4], 90)}
    {d.line([[px(0), X.y - 40], [px(v), X.y - 40]], { color: math ? "coral" : "ju", w: 3 })}
    {math ? d.dot([px(v), X.y - 40], { r: 10, color: "coral" }) : P.Puppy(d, [px(v) - 14, X.y - 4], 66, { face: v < 0 ? -1 : 1, run: runs ? (t / 260) % 1 : null })}
    <g opacity={span}>{d.line([[px(-3), X.y], [px(3), X.y]], { color: "gold", w: 12, op: 0.7 })}{[-3, 3].map((x) => <g key={x}>{d.circle([px(x), X.y], 10, { color: "gold", w: 3 })}</g>)}
      {d.eq(480, 570, "−3 < *x* < 3", { size: 40, anchor: "middle", color: "gold" })}</g>
    {d.eq(480, 140, "|*x*| < 3", { size: 44, anchor: "middle", color: "ink" })}
    {d.word([480, 200], "절댓값은 0 에서의 거리", { size: 26, color: "soft", op: span })}
  </g>;
};

/* ══════════ 13 이차부등식 — 물에 잠긴 사발 ══════════ */
const sinkDraw = (math) => (t, d, A) => {
  const O = [480, 300], u = 40, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const water = ease(t, A(1), A(1) + 900), sec = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const pts = parab(Q, 1, 0.5, -6.25, -3, 4), under = parab(Q, 1, 0.5, -6.25, -2, 3, 30);
  const lake = [[0, 300], [960, 300], [960, 640], [0, 640]];
  return <g>
    <g opacity={water}>{math ? d.wash(lake, { color: "sky", fo: 0.16 }) : d.fillShape(lake, { color: "pig:lapis", k: 0.3 })}</g>
    {d.line([[0, 300], [960, 300]], { color: math ? "line" : "pig:lapis", w: math ? 3 : 5 })}
    {d.word([900, 286], "수면", { size: 22, color: "soft", op: water })}
    {bowl(d, pts, math)}
    <g opacity={sec}>{d.wash(under, { color: "gold", fo: 0.35 })}{d.line([Q(-2, 0), Q(3, 0)], { color: "gold", w: 10, op: 0.8 })}
      {d.label([Q(-2, 0)[0] - 40, 338], "−2", { size: 28, color: "gold" })}{d.label([Q(3, 0)[0] + 40, 338], "3", { size: 28, color: "gold" })}</g>
    {d.eq(200, 90, "*x*^{2} − *x* − 6 < 0", { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(200, 150, "−2 < *x* < 3", { size: 36, anchor: "middle", color: "gold", op: sec })}
    {d.word([790, 200], "잠긴 구간이 부등식의 해", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 14 합의 법칙과 곱의 법칙 — 또는 · 그리고 ══════════ */
const orAndDraw = (math) => (t, d, A) => {
  const SH = ["pig:red", "pig:yellow", "pig:verdi"], PA = ["pig:lapis", "pig:wood"];
  const orO = ease(t, A(1), A(1) + 900), andO = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const items = [150, 260, 370, 530, 640].map((x) => [x, 160]);
  const ring = t >= A(1) && t < A(2) ? Math.floor((t - A(1)) / 520) % 5 : -1;
  const bez = (a, c, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * c[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * c[1] + k * k * b[1]]; });
  return <g>
    {SH.map((c, i) => <g key={i}>{math ? box(d, items[i], 90, 70, "ABC"[i], { size: 30 }) : P.Shirt(d, items[i], 90, { color: c })}</g>)}
    {PA.map((c, i) => <g key={i}>{math ? box(d, items[3 + i], 90, 70, `${i + 1}`, { size: 30 }) : P.Pants(d, [items[3 + i][0], 110], 100, { color: c })}</g>)}
    {ring >= 0 && d.circle(items[ring], 62, { color: "teal", w: 4 })}
    {[0, 1, 2].flatMap((i) => [0, 1].map((j) => { const k = i * 2 + j, op = ease(t, A(2) + k * 240, A(2) + k * 240 + 420);
      return <g key={k} opacity={op}>{d.curve(bez([items[i][0], 214], [(items[i][0] + items[3 + j][0]) / 2, 300], [items[3 + j][0], 214]), { color: "coral", w: 2.6 })}</g>; }))}
    <g opacity={orO}>{d.plate(80, 290, 360, 120)}{d.word([260, 325], "상의 또는 하의 하나", { size: 24, color: "teal" })}{d.eq(260, 385, "3 + 2 = 5", { size: 40, anchor: "middle", color: "teal" })}</g>
    <g opacity={andO}>{d.plate(500, 290, 380, 120)}{d.word([690, 325], "상의 그리고 하의 — 줄 6개", { size: 24, color: "coral" })}{d.eq(690, 385, "3 × 2 = 6", { size: 40, anchor: "middle", color: "coral" })}</g>
    {d.word([480, 500], "'또는'은 더하고, '잇달아'는 곱해요", { size: 30, color: "gold", op: fin })}
    {d.word([480, 560], "합의 법칙 · 곱의 법칙", { size: 26, color: "soft", op: fin })}
  </g>;
};

/* ══════════ 15 순열 — 시상대 자리 바꾸기 ══════════ */
const PERM = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
const podiumDraw = (math) => (t, d, A) => {
  const on = ease(t, A(1), A(1) + 300), idx = Math.min(5, Math.max(0, Math.floor((t - A(1)) / ((A(math ? 2 : 3) - A(1)) / 6)))), p = PERM[t < A(1) ? 0 : idx];
  const steps = [[480, 400, 150], [300, 440, 110], [660, 470, 80]], col = { A: "pig:red", B: "pig:lapis", C: "pig:verdi" };
  return <g>
    {steps.map(([x, y], i) => <g key={i}>{d.poly([[x - 85, 560], [x + 85, 560], [x + 85, y], [x - 85, y]], { fill: "pig:ochre", fo: d.art ? undefined : 0.2, k: 0.4, color: "line", w: 2.4 })}{d.label([x, (y + 560) / 2], `${i + 1}`, { size: 34, color: "ink" })}</g>)}
    {p.split("").map((k, i) => { const [x, y] = steps[i]; return <g key={k}>{math ? <>{d.circle([x, y - 44], 34, { color: "teal", w: 3, fill: "teal", fo: 0.15 })}{d.label([x, y - 44], k, { size: 32 })}</> : <>{P.Kid(d, [x, y], 110, { color: col[k], arms: i === 0 ? "up" : null })}{d.label([x, y - 130], k, { size: 28, color: "gold" })}</>}</g>; })}
    <g opacity={on}>{d.plate(60, 40, 240, 300)}{PERM.map((s, i) => <g key={s} opacity={i <= idx ? 1 : 0.15}>{d.eq(180, 84 + i * 44, s, { size: 30, anchor: "middle", color: i === idx ? "gold" : "ink" })}</g>)}</g>
    {d.eq(760, 150, "₃P₃ = 3! = 6", { size: 40, anchor: "middle", color: "gold", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900) })}
    {d.word([760, 210], "순서가 전부 — 순열", { size: 26, color: "soft", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900) })}
  </g>;
};

/* ══════════ 16 조합 — 바구니 안은 똑같아요 ══════════ */
const combDraw = (math) => (t, d, A) => {
  // 그림판: 사과 → 배 / 배 → 사과 를 따로 담는다(자막 0 · 1) · 수식판: 첫 자막 안에 둘 다
  const T = math ? [200, 900, 1300, 2000] : [300, 1300, A(1), A(1) + 1000], dr = 700;
  const [a1, a2, b1, b2] = T.map((s) => ease(t, s, s + dr));
  const same = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900), plate = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900), last = ease(t, A(3), A(3) + 900);
  const pool = { apple: [400, 110], pear: [480, 110], orange: [560, 110] };
  const into = (k, from, bx, slot) => lerp2(from, [bx - 30 + slot * 60, 500], k);
  const fruit = (F, k, from, bx, slot, s0) => <g opacity={ease(t, s0 - 400, s0)}>{F(d, into(k, from, bx, slot), 58)}</g>;
  return <g>
    {d.word([480, 52], "사과 · 배 · 귤 중 두 개", { size: 22, color: "soft" })}
    <g opacity={0.5}>{P.Apple(d, pool.apple, 46)}{P.Pear(d, pool.pear, 46)}{P.Orange(d, pool.orange, 46)}</g>
    {P.Basket(d, [270, 560], 210)}{P.Basket(d, [690, 560], 210)}
    {fruit(P.Apple, a1, pool.apple, 270, 0, T[0])}{fruit(P.Pear, a2, pool.pear, 270, 1, T[1])}
    {fruit(P.Pear, b1, pool.pear, 690, 0, T[2])}{fruit(P.Apple, b2, pool.apple, 690, 1, T[3])}
    {d.word([270, 616], "사과 → 배", { size: 24, color: "soft" })}{d.word([690, 616], "배 → 사과", { size: 24, color: "soft", op: ease(t, T[2] - 400, T[2]) })}
    {d.word([480, 240], "바구니 안은 똑같아요", { size: 30, color: "gold", op: same })}
    {d.eq(480, 540, "=", { size: 60, anchor: "middle", color: "gold", op: same })}
    <g opacity={plate}>{d.plate(230, 284, 500, 130)}{d.eq(480, 340, "₃C₂ = {₃P₂/2!} = {6/2} = 3", { size: 32, anchor: "middle", color: "ink" })}
      {d.word([480, 392], "순서 없는 뽑기 — 조합", { size: 24, color: "gold", op: math ? last : 1 })}</g>
  </g>;
};

/* ══════════ 17 행렬 — 표를 하나의 대상으로 ══════════ */
const matDraw = (math) => (t, d, A) => {
  const vals = [[3, 5, 2], [4, 1, 6]], g0 = ease(t, 300, 1200), rc = ease(t, A(1), A(1) + 900), br = ease(t, A(2), A(2) + 1100), fin = ease(t, A(math ? 2 : 3) + (math ? 900 : 0), A(math ? 2 : 3) + (math ? 1800 : 900));
  const X0 = 300, Y0 = 220, cw = 120, rh = 90, X1 = X0 + 3 * cw, Y1 = Y0 + 2 * rh;
  return <g>
    <g opacity={g0}>
      {vals.map((r, i) => r.map((v, j) => { const q = [[X0 + j * cw, Y0 + i * rh], [X0 + (j + 1) * cw, Y0 + i * rh], [X0 + (j + 1) * cw, Y0 + (i + 1) * rh], [X0 + j * cw, Y0 + (i + 1) * rh]];
        return <g key={`${i}${j}`}>{d.line(q, { closed: true, color: "line", w: 2, op: 1 - br })}{d.label([X0 + (j + 0.5) * cw, Y0 + (i + 0.5) * rh], `${v}`, { size: 34 + 6 * br })}</g>; }))}
    </g>
    <g opacity={rc * (1 - br)}>{d.word([X0 - 60, Y0 + rh / 2], "1행", { size: 24, color: "teal" })}{d.word([X0 - 60, Y0 + 1.5 * rh], "2행", { size: 24, color: "teal" })}{[0, 1, 2].map((j) => <g key={j}>{d.word([X0 + (j + 0.5) * cw, Y0 - 30], `${j + 1}열`, { size: 24, color: "coral" })}</g>)}</g>
    {d.curve([[X0 + 6, Y0 - 18], [X0 - 22, (Y0 + Y1) / 2], [X0 + 6, Y1 + 18]], { color: "ink", w: 4.4, p: br })}
    {d.curve([[X1 - 6, Y0 - 18], [X1 + 22, (Y0 + Y1) / 2], [X1 - 6, Y1 + 18]], { color: "ink", w: 4.4, p: br })}
    {d.word([480, 520], "2 × 3 행렬 — 표가 하나의 수학 대상으로", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 18 행렬의 연산 — 순서를 바꾸면 다른 답 ══════════ */
const matMulDraw = (math) => (t, d, A) => {
  const ab = ease(t, 300, 1600, E.drop), ba1 = ease(t, A(2) - 600, A(2) + 300), ba2 = ease(t, A(2) + 400, A(2) + 1200, E.drop), fin = ease(t, A(3), A(3) + 900);
  // BA: 땅의 모자 위로 눈덩이가 떨어져 모자를 누른다(눈덩이 밑면이 모자 꼭대기에 닿는 만큼)
  const by = lerp(-90, 458, ba2), hatTop = 552 - 55, squash = clamp((by + 80 - hatTop) / (538 - hatTop));
  return <g>
    {!math && <g>
      {d.line([[60, 552], [900, 552]], { color: "soft", w: 3 })}
      {d.circle([260, 470], 80, { fill: "pig:white", k: 0.85, color: "line", w: 2.4 })}{P.Hat(d, [260, lerp(100, 392, ab)], 100)}
      {d.word([260, 600], "AB", { size: 30, color: "teal" })}
      {ba1 > 0 && <g>{d.circle([700, by], 80, { fill: "pig:white", k: 0.85, color: "line", w: 2.4 })}</g>}
      {P.Hat(d, [700, 552], 100, { squash })}
      {d.word([700, 600], "BA", { size: 30, color: "coral", op: ba1 })}
    </g>}
    {math && <g>
      {d.eq(480, 110, "*A* = ⟦1, 1; 0, 1⟧,  *B* = ⟦1, 0; 1, 1⟧", { size: 34, anchor: "middle" })}
      {d.eq(260, 330, "*AB* = ⟦2, 1; 1, 1⟧", { size: 40, anchor: "middle", color: "teal", op: ab })}
      {d.eq(700, 330, "*BA* = ⟦1, 1; 1, 2⟧", { size: 40, anchor: "middle", color: "coral", op: ba1 })}
    </g>}
    {d.eq(480, math ? 480 : 120, "*AB* ≠ *BA*", { size: 48, anchor: "middle", color: "gold", op: fin })}
    {d.word([480, math ? 550 : 180], "순서가 바뀌면 다른 답 — 교환법칙 불성립", { size: 26, color: "gold", op: fin })}
  </g>;
};

const S = scene2, C = capList;
export const SCENES = {
  "h1-1-01:t": S("차수 높은 칸부터 — 내림차순", C("항들이 뒤죽박죽 — −x, 2x³, x² | 차수 높은 칸부터 앞에 — 내림차순 | 2x³, x², −x 순서로 다시 이어요 | 고등 계산의 기본자세"), C("항들이 뒤죽박죽 | 차수를 보면 1, 3, 2 | 높은 차수부터 다시 이어요 | 내림차순 — 고등 계산의 기본자세"), orderDraw, { mt: "다항식의 정리 — 내림차순" }),
  "h1-1-02:j": S("대입 한 번 — 나머지정리", C("f(x)를 x − 2로 나눈 나머지는? | 기계에 2를 넣으면 | f(2) = 5 — 나머지가 떨어져요 | 세로셈 없이 대입 한 번 — 나머지정리"), C("세로셈 없이 나머지를 알 수 있을까 | x = 2를 기계에 넣으면 | f(2) = 5 | 나머지가 그대로 떨어져요"), remDraw, { mt: "나머지정리" }),
  "h1-1-03:r": S("3차식 로봇 — 부품 셋", C("3차식 로봇 — 더 큰 완성품 | f(1) = 0이면 x − 1이 인수 — 인수정리 | 조립제법으로 쪼개고 또 쪼개면 | (x−1)(x−3)(x+1) — 부품 셋"), C("3차식 로봇 | f(1) = 0이면 x − 1이 부품 | 조립제법으로 쪼개고 | 또 쪼개면 부품 셋"), synDraw, { mt: "인수정리와 조립제법" }),
  "h1-1-04:i": S("수직으로 세운 사다리 — 허수", C("x² = −1의 답은 수직선 위에 없어요 | 원점에 사다리를 세워 수직으로 | 한 칸 올라간 곳이 i, 두 칸이 2i | 허수축 — 새 방향에 새 수를 놓아요"), C("x² = −1 — 실수 중엔 답이 없어요 | 원점에서 수직으로 새 길 | 한 칸이 i, 두 칸이 2i | 허수축 — 새 방향에 새 수"), imagDraw, { mt: "허수 i — 새 방향의 수" }),
  "h1-1-05:v": S("땅에 못 닿는 포물선 — 허근", C("포물선이 땅에 못 닿아요 | 중3에서는 '해가 없다' | 복소수를 배운 지금은 허근 두 개 | 실수 계수 이차방정식은 반드시 근을 가져요"), C("포물선이 땅에 못 닿아요 | 중3에서는 '해가 없다' | 복소수를 배운 지금은 허근 두 개"), cplxRootDraw, { mt: "이차방정식의 허근" }),
  "h1-1-06:w": S("주머니 속은 몰라도 — 합과 곱", C("두 근 α, β — 주머니 속은 몰라요 | 저울은 합을 알려줘요 — α + β = −b/a | 계수는 곱도 알려줘요 — αβ = c/a | 풀지 않고 합과 곱을 — 근과 계수의 관계"), C("두 근이 무엇인지는 몰라요 | 합은 계수가 알려줘요 | 곱도 | 풀지 않고 합과 곱 — 근과 계수의 관계"), vietaDraw, { mt: "근과 계수의 관계" }),
  "h1-1-07:l": S("사발에 자 걸치기", C("사발에 자를 걸치면 두 점에서 만나요 | 내려서 바닥에 딱 닿으면 한 점 | 더 내리면 못 만나요 | 판별식 하나로 세 갈래"), C("사발에 자를 걸치면 | 두 점에서 만나고 | 내리면 한 점에서 스치고 | 더 내리면 못 만나요 | 판별식 하나로 세 갈래"), bowlLineDraw, { gm: 2400, mt: "이차함수와 직선의 위치 관계" }),
  "h1-1-08:m": S("울타리 안의 바닥", C("x의 범위가 울타리 — 안에서만 움직여요 | 바닥(꼭짓점)이 울타리 안이면 그 자리가 최솟값 | 울타리가 옮겨져 바닥이 밖이면? | 울타리 끝이 최솟값 — 양 끝 값을 비교해요"), C("x의 범위가 울타리 | 바닥이 울타리 안이면 그 자리가 최솟값 | 울타리가 옮겨져 바닥이 밖이면 | 끝값이 최솟값 — 양 끝을 비교"), fenceRangeDraw, { mt: "제한된 범위의 최대·최소" }),
  "h1-1-09:m": S("인형 속의 인형 — 차수 낮추기", C("3차 인형 하나 | 열어 보면 | 2차 하나와 1차 하나가 들어 있어요 | 인수분해로 차수를 낮춰 아는 문제로"), C("3차 인형 하나 | 열어 보면 1차와 2차 | 2차를 또 열면 1차 둘 | 인수분해로 차수를 낮춰요"), dollEqDraw, { mt: "삼차방정식 — 차수 낮추기" }),
  "h1-1-10:x": S("바퀴와 자의 교점", C("바퀴(원)에 자(직선)를 가로질러 대면 | 만나는 점 두 개 | 일차식을 대입해 문자 하나를 줄이면 | 교점의 좌표가 연립방정식의 해"), C("원에 직선을 가로질러 | 만나는 점 둘 | 교점 좌표가 연립방정식의 해 | 일차식을 대입해 문자 하나를 줄여요"), circLineDraw, { mt: "연립이차방정식" }),
  "h1-1-11:o": S("겹친 밧줄", C("부등식 하나가 밧줄 하나 | 수직선 위에 나란히 놓고 | 겹치는 부분만 남기면 | 3 ≤ x ≤ 6 — 연립부등식의 해"), C("부등식 하나가 밧줄 하나 | x ≥ 3 | x ≤ 6 | 겹치는 부분만 — 3 ≤ x ≤ 6"), ropeIneqDraw, { mt: "연립일차부등식" }),
  "h1-1-12:d": S("목줄 3칸", C("|x| < 3 — 집에서 목줄 3칸 | 왼쪽으로 3칸까지 | 오른쪽으로도 3칸까지 | −3 < x < 3 — 절댓값은 0에서의 거리"), C("집(0)에서 목줄 3칸 | 왼쪽도 오른쪽도 3칸까지 | −3 < x < 3 — 절댓값은 0에서의 거리"), absIneqDraw, { mt: "절댓값을 포함한 부등식" }),
  "h1-1-13:u": S("물에 잠긴 사발", C("포물선 사발을 물에 담그면 | 수면(x축) 아래 잠긴 부분이 있어요 | 잠긴 구간이 부등식의 해 — −2 < x < 3 | 그래프가 x축 아래에 있는 x의 범위"), C("포물선 사발 | 수면이 x축 | 잠긴 부분 — 그래프가 x축 아래 | 그 x의 범위가 부등식의 해"), sinkDraw, { mt: "이차부등식" }),
  "h1-1-14:c": S("또는 · 그리고", C("상의 3벌, 하의 2벌 | 상의 '또는' 하의 하나만 고르면 3 + 2 = 5 | 상의 '그리고' 하의를 함께 고르면 | 3 × 2 = 6 — '또는'은 더하고 '잇달아'는 곱해요"), C("상의 3벌, 하의 2벌 | 상의 '또는' 하의 하나만 — 5 | 상의 '그리고' 하의 — 6 | 합의 법칙, 곱의 법칙"), orAndDraw, { mt: "합의 법칙과 곱의 법칙" }),
  "h1-1-15:g": S("시상대 자리 바꾸기", C("같은 세 사람이 시상대에 | 자리를 바꾸면? | 다른 경우로 세요 — 순서가 전부 | 순열 3P3 = 6가지"), C("같은 세 사람 | 자리를 바꾸면 다른 경우 | 3! = 6 — 순열"), podiumDraw, { mt: "순열 — 순서가 전부" }),
  "h1-1-16:b": S("바구니 안은 똑같아요", C("사과 먼저, 배 나중에 담으면 | 배 먼저, 사과 나중에 담으면 | 바구니 안은 똑같아요 — 누가 먼저 들어갔든 | 순서 없는 뽑기가 조합"), C("사과 먼저, 배 나중 — 배 먼저, 사과 나중 | 바구니 안은 똑같아요 | 순서로 센 6을 2!로 나누면 3 | 순서 없는 뽑기가 조합"), combDraw, { mt: "조합 — 순서 없는 뽑기" }),
  "h1-1-17:t": S("표를 하나의 대상으로", C("칸마다 수를 하나씩 — 표 | 행(가로)과 열(세로)로 정리하고 | 통째로 괄호로 묶으면 | 행렬 — 표를 하나의 수학 대상으로"), C("칸마다 수 하나 — 표 | 행과 열로 정리하고 | 통째로 괄호로 묶으면 행렬"), matDraw, { mt: "행렬 — 행과 열" }),
  "h1-1-18:o": S("눈덩이와 모자 — AB ≠ BA", C("눈덩이 위에 모자 — AB | 모자 위에 눈덩이 — BA | 결과가 달라요 — 모자가 눌려 버렸죠 | 행렬 곱셈은 순서가 바뀌면 다른 답"), C("눈덩이 위에 모자 — AB | AB | 모자 위에 눈덩이 — BA | 결과가 달라요 — 교환법칙 불성립"), matMulDraw, { mt: "행렬의 곱셈 — AB ≠ BA" }),
};
