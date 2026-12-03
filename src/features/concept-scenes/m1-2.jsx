// ashrain.out — 중1-2 개념 장면(움직이는 그림) — 기본 도형 · 작도와 합동 · 평면도형 · 입체도형 · 자료의 정리
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp, camera, rad, cross3, sub3, facing, lambert } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, both, check, brace, track } from "./parts";

const angOf = (V, Pt) => (Math.atan2(-(Pt[1] - V[1]), Pt[0] - V[0]) * 180) / Math.PI;   // 수학 각(도)
const polarS = (c, r, a) => [c[0] + r * Math.cos(rad(a)), c[1] - r * Math.sin(rad(a))];  // 수학 각 → 무대 좌표
const arcS = (c, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => polarS(c, r, a0 + ((a1 - a0) * i) / n));

/* ══════════ 01 점 · 선 · 면 — 점이 움직이면 선 ══════════ */
const dotsDraw = (t, d, math) => {
  const P0 = [220, 430], P1 = [620, 430], V = [90, -230];
  const pop = ease(t, 300, 900, E.back), run = ease(t, 3100, 5300), sw = ease(t, 6300, 8700);
  const tip = lerp2(P0, P1, run);
  const a = [P0[0] + V[0] * sw, P0[1] + V[1] * sw], b = [P1[0] + V[0] * sw, P1[1] + V[1] * sw];
  const pen = run < 1 ? tip : sw > 0 ? b : P1;
  const row = ease(t, 9700, 10600);
  const L = math ? ["0차원", "1차원", "2차원"] : ["點", "線", "面"];
  return (
    <g>
      {sw > 0 && (d.art ? d.fillShape([P0, P1, b, a], { color: "pig:yellow", k: 0.3 }) : d.wash([P0, P1, b, a], { color: "gold", op: 1, fo: 0.26 }))}
      {sw > 0 && d.line([a, b], { color: "gold", w: 5 })}
      {run > 0 && d.line([P0, tip], { color: "gold", w: 6 })}
      {d.dot(P0, { r: 10 * pop, color: "coral" })}
      {!math && P.BrushPen(d, pen, 170, { op: 1 - ease(t, 9200, 9700) })}
      {d.word([P0[0] - 40, P0[1] + 50], L[0], { size: math ? 30 : 48, color: "coral", op: ease(t, 700, 1400) })}
      {d.word([(P0[0] + P1[0]) / 2, P0[1] + 50], L[1], { size: math ? 30 : 48, color: "gold", op: ease(t, 4600, 5300) })}
      {d.word([(P0[0] + P1[0]) / 2 + V[0] / 2 + 10, P0[1] + V[1] / 2], L[2], { size: math ? 34 : 56, color: "ink", op: ease(t, 8000, 8800) })}
      {math && <g>
        {d.label([P0[0] - 26, P0[1] - 30], "P", { size: 30, op: pop })}
        {d.arrow([P0[0] + 40, P0[1] - 40], [P0[0] + 150, P0[1] - 40], { color: "coral", w: 3, op: fade(t, 3100, 5600) })}
        {d.arrow([(P0[0] + P1[0]) / 2, P0[1] - 16], [(P0[0] + P1[0]) / 2 + V[0] * 0.5, P0[1] - 16 + V[1] * 0.5], { color: "teal", w: 3, op: fade(t, 6300, 8900) })}
      </g>}
      {!math && <g opacity={row}>
        {d.word([760, 150], "0차원", { size: 30, color: "coral" })}
        {d.word([760, 200], "↓", { size: 30, color: "soft" })}
        {d.word([760, 250], "1차원", { size: 30, color: "gold" })}
        {d.word([760, 300], "↓", { size: 30, color: "soft" })}
        {d.word([760, 350], "2차원", { size: 30 })}
      </g>}
    </g>
  );
};
const dotsArt = { title: "點→線 — 점이 움직이면 선", dur: 12800,
  caps: [[0, "점 하나 — 點(점)"], [3000, "점이 움직이면 자취가 선 — 線(선)"], [6200, "선이 움직이면 면 — 面(면)"], [9600, "0차원 → 1차원 → 2차원"]],
  draw: (t, d) => dotsDraw(t, d, false) };
const dotsMath = { title: "점 → 선 → 면 — 움직인 자취", dur: 11000,
  caps: [[0, "점 하나 — 0차원"], [3000, "점이 움직인 자취가 선 — 1차원"], [6200, "선이 움직인 자취가 면 — 2차원"]],
  draw: (t, d) => dotsDraw(t, d, true) };

/* ══════════ 02 각 — 문틈의 각 ══════════ */
const doorDraw = (t, d, math) => {
  const O = [300, 470], R = 380;
  const ang = 20 * ease(t, 3100, 4300) + 50 * ease(t, 6100, 7600);
  const A = polarS(O, R, 0), B = polarS(O, R, ang);
  const hi = ease(t, 9100, 9900);
  const lab = ang < 1 ? "" : math ? `${Math.round(ang)}°` : ang < 45 ? "작은 각" : "큰 각";
  return (
    <g>
      {!math && <>
        {d.poly([[40, O[1] + 14], [O[0] - 12, O[1] + 14], [O[0] - 12, O[1] + 44], [40, O[1] + 44]], { fill: "pig:metal", w: 2.2 })}
        {d.poly([[O[0] + R + 14, O[1] + 14], [920, O[1] + 14], [920, O[1] + 44], [O[0] + R + 14, O[1] + 44]], { fill: "pig:metal", w: 2.2 })}
        {d.word([170, O[1] + 80], "벽", { size: 26, color: "soft" })}
      </>}
      {d.line([O, A], { color: math ? "line" : "soft", w: math ? 3.4 : 2.4, dash: math ? undefined : "9 8" })}
      {ang > 0.5 && d.wash([O, ...arcS(O, R * 0.42, 0, ang)], { color: "gold", op: 1, fo: (d.art ? 0.16 : 0.2) + 0.12 * hi })}
      {ang > 0.5 && d.arc(O, R * 0.42, 0, ang, { color: "gold", w: 3 + 2 * hi })}
      {math ? d.line([O, B], { color: "coral", w: 4 }) : P.Door(d, O, R, { ang })}
      {lab && d.word(polarS(O, R * 0.42 + 56, ang / 2), lab, { size: math ? 32 : 30, color: "gold" })}
      {math && <>{d.dot(O, { r: 7, color: "line" })}{d.label([O[0] - 26, O[1] + 26], "O", { size: 30 })}
        {d.label([A[0] + 28, A[1]], "A", { size: 30 })}{d.label(polarS(O, R + 30, ang), "B", { size: 30, op: clamp(ang / 5) })}</>}
      {!math && d.word([O[0] - 4, O[1] - 46], "경첩", { size: 24, color: "soft", op: fade(t, 300, 3000) })}
      {d.word([700, 140], "열린 만큼 = 각의 크기", { size: 32, color: "gold", op: hi })}
    </g>
  );
};
const doorArt = { title: "문틈의 각 — 살짝 vs 활짝", dur: 12200,
  caps: [[0, "경첩이 꼭짓점, 문짝이 반직선"], [3000, "살짝 열면 작은 각"], [6000, "활짝 열면 큰 각"], [9000, "열린 만큼이 각의 크기"]],
  draw: (t, d) => doorDraw(t, d, false) };
const doorMath = { title: "∠AOB — 두 반직선이 벌어진 만큼", dur: 12200,
  caps: [[0, "경첩 O에서 뻗은 반직선 하나"], [3000, "살짝 열면 20°"], [6000, "활짝 열면 70°"], [9000, "두 반직선이 벌어진 만큼이 각"]],
  draw: (t, d) => doorDraw(t, d, true) };

/* ══════════ 03 꼬인 위치 — 고가도로 ══════════ */
const ROAD = (() => {
  const low = [[-4.2, -0.55, 0], [4.2, -0.55, 0], [4.2, 0.55, 0], [-4.2, 0.55, 0]];
  const a = rad(58), u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], H = 1.5, half = 3.8, w = 0.48;
  const up = [[-half, -w], [half, -w], [half, w], [-half, w]].map(([s, k]) => [u[0] * s + n[0] * k, u[1] * s + n[1] * k, H]);
  const pil = [-2.6, -1.3, 1.3, 2.6].map((s) => [u[0] * s, u[1] * s]);
  return { low, up, pil, H, u, half };
})();
const overDraw = (t, d, math, sched) => {
  const pitch = track(t, sched.map(([tt, pv]) => [tt, [pv, 0]]))[0];
  const yaw = lerp(-28, 0, clamp((60 - pitch) / 54));
  const cam = camera({ yaw, pitch, scale: 82, cx: 480, cy: 330 + (pitch < 30 ? 70 : 0) * clamp((30 - pitch) / 24), target: [0, 0, 0.6] });
  const Pj = (q) => cam.p(q).slice(0, 2);
  const lowP = ROAD.low.map(Pj), upP = ROAD.up.map(Pj);
  const l0 = Pj([-4.2, 0, 0]), l1 = Pj([4.2, 0, 0]);
  const m0 = Pj([-ROAD.u[0] * ROAD.half, -ROAD.u[1] * ROAD.half, ROAD.H]), m1 = Pj([ROAD.u[0] * ROAD.half, ROAD.u[1] * ROAD.half, ROAD.H]);
  const fin = ease(t, sched.fin, sched.fin + 900);
  return (
    <g>
      {math ? d.wash(lowP.map((p, i) => lerp2(p, Pj([ROAD.low[i][0], ROAD.low[i][1] * 4.4, 0]), 1)), { color: "sky", op: 0.8 })
        : d.poly(lowP, { fill: "pig:metal", w: 2.2 })}
      {d.line([l0, l1], { color: math ? "teal" : "gold", w: math ? 4 : 3, dash: math ? undefined : "16 12" })}
      {ROAD.pil.map((q, i) => <g key={i}>{d.line([Pj([q[0], q[1], 0]), Pj([q[0], q[1], ROAD.H])], { color: math ? "soft" : "pig:paper", w: math ? 2 : 9, dash: math ? "6 6" : undefined })}</g>)}
      {!math && d.poly(upP, { fill: "pig:paper", k: 0.42, w: 2.4 })}
      {d.line([m0, m1], { color: "coral", w: math ? 4 : 3, dash: math ? undefined : "16 12" })}
      {math && <>{d.label([l1[0] + 22, l1[1]], "l", { size: 34, color: "teal" })}{d.label([m1[0] + 18, m1[1] - 10], "m", { size: 34, color: "coral" })}</>}
      {d.word([480, 590], math ? "한 평면 위에 있지 않은 두 직선" : "평행도 아니고, 만나지도 않아요", { size: 30, color: "gold", op: fin })}
      {d.word([150, 80], pitch > 70 ? "위에서 보면" : pitch < 20 ? "옆에서 보면" : "", { size: 30, color: "soft", op: fin ? 1 - fin : 1 })}
      {d.word([480, 110], "꼬인 위치", { size: 52, color: "gold", op: fin })}
    </g>
  );
};
const OVER_ART = Object.assign([[0, 34], [900, 34], [3000, 89], [5800, 89], [6400, 5], [8800, 5], [9800, 28]], { fin: 9300 });
const OVER_MATH = Object.assign([[0, 89], [2900, 89], [3500, 5], [6000, 5], [6900, 28]], { fin: 6400 });
const overArt = { title: "고가도로 — 위에서 vs 옆에서", dur: 12800,
  caps: [[0, "고가도로와 그 아래 도로"], [3000, "위에서 보면 X자로 만나는 것 같죠?"], [6000, "옆에서 보면? 높이가 달라 영영 안 만나요"], [9200, "평행도 아니고 만나지도 않음 — 꼬인 위치"]],
  draw: (t, d) => overDraw(t, d, false, OVER_ART) };
const overMath = { title: "꼬인 위치 — 만나지도 평행하지도 않은 두 직선", dur: 10200,
  caps: [[0, "위에서 보면 X자로 만나는 듯"], [3000, "옆에서 보면 높이가 달라요"], [6200, "한 평면에 있지 않은 두 직선 — 꼬인 위치"]],
  draw: (t, d) => overDraw(t, d, true, OVER_MATH) };

/* ══════════ 04 평행선의 성질 — 철길에 걸친 사다리 ══════════ */
const railDraw = (t, d, math) => {
  const y1 = 250, y2 = 430, A = [250, 560], B = [700, 110];
  const X1 = [380, y2], X2 = [560, y1];
  const lay = ease(t, 600, 2000), co = ease(t, 3100, 4000), al = ease(t, 6100, 7000), fin = ease(t, 9100, 9900);
  const up = angOf(X1, B), dn = up + 180;
  const mark = (V, a0, a1, color, op, lab) => (
    <g opacity={op}>
      {d.art ? d.fillShape([V, ...arcS(V, 64, a0, a1, 12)], { color, k: 0.45 }) : d.wash([V, ...arcS(V, 64, a0, a1, 12)], { color, op: 1, fo: 0.4 })}
      {d.arc(V, 64, a0, a1, { color, w: 4 })}
      {lab && d.label(polarS(V, 94, (a0 + a1) / 2), lab, { size: 28, color })}
    </g>
  );
  return (
    <g>
      {[y1, y2].map((y, i) => <g key={i}>
        {!math && Array.from({ length: 16 }, (_, k) => <g key={k}>{d.line([[90 + k * 52, y - 16], [90 + k * 52, y + 16]], { color: "pig:wood", w: 6, op: 0.55 })}</g>)}
        {d.line([[70, y], [890, y]], { color: math ? "line" : "pig:metal", w: math ? 3.4 : 8 })}
        {math && d.label([910, y], i ? "m" : "l", { size: 32, color: "soft" })}
        {math && d.label([120, y - 22], "›", { size: 30, color: "soft" })}
      </g>)}
      {math ? d.line([lerp2(A, B, 0), lerp2(A, B, lay)], { color: "coral", w: 4 }) : P.Ladder(d, A, lerp2(A, B, Math.max(0.02, lay)), { w: 34, n: Math.max(1, Math.round(9 * lay)) })}
      {mark(X1, 0, up, "gold", co, math ? "a" : "")}
      {mark(X2, 0, up, "gold", co * (1 - al * 0.7), math ? "b" : "")}
      {mark(X2, 180, dn, "teal", al, math ? "c" : "")}
      {d.word([780, 120], "동위각 — 같아요", { size: 30, color: "gold", op: fade(t, 3300, 6300) })}
      {d.word([780, 120], "엇각 — 같아요", { size: 30, color: "teal", op: ease(t, 6300, 7000) * (1 - fin) })}
      {math && d.eq(600, 590, "*a* = *b*,  *a* = *c*", { size: 34, anchor: "middle", op: fin })}
      {!math && d.word([480, 600], "평행선이면 동위각 · 엇각이 같다", { size: 30, color: "gold", op: fin })}
    </g>
  );
};
const railArt = { title: "철길에 걸친 사다리", dur: 12400,
  caps: [[0, "평행한 두 레일에 사다리를 비스듬히"], [3000, "같은 자리의 각 — 동위각, 크기가 같아요"], [6000, "엇갈린 자리의 각 — 엇각도 같아요"], [9000, "평행선이 만드는 규칙"]],
  draw: (t, d) => railDraw(t, d, false) };
const railMath = { title: "l ∥ m 이면 동위각 · 엇각이 같다", dur: 12400,
  caps: [[0, "평행한 두 레일에 사다리를 비스듬히"], [3000, "같은 자리의 각 — 동위각은 같아요"], [6000, "엇갈린 자리의 각 — 엇각도 같아요"], [9000, "l ∥ m 이면 a = b, a = c"]],
  draw: (t, d) => railDraw(t, d, true) };

/* ══════════ 05 작도 — 컴퍼스가 그리는 원 ══════════ */
const compassDraw = (t, d, math) => {
  const O = [400, 320], R = 180;
  const th = 360 * ease(t, 3100, 6000, E.sine);
  const Pp = polarS(O, R, th);
  const ring = ease(t, 6200, 7000), rule = ease(t, 9100, 10300);
  const H = [(O[0] + Pp[0]) / 2, (O[1] + Pp[1]) / 2 - 170];
  const legPoly = (a, b, w0, w1) => {
    const v = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(v[0], v[1]) || 1, n = [-v[1] / L, v[0] / L];
    return [[a[0] + n[0] * w0, a[1] + n[1] * w0], [b[0] + n[0] * w1, b[1] + n[1] * w1], [b[0] - n[0] * w1, b[1] - n[1] * w1], [a[0] - n[0] * w0, a[1] - n[1] * w0]];
  };
  const dots = math ? Array.from({ length: 36 }, (_, i) => i * 10) : [];
  return (
    <g>
      {th > 0.5 && d.arc(O, R, 0, th, { color: "gold", w: 4 })}
      {ring > 0 && d.circle(O, R, { color: "gold", w: 5, op: ring })}
      {math && dots.map((a, i) => <g key={i}>{d.dot(polarS(O, R, a), { r: 5, color: "coral", op: ease(t, 3100 + i * 70, 3300 + i * 70) * (1 - ring * 0.7) })}</g>)}
      {d.line([O, Pp], { color: "teal", w: 2.6, dash: "8 7", op: fade(t, 600, 6400) })}
      {d.label(mid(O, polarS(O, R, th - 18)), math ? "r" : "", { size: 30, color: "teal", op: fade(t, 600, 6400) })}
      {!math && <g opacity={1 - rule}>
        {d.poly(legPoly(H, O, 8, 2), { fill: "pig:metal", w: 2 })}
        {d.poly(legPoly(H, Pp, 8, 5), { fill: "pig:metal", w: 2 })}
        {d.circle(Pp, 6, { fill: "pig:ochre", color: "line", w: 1.6 })}
        {d.line([H, [H[0], H[1] - 26]], { color: "line", w: 6 })}
        {d.circle(H, 11, { fill: "pig:ochre", color: "line", w: 2 })}
      </g>}
      {d.dot(O, { r: 7, color: "ink" })}
      {math && d.label([O[0] - 22, O[1] + 24], "O", { size: 30 })}
      {d.word([O[0] + 74, O[1] + 66], "원", { size: 48, color: "gold", op: ring * (1 - rule) })}
      <g opacity={rule}>
        {!math && P.Ruler(d, [lerp(1100, 480, rule), 560], 620, { th: 30 })}
        {math && d.word([480, 590], "", {})}
        {d.line([[170, 543], [790, 543]], { color: "coral", w: 4, p: ease(t, 10300, 11300) })}
        {d.word([800, 150], math ? "컴퍼스 → 원" : "컴퍼스는 원", { size: 32, color: "gold" })}
        {d.word([800, 200], math ? "자 → 선" : "자는 선", { size: 32, color: "coral" })}
      </g>
    </g>
  );
};
const compassArt = { title: "compass — 두 다리로 걷는 원", dur: 13200,
  caps: [[0, "컴퍼스 한 다리를 한 점에 꽂고"], [3000, "빙 돌리면 — 한 점에서 같은 거리인 점들의 자취"], [6200, "그게 원이에요"], [9000, "눈금 없는 자는 선을 그을 때만 — 도구는 이 둘뿐"]],
  draw: (t, d) => compassDraw(t, d, false) };
const compassMath = { title: "한 점에서 거리 r 인 점들의 자취 — 원", dur: 13000,
  caps: [[0, "한 점 O, 거리 r"], [3000, "거리 r인 점을 하나씩 찍으면"], [6200, "자취가 원"], [9000, "자는 선, 컴퍼스는 원"]],
  draw: (t, d) => compassDraw(t, d, true) };

/* ══════════ 05 작도 — 옮긴 짝에는 프라임 ══════════ */
const copyAngle = {
  title: "옮긴 짝에는 프라임",
  dur: 12800,
  caps: [[0, "각 하나를 컴퍼스로 떠서 옮겨 볼까요"], [2900, "같은 반지름의 호 — 벌어짐을 그대로 복사"], [6200, "옮긴 각에는 프라임 — ∠X′O′Y′"], [9200, "′는 '원래 것을 옮긴 짝'이라는 표시예요"]],
  draw(t, d) {
    const O = [170, 450], O2 = [560, 450], A = 50, r = 150, L = 270;
    const X = polarS(O, L, 0), Y = polarS(O, L, A), X2 = polarS(O2, L, 0);
    const Pq = polarS(O, r, 0), Q = polarS(O, r, A), P2 = polarS(O2, r, 0), Q2 = polarS(O2, r, A);
    const a1 = ease(t, 3000, 3800), a2 = ease(t, 3900, 4700), ch = ease(t, 4800, 5500), a3 = ease(t, 5500, 6100);
    const ray = ease(t, 6300, 7200), pr = ease(t, 7200, 8000), fin = ease(t, 9300, 10100);
    const chord = Math.hypot(Q[0] - Pq[0], Q[1] - Pq[1]), cA = (Math.atan2(-(Q2[1] - P2[1]), Q2[0] - P2[0]) * 180) / Math.PI;
    return (
      <g>
        {d.line([O, X], { color: "line", w: 3.4, p: ease(t, 200, 900) })}
        {d.line([O, Y], { color: "line", w: 3.4, p: ease(t, 600, 1300) })}
        {d.line([O2, X2], { color: "line", w: 3.4, p: ease(t, 1300, 2000) })}
        {d.wash([O, ...arcS(O, 56, 0, A)], { color: "gold", op: ease(t, 900, 1500), fo: 0.3 })}
        {d.arc(O, r, -8, A + 10, { color: "teal", w: 2.6, p: a1 })}
        {d.arc(O2, r, -8, A + 10, { color: "teal", w: 2.6, p: a2 })}
        <g opacity={ch * (1 - ray * 0.6)}>{d.line([Pq, Q], { color: "coral", w: 2.4, dash: "6 6" })}</g>
        {d.arc(P2, chord, cA - 16, cA + 16, { color: "coral", w: 2.6, p: a3 })}
        {d.dot(Q2, { r: 6, color: "coral", op: a3 })}
        {d.line([O2, polarS(O2, L, A)], { color: "gold", w: 3.6, p: ray })}
        {d.wash([O2, ...arcS(O2, 56, 0, A)], { color: "gold", op: ray, fo: 0.3 })}
        {d.label([O[0] - 22, O[1] + 26], "O", { size: 30 })}
        {d.label([X[0] + 24, X[1]], "X", { size: 30 })}
        {d.label(polarS(O, L + 26, A), "Y", { size: 30 })}
        {d.label([O2[0] - 24, O2[1] + 26], "O′", { size: 30, op: ease(t, 1300, 2000), color: pr > 0.5 ? "gold" : "ink" })}
        {d.label([X2[0] + 28, X2[1]], "X′", { size: 30, op: ease(t, 1600, 2200), color: pr > 0.5 ? "gold" : "ink" })}
        {d.label(polarS(O2, L + 28, A), "Y′", { size: 30, op: pr, color: "gold" })}
        {d.eq(480, 110, "∠XOY = ∠X′O′Y′", { size: 44, anchor: "middle", op: pr })}
        {d.word([700, 590], "′ = 원래 것을 옮긴 짝", { size: 32, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 06 합동 — 쿠키 틀 ══════════ */
const COOK = [[260, 420], [480, 420], [700, 420]];
const cookieArt = {
  title: "쿠키 틀 — 합동 제조기",
  dur: 11400,
  caps: [[0, "같은 틀로 반죽을 찍어내면…"], [3400, "똑같은 쿠키들이 나와요"], [6800, "포개 볼까요? — 빈틈없이 딱 맞으면 합동!"]],
  draw(t, d) {
    const press = (i) => 400 + i * 1000;
    const cut = (i) => ease(t, press(i) + 400, press(i) + 650);
    const cutterAt = (() => {
      const ks = [[0, [COOK[0][0], 230]]];
      COOK.forEach((c, i) => { ks.push([press(i) + 400, [c[0], c[1]]], [press(i) + 700, [c[0], 230]]); if (i < 2) ks.push([press(i + 1), [COOK[i + 1][0], 230]]); });
      ks.push([3800, [1100, 230]]);
      return track(t, ks);
    })();
    const bake = ease(t, 3400, 4400), lift = ease(t, 3600, 4600);
    const mv = ease(t, 7000, 8600), glow = ease(t, 8700, 9400);
    const c3 = lerp2([COOK[2][0], COOK[2][1] - 40 * lift], [COOK[0][0], COOK[0][1] - 40 * lift], mv);
    return (
      <g>
        {d.poly([[110, 330], [850, 330], [880, 520], [80, 520]], { fill: "pig:paper", k: 0.42, w: 2.4, op: 1 - lift * 0.5 })}
        {COOK.map((c, i) => <g key={i}>{d.poly(P.starPts(c, 78), { color: "line", w: 1.6, op: cut(i) * (1 - lift), dash: "5 5" })}</g>)}
        {[0, 1].map((i) => <g key={i}>{P.StarCookie(d, [COOK[i][0], COOK[i][1] - 40 * lift], 78, { op: cut(i), bake })}</g>)}
        {glow > 0 && <path d={`M${P.starPts([COOK[0][0], COOK[0][1] - 40 * lift], 92).map((p) => p.join(" ")).join("L")}Z`} fill={d.col("gold")} fillOpacity={0.2 * glow} />}
        {P.StarCookie(d, c3, 78, { op: cut(2), bake })}
        {P.StarCutter(d, cutterAt, 80, { op: 1 - ease(t, 3700, 3900) })}
        {d.word([COOK[0][0], 200], "합동!", { size: 52, color: "gold", op: glow })}
        {d.word([700, 180], "빈틈없이 딱", { size: 32, color: "gold", op: glow })}
      </g>
    );
  },
};
const TRI = { A: [230, 170], B: [110, 450], C: [400, 450] };
const cookieMath = {
  title: "세 변이 같은 두 삼각형 — 포개면 딱",
  dur: 12400,
  caps: [[0, "두 삼각형, 세 변이 각각 같아요"], [3000, "AB = DE, BC = EF, CA = FD"], [6200, "옮겨서 포개면…"], [9000, "빈틈없이 딱 — 합동 △ABC ≡ △DEF"]],
  draw(t, d) {
    const k = ease(t, 6300, 8600);
    const rot = lerp(-24, 0, k), off = lerp2([450, 40], [0, 0], k);
    const c0 = [(TRI.A[0] + TRI.B[0] + TRI.C[0]) / 3, (TRI.A[1] + TRI.B[1] + TRI.C[1]) / 3];
    const tf = (p) => { const a = rad(rot), x = p[0] - c0[0], y = p[1] - c0[1]; return [c0[0] + x * Math.cos(a) - y * Math.sin(a) + off[0], c0[1] + x * Math.sin(a) + y * Math.cos(a) + off[1]]; };
    const D = tf(TRI.A), Ee = tf(TRI.B), F = tf(TRI.C);
    const tk = ease(t, 3100, 3900), fin = ease(t, 9100, 9900);
    const ticks = (p, q, n, op) => d.ticks(p, q, n, { color: "coral", op });
    return (
      <g>
        {d.poly([TRI.A, TRI.B, TRI.C], { fill: "sky", fo: 0.18, w: 3.2 })}
        {d.poly([D, Ee, F], { fill: "coral", fo: 0.14 + 0.1 * fin, color: k > 0.98 ? "gold" : "coral", w: 3.2 })}
        {ticks(TRI.A, TRI.B, 1, tk)}{ticks(TRI.B, TRI.C, 2, tk)}{ticks(TRI.C, TRI.A, 3, tk)}
        {ticks(D, Ee, 1, tk * (1 - k))}{ticks(Ee, F, 2, tk * (1 - k))}{ticks(F, D, 3, tk * (1 - k))}
        {[["A", TRI.A, [0, -28]], ["B", TRI.B, [-24, 22]], ["C", TRI.C, [24, 22]]].map(([s, p, o]) => <g key={s}>{d.label([p[0] + o[0], p[1] + o[1]], s, { size: 30 })}</g>)}
        {[["D", D, [10, -30]], ["E", Ee, [-26, 26]], ["F", F, [26, 26]]].map(([s, p, o]) => <g key={s}>{d.label([p[0] + o[0], p[1] + o[1]], s, { size: 30, color: "coral", op: 1 - ease(k, 0.5, 0.9) })}</g>)}
        {d.eq(800, 170, "AB = DE", { size: 32, anchor: "middle", op: tk * (1 - k) })}
        {d.eq(800, 222, "BC = EF", { size: 32, anchor: "middle", op: tk * (1 - k) })}
        {d.eq(800, 274, "CA = FD", { size: 32, anchor: "middle", op: tk * (1 - k) })}
        {d.eq(650, 330, "△ABC ≡ △DEF", { size: 46, anchor: "middle", color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 06 합동 — 포갠 짝의 이름표 ══════════ */
const pairName = {
  title: "포갠 짝의 이름표",
  dur: 12000,
  caps: [[0, "같은 틀에서 나온 두 삼각형"], [3000, "꼭짓점마다 짝 — A와 A′, B와 B′, C와 C′"], [6000, "미끄러져 포개면"], [8800, "△ABC ≡ △A′B′C′ — 프라임은 포개지는 짝의 이름"]],
  draw(t, d) {
    const S = 400, slide = ease(t, 6100, 7900), fin = ease(t, 8900, 9700);
    const tr = (p) => [p[0] + S * (1 - slide), p[1] - 10 * (1 - slide)];
    const V = [["A", TRI.A, "coral", [0, -30]], ["B", TRI.B, "teal", [-26, 24]], ["C", TRI.C, "gold", [26, 24]]];
    const pair = (i) => ease(t, 3100 + i * 700, 3600 + i * 700);
    return (
      <g>
        {d.poly([TRI.A, TRI.B, TRI.C], { fill: "sky", fo: 0.16, w: 3.2 })}
        {d.poly([tr(TRI.A), tr(TRI.B), tr(TRI.C)], { fill: "lilac", fo: 0.16, color: slide > 0.98 ? "gold" : "lilac", w: 3 })}
        {V.map(([s, p, c, o], i) => (
          <g key={s}>
            {d.line([p, tr(p)], { color: c, w: 2.4, dash: "6 7", op: pair(i) * (1 - slide) })}
            {d.dot(p, { r: 9, color: c, op: pair(i) })}{d.dot(tr(p), { r: 9, color: c, op: pair(i) })}
            {d.label([p[0] + o[0] - 14 * slide, p[1] + o[1]], s, { size: 30, color: pair(i) > 0.5 ? c : "ink" })}
            {d.label([tr(p)[0] + o[0] + 22 * slide, tr(p)[1] + o[1]], `${s}′`, { size: 30, color: pair(i) > 0.5 ? c : "ink" })}
          </g>
        ))}
        {d.eq(660, 300, "△ABC ≡ △A′B′C′", { size: 46, anchor: "middle", color: "gold", op: fin })}
        {d.word([660, 370], "′ = 포개지는 짝", { size: 30, color: "soft", op: fin })}
      </g>
    );
  },
};

/* ══════════ 07 다각형의 대각선 — 둥글게 서서 악수 ══════════ */
const PENTA = Array.from({ length: 5 }, (_, i) => polarS([480, 330], 210, 90 + i * 72));
const handDraw = (t, d, math, T) => {
  const sides = PENTA.map((p, i) => [p, PENTA[(i + 1) % 5]]);
  const diags = PENTA.map((p, i) => [p, PENTA[(i + 2) % 5]]);
  const sp = (i) => ease(t, T.side + i * 360, T.side + 300 + i * 360), dp = (i) => ease(t, T.diag + i * 420, T.diag + 360 + i * 420);
  const fin = ease(t, T.fin, T.fin + 900);
  const NAMES = ["A", "B", "C", "D", "E"];
  return (
    <g>
      {sides.map(([a, b], i) => <g key={`s${i}`}>{d.line([a, b], { color: "gold", w: 4, p: sp(i) })}</g>)}
      {diags.map(([a, b], i) => <g key={`d${i}`}>{d.line([a, b], { color: "coral", w: i === 0 || i === 3 ? 3 + 3 * fin : 3, p: dp(i), op: fin > 0 && !(i === 0 || i === 3) ? 1 - fin * 0.6 : 1 })}</g>)}
      {PENTA.map((p, i) => math
        ? <g key={i}>{d.dot(p, { r: 8, color: "ink" })}{d.label(polarS([480, 330], 248, 90 + i * 72), NAMES[i], { size: 30 })}</g>
        : <g key={i}>{P.Kid(d, [p[0], p[1] + 56], 112, { color: ["pig:lapis", "pig:verdi", "pig:red", "pig:ochre", "pig:lapis"][i], op: i === 0 && fin ? 1 : 1 })}</g>)}
      {d.word([830, 200], math ? "변 5개" : "옆 악수 5번", { size: 30, color: "gold", op: ease(t, T.side + 1800, T.side + 2300) })}
      {d.word([830, 250], math ? "대각선 5개" : "건너편 악수 5번", { size: 30, color: "coral", op: ease(t, T.diag + 2100, T.diag + 2600) })}
      {d.eq(480, 600, math ? "{*n*(*n* − 3)/2} = {5 × 2/2} = 5" : "5 × 2 ÷ 2 = 5", { size: math ? 34 : 36, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const handArt = { title: "둥글게 서서 악수하기", dur: 12800,
  caps: [[0, "다섯이 둥글게 서서 모두와 악수"], [3000, "옆사람과의 악수는 변 — 5개"], [6000, "건너편과의 악수가 대각선 — 5개"], [9000, "한 명당 2개씩, 둘이 겹치니 ÷2"]],
  draw: (t, d) => handDraw(t, d, false, { side: 3100, diag: 6100, fin: 9100 }) };
const handMath = { title: "오각형의 대각선 — n(n−3)/2", dur: 11800,
  caps: [[0, "오각형 — 옆끼리는 변"], [2800, "건너편끼리 잇는 선이 대각선"], [5600, "5개"], [8000, "n(n−3)/2 — 한 점당 (n−3)개, 둘이 겹쳐 ÷2"]],
  draw: (t, d) => handDraw(t, d, true, { side: 600, diag: 2900, fin: 8100 }) };

/* ══════════ 08 삼각형의 내각 — 찢어 붙이면 평각 ══════════ */
const TT = { A: [300, 150], B: [130, 450], C: [560, 450] };
const wedgeOf = (V, Pa, Pb) => {
  let a = angOf(V, Pa), b = angOf(V, Pb);
  let span = (((b - a) % 360) + 360) % 360;
  if (span > 180) { [a, b] = [b, a]; span = 360 - span; }
  return { V, a0: a, span };
};
const WEDGES = [wedgeOf(TT.B, TT.C, TT.A), wedgeOf(TT.A, TT.B, TT.C), wedgeOf(TT.C, TT.A, TT.B)];
const tearDraw = (t, d, math) => {
  const R = 84, Q = [760, 470];
  const COL = math ? ["sky", "coral", "leaf"] : ["pig:lapis", "pig:red", "pig:verdi"];
  const tear = ease(t, 2900, 4300), go = ease(t, 5500, 8200), fin = ease(t, 8700, 9600);
  let acc = 0;
  const targets = WEDGES.map((w) => { const s = acc; acc += w.span; return s; });
  const jag = (i, n) => (math ? 0 : ((i * 7919) % 11) / 11 - 0.5) * (n ? 14 : 0);
  return (
    <g>
      {d.line([[600, Q[1]], [920, Q[1]]], { color: "soft", w: 2.4, op: ease(t, 5000, 5800) })}
      {d.poly([TT.A, TT.B, TT.C], { fill: math ? "white" : "pig:paper", fo: math ? 0.6 : undefined, k: 0.4, w: 3, op: 1 - tear * 0.55 })}
      {WEDGES.map((w, i) => {
        const vtx = lerp2(lerp2(w.V, [w.V[0] + (w.V[0] < 300 ? -26 : w.V[0] > 400 ? 26 : 0), w.V[1] + (w.V[1] < 300 ? -26 : 20)], tear), Q, go);
        const rotA = (targets[i] - w.a0) * go;
        const pts = [vtx, ...Array.from({ length: 13 }, (_, k) => { const ang = w.a0 + (w.span * k) / 12 + rotA, rr = R + jag(k + i * 13, tear > 0.2 && !math); return polarS(vtx, rr, ang); })];
        return (
          <g key={i}>
            {d.poly(pts, { fill: COL[i], fo: math ? 0.45 : undefined, k: 0.62, w: 2.2 })}
            {math && d.label(polarS(vtx, R * 0.58, w.a0 + rotA + w.span / 2), ["b", "a", "c"][i], { size: 28, halo: false })}
          </g>
        );
      })}
      <g opacity={fin}>
        {d.arc(Q, R + 26, 0, 180, { color: "gold", w: 3 })}
        {d.label([Q[0], Q[1] - R - 54], "180°", { size: 36, color: "gold" })}
      </g>
      {d.eq(760, 590, math ? "*a* + *b* + *c* = 180°" : "세 내각의 합 = 180°", { size: 36, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const tearArt = { title: "찢어 붙이면 평각 — 180°의 실험", dur: 12200,
  caps: [[0, "삼각형의 세 모서리 — 색이 다 달라요"], [2800, "찢어서…"], [5400, "꼭짓점을 한 점에 모아 이어 붙이면?"], [8600, "빈틈없이 평각 — 세 내각의 합 180°"]],
  draw: (t, d) => tearDraw(t, d, false) };
const tearMath = { title: "세 내각을 모으면 평각 — a + b + c = 180°", dur: 12000,
  caps: [[0, "세 내각 a, b, c"], [2800, "찢어서 한 점에 모아 붙이면"], [5800, "빈틈없이 평각"], [8600, "세 내각의 합 = 180°"]],
  draw: (t, d) => tearDraw(t, d, true) };

/* ══════════ 09 다각형의 외각 — 꼭짓점마다 돌아서 한 바퀴 ══════════ */
const WALK = { A: [250, 480], B: [690, 480], C: [430, 170] };
const EXT = (() => {
  const seq = [["A", "B"], ["B", "C"], ["C", "A"]];
  const dir = (p, q) => angOf(WALK[p], WALK[q]);
  return [["B", 0, 1], ["C", 1, 2], ["A", 2, 0]].map(([v, i, j]) => {
    const a0 = dir(...seq[i]); let span = dir(...seq[j]) - a0;
    span = ((span % 360) + 360) % 360;
    return { V: WALK[v], a0, span };
  });
})();
const walkDraw = (t, d, math, T) => {
  const legs = [["A", "B"], ["B", "C"], ["C", "A"]];
  const legP = legs.map((_, i) => ease(t, T.walk[i], T.walk[i] + T.leg, E.sine));
  let pos = WALK.A, heading = 0;
  legs.forEach(([a, b], i) => { if (legP[i] > 0) { pos = lerp2(WALK[a], WALK[b], legP[i]); heading = angOf(WALK[a], WALK[b]); } });
  const turn = (i) => ease(t, T.walk[i] + T.leg, T.walk[i] + T.leg + 500);
  const G = [780, 330], go = ease(t, T.go, T.go + 1800), fin = ease(t, T.fin, T.fin + 800);
  let acc = 0;
  const tgt = EXT.map((e) => { const s0 = acc; acc += e.span; return s0; });
  const COL = ["gold", "coral", "teal"];
  return (
    <g>
      {d.poly([WALK.A, WALK.B, WALK.C], { fill: math ? "white" : undefined, fo: 0.5, w: 3 })}
      {EXT.map((e, i) => {
        const ext = polarS(e.V, 120, e.a0), k = turn(i);
        const vtx = lerp2(e.V, G, go), rot = (tgt[i] - e.a0) * go, R = 70;
        return (
          <g key={i}>
            {d.line([e.V, ext], { color: "soft", w: 2.4, dash: "7 6", op: k * (1 - go) })}
            {k > 0 && d.poly([vtx, ...arcS(vtx, R, e.a0 + rot, e.a0 + rot + e.span * k, 16)], { fill: COL[i], fo: math ? 0.4 : undefined, k: 0.5, w: 2.2 })}
          </g>
        );
      })}
      {go < 0.2 && (math
        ? <g>{d.dot(pos, { r: 9, color: "ink" })}{d.arrow(pos, polarS(pos, 70, heading), { color: "ink", w: 3.4 })}</g>
        : P.Kid(d, [pos[0], pos[1] + 4], 92, { walk: legP.some((v) => v > 0 && v < 1) ? (t / 450) % 1 : null, color: "pig:verdi", op: 1 - go * 5 }))}
      {d.circle(G, 92, { color: "gold", w: 3, op: fin })}
      {d.label([G[0], G[1] - 126], "360°", { size: 40, color: "gold", op: fin })}
      {d.word([G[0], G[1] + 140], math ? "외각의 합 = 360°" : "딱 한 바퀴", { size: 32, color: "gold", op: fin })}
    </g>
  );
};
const walkArt = { title: "꼭짓점마다 돌아서 한 바퀴", dur: 12400,
  caps: [[0, "삼각형 둘레를 걸어요 — 꼭짓점마다 꺾어요"], [3000, "첫 번째 꺾기 — 외각"], [5800, "두 번째, 세 번째…"], [8800, "꺾은 각을 다 모으면 딱 한 바퀴 — 360°"]],
  draw: (t, d) => walkDraw(t, d, false, { walk: [300, 3400, 6000], leg: 2200, go: 8900, fin: 10300 }) };
const walkMath = { title: "외각의 합 — 꺾은 각을 모으면 360°", dur: 11400,
  caps: [[0, "둘레를 걸으며 꼭짓점마다 꺾어요"], [2800, "꺾은 각이 외각"], [5600, "꺾은 각을 다 모으면"], [8400, "딱 한 바퀴 — 360°"]],
  draw: (t, d) => walkDraw(t, d, true, { walk: [300, 2300, 4000], leg: 1400, go: 5700, fin: 8500 }) };

/* ══════════ 10 원과 부채꼴 — 접힌 부채에서 펼친 부채로 ══════════ */
const fanDraw = (t, d, math) => {
  const O = [480, 540], R = 330;
  const open = lerp(8, 140, ease(t, 3100, 5600));
  const a0 = 90 - open / 2, a1 = 90 + open / 2;
  const ca = ease(t, 6100, 7000), sec = ease(t, 9100, 10000);
  return (
    <g>
      {math ? <>
        {d.wash([O, ...arcS(O, R, a0, a1, 40)], { color: "gold", op: 1, fo: 0.12 + 0.14 * sec })}
        {d.line([O, polarS(O, R, a0)], { color: "line", w: 3.4 })}
        {d.line([O, polarS(O, R, a1)], { color: "line", w: 3.4 })}
        {d.arc(O, R, a0, a1, { color: "coral", w: 4 })}
        {d.dot(O, { r: 7, color: "line" })}{d.label([O[0], O[1] + 30], "O", { size: 30 })}
        {d.label(polarS(O, R + 30, a0), "A", { size: 30 })}{d.label(polarS(O, R + 30, a1), "B", { size: 30 })}
      </> : <>
        {P.Fan(d, O, R, { open, ribs: 13 })}
        {d.word([O[0] + 70, O[1] + 40], "사북(중심)", { size: 26, color: "soft", op: fade(t, 300, 6000) })}
      </>}
      {d.wash([O, ...arcS(O, 82, a0, a1, 20)], { color: "gold", op: ca, fo: 0.5 })}
      {d.arc(O, 82, a0, a1, { color: "gold", w: 4, op: ca })}
      {d.word([O[0], O[1] - 110], "중심각", { size: 30, color: "gold", op: ca })}
      <g opacity={sec}>
        {d.line([polarS(O, R, a0), O, polarS(O, R, a1)], { color: "gold", w: 5 })}
        {d.arc(O, R, a0, a1, { color: "gold", w: 5 })}
        {d.word([O[0], O[1] - R - 34], "부채꼴", { size: 40, color: "gold" })}
        {math && d.word([800, 150], "두 반지름 + 호", { size: 28, color: "soft" })}
      </g>
    </g>
  );
};
const fanArt = { title: "부채 — 접힌 각에서 펼친 각으로", dur: 12400,
  caps: [[0, "접힌 부채 — 사북(중심)에서"], [3000, "펼치면 벌어져요"], [6000, "벌어진 만큼이 중심각"], [9000, "부채꼴이라는 이름의 현장"]],
  draw: (t, d) => fanDraw(t, d, false) };
const fanMath = { title: "부채꼴 — 두 반지름과 호", dur: 12400,
  caps: [[0, "접힌 부채 — 중심 O에서"], [3000, "펼치면 벌어져요"], [6000, "벌어진 만큼이 중심각"], [9000, "두 반지름과 호가 둘러싼 부채꼴"]],
  draw: (t, d) => fanDraw(t, d, true) };

/* ══════════ 11 부채꼴의 호와 넓이 — 원의 몇 분의 몇 ══════════ */
const partDraw = (t, d, math) => {
  const O = [320, 330], R = 220;
  const ang = math ? lerp(360, 90, ease(t, 3100, 4600)) : lerp(360, 180, ease(t, 3100, 4400)) - 90 * ease(t, 6100, 7400);
  const arcHi = math ? ease(t, 6100, 6900) : ease(t, 9100, 9900), areaHi = math ? ease(t, 9100, 9900) : ease(t, 9100, 9900);
  const frac = ang > 300 ? "1" : ang > 135 ? "{1/2}" : "{1/4}";
  return (
    <g>
      {d.circle(O, R, { color: "soft", w: 2.4, dash: "8 7" })}
      {d.art ? d.fillShape([O, ...arcS(O, R, 90, 90 + ang, 48)], { color: "pig:yellow", k: 0.34 + 0.12 * areaHi }) : d.wash([O, ...arcS(O, R, 90, 90 + ang, 48)], { color: "gold", op: 1, fo: 0.2 + 0.2 * areaHi })}
      {!math && (() => { const nr = Math.max(2, Math.round(ang / 15) + 1); return Array.from({ length: nr }, (_, i) => <g key={i}>{d.line([O, polarS(O, R, 90 + (ang * i) / (nr - 1))], { color: "pig:wood", w: 2.6, op: 0.7 })}</g>); })()}
      {ang < 359 && <>{d.line([polarS(O, R, 90), O, polarS(O, R, 90 + ang)], { color: "line", w: 3.4 })}</>}
      {d.arc(O, R, 90, 90 + ang, { color: arcHi > 0.5 ? "coral" : "line", w: 3.4 + 3 * arcHi })}
      {d.wash([O, ...arcS(O, 60, 90, 90 + ang, 20)], { color: "gold", op: ang < 359 ? 1 : 0, fo: 0.5 })}
      {d.label(polarS(O, 92, 90 + ang / 2), ang < 359 ? `${Math.round(ang)}°` : "", { size: 30, color: "gold" })}
      {d.eq(620, 200, `중심각 ${Math.round(ang)}°`, { size: 34, op: ease(t, 3100, 3800) })}
      {d.eq(620, 270, `→ 원의 ${frac}`, { size: 38, color: "gold", op: ease(t, 3300, 4000) })}
      {d.eq(620, 380, math ? "호의 길이 = 원둘레 × {1/4}" : "호의 길이 × 비율", { size: 30, color: "coral", op: arcHi })}
      {d.eq(620, 450, math ? "넓이 = 원의 넓이 × {1/4}" : "넓이 × 비율", { size: 30, color: "gold", op: areaHi })}
      {!math && d.eq(620, 540, "비율 = {중심각/360°}", { size: 32, op: areaHi })}
    </g>
  );
};
const partArt = { title: "원의 몇 분의 몇", dur: 12400,
  caps: [[0, "부채꼴은 원의 일부예요"], [3000, "중심각 180°면 원의 절반"], [6000, "90°면 4분의 1"], [9000, "호의 길이도 넓이도 그 비율만큼"]],
  draw: (t, d) => partDraw(t, d, false) };
const partMath = { title: "중심각 90° — 호도 넓이도 원의 1/4", dur: 12400,
  caps: [[0, "부채꼴은 원의 일부"], [3000, "중심각 90°면 원의 1/4"], [6000, "호의 길이도 1/4"], [9000, "넓이도 1/4 — 비율만큼"]],
  draw: (t, d) => partDraw(t, d, true) };

/* ══════════ 12 다면체 — 주사위와 피라미드 ══════════ */
const CUBE = { V: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  F: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
const PYR = { V: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [0, 0, 1.15]], F: [[0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] };
const edgesOf = (F) => { const m = new Map(); F.forEach((f, fi) => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = a < b ? `${a}-${b}` : `${b}-${a}`; if (!m.has(k)) m.set(k, { a, b, f: [] }); m.get(k).f.push(fi); })); return [...m.values()]; };
/** 입체 하나 — 앞면은 칠하고(art: 물감 · math: 옅은 칠) 숨은 모서리는 점선. hi: { face: 면 번호[], edge: 개수, vert: 개수 } */
const solidOf = (d, cam, S, o = {}) => {
  const { fill = "pig:wood", hiF = [], nE = 0, nV = 0, op = 1 } = o;
  const Pj = S.V.map((q) => cam.p(q));
  const faces = S.F.map((f, i) => {
    const a = S.V[f[0]], b = S.V[f[1]], c = S.V[f[2]], n = cross3(sub3(b, a), sub3(c, a));
    return { i, pts: f.map((j) => [Pj[j][0], Pj[j][1]]), front: facing(cam, n), lit: lambert(cam, n) };
  });
  const E2 = edgesOf(S.F);
  return (
    <g opacity={op}>
      {E2.map((e, i) => (e.f.every((fi) => !faces[fi].front) ? <g key={`h${i}`}>{d.line([Pj[e.a], Pj[e.b]], { color: "soft", w: 2, dash: "6 6", op: 0.7 })}</g> : null))}
      {faces.filter((f) => f.front).map((f) => <g key={`f${f.i}`}>{d.art ? d.fillShape(f.pts, { color: hiF.includes(f.i) ? "gold" : fill, k: 0.22 + 0.32 * (f.lit - 0.6) }) : d.wash(f.pts, { color: hiF.includes(f.i) ? "gold" : "sky", op: 1, fo: 0.12 + 0.2 * (f.lit - 0.6) })}</g>)}
      {E2.map((e, i) => (e.f.some((fi) => faces[fi].front) ? <g key={`e${i}`}>{d.line([Pj[e.a], Pj[e.b]], { color: "line", w: 3 })}</g> : null))}
      {E2.slice(0, nE).map((e, i) => <g key={`he${i}`}>{d.line([Pj[e.a], Pj[e.b]], { color: "coral", w: 4.4, op: 0.9 })}</g>)}
      {Pj.slice(0, nV).map((p, i) => <g key={`v${i}`}>{d.dot([p[0], p[1]], { r: 8, color: "teal" })}</g>)}
    </g>
  );
};
const polyDraw = (t, d, math) => {
  const yaw = -32 + 26 * Math.sin(t / 2600);
  const cube = camera({ yaw, pitch: 22, scale: math ? 108 : 78, cx: math ? 330 : 250, cy: 330, target: [0, 0, 0] });
  const pyr = camera({ yaw, pitch: 22, scale: 82, cx: 690, cy: 340, target: [0, 0, 0] });
  const T = math ? { cf: 2700, cv: 4700, ce: 6700, pf: 1e9 } : { cf: 3100, cv: 4100, ce: 5100, pf: 6500 };
  const nF = Math.floor(6.999 * ease(t, T.cf, T.cf + 1400, E.lin)), nV = Math.floor(8.999 * ease(t, T.cv, T.cv + 1600, E.lin)), nE = Math.floor(12.999 * ease(t, T.ce, T.ce + 1800, E.lin));
  const pF = Math.floor(5.999 * ease(t, T.pf, T.pf + 900, E.lin)), pV = Math.floor(5.999 * ease(t, T.pf + 900, T.pf + 1800, E.lin)), pE = Math.floor(8.999 * ease(t, T.pf + 1800, T.pf + 2900, E.lin));
  const fin = ease(t, math ? 9100 : 9900, math ? 9900 : 10700);
  return (
    <g>
      {solidOf(d, cube, CUBE, { fill: "pig:wood", hiF: Array.from({ length: Math.min(nF, 6) }, (_, i) => i), nE, nV })}
      {!math && solidOf(d, pyr, PYR, { fill: "pig:ochre", hiF: Array.from({ length: pF }, (_, i) => i), nE: pE, nV: pV })}
      {math ? <g>
        {d.eq(640, 180, `면 ${nF}`, { size: 40, color: "gold", op: ease(t, T.cf, T.cf + 300) })}
        {d.eq(640, 250, `꼭짓점 ${nV}`, { size: 40, color: "teal", op: ease(t, T.cv, T.cv + 300) })}
        {d.eq(640, 320, `모서리 ${nE}`, { size: 40, color: "coral", op: ease(t, T.ce, T.ce + 300) })}
        {d.eq(640, 440, "8 − 12 + 6 = 2", { size: 44, op: fin })}
        {d.word([680, 510], "오일러 공식 — 꼭짓점 − 모서리 + 면 = 2", { size: 22, color: "soft", op: fin })}
      </g> : <g>
        {d.word([250, 110], "정육면체", { size: 30, op: ease(t, 600, 1300) })}
        {d.word([690, 110], "사각뿔", { size: 30, op: ease(t, 600, 1300) })}
        {d.word([250, 520], `면 ${nF} · 꼭짓점 ${nV} · 모서리 ${nE}`, { size: 26, color: "gold", op: ease(t, T.cf, T.cf + 300) })}
        {d.word([690, 520], `면 ${pF} · 꼭짓점 ${pV} · 모서리 ${pE}`, { size: 26, color: "gold", op: ease(t, T.pf, T.pf + 300) })}
        {d.word([480, 580], "n각기둥: 면 n+2 · 꼭짓점 2n · 모서리 3n   |   n각뿔: 면 n+1 · 꼭짓점 n+1 · 모서리 2n", { size: 21, color: "ink", op: fin })}
      </g>}
    </g>
  );
};
const polyArt = { title: "주사위와 피라미드", dur: 13600,
  caps: [[0, "주사위와 피라미드 — 다각형 면으로만 둘러싸인 입체"], [3000, "정육면체: 면 6, 꼭짓점 8, 모서리 12"], [6400, "사각뿔: 면 5, 꼭짓점 5, 모서리 8"], [9800, "외우지 말고 n으로 세요"]],
  draw: (t, d) => polyDraw(t, d, false) };
const polyMath = { title: "면 6 · 꼭짓점 8 · 모서리 12 — 오일러 공식", dur: 12400,
  caps: [[0, "다각형 면으로만 둘러싸인 입체"], [2600, "면 6"], [4600, "꼭짓점 8"], [6600, "모서리 12"], [9000, "8 − 12 + 6 = 2 — 오일러 공식"]],
  draw: (t, d) => polyDraw(t, d, true) };

/* ══════════ 13 회전체 — 물레 ══════════ */
const VASE = (y) => 0.55 + 0.42 * Math.sin(Math.PI * y * 0.92 + 0.15) - 0.28 * Math.exp(-((y - 0.95) ** 2) / 0.006);   // y 0(바닥)~1(입) → 반지름 비
const LUMP = (y) => 0.75 * Math.sqrt(Math.max(0, 1 - ((y - 0.32) / 0.68) ** 2));
const wheelDraw = (t, d, math) => {
  const ax = 420, base = 470, H = 300, Rm = 140;
  const shape = ease(t, 3000, 6000);
  const prof = (y) => lerp(LUMP(y), VASE(y), shape);
  const N = 22, ys = Array.from({ length: N + 1 }, (_, i) => i / N);
  const right = ys.map((y) => [ax + Rm * prof(y), base - H * y * lerp(0.62, 1, shape)]);
  const left = ys.map((y) => [ax - Rm * prof(y), base - H * y * lerp(0.62, 1, shape)]).reverse();
  const spin = t / 140;
  const half = ease(t, 9100, 9900);
  if (math) {
    const rot = ease(t, 3100, 6000);
    const A0 = [ax, 470], A1 = [ax, 170];
    const fig = [[ax, 470], [ax + 160, 470], [ax + 100, 200], [ax, 200]];
    const sx = Math.cos(Math.PI * 2 * rot);
    const ghost = fig.map(([x, y]) => [ax + (x - ax) * sx, y]);
    const solid = ease(t, 6200, 7200);
    return (
      <g>
        {d.line([[ax, 520], [ax, 140]], { color: "soft", w: 2.4, dash: "10 8" })}
        {d.label([ax + 6, 118], "축", { size: 28, color: "soft" })}
        {solid > 0 && <g opacity={solid}>
          {d.wash([[ax - 160, 470], [ax + 160, 470], [ax + 100, 200], [ax - 100, 200]], { color: "sky", op: 1, fo: 0.25 })}
          {d.line([[ax - 160, 470], [ax - 100, 200]], { color: "line", w: 3 })}{d.line([[ax + 160, 470], [ax + 100, 200]], { color: "line", w: 3 })}
          {d.curve(Array.from({ length: 25 }, (_, i) => [ax + 160 * Math.cos((Math.PI * 2 * i) / 24), 470 + 34 * Math.sin((Math.PI * 2 * i) / 24)]), { color: "line", w: 2.6 })}
          {d.curve(Array.from({ length: 25 }, (_, i) => [ax + 100 * Math.cos((Math.PI * 2 * i) / 24), 200 + 22 * Math.sin((Math.PI * 2 * i) / 24)]), { color: "line", w: 2.6 })}
        </g>}
        {d.poly(fig, { fill: "coral", fo: 0.35, color: "coral", w: 3 })}
        {rot > 0 && rot < 1 && d.poly(ghost, { fill: "coral", fo: 0.18, color: "coral", w: 2, op: 0.8 })}
        {rot > 0 && <>
          {d.curve(Array.from({ length: 25 }, (_, i) => { const a = (Math.PI * 2 * i * rot) / 24; return [ax + 160 * Math.cos(a), 470 + 34 * Math.sin(a)]; }), { color: "gold", w: 2.4, op: 1 - solid })}
          {d.curve(Array.from({ length: 25 }, (_, i) => { const a = (Math.PI * 2 * i * rot) / 24; return [ax + 100 * Math.cos(a), 200 + 22 * Math.sin(a)]; }), { color: "gold", w: 2.4, op: 1 - solid })}
        </>}
        {d.word([720, 300], "회전체", { size: 44, color: "gold", op: solid })}
        {d.word([720, 360], "원뿔대", { size: 28, color: "soft", op: solid })}
      </g>
    );
  }
  return (
    <g>
      {d.poly([[ax - 210, base + 60], [ax + 210, base + 60], [ax + 170, base + 30], [ax - 170, base + 30]], { fill: "pig:wood", w: 2.4 })}
      {d.curve(Array.from({ length: 25 }, (_, i) => [ax + 200 * Math.cos((Math.PI * 2 * i) / 24), base + 14 + 26 * Math.sin((Math.PI * 2 * i) / 24)]), { closed: true, fill: "pig:metal", k: 0.4, color: "line", w: 2.4 })}
      {d.poly([...right, ...left], { fill: "pig:ochre", k: 0.42, w: 2.6 })}
      {[0.25, 0.5, 0.75].map((y, i) => { const r = Rm * prof(y), yy = base - H * y * lerp(0.62, 1, shape); return <g key={i}>{d.curve(Array.from({ length: 13 }, (_, k) => [ax + r * Math.cos(Math.PI * (k / 12)), yy + r * 0.16 * Math.sin(Math.PI * (k / 12))]), { color: "line", w: 1.4, op: 0.55 })}</g>; })}
      {[0, 1, 2].map((k) => { const a = spin + (k * Math.PI * 2) / 3, x = ax + 190 * Math.cos(a), vis = Math.sin(a) > 0; return vis ? <g key={k}>{d.line([[x - 14, base + 14 + 26 * Math.sin(a)], [x + 14, base + 14 + 26 * Math.sin(a)]], { color: "gold", w: 3, op: 0.7 * (1 - ease(t, 8000, 9000)) })}</g> : null; })}
      <g opacity={half}>
        {d.line([[ax, base + 10], [ax, base - H - 40]], { color: "soft", w: 2.4, dash: "10 8" })}
        {d.poly([[ax, base], ...right, [ax, base - H]], { fill: "coral", fo: 0.5, color: "coral", w: 3 })}
        {d.arc([ax, base - H - 30], 46, -200, 20, { color: "gold", w: 3 })}
        {d.word([760, 220], "평면도형을", { size: 30, color: "gold" })}
        {d.word([760, 270], "축 둘레로 한 바퀴", { size: 30, color: "gold" })}
      </g>
      {d.word([760, 400], "항아리 = 회전체", { size: 34, color: "gold", op: ease(t, 6200, 7000) })}
    </g>
  );
};
const wheelArt = { title: "물레 — 회전이 낳는 입체", dur: 12400,
  caps: [[0, "물레 위의 흙덩이가 빙글빙글"], [3000, "돌아간 자취가 곡면이 돼요"], [6000, "항아리 완성 — 회전체"], [9000, "평면도형을 축 둘레로 한 바퀴 돌린 입체"]],
  draw: (t, d) => wheelDraw(t, d, false) };
const wheelMath = { title: "축 둘레로 한 바퀴 — 회전체", dur: 10000,
  caps: [[0, "축 옆에 평면도형 하나"], [3000, "축 둘레로 한 바퀴 돌리면"], [6200, "자취가 입체 — 회전체"]],
  draw: (t, d) => wheelDraw(t, d, true) };

/* ══════════ 14 기둥의 부피 — 밑면이 쌓여 올라간다 ══════════ */
const stackDraw = (t, d, math) => {
  const cx = 400, base = 520, rx = 130, ry = 38, th = 16, N = 14;
  const n = Math.min(N, Math.floor(1 + (N - 1) * ease(t, 3000, 5800, E.lin)) + (t < 300 ? 0 : 0));
  const one = ease(t, 200, 900);
  const full = ease(t, 6100, 7000), fin = ease(t, 9100, 9900);
  const ell = (y, k = 1) => Array.from({ length: 33 }, (_, i) => [cx + rx * Math.cos((Math.PI * 2 * i) / 32), y + ry * k * Math.sin((Math.PI * 2 * i) / 32)]);
  const topY = base - th * n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const y = base - th * i;
        return (
          <g key={i} opacity={i === 0 ? one : 1}>
            {d.poly([[cx - rx, y], [cx - rx, y - th], [cx + rx, y - th], [cx + rx, y]], { fill: math ? "sky" : "pig:yellow", fo: math ? 0.2 : undefined, k: 0.42, w: 1.6, op: 1 - full * 0.7 })}
            {d.curve(ell(y).slice(0, 17), { color: "line", w: 1.6, op: 1 - full * 0.7 })}
          </g>
        );
      })}
      {d.curve(ell(topY), { closed: true, fill: math ? "sky" : "pig:yellow", fo: math ? 0.3 : undefined, k: 0.55, color: "line", w: 2.6, op: one })}
      {math && d.label([cx, topY], n === 1 ? "S" : "", { size: 32, color: "line" })}
      <g opacity={full}>
        {d.line([[cx - rx, base], [cx - rx, topY]], { color: "line", w: 3.2 })}
        {d.line([[cx + rx, base], [cx + rx, topY]], { color: "line", w: 3.2 })}
        {d.curve(ell(base).slice(0, 17), { color: "line", w: 3 })}
        {d.line([[cx + rx + 40, base], [cx + rx + 40, topY]], { color: "coral", w: 3 })}
        {d.label([cx + rx + 76, (base + topY) / 2], math ? "*h*" : "높이", { size: 30, color: "coral" })}
        {d.label([cx, base + 70], math ? "밑넓이 *S*" : "밑면(동전 한 닢)", { size: 26, color: "soft" })}
      </g>
      {d.eq(800, 300, math ? "*V* = *S* × *h*" : "부피 =", { size: 40, anchor: "middle", color: "gold", op: fin })}
      {d.eq(800, 360, math ? "부피 = 밑넓이 × 높이" : "밑넓이 × 높이", { size: math ? 28 : 36, anchor: "middle", color: math ? "soft" : "gold", op: fin })}
    </g>
  );
};
const stackArt = { title: "밑면이 그대로 쌓여 올라간다", dur: 12400,
  caps: [[0, "동전 하나 — 밑면"], [3000, "똑같이 포개 쌓으면?"], [6000, "기둥이 됐어요 — 쌓인 높이가 높이"], [9000, "밑넓이 × 높이가 부피"]],
  draw: (t, d) => stackDraw(t, d, false) };
const stackMath = { title: "기둥의 부피 = 밑넓이 × 높이", dur: 12400,
  caps: [[0, "밑면 하나"], [3000, "똑같이 포개 쌓으면 기둥"], [6000, "쌓인 높이가 h"], [9000, "부피 = 밑넓이 × 높이"]],
  draw: (t, d) => stackDraw(t, d, true) };

/* ══════════ 15 뿔의 부피 — 뿔 그릇으로 딱 세 번 ══════════ */
const pourDraw = (t, d, math, T) => {
  const J = [660, 540], W = 190, H = 300, C0 = [250, 540];
  const lip0 = [C0[0] + W / 2, C0[1] - H], lipT = [J[0] - W / 2 + 44, J[1] - H - 26];
  const pours = T.p.map((a) => ({ go: ease(t, a, a + 500), tip: ease(t, a + 500, a + 1100), back: ease(t, a + 1400, a + 1900), fill: ease(t, a + 600, a + 1300) }));
  const lvl = pours.reduce((s, p) => s + p.fill / 3, 0);
  const act = pours.find((p) => p.go > 0 && p.back < 1);
  const ix = pours.findIndex((p) => p.back < 1);
  const refill = ix <= 0 ? 1 : ease(t, T.p[ix - 1] + 1900, T.p[ix] - 100);
  const coneLevel = act ? 1 - act.tip : ix < 0 ? 0 : refill;
  const mv = act ? act.go * (1 - act.back) : 0, ang = act ? 104 * act.tip * (1 - act.back) : 0;
  const dx = (lipT[0] - lip0[0]) * mv, dy = (lipT[1] - lip0[1]) * mv;
  const fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {d.line([[C0[0] - 140, J[1] - H], [J[0] + W / 2 + 40, J[1] - H]], { color: "soft", w: 2, dash: "7 7", op: fade(t, 400, T.p[0]) })}
      {d.word([480, J[1] - H - 26], "높이가 같아요", { size: 26, color: "soft", op: fade(t, 600, T.p[0]) })}
      {P.Jar(d, J, W, H, { level: Math.min(1, lvl), liquid: "pig:lapis" })}
      {[1, 2].map((k) => <g key={k}>{d.line([[J[0] - W / 2 - 16, J[1] - 4 - ((H - 10) * k) / 3], [J[0] - W / 2 + 6, J[1] - 4 - ((H - 10) * k) / 3]], { color: "gold", w: 3, op: ease(t, T.p[0], T.p[0] + 400) })}</g>)}
      {act && act.tip > 0.35 && act.back < 0.2 && d.line([[lipT[0] + 4, lipT[1] + 6], [lipT[0] + 8, J[1] - 4 - (H - 10) * lvl]], { color: "pig:lapis", w: 6, op: 0.85 })}
      <g transform={`translate(${dx} ${dy}) rotate(${ang} ${lip0[0]} ${lip0[1]})`}>{P.ConeCup(d, C0, W, H, { level: Math.max(0, coneLevel) })}</g>
      {T.p.map((a, i) => <g key={i}>{d.label([J[0] + W / 2 + 46, J[1] - 4 - ((H - 10) * (i + 0.5)) / 3], `${i + 1}`, { size: 28, color: "gold", op: ease(t, a + 1100, a + 1500) })}</g>)}
      {d.eq(480, 120, math ? "뿔 = 기둥 × {1/3}" : "뿔의 부피 = 기둥의 {1/3}", { size: 44, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const pourArt = { title: "뿔 그릇으로 딱 세 번", dur: 12800,
  caps: [[0, "밑면·높이가 같은 뿔 그릇과 기둥 그릇"], [2800, "한 번 붓고…"], [5600, "두 번, 세 번…"], [9400, "딱 세 번에 가득 — 뿔의 부피는 기둥의 1/3"]],
  draw: (t, d) => pourDraw(t, d, false, { p: [2900, 5700, 7600], fin: 9500 }) };
const pourMath = { title: "뿔의 부피 = 기둥 × 1/3", dur: 12800,
  caps: [[0, "밑면·높이가 같은 뿔과 기둥"], [2600, "뿔 그릇으로 한 번"], [5000, "두 번"], [7400, "세 번에 가득"], [9800, "뿔 = 기둥 × 1/3"]],
  draw: (t, d) => pourDraw(t, d, true, { p: [2700, 5100, 7500], fin: 9900 }) };

/* ══════════ 16 구의 겉넓이 — 귤껍질 실험 ══════════ */
const SPH = { c: [210, 330], r: 92 };
const CIRS = [[540, 210], [750, 210], [540, 440], [750, 440]];
const PEEL = CIRS.flatMap((c, ci) => Array.from({ length: 6 }, (_, k) => ({ ci, k, c })));
const peelDraw = (t, d, math) => {
  const show = ease(t, 2900, 3700), fin = ease(t, 8900, 9700);
  const tPiece = (i) => 3600 + i * 210;
  const arrived = (i) => ease(t, tPiece(i) + 300, tPiece(i) + 800);
  const peeled = clamp(PEEL.reduce((s, _, i) => s + arrived(i), 0) / PEEL.length);
  const sector = (c, k, R) => [c, ...arcS(c, R, k * 60, (k + 1) * 60, 8)];
  return (
    <g>
      {math ? <g>
        {d.circle(SPH.c, SPH.r, { fill: "gold", fo: 0.25 * (1 - peeled * 0.7), color: "line", w: 3 })}
        {d.curve(Array.from({ length: 25 }, (_, i) => [SPH.c[0] + SPH.r * Math.cos((Math.PI * 2 * i) / 24), SPH.c[1] + SPH.r * 0.28 * Math.sin((Math.PI * 2 * i) / 24)]), { color: "soft", w: 2, dash: "6 6" })}
        {d.line([SPH.c, [SPH.c[0] + SPH.r, SPH.c[1]]], { color: "coral", w: 3 })}
        {d.label([SPH.c[0] + SPH.r / 2, SPH.c[1] - 24], "r", { size: 30, color: "coral" })}
      </g> : P.Tangerine(d, SPH.c, SPH.r * 2, { peeled })}
      {CIRS.map((c, i) => <g key={i} opacity={show}>
        {d.circle(c, SPH.r, { color: "soft", w: 2.4, dash: "7 6" })}
        {i === 0 && d.line([c, [c[0] + SPH.r, c[1]]], { color: "coral", w: 2.6 })}
        {i === 0 && d.label([c[0] + SPH.r / 2, c[1] - 22], math ? "r" : "같은 반지름", { size: math ? 28 : 22, color: "coral" })}
      </g>)}
      {PEEL.map((pc, i) => {
        const k = ease(t, tPiece(i), tPiece(i) + 800), m = sector([0, 0], pc.k, SPH.r);
        if (k <= 0) return null;
        const at = lerp2(SPH.c, pc.c, k), sc = lerp(0.35, 1, k);
        const pts = m.map(([x, y]) => [at[0] + x * sc, at[1] + y * sc]);
        return <g key={i}>{d.art ? d.poly(pts, { fill: "pig:ochre", k: 0.6, w: 1.4 }) : d.wash(pts, { color: "gold", op: 1, fo: 0.45 })}</g>;
      })}
      {d.eq(480, 590, math ? "구의 겉넓이 = 4π*r*²" : "구의 겉넓이 = 원 넓이 × 4", { size: 40, anchor: "middle", color: "gold", op: fin })}
      {d.word([SPH.c[0], SPH.c[1] + SPH.r + 50], math ? "반지름 r 인 구" : "귤 한 알", { size: 28, color: "soft", op: 1 - fin })}
    </g>
  );
};
const peelArt = { title: "귤껍질 실험 — 원 4개의 기적", dur: 12400,
  caps: [[0, "귤 한 알 — 껍질을 벗겨서"], [2800, "같은 반지름의 원에 붙여 봐요"], [5800, "딱 원 4개를 채워요"], [8800, "구의 겉넓이는 원 넓이의 4배"]],
  draw: (t, d) => peelDraw(t, d, false) };
const peelMath = { title: "구의 겉넓이 = 4πr²", dur: 12400,
  caps: [[0, "반지름 r인 구"], [2800, "껍질을 벗겨 같은 반지름의 원에 붙이면"], [5800, "딱 원 4개"], [8800, "구의 겉넓이 = 4πr²"]],
  draw: (t, d) => peelDraw(t, d, true) };

/* ══════════ 17 대푯값 — 키 순서로 줄 서기 ══════════ */
const HTS = [160, 145, 175, 150, 150];                 // 처음 선 순서
const ORDER = [3, 0, 4, 1, 2];                          // 아이마다 키 순서로 설 자리(→ 145, 150, 150, 160, 175)
const MEAN = 156;
/** 무게 점들이 얹힌 수직선 널판 — 받침 f 에서 기울기(합 Σ(v − f) 비례), 점 크기 dotR */
export const balanceLine = (d, xOf, y, f, o = {}) => {
  const { op = 1, dotR = 11, vals = [145, 150, 150, 160, 175], color = "teal" } = o;
  const tq = vals.reduce((s, v) => s + (v - f), 0);
  const tilt = clamp(tq * 0.35, -9, 9);
  const piv = [xOf(f), y];
  const seen = {};
  return (
    <g opacity={op}>
      <g transform={`rotate(${tilt} ${piv[0]} ${piv[1]})`}>
        {d.line([[xOf(140), y], [xOf(180), y]], { color: "line", w: 4 })}
        {[140, 150, 160, 170, 180].map((v) => <g key={v}>{d.line([[xOf(v), y - 8], [xOf(v), y + 8]], { color: "line", w: 2.4 })}{d.label([xOf(v), y + 30], `${v}`, { size: 22, color: "soft", weight: 500, halo: false })}</g>)}
        {vals.map((v, i) => { seen[v] = (seen[v] || 0) + 1; return <g key={i}>{d.dot([xOf(v), y - dotR - 2 - (seen[v] - 1) * (dotR * 2 + 3)], { r: dotR, color })}</g>; })}
      </g>
      {d.poly([piv, [piv[0] + 22, piv[1] + 40], [piv[0] - 22, piv[1] + 40]], { fill: "pig:metal", fo: d.art ? undefined : 0.6, w: 2.4 })}
    </g>
  );
};
export const lineupArt = {
  title: "키 순서로 줄 서기",
  dur: 13400,
  caps: [[0, "키가 제각각인 다섯 명"], [2600, "키 순서로 줄을 세우면"], [5000, "가운데 아이의 키가 중앙값"], [7400, "가장 많은 키가 최빈값"], [9800, "한 줄이 균형 잡히는 점이 평균"]],
  draw(t, d) {
    const g = 400, slot = (i) => 170 + i * 150, sort = ease(t, 2700, 4400);
    const med = ease(t, 5100, 5800), mode = ease(t, 7500, 8200), bal = ease(t, 9900, 10600);
    const f = lerp(170, MEAN, ease(t, 10700, 12200));
    const xOf = (v) => 200 + (v - 140) * 14;
    return (
      <g>
        {d.line([[90, g + 2], [870, g + 2]], { color: "soft", w: 3 })}
        {HTS.map((h, i) => {
          const x = lerp(slot(i), slot(ORDER[i]), sort), sh = (h - 100) * 4.4;
          const isMed = ORDER[i] === 2, isMode = h === 150;
          return (
            <g key={i}>
              {P.Kid(d, [x, g], sh, { walk: sort > 0 && sort < 1 ? (t / 500 + i) % 1 : null, color: ["pig:lapis", "pig:verdi", "pig:red", "pig:ochre", "pig:lapis"][i] })}
              {d.label([x, g + 28], `${h}`, { size: 24, color: isMed && med > 0.5 ? "gold" : isMode && mode > 0.5 ? "teal" : "soft" })}
              {isMed && d.circle([x, g - sh - 26], 16, { fill: "gold", fo: 0.9, color: "gold", w: 2, op: med })}
              {isMode && d.circle([x, g + 28], 26, { color: "teal", w: 3, op: mode })}
            </g>
          );
        })}
        {d.word([slot(2), 90], "중앙값 150", { size: 32, color: "gold", op: med })}
        {d.word([(slot(1) + slot(2)) / 2, 470], "최빈값 150", { size: 30, color: "teal", op: mode })}
        {balanceLine(d, xOf, 560, f, { op: bal, dotR: 9 })}
        {d.word([xOf(MEAN), 625], `평균 ${Math.round(f)}`, { size: 26, color: "gold", op: ease(t, 11800, 12400) })}
      </g>
    );
  },
};
const lineupMath = {
  title: "중앙값 · 최빈값 · 평균",
  dur: 12400,
  caps: [[0, "145, 150, 150, 160, 175"], [2800, "가운데 값이 중앙값 — 150"], [5600, "가장 많은 값이 최빈값 — 150"], [8400, "균형 잡히는 점이 평균 — 156"]],
  draw(t, d) {
    const xOf = (v) => 140 + (v - 140) * 17;
    const med = ease(t, 2900, 3600), mode = ease(t, 5700, 6400), bal = ease(t, 8500, 9200);
    const f = lerp(168, MEAN, ease(t, 8600, 10400));
    return (
      <g>
        {d.eq(480, 110, "145,  150,  150,  160,  175", { size: 40, anchor: "middle", op: ease(t, 200, 900) })}
        {balanceLine(d, xOf, 400, bal > 0 ? f : MEAN, { op: ease(t, 600, 1400), dotR: 13 })}
        <g opacity={med}>
          {d.poly([[xOf(150), 470], [xOf(150) - 12, 492], [xOf(150) + 12, 492]], { fill: "gold", fo: 1, color: "gold", w: 2 })}
          {d.word([xOf(150), 520], "중앙값 150", { size: 28, color: "gold" })}
        </g>
        {d.curve(Array.from({ length: 25 }, (_, i) => [xOf(150) + 30 * Math.cos((Math.PI * 2 * i) / 24), 400 - 26 + 44 * Math.sin((Math.PI * 2 * i) / 24)]), { closed: true, color: "teal", w: 3, op: mode * (bal > 0 ? 0.4 : 1) })}
        {d.word([xOf(150), 300], "최빈값 150", { size: 28, color: "teal", op: mode })}
        {d.eq(720, 230, "평균 = {780/5} = 156", { size: 34, anchor: "middle", color: "gold", op: ease(t, 10300, 11000) })}
      </g>
    );
  },
};

/* ══════════ 18 줄기와 잎 그림 ══════════ */
const SL = [[23, 0, 0], [25, 0, 1], [28, 0, 2], [31, 1, 0], [34, 1, 1]];   // 값 · 줄기 줄 · 잎 차례
const stemArt = {
  title: "줄기 하나에 잎 여러 장",
  dur: 12400,
  caps: [[0, "자료 23, 25, 28 — 십의 자리 2가 줄기"], [3000, "일의 자리 3, 5, 8은 잎으로 달아요"], [5800, "줄기 하나에 잎 여러 장"], [8600, "분포도 보이고 원래 값도 살아 있어요"]],
  draw(t, d) {
    const base = 560, SX = [210, 450], H = 330;
    const stemP = [ease(t, 600, 1800), ease(t, 5900, 6800)];
    const leafAt = (row, k) => [SX[row] + 6, base - 90 - k * 92];
    const card = (i) => [130 + i * 130, 96];
    const fly = (i) => (i < 3 ? ease(t, 3100 + i * 600, 3700 + i * 600) : ease(t, 6000 + (i - 3) * 600, 6600 + (i - 3) * 600));
    const tab = ease(t, 8700, 9600);
    return (
      <g>
        {SX.map((x, r) => <g key={r}>{P.Stem(d, [x, base], H, { p: stemP[r] })}{d.label([x, base + 32], `${r + 2}`, { size: 36, color: "gold", op: stemP[r] })}</g>)}
        {SL.map(([v, r, k], i) => {
          const f = fly(i), leaf = leafAt(r, k), cardAt = card(i);
          const digit = lerp2([cardAt[0] + 14, cardAt[1]], [leaf[0] + 70, leaf[1]], f);
          return (
            <g key={i}>
              {d.plate(cardAt[0] - 40, cardAt[1] - 28, 80, 56, { op: (i < 3 ? ease(t, 200, 900) : ease(t, 5800, 6300)) * (1 - f * 0.65), color: r ? "teal" : "gold" })}
              {d.label([cardAt[0] - 14, cardAt[1]], `${Math.floor(v / 10)}`, { size: 32, color: "gold", op: (i < 3 ? ease(t, 200, 900) : ease(t, 5800, 6300)) * (1 - f * 0.6) })}
              {f > 0 && P.Leaf(d, leaf, 120 * Math.min(1, f * 1.4), { rot: -8 })}
              {d.label(f > 0 ? digit : [cardAt[0] + 14, cardAt[1]], `${v % 10}`, { size: 32, color: "ink", op: i < 3 ? ease(t, 200, 900) : ease(t, 5800, 6300) })}
            </g>
          );
        })}
        <g opacity={tab}>
          {d.plate(640, 230, 270, 170, { color: "gold" })}
          {d.line([[700, 246], [700, 386]], { color: "line", w: 2.4 })}
          {d.label([672, 280], "2", { size: 34, color: "gold" })}{d.label([800, 280], "3  5  8", { size: 34 })}
          {d.label([672, 350], "3", { size: 34, color: "gold" })}{d.label([780, 350], "1  4", { size: 34 })}
          {d.word([775, 450], "2 | 5 → 25", { size: 26, color: "soft" })}
        </g>
      </g>
    );
  },
};
const stemMath = {
  title: "줄기와 잎 그림 — 분포와 값이 함께",
  dur: 11600,
  caps: [[0, "23, 25, 28은 십의 자리 2 — 줄기"], [2800, "일의 자리 3, 5, 8을 잎으로"], [5400, "31, 34는 줄기 3에"], [8000, "분포도 보이고 원래 값도 살아 있어요"]],
  draw(t, d) {
    const rowY = [300, 380], cx = 380;
    const card = (i) => [140 + i * 150, 120];
    const stemOn = [ease(t, 900, 1700), ease(t, 5500, 6100)];
    const fly = (i) => (i < 3 ? ease(t, 2900 + i * 500, 3500 + i * 500) : ease(t, 5600 + (i - 3) * 500, 6200 + (i - 3) * 500));
    const fin = ease(t, 8100, 8900);
    return (
      <g>
        {d.label([cx - 70, 230], "줄기", { size: 28, color: "soft", op: ease(t, 300, 900) })}
        {d.label([cx + 120, 230], "잎", { size: 28, color: "soft", op: ease(t, 300, 900) })}
        {d.line([[cx - 140, 252], [cx + 360, 252]], { color: "line", w: 2.4, p: ease(t, 400, 1100) })}
        {d.line([[cx - 10, 236], [cx - 10, 420]], { color: "line", w: 2.4, p: ease(t, 400, 1100) })}
        {[0, 1].map((r) => <g key={r}>{d.label([cx - 70, rowY[r]], `${r + 2}`, { size: 38, color: "gold", op: stemOn[r] })}</g>)}
        {d.wash([[cx + 20, rowY[0] - 26], [cx + 230, rowY[0] - 26], [cx + 230, rowY[0] + 26], [cx + 20, rowY[0] + 26]], { color: "gold", op: fin, fo: 0.22 })}
        {d.wash([[cx + 20, rowY[1] - 26], [cx + 160, rowY[1] - 26], [cx + 160, rowY[1] + 26], [cx + 20, rowY[1] + 26]], { color: "teal", op: fin, fo: 0.22 })}
        {SL.map(([v, r, k], i) => {
          const f = fly(i), on = i < 3 ? ease(t, 100, 700) : ease(t, 5400, 5900);
          return (
            <g key={i}>
              {d.label(card(i), `${v}`, { size: 36, op: on * (1 - f * 0.75), color: "ink" })}
              {d.label(lerp2([card(i)[0] + 10, card(i)[1]], [cx + 50 + k * 70, rowY[r]], f), `${v % 10}`, { size: 38, op: f > 0 ? 1 : 0 })}
            </g>
          );
        })}
        {d.word([cx + 100, 500], "2 | 5 는 25 — 원래 값이 그대로", { size: 28, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 19 도수분포표 — 크기별 바구니에 담기 ══════════ */
const APP = [131, 105, 152, 123, 118, 137];
const binOf = (v) => (v < 120 ? 0 : v < 140 ? 1 : 2);
const binArt = {
  title: "크기별 바구니에 담기",
  dur: 12400,
  caps: [[0, "사과 6개 — 크기가 제각각"], [3000, "크기별 바구니에 담아요"], [5800, "작은 것 2, 중간 3, 큰 것 1"], [8600, "하나하나 값은 잊고 개수만 — 계급과 도수"]],
  draw(t, d) {
    const BX = [230, 480, 730], by = 540;
    const counts = [0, 0, 0];
    const dest = APP.map((v) => { const b = binOf(v), k = counts[b]++; return [BX[b] - 40 + k * 40, by - 70]; });
    const go = (i) => ease(t, 3100 + i * 420, 3800 + i * 420);
    const cnt = ease(t, 5900, 6600), forget = ease(t, 8700, 9600);
    return (
      <g>
        {APP.map((v, i) => {
          const s = 46 + (v - 100) * 1.15, from = [130 + i * 140, 250], at = lerp2(from, dest[i], go(i));
          return <g key={i}>{P.Apple(d, [at[0], at[1] + s * 0.5 * (1 - go(i))], s, { op: 1 - forget * 0.85 })}</g>;
        })}
        {BX.map((x, b) => <g key={b}>
          {P.Basket(d, [x, by], 190)}
          {d.word([x, by + 38], ["작은 것", "중간", "큰 것"][b], { size: 26, color: "soft" })}
          {d.label([x, by - 236], `${[2, 3, 1][b]}`, { size: 52, color: "gold", op: cnt })}
        </g>)}
        {d.word([480, 110], "계급(바구니) · 도수(개수)", { size: 34, color: "gold", op: forget })}
      </g>
    );
  },
};
const binMath = {
  title: "계급과 도수 — 값은 잊고 개수만",
  dur: 11400,
  caps: [[0, "자료 6개, 값이 제각각"], [2600, "100~120, 120~140, 140~160 바구니에"], [5200, "2개, 3개, 1개"], [7800, "값은 잊고 개수만 — 계급과 도수"]],
  draw(t, d) {
    const rows = [300, 380, 460], cls = ["100 이상 ~ 120 미만", "120 이상 ~ 140 미만", "140 이상 ~ 160 미만"];
    const counts = [0, 0, 0];
    const dest = APP.map((v) => { const b = binOf(v), k = counts[b]++; return [566 + k * 62, rows[b]]; });
    const go = (i) => ease(t, 2700 + i * 360, 3300 + i * 360);
    const num = ease(t, 5300, 6000), fin = ease(t, 7900, 8700);
    return (
      <g>
        {APP.map((v, i) => <g key={i}>{d.label(lerp2([130 + i * 140, 140], dest[i], go(i)), `${v}`, { size: 32, color: "ink", op: 1 - num * 0.85 })}</g>)}
        {d.label([300, 236], "계급(`g`)", { size: 28, color: "soft", op: ease(t, 2600, 3200) })}
        {d.label([800, 236], "도수", { size: 28, color: "soft", op: ease(t, 2600, 3200) })}
        {d.line([[110, 258], [880, 258]], { color: "line", w: 2.4, p: ease(t, 2600, 3300) })}
        {d.line([[520, 214], [520, 500]], { color: "line", w: 2.4, p: ease(t, 2600, 3300) })}
        {cls.map((c, b) => <g key={b}>{d.label([310, rows[b]], c, { size: 28, op: ease(t, 2700 + b * 200, 3300 + b * 200) })}{d.label([800, rows[b]], `${[2, 3, 1][b]}`, { size: 42, color: "gold", op: num })}</g>)}
        {d.wash([[528, 270], [880, 270], [880, 496], [528, 496]], { color: "gold", op: fin, fo: 0.16 })}
        {d.word([480, 570], "하나하나의 값 대신 계급마다 개수(도수)", { size: 28, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 20 히스토그램과 도수분포다각형 ══════════ */
const FREQ = [2, 5, 7, 4, 2];
const histoDraw = (t, d, math, T) => {
  const o = [150, 520], bw = 110, uy = 50;
  const gap = 1 - ease(t, T.join, T.join + 1200);
  const X = (i) => o[0] + bw * (i + 0.5) + bw * (i - 2) * 0.32 * gap;
  const stack = (i) => Math.floor((FREQ[i] + 0.999) * ease(t, 300 + i * 420, 900 + i * 420 + FREQ[i] * 120, E.lin));
  const dots = ease(t, T.dot, T.dot + 900), poly = ease(t, T.poly, T.poly + 1500);
  const mids = [[o[0] - bw / 2, o[1]], ...FREQ.map((f, i) => [o[0] + bw * (i + 0.5), o[1] - f * uy]), [o[0] + bw * 5.5, o[1]]];
  return (
    <g>
      {d.line([[o[0] - bw * 0.9, o[1]], [o[0] + bw * 6, o[1]]], { color: "line", w: 3 })}
      {math && <>
        {d.line([[o[0], o[1]], [o[0], o[1] - 8 * uy]], { color: "line", w: 3 })}
        {[2, 4, 6].map((v) => <g key={v}>{d.label([o[0] - 24, o[1] - v * uy], `${v}`, { size: 22, color: "soft" })}</g>)}
        {[140, 145, 150, 155, 160, 165].map((v, i) => <g key={v}>{d.label([o[0] + bw * i, o[1] + 26], `${v}`, { size: 22, color: "soft", op: 1 - gap })}</g>)}
        {d.label([o[0] + bw * 6 + 10, o[1] + 26], "(`cm`)", { size: 20, color: "soft" })}
        {d.label([o[0] - 4, o[1] - 8 * uy - 24], "(명)", { size: 20, color: "soft" })}
      </>}
      {FREQ.map((f, i) => {
        const n = stack(i), x = X(i);
        return (
          <g key={i}>
            {Array.from({ length: n }, (_, k) => math
              ? <g key={k}>{d.poly([[x - bw / 2 + 4, o[1] - k * uy], [x + bw / 2 - 4, o[1] - k * uy], [x + bw / 2 - 4, o[1] - (k + 1) * uy], [x - bw / 2 + 4, o[1] - (k + 1) * uy]], { fill: "sky", fo: 0.25 + 0.1 * (1 - gap), w: 1.6, color: gap > 0.5 ? "sky" : "line" })}</g>
              : <g key={k}>{P.Cube(d, [x - 8, o[1] - k * uy], uy - 4, { color: ["pig:red", "pig:lapis", "pig:yellow", "pig:verdi", "pig:ochre"][i], k: 0.3 })}</g>)}
            {d.line([[x - bw / 2, o[1]], [x - bw / 2, o[1] - f * uy], [x + bw / 2, o[1] - f * uy], [x + bw / 2, o[1]]], { color: "gold", w: 3.4, op: 1 - gap })}
          </g>
        );
      })}
      {mids.map((p, i) => <g key={i}>{d.dot(p, { r: 8, color: "coral", op: dots })}</g>)}
      {d.line(mids, { color: "coral", w: 4, p: poly })}
      {d.word([700, 120], "히스토그램", { size: 34, color: "gold", op: ease(t, T.join + 800, T.join + 1400) })}
      {d.word([700, 170], "도수분포다각형", { size: 34, color: "coral", op: ease(t, T.poly + 900, T.poly + 1500) })}
    </g>
  );
};
const histoArt = { title: "블록 기둥으로 세우기", dur: 12000,
  caps: [[0, "바구니마다 개수만큼 블록을 쌓아요"], [3000, "기둥을 붙여 세우면 히스토그램"], [5800, "꼭대기 가운데에 점을 찍고"], [8400, "점을 이으면 도수분포다각형"]],
  draw: (t, d) => histoDraw(t, d, false, { join: 3100, dot: 5900, poly: 8500 }) };
const histoMath = { title: "히스토그램 → 도수분포다각형", dur: 11400,
  caps: [[0, "계급마다 도수만큼 기둥을"], [2800, "붙여 세우면 히스토그램"], [5400, "꼭대기 가운데에 점"], [8000, "점을 이으면 도수분포다각형"]],
  draw: (t, d) => histoDraw(t, d, true, { join: 2900, dot: 5500, poly: 8100 }) };

/* ══════════ 21 상대도수 — 병 크기가 다르면 비율로 ══════════ */
const relArt = {
  title: "병 크기가 다르면 비율로",
  dur: 12400,
  caps: [[0, "큰 병과 작은 병에 같은 양을 부으면"], [3000, "큰 병은 4분의 1, 작은 병은 절반"], [5800, "양이 같아도 비율은 달라요"], [8600, "전체에 대한 비율로 비교 — 상대도수"]],
  draw(t, d) {
    const JB = [300, 560], JS = [660, 560], W = 200, HB = 330, HS = 170;
    const fill = ease(t, 800, 2600), mark = ease(t, 3100, 3900), fin = ease(t, 8700, 9500);
    const amt = 80 * fill;
    return (
      <g>
        {P.Jar(d, JB, W, HB, { level: amt / (HB - 10), liquid: "pig:lapis" })}
        {P.Jar(d, JS, W, HS, { level: amt / (HS - 10), liquid: "pig:lapis" })}
        {d.word([JB[0], JB[1] + 34], "큰 병", { size: 26, color: "soft" })}
        {d.word([JS[0], JS[1] + 34], "작은 병", { size: 26, color: "soft" })}
        <g opacity={mark}>
          {[0.25, 0.5, 0.75].map((k) => <g key={k}>{d.line([[JB[0] + W / 2 - 22, JB[1] - 4 - (HB - 10) * k], [JB[0] + W / 2 + 6, JB[1] - 4 - (HB - 10) * k]], { color: "gold", w: 3 })}</g>)}
          {d.line([[JS[0] + W / 2 - 22, JS[1] - 4 - (HS - 10) * 0.5], [JS[0] + W / 2 + 6, JS[1] - 4 - (HS - 10) * 0.5]], { color: "gold", w: 3 })}
          {d.eq(JB[0] + W / 2 + 54, JB[1] - 4 - (HB - 10) * 0.25, "{1/4}", { size: 34, color: "gold" })}
          {d.eq(JS[0] + W / 2 + 54, JS[1] - 4 - (HS - 10) * 0.5, "{1/2}", { size: 34, color: "gold" })}
        </g>
        {d.word([480, 120], "같은 양, 다른 비율", { size: 34, color: "coral", op: fade(t, 5900, 8700) })}
        {d.eq(480, 130, "상대도수 = {그 계급의 도수/도수의 총합}", { size: 36, anchor: "middle", color: "gold", op: fin })}
      </g>
    );
  },
};
const relMath = {
  title: "상대도수 — 전체에 대한 몫",
  dur: 11400,
  caps: [[0, "두 반에 같은 20명"], [2800, "양이 같아도"], [5400, "전체 대비 비율은 0.25 vs 0.5"], [8000, "전체에 대한 몫 — 상대도수"]],
  draw(t, d) {
    const x0 = 200, u = 7, ys = [240, 400];
    const norm = ease(t, 5500, 7000), fin = ease(t, 8100, 8900);
    const tot = [80, 40], Wn = 600;
    return (
      <g>
        {tot.map((T, i) => {
          const w = lerp(T * u, Wn, norm), part = lerp(20 * u, (20 / T) * Wn, norm);
          return (
            <g key={i} opacity={ease(t, 200 + i * 300, 900 + i * 300)}>
              {d.label([x0 - 70, ys[i]], i ? "B반" : "A반", { size: 30 })}
              <rect x={x0} y={ys[i] - 26} width={w} height={52} rx={8} fill="none" stroke={d.col("line")} strokeWidth={2.4} />
              <rect x={x0} y={ys[i] - 26} width={part} height={52} rx={8} fill={d.col("gold")} fillOpacity={0.45} />
              {d.label([x0 + part / 2, ys[i]], "20명", { size: 26, halo: false })}
              {d.label([x0 + w + 14, ys[i]], `전체 ${T}명`, { size: 24, color: "soft", anchor: "start", op: 1 - norm })}
              {d.label([x0 + part, ys[i] + 50], i ? "0.5" : "0.25", { size: 30, color: "gold", op: norm })}
            </g>
          );
        })}
        {d.word([480, 120], "도수는 같아도", { size: 30, color: "soft", op: fade(t, 2900, 5600) })}
        {d.eq(500, 560, "상대도수 = {20/80} = 0.25,  {20/40} = 0.5", { size: 32, anchor: "middle", color: "gold", op: fin })}
      </g>
    );
  },
};

export const SCENES = {
  "m1-2-01:p": { art: dotsArt, math: dotsMath },
  "m1-2-02:d": { art: doorArt, math: doorMath },
  "m1-2-03:g": { art: overArt, math: overMath },
  "m1-2-04:l": { art: railArt, math: railMath },
  "m1-2-05:c": { art: compassArt, math: compassMath },
  "m1-2-05:pr": both(copyAngle, {}),
  "m1-2-06:k": { art: cookieArt, math: cookieMath },
  "m1-2-06:pr": both(pairName, {}),
  "m1-2-07:h": { art: handArt, math: handMath },
  "m1-2-08:t": { art: tearArt, math: tearMath },
  "m1-2-09:w": { art: walkArt, math: walkMath },
  "m1-2-10:s": { art: fanArt, math: fanMath },
  "m1-2-11:s": { art: partArt, math: partMath },
  "m1-2-12:p": { art: polyArt, math: polyMath },
  "m1-2-13:w": { art: wheelArt, math: wheelMath },
  "m1-2-14:c": { art: stackArt, math: stackMath },
  "m1-2-15:w": { art: pourArt, math: pourMath },
  "m1-2-16:o": { art: peelArt, math: peelMath },
  "m1-2-17:r": { art: lineupArt, math: lineupMath },
  "m1-2-18:s": { art: stemArt, math: stemMath },
  "m1-2-19:b": { art: binArt, math: binMath },
  "m1-2-20:h": { art: histoArt, math: histoMath },
  "m1-2-21:j": { art: relArt, math: relMath },
};
