// ashrain.out — 고3-3(기하) 개념 장면(움직이는 그림) — 이차곡선 · 공간도형과 공간좌표 · 벡터
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 물건 모양은 예전 그림 파일(public/slots.json — 손전등 · 등대 · 젓가락 · 표지 기둥 · 작은 새 · 풍선 · 화살 …)을 보고 붓으로 다시 그렸다(props.jsx).
// 공간 장면은 시청각 콘텐츠의 3차원 사진기(display/core.js camera)로 비춰, 천천히 돌아보며 깊이를 느끼게 했다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp, rad, camera, add3, sub3, mul3, norm3, cross3, dot3 } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, check, cross, track, foot, polarS, angOf, angMark } from "./parts";

const deg = (r) => (r * 180) / Math.PI;
const pj = (cam, q) => { const r = cam.p(q); return [r[0], r[1]]; };
/** 3차원 직각 표시 — V 에서 단위벡터 u · v 쪽으로 한 변 s */
const right3 = (d, cam, V, u, v, s, o = {}) => {
  const a = add3(V, mul3(u, s)), b = add3(a, mul3(v, s)), c = add3(V, mul3(v, s));
  return d.line([a, b, c].map((q) => pj(cam, q)), { w: 2.6, color: "line", ...o });
};
/** 판(평행사변형) — 가운데 C, 반 변 벡터 u · v */
const quad3 = (C, u, v) => [add3(add3(C, u), v), add3(sub3(C, u), v), sub3(sub3(C, u), v), sub3(add3(C, u), v)];
/** 바닥(z 평면) — 칠 · 격자 · 테두리 */
const floor3 = (d, cam, { x0, x1, y0, y1, z = 0, op = 1, grid = true, fill = "pig:wood", k = 0.2, tint = "sky" }) => {
  if (op <= 0.001) return null;
  const c = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map((q) => pj(cam, q));
  const gl = [];
  if (grid) {
    for (let x = Math.ceil(x0); x <= x1; x++) gl.push(<g key={`x${x}`}>{d.line([pj(cam, [x, y0, z]), pj(cam, [x, y1, z])], { color: "soft", w: 1.2, op: 0.3 })}</g>);
    for (let y = Math.ceil(y0); y <= y1; y++) gl.push(<g key={`y${y}`}>{d.line([pj(cam, [x0, y, z]), pj(cam, [x1, y, z])], { color: "soft", w: 1.2, op: 0.3 })}</g>);
  }
  return (
    <g opacity={op}>
      {d.art ? d.fillShape(c, { color: fill, k }) : d.wash(c, { color: tint, op: 1, fo: 0.12 })}
      {gl}
      {d.line(c, { closed: true, color: "line", w: 2, op: 0.6 })}
    </g>
  );
};
/** 점들의 볼록 껍질(2차원) */
const hull = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
};
/** 시간표의 값 하나 — [[t, v], …] */
const tv = (t, ks) => track(t, ks.map(([a, v]) => [a, [v, 0]]))[0];

/* ══════════ 01 포물선 — 헤드라이트 속 전구 하나 ══════════ */
const PB = { V: [300, 320], p: 62 };
const parAt = (dy) => [PB.V[0] + (dy * dy) / (4 * PB.p), PB.V[1] + dy];
const parabDraw = (t, d, math, T) => {
  const F = [PB.V[0] + PB.p, PB.V[1]], DX = PB.V[0] - PB.p;
  const curve = Array.from({ length: 29 }, (_, i) => parAt(-210 + i * 15));
  const on = ease(t, T.on, T.on + 700), def = ease(t, T.def, T.def + 900), fin = ease(t, T.fin, T.fin + 900);
  const RAYS = [-168, -112, -56, 56, 112, 168];
  const ph = Math.max(0, t - T.def - 400) / 1500;
  const dyQ = -150 * Math.cos(ph);
  const Q = parAt(dyQ), H = [DX, Q[1]];
  const nrm = (dy) => { const v = [-1, dy / (2 * PB.p)], L = Math.hypot(v[0], v[1]); return [v[0] / L, v[1] / L]; };
  const shell = curve.map(([x, y]) => { const n = nrm(y - PB.V[1]); return [x + n[0] * 22, y + n[1] * 22]; });
  return (
    <g>
      {!math && <g opacity={ease(t, T.par + 500, T.par + 1500) * (1 - def * 0.7)}>{d.wash([parAt(-190), [940, parAt(-190)[1]], [940, parAt(190)[1]], parAt(190)], { color: "gold", fo: 0.14 })}</g>}
      {math ? <g>
        {d.line([[200, PB.V[1]], [900, PB.V[1]]], { color: "soft", w: 2, dash: "6 8", op: 0.7 })}
        {d.curve(curve, { color: "line", w: 4.4 })}
      </g> : <g>
        <g opacity={1 - def}>{d.poly([[PB.V[0] - 72, PB.V[1] - 34], [PB.V[0] - 8, PB.V[1] - 34], [PB.V[0] - 8, PB.V[1] + 34], [PB.V[0] - 72, PB.V[1] + 34]], { fill: "pig:dark", color: "line", w: 2.2 })}</g>
        {d.fillShape([...curve, ...[...shell].reverse()], { color: "pig:metal", k: 0.45 })}
        {d.curve(shell, { color: "line", w: 2.2 })}
        {d.curve(curve, { color: "pig:white", w: 6 })}
        {d.line([curve[0], shell[0]], { color: "line", w: 2.2 })}{d.line([curve[curve.length - 1], shell[shell.length - 1]], { color: "line", w: 2.2 })}
      </g>}
      {RAYS.map((dy, i) => {
        const Pk = parAt(dy), k1 = ease(t, T.ray + i * 170, T.ray + 900 + i * 170), k2 = ease(t, T.par + i * 140, T.par + 1100 + i * 140);
        return (
          <g key={dy} opacity={1 - def * 0.72}>
            {d.line([F, Pk], { color: "gold", w: 3, p: k1 })}
            {k1 >= 1 && d.arrow(Pk, [915, Pk[1]], { color: "gold", w: 3, h: 13, prog: k2 })}
          </g>
        );
      })}
      {math ? <g>
        {d.dot(F, { r: 9, color: "gold", op: on })}
        <circle cx={F[0]} cy={F[1]} r={26} fill={d.col("gold")} fillOpacity={0.18 * on} />
        {d.label([F[0] + 4, F[1] + 34], "F", { size: 28, color: "gold", op: on })}
        {d.label([PB.V[0] - 18, PB.V[1] + 28], "O", { size: 24, color: "soft", op: def })}
      </g> : <g>
        {d.line([[PB.V[0] - 8, PB.V[1]], [F[0] - 14, F[1]]], { color: "pig:metal", w: 9 })}
        <circle cx={F[0]} cy={F[1]} r={46} fill={d.col("gold")} fillOpacity={0.22 * on} />
        {d.circle(F, 16, { fill: on > 0.5 ? "pig:yellow" : "pig:white", k: on > 0.5 ? 0.9 : 0.5, color: "line", w: 2 })}
        {d.line([[F[0] - 7, F[1] + 4], [F[0] - 3, F[1] - 5], [F[0] + 1, F[1] + 4], [F[0] + 5, F[1] - 5]], { color: on > 0.5 ? "ju" : "line", w: 2 })}
        {d.word([F[0] + 8, F[1] + 50], "초점", { size: 26, color: "gold", op: fade(t, T.on + 300, T.def + 400) })}
      </g>}
      <g opacity={def}>
        {d.line([[DX, 70], [DX, 575]], { color: "teal", w: 3, dash: "10 8" })}
        {d.word([DX, 52], "준선", { size: 26, color: "teal" })}
        {d.line([Q, F], { color: "coral", w: 3.6 })}
        {d.line([Q, H], { color: "teal", w: 3.6 })}
        {d.ticks(Q, F, 2, { color: "coral" })}
        {d.ticks(Q, H, 2, { color: "teal" })}
        {d.right(H, [DX, H[1] + (dyQ < 0 ? 30 : -30)], Q, { s: 15, color: "teal" })}
        {d.dot(Q, { r: 8, color: "ink" })}
        {d.label([Q[0] + 26, Q[1] + (dyQ < 0 ? -18 : 22)], "P", { size: 28 })}
        {math ? <g>
          {d.eq(700, 92, "PF = PH", { size: 38, anchor: "middle", color: "gold" })}
          {d.label([DX - 8, 600], "*x* = −*p*", { size: 26, color: "teal", anchor: "middle" })}
          {d.label([F[0] + 70, F[1] + 36], "(*p*, 0)", { size: 24, color: "gold" })}
        </g> : d.word([690, 600], "초점까지 = 준선까지", { size: 32, color: "gold" })}
      </g>
      {math && d.eq(700, 600, "*y*^{2} = 4*px*", { size: 44, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const parabArt = { title: "헤드라이트 속 전구 하나", dur: 12400,
  caps: [[0, "헤드라이트 속 전구 하나 — 초점"], [2800, "한 점의 빛이 반사면에 닿으면"], [5600, "평행하게 쭉 나가요 — 초점의 마법"], [8600, "포물선: 초점과 준선까지 거리가 같은 점들"]],
  draw: (t, d) => parabDraw(t, d, false, { on: 500, ray: 2900, par: 5700, def: 8700, fin: 1e9 }) };
const parabMath = { title: "포물선 — 초점과 준선까지 거리가 같은 점", dur: 11000,
  caps: [[0, "헤드라이트 속 전구 하나 — 초점"], [3000, "한 점의 빛이 반사면에 닿으면 평행하게"], [6000, "초점과 준선까지 거리가 같은 점들 — 포물선"]],
  draw: (t, d) => parabDraw(t, d, true, { on: 300, ray: 3100, par: 3900, def: 6100, fin: 8000 }) };

/* ══════════ 02 타원 — 압정 두 개와 팽팽한 실 ══════════ */
const EL = { C: [480, 280], a: 250, b: 160 };
EL.c = Math.sqrt(EL.a ** 2 - EL.b ** 2);
const elAt = (th) => [EL.C[0] + EL.a * Math.cos(th), EL.C[1] - EL.b * Math.sin(th)];
const ellipseDraw = (t, d, math, T) => {
  const F = [EL.C[0] + EL.c, EL.C[1]], F2 = [EL.C[0] - EL.c, EL.C[1]];
  const tr = ease(t, T.trace, T.trace + 3600, E.sine);
  let th = Math.PI * 2 * tr;
  if (t > T.trace + 3600) th = Math.PI * 2 + ((t - T.trace - 3600) / 4200) * Math.PI * 2;
  if (math && t < T.trace) th = 1.25 * Math.sin(Math.PI * ease(t, T.str + 500, T.trace - 100, E.sine)) ** 2;
  const Pp = elAt(th);
  const pins = ease(t, T.pin, T.pin + 600, E.back), str = ease(t, T.str, T.str + 800);
  const planet = ease(t, T.planet, T.planet + 900), sum = ease(t, T.sum, T.sum + 700);
  const trail = Array.from({ length: 73 }, (_, i) => elAt((Math.min(th, Math.PI * 2) * i) / 72));
  const d1 = Math.hypot(Pp[0] - F2[0], Pp[1] - F2[1]);
  const bx = EL.C[0] - EL.a, by = 556, tot = 2 * EL.a;
  const pth = ((t - T.planet) / 3400) * Math.PI * 2, PL = elAt(pth);
  return (
    <g>
      {th > 0.01 && d.line(trail, { color: "gold", w: 4.4, op: math ? 1 : 0.95 })}
      <g opacity={str * (1 - planet)}>
        {math ? <>{d.line([F2, Pp], { color: "teal", w: 3.4 })}{d.line([Pp, F], { color: "coral", w: 3.4 })}</>
          : d.line([F2, Pp, F], { color: "ju", w: 3 })}
        {math ? <>{d.dot(Pp, { r: 8, color: "ink" })}{d.label([Pp[0] + 18, Pp[1] - 24], "P", { size: 28 })}</> : P.BrushPen(d, Pp, 120)}
      </g>
      {[F2, F].map((q, i) => <g key={i} opacity={pins}>
        {math ? d.dot(q, { r: 8, color: "line" }) : P.Nail(d, q, 22 * pins)}
        {math && d.label([q[0], q[1] + 32], i ? "F" : "F′", { size: 28 })}
      </g>)}
      <g opacity={sum * (1 - planet)}>
        {d.line([[bx, by], [bx + d1, by]], { color: "teal", w: 10 })}
        {d.line([[bx + d1, by], [bx + tot, by]], { color: "coral", w: 10 })}
        {d.line([[bx, by - 14], [bx, by + 14]], { color: "line", w: 3 })}{d.line([[bx + tot, by - 14], [bx + tot, by + 14]], { color: "line", w: 3 })}
        {d.label([bx + d1 / 2, by - 30], math ? "PF′" : "한쪽", { size: 24, color: "teal" })}
        {d.label([bx + d1 + (tot - d1) / 2, by - 30], math ? "PF" : "다른 쪽", { size: 24, color: "coral" })}
        {math ? d.label([bx + tot + 16, by], "= 2*a*", { size: 30, color: "gold", anchor: "start" }) : d.word([bx + tot + 16, by], "늘 같은 길이", { size: 26, color: "gold", anchor: "start" })}
      </g>
      <g opacity={planet}>
        {P.Sun(d, F, 46, { rays: 10, spin: t / 40 })}
        {P.Ball(d, PL, 26, { color: "pig:lapis" })}
        {math ? d.eq(480, 590, "{*x*^{2}/*a*^{2}} + {*y*^{2}/*b*^{2}} = 1", { size: 40, anchor: "middle", color: "gold" })
          : d.word([480, 590], "타원 — 행성이 도는 길", { size: 34, color: "gold" })}
      </g>
    </g>
  );
};
const ellipseArt = { title: "압정 두 개와 팽팽한 실", dur: 12400,
  caps: [[0, "압정 두 개에 실을 걸고"], [2800, "실을 팽팽하게 당긴 채 연필을 돌리면"], [6400, "두 점에서의 거리의 합이 일정한 자취"], [9200, "타원 — 행성의 궤도"]],
  draw: (t, d) => ellipseDraw(t, d, false, { pin: 300, str: 1300, trace: 3000, sum: 6400, planet: 9300 }) };
const ellipseMath = { title: "타원 — PF + PF′ = 2a", dur: 11000,
  caps: [[0, "압정 두 개 F, F′"], [2000, "실을 팽팽하게 — 거리의 합이 일정"], [4600, "연필을 돌리면 자취 — 타원"], [8200, "행성의 궤도"]],
  draw: (t, d) => ellipseDraw(t, d, true, { pin: 200, str: 2000, trace: 4700, sum: 2400, planet: 8300 }) };

/* ══════════ 03 쌍곡선 — 두 관측소의 시간 차 ══════════ */
const HY = { O: [480, 330], a: 80, b: 120 };
HY.c = Math.hypot(HY.a, HY.b);
const hyAt = (u, sg = 1) => [HY.O[0] + sg * HY.a * Math.cosh(u), HY.O[1] - HY.b * Math.sinh(u)];
const hyperDraw = (t, d, math, T) => {
  const F = [HY.O[0] + HY.c, HY.O[1]], F2 = [HY.O[0] - HY.c, HY.O[1]];
  const S = hyAt(-0.75), dF = Math.hypot(S[0] - F[0], S[1] - F[1]), dF2 = Math.hypot(S[0] - F2[0], S[1] - F2[1]);
  const R = Math.max(0, t - T.snd) * 0.14, snd = fade(t, T.snd, T.pts + 300, 300, 500);
  const litF = clamp((R - dF) / 24) * snd, litF2 = clamp((R - dF2) / 24) * snd;
  const probe = ease(t, T.pts, T.pts + 2600, E.sine), u = lerp(-1.35, 1.35, probe);
  const Pp = hyAt(u), pOn = fade(t, T.pts, T.curve + 500, 400, 500);
  const US = Array.from({ length: 11 }, (_, i) => -1.35 + i * 0.27);
  const left = ease(t, T.pts + 2700, T.pts + 3500);
  const cv = ease(t, T.curve, T.curve + 1400), asy = ease(t, T.asym, T.asym + 1000);
  const branch = (sg) => Array.from({ length: 31 }, (_, i) => hyAt(-1.45 + (i * 2.9) / 30, sg));
  const A1 = [[HY.O[0] - 206, HY.O[1] + 310], [HY.O[0] + 206, HY.O[1] - 310]], A2 = [[HY.O[0] - 206, HY.O[1] - 310], [HY.O[0] + 206, HY.O[1] + 310]];
  return (
    <g>
      <g opacity={asy}>
        {[A1, A2].map((s, i) => <g key={i}>{d.line(s, { color: math ? "teal" : "pig:metal", w: math ? 2.6 : 6, dash: math ? "10 8" : "18 10" })}</g>)}
        {!math && d.word([HY.O[0] + 214, HY.O[1] - 286], "가드레일", { size: 24, color: "soft", anchor: "start" })}
        {math && d.label([HY.O[0] + 226, HY.O[1] - 290], "*y* = {*b*/*a*}*x*", { size: 26, color: "teal", anchor: "start" })}
      </g>
      {d.curve(branch(1), { color: "gold", w: 4.6, p: cv })}
      {d.curve(branch(-1), { color: "gold", w: 4.6, p: cv })}
      {[0, 1].map((k) => { const r = R - k * 46; return r > 4 ? <g key={k}>{d.circle(S, r, { color: "gold", w: 2.6, op: snd * clamp(1 - r / 340) * 0.9 })}</g> : null; })}
      <g opacity={snd}>
        {math ? d.dot(S, { r: 9, color: "coral" }) : P.Ball(d, S, 22, { color: "pig:red" })}
        {d.word([F[0] + 30, F[1] + 40], "먼저", { size: 24, color: "gold", anchor: "start", op: litF })}
        {d.word([F2[0] - 30, F2[1] + 40], "나중", { size: 24, color: "gold", anchor: "end", op: litF2 })}
      </g>
      {US.map((uu, i) => <g key={i}>
        {d.dot(hyAt(uu), { r: 6, color: "gold", op: probe > 0 && probe >= (uu + 1.35) / 2.7 - 0.001 ? 1 - cv * 0.5 : 0 })}
        {d.dot(hyAt(uu, -1), { r: 6, color: "gold", op: clamp(left * 11 - i) * (1 - cv * 0.5) })}
      </g>)}
      <g opacity={pOn}>
        {d.line([Pp, F2], { color: "teal", w: 3 })}{d.line([Pp, F], { color: "coral", w: 3 })}
        {d.dot(Pp, { r: 8, color: "ink" })}
        {math ? d.eq(480, 92, "PF′ − PF = 2*a*", { size: 38, anchor: "middle", color: "gold" }) : d.word([480, 92], "두 등대까지 거리의 차 = 늘 같음", { size: 30, color: "gold" })}
      </g>
      {math ? <g>
        {d.line([[60, HY.O[1]], [900, HY.O[1]]], { color: "soft", w: 2, op: 0.6 })}
        {d.dot(F, { r: 8, color: "line" })}{d.dot(F2, { r: 8, color: "line" })}
        {d.label([F[0] + 6, F[1] + 32], "F", { size: 28 })}{d.label([F2[0] - 6, F2[1] + 32], "F′", { size: 28 })}
        {d.eq(480, 606, "{*x*^{2}/*a*^{2}} − {*y*^{2}/*b*^{2}} = 1", { size: 36, anchor: "middle", color: "gold", op: cv })}
      </g> : <g>
        {P.Lighthouse(d, F, 96, { lit: litF })}
        {P.Lighthouse(d, F2, 96, { lit: litF2 })}
        {d.word([480, 606], "점근선은 넘지 않아요", { size: 30, color: "gold", op: asy })}
      </g>}
    </g>
  );
};
const hyperArt = { title: "두 관측소의 시간 차", dur: 12400,
  caps: [[0, "두 관측소에 소리가 닿은 시간 차"], [3200, "두 등대까지 거리의 차가 같은 지점들"], [6200, "그 점들을 이으면 두 갈래 곡선 — 쌍곡선"], [9000, "점근선이라는 가드레일은 넘지 않아요"]],
  draw: (t, d) => hyperDraw(t, d, false, { snd: 500, pts: 3200, curve: 6400, asym: 9100 }) };
const hyperMath = { title: "쌍곡선 — 거리의 차가 일정한 점", dur: 10800,
  caps: [[0, "두 관측소 F, F′에 소리가 닿은 시간 차"], [3000, "거리의 차가 같은 점들 — 두 갈래 곡선"], [5600, "쌍곡선"], [7800, "점근선은 넘지 않아요"]],
  draw: (t, d) => hyperDraw(t, d, true, { snd: 300, pts: 2900, curve: 5600, asym: 7900 }) };

/* ══════════ 04 이차곡선 — 손전등 각도가 낳는 네 곡선 / 원뿔을 자르는 각도 ══════════ */
const FL = { A: [300, 470], X: 470, u: 170, al: 20, cx: 730 };
/** 손전등 빛이 벽(거리 1)에 닿는 둘레 — [가로, 높이](단위) 목록(빛이 벽에 안 닿는 쪽은 null) */
const lightPatch = (phi, al) => {
  const f = rad(phi), a = rad(al), u = [Math.cos(f), 0, Math.sin(f)], e1 = [-Math.sin(f), 0, Math.cos(f)];
  const out = [];
  for (let i = 0; i <= 120; i++) {
    const ps = (i / 120) * Math.PI * 2;
    const v = [0, 1, 2].map((j) => Math.cos(a) * u[j] + Math.sin(a) * (Math.cos(ps) * e1[j] + (j === 1 ? Math.sin(ps) : 0)));
    out.push(v[0] > 0.004 ? [Math.min(1 / v[0], 14) * v[1], Math.min(1 / v[0], 14) * v[2]] : null);
  }
  return out;
};
const NAMES4 = [["원", 0], ["타원", 35], ["포물선", 70], ["쌍곡선", 80]];
const flashDraw = (t, d, T) => {
  const phi = tv(t, T.phi), A = FL.A, al = FL.al;
  const lo = rad(phi - al), hi = rad(phi + al), dx = FL.X - A[0];
  const hitLo = [FL.X, A[1] - dx * Math.tan(lo)];
  const yHi = A[1] - dx * Math.tan(hi);
  const beam = phi + al < 89.5 && yHi >= 60 ? [A, hitLo, [FL.X, yHi]] : [A, hitLo, [FL.X, 60], [A[0] + ((A[1] - 60) * Math.cos(hi)) / Math.sin(hi), 60]];
  const patch = lightPatch(phi, al).filter(Boolean).map(([s, h]) => [FL.cx + s * FL.u, A[1] - h * FL.u]);
  const on = ease(t, 300, 900), par = clamp(1 - Math.abs(phi + al - 90) / 3);
  return (
    <g>
      <defs><clipPath id="h33wall"><rect x={540} y={60} width={380} height={540} /></clipPath></defs>
      {d.fillShape([[540, 60], [920, 60], [920, 600], [540, 600]], { color: "pig:paper", k: 0.12 })}
      {d.line([[540, 60], [920, 60], [920, 600], [540, 600]], { closed: true, color: "line", w: 2.2, op: 0.7 })}
      <g clipPath="url(#h33wall)" opacity={on}>
        {d.fillShape(patch, { color: "pig:yellow", k: 0.62 })}
        {d.line(patch, { closed: true, color: "gold", w: 3.4 })}
      </g>
      {d.line([[FL.X, 50], [FL.X, 610]], { color: "pig:paper", w: 12 })}
      {d.line([[FL.X - 6, 50], [FL.X - 6, 610]], { color: "line", w: 1.8, op: 0.6 })}
      <g opacity={on}>
        {d.wash(beam, { color: "gold", fo: 0.26 })}
        {d.line([A, hitLo], { color: "gold", w: 2.4 })}
        {d.line([A, beam[beam.length - 1]], { color: par > 0.05 ? "teal" : "gold", w: 2.4 + par * 2 })}
      </g>
      {d.word([360, 110], "벽과 나란히", { size: 26, color: "teal", op: par })}
      {P.Flashlight(d, A, 130, { rot: -phi, on })}
      {d.word([FL.X - 16, 618], "옆에서 본 벽", { size: 22, color: "soft", anchor: "end", op: 0.9 })}
      {d.word([730, 622], "벽을 정면에서", { size: 22, color: "soft", op: 0.9 })}
      {NAMES4.map(([nm, f]) => <g key={nm}>{d.word([730, 34], nm, { size: 34, color: "gold", op: clamp(1 - Math.abs(phi - f) / 3) * on })}</g>)}
    </g>
  );
};
const flashArt = { title: "손전등 각도가 낳는 네 곡선", dur: 12000,
  caps: [[0, "손전등을 벽에 똑바로 비추면 원"], [3000, "기울이면 타원"], [5600, "더 기울이면 포물선"], [8200, "더 기울이면 쌍곡선 — 원뿔을 자르는 각도의 형제들"]],
  draw: (t, d) => flashDraw(t, d, { phi: [[0, 0], [3100, 0], [4300, 35], [5700, 35], [6900, 70], [8300, 70], [9300, 80]] }) };

const CN = { k: Math.tan(rad(30)), H: 2.6, z0: -0.8, W: 2.3, V: 2.0 };
/** 원뿔 x² + y² = (k z)² 과 평면 z = z0 + x tan γ 의 단면 — 3차원 점 열 묶음 */
const conicRuns = (g) => {
  const { k, H, z0, W, V } = CN, tg = Math.tan(rad(g)), u = [Math.cos(rad(g)), 0, Math.sin(rad(g))];
  const runs = [];
  const inQuad = (q) => { const s = q[0] * u[0] + (q[2] - z0) * u[2]; return Math.abs(s) <= W + 1e-6 && Math.abs(q[1]) <= V + 1e-6; };
  for (const nap of [-1, 1]) {
    const nr = [];
    let cur = [], start = -1;
    for (let i = 0; i <= 240; i++) {
      const th = (i / 240) * Math.PI * 2, den = nap < 0 ? 1 + k * tg * Math.cos(th) : 1 - k * tg * Math.cos(th);
      let q = null;
      if (nap < 0 ? den > 0.01 : den < -0.01) {
        const z = z0 / den, r = Math.abs(z) * k;
        if (Math.abs(z) <= H) { const c = [r * Math.cos(th), r * Math.sin(th), z]; if (inQuad(c)) q = c; }
      }
      if (q) { if (!cur.length) start = i; cur.push(q); }
      else if (cur.length) { nr.push({ s: start, e: i - 1, pts: cur }); cur = []; }
    }
    if (cur.length) nr.push({ s: start, e: 240, pts: cur });
    // θ = 0 과 2π 에서 끊긴 한 줄은 다시 잇는다
    if (nr.length >= 2 && nr[0].s === 0 && nr[nr.length - 1].e === 240) { const a = nr.shift(), b = nr.pop(); nr.push({ s: b.s, e: a.e, pts: [...b.pts, ...a.pts.slice(1)] }); }
    runs.push(...nr.map((r) => r.pts));
  }
  return { runs, u };
};
const coneDraw = (t, d, T) => {
  const g = tv(t, T.g), yaw = -26 + 7 * Math.sin(t / 2600);
  const cam = camera({ yaw, pitch: 13, scale: 86, cx: 300, cy: 330, target: [0, 0, 0] });
  const { k, H, z0, W, V } = CN;
  const apex = pj(cam, [0, 0, 0]);
  const rimPts = (z) => Array.from({ length: 49 }, (_, i) => { const th = (i / 48) * Math.PI * 2; return [k * H * Math.cos(th), k * H * Math.sin(th), z]; });
  const nappe = (z) => {
    const R = rimPts(z), Rs = R.map((q) => cam.p(q)), cd = cam.p([0, 0, z])[2];
    const front = [], back = [];
    Rs.forEach((p, i) => { (p[2] <= cd ? front : back).push(i); });
    let iL = 0, iR = 0;
    Rs.forEach((p, i) => { if (p[0] < Rs[iL][0]) iL = i; if (p[0] > Rs[iR][0]) iR = i; });
    return { Rs, cd, iL, iR, hullP: hull([apex, ...Rs.map((p) => [p[0], p[1]])]) };
  };
  const lowN = nappe(-H), upN = nappe(H);
  const appear = ease(t, 200, 1200), plane = ease(t, T.plane, T.plane + 900);
  const u = [Math.cos(rad(g)), 0, Math.sin(rad(g))];
  const Q = quad3([0, 0, z0], mul3(u, W), [0, V, 0]).map((q) => pj(cam, q));
  const { runs } = conicRuns(g);
  const par = clamp(1 - Math.abs(g - 60) / 4);
  const gen = [pj(cam, [0, 0, 0]), pj(cam, [-k * H, 0, -H])];
  // 아래 원뿔(뒤집힌 갓)은 먼 쪽 테두리가 겉면에 가리고, 위 원뿔(열린 잔)은 테두리가 다 보인다
  const rimLine = (N, open) => N.Rs.map((p, i, arr) => { const hid = !open && p[2] > N.cd; return i ? <g key={i}>{d.line([[arr[i - 1][0], arr[i - 1][1]], [p[0], p[1]]], { color: "line", w: hid ? 1.6 : 2.6, dash: hid ? "5 6" : undefined, op: 0.85 })}</g> : null; });
  // 오른쪽 판 — 잘린 면을 정면에서
  const toPanel = (q) => { const s = q[0] * u[0] + (q[2] - z0) * u[2]; return [770 + q[1] * 110, 330 + s * 110]; };
  return (
    <g>
      <g opacity={appear}>
        {d.wash(lowN.hullP, { color: "sky", op: 1, fo: 0.14 })}
        {d.wash(upN.hullP, { color: "sky", op: 1, fo: 0.14 })}
        {rimLine(lowN, false)}{rimLine(upN, true)}
        {[lowN, upN].map((N, j) => <g key={j}>{[N.iL, N.iR].map((i) => <g key={i}>{d.line([apex, [N.Rs[i][0], N.Rs[i][1]]], { color: "line", w: 2.6 })}</g>)}</g>)}
        {d.dot(apex, { r: 5, color: "line" })}
      </g>
      <g opacity={plane}>
        {d.wash(Q, { color: "lilac", op: 1, fo: 0.22 })}
        {d.line(Q, { closed: true, color: "lilac", w: 2.4 })}
      </g>
      {d.line(gen, { color: "teal", w: 5, op: par })}
      {d.label([gen[1][0] - 10, gen[1][1] + 26], "모선", { size: 24, color: "teal", op: par })}
      <g opacity={plane}>{runs.map((r, i) => <g key={i}>{d.line(r.map((q) => pj(cam, q)), { color: "coral", w: 4.4 })}</g>)}</g>
      <g opacity={plane}>
        <defs><clipPath id="h33cut"><rect x={600} y={70} width={340} height={520} /></clipPath></defs>
        {d.plate(600, 70, 340, 520, { op: 0.9 })}
        <g clipPath="url(#h33cut)">{runs.map((r, i) => <g key={i}>{d.line(r.map(toPanel), { color: "coral", w: 4 })}</g>)}</g>
        {d.word([770, 612], "잘린 면을 정면에서", { size: 22, color: "soft" })}
      </g>
      {NAMES4.map(([nm, f], i) => <g key={nm}>{d.word([770, 40], nm, { size: 34, color: "gold", op: clamp(1 - Math.abs(g - [0, 35, 60, 75][i]) / 3) * plane })}</g>)}
    </g>
  );
};
const coneMath = { title: "원뿔을 자르는 각도 — 원뿔곡선", dur: 12400,
  caps: [[0, "원뿔을 자르는 각도"], [2200, "수평이면 원"], [4400, "기울이면 타원"], [6800, "모선과 평행하면 포물선"], [9200, "더 세우면 쌍곡선 — 원뿔곡선 형제들"]],
  draw: (t, d) => coneDraw(t, d, { plane: 900, g: [[0, 0], [4500, 0], [5500, 35], [6900, 35], [7900, 60], [9300, 60], [10300, 75]] }) };

/* ══════════ 05 포물선의 접선 — 두 시대의 도구, 같은 답 ══════════ */
const TP = { O: [440, 470], u: 72 };
const tpAt = (x, y) => [TP.O[0] + x * TP.u, TP.O[1] - y * TP.u];
const tanParDraw = (t, d, math, T) => {
  const Pp = tpAt(2, 1);
  const curve = Array.from({ length: 34 }, (_, i) => { const x = -3.3 + (i * 6.6) / 33; return tpAt(x, (x * x) / 4); });
  const m = tv(t, [[0, 1], [T.d, 1], [T.d + 900, 1.6], [T.d + 2100, 0.55], [T.d + 2900, 1]]);
  const L = 300, dv = [1, -m], dl = Math.hypot(dv[0], dv[1]);
  const seg = [[Pp[0] - (L * dv[0]) / dl, Pp[1] - (L * dv[1]) / dl], [Pp[0] + (L * dv[0]) / dl, Pp[1] + (L * dv[1]) / dl]];
  const Qx = 4 * m - 2, Qp = tpAt(Qx, (Qx * Qx) / 4), two = Math.abs(m - 1) > 0.02;
  const settle = ease(t, 900, 2200, E.out), dOn = fade(t, T.d, T.v, 400, 400), vOn = ease(t, T.v, T.v + 800), fin = ease(t, T.fin, T.fin + 900);
  const tanSeg = [tpAt(1, 0), tpAt(4.8, 3.8)];
  const lift = (1 - settle) * -120;
  const plateA = [30, 486, 300, 104], plateB = [640, 40, 290, 104];
  return (
    <g>
      {math ? <g>
        {d.axes({ o: TP.O, u: TP.u, xr: [-3.8, 6], yr: [-1.2, 4.6], labels: false }).node}
        {d.label([TP.O[0] - 18, TP.O[1] + 24], "O", { size: 22, color: "soft" })}
        {d.curve(curve, { color: "line", w: 4.2 })}
        {d.label([curve[0][0] - 6, curve[0][1] - 26], "*x*^{2} = 4*y*", { size: 26, color: "soft" })}
      </g> : <g>
        {d.line([[330, 506], [800, 506]], { color: "soft", w: 3 })}
        {d.poly([tpAt(-0.7, 0.12), tpAt(0.7, 0.12), tpAt(0.95, -0.5), tpAt(-0.95, -0.5)], { fill: "pig:ochre", k: 0.42, color: "line", w: 2.2 })}
        {d.fillShape([...curve, ...[...curve].reverse().map(([x, y]) => [x + (x - TP.O[0]) * -0.06, y - 18])], { color: "pig:ochre", k: 0.55 })}
        {d.curve(curve, { color: "line", w: 3 })}
        {d.curve(curve.map(([x, y]) => [x + (x - TP.O[0]) * -0.06, y - 18]), { color: "line", w: 2, op: 0.7 })}
        {d.curve(curve.slice(4, 30).map(([x, y]) => [x + (x - TP.O[0]) * -0.06, y - 28]), { color: "pig:verdi", w: 4, op: 0.5 })}
      </g>}
      {dOn > 0 && <g opacity={dOn}>
        {d.line(seg, { color: math ? "lilac" : "pig:wood", w: math ? 3.4 : 10 })}
        {d.dot(Pp, { r: 8, color: "coral" })}
        {two && d.dot(Qp, { r: 8, color: "coral" })}
      </g>}
      <g opacity={1 - dOn} transform={`translate(0 ${lift})`}>
        {math ? d.line(tanSeg, { color: "gold", w: 4, op: settle }) : P.Ruler(d, mid(...tanSeg).map((v, i) => v + [0.7071, 0.7071][i] * 13), Math.hypot(tanSeg[1][0] - tanSeg[0][0], tanSeg[1][1] - tanSeg[0][1]), { rot: -45, th: 24, op: settle })}
      </g>
      {d.dot(Pp, { r: 8, color: "gold" })}
      {d.label([Pp[0] + 30, Pp[1] + 22], math ? "P(2, 1)" : "P", { size: 26, color: "gold", anchor: "start" })}
      {d.plate(...plateA, { op: ease(t, T.d, T.d + 600) })}
      <g opacity={ease(t, T.d, T.d + 600)}>
        {d.word([plateA[0] + 20, plateA[1] + 30], math ? "판별식" : "판별식 — 오래된 도구", { size: 24, color: "teal", anchor: "start" })}
        {math ? d.eq(plateA[0] + 20, plateA[1] + 80, `D = 4(*m* − 1)^{2}`, { size: 30, color: "ink" })
          : d.word([plateA[0] + 20, plateA[1] + 74], two ? "만나는 점 둘" : "만나는 점 하나 → D = 0", { size: 26, color: two ? "coral" : "gold", anchor: "start" })}
      </g>
      <g opacity={vOn}>
        {d.line([Pp, tpAt(3, 1)], { color: "teal", w: 3, dash: "6 6" })}
        {d.line([tpAt(3, 1), tpAt(3, 2)], { color: "teal", w: 3, dash: "6 6" })}
        {d.label([tpAt(2.5, 1)[0], tpAt(2.5, 1)[1] + 24], "1", { size: 24, color: "teal" })}
        {d.label([tpAt(3, 1.5)[0] + 20, tpAt(3, 1.5)[1]], "1", { size: 24, color: "teal" })}
      </g>
      {d.plate(...plateB, { op: vOn })}
      <g opacity={vOn}>
        {d.word([plateB[0] + 20, plateB[1] + 30], math ? "미분" : "미분 — 새 도구", { size: 24, color: "teal", anchor: "start" })}
        {d.eq(plateB[0] + 20, plateB[1] + 82, "*y*′ = {*x*/2} → 기울기 1", { size: 28, color: "ink" })}
      </g>
      <g opacity={fin}>
        {d.arrow([plateA[0] + plateA[2], plateA[1] + 40], tpAt(1.3, 0.3), { color: "gold", w: 3 })}
        {d.arrow([plateB[0] + 120, plateB[1] + plateB[3]], tpAt(4.1, 3.1), { color: "gold", w: 3 })}
        {d.eq(860, 290, "*y* = *x* − 1", { size: 34, anchor: "middle", color: "gold" })}
        {!math && d.word([860, 340], "같은 답", { size: 30, color: "gold" })}
      </g>
    </g>
  );
};
const tanParArt = { title: "두 시대의 도구, 같은 답", dur: 12400,
  caps: [[0, "포물선에 접선 하나"], [2800, "판별식 D = 0으로 구해도"], [5800, "미분으로 구해도"], [8800, "같은 접선 — 두 시대의 도구, 같은 답"]],
  draw: (t, d) => tanParDraw(t, d, false, { d: 2900, v: 5900, fin: 8900 }) };
const tanParMath = { title: "포물선의 접선 — 판별식과 미분", dur: 11400,
  caps: [[0, "포물선에 접선 하나"], [2600, "판별식 D = 0으로 구해도"], [5600, "미분으로 구해도"], [8400, "같은 답 — 두 시대의 도구"]],
  draw: (t, d) => tanParDraw(t, d, true, { d: 2700, v: 5700, fin: 8500 }) };

/* ══════════ 06 타원의 접선 — 눌린 바퀴에 스치는 자 ══════════ */
const TE = { C: [360, 330], r: 190, t0: rad(52) };
const tanEllDraw = (t, d, math, T) => {
  const sq = 1 - 0.4 * ease(t, T.sq, T.sq + 1800) + 0.4 * ease(t, T.fin, T.fin + 1400);
  const a = TE.r, b = TE.r * sq, t0 = TE.t0;
  const at = (th) => [TE.C[0] + a * Math.cos(th), TE.C[1] - b * Math.sin(th)];
  const Pp = at(t0), tdir = [-a * Math.sin(t0), -b * Math.cos(t0)], tl = Math.hypot(tdir[0], tdir[1]), tu = [tdir[0] / tl, tdir[1] / tl];
  const nv = [Math.cos(t0) / a, -Math.sin(t0) / b], nl = Math.hypot(nv[0], nv[1]), nn = [nv[0] / nl, nv[1] / nl];
  const rim = Array.from({ length: 64 }, (_, i) => at((i / 64) * Math.PI * 2));
  const show = ease(t, 300, 1300), ruler = ease(t, 1000, 2000);
  const f1 = ease(t, 1600, 2400), swap = ease(t, 2200, 3000), f2 = ease(t, T.sq + 600, T.sq + 1600), f3 = ease(t, T.f3, T.f3 + 900), fin = ease(t, T.fin + 400, T.fin + 1200);
  const fx = 640;
  return (
    <g>
      <g opacity={show}>
        {math ? <g>
          {d.curve(rim, { closed: true, color: "line", w: 4 })}
          {d.line([TE.C, Pp], { color: "soft", w: 2, dash: "6 6" })}
          {d.dot(TE.C, { r: 6, color: "line" })}
        </g> : <g>
          {Array.from({ length: 8 }, (_, i) => <g key={i}>{d.line([TE.C, at((i * Math.PI) / 4)], { color: "pig:wood", w: 7 })}</g>)}
          {d.curve(rim, { closed: true, color: "pig:wood", w: 17 })}
          {d.curve(rim, { closed: true, color: "line", w: 1.6, op: 0.7 })}
          {d.curve(Array.from({ length: 16 }, (_, i) => { const th = (i / 16) * Math.PI * 2; return [TE.C[0] + 24 * Math.cos(th), TE.C[1] - 24 * sq * Math.sin(th)]; }), { closed: true, fill: "pig:ochre", k: 0.55, color: "line", w: 2 })}
        </g>}
      </g>
      <g opacity={ruler}>
        {math ? d.line([[Pp[0] - tu[0] * 230, Pp[1] - tu[1] * 230], [Pp[0] + tu[0] * 230, Pp[1] + tu[1] * 230]], { color: "gold", w: 4 })
          : P.Ruler(d, [Pp[0] + nn[0] * 15, Pp[1] + nn[1] * 15], 380, { rot: deg(Math.atan2(tu[1], tu[0])), th: 24 })}
        {d.dot(Pp, { r: 8, color: "coral" })}
        {d.label([Pp[0] + nn[0] * 84 + 10, Pp[1] + nn[1] * 84], "(*x*_{1}, *y*_{1})", { size: 26, color: "coral" })}
      </g>
      <g>
        {d.eq(fx, 130, "*x*^{2} + *y*^{2} = *r*^{2}", { size: 32, color: "soft", op: f1 * (1 - f2) })}
        {d.eq(fx, 210, "*x*·*x* + *y*·*y* = *r*^{2}", { size: 32, color: "ink", op: f1 * (1 - swap) })}
        {d.eq(fx, 210, "‹*x*_{1}›*x* + ‹*y*_{1}›*y* = *r*^{2}", { size: 34, color: "ink", op: swap * (1 - f3) })}
        {d.word([fx, 268], "한 짝씩 양보", { size: 24, color: "gold", anchor: "start", op: swap * (1 - f2) })}
        {d.eq(fx, 130, "{*x*^{2}/*a*^{2}} + {*y*^{2}/*b*^{2}} = 1", { size: 32, color: "soft", op: f2 })}
        {d.eq(fx, 214, "{‹*x*_{1}›*x*/*a*^{2}} + {‹*y*_{1}›*y*/*b*^{2}} = 1", { size: 34, color: "ink", op: f3 })}
        {d.word([fx, 290], "접선 공식도 눌려요", { size: 24, color: "gold", anchor: "start", op: f3 * (1 - fin) })}
        <g opacity={fin}>
          {d.eq(fx, 330, "*a* = *b* = *r* 이면", { size: 28, color: "teal" })}
          {d.eq(fx, 390, "*x*_{1}*x* + *y*_{1}*y* = *r*^{2}", { size: 32, color: "gold" })}
          {d.word([fx, 450], "원은 타원의 특수판", { size: 28, color: "gold", anchor: "start" })}
        </g>
      </g>
      {d.word([TE.C[0], 590], "눌러서 타원으로", { size: 26, color: "soft", op: fade(t, T.sq, T.f3 + 600) })}
    </g>
  );
};
const tanEllArt = { title: "눌린 바퀴에 스치는 자", dur: 12000,
  caps: [[0, "바퀴(원)의 접선 — 한 짝 양보 x₁x + y₁y = r²"], [3400, "바퀴를 눌러 타원으로 만들면"], [6200, "접선 공식도 눌려요 — x₁x/a² + y₁y/b² = 1"], [9200, "원은 타원의 특수판"]],
  draw: (t, d) => tanEllDraw(t, d, false, { sq: 3500, f3: 6300, fin: 9300 }) };
const tanEllMath = { title: "타원의 접선 — 원을 누르면", dur: 10600,
  caps: [[0, "원의 접선 — 한 짝 양보 x₁x + y₁y = r²"], [3400, "바퀴를 눌러 타원으로"], [6400, "접선 공식도 눌려요 — 원은 타원의 특수판"]],
  draw: (t, d) => tanEllDraw(t, d, true, { sq: 3500, f3: 6500, fin: 8000 }) };

/* ══════════ 07 쌍곡선의 접선 — 점근선보다 가파르게만 ══════════ */
const TH = { O: [480, 330], a: 2, b: 1.5, u: 62 };
const thP = (x, y) => [TH.O[0] + x * TH.u, TH.O[1] - y * TH.u];
const tanHypDraw = (t, d, math, T) => {
  const { a, b } = TH;
  const br = (sg) => Array.from({ length: 37 }, (_, i) => { const v = -1.8 + (i * 3.6) / 36; return thP(sg * a * Math.cosh(v), b * Math.sinh(v)); });
  const show = ease(t, 200, 1400), asy = ease(t, 900, 1900);
  const gA = fade(t, T.g, T.s - 100, 500, 400), gS = ease(t, T.s, T.s + 500);
  const nt = Math.sqrt(a * a * 1.69 - b * b);
  let m = 0.4, n = 2.6 * Math.sin(Math.PI * 2 * ease(t, T.g + 300, T.s - 400, E.lin));
  if (t >= T.s - 100) { m = 1.3; n = tv(t, [[T.s, 0], [T.s + 1200, nt], [T.s + 2000, nt], [T.s + 3000, -nt]]); }
  const lineAt = (mm, nn) => [thP(-7.5, -7.5 * mm + nn), thP(7.5, 7.5 * mm + nn)];
  const A = 1 / (a * a) - (m * m) / (b * b), B = (-2 * m * n) / (b * b), C = -((n * n) / (b * b) + 1), D = B * B - 4 * A * C;
  const xs = D >= 0 && Math.abs(A) > 1e-6 ? [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)] : [];
  const touch = t >= T.s && Math.abs(Math.abs(n) - nt) < 0.03;
  const tp = (nn) => { const x1 = (-a * a * 1.3) / nn, y1 = (-b * b) / nn; return thP(x1, y1); };
  const tA = ease(t, T.s + 1150, T.s + 1500), tB = ease(t, T.s + 2950, T.s + 3300), fin = ease(t, T.fin, T.fin + 900);
  const rulerOf = (mm, nn, op) => {
    const xc = (-mm * nn) / (1 + mm * mm), c = thP(xc, mm * xc + nn);
    return math ? d.line(lineAt(mm, nn), { color: "lilac", w: 3.4, op }) : P.Ruler(d, c, 760, { rot: -deg(Math.atan(mm)), th: 18, op });
  };
  return (
    <g>
      <g opacity={asy}>
        {[[thP(-6.8, -5.1), thP(6.8, 5.1)], [thP(-6.8, 5.1), thP(6.8, -5.1)]].map((s, i) => <g key={i}>{d.line(s, { color: math ? "teal" : "pig:metal", w: math ? 2.6 : 6, dash: math ? "10 8" : "18 10" })}</g>)}
        {d.label([thP(5.9, 4.9)[0] - 6, thP(5.9, 4.9)[1] + 6], math ? "*y* = {3/4}*x*" : "", { size: 24, color: "teal", anchor: "end" })}
      </g>
      <g opacity={show}>{d.curve(br(1), { color: "gold", w: 4.4 })}{d.curve(br(-1), { color: "gold", w: 4.4 })}</g>
      <g opacity={tA}>{d.line(lineAt(1.3, nt), { color: "gold", w: 2.4, dash: "8 7", op: 0.7 })}{d.dot(tp(nt), { r: 9, color: "gold" })}{check(d, [tp(nt)[0] - 46, tp(nt)[1] + 4], 30)}</g>
      <g opacity={tB}>{d.line(lineAt(1.3, -nt), { color: "gold", w: 2.4, dash: "8 7", op: 0.7 })}{d.dot(tp(-nt), { r: 9, color: "gold" })}{check(d, [tp(-nt)[0] + 46, tp(-nt)[1] - 4], 30)}</g>
      {rulerOf(m, n, Math.max(gA, gS * (1 - fin * 0.6)))}
      <g opacity={Math.max(gA, gS) * (1 - fin)}>{xs.map((x, i) => <g key={i}>{d.dot(thP(x, m * x + n), { r: 8, color: touch ? "gold" : "coral" })}</g>)}</g>
      <g opacity={gA}>
        {cross(d, [480, 96], 34)}
        {d.word([520, 96], math ? "기울기 < 3/4 — 늘 두 갈래를 뚫어요" : "완만한 자 — 늘 뚫고 지나가요", { size: 26, color: "coral", anchor: "start" })}
      </g>
      <g opacity={gS * (1 - fin)}>
        {d.word([480, 96], math ? "기울기 > 3/4 — 미끄러뜨리면 꼭 한 번 스쳐요" : "가파른 자 — 스치는 자리가 있어요", { size: 26, color: "gold" })}
      </g>
      <g opacity={fin}>
        {d.plate(250, 528, 460, 96)}
        {d.eq(480, 568, "*y* = *mx* ± √{*a*^{2}*m*^{2} − *b*^{2}}", { size: 32, anchor: "middle", color: "ink" })}
        {d.eq(480, 610, "*a*^{2}*m*^{2} − *b*^{2} > 0  ⟺  |*m*| > {*b*/*a*}", { size: 26, anchor: "middle", color: "gold" })}
      </g>
    </g>
  );
};
const tanHypArt = { title: "점근선보다 가파르게만", dur: 12400,
  caps: [[0, "쌍곡선과 점근선(가드레일)"], [2600, "점근선보다 완만한 자는 스치지 못해요"], [6000, "점근선보다 가파르게만 접선이 돼요"], [9400, "a²m² − b² > 0"]],
  draw: (t, d) => tanHypDraw(t, d, false, { g: 2700, s: 6100, fin: 9500 }) };
const tanHypMath = { title: "쌍곡선의 접선 — |m| > b/a", dur: 11400,
  caps: [[0, "쌍곡선과 가드레일(점근선)"], [2600, "점근선보다 완만한 자는 스치지 못해요"], [6000, "점근선보다 가파르게만 접선"]],
  draw: (t, d) => tanHypDraw(t, d, true, { g: 2700, s: 5900, fin: 9000 }) };

/* ══════════ 08 꼬인 위치 — 공중의 젓가락 두 짝 ══════════ */
const SK = { L0: [-2.6, 0.9, 0], L1: [2.5, -0.5, 0], M0: [-0.9, -2.2, 1.5], M1: [1.1, 2.3, 1.9] };
/** 바닥 위 l 과, m 을 바닥에 내린 그림자의 교점(그 위 m 의 점까지) */
const SKX = (() => {
  const { L0, L1, M0, M1 } = SK, dl = sub3(L1, L0), dm = sub3(M1, M0), w = sub3(M0, L0);
  const det = -dl[0] * dm[1] + dm[0] * dl[1];
  const s = (-w[0] * dm[1] + dm[0] * w[1]) / det, r = (dl[0] * w[1] - dl[1] * w[0]) / det;
  return { X: add3(L0, mul3(dl, s)), MX: add3(M0, mul3(dm, r)) };
})();
const skewDraw = (t, d, math, T) => {
  const cam = camera({ yaw: -36 + 20 * Math.sin(t / 3200), pitch: 24, scale: 92, cx: 470, cy: 390, target: [0, 0, 0.7] });
  const bob = math ? 0 : 0.07 * Math.sin(t / 520);
  const drop = math ? 0 : 2.4 * (1 - ease(t, T.l, T.l + 900, E.drop));
  const L0 = [SK.L0[0], SK.L0[1], drop], L1 = [SK.L1[0], SK.L1[1], drop];
  const M0 = add3(SK.M0, [0, 0, bob]), M1 = add3(SK.M1, [0, 0, bob]);
  const lOn = ease(t, T.l, T.l + 600), mOn = ease(t, T.m, T.m + 800);
  const dl = sub3(SK.L1, SK.L0), Mm = mul3(add3(M0, M1), 0.5), G0 = sub3(Mm, mul3(dl, 0.5)), G1 = add3(Mm, mul3(dl, 0.5));
  const par = fade(t, T.par, T.meet, 500, 400), meet = ease(t, T.meet, T.meet + 900), fin = ease(t, T.fin, T.fin + 900);
  const M0s = [M0[0], M0[1], 0], M1s = [M1[0], M1[1], 0], MX = add3(SKX.MX, [0, 0, bob]);
  const q = (v) => pj(cam, v);
  return (
    <g>
      {floor3(d, cam, { x0: -3.2, x1: 3.2, y0: -3, y1: 3, op: ease(t, 0, 800) })}
      {math && d.label(q([2.9, 2.7, 0]), "α", { size: 30, color: "soft", op: ease(t, 0, 800) })}
      <g opacity={meet * (1 - fin * 0.5)}>
        {d.line([q(M0s), q(M1s)], { color: "teal", w: 3, dash: "8 7" })}
        {d.line([q(SKX.X), q(MX)], { color: "gold", w: 3.4, dash: "6 6" })}
        {d.dot(q(SKX.X), { r: 6, color: "teal" })}{d.dot(q(MX), { r: 6, color: "gold" })}
        {d.word([mid(q(SKX.X), q(MX))[0] + 16, mid(q(SKX.X), q(MX))[1]], math ? "높이 차" : "높이가 달라요", { size: 24, color: "gold", anchor: "start" })}
      </g>
      {math ? <g>
        {d.line([q(L0), q(L1)], { color: "teal", w: 4.4, p: lOn })}
        {d.label([q(L1)[0] + 20, q(L1)[1] + 6], "l", { size: 32, color: "teal", op: lOn })}
      </g> : P.Stick(d, q(L0), q(L1), { w: 13, op: lOn })}
      <g opacity={par}>
        {d.line([q(G0), q(G1)], { color: "coral", w: 3, dash: "10 8" })}
        {cross(d, [q(G1)[0] + 30, q(G1)[1] - 24], 28)}
        {d.word([470, 92], math ? "l 을 옮겨 m 에 대 보면 — 방향이 달라요" : "옮겨 대 보면 — 방향이 달라요", { size: 28, color: "coral" })}
      </g>
      {math ? <g>
        {d.line([q(M0), q(M1)], { color: "coral", w: 4.4, p: mOn })}
        {d.label([q(M1)[0] + 18, q(M1)[1] - 10], "m", { size: 32, color: "coral", op: mOn })}
      </g> : P.Stick(d, q(M0), q(M1), { w: 13, op: mOn, color: "pig:ochre" })}
      {d.word([470, 92], "만날 듯 X 자 — 실은 높이가 달라요", { size: 28, color: "gold", op: meet * (1 - fin) })}
      <g opacity={fin}>
        {d.word([470, 76], "꼬인 위치", { size: 50, color: "gold" })}
        {d.word([470, 132], math ? "한 평면 위에 있지 않은 두 직선" : "평행 ✕  ·  만남 ✕", { size: 28, color: "soft" })}
      </g>
    </g>
  );
};
const skewArt = { title: "공중의 젓가락 두 짝", dur: 11400,
  caps: [[0, "젓가락 두 짝을 공중에 아무렇게나"], [2600, "평행도 아니고"], [5200, "만나지도 않아요"], [7800, "제3의 관계 — 꼬인 위치"]],
  draw: (t, d) => skewDraw(t, d, false, { l: 300, m: 900, par: 2700, meet: 5300, fin: 7900 }) };
const skewMath = { title: "꼬인 위치 — 한 평면에 있지 않은 두 직선", dur: 11200,
  caps: [[0, "바닥 위의 직선 l"], [2000, "공중의 직선 m"], [4000, "평행도 아니고"], [6000, "만나지도 않아요"], [8000, "한 평면에 놓이지 않는 두 직선 — 꼬인 위치"]],
  draw: (t, d) => skewDraw(t, d, true, { l: 300, m: 2100, par: 4100, meet: 6100, fin: 8100 }) };

/* ══════════ 09 삼수선 정리 — 수직 둘이면 셋째는 공짜 ══════════ */
const TPP = (() => {
  const O = [0.2, -1.0, 0], Pt = [0.2, -1.0, 2.5], u = norm3([1, 0.42, 0]), n = [-u[1], u[0], 0];
  return { O, Pt, u, n, H: add3(O, mul3(n, 1.7)) };
})();
const tpDraw = (t, d, math, T) => {
  const cam = camera({ yaw: -48 + 14 * Math.sin(t / 3400), pitch: 22, scale: 102, cx: 490, cy: 400, target: [0, 0, 0.8] });
  const q = (v) => pj(cam, v);
  const { O, Pt, u, n, H } = TPP, up = [0, 0, 1], hp = norm3(sub3(Pt, H)), mn = mul3(n, -1);
  const post = ease(t, T.post, T.post + 1100), ro = ease(t, T.post + 1100, T.post + 1700);
  const lOn = ease(t, T.l, T.l + 800), oh = ease(t, T.oh, T.oh + 800), rh = ease(t, T.oh + 800, T.oh + 1300);
  const ph = ease(t, T.ph, T.ph + 1000), rp = ease(t, T.ph + 1000, T.ph + 1600), fin = ease(t, T.fin, T.fin + 900);
  const top = add3(O, [0, 0, 2.5 * post]);
  const lA = add3(H, mul3(u, -2.6)), lB = add3(H, mul3(u, 2.6));
  const board = quad3(H, mul3(u, 2.6), mul3(n, 0.16)).map(q);
  const rows = [[math ? "PO ⊥ α" : "PO ⊥ 바닥", ro, "ink"], ["OH ⊥ *l*", rh, "ink"], [math ? "PH ⊥ *l*" : "PH ⊥ *l*  — 공짜!", rp, "gold"]];
  return (
    <g>
      {floor3(d, cam, { x0: -3.2, x1: 3.2, y0: -3, y1: 3, op: ease(t, 0, 800) })}
      {math && d.label(q([2.9, 2.7, 0]), "α", { size: 30, color: "soft" })}
      <g opacity={lOn}>
        {math ? d.line([q(lA), q(lB)], { color: "teal", w: 4.4 }) : d.poly(board, { fill: "pig:wood", color: "line", w: 2 })}
        {d.label([q(lB)[0] + 22, q(lB)[1] + 4], "l", { size: 30, color: math ? "teal" : "ink" })}
      </g>
      <g opacity={oh}>
        {math ? d.line([q(O), q(H)], { color: "line", w: 3.4 }) : P.Stick(d, q(O), q(H), { w: 11 })}
      </g>
      {right3(d, cam, H, mn, u, 0.28, { op: rh, color: math ? "line" : "ink" })}
      {math ? d.line([q(O), q(top)], { color: "line", w: 4.4, op: post > 0 ? 1 : 0 }) : P.Post(d, q(O), q(top), { w: 12, op: post > 0 ? 1 : 0 })}
      {right3(d, cam, O, up, u, 0.3, { op: ro, color: "gold" })}
      {right3(d, cam, O, up, mul3(n, 1), 0.3, { op: ro, color: "gold" })}
      {d.line([q(Pt), q(H)], { color: math ? "coral" : "ju", w: 3.6, p: ph })}
      {right3(d, cam, H, hp, u, 0.28, { op: rp, color: "gold", w: 3.4 })}
      {rp > 0 && <circle cx={q(H)[0]} cy={q(H)[1]} r={34} fill={d.col("gold")} fillOpacity={0.2 * rp * (1 - fin * 0.5)} />}
      <g>
        {d.label([q(Pt)[0] - 22, q(Pt)[1] - 18], "P", { size: 28, op: post })}
        {d.label([q(O)[0] - 26, q(O)[1] + 14], "O", { size: 28, op: post })}
        {d.label([q(H)[0] + 8, q(H)[1] + 30], "H", { size: 28, op: oh })}
      </g>
      {rows.map(([s, op, c], i) => <g key={i}>{d.eq(44, 76 + i * 52, s, { size: 32, color: c, op })}</g>)}
      <g opacity={fin}>
        {d.word([700, 76], "삼수선 정리", { size: 44, color: "gold" })}
        {d.word([700, 126], "수직 둘이면 셋째는 공짜", { size: 26, color: "soft" })}
      </g>
    </g>
  );
};
const tpArt = { title: "수직 둘이면 셋째는 공짜", dur: 12400,
  caps: [[0, "바닥에 세운 기둥 — PO ⊥ 바닥"], [2800, "바닥 위의 자 l에 수선 OH"], [5600, "그러면 기둥 꼭대기에서 자까지의 선 PH도 l에 수직"], [8800, "수직 둘이면 셋째는 공짜 — 삼수선 정리"]],
  draw: (t, d) => tpDraw(t, d, false, { post: 300, l: 2900, oh: 3900, ph: 5700, fin: 8900 }) };
const tpMath = { title: "삼수선 정리", dur: 11400,
  caps: [[0, "바닥에 세운 기둥 PO"], [2000, "바닥 위의 직선 l"], [4000, "O에서 l에 수선 OH"], [6200, "그러면 PH도 l에 수직 — 공짜"], [8600, "삼수선 정리"]],
  draw: (t, d) => tpDraw(t, d, true, { post: 300, l: 2100, oh: 4100, ph: 6300, fin: 8700 }) };

/* ══════════ 10 정사영 — 한낮 태양 아래의 그림자 ══════════ */
const shadowDraw = (t, d, math, T) => {
  const G = 500, A = [230, G], L = 400;
  const th = tv(t, T.th);
  const B = [A[0] + L * Math.cos(rad(th)), G - L * Math.sin(rad(th))], Bs = [B[0], G];
  const sun = ease(t, T.sun, T.sun + 1300), rod = ease(t, T.rod, T.rod + 800);
  const sh = ease(t, Math.max(T.rod, T.sun) + 700, Math.max(T.rod, T.sun) + 1500);
  const cmp = ease(t, T.cmp, T.cmp + 800), fin = ease(t, T.fin, T.fin + 900);
  const SUN = [600, lerp(-50, 80, sun)];
  const yOn = (x) => G - (x - A[0]) * Math.tan(rad(th));
  const xs = Array.from({ length: 23 }, (_, i) => 110 + i * 34);
  const cs = Math.cos(rad(th));
  return (
    <g>
      {math ? d.line([[60, G], [900, G]], { color: "soft", w: 3 })
        : d.fillShape([[60, G], [900, G], [900, G + 26], [60, G + 26]], { color: "pig:ochre", k: 0.3 + 0.25 * sun })}
      <g opacity={sun * 0.55}>
        {xs.map((x) => { const under = x > A[0] + 2 && x < Bs[0] - 2; return <g key={x}>{d.line([[x, SUN[1] + 56], [x, under ? yOn(x) : G]], { color: "gold", w: 1.8, dash: "4 9" })}</g>; })}
      </g>
      {P.Sun(d, SUN, 64, { rays: 12, spin: t / 60, op: sun })}
      {math ? d.line([A, Bs], { color: "lilac", w: 12, op: sh })
        : d.fillShape([[A[0], G + 1], [Bs[0], G + 1], [Bs[0], G + 25], [A[0], G + 25]], { color: "pig:dark", k: 0.85, fo: sh })}
      <g opacity={rod}>
        {math ? d.line([A, B], { color: "line", w: 6 }) : P.Ruler(d, mid(A, B), L, { rot: -th, th: 22 })}
        {d.label([mid(A, B)[0] - 24 * Math.sin(rad(th)) - 14, mid(A, B)[1] - 24 * Math.cos(rad(th)) - 10], "L", { size: 32, color: "ink" })}
      </g>
      <g opacity={sh}>
        {d.line([B, Bs], { color: "gold", w: 2.6, dash: "6 6" })}
        {d.right(Bs, A, B, { s: 16 })}
        {angMark(d, A, Bs, B, { r: 58, color: "coral", label: "θ", size: 28 })}
        {d.label([mid(A, Bs)[0], G + 56], math ? "*L* cos θ" : "그림자", { size: 28, color: math ? "lilac" : "gold" })}
      </g>
      <g opacity={cmp}>
        {d.line([[A[0], G + 92], [A[0] + L, G + 92]], { color: "soft", w: 4, dash: "10 7" })}
        {d.line([[A[0] + L, G + 80], [A[0] + L, G + 104]], { color: "soft", w: 3 })}
        {d.label([A[0] + L + 24, G + 92], "L", { size: 26, color: "soft" })}
        {d.eq(44, 78, `θ = ${Math.round(th)}°`, { size: 30, color: "coral" })}
        {d.eq(44, 128, `그림자 = *L* × ${cs.toFixed(2)}`, { size: 30, color: "gold" })}
      </g>
      <g opacity={fin}>
        {d.plate(650, 150, 270, 150)}
        {d.word([785, 186], math ? "환율 cos θ" : "환율은 cos θ", { size: 28, color: "gold" })}
        {d.eq(672, 236, "θ = 0° → ×1", { size: 26, color: "ink" })}
        {d.eq(672, 280, "θ = 90° → ×0", { size: 26, color: "ink" })}
      </g>
    </g>
  );
};
const shadowArt = { title: "한낮 태양 아래의 그림자", dur: 12000,
  caps: [[0, "한낮의 태양이 머리 바로 위에서"], [2800, "기울어진 자의 그림자는"], [5600, "실제 길이보다 짧아요 — 길이 × cos θ"], [8800, "정사영 — 환율은 cos θ"]],
  draw: (t, d) => shadowDraw(t, d, false, { sun: 200, rod: 2900, cmp: 5700, fin: 8900, th: [[0, 40], [6300, 40], [7100, 62], [7900, 25], [8700, 40]] }) };
const shadowMath = { title: "정사영 — L′ = L cos θ", dur: 11000,
  caps: [[0, "기울어진 자, 길이 L"], [2400, "한낮 태양이 머리 바로 위"], [4800, "그림자는 L·cosθ — 짧아져요"], [7800, "정사영의 환율은 cosθ"]],
  draw: (t, d) => shadowDraw(t, d, true, { sun: 2500, rod: 300, cmp: 4900, fin: 7900, th: [[0, 40], [5500, 40], [6200, 62], [6900, 25], [7600, 40]] }) };

/* ══════════ 11 공간에서 점의 좌표 — 새의 위치는 수 세 개 ══════════ */
const mix3 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
const cdDraw = (t, d, math, T) => {
  const cam = camera({ yaw: -122 + 7 * Math.sin(t / 2800), pitch: 20, scale: 74, cx: 460, cy: 400, target: [2.2, 2.6, 1.0] });
  const q = (v) => pj(cam, v);
  const grid = ease(t, 0, 900), kid = ease(t, 400, 1100), kl = ease(t, 1300, 2100);
  const zax = ease(t, T.bird - 300, T.bird + 700), bird = ease(t, T.bird, T.bird + 1700, E.out);
  const drop = ease(t, T.bird + 1600, T.bird + 2400), lab = ease(t, T.lab, T.lab + 800), many = ease(t, T.many, T.many + 1600, E.lin);
  const K = [3, 2, 0], B = [2, 4, 3], Bn = mix3([6.5, 7.5, 5], B, bird);
  const EXTRA = [[4.5, 1, 2], [1, 5.6, 1.4], [4.2, 5, 4], [0.6, 1.4, 3.6]];
  const ax = (to, nm, op) => <g opacity={op}>{d.arrow(q([0, 0, 0]), q(to), { color: "line", w: 3, h: 14 })}{d.label([q(to)[0] + (nm === "x" ? -14 : 18), q(to)[1] + (nm === "z" ? -12 : 18)], nm, { size: 28, color: "soft" })}</g>;
  return (
    <g>
      <g opacity={grid}>
        {Array.from({ length: 6 }, (_, i) => <g key={`a${i}`}>{d.line([q([i, 0, 0]), q([i, 6, 0])], { color: "soft", w: 1.2, op: 0.35 })}</g>)}
        {Array.from({ length: 7 }, (_, i) => <g key={`b${i}`}>{d.line([q([0, i, 0]), q([5, i, 0])], { color: "soft", w: 1.2, op: 0.35 })}</g>)}
        {!math && d.fillShape([q([0, 0, 0]), q([5, 0, 0]), q([5, 6, 0]), q([0, 6, 0])], { color: "pig:green", k: 0.16 })}
      </g>
      {ax([5.8, 0, 0], "x", grid)}{ax([0, 6.8, 0], "y", grid)}{ax([0, 0, 4.6], "z", zax)}
      {d.label([q([0, 0, 0])[0] + 16, q([0, 0, 0])[1] + 22], "O", { size: 24, color: "soft", op: grid })}
      <g opacity={kl}>
        {d.line([q(K), q([3, 0, 0])], { color: "teal", w: 2.4, dash: "6 6" })}{d.line([q(K), q([0, 2, 0])], { color: "teal", w: 2.4, dash: "6 6" })}
        {d.label([q(K)[0] + 44, q(K)[1] - 52], "(3, 2)", { size: 28, color: "teal", anchor: "start" })}
      </g>
      {math ? d.dot(q(K), { r: 8, color: "teal", op: kid }) : P.Kid(d, q(K), 84, { op: kid, color: "pig:verdi" })}
      <g opacity={drop}>
        {d.line([q(B), q([2, 4, 0])], { color: "gold", w: 3, dash: "6 6" })}
        {d.line([q([2, 4, 0]), q([2, 0, 0])], { color: "soft", w: 2, dash: "5 6" })}{d.line([q([2, 4, 0]), q([0, 4, 0])], { color: "soft", w: 2, dash: "5 6" })}
        {d.line([q(B), q([0, 0, 3])], { color: "soft", w: 2, dash: "5 6" })}
        {d.dot(q([2, 4, 0]), { r: 5, color: "soft" })}
        {d.label([q([2, 4, 1.5])[0] + 18, q([2, 4, 1.5])[1]], "3", { size: 28, color: "gold", anchor: "start" })}
        {d.label([q([0, 0, 3])[0] - 22, q([0, 0, 3])[1]], "3", { size: 24, color: "gold" })}
      </g>
      {math ? d.dot(q(Bn), { r: 9, color: "gold", op: bird > 0 ? 1 : 0 }) : P.Bird(d, q(Bn), 46, { flap: t / 240, op: bird > 0 ? 1 : 0, face: -1 })}
      {d.label([q(B)[0] + 40, q(B)[1] - 40], "(2, 4, ‹3›)", { size: 30, color: "ink", anchor: "start", op: lab })}
      <g opacity={many}>
        {EXTRA.map((p, i) => { const o = clamp(many * 4 - i), c = q(p); return <g key={i} opacity={o}>
          {math ? d.dot(c, { r: 6, color: "lilac" }) : d.poly(P.starPts(c, 10), { fill: "pig:yellow", k: 0.75, color: "gold", w: 1.2 })}
          {d.label([c[0] + 12, c[1] - 16], `(${p.join(", ")})`, { size: 18, color: "soft", anchor: "start" })}
        </g>; })}
      </g>
      {d.word([480, 70], math ? "공간의 점 = 수 세 개 (x, y, z)" : "공간의 모든 점에 주소", { size: 32, color: "gold", op: ease(t, T.fin, T.fin + 900) })}
    </g>
  );
};
const cdArt = { title: "새의 위치는 수 세 개", dur: 12000,
  caps: [[0, "땅 위의 아이는 두 수로 자리를 말해요 — (x, y)"], [3000, "하늘의 새는? 높이가 필요해요"], [6000, "세 수 (x, y, z)"], [8800, "공간의 모든 점에 주소가 생겨요"]],
  draw: (t, d) => cdDraw(t, d, false, { bird: 3100, lab: 6100, many: 8900, fin: 9000 }) };
const cdMath = { title: "공간좌표 (x, y, z)", dur: 10400,
  caps: [[0, "땅 위의 아이는 두 수 (x, y)"], [3200, "하늘의 새는 높이가 필요 — (x, y, z)"], [7000, "공간의 모든 점에 주소"]],
  draw: (t, d) => cdDraw(t, d, true, { bird: 3300, lab: 5600, many: 7100, fin: 7200 }) };

/* ══════════ 12 공간에서 선분의 내분점 — z 한 줄만 더 ══════════ */
const s3Draw = (t, d, math, T) => {
  const cam = camera({ yaw: -30 + 6 * Math.sin(t / 3000), pitch: 24, scale: 66, cx: 350, cy: 420, target: [4, 2.5, 1] });
  const q = (v) => pj(cam, v);
  const zB = 3 * ease(t, T.lift, T.lift + 1600), A = [1, 1, 0], B = [7, 4, zB], Pt = [5, 3, (2 * zB) / 3];
  const on = ease(t, 0, 700), rope = ease(t, 500, 1200), walk = ease(t, T.walk, T.walk + 1800, E.lin);
  const lad = ease(t, T.lad, T.lad + 700), climb = ease(t, T.climb, T.climb + 1300), zl = ease(t, T.z, T.z + 800), fin = ease(t, T.fin, T.fin + 900);
  const kidPos = walk < 1 ? mix3(A, [5, 3, 0], walk) : [5, 3, ((2 * zB) / 3) * climb];
  const walking = t > T.walk && t < T.walk + 1800;
  const AB = [q(A), q(B)], at = (k) => lerp2(AB[0], AB[1], k);
  const rows = math
    ? [["*x* = {*mx*_{2} + *nx*_{1}/*m* + *n*}", 1], ["*y* = {*my*_{2} + *ny*_{1}/*m* + *n*}", 1], ["*z* = {*mz*_{2} + *nz*_{1}/*m* + *n*}", zl]]
    : [["*x* = {2·7 + 1·1/2 + 1} = 5", 1], ["*y* = {2·4 + 1·1/2 + 1} = 3", 1], ["*z* = {2·3 + 1·0/2 + 1} = 2", zl]];
  return (
    <g>
      {floor3(d, cam, { x0: 0, x1: 8, y0: 0, y1: 5, op: on, fill: "pig:green", k: 0.16 })}
      {math ? d.dot(q(A), { r: 8, color: "line", op: on }) : P.House(d, [q(A)[0] - 30, q(A)[1] + 6], 64, { op: on })}
      <g opacity={on}>
        {d.line([q([7, 4, 0]), q(B)], { color: math ? "soft" : "pig:metal", w: math ? 2 : 14, dash: math ? "6 6" : undefined })}
        {math ? d.dot(q(B), { r: 8, color: "line" }) : P.House(d, [q(B)[0], q(B)[1] + 4], 58)}
      </g>
      <g opacity={rope}>
        {d.line(AB, { color: math ? "line" : "ju", w: 3.4 })}
        {[1 / 3, 2 / 3].map((k) => <g key={k}>{d.dot(at(k), { r: 4, color: "soft" })}</g>)}
        {d.label([at(1 / 3)[0] - 4, at(1 / 3)[1] - 28], "2", { size: 26, color: "teal" })}
        {d.label([at(5 / 6)[0] + 4, at(5 / 6)[1] - 28], "1", { size: 26, color: "coral" })}
        {d.label([q(A)[0] - 10, q(A)[1] + 34], "A", { size: 26 })}
        {d.label([q(B)[0] - 30, q(B)[1] - 16], "B", { size: 26 })}
      </g>
      <g opacity={lad}>
        {math ? d.line([q([5, 3, 0]), q(Pt)], { color: "gold", w: 3, dash: "6 6" }) : P.Ladder(d, q([5, 3, 0]), q(Pt), { w: 34, n: 5 })}
        {d.label([q([5, 3, Pt[2] / 2])[0] + 30, q([5, 3, Pt[2] / 2])[1]], "*z*", { size: 28, color: "gold" })}
      </g>
      {d.dot(q(Pt), { r: 9, color: "gold", op: rope })}
      {d.label([q(Pt)[0] + 20, q(Pt)[1] - 26], "P", { size: 28, color: "gold", op: rope })}
      {!math && P.Kid(d, q(kidPos), 70, { op: ease(t, T.walk - 400, T.walk), walk: walking ? (t / 700) % 1 : null, color: "pig:lapis" })}
      {rows.map(([s, op], i) => <g key={i}>
        {i === 2 && op > 0 && d.plate(636, 258, 314, 80, { op, color: "gold" })}
        {d.eq(652, 110 + i * 98, s, { size: 28, color: i === 2 ? "gold" : "ink", op })}
      </g>)}
      {d.word([793, 380], "한 줄 추가!", { size: 30, color: "gold", op: fin })}
      {d.word([360, 600], "평면 — 두 줄", { size: 26, color: "soft", op: fade(t, 1800, T.lift + 200) })}
      {d.word([360, 600], "공간 — 높이 한 줄 더", { size: 26, color: "soft", op: fade(t, T.lad, 1e9) })}
    </g>
  );
};
const s3Art = { title: "z 한 줄만 더", dur: 12000,
  caps: [[0, "평면에서는 두 집 사이를 나누어 서면 내분점"], [3200, "공간에서는?"], [5400, "사다리를 타고 높이 한 줄 더 — z"], [8400, "3차원은 언제나 '한 줄 추가'의 문법"]],
  draw: (t, d) => s3Draw(t, d, false, { walk: 1200, lift: 3400, lad: 5500, climb: 6200, z: 7300, fin: 8500 }) };
const s3Math = { title: "공간의 내분점 — z 한 줄 추가", dur: 10400,
  caps: [[0, "평면의 내분점"], [2600, "공간에서는?"], [4800, "z 한 줄만 더"], [7400, "3차원은 한 줄 추가"]],
  draw: (t, d) => s3Draw(t, d, true, { walk: 800, lift: 2700, lad: 4900, climb: 5400, z: 5300, fin: 7500 }) };

/* ══════════ 13 구 — 끈에 매인 풍선이 그리는 구 ══════════ */
const SPV = [[0, [0, 86]], [1700, [40, 46]], [3000, [130, 28]], [4300, [215, 58]], [5600, [300, 12]], [6900, [20, -22]], [8200, [115, -42]], [9500, [200, -12]], [10800, [290, 34]], [12400, [380, 60]]];
const sdir = (az, el) => [Math.cos(rad(el)) * Math.cos(rad(az)), Math.cos(rad(el)) * Math.sin(rad(az)), Math.sin(rad(el))];
const sphereDraw = (t, d, math, T) => {
  const cam = camera({ yaw: -30 + 10 * Math.sin(t / 3000), pitch: 16, scale: 88, cx: 380, cy: 300, target: [0, 0, 0] });
  const q = (v) => pj(cam, v), R = 2.0, C = [0, 0, 0];
  const [az, el] = track(t, SPV), Bq = mul3(sdir(az, el), R), Bs = q(Bq);
  const trail = [];
  for (let tt = 700; tt < t; tt += 230) { const [a2, e2] = track(tt, SPV); trail.push(q(mul3(sdir(a2, e2), R))); }
  const sph = ease(t, T.sph, T.sph + 1200), eq = ease(t, T.eq, T.eq + 900), dog = ease(t, T.dog, T.dog + 900);
  const cd = cam.p(C)[2];
  const ring = (f) => { const pts = Array.from({ length: 49 }, (_, i) => cam.p(f((i / 48) * Math.PI * 2))); return pts.map((p, i) => i ? <g key={i}>{d.line([[pts[i - 1][0], pts[i - 1][1]], [p[0], p[1]]], { color: "teal", w: p[2] > cd ? 1.4 : 2.4, dash: p[2] > cd ? "4 6" : undefined, op: 0.8 })}</g> : null); };
  const kn = Bs, bc = [kn[0], kn[1] - 46 * 0.62 - 4];
  return (
    <g>
      {floor3(d, cam, { x0: -2.6, x1: 2.6, y0: -2.6, y1: 2.6, z: -2.3, op: ease(t, 0, 700), grid: false, fill: "pig:green", k: 0.15 })}
      <g opacity={sph}>
        <circle cx={q(C)[0]} cy={q(C)[1]} r={R * 88} fill={d.col("teal")} fillOpacity={0.07} />
        {d.circle(q(C), R * 88, { color: "teal", w: 3 })}
        {ring((a) => [R * Math.cos(a), R * Math.sin(a), 0])}
        {ring((a) => [R * Math.cos(a) * 0.7071, R * Math.sin(a) * 0.7071, R * 0.7071])}
        {ring((a) => [R * Math.cos(a) * 0.7071, R * Math.sin(a) * 0.7071, -R * 0.7071])}
        {ring((a) => [R * Math.cos(a), 0, R * Math.sin(a)])}
      </g>
      {trail.map((p, i) => <g key={i}>{d.dot(p, { r: 4.5, color: "gold", op: 0.9 })}</g>)}
      {math ? d.line([q([0, 0, -2.3]), q(C)], { color: "line", w: 5 }) : P.Post(d, q([0, 0, -2.3]), q(C), { w: 12 })}
      {d.line([q(C), Bs], { color: math ? "coral" : "ink", w: 2.4 })}
      {d.label([mid(q(C), Bs)[0] + 16, mid(q(C), Bs)[1] - 14], "*r*", { size: 30, color: math ? "coral" : "gold" })}
      {math ? d.dot(Bs, { r: 10, color: "coral" }) : P.Balloon(d, bc, 46)}
      {d.dot(q(C), { r: 6, color: "line" })}
      {d.label([q(C)[0] - 22, q(C)[1] + 4], "C", { size: 24, color: "soft", op: sph })}
      {d.eq(480, 610, "(*x* − *a*)^{2} + (*y* − *b*)^{2} + ‹(*z* − *c*)^{2}› = *r*^{2}", { size: 30, anchor: "middle", color: "ink", op: eq })}
      <g opacity={dog}>
        {d.plate(650, 40, 280, 196)}
        {d.circle([790, 118], 52, { color: "soft", w: 2.4, dash: "6 6" })}
        {d.line([[790, 118], polarS([790, 118], 52, 35)], { color: "soft", w: 2.4 })}
        {d.dot([790, 118], { r: 5, color: "line" })}
        {math ? d.dot(polarS([790, 118], 52, 35), { r: 7, color: "teal" }) : P.Ball(d, polarS([790, 118], 52, 35), 18, { color: "pig:ochre" })}
        {d.word([790, 188], math ? "평면 — 원" : "평면 — 강아지 목줄", { size: 22, color: "soft" })}
        {d.eq(790, 222, "(*x* − *a*)^{2} + (*y* − *b*)^{2} = *r*^{2}", { size: 20, anchor: "middle", color: "ink" })}
      </g>
      {d.word([790, 274], "공간 — 풍선 끈, z 한 칸 더", { size: 24, color: "gold", op: dog })}
    </g>
  );
};
const sphereArt = { title: "끈에 매인 풍선이 그리는 구", dur: 12400,
  caps: [[0, "말뚝에 끈을 매고 풍선을 띄우면"], [2800, "풍선이 갈 수 있는 자리는"], [5800, "중심에서 거리 r로 일정한 점들 — 구"], [8800, "평면의 강아지 목줄이 공간에선 풍선 끈"]],
  draw: (t, d) => sphereDraw(t, d, false, { sph: 5900, eq: 7000, dog: 8900 }) };
const sphereMath = { title: "구 — 중심에서 거리 r 인 점", dur: 10800,
  caps: [[0, "말뚝에 끈을 매고 풍선을"], [3000, "갈 수 있는 자리 — 중심에서 거리 r"], [6600, "평면의 강아지 목줄이 공간에선 풍선 끈 — 구"]],
  draw: (t, d) => sphereDraw(t, d, true, { sph: 3600, eq: 5200, dog: 6700 }) };

/* ══════════ 14 벡터의 뜻 — 크기와 방향을 가진 화살 ══════════ */
const vecMeanDraw = (t, d, math, T) => {
  const O = [330, 370], Lv = 190, ang = 32, tip = polarS(O, Lv, ang);
  const sign = fade(t, 200, T.pick + 600), ghosts = fade(t, T.g, T.pick + 900, 700, 700), pick = ease(t, T.pick, T.pick + 900);
  const mag = ease(t, T.mag, T.mag + 800), dir = ease(t, T.dir, T.dir + 800), fin = ease(t, T.fin, T.fin + 900);
  const nrm = polarS([0, 0], 1, ang + 90), off = (p, k) => [p[0] + nrm[0] * k, p[1] + nrm[1] * k];
  const arrowOf = (a, b, o = {}) => (math ? d.arrow(a, b, { color: "gold", w: 4.4, h: 18, ...o }) : P.Arrow(d, a, b, { fl: "pig:red", ...o }));
  const copyAt = [660, 520];
  return (
    <g>
      <g opacity={sign}>
        {d.plate(56, 54, 290, 80)}
        {d.word([200, 94], math ? "크기만: 60" : "시속 60km", { size: 34, color: "ink" })}
        {d.word([370, 94], "?", { size: 46, color: "coral", anchor: "start", op: ease(t, 900, 1500) })}
      </g>
      <g opacity={ghosts}>
        {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => <g key={a}>{d.arrow(O, polarS(O, Lv, a), { color: "soft", w: 2.4, h: 12, op: a === 30 ? 0 : 0.6 })}</g>)}
        {d.word([O[0], O[1] + Lv + 40], "어디로? — 방향을 몰라요", { size: 26, color: "soft" })}
      </g>
      <g opacity={pick}>
        {arrowOf(O, tip)}
        {d.dot(O, { r: 7, color: "line" })}
        {math && <>{d.label([O[0] - 26, O[1] + 26], "A", { size: 28 })}{d.label([tip[0] + 24, tip[1] - 14], "B", { size: 28 })}</>}
      </g>
      <g opacity={mag}>
        {d.line([off(O, 34), off(tip, 34)], { color: "teal", w: 2.6 })}
        {d.line([off(O, 24), off(O, 44)], { color: "teal", w: 2.6 })}{d.line([off(tip, 24), off(tip, 44)], { color: "teal", w: 2.6 })}
        {d.label(off(mid(O, tip), 66), math ? "|⃗{AB}| — 크기" : "길이 = 크기 60", { size: 26, color: "teal" })}
      </g>
      <g opacity={dir}>
        {d.line([O, [O[0] + Lv + 40, O[1]]], { color: "soft", w: 2, dash: "6 6" })}
        {angMark(d, O, [O[0] + 100, O[1]], tip, { r: 76, color: "coral", fo: 0.25 })}
        {d.label([O[0] + 118, O[1] - 22], "방향", { size: 24, color: "coral", anchor: "start" })}
      </g>
      {!math && <g opacity={dir}>
        {d.line([[830, 210], [830, 120]], { color: "soft", w: 2.6 })}{d.line([[830, 210], [910, 210]], { color: "soft", w: 2.6 })}
        {d.word([830, 100], "북", { size: 22, color: "soft" })}{d.word([930, 210], "동", { size: 22, color: "soft", anchor: "start" })}
      </g>}
      <g opacity={fin}>
        {d.label([tip[0] + 30, tip[1] + 30], "⃗{a}", { size: 40, color: "gold", anchor: "start" })}
        {d.word([720, 330], "벡터", { size: 46, color: "gold" })}
        {d.word([720, 384], "크기 + 방향", { size: 28, color: "ink" })}
        {math ? <g>
          {d.arrow(copyAt, polarS(copyAt, Lv * 0.7, ang), { color: "gold", w: 3, h: 14, dash: "8 6" })}
          {d.word([copyAt[0] + 60, copyAt[1] + 40], "옮겨도 같은 벡터", { size: 22, color: "soft" })}
        </g> : d.word([720, 440], "속력 60 — 수 하나 · 속도 — 화살", { size: 22, color: "soft" })}
      </g>
    </g>
  );
};
const vecMeanArt = { title: "크기와 방향을 가진 화살", dur: 11600,
  caps: [[0, "'시속 60km'만으론 반쪽"], [2800, "어디로 가는지까지 담은 화살"], [5600, "크기와 방향 — 화살표"], [8400, "크기와 방향을 가진 새 수, 벡터"]],
  draw: (t, d) => vecMeanDraw(t, d, false, { g: 900, pick: 2900, mag: 5700, dir: 6600, fin: 8500 }) };
const vecMeanMath = { title: "벡터 — 크기와 방향", dur: 10000,
  caps: [[0, "화살 하나"], [2200, "길이가 크기"], [4400, "가리키는 쪽이 방향"], [6800, "크기와 방향을 가진 새 수 — 벡터"]],
  draw: (t, d) => vecMeanDraw(t, d, true, { g: 300, pick: 600, mag: 2300, dir: 4500, fin: 6900 }) };

/* ══════════ 15 벡터의 덧셈 — 이어 붙이면 한 번의 이동 ══════════ */
const vecAddDraw = (t, d, math, T) => {
  const u = 80, S = [170, 480], g = (x, y) => [S[0] + x * u, S[1] - y * u];
  const k1 = ease(t, T.a, T.a + 1700, E.lin), k2 = ease(t, T.b, T.b + 1300, E.lin), sum = ease(t, T.s, T.s + 900), tug = ease(t, T.tug, T.tug + 1000);
  const kidP = k2 > 0 ? g(3, 2 * k2) : g(3 * k1, 0), walking = (t > T.a && t < T.a + 1700) || (t > T.b && t < T.b + 1300);
  const steps = [];
  for (let s = 0.25; s < 3 * k1; s += 0.5) steps.push([g(s, 0), 0, s]);
  for (let s = 0.25; s < 2 * k2; s += 0.5) steps.push([g(3, s), -90, 3 + s]);
  const R = [700, 430], F1 = [R[0] + 150, R[1]], F2 = [R[0], R[1] - 100], FR = [R[0] + 150, R[1] - 100];
  const arr = (a, b, color, fl, o = {}) => (math ? d.arrow(a, b, { color, w: 4.4, h: 17, ...o }) : P.Arrow(d, a, b, { fl, ...o }));
  return (
    <g opacity={1}>
      <g opacity={ease(t, 0, 700) * (1 - tug * 0.35)}>
        {Array.from({ length: 5 }, (_, i) => <g key={`v${i}`}>{d.line([g(i, -0.3), g(i, 3.3)], { color: "soft", w: 1.2, op: 0.35 })}</g>)}
        {Array.from({ length: 4 }, (_, i) => <g key={`h${i}`}>{d.line([g(-0.3, i), g(4.3, i)], { color: "soft", w: 1.2, op: 0.35 })}</g>)}
      </g>
      {!math && steps.map(([p, a, s], i) => <g key={i}>{foot(d, [p[0] + (a ? (i % 2 ? 7 : -7) : 0), p[1] + (a ? 0 : i % 2 ? 7 : -7)], a, 16, { op: 0.6, color: "gold" })}</g>)}
      {k1 > 0.01 && arr(g(0, 0), g(3 * k1, 0), "teal", "pig:verdi", { prog: 1 })}
      {k2 > 0.01 && arr(g(3, 0), g(3, 2 * k2), "coral", "pig:red", { prog: 1 })}
      {d.label([g(1.5, 0)[0], g(1.5, 0)[1] + 34], math ? "⃗{a} — 동쪽 3칸" : "동쪽 3칸", { size: 26, color: "teal", op: ease(t, T.a + 800, T.a + 1400) })}
      {d.label([g(3, 1)[0] + 22, g(3, 1)[1]], math ? "⃗{b} — 북쪽 2칸" : "북쪽 2칸", { size: 26, color: "coral", anchor: "start", op: ease(t, T.b + 600, T.b + 1200) })}
      <g opacity={sum}>
        {math ? d.arrow(g(0, 0), g(3, 2), { color: "gold", w: 5, h: 19 }) : P.Arrow(d, g(0, 0), g(3, 2), { fl: "pig:yellow", w: 7 })}
        {d.label([g(1.5, 1)[0] - 30, g(1.5, 1)[1] - 22], "⃗{a} + ⃗{b}", { size: 32, color: "gold" })}
      </g>
      {!math && P.Kid(d, kidP, 70, { walk: walking ? (t / 600) % 1 : null, color: "pig:lapis", op: ease(t, 200, 700) * (1 - tug * 0.6) })}
      <g opacity={tug}>
        {!math && <>{d.line([R, [F1[0] + 40, R[1]]], { color: "ju", w: 3.4 })}{d.line([R, [R[0], F2[1] - 40]], { color: "ju", w: 3.4 })}
          {P.Kid(d, [F1[0] + 58, R[1] + 30], 62, { color: "pig:verdi", arms: "up" })}{P.Kid(d, [R[0] - 4, F2[1] - 36], 62, { color: "pig:red", arms: "up" })}</>}
        {arr(R, F1, "teal", "pig:verdi")}{arr(R, F2, "coral", "pig:red")}
        {d.line([F1, FR, F2], { color: "soft", w: 2.4, dash: "7 6" })}
        {arr(R, FR, "gold", "pig:yellow", { w: 7 })}
        {d.circle(R, 13, { fill: "pig:metal", color: "line", w: 2.4 })}
        {d.word([R[0] + 75, R[1] + 84], "두 힘 → 하나의 힘", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const VADD_CAPS = [[0, "동쪽 3칸"], [2400, "이어서 북쪽 2칸"], [4800, "두 이동을 한 화살로 요약 — 벡터의 덧셈"], [8000, "줄다리기의 두 힘이 하나의 힘이 되듯"]];
const vecAddArt = { title: "이어 붙이면 한 번의 이동", dur: 11600, caps: VADD_CAPS,
  draw: (t, d) => vecAddDraw(t, d, false, { a: 400, b: 2500, s: 4900, tug: 8100 }) };
const vecAddMath = { title: "벡터의 덧셈 — 이어 붙이기", dur: 11600, caps: VADD_CAPS,
  draw: (t, d) => vecAddDraw(t, d, true, { a: 400, b: 2500, s: 4900, tug: 8100 }) };

/* ══════════ 16 벡터의 실수배 — 늘이고 줄이고 뒤집기 ══════════ */
const vecScaleDraw = (t, d, math, T) => {
  const O = [420, 320], v = [210, -76];
  const k = tv(t, [[0, 1], [T.k2, 1], [T.k2 + 900, 2], [T.kh, 2], [T.kh + 900, 0.5], [T.kn, 0.5], [T.kn + 1300, -1]]);
  const tip = [O[0] + v[0] * k, O[1] + v[1] * k], sum = ease(t, T.sum, T.sum + 900), on = ease(t, 200, 900);
  const near = (x) => clamp(1 - Math.abs(k - x) / 0.12);
  const NL = { x0: 300, x1: 780, y: 560 }, nx = (x) => lerp(NL.x0, NL.x1, (x + 1) / 3);
  const arr = (a, b, o = {}) => (math ? d.arrow(a, b, { color: "gold", w: 4.4, h: 17, ...o }) : P.Arrow(d, a, b, { fl: "pig:red", ...o }));
  const ROWS = [[1, "⃗{a}", "그대로"], [2, "2⃗{a}", "늘이고"], [0.5, "{1/2}⃗{a}", "줄이고"], [-1, "−⃗{a}", "뒤집기"]];
  return (
    <g>
      <g opacity={on * (1 - sum)}>
        {d.line([O, [O[0] + v[0], O[1] + v[1]]], { color: "soft", w: 2.4, dash: "7 7" })}
        {Math.abs(k) * 223 > 6 && arr(O, tip)}
        {d.dot(O, { r: 7, color: "line" })}
        {ROWS.map(([x, s]) => <g key={s}>{d.label([tip[0] + (k >= 0 ? 34 : -34), tip[1] - 30], s, { size: 34, color: "gold", op: near(x) })}</g>)}
        {d.line([[NL.x0, NL.y], [NL.x1, NL.y]], { color: "line", w: 2.6 })}
        {[-1, 0, 0.5, 1, 2].map((x) => <g key={x}>{d.line([[nx(x), NL.y - 8], [nx(x), NL.y + 8]], { color: "line", w: 2.4 })}{d.label([nx(x), NL.y + 30], x === 0.5 ? "{1/2}" : x < 0 ? "−1" : `${x}`, { size: 22, color: "soft" })}</g>)}
        {d.poly([[nx(k), NL.y - 12], [nx(k) - 10, NL.y - 30], [nx(k) + 10, NL.y - 30]], { fill: "gold", fo: 0.9, k: 0.85, color: "gold", w: 1.6 })}
        {d.label([nx(k), NL.y - 52], `*k* = ${k < 0 ? "−" : ""}${Math.abs(Math.round(k * 10) / 10)}`, { size: 24, color: "gold" })}
      </g>
      <g opacity={sum}>
        {ROWS.map(([x, s, w], i) => { const y = 150 + i * 104, a = [440, y], b = [440 + 180 * x, y]; return <g key={s}>
          {d.label([170, y], s, { size: 32, color: "gold", anchor: "end" })}
          {d.dot(a, { r: 6, color: "line" })}
          {arr(a, b)}
          {d.word([820, y], w, { size: 28, color: i ? "ink" : "soft", anchor: "start" })}
        </g>; })}
      </g>
    </g>
  );
};
const vecScaleArt = { title: "늘이고 줄이고 뒤집기", dur: 11800,
  caps: [[0, "화살 a⃗"], [2400, "두 배 길게 — 2a⃗"], [4800, "반으로 — ½a⃗"], [7200, "거꾸로 — −a⃗: 실수배는 늘이고 줄이고 뒤집기"]],
  draw: (t, d) => vecScaleDraw(t, d, false, { k2: 2500, kh: 4900, kn: 7300, sum: 9200 }) };
const vecScaleMath = { title: "벡터의 실수배", dur: 11400,
  caps: [[0, "화살 a⃗"], [2400, "두 배 길게 — 2a⃗"], [4800, "반으로 — ½a⃗"], [7200, "거꾸로 — −a⃗: 실수배"]],
  draw: (t, d) => vecScaleDraw(t, d, true, { k2: 2500, kh: 4900, kn: 7300, sum: 9000 }) };

/* ══════════ 17 위치벡터 — 시점을 한 기둥으로 통일 ══════════ */
const PV = { O: [250, 480], V: [[300, -250], [520, -40], [100, -350], [-140, -200]], S: [[560, 420], [110, 590], [700, 470], [520, 250]], N: ["a", "b", "c", "d"] };
const posVecDraw = (t, d, math, T) => {
  const post = ease(t, T.g - 300, T.g + 400), pts = ease(t, T.pt, T.pt + 900), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {math ? <g opacity={post}>{d.dot(PV.O, { r: 9, color: "line" })}</g> : P.Post(d, [PV.O[0], PV.O[1] + 40], [PV.O[0], PV.O[1] - 40], { w: 12, op: post })}
      {d.label([PV.O[0] - 34, PV.O[1] + 30], "O", { size: 30, op: post })}
      {PV.V.map((v, i) => {
        const g = ease(t, T.g + i * 260, T.g + 1300 + i * 260), tail = lerp2(PV.S[i], PV.O, g), tip = [tail[0] + v[0], tail[1] + v[1]];
        const appear = ease(t, 200 + i * 220, 800 + i * 220, E.back), thin = 1 - pts * 0.55;
        const nm = [-v[1], v[0]], nl = Math.hypot(nm[0], nm[1]), lab = [mid(tail, tip)[0] + (nm[0] / nl) * 30, mid(tail, tip)[1] + (nm[1] / nl) * 30];
        const tipF = [PV.O[0] + v[0], PV.O[1] + v[1]];
        return (
          <g key={i}>
            <g opacity={appear * thin}>
              {math ? d.arrow(tail, tip, { color: ["teal", "coral", "lilac", "sky"][i], w: 4, h: 16 }) : P.Arrow(d, tail, tip, { fl: ["pig:verdi", "pig:red", "pig:lapis", "pig:ochre"][i] })}
              {d.label(lab, `⃗{${PV.N[i]}}`, { size: 30, color: math ? ["teal", "coral", "lilac", "sky"][i] : "ink" })}
            </g>
            <g opacity={pts}>
              {d.dot(tipF, { r: 9, color: "gold" })}
              {d.label([tipF[0] + 26, tipF[1] - 16], PV.N[i].toUpperCase(), { size: 30, color: "gold" })}
            </g>
          </g>
        );
      })}
      <g opacity={fin}>
        {d.plate(560, 40, 370, 120)}
        {d.eq(745, 92, "⃗{OA} = ⃗{a}  ⟷  점 A", { size: 32, anchor: "middle", color: "ink" })}
        {d.word([745, 138], "점 ↔ 벡터 번역기", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const posVecArt = { title: "시점을 한 기둥으로 통일", dur: 12000,
  caps: [[0, "여기저기 흩어진 화살들"], [2800, "꼬리를 전부 한 기둥 O에 모으면"], [5600, "화살은 이동이 아니라 점의 주소가 돼요"], [8600, "위치벡터 — 점 ↔ 벡터 번역기"]],
  draw: (t, d) => posVecDraw(t, d, false, { g: 2900, pt: 5700, fin: 8700 }) };
const posVecMath = { title: "위치벡터 — 시점을 O 로", dur: 11200,
  caps: [[0, "여기저기 흩어진 화살들"], [2800, "꼬리를 전부 O에 모으면"], [5600, "화살은 점의 주소가 돼요"], [8200, "위치벡터 — 점 ↔ 벡터"]],
  draw: (t, d) => posVecDraw(t, d, true, { g: 2900, pt: 5700, fin: 8300 }) };

/* ══════════ 18 벡터의 성분 — 타일 위에 놓인 화살 ══════════ */
const CP = { O: [165, 560], u: 70 };
const cg = (x, y) => [CP.O[0] + x * CP.u, CP.O[1] - y * CP.u];
const compDraw = (t, d, math, T) => {
  const on = ease(t, 0, 800), drop = ease(t, 300, 1200, E.drop), hx = ease(t, T.h, T.h + 1300, E.lin), vy = ease(t, T.v, T.v + 900, E.lin);
  const lab = ease(t, T.lab, T.lab + 800), add = ease(t, T.add, T.add + 900), sum = ease(t, T.add + 900, T.add + 1700);
  const off = (1 - drop) * -90, A0 = cg(1, 1), A1 = cg(4, 3);
  const tiles = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const q = [cg(i, j), cg(i + 1, j), cg(i + 1, j + 1), cg(i, j + 1)];
    const hl = (j === 0 && i >= 1 && i <= 3 && 3 * hx > i - 1 + 0.05) ? "teal" : (i === 4 && j >= 1 && j <= 2 && 2 * vy > j - 1 + 0.05) ? "coral" : null;
    tiles.push(<g key={`${i}-${j}`}>{d.art ? d.fillShape(q, { color: hl ? (hl === "teal" ? "pig:verdi" : "pig:red") : (i + j) % 2 ? "pig:ochre" : "pig:paper", k: hl ? 0.45 : (i + j) % 2 ? 0.22 : 0.12 }) : hl ? d.wash(q, { color: hl, op: 1, fo: 0.18 }) : null}</g>);
  }
  const arr = (a, b, color, fl, o = {}) => (math ? d.arrow(a, b, { color, w: 4.4, h: 17, ...o }) : P.Arrow(d, a, b, { fl, ...o }));
  return (
    <g>
      <g opacity={on}>
        {tiles}
        {Array.from({ length: 10 }, (_, i) => <g key={`x${i}`}>{d.line([cg(i, 0), cg(i, 6)], { color: d.art ? "pig:dark" : "soft", w: d.art ? 2.4 : 1.4, op: d.art ? 0.5 : 0.5 })}</g>)}
        {Array.from({ length: 7 }, (_, j) => <g key={`y${j}`}>{d.line([cg(0, j), cg(9, j)], { color: d.art ? "pig:dark" : "soft", w: d.art ? 2.4 : 1.4, op: 0.5 })}</g>)}
      </g>
      <g opacity={ease(t, T.h, T.h + 300)}>
        {d.line([A0, cg(1 + 3 * hx, 1)], { color: "teal", w: 4 })}
        {[0, 1, 2].map((i) => <g key={i}>{d.label([cg(1.5 + i, 0.5)[0], cg(1.5 + i, 0.5)[1] + 4], `${i + 1}`, { size: 26, color: "teal", op: clamp(hx * 3 - i) })}</g>)}
      </g>
      <g opacity={ease(t, T.v, T.v + 300)}>
        {d.line([cg(4, 1), cg(4, 1 + 2 * vy)], { color: "coral", w: 4 })}
        {[0, 1].map((i) => <g key={i}>{d.label([cg(4.5, 1.5 + i)[0], cg(4.5, 1.5 + i)[1]], `${i + 1}`, { size: 26, color: "coral", op: clamp(vy * 2 - i) })}</g>)}
      </g>
      <g transform={`translate(0 ${off})`} opacity={ease(t, 300, 700)}>{arr(A0, A1, "gold", "pig:red")}</g>
      <g opacity={lab}>
        {d.plate(cg(1.2, 3.55)[0] - 10, cg(1.2, 3.55)[1] - 34, 210, 62)}
        {d.eq(cg(1.2, 3.55)[0], cg(1.2, 3.55)[1] + 10, "⃗{a} = (3, 2)", { size: 32, color: "gold" })}
      </g>
      <g opacity={add}>
        {arr(A1, cg(5, 5), "lilac", "pig:lapis")}
        {d.label([cg(4.5, 4)[0] + 26, cg(4.5, 4)[1]], "⃗{b} = (1, 2)", { size: 26, color: math ? "lilac" : "ink", anchor: "start" })}
      </g>
      <g opacity={sum}>
        {math ? d.arrow(A0, cg(5, 5), { color: "teal", w: 3, h: 15, dash: "8 6" }) : d.line([A0, cg(5, 5)], { color: "gold", w: 3, dash: "8 6" })}
        {d.plate(250, 30, 460, 74)}
        {d.eq(480, 80, "(3, 2) + (1, 2) = (‹4›, ‹4›)", { size: 34, anchor: "middle", color: "ink" })}
      </g>
    </g>
  );
};
const compArt = { title: "타일 위에 놓인 화살", dur: 11600,
  caps: [[0, "타일 위에 화살을 놓으면"], [2600, "가로로 3칸, 세로로 2칸"], [5200, "성분 (3, 2) — 화살에 좌표를 입혀요"], [8000, "덧셈·실수배가 성분별 숫자 계산이 돼요"]],
  draw: (t, d) => compDraw(t, d, false, { h: 2700, v: 4100, lab: 5300, add: 8100 }) };
const compMath = { title: "벡터의 성분 (3, 2)", dur: 9200,
  caps: [[0, "타일 위에 화살"], [2600, "가로 3칸, 세로 2칸"], [5400, "성분 (3, 2) — 화살에 좌표를"]],
  draw: (t, d) => compDraw(t, d, true, { h: 2700, v: 4100, lab: 5500, add: 1e9 }) };

/* ══════════ 19 벡터의 내적 — 한 화살이 다른 화살에 드리운 그림자 ══════════ */
const dotDraw = (t, d, math, T) => {
  const O = [200, 450], u = 100, A = [O[0] + 4 * u, O[1]], B = polarS(O, 3 * u, 60), Sh = [B[0], O[1]];
  const on = ease(t, 200, 1100), sun = ease(t, T.sun, T.sun + 1000), sh = ease(t, T.sun + 900, T.sun + 1800);
  const rot = ease(t, T.prod, T.prod + 1000), sweep = ease(t, T.prod + 1100, T.prod + 2100), fin = ease(t, T.fin, T.fin + 900);
  const shLen = Sh[0] - O[0];
  const rTip = [O[0] + shLen * Math.cos((Math.PI / 2) * rot), O[1] + shLen * Math.sin((Math.PI / 2) * rot)];
  const arr = (a, b, color, fl) => (math ? d.arrow(a, b, { color, w: 4.6, h: 18 }) : P.Arrow(d, a, b, { fl }));
  return (
    <g>
      <g opacity={sun * 0.5}>
        {[230, 280, 330, 380, 430, 480, 530].map((x) => <g key={x}>{d.line([[x, 120], [x, x > B[0] - 2 && x < B[0] + 2 ? B[1] : O[1] - 6]], { color: "gold", w: 1.6, dash: "4 9" })}</g>)}
      </g>
      {P.Sun(d, [380, lerp(-40, 70, sun)], 52, { rays: 12, spin: t / 60, op: sun })}
      <g opacity={sweep * (1 - fin * 0.3)}>
        {d.art ? d.fillShape([O, [O[0] + 4 * u * sweep, O[1]], [O[0] + 4 * u * sweep, O[1] + shLen], [O[0], O[1] + shLen]], { color: "pig:yellow", k: 0.3 })
          : d.wash([O, [O[0] + 4 * u * sweep, O[1]], [O[0] + 4 * u * sweep, O[1] + shLen], [O[0], O[1] + shLen]], { color: "gold", fo: 0.28 })}
        {d.line([[O[0], O[1] + shLen], [O[0] + 4 * u * sweep, O[1] + shLen]], { color: "gold", w: 2.4, dash: "6 6" })}
        {d.word([O[0] + 2 * u, O[1] + shLen / 2 + 4], "1.5 × 4 = 6", { size: 30, color: "ink", op: ease(t, T.prod + 1900, T.prod + 2500) })}
      </g>
      <g opacity={on}>
        {arr(O, A, "teal", "pig:verdi")}
        {arr(O, B, "coral", "pig:red")}
        {d.label([A[0] + 28, A[1] + 30], "⃗{a}", { size: 34, color: "teal" })}
        {d.label([B[0] + 26, B[1] - 18], "⃗{b}", { size: 34, color: "coral" })}
        {angMark(d, O, A, B, { r: 56, color: "gold", label: "θ", size: 28 })}
        {d.label([mid(O, A)[0] + 60, O[1] - 22], "|⃗{a}| = 4", { size: 22, color: "teal", op: ease(t, T.prod, T.prod + 500) })}
        {d.label([mid(O, B)[0] - 54, mid(O, B)[1] - 6], "|⃗{b}| = 3", { size: 22, color: "coral", op: ease(t, T.prod, T.prod + 500) })}
      </g>
      <g opacity={sh}>
        {d.line([B, Sh], { color: "gold", w: 2.6, dash: "6 6" })}
        {d.right(Sh, A, B, { s: 14 })}
        {d.line([O, rot > 0 ? rTip : Sh], { color: "gold", w: 12, op: 0.75 })}
        {d.label([O[0] + shLen / 2 + 10, O[1] + 36], d.art ? "그림자 = |⃗{b}| cos θ = 1.5" : "|⃗{b}| cos θ = 1.5", { size: 22, color: "gold", op: 1 - rot })}
        {d.label([rTip[0] - 18, rTip[1] - 4], "|⃗{b}| cos θ = 1.5", { size: 22, color: "gold", anchor: "end", op: rot * (1 - fin) })}
      </g>
      <g opacity={fin}>
        {d.plate(540, 40, 390, 128)}
        {d.eq(735, 92, "⃗{a}·⃗{b} = |⃗{a}||⃗{b}| cos θ", { size: 32, anchor: "middle", color: "ink" })}
        {d.eq(735, 142, "= 4 × 3 × {1/2} = 6", { size: 28, anchor: "middle", color: "gold" })}
      </g>
      {d.word([735, 230], "결과는 화살이 아닌 수", { size: 26, color: "gold", op: ease(t, T.prod + 2300, T.prod + 2900) })}
    </g>
  );
};
const dotArt = { title: "한 화살이 다른 화살에 드리운 그림자", dur: 12200,
  caps: [[0, "화살 a⃗와 b⃗, 사이각 θ"], [2800, "위에서 빛을 비추면 b⃗가 a⃗에 그림자를 드리워요"], [5800, "그림자 길이 × a⃗의 길이 — 결과는 수"], [8800, "내적 a⃗·b⃗ = |a⃗||b⃗|cosθ"]],
  draw: (t, d) => dotDraw(t, d, false, { sun: 2900, prod: 5900, fin: 8900 }) };
const dotMath = { title: "내적 — 그림자 길이 × 길이", dur: 10600,
  caps: [[0, "화살 a⃗와 b⃗, 사이각 θ"], [2800, "위에서 빛 — b⃗가 a⃗에 그림자"], [5800, "그림자 길이 × |a⃗| — 내적, 결과는 수"]],
  draw: (t, d) => dotDraw(t, d, true, { sun: 2900, prod: 5900, fin: 8200 }) };

/* ══════════ 20 직선의 방정식 — 여기서 출발해 이쪽으로 쭉 ══════════ */
const lineVecDraw = (t, d, math, T) => {
  const O = [110, 590], A = [300, 440], dv = [108, -46], at = (s) => [A[0] + dv[0] * s, A[1] + dv[1] * s];
  const post = ease(t, 200, 900), arrow = ease(t, T.dir, T.dir + 700);
  const go = ease(t, T.walk, T.walk + 2600, E.lin), back = ease(t, T.line, T.line + 900), fin = ease(t, T.fin, T.fin + 900);
  const s = 4 * go, kid = at(s), ang = deg(Math.atan2(dv[1], dv[0]));
  const steps = []; for (let k = 0.25; k < s; k += 0.5) steps.push(k);
  const Pp = at(2.5);
  return (
    <g>
      <g opacity={back}>
        {d.line([at(-1.6), at(5.6)], { color: "gold", w: 3.6 })}
        {d.word([at(5.2)[0] - 10, at(5.2)[1] - 40], "자취 = 직선", { size: 26, color: "gold" })}
      </g>
      {!math && steps.map((k, i) => <g key={i}>{foot(d, [at(k)[0] + (i % 2 ? 5 : -5), at(k)[1] + (i % 2 ? 9 : -9)], ang, 16, { op: 0.55 * (1 - back * 0.5), color: "gold" })}</g>)}
      {math && <g>{d.line([A, kid], { color: "gold", w: 3.6, op: go > 0 ? 1 - back : 0 })}</g>}
      {[1, 2, 3, 4].map((k) => <g key={k} opacity={clamp(s - k + 0.6) * (1 - fin * 0.6)}>
        {d.dot(at(k), { r: 6, color: "teal" })}
        {d.label([at(k)[0] + 6, at(k)[1] + 34], `*t* = ${k}`, { size: 22, color: "teal" })}
      </g>)}
      {math ? <g opacity={post}>{d.dot(A, { r: 9, color: "line" })}</g> : P.Post(d, [A[0], A[1] + 30], [A[0], A[1] - 70], { w: 12, op: post })}
      {d.label([A[0] - 30, A[1] + 30], "A", { size: 30, op: post })}
      <g opacity={arrow}>
        {math ? d.arrow(A, at(1), { color: "coral", w: 5, h: 18 }) : P.Arrow(d, A, at(1), { fl: "pig:red", w: 7 })}
        {d.label([at(0.5)[0] - 6, at(0.5)[1] - 36], "⃗{d}", { size: 32, color: "coral" })}
      </g>
      {!math && P.Kid(d, kid, 74, { walk: go > 0 && go < 1 ? (t / 600) % 1 : null, color: "pig:lapis", op: ease(t, T.walk - 400, T.walk) * (1 - fin) })}
      <g opacity={fin}>
        {d.dot(O, { r: 8, color: "line" })}{d.label([O[0] - 20, O[1] + 8], "O", { size: 26 })}
        {math ? d.arrow(O, A, { color: "teal", w: 3.6, h: 15 }) : P.Arrow(d, O, A, { fl: "pig:verdi", w: 5 })}
        {math ? d.arrow(O, Pp, { color: "lilac", w: 3.6, h: 15 }) : P.Arrow(d, O, Pp, { fl: "pig:lapis", w: 5 })}
        {d.dot(Pp, { r: 8, color: "gold" })}{d.label([Pp[0] + 4, Pp[1] - 30], "P", { size: 28, color: "gold" })}
        {d.label([mid(O, A)[0] - 30, mid(O, A)[1]], "⃗{a}", { size: 30, color: "teal" })}
        {d.label([mid(O, Pp)[0] + 22, mid(O, Pp)[1] + 22], "⃗{p}", { size: 30, color: math ? "lilac" : "ink" })}
        {d.plate(560, 450, 370, 100)}
        {d.eq(745, 512, "⃗{p} = ⃗{a} + *t*⃗{d}", { size: 40, anchor: "middle", color: "gold" })}
      </g>
    </g>
  );
};
const lineVecArt = { title: "여기서 출발해 이쪽으로 쭉", dur: 12000,
  caps: [[0, "기둥(한 점)에서 출발해"], [2800, "화살(방향) 쪽으로 쭉 걸어가면"], [5600, "자취가 직선 — 한 점과 방향이면 직선"], [8600, "p⃗ = a⃗ + t·d⃗ — 벡터 방정식"]],
  draw: (t, d) => lineVecDraw(t, d, false, { dir: 1400, walk: 2900, line: 5700, fin: 8700 }) };
const lineVecMath = { title: "직선의 벡터방정식", dur: 10400,
  caps: [[0, "기둥(한 점 A)에서 출발"], [2200, "화살(방향) 쪽으로"], [4400, "쭉 걸어가면"], [6800, "자취가 직선 — 벡터 방정식"]],
  draw: (t, d) => lineVecDraw(t, d, true, { dir: 2300, walk: 4300, line: 6900, fin: 7700 }) };

/* ══════════ 21 평면의 방정식 — 판 위에 곧게 선 화살 ══════════ */
const PLN = (() => {
  const n = norm3([0.22, -0.28, 1]), e1 = norm3(cross3([0, 1, 0], n)), e2 = cross3(n, e1);
  return { n, e1, e2 };
})();
const planeVecDraw = (t, d, math, T) => {
  const cam = camera({ yaw: -30 + 10 * Math.sin(t / 3200), pitch: 20, scale: 92, cx: 360, cy: 360, target: [0, 0, 0.6] });
  const q = (v) => pj(cam, v), A = [0, 0, 0], { n, e1, e2 } = PLN;
  const board = quad3(A, mul3(e1, 2.6), mul3(e2, 2.0)).map(q);
  const on = ease(t, 0, 800), up = ease(t, 500, 1600, E.back), mv = ease(t, T.mv, T.mv + 500), eq1 = ease(t, T.eq, T.eq + 800), fin = ease(t, T.fin, T.fin + 900);
  const ph = Math.max(0, t - T.mv) / 1100;
  const Pq = add3(add3(A, mul3(e1, 1.9 * Math.cos(ph))), mul3(e2, 1.4 * Math.sin(ph)));
  const ap = norm3(sub3(Pq, A));
  const GH = [0.9, 2.6, 4.2].map((a) => add3(mul3(e1, 1.9 * Math.cos(a)), mul3(e2, 1.4 * Math.sin(a))));
  const nTip = add3(A, mul3(n, 2.1 * up));
  return (
    <g>
      <g opacity={on}>
        {math ? d.wash(board, { color: "sky", op: 1, fo: 0.16 }) : d.fillShape(board, { color: "pig:wood", k: 0.4 })}
        {d.line(board, { closed: true, color: "line", w: 2.4 })}
        {!math && [0.25, 0.5, 0.75].map((k) => <g key={k}>{d.line([lerp2(board[0], board[3], k), lerp2(board[1], board[2], k)], { color: "pig:dark", w: 1.4, op: 0.35 })}</g>)}
      </g>
      {GH.map((g, i) => <g key={i} opacity={clamp((t - T.mv) / 1100 - 0.4 - i * 1.6) * 0.6 * (1 - fin * 0.5)}>
        {d.line([q(A), q(g)], { color: "teal", w: 2.4, dash: "6 6" })}
        {right3(d, cam, A, norm3(g), n, 0.26, { color: "gold", w: 2 })}
      </g>)}
      <g opacity={mv}>
        {math ? d.arrow(q(A), q(Pq), { color: "teal", w: 3.6, h: 15 }) : P.Arrow(d, q(A), q(Pq), { fl: "pig:verdi", w: 5 })}
        {right3(d, cam, A, ap, n, 0.3, { color: "gold", w: 3 })}
        {d.dot(q(Pq), { r: 7, color: "teal" })}
        {d.label([q(Pq)[0] + 18, q(Pq)[1] + 20], "P", { size: 26, color: "teal" })}
      </g>
      {math ? d.arrow(q(A), q(nTip), { color: "coral", w: 5, h: 18, op: up > 0.02 ? 1 : 0 }) : P.Arrow(d, q(A), q(nTip), { fl: "pig:red", w: 7, op: up > 0.02 ? 1 : 0 })}
      {d.label([q(nTip)[0] + 30, q(nTip)[1] + 4], "⃗{n}", { size: 34, color: "coral", op: up })}
      {d.dot(q(A), { r: 7, color: "line", op: on })}{d.label([q(A)[0] - 26, q(A)[1] + 22], "A", { size: 26, op: on })}
      {d.word([360, 600], "판 위 어느 쪽으로 가도 ⊥", { size: 26, color: "gold", op: fade(t, T.mv + 800, T.eq + 400) })}
      <g opacity={eq1}>
        {d.plate(600, 60, 330, 96)}
        {d.eq(765, 122, "⃗{n}·⃗{AP} = 0", { size: 38, anchor: "middle", color: "ink" })}
        {d.word([765, 196], "'모든 방향과 수직'이 한 줄", { size: 22, color: "soft" })}
      </g>
      <g opacity={fin}>
        {d.plate(560, 470, 380, 120)}
        {d.eq(750, 518, "⃗{n} = (*a*, *b*, *c*), A(*x*_{1}, *y*_{1}, *z*_{1})", { size: 22, anchor: "middle", color: "soft" })}
        {d.eq(750, 568, "*a*(*x* − *x*_{1}) + *b*(*y* − *y*_{1}) + *c*(*z* − *z*_{1}) = 0", { size: 22, anchor: "middle", color: "gold" })}
        {d.word([360, 600], "점 하나 + 법선벡터 하나 = 평면", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const PLN_CAPS = [[0, "판(평면) 위에 곧게 선 화살 — 법선벡터"], [3000, "판 위의 어느 방향과도 수직"], [6000, "'모든 방향과 수직'이 내적 = 0 한 줄"], [9000, "점 하나 + 법선벡터 하나면 평면"]];
const planeVecArt = { title: "판 위에 곧게 선 화살", dur: 12400, caps: PLN_CAPS,
  draw: (t, d) => planeVecDraw(t, d, false, { mv: 3100, eq: 6100, fin: 9100 }) };
const planeVecMath = { title: "평면의 방정식 — 법선벡터", dur: 12400, caps: PLN_CAPS,
  draw: (t, d) => planeVecDraw(t, d, true, { mv: 3100, eq: 6100, fin: 9100 }) };

export const SCENES = {
  "h3-3-01:l": { art: parabArt, math: parabMath },
  "h3-3-02:e": { art: ellipseArt, math: ellipseMath },
  "h3-3-03:h": { art: hyperArt, math: hyperMath },
  "h3-3-04:f": { art: flashArt, math: coneMath },
  "h3-3-05:t": { art: tanParArt, math: tanParMath },
  "h3-3-06:t": { art: tanEllArt, math: tanEllMath },
  "h3-3-07:t": { art: tanHypArt, math: tanHypMath },
  "h3-3-08:c": { art: skewArt, math: skewMath },
  "h3-3-09:p": { art: tpArt, math: tpMath },
  "h3-3-10:s": { art: shadowArt, math: shadowMath },
  "h3-3-11:z": { art: cdArt, math: cdMath },
  "h3-3-12:m": { art: s3Art, math: s3Math },
  "h3-3-13:b": { art: sphereArt, math: sphereMath },
  "h3-3-14:a": { art: vecMeanArt, math: vecMeanMath },
  "h3-3-15:p": { art: vecAddArt, math: vecAddMath },
  "h3-3-16:k": { art: vecScaleArt, math: vecScaleMath },
  "h3-3-17:o": { art: posVecArt, math: posVecMath },
  "h3-3-18:g": { art: compArt, math: compMath },
  "h3-3-19:d": { art: dotArt, math: dotMath },
  "h3-3-20:l": { art: lineVecArt, math: lineVecMath },
  "h3-3-21:n": { art: planeVecArt, math: planeVecMath },
};
