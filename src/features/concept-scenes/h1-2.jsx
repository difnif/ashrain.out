// ashrain.out — 고1-2(공통수학2) 개념 장면(움직이는 그림) — 도형의 방정식 · 집합과 명제 · 함수
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 물건 모양은 예전 그림 파일(public/slots.json — 집 · 깃발 · 사다리 · 강아지 · 거울 · 마트료시카 · 자물쇠 · 착즙기 …)을 보고 붓으로 다시 그렸다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp, along } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, check, cross, track, foot, polarS, angMark } from "./parts";

const deg = (r) => (r * 180) / Math.PI;
/** 시간표의 값 하나 — [[t, v], …] */
const tv = (t, ks) => track(t, ks.map(([a, v]) => [a, [v, 0]]))[0];
/** 굽은 화살 — 점들을 지나는 곡선 + 끝 화살촉 */
const carrow = (d, pts, o = {}) => {
  const { color = "gold", w = 3, op = 1, p = 1 } = o;
  if (op <= 0.001 || p <= 0) return null;
  const n = pts.length, a = pts[n - 2], b = pts[n - 1];
  return <g opacity={op}>{d.curve(pts, { color, w, p })}{p >= 1 && d.arrow(lerp2(a, b, 0.6), b, { color, w, h: 14 })}</g>;
};
/** 거울 대칭 변환(무대 좌표) — 원점 O 를 지나는 거울, 화면 법선 n(단위), k: 1 그대로 → −1 뒤집힘 */
const flipT = (O, n, k) => {
  const a = 1 + (k - 1) * n[0] * n[0], b = (k - 1) * n[0] * n[1], c = (k - 1) * n[0] * n[1], dd = 1 + (k - 1) * n[1] * n[1];
  return `translate(${O[0]} ${O[1]}) matrix(${a} ${b} ${c} ${dd} 0 0) translate(${-O[0]} ${-O[1]})`;
};

/* ══════════ 01 내분점 — 두 집 사이를 나누어 서다 ══════════ */
const NL1 = { x0: 110, u: 88, y: 440 };
const nlx = (v) => NL1.x0 + v * NL1.u;
const divDraw = (t, d, math, T) => {
  const on = ease(t, 0, 800), A = [nlx(1), NL1.y], B = [nlx(7), NL1.y], Pp = [nlx(5), NL1.y];
  const walk = ease(t, T.walk, T.walk + 2200, E.lin), parts = ease(t, T.parts, T.parts + 900), pin = ease(t, T.pin, T.pin + 700, E.back), fx = ease(t, T.fx, T.fx + 900);
  const kidX = lerp(A[0], Pp[0], walk), walking = t > T.walk && t < T.walk + 2200;
  const nl = d.numberLine({ x0: nlx(0), x1: nlx(8), y: NL1.y, from: 0, to: 8, p: on, size: 24 });
  const hump = (a, b, c) => d.curve([[nlx(a), NL1.y + 50], [nlx(lerp(a, b, 0.25)), NL1.y + 70], [nlx((a + b) / 2), NL1.y + 76], [nlx(lerp(a, b, 0.75)), NL1.y + 70], [nlx(b), NL1.y + 50]], { color: c, w: 3.4 });
  return (
    <g>
      {nl.node}
      {math ? <g opacity={on}>
        {d.dot(A, { r: 9, color: "line" })}{d.dot(B, { r: 9, color: "line" })}
        {d.label([A[0], A[1] - 34], "A(1)", { size: 28 })}{d.label([B[0], B[1] - 34], "B(7)", { size: 28 })}
      </g> : <g opacity={on}>
        {P.House(d, [A[0], NL1.y - 6], 84)}{P.House(d, [B[0], NL1.y - 6], 84, { lit: 1 })}
        {d.label([A[0] - 56, NL1.y - 40], "A", { size: 28 })}{d.label([B[0] + 56, NL1.y - 40], "B", { size: 28 })}
      </g>}
      <g opacity={parts}>
        {hump(1, 3, "teal")}{hump(3, 5, "teal")}{hump(5, 7, "coral")}
        {d.label([nlx(3), NL1.y + 112], "2", { size: 32, color: "teal" })}
        {d.label([nlx(6), NL1.y + 112], "1", { size: 32, color: "coral" })}
      </g>
      {math ? <g opacity={pin}>
        {d.dot(Pp, { r: 10, color: "gold" })}
        {d.label([Pp[0], Pp[1] - 36], "P(5)", { size: 30, color: "gold" })}
      </g> : <g>
        {P.Flag(d, [Pp[0] + 22, NL1.y - 2], 120, { wave: t / 700, op: pin, color: "pig:yellow" })}
        {d.label([Pp[0] + 50, NL1.y - 150], "P(5)", { size: 30, color: "gold", op: pin })}
      </g>}
      {!math && P.Kid(d, [kidX, NL1.y - 4], 96, { walk: walking ? (t / 600) % 1 : null, op: ease(t, T.walk - 500, T.walk), color: "pig:verdi" })}
      <g opacity={fx}>
        {carrow(d, [[nlx(2.7), 270], [nlx(4.6), 214], [nlx(6.4), 262], [nlx(6.9), 320]], { color: "teal", w: 3 })}
        {carrow(d, [[nlx(5.8), 270], [nlx(3.6), 206], [nlx(1.6), 262], [nlx(1.1), 320]], { color: "coral", w: 3 })}
        {d.label([nlx(2.5), 248], "×2", { size: 28, color: "teal", anchor: "end" })}
        {d.label([nlx(6.0), 248], "×1", { size: 28, color: "coral", anchor: "start" })}
        {d.plate(240, 40, 480, 120)}
        {math ? d.eq(480, 92, "*x* = {*mx*_{2} + *nx*_{1}/*m* + *n*}", { size: 34, anchor: "middle", color: "ink" })
          : d.eq(480, 92, "{‹2›×7 + 1×1/2 + 1} = 5", { size: 34, anchor: "middle", color: "ink" })}
        {d.word([480, 140], math ? "= {2×7 + 1×1} ÷ 3 = 5" : "건너편 좌표와 곱해요", { size: 24, color: "gold" })}
      </g>
    </g>
  );
};
const divArt = { title: "두 집 사이를 나누어 서다", dur: 12000,
  caps: [[0, "두 집 A(1)와 B(7) 사이"], [2800, "거리를 2 : 1로 나누는 자리에 서면"], [5600, "그 자리가 내분점 P(5)"], [8400, "m은 건너편 좌표와 곱해요 — (mx₂ + nx₁)/(m+n)"]],
  draw: (t, d) => divDraw(t, d, false, { walk: 2900, parts: 3200, pin: 5700, fx: 8500 }) };
const divMath = { title: "내분점 — 건너편 좌표와 곱하기", dur: 10400,
  caps: [[0, "A(1)와 B(7) 사이"], [2400, "2 : 1로 나누는 자리"], [4800, "내분점 P(5)"], [7200, "m은 건너편 좌표와 곱해요"]],
  draw: (t, d) => divDraw(t, d, true, { walk: 2500, parts: 2500, pin: 4900, fx: 7300 }) };

/* ══════════ 02 평행 · 수직 — 나란한 사다리, 직각으로 만나는 사다리 ══════════ */
const PV2 = { O: [300, 470], u: 56 };
const pv = (x, y) => [PV2.O[0] + x * PV2.u, PV2.O[1] - y * PV2.u];
const ladDraw = (t, d, math, T) => {
  const ax = d.axes({ o: PV2.O, u: PV2.u, xr: [-4.6, 9.2], yr: [-1.6, 7], labels: false, p: ease(t, 0, 900) });
  const l1 = ease(t, 300, 1200), l2 = ease(t, T.l2, T.l2 + 900), rot = ease(t, T.rot, T.rot + 1500), perp = ease(t, T.perp, T.perp + 800), fin = ease(t, T.fin, T.fin + 900);
  const piv = [1.5, 3.5], phi = lerp(45, -45, rot) * (Math.PI / 180), L = 4.4;
  const s1 = [pv(0, -1), pv(7, 6)], s2 = [pv(piv[0] - L * Math.cos(phi), piv[1] - L * Math.sin(phi)), pv(piv[0] + L * Math.cos(phi), piv[1] + L * Math.sin(phi))];
  const lad = (s, op, col) => (math ? d.line(s, { color: col, w: 4.4, op }) : P.Ladder(d, s[0], s[1], { w: 30, n: 11, op }));
  const step = (x, y, sx, sy, col, op) => <g opacity={op}>
    {d.line([pv(x, y), pv(x + sx, y)], { color: col, w: 2.6, dash: "6 5" })}{d.line([pv(x + sx, y), pv(x + sx, y + sy)], { color: col, w: 2.6, dash: "6 5" })}
    {d.label([pv(x + sx / 2, y)[0], pv(x + sx / 2, y)[1] + (sy > 0 ? 22 : -18)], "1", { size: 22, color: col })}
    {d.label([pv(x + sx, y + sy / 2)[0] + 18, pv(x + sx, y + sy / 2)[1]], sy > 0 ? "1" : "−1", { size: 22, color: col, anchor: "start" })}
  </g>;
  return (
    <g>
      {ax.node}
      {lad(s1, l1, "teal")}
      {lad(s2, l2, "coral")}
      {step(4, 3, 1, 1, "teal", ease(t, 1200, 1900))}
      {step(-2, 0, 1, 1, "coral", ease(t, T.l2 + 800, T.l2 + 1400) * (1 - rot))}
      {step(4.2, 0.3, 1, -1, "coral", perp)}
      {d.right(pv(3, 2), pv(5, 4), pv(4.2, 0.8), { s: 18, color: "gold", op: perp })}
      {perp > 0 && <circle cx={pv(3, 2)[0]} cy={pv(3, 2)[1]} r={30} fill={d.col("gold")} fillOpacity={0.18 * perp} />}
      <g opacity={l2 * (1 - rot)}>{d.word([620, 92], "기울기 1 = 기울기 1 → 평행", { size: 28, color: "teal" })}</g>
      <g opacity={perp * (1 - ease(t, T.fin - 700, T.fin))}>{d.eq(620, 100, "1 × (−1) = −1 → 수직", { size: 32, anchor: "middle", color: "gold" })}</g>
      <g opacity={fin}>
        {d.plate(470, 36, 450, 116)}
        {d.eq(500, 84, "평행: *m*_{1} = *m*_{2}", { size: 30, color: "teal" })}
        {d.eq(500, 132, "수직: *m*_{1} × *m*_{2} = −1", { size: 30, color: "gold" })}
      </g>
      {d.word([700, 196], "그래프 없이 숫자만으로", { size: 24, color: "soft", op: fin })}
    </g>
  );
};
const ladArt = { title: "나란한 사다리, 직각으로 만나는 사다리", dur: 12000,
  caps: [[0, "사다리 둘을 같은 기울기로 세우면 나란히 — 평행"], [3400, "하나를 돌려서 직각으로 만나게"], [6200, "기울기의 곱이 −1이면 직각 — 수직"], [9000, "그래프 없이 숫자만으로 판정"]],
  draw: (t, d) => ladDraw(t, d, false, { l2: 700, rot: 3500, perp: 5300, fin: 9100 }) };
const ladMath = { title: "평행 · 수직 — 기울기로 판정", dur: 10400,
  caps: [[0, "기울기 1인 직선"], [2400, "기울기 같은 직선 — 나란히, 평행"], [4800, "기울기 −1 직선과는 직각"], [7400, "기울기의 곱이 −1이면 수직"]],
  draw: (t, d) => ladDraw(t, d, true, { l2: 2500, rot: 4900, perp: 6500, fin: 7500 }) };

/* ══════════ 03 점과 직선 사이의 거리 — 집에서 길까지 곧장 ══════════ */
const RD = (() => {
  const R0 = [60, 560], R1 = [900, 290], L = Math.hypot(R1[0] - R0[0], R1[1] - R0[1]), u = [(R1[0] - R0[0]) / L, (R1[1] - R0[1]) / L];
  const Pp = [330, 230], k = (Pp[0] - R0[0]) * u[0] + (Pp[1] - R0[1]) * u[1];
  const on = (s) => [R0[0] + u[0] * s, R0[1] + u[1] * s];
  return { R0, R1, u, Pp, H: on(k), Q1: on(150), Q2: on(620) };
})();
const distDraw = (t, d, math, T) => {
  const { R0, R1, Pp, H, Q1, Q2 } = RD, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) / 50;
  const on = ease(t, 0, 800), sl = ease(t, T.slant, T.slant + 700), pp = ease(t, T.perp, T.perp + 600), fin = ease(t, T.fin, T.fin + 900);
  const kid = track(t, [[T.slant, Pp], [T.slant + 1500, Q2], [T.slant + 2100, Q2], [T.perp - 100, Pp], [T.perp + 1300, H]]);
  const walking = (t > T.slant && t < T.slant + 1500) || (t > T.slant + 2100 && t < T.perp + 1300);
  const rn = [-RD.u[1], RD.u[0]];
  return (
    <g>
      {math ? d.line([R0, R1], { color: "line", w: 4, op: on }) : <g opacity={on}>
        {d.line([R0, R1], { color: "pig:metal", w: 46 })}
        {d.line([R0, R1], { color: "pig:white", w: 3, dash: "18 14" })}
      </g>}
      {d.label([R1[0] - 20, R1[1] + (math ? 50 : 52)], math ? "*ax* + *by* + *c* = 0" : "길", { size: 26, color: "soft", anchor: "end", op: on })}
      <g opacity={sl * (1 - fin * 0.6)}>
        {[Q1, Q2].map((q, i) => <g key={i}>
          {d.line([Pp, q], { color: "coral", w: 2.6, dash: "8 7" })}
          {d.label([mid(Pp, q)[0] + (i ? 30 : -30), mid(Pp, q)[1]], `${len(Pp, q).toFixed(1)}${math ? "" : "걸음"}`, { size: 24, color: "coral", anchor: i ? "start" : "end" })}
        </g>)}
      </g>
      <g opacity={pp}>
        {d.line([Pp, H], { color: "gold", w: 4 })}
        {d.right(H, [H[0] + RD.u[0] * 30, H[1] + RD.u[1] * 30], Pp, { s: 18, color: "gold" })}
        {d.label([mid(Pp, H)[0] + 30, mid(Pp, H)[1]], math ? "*d*" : `${len(Pp, H).toFixed(1)}걸음 — 가장 짧아요`, { size: math ? 34 : 26, color: "gold", anchor: "start" })}
        {math && d.label([H[0] + rn[0] * -30 + 14, H[1] + rn[1] * -30 + 10], "H", { size: 26 })}
      </g>
      {math ? <g opacity={on}>{d.dot(Pp, { r: 9, color: "ink" })}{d.label([Pp[0] - 24, Pp[1] - 24], "P(*x*_{1}, *y*_{1})", { size: 26, anchor: "end" })}</g>
        : P.House(d, [Pp[0], Pp[1] - 2], 90, { op: on })}
      {!math && P.Kid(d, [kid[0], kid[1] + 2], 74, { walk: walking ? (t / 600) % 1 : null, op: ease(t, T.slant - 500, T.slant), color: "pig:verdi" })}
      <g opacity={fin}>
        {d.plate(560, 40, 370, 120)}
        {d.eq(745, 112, "*d* = {|*ax*_{1} + *by*_{1} + *c*|/√{*a*^{2} + *b*^{2}}}", { size: 30, anchor: "middle", color: "ink" })}
      </g>
      {d.word([745, 196], "수선을 그리지 않아도 한 번에", { size: 24, color: "gold", op: fin })}
    </g>
  );
};
const distArt = { title: "집에서 길까지 곧장", dur: 12200,
  caps: [[0, "집에서 길로 가는 가장 짧은 걸음은?"], [2800, "비스듬히 가면 멀어요"], [5600, "곧장 수직으로 — 수선의 길이가 점과 직선 사이 거리"], [8800, "공식 하나로 수선을 그릴 필요도 없어요"]],
  draw: (t, d) => distDraw(t, d, false, { slant: 2900, perp: 5700, fin: 8900 }) };
const distMath = { title: "점과 직선 사이의 거리", dur: 10400,
  caps: [[0, "집 P에서 길로"], [2400, "비스듬히 가면 멀어요"], [4800, "곧장 수직으로"], [7200, "수선의 길이가 점과 직선 사이 거리"]],
  draw: (t, d) => distDraw(t, d, true, { slant: 2500, perp: 4900, fin: 7300 }) };

/* ══════════ 04 원의 방정식 — 말뚝에 매인 강아지가 그리는 원 ══════════ */
const CQ = { O: [300, 470], u: 55 };
const cq = (x, y) => [CQ.O[0] + x * CQ.u, CQ.O[1] - y * CQ.u];
const circDraw = (t, d, math, T) => {
  const C = cq(1, 1), R = 3 * CQ.u;
  const ax = d.axes({ o: CQ.O, u: CQ.u, xr: [-3.6, 5.6], yr: [-2.8, 5.6], labels: false, p: ease(t, 0, 900) });
  const run = ease(t, T.run, T.run + T.rd, E.sine), a = 20 + 380 * run, Pd = polarS(C, R, a);
  const runs = t > T.run && t < T.run + T.rd, face = -Math.sin((a * Math.PI) / 180) >= 0 ? 1 : -1, s = 62;
  const pupAt = [Pd[0] - 0.38 * s * face, Pd[1] + 0.46 * s];
  const leash = ease(t, T.r, T.r + 700), circ = ease(t, T.circ, T.circ + 800), eq = ease(t, T.eq, T.eq + 900), eq2 = ease(t, T.eq + 1300, T.eq + 2100);
  const F = cq(1 + 3 * Math.cos((40 * Math.PI) / 180), 1), Pq = polarS(C, R, 40);
  return (
    <g>
      {ax.node}
      {run > 0 && d.arc(C, R, 20, a, { color: "gold", w: 4 })}
      {d.circle(C, R, { color: "gold", w: 4.4, op: circ })}
      {d.line([C, Pd], { color: math ? "coral" : "ju", w: 3, op: leash })}
      {d.label([mid(C, Pd)[0] - 20, mid(C, Pd)[1] - 16], "*r*", { size: 30, color: math ? "coral" : "gold", op: leash * (1 - eq) })}
      {math ? d.dot(C, { r: 8, color: "line" }) : P.Stake(d, [C[0], C[1] + 10], 34)}
      {d.label([C[0] - 16, C[1] + 34], "(1, 1)", { size: 22, color: "soft", anchor: "end" })}
      {math ? d.dot(Pd, { r: 9, color: "teal", op: leash }) : P.Puppy(d, pupAt, s, { face, run: runs ? (t / 260) % 1 : null, op: leash })}
      <g opacity={eq}>
        {d.line([C, F], { color: "teal", w: 3.4 })}{d.line([F, Pq], { color: "coral", w: 3.4 })}
        {d.right(F, C, Pq, { s: 14 })}
        {d.label([mid(C, F)[0], F[1] + 28], "*x* − 1", { size: 24, color: "teal" })}
        {d.label([F[0] + 16, mid(F, Pq)[1]], "*y* − 1", { size: 24, color: "coral", anchor: "start" })}
        {d.label([Pq[0] + 8, Pq[1] - 44], "(*x*, *y*)", { size: 24 })}
        {d.plate(610, 150, 330, 190)}
        {d.eq(775, 210, "√{(*x* − 1)^{2} + (*y* − 1)^{2}} = *r*", { size: 26, anchor: "middle", color: "ink" })}
        {d.eq(775, 300, "(*x* − 1)^{2} + (*y* − 1)^{2} = *r*^{2}", { size: 26, anchor: "middle", color: "gold", op: eq2 })}
      </g>
      {d.word([775, 104], math ? "중심에서 거리 r" : "목줄 길이 = 늘 r", { size: 26, color: "gold", op: circ * (1 - eq) })}
    </g>
  );
};
const circArt = { title: "말뚝에 매인 강아지가 그리는 원", dur: 12000,
  caps: [[0, "말뚝에 목줄을 매면"], [2600, "강아지가 빙 돌아요"], [5400, "목줄 끝이 그리는 자취가 원 — 중심에서 거리 r로 일정"], [8600, "거리 공식에 넣으면 원의 방정식"]],
  draw: (t, d) => circDraw(t, d, false, { r: 300, run: 2700, rd: 3500, circ: 5600, eq: 8700 }) };
const circMath = { title: "원의 방정식", dur: 10400,
  caps: [[0, "말뚝 (1, 1)"], [2200, "목줄 길이 r"], [4400, "강아지가 그리는 자취 — 원"], [7000, "거리 공식에 넣으면 원의 방정식"]],
  draw: (t, d) => circDraw(t, d, true, { r: 2300, run: 4500, rd: 2400, circ: 6600, eq: 7100 }) };

/* ══════════ 05 원과 직선의 위치 관계 — 바퀴와 자, d 와 r 비교 ══════════ */
const wrDraw = (t, d, math, T) => {
  const C = [350, 280], r = 150, dd = tv(t, T.dd), y = C[1] + dd;
  const on = ease(t, 0, 800), hx = dd < r ? Math.sqrt(r * r - dd * dd) : 0;
  const state = dd < r - 2 ? 0 : dd <= r + 2 ? 1 : 2;
  const Rp = polarS(C, r, 150);
  const rows = [["*d* < *r*", math ? "두 점" : "두 점에서 만나요", "teal"], ["*d* = *r*", math ? "한 점 — 접함" : "스쳐요 — 접함", "gold"], ["*d* > *r*", math ? "만나지 않음" : "안 만나요", "coral"]];
  return (
    <g>
      <g opacity={on}>
        {math ? d.circle(C, r, { color: "line", w: 4 }) : P.Wheel(d, C, r, { spin: t / 30 })}
        {d.line([C, Rp], { color: "gold", w: 3 })}
        {d.label([mid(C, Rp)[0] - 4, mid(C, Rp)[1] - 22], "*r*", { size: 30, color: "gold" })}
      </g>
      {math ? d.line([[90, y], [640, y]], { color: "lilac", w: 4, op: on }) : P.Ruler(d, [C[0] + 40, y + 13], 560, { th: 24, op: on })}
      <g opacity={on}>
        {d.line([C, [C[0], y]], { color: "teal", w: 3, dash: "7 6" })}
        {d.right([C[0], y], [C[0] + 30, y], C, { s: 14, color: "teal" })}
        {d.label([C[0] + 16, (C[1] + y) / 2], "*d*", { size: 30, color: "teal", anchor: "start" })}
        {d.dot(C, { r: 6, color: "line" })}
      </g>
      {hx > 0.5 && <g>{d.dot([C[0] - hx, y], { r: 9, color: "coral" })}{d.dot([C[0] + hx, y], { r: 9, color: "coral" })}</g>}
      {state === 1 && <g>{d.dot([C[0], y], { r: 10, color: "gold" })}<circle cx={C[0]} cy={y} r={26} fill={d.col("gold")} fillOpacity={0.22} /></g>}
      <g opacity={on}>
        {d.plate(650, 60, 280, 130)}
        {d.line([[680, 100], [680 + dd, 100]], { color: "teal", w: 10 })}{d.label([680 + dd + 14, 100], "*d*", { size: 24, color: "teal", anchor: "start" })}
        {d.line([[680, 148], [680 + r, 148]], { color: "gold", w: 10 })}{d.label([680 + r + 14, 148], "*r*", { size: 24, color: "gold", anchor: "start" })}
        {rows.map(([a, b, c], i) => <g key={i} opacity={i === state ? 1 : 0.32}>
          {d.eq(660, 260 + i * 70, a, { size: 28, color: c })}
          {d.word([760, 252 + i * 70], b, { size: 24, color: i === state ? c : "soft", anchor: "start" })}
        </g>)}
      </g>
    </g>
  );
};
const wrArt = { title: "바퀴와 자 — d와 r 비교", dur: 11400,
  caps: [[0, "바퀴 중심에서 자까지의 거리 d"], [2800, "d가 반지름 r보다 작으면 두 점"], [5600, "d = r이면 스침 — 접함"], [8400, "d > r이면 안 만나요"]],
  draw: (t, d) => wrDraw(t, d, false, { dd: [[0, 90], [5700, 90], [6700, 150], [8500, 150], [9500, 215]] }) };
const wrMath = { title: "원과 직선 — d 와 r", dur: 10400,
  caps: [[0, "바퀴 중심에서 자까지 거리 d"], [2600, "d < r이면 두 점"], [5200, "d = r이면 스침"], [7800, "d > r이면 안 만나요"]],
  draw: (t, d) => wrDraw(t, d, true, { dd: [[0, 90], [5300, 90], [6200, 150], [7900, 150], [8800, 215]] }) };

/* ══════════ 06 평행이동 — 액자를 그대로 미끄러뜨리기 ══════════ */
const TR = { O: [240, 480], u: 70 };
const trp = (x, y) => [TR.O[0] + x * TR.u, TR.O[1] - y * TR.u];
const transDraw = (t, d, math, T) => {
  const ax = d.axes({ o: TR.O, u: TR.u, xr: [-1.8, 6.2], yr: [-1.4, 4.6], labels: false, p: ease(t, 0, 900) });
  const mx = 3 * ease(t, T.mv, T.mv + 1100), my = 2 * ease(t, T.mv + 1200, T.mv + 2000);
  const C0 = trp(0, 0), C1 = trp(mx, my), on = ease(t, 300, 1000);
  const pt = ease(t, T.pt, T.pt + 800), eq = ease(t, T.eq, T.eq + 900), eq2 = ease(t, T.eq + 1100, T.eq + 1900);
  const shape = (c, o = {}) => (math ? d.circle(c, TR.u, { color: o.ghost ? "soft" : "teal", w: o.ghost ? 2 : 4, dash: o.ghost ? "7 6" : undefined, op: o.op ?? 1 })
    : o.ghost ? d.line([[c[0] - 75, c[1] - 55], [c[0] + 75, c[1] - 55], [c[0] + 75, c[1] + 55], [c[0] - 75, c[1] + 55]], { closed: true, color: "soft", w: 2, dash: "7 6", op: o.op ?? 1 })
    : P.Photo(d, c, 150, 110, { op: o.op ?? 1 }));
  return (
    <g>
      {ax.node}
      {shape(C0, { ghost: true, op: ease(t, T.mv, T.mv + 400) })}
      {shape(C1, { op: on })}
      <g opacity={ease(t, T.mv, T.mv + 400)}>
        {d.arrow(C0, trp(mx, 0), { color: "teal", w: 3, h: 13, dash: "7 6" })}
        {my > 0.01 && d.arrow(trp(3, 0), trp(3, my), { color: "coral", w: 3, h: 13, dash: "7 6" })}
        {d.label([trp(1.5, 0)[0], trp(1.5, 0)[1] + 28], math ? "3" : "*a*", { size: 28, color: "teal", op: ease(t, T.mv + 600, T.mv + 1100) })}
        {d.label([trp(3, 1)[0] + 22, trp(3, 1)[1]], math ? "2" : "*b*", { size: 28, color: "coral", anchor: "start", op: ease(t, T.mv + 1500, T.mv + 2000) })}
      </g>
      {d.dot(C1, { r: 7, color: "ink", op: on })}
      <g opacity={pt}>
        {d.label([C0[0] - 14, C0[1] + 30], "(0, 0)", { size: 22, color: "soft", anchor: "end" })}
        {d.label([C1[0] + 88, C1[1] - 6], math ? "(0 + 3, 0 + 2)" : "(*x* + *a*, *y* + *b*)", { size: 24, color: "gold", anchor: "start" })}
        {d.word([TR.O[0] + 380, 116], "점의 좌표는 더하고", { size: 28, color: "gold" })}
      </g>
      <g opacity={eq}>
        {d.plate(560, 160, 370, 150)}
        {d.eq(745, 214, math ? "*x*^{2} + *y*^{2} = 1" : "*f*(*x*, *y*) = 0", { size: 28, anchor: "middle", color: "soft" })}
        {d.eq(745, 276, math ? "(*x* ‹−› 3)^{2} + (*y* ‹−› 2)^{2} = 1" : "*f*(*x* ‹−› *a*, *y* ‹−› *b*) = 0", { size: 28, anchor: "middle", color: "ink", op: eq2 })}
        {d.word([745, 350], "식은 빼요 — 부호가 반대", { size: 26, color: "gold", op: eq2 })}
      </g>
    </g>
  );
};
const transArt = { title: "액자를 그대로 미끄러뜨리기", dur: 11600,
  caps: [[0, "액자를 모양 그대로 미끄러뜨려요"], [2600, "x축 방향으로 a, y축 방향으로 b"], [5400, "점의 좌표는 더하고 — (x+a, y+b)"], [8200, "식은 빼요 — f(x−a, y−b) = 0, 부호가 반대"]],
  draw: (t, d) => transDraw(t, d, false, { mv: 2700, pt: 5500, eq: 8300 }) };
const transMath = { title: "평행이동 — 점은 더하고 식은 빼고", dur: 10400,
  caps: [[0, "액자를 모양 그대로"], [2400, "x축으로 3, y축으로 2 미끄러뜨리면"], [4800, "점의 좌표는 더하고"], [7200, "식은 빼요 — 부호가 반대"]],
  draw: (t, d) => transDraw(t, d, true, { mv: 2500, pt: 4900, eq: 7300 }) };

/* ══════════ 07 대칭이동 — 거울에 비춘 사과 ══════════ */
const RF = { O: [480, 330], u: 80 };
const rfp = (x, y) => [RF.O[0] + x * RF.u, RF.O[1] - y * RF.u];
const reflDraw = (t, d, math, T) => {
  const ax = d.axes({ o: RF.O, u: RF.u, xr: [-4.7, 4.7], yr: [-3.5, 3.5], labels: false, p: ease(t, 0, 900) });
  const s = math ? 1 : -1, Pp = [2 * s, 1];
  const yM = fade(t, T.y, T.x, 600, 500), xM = fade(t, T.x, T.d, 600, 500), dM = ease(t, T.d, T.d + 600);
  const ky = lerp(1, -1, ease(t, T.yflip, T.yflip + 1200)), kx = lerp(1, -1, ease(t, T.x + 600, T.x + 1800)), kd = lerp(1, -1, ease(t, T.d + 600, T.d + 1800));
  const apple = (p, o = {}) => (math ? d.dot(rfp(...p), { r: 10, color: o.color || "coral", op: o.op ?? 1 }) : P.Apple(d, [rfp(...p)[0], rfp(...p)[1] + 24], 50, { op: o.op ?? 1 }));
  const r2 = Math.SQRT1_2;
  const lab = (p, s2, op, c = "ink") => d.label([rfp(...p)[0] + 34, rfp(...p)[1] - 34], s2, { size: 24, color: c, anchor: "start", op });
  return (
    <g>
      {ax.node}
      {P.Mirror(d, rfp(0, -3.3), rfp(0, 3.3), { op: yM, w: 14 })}
      {P.Mirror(d, rfp(-4.4, 0), rfp(4.4, 0), { op: xM, w: 14 })}
      {P.Mirror(d, rfp(-3.2, -3.2), rfp(3.4, 3.4), { op: dM, w: 14 })}
      {d.label([rfp(3.4, 3.4)[0] + 20, rfp(3.4, 3.4)[1] + 10], "*y* = *x*", { size: 26, color: "lilac", anchor: "start", op: dM })}
      {apple(Pp)}
      {lab(Pp, `(${Pp[0]}, ${Pp[1]})`, ease(t, 300, 900))}
      <g opacity={yM}><g transform={flipT(RF.O, [1, 0], ky)}>{apple(Pp, { color: "teal" })}</g>{lab([-Pp[0], Pp[1]], `(${-Pp[0]}, ${Pp[1]})`, ky < 0 ? -ky : 0, "teal")}</g>
      <g opacity={xM}><g transform={flipT(RF.O, [0, 1], kx)}>{apple(Pp, { color: "teal" })}</g>{lab([Pp[0], -Pp[1]], `(${Pp[0]}, ${-Pp[1]})`, kx < 0 ? -kx : 0, "teal")}</g>
      <g opacity={dM}><g transform={flipT(RF.O, [r2, r2], kd)}>{apple(Pp, { color: "gold" })}</g>{lab([Pp[1], Pp[0]], `(${Pp[1]}, ${Pp[0]})`, kd < 0 ? -kd : 0, "gold")}</g>
      <g>
        {d.eq(40, 70, "*y*축: (*x*, *y*) → (−*x*, *y*)", { size: 26, color: "teal", op: yM * clamp(-ky) })}
        {d.eq(40, 70, "*x*축: (*x*, *y*) → (*x*, −*y*)", { size: 26, color: "teal", op: xM * clamp(-kx) })}
        {d.eq(40, 70, "*y* = *x*: (*x*, *y*) → (*y*, *x*)", { size: 26, color: "gold", op: dM * clamp(-kd) })}
        {d.word([40, 116], "x 와 y 를 맞바꿔요", { size: 24, color: "gold", anchor: "start", op: dM * clamp(-kd) })}
      </g>
    </g>
  );
};
const reflArt = { title: "거울에 비춘 사과", dur: 11600,
  caps: [[0, "거울을 세우고 사과를 비추면"], [2600, "왼쪽 사과가 오른쪽에 — y축 대칭 (−x, y)"], [5400, "거울을 눕히면 위아래 — x축 대칭 (x, −y)"], [8200, "y = x 거울은 x와 y를 맞바꿔요"]],
  draw: (t, d) => reflDraw(t, d, false, { y: 600, yflip: 2700, x: 5500, d: 8300 }) };
const reflMath = { title: "대칭이동 — 세 거울", dur: 10400,
  caps: [[0, "사과 (2, 1)"], [2400, "거울을 세우면 좌우 — y축 대칭"], [4800, "거울을 눕히면 위아래 — x축 대칭"], [7200, "y = x 거울은 x와 y를 맞바꿔요"]],
  draw: (t, d) => reflDraw(t, d, true, { y: 2400, yflip: 2700, x: 4900, d: 7300 }) };

/* ══════════ 08 집합 — 분명한 기준으로 담기 ══════════ */
const ITEMS8 = [["apple", P.Apple], ["orange", P.Orange], ["pear", P.Pear]];
const setDraw = (t, d, math, T) => {
  const BL = [270, 520], BR = [700, 520], on = ease(t, 0, 700);
  const fly = (i) => ease(t, T.fly + i * 420, T.fly + 900 + i * 420);
  const arcAt = (a, b, k, h) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - h * 4 * k * (1 - k)];
  const can = ease(t, T.fly + 1300, T.fly + 2300), canP = can < 0.55 ? arcAt([150, 120], [BL[0] + 40, BL[1] - 110], can / 0.55, 60) : arcAt([BL[0] + 40, BL[1] - 110], [460, 560], (can - 0.55) / 0.45, 80);
  const setOn = ease(t, T.set, T.set + 800), q = ease(t, T.q, T.q + 800), kids = ease(t, T.kids, T.kids + 800), fin = ease(t, T.fin, T.fin + 900);
  const bob = (i) => Math.sin(t / 400 + i) * 6;
  return (
    <g>
      {P.Basket(d, BL, 230, { op: on })}
      {d.word([BL[0], BL[1] + 40], "과일", { size: 30, color: "gold", op: on })}
      {ITEMS8.map(([k, F], i) => { const p = arcAt([90 + i * 70, 110], [BL[0] - 60 + i * 60, BL[1] - 92], fly(i), 70); return <g key={k}>{F(d, p, 58, { op: ease(t, 200 + i * 150, 600 + i * 150) })}</g>; })}
      {P.Can(d, canP, 60, { op: ease(t, 600, 1000) * (1 - fade(t, T.fly + 2300, 1e9) * 0.5), color: "pig:lapis" })}
      {cross(d, [470, 520], 28, { op: ease(t, T.fly + 2100, T.fly + 2400) * (1 - setOn * 0.4) })}
      <g opacity={setOn}>
        {d.plate(60, 200, 420, 72)}
        {d.eq(270, 246, "{사과, 오렌지, 배}", { size: 30, anchor: "middle", color: "ink" })}
        {check(d, [440, 236], 30)}
        {d.word([270, 300], "누구에게 물어도 같아요", { size: 22, color: "soft" })}
      </g>
      {P.Basket(d, BR, 230, { op: q * (1 - fin * 0.5) })}
      {d.word([BR[0], BR[1] + 40], "맛있는 것", { size: 30, color: "coral", op: q })}
      <g opacity={q * (1 - fin * 0.5)}>
        {P.Apple(d, [BR[0] - 70, 170 + bob(0)], 54)}{P.Can(d, [BR[0], 172 + bob(1)], 56, { color: "pig:red" })}{P.Pear(d, [BR[0] + 70, 170 + bob(2)], 54)}
        {d.word([BR[0], 92], "?", { size: 50, color: "coral" })}
      </g>
      <g opacity={kids * (1 - fin * 0.4)}>
        {P.Kid(d, [BR[0] - 150, 440], 90, { color: "pig:verdi" })}{P.Kid(d, [BR[0] + 150, 440], 90, { color: "pig:ochre" })}
        {d.plate(BR[0] - 240, 250, 150, 50)}{d.word([BR[0] - 165, 275], "사과!", { size: 24, color: "ink" })}
        {d.plate(BR[0] + 90, 250, 150, 50)}{d.word([BR[0] + 165, 275], "캔 음료!", { size: 24, color: "ink" })}
      </g>
      {cross(d, [BR[0], BR[1] - 50], 40, { op: fin })}
      <g opacity={fin}>
        {d.word([480, 600], "집합 = 기준이 분명한 그릇", { size: 32, color: "gold" })}
      </g>
    </g>
  );
};
const setArt = { title: "분명한 기준으로 담기", dur: 11400,
  caps: [[0, "'과일'이라는 기준으로 담으면"], [2800, "사과, 오렌지, 배 — 분명히 담겨요"], [5400, "'맛있는 것'이라는 기준은?"], [8000, "사람마다 달라 못 담아요 — 집합은 기준이 분명한 그릇"]],
  draw: (t, d) => setDraw(t, d, false, { fly: 500, set: 2900, q: 5500, kids: 6600, fin: 8100 }) };
const setMath = { title: "집합 — 기준이 분명한 모임", dur: 10400,
  caps: [[0, "'과일' — 누구든 같은 것을 담아요"], [2600, "'맛있는 것'은?"], [5000, "사람마다 달라 못 담아요"], [7400, "집합은 기준이 분명한 그릇"]],
  draw: (t, d) => setDraw(t, d, true, { fly: 200, set: 1700, q: 2700, kids: 5100, fin: 7500 }) };

/* ══════════ 09 부분집합 — 인형 속의 인형 ══════════ */
const DB = { at: [560, 570], s: 430 }, DA0 = { at: [210, 570], s: 210 }, DA1 = { at: [581, 548], s: 210 };
const EB = [[1, -0.25, -0.48], [2, 0.05, -0.252], [3, -0.27, -0.3], [4, 0.05, -0.17], [5, 0.28, -0.3], [6, -0.24, -0.12]];
const subDraw = (t, d, math, T) => {
  const on = ease(t, 0, 800), aOn = ease(t, T.aOn, T.aOn + 700), mv = ease(t, T.in, T.in + 1600), sub = ease(t, T.sub, T.sub + 800), fin = ease(t, T.fin, T.fin + 900);
  const A = { at: lerp2(DA0.at, DA1.at, mv), s: DA0.s };
  const bP = (x, y) => [DB.at[0] + x * DB.s, DB.at[1] + y * DB.s];
  const aEl = [[2, 0, -0.42], [4, 0, -0.26]];
  const aP0 = (x, y) => [DA0.at[0] + x * DA0.s, DA0.at[1] + y * DA0.s];
  const vennB = [DB.at[0], DB.at[1] - DB.s * 0.48];
  return (
    <g>
      {math ? d.curve(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [vennB[0] + 175 * Math.cos(a), vennB[1] + 205 * Math.sin(a)]; }), { closed: true, color: "teal", w: 4, fill: "teal", fo: 0.06, op: on })
        : P.Doll(d, DB.at, DB.s, { op: on, color: "pig:red" })}
      {d.label([DB.at[0] + 150, 120], "B", { size: 34, color: "teal", op: on })}
      {EB.map(([n, x, y]) => { const hit = (n === 2 || n === 4) && sub > 0; return <g key={n}>
        {hit && <circle cx={bP(x, y)[0]} cy={bP(x, y)[1]} r={22} fill={d.col("gold")} fillOpacity={0.3 * sub} />}
        {d.label(bP(x, y), `${n}`, { size: 30, color: d.art ? "ink" : "ink", op: on * (n === 2 || n === 4 ? 1 - mv * 0.999 : 1) })}
      </g>; })}
      <g opacity={aOn}>
        {math ? d.curve(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; const c = [A.at[0], A.at[1] - A.s * 0.4]; return [c[0] + 66 * Math.cos(a), c[1] + 88 * Math.sin(a)]; }), { closed: true, color: "coral", w: 4, fill: "coral", fo: 0.1 })
          : P.Doll(d, A.at, A.s, { color: "pig:lapis" })}
        {aEl.map(([n, x, y]) => { const p0 = aP0(x, y), p1 = bP(...EB.find((e) => e[0] === n).slice(1)); return <g key={n}>{d.label(lerp2(p0, p1, mv), `${n}`, { size: 30, color: "gold" })}</g>; })}
        {d.label([A.at[0] + 80, A.at[1] - A.s * 0.95], "A", { size: 34, color: "coral" })}
      </g>
      <g opacity={on * (1 - sub)}>
        {d.eq(DA0.at[0], 300, "A = {2, 4}", { size: 26, anchor: "middle", color: "coral", op: aOn * (1 - mv) })}
        {d.eq(DB.at[0], 96, "B = {1, 2, 3, 4, 5, 6}", { size: 26, anchor: "middle", color: "teal" })}
      </g>
      <g opacity={sub}>
        {d.eq(190, 210, "A ⊂ B", { size: 54, anchor: "middle", color: "gold" })}
        {d.word([190, 270], math ? "A 의 원소가 모두 B 에" : "A 의 원소가 몽땅 B 안에", { size: 24, color: "soft" })}
      </g>
      {d.word([190, 330], "인형 속의 인형", { size: 30, color: "gold", op: fin })}
    </g>
  );
};
const subArt = { title: "인형 속의 인형", dur: 10800,
  caps: [[0, "작은 인형 A, 큰 인형 B"], [2600, "A의 원소가 몽땅 B 안에 들어가면"], [5400, "A ⊂ B — A는 B의 부분집합"], [8000, "인형 속의 인형"]],
  draw: (t, d) => subDraw(t, d, false, { aOn: 300, in: 2700, sub: 5500, fin: 8100 }) };
const subMath = { title: "부분집합 A ⊂ B", dur: 8400,
  caps: [[0, "큰 인형 B"], [2400, "작은 인형 A가 안에"], [4800, "A ⊂ B — 부분집합"]],
  draw: (t, d) => subDraw(t, d, true, { aOn: 2400, in: 2700, sub: 4900, fin: 1e9 }) };

/* ══════════ 10 교집합 · 합집합 — 두 동그라미가 겹치는 자리 ══════════ */
const VA = [390, 330], VB = [590, 330], VR = 170;
const arcS = (c, r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => polarS(c, r, a0 + ((a1 - a0) * i) / n));
const KIDS10 = [[[280, 290], "A"], [[300, 410], "A"], [[372, 470], "A"], [[490, 390], "AB"], [[640, 300], "B"], [[662, 430], "B"]];
const vennDraw = (t, d, math, T) => {
  const on = ease(t, 0, 900), ki = ease(t, 600, 1600), it = ease(t, T.int, T.int + 800), un = ease(t, T.uni, T.uni + 800), cnt = ease(t, T.cnt, T.cnt + 900);
  const lens = [...arcS(VA, VR, -54, 54), ...arcS(VB, VR, 126, 234)], uni = [...arcS(VA, VR, 54, 306, 50), ...arcS(VB, VR, -126, 126, 50)];
  const blink = cnt > 0 ? 0.5 + 0.5 * Math.cos(t / 180) : 1;
  return (
    <g>
      {d.wash(uni, { color: "teal", op: un * (1 - cnt * 0.4), fo: 0.18 })}
      {d.art ? (it > 0 && d.fillShape(lens, { color: "pig:yellow", k: 0.18 + 0.2 * it })) : d.wash(lens, { color: "gold", op: it, fo: 0.3 })}
      {[VA, VB].map((c, i) => <g key={i} opacity={on}>{d.circle(c, VR, { color: math ? (i ? "coral" : "teal") : "pig:wood", w: math ? 4 : 8 })}{!math && d.circle(c, VR, { color: "line", w: 1.4, op: 0.6 })}</g>)}
      {d.label([VA[0] - 110, VA[1] - 160], "A", { size: 34, color: "teal", op: on })}
      {d.label([VB[0] + 110, VB[1] - 160], "B", { size: 34, color: "coral", op: on })}
      {KIDS10.map(([p, g], i) => <g key={i} opacity={ki * (g === "AB" ? blink : 1)}>
        {math ? <>{d.dot([p[0], p[1] - 30], { r: 8, color: g === "AB" ? "gold" : g === "A" ? "teal" : "coral" })}{d.label([p[0] + 16, p[1] - 30], `${i + 1}`, { size: 24, anchor: "start" })}</>
          : <>{P.Kid(d, p, 72, { color: g === "AB" ? "pig:yellow" : g === "A" ? "pig:verdi" : "pig:red" })}{P.Tag(d, [p[0] + 30, p[1] - 70], 44, { label: g === "AB" ? "AB" : g, color: g === "AB" ? "pig:yellow" : "pig:white" })}</>}
      </g>)}
      <g opacity={it * (1 - un)}>{d.eq(480, 96, "A ∩ B — 둘 다", { size: 34, anchor: "middle", color: "gold" })}</g>
      <g opacity={un * (1 - cnt)}>{d.eq(480, 96, "A ∪ B — 하나라도", { size: 34, anchor: "middle", color: "teal" })}</g>
      <g opacity={cnt}>
        {d.plate(150, 40, 660, 110)}
        {d.eq(480, 92, "*n*(A ∪ B) = *n*(A) + *n*(B) − *n*(A ∩ B)", { size: 28, anchor: "middle", color: "ink" })}
        {d.eq(480, 136, "6 = 4 + 3 − 1", { size: 28, anchor: "middle", color: "gold" })}
      </g>
      {d.word([480, 600], "겹친 자리는 한 번만", { size: 28, color: "gold", op: cnt })}
    </g>
  );
};
const vennArt = { title: "두 동그라미가 겹치는 자리", dur: 11600,
  caps: [[0, "동그라미 A와 B가 겹쳐요"], [2600, "둘 다 속하면 겹친 자리 — 교집합"], [5400, "하나라도 속하면 두 동그라미 전부 — 합집합"], [8400, "겹친 자리는 한 번만 세요"]],
  draw: (t, d) => vennDraw(t, d, false, { int: 2700, uni: 5500, cnt: 8500 }) };
const vennMath = { title: "교집합 · 합집합", dur: 9800,
  caps: [[0, "동그라미 A와 B"], [2400, "둘 다 속하면 겹친 자리 — 교집합"], [5200, "하나라도 속하면 전부 — 합집합"]],
  draw: (t, d) => vennDraw(t, d, true, { int: 2500, uni: 5300, cnt: 7300 }) };

/* ══════════ 11 명제와 조건 — 열리거나 닫히거나 ══════════ */
const propDraw = (t, d, math, T) => {
  const X = [200, 480, 760], Y = 470, S = 168;
  const c1 = ease(t, 200, 800), o1 = ease(t, T.o1, T.o1 + 700, E.back), c2 = ease(t, T.l2, T.l2 + 600);
  const shake = t > T.l2 + 700 && t < T.l2 + 1700 ? Math.sin((t - T.l2) / 40) * 6 * (1 - (t - T.l2 - 700) / 1000) : 0;
  const pr = ease(t, T.prop, T.prop + 800), c3 = ease(t, T.l3, T.l3 + 600);
  const xs = [1, 3, 5, 2, 4], xi = Math.min(xs.length - 1, Math.max(0, Math.floor((t - T.l3 - 600) / 600))), xv = xs[xi], o3 = t > T.l3 + 600 && xv > 2 ? 1 : 0;
  const card = (x, txt, op, c = "ink") => <g opacity={op}>{d.plate(x - 125, 150, 250, 64)}{d.eq(x, 194, txt, { size: 28, anchor: "middle", color: c })}</g>;
  return (
    <g>
      {card(X[0], "3은 소수다", c1)}
      {P.Lock(d, [X[0], Y], S, { open: o1, op: c1, color: "pig:metal" })}
      {d.word([X[0], Y + 44], "참 — 열려요", { size: 26, color: "teal", op: o1 })}
      {card(X[1], "1은 소수다", c2)}
      <g transform={`rotate(${shake} ${X[1]} ${Y - 30})`}>{P.Lock(d, [X[1], Y], S, { open: 0, op: c2, color: "pig:metal" })}</g>
      {d.word([X[1], Y + 44], "거짓 — 닫혀요", { size: 26, color: "coral", op: ease(t, T.l2 + 800, T.l2 + 1300) })}
      <g opacity={pr}>
        {d.line([[X[0] - 110, Y + 84], [X[1] + 110, Y + 84]], { color: "gold", w: 3 })}
        {d.line([[X[0] - 110, Y + 72], [X[0] - 110, Y + 84]], { color: "gold", w: 3 })}{d.line([[X[1] + 110, Y + 72], [X[1] + 110, Y + 84]], { color: "gold", w: 3 })}
        {d.word([(X[0] + X[1]) / 2, Y + 118], "참 · 거짓이 분명 → 명제", { size: 28, color: "gold" })}
      </g>
      {card(X[2], "*x* > 2", c3, "lilac")}
      {P.Lock(d, [X[2], Y], S, { open: o3, op: c3, color: "pig:metal" })}
      <g opacity={ease(t, T.l3 + 500, T.l3 + 900)}>
        {d.eq(X[2], 110, `*x* = ${xv}`, { size: 28, anchor: "middle", color: "lilac" })}
        {d.word([X[2], Y + 44], o3 ? "참" : "거짓", { size: 26, color: o3 ? "teal" : "coral" })}
        {d.word([X[2], Y + 118], "x 에 따라 달라짐 → 조건", { size: 26, color: "lilac" })}
      </g>
    </g>
  );
};
const propArt = { title: "열리거나 닫히거나", dur: 11600,
  caps: [[0, "'3은 소수다' — 참이면 열려요"], [2800, "'1은 소수다' — 거짓이면 닫혀요"], [5400, "참·거짓이 분명히 판정되는 문장이 명제"], [8200, "'x > 2'처럼 x에 따라 달라지면 조건"]],
  draw: (t, d) => propDraw(t, d, false, { o1: 1300, l2: 2900, prop: 5500, l3: 8300 }) };
const propMath = { title: "명제와 조건", dur: 11600,
  caps: [[0, "'3은 소수다'"], [2000, "참 — 열려요"], [4000, "'1은 소수다' — 거짓, 닫혀요"], [6200, "참·거짓이 분명하면 명제"], [8400, "x에 따라 달라지면 조건"]],
  draw: (t, d) => propDraw(t, d, true, { o1: 2100, l2: 4100, prop: 6300, l3: 8500 }) };

/* ══════════ 12 역 · 이 · 대우 — 동전 뒤집기와 색 바꾸기 ══════════ */
const QD = [[260, 220], [700, 220], [260, 480], [700, 480]];
const COIN = { p: ["pig:yellow", "pig:lapis"], q: ["pig:verdi", "pig:red"] };
const contraDraw = (t, d, math, T) => {
  const coin = (c, nm, neg, flip, op = 1) => {
    const k = Math.abs(Math.cos(Math.PI * flip)), showNeg = flip > 0.5 ? !neg : neg;
    const col = COIN[nm][showNeg ? 1 : 0];
    return <g opacity={op} transform={`translate(${c[0]} ${c[1]}) scale(${Math.max(0.04, k)} 1) translate(${-c[0]} ${-c[1]})`}>
      {d.circle(c, 40, { fill: col, k: 0.7, fo: d.art ? undefined : 0.5, color: "line", w: 2.6 })}
      {d.circle(c, 30, { color: "line", w: 1.4, op: 0.5 })}
      {d.label(c, `${showNeg ? "~" : ""}*${nm}*`, { size: 30, color: "ink", halo: d.art })}
    </g>;
  };
  const box = (i, title, form, op, swap, flip, c2 = "ink") => {
    const [cx, cy] = QD[i], L = [cx - 80, cy + 6], R = [cx + 80, cy + 6];
    const sw = swap, arcY = -46 * Math.sin(Math.PI * sw);
    const pA = [lerp(L[0], R[0], sw), L[1] + arcY], pB = [lerp(R[0], L[0], sw), R[1] - arcY];
    return <g opacity={op}>
      {d.plate(cx - 190, cy - 96, 380, 190, { color: i === 3 || i === 0 ? "gold" : "line" })}
      {d.word([cx, cy - 64], title, { size: 28, color: c2 })}
      {d.arrow([cx - 30, cy + 6], [cx + 30, cy + 6], { color: "soft", w: 3, h: 13 })}
      {coin(pA, "p", false, flip)}
      {coin(pB, "q", false, flip)}
      {d.eq(cx, cy + 80, form, { size: 26, anchor: "middle", color: c2 })}
    </g>;
  };
  const o0 = ease(t, 200, 800), o1 = ease(t, T.c, T.c + 600), o2 = ease(t, T.i, T.i + 600), o3 = ease(t, T.k, T.k + 600), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {box(0, "명제", "*p* → *q*", o0, 0, 0)}
      {box(1, "역 — 앞뒤를 바꿔요", "*q* → *p*", o1, ease(t, T.c + 500, T.c + 1500), 0)}
      {box(2, "이 — 색을 바꿔요", "~*p* → ~*q*", o2, 0, ease(t, T.i + 500, T.i + 1500))}
      {box(3, "대우 — 둘 다", "~*q* → ~*p*", o3, ease(t, T.k + 500, T.k + 1500), ease(t, T.k + 1200, T.k + 2200), "gold")}
      <g opacity={fin}>
        {d.line([[QD[0][0] + 120, QD[0][1] + 96], [QD[3][0] - 120, QD[3][1] - 96]], { color: "gold", w: 5 })}
        {d.arrow([QD[0][0] + 170, QD[0][1] + 140], [QD[0][0] + 120, QD[0][1] + 96], { color: "gold", w: 5, h: 16 })}
        {d.arrow([QD[3][0] - 170, QD[3][1] - 140], [QD[3][0] - 120, QD[3][1] - 96], { color: "gold", w: 5, h: 16 })}
        {d.plate(330, 318, 300, 52, { fill: d.art ? "#1B2340" : "#FFFDF6", color: "gold" })}
        {d.word([480, 344], "참 · 거짓이 늘 같아요", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const contraArt = { title: "동전 뒤집기와 색 바꾸기", dur: 12400,
  caps: [[0, "명제 p → q, 동전 하나"], [2400, "앞뒤를 바꾸면 역 q → p"], [4800, "색을 바꾸면(부정) 이 ~p → ~q"], [7200, "둘 다 하면 대우 ~q → ~p"], [9600, "대우만 원래 명제와 운명 공동체"]],
  draw: (t, d) => contraDraw(t, d, false, { c: 2500, i: 4900, k: 7300, fin: 9700 }) };
const contraMath = { title: "역 · 이 · 대우", dur: 11600,
  caps: [[0, "명제 p → q"], [2200, "앞뒤를 바꾸면 역"], [4400, "부정하면 이"], [6600, "둘 다 하면 대우"], [8800, "대우만 운명 공동체"]],
  draw: (t, d) => contraDraw(t, d, true, { c: 2300, i: 4500, k: 6700, fin: 8900 }) };

/* ══════════ 13 충분조건 · 필요조건 — 상자 속의 소포 ══════════ */
const condDraw = (t, d, math, T) => {
  const on = ease(t, 0, 700), drop = ease(t, T.drop, T.drop + 1200, E.drop), arr = ease(t, T.arrow, T.arrow + 800), venn = ease(t, T.venn, T.venn + 900), fin = ease(t, T.fin, T.fin + 900);
  const BX = [250, 560], parcel = [BX[0] - 10, lerp(120, BX[1] - 30, drop)];
  const QC = [700, 340], PC = [664, 380];
  return (
    <g>
      {P.Box(d, BX, 250, { op: on })}
      {P.Box(d, parcel, 104, { closed: true, op: ease(t, T.drop - 300, T.drop) * (drop < 0.98 ? 1 : 1) })}
      {d.word([BX[0], 600], math ? "소포 ⊂ 상자" : "소포는 상자 안에", { size: 26, color: "soft", op: ease(t, T.drop + 1000, T.drop + 1500) })}
      <g opacity={arr}>
        {d.plate(80, 40, 380, 84)}
        {d.eq(270, 94, "소포가 있으면 → 상자가 있다", { size: 26, anchor: "middle", color: "ink" })}
      </g>
      <g opacity={venn}>
        {d.circle(QC, 190, { color: "teal", w: 4, fill: "teal", fo: 0.08 })}
        {d.circle(PC, 78, { color: "coral", w: 4, fill: "coral", fo: 0.16 })}
        {d.label([QC[0] + 120, QC[1] - 150], "Q", { size: 34, color: "teal" })}
        {d.label([PC[0], PC[1]], "P", { size: 34, color: "coral" })}
        {d.eq(QC[0], 600, "P ⊂ Q  ⟺  *p* → *q*", { size: 30, anchor: "middle", color: "ink" })}
      </g>
      <g opacity={fin}>
        {d.plate(510, 36, 420, 110)}
        {d.eq(530, 82, "*p* — 충분조건", { size: 28, color: "coral" })}
        {d.word([760, 78], "이것만 있으면 돼요", { size: 22, color: "soft", anchor: "start" })}
        {d.eq(530, 128, "*q* — 필요조건", { size: 28, color: "teal" })}
        {d.word([760, 124], "꼭 있어야 해요", { size: 22, color: "soft", anchor: "start" })}
      </g>
    </g>
  );
};
const condArt = { title: "상자 속의 소포", dur: 11200,
  caps: [[0, "소포는 상자 안에 있어요"], [2600, "소포가 있으면 → 상자가 있다"], [5200, "작은 쪽 P ⊂ 큰 쪽 Q"], [8000, "p는 충분조건, q는 필요조건"]],
  draw: (t, d) => condDraw(t, d, false, { drop: 400, arrow: 2700, venn: 5300, fin: 8100 }) };
const condMath = { title: "충분조건 · 필요조건", dur: 10400,
  caps: [[0, "소포는 상자 안에"], [2400, "작은 쪽 P ⊂ 큰 쪽 Q"], [4800, "소포가 있으면 상자가 있다 — p → q"], [7400, "p는 충분조건, q는 필요조건"]],
  draw: (t, d) => condDraw(t, d, true, { drop: 300, venn: 2500, arrow: 4900, fin: 7500 }) };

/* ══════════ 14 대우를 이용한 증명 · 귀류법 — 막힌 길은 돌아서 ══════════ */
const DT = { S: [120, 360], G: [830, 360] };
const ROUTE2 = [[120, 360], [230, 470], [400, 540], [600, 540], [760, 470], [830, 360]];
const ROUTE3 = [[120, 360], [200, 250], [330, 170], [440, 150]];
const detourDraw = (t, d, math, T) => {
  const on = ease(t, 0, 800), r2 = ease(t, T.r2, T.r2 + 2200, E.lin), r3 = ease(t, T.r3, T.r3 + 1300, E.lin), back3 = ease(t, T.r3 + 1800, T.r3 + 2500, E.lin), fin = ease(t, T.fin, T.fin + 900);
  const kidAt = t < T.r3 ? along(ROUTE2, r2) : back3 > 0 ? along([...ROUTE3].reverse(), back3) : along(ROUTE3, r3);
  const walking = (t > T.r2 && t < T.r2 + 2200) || (t > T.r3 && t < T.r3 + 1300) || (t > T.r3 + 1800 && t < T.r3 + 2500);
  const boom = fade(t, T.r3 + 1300, T.r3 + 2400, 200, 400);
  return (
    <g>
      {d.line([DT.S, DT.G], { color: "soft", w: 3, dash: "10 9", op: on })}
      {d.word([475, 330], math ? "p → q 를 곧장 보이기 어려워요" : "곧장 가는 길", { size: 24, color: "soft", op: on })}
      {[[470, 372, 46], [500, 350, 38], [446, 352, 34], [490, 380, 30]].map(([x, y, s2], i) => <g key={i}>{P.Pebble(d, [x, y], s2, { op: on, rot: i })}</g>)}
      {cross(d, [475, 290], 30, { op: on })}
      <g opacity={ease(t, T.r2, T.r2 + 500)}>
        {d.line(ROUTE2, { color: "teal", w: 4, p: r2 })}
        {d.word([500, 590], math ? "대우 ~q → ~p 를 보여도 같아요" : "뒤로 돌아 반대편에서 — 대우", { size: 26, color: "teal" })}
      </g>
      {r2 >= 1 && check(d, [DT.G[0] + 40, DT.G[1] - 110], 34, { op: ease(t, T.r2 + 2200, T.r2 + 2600) })}
      <g opacity={ease(t, T.r3, T.r3 + 400)}>
        {d.line(ROUTE3, { color: "coral", w: 4, p: r3, dash: "10 8" })}
        {d.word([560, 120], math ? "결론을 부정 → 모순 → 결론이 참" : "'이 길은 틀렸다'고 가정하면 — 모순!", { size: 24, color: "coral", anchor: "start" })}
      </g>
      <g opacity={boom}>
        {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <g key={i}>{d.line([[440 + 22 * Math.cos(a), 150 + 22 * Math.sin(a)], [440 + 44 * Math.cos(a), 150 + 44 * Math.sin(a)]], { color: "coral", w: 3.4 })}</g>; })}
        {d.word([440, 156], "!", { size: 34, color: "coral" })}
      </g>
      {math ? <g opacity={on}>{d.dot(DT.S, { r: 9, color: "ink" })}{d.label([DT.S[0], DT.S[1] + 30], "*p*", { size: 30 })}{d.dot(DT.G, { r: 9, color: "gold" })}{d.label([DT.G[0], DT.G[1] + 30], "*q*", { size: 30, color: "gold" })}</g>
        : <g>{P.House(d, [DT.G[0], DT.G[1] + 4], 90, { op: on, lit: r2 >= 1 ? 1 : 0 })}{P.Kid(d, [kidAt[0], kidAt[1] + 4], 76, { walk: walking ? (t / 600) % 1 : null, op: on, color: "pig:verdi" })}</g>}
      {math && d.dot(kidAt, { r: 8, color: "teal", op: ease(t, T.r2, T.r2 + 400) })}
      {d.word([480, 60], "막힌 길은 돌아서", { size: 34, color: "gold", op: fin })}
    </g>
  );
};
const detourArt = { title: "막힌 길은 돌아서", dur: 11600,
  caps: [[0, "집으로 곧장 가는 길이 막혔어요"], [2600, "뒤로 돌아 반대편에서 — 대우 증명"], [5600, "아니면 '이 길은 틀렸다'를 보여요 — 귀류법"], [8600, "막힌 길은 돌아서"]],
  draw: (t, d) => detourDraw(t, d, false, { r2: 2700, r3: 5700, fin: 8700 }) };
const detourMath = { title: "대우 증명 · 귀류법", dur: 11400,
  caps: [[0, "곧장 가는 길이 막혔어요"], [2600, "대우를 증명해도 같아요"], [5400, "아니면 '틀렸다'고 가정해 모순을 — 귀류법"], [8400, "막힌 길은 돌아서"]],
  draw: (t, d) => detourDraw(t, d, true, { r2: 2700, r3: 5500, fin: 8500 }) };

/* ══════════ 15 절대부등식 — 같은 울타리, 정사각형이 최대 ══════════ */
const fenceDraw = (t, d, math, T) => {
  const u = 40, O = [110, 540], a = tv(t, T.w), b = 10 - a;
  const R = [O, [O[0] + a * u, O[1]], [O[0] + a * u, O[1] - b * u], [O[0], O[1] - b * u]];
  const on = ease(t, 0, 800), fin = ease(t, T.fin, T.fin + 900);
  const seen = [[8, 16, T.b1], [6, 24, T.b2], [5, 25, T.b3]];
  const posts = [];
  for (let i = 0; i <= 40; i++) { const k = i / 40, per = 2 * (a + b), sAt = k * per; let p;
    if (sAt <= a) p = [O[0] + sAt * u, O[1]]; else if (sAt <= a + b) p = [O[0] + a * u, O[1] - (sAt - a) * u]; else if (sAt <= 2 * a + b) p = [O[0] + (2 * a + b - sAt) * u, O[1] - b * u]; else p = [O[0], O[1] - (per - sAt) * u];
    posts.push(p); }
  return (
    <g>
      <g opacity={on}>
        {math ? d.wash(R, { color: "teal", op: 1, fo: 0.14 }) : d.fillShape(R, { color: "pig:green", k: 0.28 })}
        {math ? d.line(R, { closed: true, color: "line", w: 4 }) : <>
          {d.line(R, { closed: true, color: "pig:wood", w: 7 })}
          {posts.map((p, i) => <g key={i}>{d.line([[p[0], p[1] + 6], [p[0], p[1] - 14]], { color: "pig:wood", w: 5 })}</g>)}
        </>}
        {d.label([O[0] + (a * u) / 2, O[1] + 34], `${Math.round(a * 10) / 10}`, { size: 28, color: "teal" })}
        {d.label([O[0] - 26, O[1] - (b * u) / 2], `${Math.round(b * 10) / 10}`, { size: 28, color: "coral", anchor: "end" })}
        {d.label([O[0] + (a * u) / 2, O[1] - (b * u) / 2], `${Math.round(a * b * 10) / 10}`, { size: 34, color: "gold" })}
        {d.word([O[0] + 150, 80], math ? "둘레 20" : "울타리 길이는 늘 20", { size: 26, color: "soft" })}
      </g>
      <g opacity={on}>
        {d.line([[600, 540], [930, 540]], { color: "line", w: 2.4 })}
        {seen.map(([w2, A2, tt], i) => { const g = ease(t, tt, tt + 700), h = A2 * 12 * g, x = 640 + i * 100; return <g key={i} opacity={g > 0 ? 1 : 0}>
          {d.poly([[x, 540], [x + 64, 540], [x + 64, 540 - h], [x, 540 - h]], { fill: i === 2 ? "gold" : "teal", fo: d.art ? undefined : 0.4, k: 0.55, color: i === 2 ? "gold" : "line", w: 2 })}
          {d.label([x + 32, 540 - h - 22], `${A2}`, { size: 26, color: i === 2 ? "gold" : "ink" })}
          {d.label([x + 32, 568], `${w2}×${10 - w2}`, { size: 22, color: "soft" })}
        </g>; })}
      </g>
      <g opacity={fin}>
        {d.plate(430, 36, 500, 120)}
        {d.eq(680, 92, "{*a* + *b*/2} ≥ √{*ab*}", { size: 34, anchor: "middle", color: "ink" })}
        {d.eq(680, 140, "5 = √{25} — 등호는 *a* = *b* 일 때", { size: 24, anchor: "middle", color: "gold" })}
      </g>
    </g>
  );
};
const fenceArt = { title: "같은 울타리, 정사각형이 최대", dur: 11600,
  caps: [[0, "둘레가 같은 직사각형들"], [2600, "8×2는 16, 6×4는 24"], [5400, "5×5 정사각형이 25로 가장 넓어요"], [8200, "산술평균 ≥ 기하평균 — 등호는 a = b일 때"]],
  draw: (t, d) => fenceDraw(t, d, false, { w: [[0, 8], [3000, 8], [3800, 6], [5500, 6], [6300, 5]], b1: 1200, b2: 3900, b3: 6400, fin: 8300 }) };
const fenceMath = { title: "산술평균 ≥ 기하평균", dur: 10400,
  caps: [[0, "둘레가 같은 직사각형들"], [3200, "5×5 정사각형이 가장 넓어요"], [6400, "산술평균 ≥ 기하평균, 등호는 a = b"]],
  draw: (t, d) => fenceDraw(t, d, true, { w: [[0, 8], [1300, 8], [2000, 6], [3200, 6], [4000, 5]], b1: 700, b2: 2100, b3: 4100, fin: 6500 }) };

/* ══════════ 16 일대일대응 — 한 사람에 한 자리 ══════════ */
const ooDraw = (t, d, math, T) => {
  const XL = 250, XR = 710, YS = [190, 330, 470];
  const on = ease(t, 0, 900), bad = ease(t, T.bad, T.bad + 900), good = ease(t, T.good, T.good + 1100), fin = ease(t, T.fin, T.fin + 900);
  const tB = [0, 0, 2], tG = [1, 0, 2];
  const oval = (cx) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return [cx + 120 * Math.cos(a), 330 + 210 * Math.sin(a)]; });
  return (
    <g>
      <g opacity={on}>
        {d.curve(oval(XL), { closed: true, color: "teal", w: 3.4, fill: "teal", fo: 0.06 })}
        {d.curve(oval(XR), { closed: true, color: "coral", w: 3.4, fill: "coral", fo: 0.06 })}
        {d.word([XL, 92], "정의역 — 세 사람", { size: 24, color: "teal" })}
        {d.word([XR, 92], "공역 — 세 자리", { size: 24, color: "coral" })}
        {YS.map((y, i) => <g key={i}>
          {math ? <>{d.dot([XL, y], { r: 9, color: "teal" })}{d.label([XL - 30, y], `${i + 1}`, { size: 28 })}{d.dot([XR, y], { r: 9, color: "coral" })}{d.label([XR + 30, y], "abc"[i], { size: 28 })}</>
            : <>{P.Kid(d, [XL - 20, y + 40], 82, { color: ["pig:verdi", "pig:ochre", "pig:lapis"][i] })}{P.Seat(d, [XR + 20, y + 40], 78, { label: `${i + 1}` })}</>}
        </g>)}
      </g>
      {YS.map((y, i) => { const ty = lerp(YS[tB[i]], YS[tG[i]], good), clash = good < 0.5 && i < 2; const a = [XL + (math ? 16 : 26), y], b = [XR - (math ? 16 : 30), ty];
        return <g key={i}>{carrow(d, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 24], b], { color: clash ? "coral" : "teal", w: 3, op: bad })}</g>; })}
      <g opacity={bad * (1 - good)}>
        {cross(d, [XR + 90, YS[0]], 30)}
        {d.word([XR + 90, YS[0] + 44], "겹침", { size: 22, color: "coral" })}
        {d.word([XR + 100, YS[1]], "빈자리", { size: 22, color: "soft", anchor: "start" })}
      </g>
      <g opacity={good}>{YS.map((y, i) => <g key={i}>{check(d, [XR + 96, y], 26, { op: ease(t, T.good + 900 + i * 200, T.good + 1300 + i * 200) })}</g>)}</g>
      <g opacity={fin}>
        {d.word([480, 600], "빈자리 없고 겹침 없으면 — 일대일대응", { size: 30, color: "gold" })}
      </g>
    </g>
  );
};
const ooArt = { title: "한 사람에 한 자리", dur: 11200,
  caps: [[0, "정의역의 세 사람, 공역의 세 자리"], [2600, "둘이 한 자리로 가면? — 겹침, 안 돼요"], [5400, "한 사람에 한 자리씩"], [8000, "빈자리 없고 겹침 없으면 일대일대응"]],
  draw: (t, d) => ooDraw(t, d, false, { bad: 2700, good: 5500, fin: 8100 }) };
const ooMath = { title: "일대일대응", dur: 10400,
  caps: [[0, "세 사람, 세 자리"], [2400, "둘이 한 자리로 가면 겹침 — 안 돼요"], [5000, "한 사람에 한 자리씩"], [7600, "빈자리도 겹침도 없으면 일대일대응"]],
  draw: (t, d) => ooDraw(t, d, true, { bad: 2500, good: 5100, fin: 7700 }) };

/* ══════════ 17 합성함수 — 기계 두 대를 이어 붙이기 ══════════ */
const compFDraw = (t, d, math, T) => {
  const Y = 500, JX = 330, VX = 660;
  const on = ease(t, 0, 800), o1 = ease(t, T.a, T.a + 1400), b1 = ease(t, T.a + 1600, T.a + 1900), bm = ease(t, T.b, T.b + 1300), c1 = ease(t, T.b + 1600, T.b + 1900), cm = ease(t, T.b + 1900, T.b + 2700);
  const order = ease(t, T.order, T.order + 900), combo = ease(t, T.combo, T.combo + 900);
  const arcAt = (a, b, k, h) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - h * 4 * k * (1 - k)];
  const orange = arcAt([90, Y - 4], [JX, Y - 150], o1, 80), bottle = [lerp(JX + 96, VX - 110, bm), Y - 2], can = [lerp(VX + 20, 860, cm), Y - 2];
  const tok = (p, s2, op, c) => <g opacity={op}>{d.circle([p[0], p[1] - 26], 24, { fill: c, fo: 0.3, color: c, w: 2.6 })}{d.label([p[0], p[1] - 26], s2, { size: 26, color: "ink" })}</g>;
  return (
    <g>
      <g opacity={on}>
        {d.line([[40, Y + 4], [930, Y + 4]], { color: math ? "line" : "pig:metal", w: math ? 3 : 10 })}
        {!math && d.line([[40, Y + 4], [930, Y + 4]], { color: "pig:dark", w: 2, dash: "14 12" })}
        {math ? <>
          {d.poly([[JX - 90, Y - 10], [JX + 90, Y - 10], [JX + 90, Y - 130], [JX - 90, Y - 130]], { fill: "teal", fo: 0.12, color: "teal", w: 3 })}
          {d.eq(JX, Y - 64, "*f*(*x*) = *x* + 1", { size: 26, anchor: "middle", color: "teal" })}
          {d.poly([[VX - 90, Y - 10], [VX + 90, Y - 10], [VX + 90, Y - 130], [VX - 90, Y - 130]], { fill: "coral", fo: 0.12, color: "coral", w: 3 })}
          {d.eq(VX, Y - 64, "*g*(*x*) = 2*x*", { size: 26, anchor: "middle", color: "coral" })}
        </> : <>{P.Juicer(d, [JX, Y], 160, { label: "f", spin: t / 80 })}{P.Vending(d, [VX, Y], 220)}{d.label([VX - 26, Y - 160], "*g*", { size: 40, color: "ink" })}</>}
      </g>
      {math ? <>
        {tok(o1 < 1 ? orange : [JX, Y - 150], "3", on * (1 - b1), "lilac")}
        {tok(bottle, "4", b1 * (1 - c1), "teal")}
        {tok(can, "8", c1, "coral")}
      </> : <>
        {o1 < 1 && P.Orange(d, orange, 56, { op: on })}
        {P.Bottle(d, bottle, 70, { op: b1 * (1 - c1) })}
        {P.Can(d, can, 62, { op: c1, color: "pig:red" })}
      </>}
      {d.label([orange[0], orange[1] - 76], "*x*", { size: 28, color: "lilac", op: on * (1 - o1) })}
      {d.label([bottle[0], Y - 96], "*f*(*x*)", { size: 28, color: "teal", op: b1 * (1 - c1) })}
      {d.label([can[0], Y - 96], "*g*(*f*(*x*))", { size: 28, color: "coral", op: c1 })}
      <g opacity={order}>
        {d.plate(250, 40, 460, 112)}
        {d.eq(480, 98, "*g*(*f*(‹*x*›))", { size: 44, anchor: "middle", color: "ink" })}
        {d.arrow([600, 132], [360, 132], { color: "gold", w: 3, h: 13 })}
        {d.word([720, 132], "오른쪽 f 부터", { size: 22, color: "gold", anchor: "start" })}
      </g>
      <g opacity={combo}>
        {d.line([[JX - 130, Y - 300], [VX + 120, Y - 300], [VX + 120, Y + 40], [JX - 130, Y + 40]], { closed: true, color: "gold", w: 3, dash: "12 9" })}
        {d.label([(JX + VX) / 2, Y - 324], math ? "(*g*∘*f*)(*x*) = 2(*x* + 1)" : "새 기계 *g*∘*f*", { size: 32, color: "gold" })}
      </g>
    </g>
  );
};
const compFArt = { title: "기계 두 대를 이어 붙이기", dur: 11600,
  caps: [[0, "오렌지를 착즙기 f에 넣고"], [2600, "나온 주스를 자판기 g에 넣으면"], [5400, "캔이 나와요 — 오른쪽 f부터, g(f(x))"], [8200, "기계 두 대를 이어 붙인 새 기계 g∘f"]],
  draw: (t, d) => compFDraw(t, d, false, { a: 500, b: 2700, order: 5500, combo: 8300 }) };
const compFMath = { title: "합성함수 g∘f", dur: 10000,
  caps: [[0, "x를 f에 넣고"], [2800, "나온 f(x)를 g에 넣으면 g(f(x))"], [6000, "두 기계를 이어 붙인 새 기계 g∘f"]],
  draw: (t, d) => compFDraw(t, d, true, { a: 400, b: 2900, order: 4900, combo: 6100 }) };

/* ══════════ 18 역함수 — 거울 너머의 되감기 ══════════ */
const IV = { O: [200, 560], u: 72 };
const ivp = (x, y) => [IV.O[0] + x * IV.u, IV.O[1] - y * IV.u];
const invDraw = (t, d, math, T) => {
  const ax = d.axes({ o: IV.O, u: IV.u, xr: [-0.7, 7.4], yr: [-0.7, 6.6], labels: false, p: ease(t, 0, 900) });
  const mir = ease(t, 300, 1200), fOn = ease(t, T.f, T.f + 1200), flip = ease(t, T.flip, T.flip + 1600), dem = ease(t, T.demo, T.demo + 900);
  const fPts = Array.from({ length: 25 }, (_, i) => { const x = (3.4 * i) / 24; return ivp(x, (x * x) / 2); });
  const k = lerp(1, -1, flip), r2 = Math.SQRT1_2;
  const A = ivp(3, 4.5), A2 = ivp(4.5, 3);
  return (
    <g>
      {ax.node}
      {P.Mirror(d, ivp(-0.4, -0.4), ivp(6.3, 6.3), { op: mir, w: 14 })}
      {d.label([ivp(6.3, 6.3)[0] + 18, ivp(6.3, 6.3)[1] + 8], "*y* = *x*", { size: 26, color: "lilac", anchor: "start", op: mir })}
      {d.line(fPts, { color: math ? "teal" : "pig:ochre", w: math ? 4.4 : 7, p: fOn })}
      {d.label([ivp(3.4, 5.78)[0] - 30, ivp(3.4, 5.78)[1] + 8], "*f*", { size: 32, color: "teal", anchor: "end", op: fOn })}
      {flip > 0 && <g transform={flipT(IV.O, [r2, r2], k)}>{d.line(fPts, { color: math ? "coral" : "pig:lapis", w: math ? 4.4 : 7 })}</g>}
      {d.label([ivp(5.78, 3.4)[0] + 14, ivp(5.78, 3.4)[1] + 30], "*f*^{−1}", { size: 32, color: "coral", op: clamp(flip * 2 - 1) })}
      <g opacity={dem}>
        {d.line([ivp(3, 0), A], { color: "teal", w: 2.6, dash: "6 6" })}{d.line([A, ivp(0, 4.5)], { color: "teal", w: 2.6, dash: "6 6" })}
        {d.dot(A, { r: 8, color: "teal" })}{d.dot(A2, { r: 8, color: "coral" })}
        {d.line([ivp(4.5, 0), A2], { color: "coral", w: 2.6, dash: "6 6" })}{d.line([A2, ivp(0, 3)], { color: "coral", w: 2.6, dash: "6 6" })}
        {d.label([ivp(3, 0)[0], ivp(3, 0)[1] + 28], "3", { size: 24, color: "teal" })}{d.label([ivp(0, 4.5)[0] - 22, ivp(0, 4.5)[1]], "4.5", { size: 22, color: "teal", anchor: "end" })}
        {d.label([ivp(4.5, 0)[0], ivp(4.5, 0)[1] + 28], "4.5", { size: 22, color: "coral" })}{d.label([ivp(0, 3)[0] - 22, ivp(0, 3)[1]], "3", { size: 24, color: "coral", anchor: "end" })}
        {d.plate(560, 40, 370, 110)}
        {d.eq(745, 86, "*f*(3) = 4.5", { size: 28, anchor: "middle", color: "teal" })}
        {d.eq(745, 130, "*f*^{−1}(4.5) = 3 — 되찾기", { size: 28, anchor: "middle", color: "coral" })}
      </g>
      {d.word([760, 232], math ? "x 와 y 를 맞바꾼 관계" : "출력에서 입력을 되찾는 거꾸로 함수", { size: 24, color: "gold", op: ease(t, T.demo + 1200, T.demo + 1800) })}
    </g>
  );
};
const invArt = { title: "거울 너머의 되감기", dur: 11200,
  caps: [[0, "y = x 거울을 비스듬히 세우고"], [2600, "함수 그래프를 비추면"], [5200, "거울 너머에 되감기 함수 — 역함수의 그래프"], [8000, "출력에서 입력을 되찾는 거꾸로 함수"]],
  draw: (t, d) => invDraw(t, d, false, { f: 2700, flip: 5300, demo: 8100 }) };
const invMath = { title: "역함수 — y = x 대칭", dur: 10400,
  caps: [[0, "y = x 거울"], [2400, "함수 그래프를 비추면"], [4800, "거울 너머에 되감기 — 역함수의 그래프"], [7400, "x와 y를 맞바꾼 관계"]],
  draw: (t, d) => invDraw(t, d, true, { f: 2500, flip: 4900, demo: 7500 }) };

/* ══════════ 19 유리함수 — 곱이 일정한 타일, 한없이 다가가는 선 ══════════ */
const RH = { O: [170, 545], u: 66 };
const rhp = (x, y) => [RH.O[0] + x * RH.u, RH.O[1] - y * RH.u];
const ratDraw = (t, d, math, T) => {
  const ax = d.axes({ o: RH.O, u: RH.u, xr: [-0.6, 10.6], yr: [-0.6, 7.2], labels: false, p: ease(t, 0, 900) });
  const RECTS = [[4, 1, T.r1, "teal"], [2, 2, T.r2, "lilac"], [1, 4, T.r3, "coral"]];
  const cv = ease(t, T.curve, T.curve + 1400), asy = ease(t, T.asym, T.asym + 1600), fin = ease(t, T.fin, T.fin + 900);
  const x0 = lerp(0.82, 0.58, asy), x1 = lerp(6.6, 10.4, asy);
  const curve = Array.from({ length: 60 }, (_, i) => { const x = x0 * Math.pow(x1 / x0, i / 59); return rhp(x, 4 / x); });
  return (
    <g>
      {ax.node}
      {RECTS.map(([w, h, tt, c], j) => { const g = ease(t, tt, tt + 700); const tiles = [];
        for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) { const q = [rhp(i, k), rhp(i + 1, k), rhp(i + 1, k + 1), rhp(i, k + 1)]; const o = clamp(g * w * h - (i * h + k));
          tiles.push(<g key={`${i}-${k}`} opacity={o * (1 - cv * 0.5)}>{d.art ? d.fillShape(q, { color: c === "teal" ? "pig:verdi" : c === "lilac" ? "pig:lapis" : "pig:red", k: 0.4 }) : d.wash(q, { color: c, op: 1, fo: 0.2 })}{d.line(q, { closed: true, color: c, w: 1.6, op: 0.8 })}</g>); }
        return <g key={j}>{tiles}{d.dot(rhp(w, h), { r: 8, color: "gold", op: g })}{d.label([rhp(w, h)[0] + 16, rhp(w, h)[1] - 18], `${w}×${h} = 4`, { size: 22, color: c, anchor: "start", op: g * (1 - cv * 0.6) })}</g>; })}
      {d.line(curve, { color: "gold", w: 4.4, p: cv })}
      <g opacity={asy}>
        {d.line([rhp(0, 0), rhp(10.4, 0)], { color: "teal", w: 6, op: 0.45 })}{d.line([rhp(0, 0), rhp(0, 7)], { color: "teal", w: 6, op: 0.45 })}
        {d.word([rhp(8.2, 0.9)[0], rhp(8.2, 0.9)[1]], "닿을 듯 말 듯", { size: 24, color: "teal" })}
        {d.word([rhp(1.6, 6.6)[0], rhp(1.6, 6.6)[1]], "점근선", { size: 24, color: "teal", anchor: "start" })}
      </g>
      <g opacity={fin}>
        {d.plate(560, 70, 360, 120)}
        {d.eq(740, 136, "*y* = {*k*/*x*}  ⟺  *xy* = *k*", { size: 32, anchor: "middle", color: "ink" })}
        {d.word([740, 220], "곱이 일정한 관계", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const ratArt = { title: "곱이 일정한 타일, 한없이 다가가는 선", dur: 11400,
  caps: [[0, "넓이가 같은 직사각형들 — 4×1, 2×2, 1×4"], [2800, "바깥 모서리를 이으면 곡선"], [5600, "축에 한없이 다가가되 닿지 않아요 — 점근선"], [8400, "y = k/x — 곱이 일정한 관계"]],
  draw: (t, d) => ratDraw(t, d, false, { r1: 300, r2: 1000, r3: 1700, curve: 2900, asym: 5700, fin: 8500 }) };
const ratMath = { title: "유리함수 y = k/x", dur: 10400,
  caps: [[0, "넓이 4인 직사각형 4×1"], [1800, "2×2"], [3600, "1×4"], [5400, "바깥 모서리를 이으면 곡선"], [7400, "축에 한없이 다가가되 닿지 않아요"]],
  draw: (t, d) => ratDraw(t, d, true, { r1: 300, r2: 1900, r3: 3700, curve: 5500, asym: 7500, fin: 1e9 }) };

/* ══════════ 20 무리함수 — 한 점에서 한쪽으로 뻗는 줄기 ══════════ */
const SQ = { O: [170, 470], u: 66, p: 2, q: 1 };
const sqp = (x, y) => [SQ.O[0] + x * SQ.u, SQ.O[1] - y * SQ.u];
const sqrtDraw = (t, d, math, T) => {
  const ax = d.axes({ o: SQ.O, u: SQ.u, xr: [-1, 10.6], yr: [-1.6, 4.8], labels: false, p: ease(t, 0, 900) });
  const S = sqp(SQ.p, SQ.q), st = ease(t, 300, 900, E.back), grow = ease(t, T.grow, T.grow + 3000, E.lin), dirs = ease(t, T.dirs, T.dirs + 1200), fin = ease(t, T.fin, T.fin + 900);
  const branch = (sx, sy, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const dx = (8.4 * i) / n; return sqp(SQ.p + sx * dx, SQ.q + sy * Math.sqrt(dx)); });
  const main = branch(1, 1), ghost = [[1, -1], [-1, 1], [-1, -1]];
  const LEAVES = [[3.1, 1], [4.6, -1], [6.4, 1], [8.3, -1]];
  return (
    <g>
      {ax.node}
      <g opacity={dirs * (1 - fin * 0.3)}>
        {ghost.map(([sx, sy], i) => <g key={i}>{d.line(branch(sx, sy, 30).filter((p) => p[0] > 120 && p[1] > 30 && p[1] < 610), { color: "soft", w: 3, dash: "8 7" })}</g>)}
      </g>
      {math ? d.line(main, { color: "teal", w: 4.4, p: grow }) : <>{d.line(main, { color: "pig:green", w: 10, p: grow })}{d.line(main, { color: "line", w: 1.4, p: grow, op: 0.6 })}</>}
      {!math && LEAVES.map(([x, sg], i) => { const k = (x - SQ.p) / 8.4, g = clamp((grow - Math.sqrt(k) * 0 - k) * 6); const pt = sqp(x, SQ.q + Math.sqrt(x - SQ.p)); const slope = 1 / (2 * Math.sqrt(x - SQ.p)); const a = -deg(Math.atan(slope)) - sg * 55;
        return <g key={i}>{P.Leaf(d, pt, 52 * g, { rot: a, op: g > 0.02 ? 1 : 0 })}</g>; })}
      {math ? d.dot(S, { r: 9, color: "gold", op: st }) : <g opacity={st}>{d.circle(S, 13, { fill: "pig:wood", color: "line", w: 2, k: 0.6 })}</g>}
      {d.label([S[0] - 20, S[1] + 30], "(*p*, *q*)", { size: 26, color: "gold", anchor: "end", op: st })}
      <g opacity={dirs}>
        {d.word([S[0] - 70, S[1] - 100], "방향은 넷 중 하나", { size: 24, color: "soft" })}
      </g>
      <g opacity={fin}>
        {d.plate(560, 470, 370, 110)}
        {d.eq(745, 520, "*y* = √{*a*(*x* − *p*)} + *q*", { size: 32, anchor: "middle", color: "ink" })}
        {d.word([745, 560], "시작점 + 방향 — 딱 두 가지", { size: 22, color: "gold" })}
      </g>
    </g>
  );
};
const sqrtArt = { title: "한 점에서 한쪽으로 뻗는 줄기", dur: 10800,
  caps: [[0, "시작점 (p, q) 하나"], [2400, "한쪽 방향으로만 뻗는 줄기"], [4800, "잎이 달리며 반쪽 곡선이 자라요"], [7600, "시작점과 방향 — 딱 두 가지"]],
  draw: (t, d) => sqrtDraw(t, d, false, { grow: 2500, dirs: 7700, fin: 8200 }) };
const sqrtMath = { title: "무리함수 — 시작점과 방향", dur: 9600,
  caps: [[0, "시작점 하나"], [2400, "한쪽 방향으로만 뻗는 반쪽 곡선"], [5600, "시작점과 방향 — 딱 두 가지"]],
  draw: (t, d) => sqrtDraw(t, d, true, { grow: 2500, dirs: 5700, fin: 6300 }) };

export const SCENES = {
  "h1-2-01:m": { art: divArt, math: divMath },
  "h1-2-02:l": { art: ladArt, math: ladMath },
  "h1-2-03:d": { art: distArt, math: distMath },
  "h1-2-04:c": { art: circArt, math: circMath },
  "h1-2-05:w": { art: wrArt, math: wrMath },
  "h1-2-06:s": { art: transArt, math: transMath },
  "h1-2-07:r": { art: reflArt, math: reflMath },
  "h1-2-08:b": { art: setArt, math: setMath },
  "h1-2-09:n": { art: subArt, math: subMath },
  "h1-2-10:v": { art: vennArt, math: vennMath },
  "h1-2-11:p": { art: propArt, math: propMath },
  "h1-2-12:c": { art: contraArt, math: contraMath },
  "h1-2-13:i": { art: condArt, math: condMath },
  "h1-2-14:a": { art: detourArt, math: detourMath },
  "h1-2-15:f": { art: fenceArt, math: fenceMath },
  "h1-2-16:m": { art: ooArt, math: ooMath },
  "h1-2-17:k": { art: compFArt, math: compFMath },
  "h1-2-18:i": { art: invArt, math: invMath },
  "h1-2-19:h": { art: ratArt, math: ratMath },
  "h1-2-20:v": { art: sqrtArt, math: sqrtMath },
};
