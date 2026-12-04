// ashrain.out — 중3-2 개념 장면(움직이는 그림) — 삼각비 · 원의 성질 · 통계
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp, rad } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, track } from "./parts";
import { balanceLine, lineupArt } from "./m1-2";

const angOf = (V, Pt) => (Math.atan2(-(Pt[1] - V[1]), Pt[0] - V[0]) * 180) / Math.PI;
const polarS = (c, r, a) => [c[0] + r * Math.cos(rad(a)), c[1] - r * Math.sin(rad(a))];
const arcS = (c, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => polarS(c, r, a0 + ((a1 - a0) * i) / n));
/** V 에서 A · B 사이 작은 각(도) */
const angAt = (V, A, B) => { let d = Math.abs(angOf(V, A) - angOf(V, B)) % 360; return d > 180 ? 360 - d : d; };
/** 각 표시(V 에서 A 쪽 → B 쪽, 작은 각) — 칠 · 호 · 이름 */
const angMark = (d, V, A, B, o = {}) => {
  const { r = 46, color = "gold", label, size = 26, op = 1, fo = 0.4 } = o;
  if (op <= 0.001) return null;
  let a0 = angOf(V, A), a1 = angOf(V, B);
  let dd = a1 - a0;
  while (dd > 180) dd -= 360;
  while (dd < -180) dd += 360;
  const pts = arcS(V, r, a0, a0 + dd, 14);
  return (
    <g opacity={op}>
      {d.art ? d.fillShape([V, ...pts], { color, k: 0.42 }) : d.wash([V, ...pts], { color, op: 1, fo })}
      {d.curve(pts, { color, w: 3 })}
      {label && d.label(polarS(V, r + size * 0.95, a0 + dd / 2), label, { size, color })}
    </g>
  );
};

/* ══════════ 01 삼각비 — 활시위, sine 의 고향 ══════════ */
const bowDraw = (t, d, math, T) => {
  const O = [620, 320], R = 230, h = 62;
  const A = polarS(O, R, 180 - h), B = polarS(O, R, 180 + h), M = mid(A, B);
  const draw = ease(t, 200, 1600), half = ease(t, T.half, T.half + 900), words = (i) => ease(t, T.word + i * 700, T.word + 500 + i * 700), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {d.circle(O, R, { color: "soft", w: 2, dash: "7 8", op: math ? 0.9 : fin * 0.8 })}
      {math ? <>{d.arc(O, R, 180 - h, 180 + h, { color: "line", w: 4, p: draw })}{d.line([A, B], { color: "line", w: 3, p: draw })}</>
        : P.Bow(d, O, R, 180 - h, 180 + h, { op: draw })}
      {d.word([O[0] - R - 34, O[1] - 40], math ? "호" : "활 = 호", { size: 30, color: "soft", anchor: "end", op: fade(t, 900, T.half + 400) })}
      {d.word([M[0] + 60, M[1] + 120], math ? "현" : "시위 = 현", { size: 30, color: "soft", op: fade(t, 900, T.half + 400) })}
      {d.line([M, A], { color: "gold", w: 6, p: half })}
      {d.label([M[0] - 16, (M[1] + A[1]) / 2], "반현", { size: 28, color: "gold", op: half, anchor: "end" })}
      {["jyā", "jiba", "sinus", "sine"].map((w, i) => <g key={w}>{d.word([110 + i * 2, 130 + i * 92], i ? `→ ${w}` : w, { size: [36, 30, 34, 44][i], color: i === 3 ? "gold" : "ink", anchor: "start", op: words(i) })}</g>)}
      <g opacity={fin}>
        {d.line([O, A], { color: "teal", w: 3 })}{d.line([O, M], { color: "soft", w: 2.4, dash: "6 6" })}
        {d.dot(O, { r: 7, color: "line" })}
        {angMark(d, O, M, A, { r: 54, color: "coral", label: "θ", size: 28 })}
        {d.label([(O[0] + A[0]) / 2 + 40, (O[1] + A[1]) / 2 + 6], "반지름", { size: 24, color: "teal", anchor: "start" })}
        {d.eq(620, 590, "sin θ = (반현) ÷ (반지름)", { size: 34, anchor: "middle", color: "gold" })}
      </g>
    </g>
  );
};
const bowArt = { title: "활시위 — sine의 고향", dur: 12400,
  caps: [[0, "활(호)과 시위(현)"], [3000, "인도 수학자들은 시위의 절반을 '지야'라 불렀어요"], [6000, "그 말이 라틴어 sinus, 영어 sine이 됐어요"], [9000, "호와 현 — sine의 고향"]],
  draw: (t, d) => bowDraw(t, d, false, { half: 3100, word: 6100, fin: 9100 }) };
const bowMath = { title: "sin θ = 반현 ÷ 반지름", dur: 11800,
  caps: [[0, "활이 호, 시위가 현"], [2800, "시위의 절반을 인도 수학자들은 지야라 불렀어요"], [5600, "sinus, 그리고 sine"], [8400, "sin θ = (반현) ÷ (반지름)"]],
  draw: (t, d) => bowDraw(t, d, true, { half: 2900, word: 5700, fin: 8500 }) };

/* ══════════ 02 특수한 각의 삼각비 — 종이 접어 만드는 두 삼각형 ══════════ */
const foldTri = (t, d, math, T) => {
  const S = { A: [110, 500], B: [340, 500], C: [340, 270], D: [110, 270] };
  const Q = { P: [560, 500], Q: [820, 500], R: [690, 500 - 260 * Math.sqrt(3) / 2], H: [690, 500] };
  const f1 = ease(t, T.f1, T.f1 + 1400), f2 = ease(t, T.f2, T.f2 + 1400);
  const Mc = mid(S.B, S.D), Cc = [Mc[0] + (S.C[0] - Mc[0]) * Math.cos(Math.PI * f1), Mc[1] + (S.C[1] - Mc[1]) * Math.cos(Math.PI * f1)];
  const Qc = [Q.H[0] + (Q.Q[0] - Q.H[0]) * Math.cos(Math.PI * f2), Q.Q[1]];
  const l1 = ease(t, T.f1 + 1500, T.f1 + 2300), l2 = ease(t, T.f2 + 1500, T.f2 + 2300), fin = ease(t, T.fin, T.fin + 900);
  const fill1 = math ? "sky" : "pig:lapis", fill2 = math ? "coral" : "pig:red";
  return (
    <g>
      {d.poly([S.A, S.B, S.D], { fill: fill1, fo: math ? 0.25 : undefined, k: 0.5, w: 2.6 })}
      {d.poly([S.B, Cc, S.D], { fill: fill1, fo: math ? 0.4 : undefined, k: f1 > 0.5 ? 0.66 : 0.5, w: 2.6 })}
      {d.line([S.B, S.D], { color: "soft", w: 2, dash: "6 6", op: 1 - l1 })}
      <g opacity={l1}>
        {angMark(d, S.B, S.A, S.D, { r: 40, color: "gold", label: "45°", size: 24 })}
        {angMark(d, S.D, S.A, S.B, { r: 40, color: "gold", label: "45°", size: 24 })}
        {d.label([(S.A[0] + S.B[0]) / 2, S.A[1] + 30], "1", { size: 30 })}
        {d.label([S.A[0] - 26, (S.A[1] + S.D[1]) / 2], "1", { size: 30 })}
        {d.label([(S.B[0] + S.D[0]) / 2 + 30, (S.B[1] + S.D[1]) / 2 - 10], "√{2}", { size: 32, color: "gold" })}
      </g>
      {d.poly([Q.P, Q.H, Q.R], { fill: fill2, fo: math ? 0.25 : undefined, k: 0.5, w: 2.6 })}
      {d.poly([Q.H, Qc, Q.R], { fill: fill2, fo: math ? 0.4 : undefined, k: f2 > 0.5 ? 0.66 : 0.5, w: 2.6 })}
      {d.line([Q.R, Q.H], { color: "soft", w: 2, dash: "6 6", op: 1 - l2 })}
      <g opacity={l2}>
        {angMark(d, Q.P, Q.H, Q.R, { r: 40, color: "gold", label: "60°", size: 24 })}
        {angMark(d, Q.R, Q.P, Q.H, { r: 50, color: "teal", label: "30°", size: 24 })}
        {d.right(Q.H, Q.P, Q.R, { s: 18 })}
        {d.label([(Q.P[0] + Q.H[0]) / 2, Q.P[1] + 30], "1", { size: 30 })}
        {d.label([Q.H[0] + 30, (Q.H[1] + Q.R[1]) / 2], "√{3}", { size: 32, color: "gold" })}
        {d.label([(Q.P[0] + Q.R[0]) / 2 - 26, (Q.P[1] + Q.R[1]) / 2 - 8], "2", { size: 30 })}
      </g>
      {math && <g opacity={fin}>
        {d.eq(250, 110, "sin 45° = {1/√{2}}", { size: 32, anchor: "middle", color: "gold" })}
        {d.eq(690, 110, "sin 30° = {1/2},  cos 30° = {√{3}/2}", { size: 30, anchor: "middle", color: "gold" })}
      </g>}
      {!math && d.word([480, 590], "1 : 1 : √2   ·   1 : √3 : 2", { size: 32, color: "gold", op: fin })}
    </g>
  );
};
const foldArt = { title: "종이 접어 만드는 두 삼각형", dur: 12400,
  caps: [[0, "정사각형 색종이를 반 접으면"], [3000, "45°, 45° — 두 변 1, 빗변 √2"], [6000, "정삼각형을 반 접으면"], [9000, "30°와 60° — 변 1, 높이 √3, 빗변 2"]],
  draw: (t, d) => foldTri(t, d, false, { f1: 600, f2: 6100, fin: 9500 }) };
const foldMath = { title: "45° · 30° · 60° — 접어서 생기는 비", dur: 11400,
  caps: [[0, "정사각형을 반 접으면 45°, 변 1, 빗변 √2"], [3600, "정삼각형을 반 접으면 30°·60°, 1 : √3 : 2"], [7200, "특수각의 삼각비는 여기서 나와요"]],
  draw: (t, d) => foldTri(t, d, true, { f1: 500, f2: 3700, fin: 7300 }) };

/* ══════════ 03 예각의 삼각비 — 반지름 1인 부채 ══════════ */
const unitDraw = (t, d, math, T) => {
  const O = [180, 530], R = 330;
  const x = lerp(20, 52, ease(t, T.pick, T.pick + 1600));
  const Pp = polarS(O, R, x), F = [Pp[0], O[1]];
  const on = ease(t, T.pick, T.pick + 500), s = ease(t, T.sin, T.sin + 800), c = ease(t, T.cos, T.cos + 800), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {math ? <>
        {d.arc(O, R, 0, 90, { color: "soft", w: 2.4 })}
        {d.line([O, polarS(O, R + 30, 0)], { color: "line", w: 2.4 })}{d.line([O, polarS(O, R + 30, 90)], { color: "line", w: 2.4 })}
      </> : P.Fan(d, O, R, { open: 90, dir: 45, ribs: 10, inner: 0.3 })}
      {d.label([O[0] + R / 2 - 40, O[1] + 34], "1", { size: 30, color: "ink", op: fade(t, 400, T.pick + 300) })}
      <g opacity={on}>
        {d.line([O, Pp], { color: "gold", w: 5 })}
        {d.label(polarS(O, R / 2, x + 7), "1", { size: 30, color: "gold" })}
        {angMark(d, O, polarS(O, 10, 0), Pp, { r: 58, color: "gold", label: "x", size: 30 })}
        {d.dot(Pp, { r: 8, color: "gold" })}
      </g>
      {d.line([Pp, F], { color: "coral", w: 5, p: s })}
      {d.right(F, O, Pp, { s: 18, op: s })}
      {d.label([F[0] + 18, (F[1] + Pp[1]) / 2], "sin x", { size: 30, color: "coral", anchor: "start", op: s })}
      {d.line([O, F], { color: "teal", w: 5, p: c })}
      {d.label([(O[0] + F[0]) / 2, O[1] + 34], "cos x", { size: 30, color: "teal", op: c })}
      <g opacity={fin}>
        {d.eq(740, 230, "sin *x* = {세로/1} = 세로", { size: 30, anchor: "middle", color: "coral" })}
        {d.eq(740, 330, "cos *x* = {가로/1} = 가로", { size: 30, anchor: "middle", color: "teal" })}
        {d.word([740, 420], "분모가 1 — 길이 그 자체", { size: 26, color: "gold" })}
      </g>
    </g>
  );
};
const unitArt = { title: "반지름 1인 부채", dur: 12400,
  caps: [[0, "부챗살 길이를 1로 둔 부채"], [3000, "각 x를 하나 잡으면"], [6000, "세로 길이가 sin x, 가로 길이가 cos x"], [9000, "분모가 1이라 길이 그 자체예요"]],
  draw: (t, d) => unitDraw(t, d, false, { pick: 3100, sin: 6100, cos: 6900, fin: 9100 }) };
const unitMath = { title: "반지름 1 — sin x 는 세로, cos x 는 가로", dur: 12400,
  caps: [[0, "부챗살 길이 1"], [2400, "각 x를 잡으면"], [4800, "세로 길이가 sin x"], [7200, "가로 길이가 cos x"], [9600, "분모가 1이라 길이 그 자체"]],
  draw: (t, d) => unitDraw(t, d, true, { pick: 2500, sin: 4900, cos: 7300, fin: 9700 }) };

/* ══════════ 04 삼각비의 활용 — 올려본각으로 높이 재기 ══════════ */
const sightDraw = (t, d, math, T) => {
  const A = [200, 500], B = [700, 500], th = 34, C = [B[0], B[1] - (B[0] - A[0]) * Math.tan(rad(th))];
  const look = ease(t, 300, 1500), dist = ease(t, T.d, T.d + 1000), hh = ease(t, T.h, T.h + 1000), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {d.line([[80, A[1] + 2], [880, A[1] + 2]], { color: "soft", w: 3 })}
      {!math && <>{P.Tree(d, B, 380)}{P.Kid(d, [A[0] - 52, A[1]], 150, { color: "pig:verdi" })}</>}
      {!math && <g>{d.line([A, [A[0], A[1] - 4]], { color: "line", w: 3 })}{d.circle(A, 12, { fill: "pig:ochre", color: "line", w: 2, k: 0.6 })}</g>}
      {d.line([A, lerp2(A, C, look)], { color: "gold", w: 3, dash: "10 8" })}
      {angMark(d, A, B, C, { r: 70, color: "gold", label: "θ", size: 30, op: look })}
      {math && <>{d.line([A, B], { color: "line", w: 3 })}{d.line([B, C], { color: "line", w: 3 })}{d.right(B, A, C, { s: 18 })}</>}
      <g opacity={dist}>
        {d.line([[A[0], A[1] + 40], [B[0], B[1] + 40]], { color: "teal", w: 3 })}
        {d.line([[A[0], A[1] + 30], [A[0], A[1] + 50]], { color: "teal", w: 3 })}{d.line([[B[0], B[1] + 30], [B[0], B[1] + 50]], { color: "teal", w: 3 })}
        {d.label([(A[0] + B[0]) / 2, A[1] + 72], "d", { size: 34, color: "teal" })}
      </g>
      <g opacity={hh}>
        {d.line([[B[0] + 40, B[1]], [C[0] + 40, C[1]]], { color: "coral", w: 3 })}
        {d.label([B[0] + 70, (B[1] + C[1]) / 2], "h", { size: 34, color: "coral" })}
      </g>
      {d.eq(330, 110, "*h* = *d* × tan θ", { size: 46, anchor: "middle", color: "gold", op: hh })}
      {d.word([330, 170], "각 하나 + 거리 하나 = 높이", { size: 30, color: "soft", op: fin })}
    </g>
  );
};
const sightArt = { title: "올려본각 — 각도로 높이를 재다", dur: 12200,
  caps: [[0, "나무 꼭대기를 올려본각 θ"], [3000, "나무까지의 거리 d를 재면"], [6000, "높이 h = d × tanθ"], [9000, "각 하나 + 거리 하나 = 높이 완성"]],
  draw: (t, d) => sightDraw(t, d, false, { d: 3100, h: 6100, fin: 9100 }) };
const sightMath = { title: "h = d·tan θ", dur: 9800,
  caps: [[0, "나무 꼭대기를 올려본각 θ"], [3000, "나무까지의 거리 d"], [6000, "높이 h = d·tanθ — 각 하나 + 거리 하나"]],
  draw: (t, d) => sightDraw(t, d, true, { d: 3100, h: 6100, fin: 6600 }) };

/* ══════════ 05 삼각비의 활용 — 가위 날 사이의 삼각형 ══════════ */
const scissorDraw = (t, d, math, T) => {
  const O = [300, 440], a = 380, b = 300;
  const th = lerp(8, 48, ease(t, T.open, T.open + 1500));
  const A = polarS(O, a, 0), B = polarS(O, b, th), H = [B[0], O[1]];
  const tri = ease(t, T.tri, T.tri + 900), hgt = ease(t, T.h, T.h + 900), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {d.wash([O, A, B], { color: "gold", op: tri, fo: 0.3 })}
      {math ? <>{d.line([O, A], { color: "line", w: 4 })}{d.line([O, B], { color: "line", w: 4 })}</>
        : <>{P.ScissorBlade(d, O, a, 0)}{P.ScissorBlade(d, O, b, th, { color: "pig:metal" })}</>}
      {d.line([A, B], { color: "gold", w: 3.4, p: tri })}
      {d.label([(O[0] + A[0]) / 2, O[1] + 34], "a", { size: 32, color: "ink" })}
      {d.label(polarS(O, b / 2, th + 10), "b", { size: 32, color: "ink" })}
      {angMark(d, O, A, B, { r: 64, color: "coral", label: "θ", size: 30, op: ease(t, T.open, T.open + 600) })}
      <g opacity={hgt}>
        {d.line([B, H], { color: "teal", w: 3, dash: "8 6" })}
        {d.right(H, O, B, { s: 16 })}
        {d.label([H[0] + 18, (B[1] + H[1]) / 2], "b·sin θ", { size: 28, color: "teal", anchor: "start" })}
      </g>
      {d.eq(480, 110, "넓이 = {1/2} · *a* · *b* · sin θ", { size: 42, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const scissorArt = { title: "가위 날 사이의 삼각형", dur: 12000,
  caps: [[0, "가위 두 날 — 길이 a, b"], [3000, "날을 벌린 각 θ"], [5800, "날 끝 사이에 생기는 삼각형"], [8600, "넓이 = ½ · a · b · sinθ"]],
  draw: (t, d) => scissorDraw(t, d, false, { open: 3100, tri: 5900, h: 7400, fin: 8700 }) };
const scissorMath = { title: "넓이 = ½ab·sin θ", dur: 11600,
  caps: [[0, "두 날 a, b와 벌린 각 θ"], [2800, "날 끝을 이으면 삼각형"], [5600, "높이는 b·sinθ"], [8400, "넓이 = ½ab·sinθ"]],
  draw: (t, d) => scissorDraw(t, d, true, { open: 400, tri: 2900, h: 5700, fin: 8500 }) };

/* ══════════ 06 원의 현 — 깨진 접시 복원 ══════════ */
const plateDraw = (t, d, math, T) => {
  const O = [480, 330], R = 230;
  const frag = [...arcS(O, R, 196, 334, 30), ...[[0.58, 330], [0.7, 300], [0.5, 270], [0.66, 245], [0.52, 215], [0.62, 200]].map(([k, a]) => polarS(O, R * k, a))];
  const ch = [[208, 258], [282, 326]].map(([a0, a1]) => [polarS(O, R, a0), polarS(O, R, a1)]);
  const c1 = ease(t, T.ch, T.ch + 800), c2 = ease(t, T.ch + 700, T.ch + 1500);
  const bis = ease(t, T.bis, T.bis + 1600), hit = ease(t, T.bis + 1500, T.bis + 2100), full = ease(t, T.fin, T.fin + 1300);
  const bisLine = ([p, q]) => { const m = mid(p, q), v = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(v[0], v[1]), n = [-v[1] / L, v[0] / L]; const toO = (O[0] - m[0]) * n[0] + (O[1] - m[1]) * n[1]; const e = [m[0] + n[0] * (toO + 90 * Math.sign(toO)), m[1] + n[1] * (toO + 90 * Math.sign(toO))]; return [m, e]; };
  return (
    <g>
      {d.circle(O, R, { color: "gold", w: 3, dash: full < 1 ? "8 8" : undefined, op: full })}
      {full > 0 && (d.art ? d.fillShape(arcS(O, R, 0, 360, 48), { color: "pig:white", k: 0.3 * full }) : d.wash(arcS(O, R, 0, 360, 48), { color: "gold", op: full, fo: 0.1 }))}
      {d.art ? d.poly(frag, { fill: "pig:white", k: 0.5, w: 2.4 }) : d.poly(frag, { fill: "sky", fo: 0.25, w: 2.6 })}
      {d.curve(arcS(O, R * 0.86, 200, 330, 24), { color: d.art ? "pig:lapis" : "sky", w: 2, op: 0.7 })}
      {[c1, c2].map((p, i) => <g key={i}>{d.line(ch[i], { color: i ? "teal" : "coral", w: 3.4, p })}</g>)}
      {ch.map((c, i) => { const [m, e] = bisLine(c); return <g key={i}>{d.line([m, e], { color: i ? "teal" : "coral", w: 2.6, dash: "9 7", p: bis })}{d.right(m, c[1], e, { s: 14, op: bis })}</g>; })}
      {d.dot(O, { r: 10, color: "gold", op: hit })}
      {d.label([O[0] + 30, O[1] - 26], math ? "중심 O" : "중심", { size: 28, color: "gold", op: hit, anchor: "start" })}
      {d.word([480, 600], math ? "현의 수직이등분선은 중심을 지난다" : "중심을 찾으면 원래 접시", { size: 30, color: "gold", op: full })}
    </g>
  );
};
const plateArt = { title: "깨진 접시 — 현 두 개로 복원", dur: 12400,
  caps: [[0, "깨진 접시 조각 — 원래 크기는?"], [3000, "테두리에 현 두 개를 긋고"], [5800, "각 현의 수직이등분선을 그으면 한 점에서 만나요"], [8800, "중심을 찾았으니 접시가 복원돼요"]],
  draw: (t, d) => plateDraw(t, d, false, { ch: 3100, bis: 5900, fin: 8900 }) };
const plateMath = { title: "두 현의 수직이등분선 → 중심", dur: 11800,
  caps: [[0, "깨진 접시 조각"], [2800, "테두리에 현 두 개"], [5600, "현의 수직이등분선은 중심을 지나요"], [8400, "두 선의 교점이 중심 — 접시 복원"]],
  draw: (t, d) => plateDraw(t, d, true, { ch: 2900, bis: 5700, fin: 8500 }) };

/* ══════════ 07 원의 접선 — 바퀴가 땅에 닿는 한 점 ══════════ */
const wheelTan = (t, d, math) => {
  const R = 170, gy = 500;
  const roll = ease(t, 0, 2600, E.out), cx = lerp(-60, 420, roll);
  const C = [cx, gy - R], T0 = [cx, gy];
  const tp = ease(t, 3100, 3800), sp = ease(t, 6100, 6900), fin = ease(t, 9100, 9900);
  return (
    <g>
      {d.line([[60, gy], [900, gy]], { color: math ? "line" : "soft", w: math ? 3 : 4 })}
      {math ? <>{d.circle(C, R, { color: "line", w: 3.4 })}{d.dot(C, { r: 6, color: "line" })}{d.label([C[0] - 24, C[1] - 16], "O", { size: 28 })}</>
        : P.Wheel(d, C, R, { spin: (-(cx + 60) / R) * (180 / Math.PI) })}
      <g opacity={tp}>
        {d.dot(T0, { r: 10, color: "coral" })}
        {d.label([T0[0] + 26, T0[1] + 30], math ? "T (접점)" : "접점", { size: 28, color: "coral", anchor: "start" })}
        {d.line([[T0[0] + 180, gy], [880, gy]], { color: "teal", w: 5 })}
        {d.word([760, gy + 34], "접선", { size: 28, color: "teal" })}
      </g>
      <g opacity={sp}>
        {d.line([C, T0], { color: "gold", w: 5 })}
        {d.right(T0, [T0[0] + 50, gy], C, { s: 22, color: "gold" })}
      </g>
      {d.eq(660, 180, "접선 ⊥ 반지름", { size: 44, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const wheelArt = { title: "바퀴가 땅에 닿는 한 점", dur: 12000,
  caps: [[0, "바퀴는 땅에 한 점으로만 닿아요"], [3000, "그 점이 접점, 땅이 접선"], [6000, "접점에서 바퀴살(반지름)은 땅과 수직"], [9000, "접선 ⊥ 반지름"]],
  draw: (t, d) => wheelTan(t, d, false) };
const wheelMath = { title: "접선 ⊥ 반지름", dur: 12000,
  caps: [[0, "바퀴는 땅에 한 점으로 닿아요"], [3000, "그 점이 접점, 땅이 접선"], [6000, "접점에서 반지름은 땅과 수직"], [9000, "접선 ⊥ 반지름"]],
  draw: (t, d) => wheelTan(t, d, true) };

/* ══════════ 08 원의 접선 — 삼각형 틀 안에 꼭 맞는 동전 ══════════ */
const INC = (() => {
  const A = [470, 110], B = [180, 520], C = [800, 520];
  const a = Math.hypot(C[0] - B[0], C[1] - B[1]), b = Math.hypot(A[0] - C[0], A[1] - C[1]), c = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const I = [(a * A[0] + b * B[0] + c * C[0]) / (a + b + c), (a * A[1] + b * B[1] + c * C[1]) / (a + b + c)];
  const s = (a + b + c) / 2, r = Math.sqrt(((s - a) * (s - b) * (s - c)) / s);
  const foot = (P1, P2) => { const v = [P2[0] - P1[0], P2[1] - P1[1]], L2 = v[0] * v[0] + v[1] * v[1], k = ((I[0] - P1[0]) * v[0] + (I[1] - P1[1]) * v[1]) / L2; return [P1[0] + v[0] * k, P1[1] + v[1] * k]; };
  return { A, B, C, I, r, D: foot(A, B), E: foot(B, C), F: foot(C, A) };
})();
const coinDraw = (t, d, math, T) => {
  const { A, B, C, I, r, D, E: Ee, F } = INC;
  const drop = ease(t, 300, 2200, E.drop || E.out);
  const at = [I[0], lerp(-120, I[1], drop)];
  const touch = ease(t, T.touch, T.touch + 900), eq = ease(t, T.eq, T.eq + 900), xyz = ease(t, T.xyz, T.xyz + 900);
  const seg = (p, q, color, op, lab, off) => (
    <g opacity={op}>
      {d.line([p, q], { color, w: 6 })}
      {lab && d.label([(p[0] + q[0]) / 2 + off[0], (p[1] + q[1]) / 2 + off[1]], lab, { size: 30, color })}
    </g>
  );
  return (
    <g>
      {d.poly([A, B, C], { fill: math ? undefined : undefined, color: math ? "line" : "pig:wood", w: math ? 3.4 : 12 })}
      {math ? d.circle(at, r, { fill: "gold", fo: 0.2, color: "gold", w: 3 }) : P.Coin(d, at, r * 2)}
      {[D, Ee, F].map((p, i) => <g key={i}>{d.dot(p, { r: 8, color: "coral", op: touch })}</g>)}
      {seg(A, D, "coral", eq, "x", [-26, -4])}{seg(A, F, "coral", eq, "x", [26, -4])}
      {seg(B, D, "teal", xyz, "y", [-28, 0])}{seg(B, Ee, "teal", xyz, "y", [0, 30])}
      {seg(C, Ee, "gold", xyz, "z", [0, 30])}{seg(C, F, "gold", xyz, "z", [28, 0])}
      {math && <>{d.label([A[0], A[1] - 26], "A", { size: 30 })}{d.label([B[0] - 24, B[1] + 18], "B", { size: 30 })}{d.label([C[0] + 24, C[1] + 18], "C", { size: 30 })}</>}
      {d.word([480, 600], "세 변에 모두 닿는 원 — 내접원", { size: 28, color: "gold", op: touch * (1 - xyz) })}
      {d.eq(820, 200, "*a* = *y* + *z*", { size: 30, anchor: "middle", op: ease(t, T.xyz + 700, T.xyz + 1300) })}
      {d.eq(820, 250, "*b* = *z* + *x*", { size: 30, anchor: "middle", op: ease(t, T.xyz + 900, T.xyz + 1500) })}
      {d.eq(820, 300, "*c* = *x* + *y*", { size: 30, anchor: "middle", op: ease(t, T.xyz + 1100, T.xyz + 1700) })}
    </g>
  );
};
const coinArt = { title: "삼각형 틀 안에 꼭 맞는 동전", dur: 12600,
  caps: [[0, "삼각형 틀 안에 동전을 떨어뜨리면"], [3000, "세 변에 모두 닿아요 — 내접원"], [6000, "한 꼭짓점에서 접점까지 두 길이는 같아요"], [9000, "x, y, z로 표시하고 변의 길이로 추적"]],
  draw: (t, d) => coinDraw(t, d, false, { touch: 3100, eq: 6100, xyz: 9100 }) };
const coinMath = { title: "내접원 — 접선의 길이는 같다", dur: 12200,
  caps: [[0, "삼각형 틀 안의 동전"], [2800, "세 변에 모두 닿아요 — 내접원"], [5600, "A에서 두 접점까지 길이는 같아요"], [8400, "x, y, z로 변의 길이를 추적"]],
  draw: (t, d) => coinDraw(t, d, true, { touch: 2900, eq: 5700, xyz: 8500 }) };

/* ══════════ 09 원주각 — 원형 극장 ══════════ */
const theaterDraw = (t, d, math, T) => {
  const O = [480, 320], R = 230;
  const A = polarS(O, R, 215), B = polarS(O, R, 325);
  const pa = track(t, [[0, [125, 0]], [T.move, [125, 0]], [T.move + 1600, [62, 0]], [T.move + 2400, [62, 0]], [T.move + 4000, [160, 0]]])[0];
  const Pp = polarS(O, R, pa);
  const view = ease(t, T.view, T.view + 900), fin = ease(t, T.fin, T.fin + 900);
  const ang = angAt(Pp, A, B);
  return (
    <g>
      {math ? d.circle(O, R, { color: "line", w: 3 }) : <>{d.circle(O, R, { fill: "pig:wood", k: 0.25, color: "pig:wood", w: 10 })}{d.circle(O, R - 14, { color: "line", w: 1.4, op: 0.5 })}</>}
      {d.arc(O, R, 215, 325, { color: math ? "coral" : "pig:red", w: math ? 6 : 14 })}
      {!math && d.fillShape([...arcS(O, R - 8, 215, 325, 16), ...arcS(O, R - 70, 325, 215, 16)], { color: "pig:red", k: 0.42 })}
      {d.word([O[0], O[1] + R - 34], "무대", { size: 28, color: math ? "coral" : "ink" })}
      <g opacity={view}>
        {d.line([Pp, A], { color: "gold", w: 2.6, dash: "8 6" })}{d.line([Pp, B], { color: "gold", w: 2.6, dash: "8 6" })}
        {angMark(d, Pp, A, B, { r: 50, color: "gold", label: math ? `${Math.round(ang)}°` : "", size: 26 })}
      </g>
      {math ? d.dot(Pp, { r: 9, color: "ink" }) : P.Kid(d, [Pp[0], Pp[1] + 46], 96, { color: "pig:verdi" })}
      {math && <>{d.label([A[0] - 24, A[1] + 14], "A", { size: 28 })}{d.label([B[0] + 24, B[1] + 14], "B", { size: 28 })}{d.label(polarS(O, R + 32, pa), "P", { size: 28 })}</>}
      {d.word([800, 110], math ? "∠APB 는 늘 같다" : "어디서 봐도 같은 시야각", { size: 28, color: "gold", op: ease(t, T.move + 1700, T.move + 2300) })}
      {d.eq(480, 600, "같은 호에 대한 원주각은 모두 같다", { size: 32, anchor: "middle", color: "gold", op: fin })}
    </g>
  );
};
const theaterArt = { title: "원형 극장 — 어디서든 같은 시야각", dur: 12400,
  caps: [[0, "둥근 극장, 무대는 같은 호"], [3000, "어느 자리에서 봐도"], [5800, "무대를 바라보는 시야각은 똑같아요"], [8600, "같은 호에 대한 원주각은 모두 같다"]],
  draw: (t, d) => theaterDraw(t, d, false, { view: 3100, move: 3800, fin: 8700 }) };
const theaterMath = { title: "같은 호에 대한 원주각은 같다", dur: 12200,
  caps: [[0, "둥근 극장, 무대는 같은 호"], [2800, "이 자리에서 보는 시야각"], [5600, "저 자리에서 봐도 똑같아요"], [8400, "같은 호에 대한 원주각은 같다"]],
  draw: (t, d) => theaterDraw(t, d, true, { view: 2900, move: 5600, fin: 8500 }) };

/* ══════════ 10 원에 내접하는 사각형 — 둥근 식탁 ══════════ */
const tableDraw = (t, d, math, T) => {
  const O = [400, 320], R = 220;
  const aD = lerp(20, 60, ease(t, T.move, T.move + 1800)) - 40 * ease(t, T.move + 2000, T.move + 3600);
  const AG = [110, 210, 300, aD];
  const pts = AG.map((a) => polarS(O, R, a));
  const [A, B, C, D] = pts;
  const q = ease(t, T.quad, T.quad + 1200), op = ease(t, T.opp, T.opp + 900), fin = ease(t, T.fin, T.fin + 900);
  const angA = Math.round(angAt(A, D, B)), angC = 180 - angA;   // 대각의 합은 정확히 180° — 반올림한 A 에 맞춰 C 를 적는다
  return (
    <g>
      {math ? d.circle(O, R, { color: "line", w: 3 }) : <>{d.circle(O, R - 30, { fill: "pig:wood", k: 0.4, color: "line", w: 2.6 })}{d.circle(O, R - 46, { color: "line", w: 1.2, op: 0.5 })}</>}
      {!math && pts.map((p, i) => <g key={i}>{d.circle(p, 26, { fill: ["pig:lapis", "pig:verdi", "pig:red", "pig:ochre"][i], k: 0.5, color: "line", w: 2.2 })}</g>)}
      {d.line([A, B, C, D, A], { color: "gold", w: 3.4, p: q })}
      {angMark(d, A, D, B, { r: 46, color: "coral", label: math ? `${angA}°` : "", size: 24, op: op })}
      {angMark(d, C, B, D, { r: 46, color: "teal", label: math ? `${angC}°` : "", size: 24, op: op })}
      {math && pts.map((p, i) => <g key={i}>{d.dot(p, { r: 7, color: "ink" })}{d.label(polarS(O, R + 30, AG[i]), "ABCD"[i], { size: 28 })}</g>)}
      <g opacity={fin}>
        {d.eq(780, 280, `${angA}° + ${angC}°`, { size: 36, anchor: "middle" })}
        {d.eq(780, 340, "= 180°", { size: 44, anchor: "middle", color: "gold" })}
        {d.word([780, 410], "마주 보는 두 각", { size: 28, color: "soft" })}
      </g>
    </g>
  );
};
const tableArt = { title: "둥근 식탁의 마주 보는 두 자리", dur: 13000,
  caps: [[0, "원탁에 네 사람이 둘러앉아요"], [3000, "네 사람을 이으면 원에 내접하는 사각형"], [6000, "마주 보는 두 자리의 각을 더하면"], [9000, "언제나 180°"]],
  draw: (t, d) => tableDraw(t, d, false, { quad: 3100, opp: 6100, fin: 9100, move: 9300 }) };
const tableMath = { title: "원에 내접하는 사각형 — 대각의 합 180°", dur: 12800,
  caps: [[0, "원탁에 네 사람"], [2800, "이으면 원에 내접하는 사각형"], [5600, "마주 보는 두 자리의 각"], [8400, "더하면 언제나 180°"]],
  draw: (t, d) => tableDraw(t, d, true, { quad: 2900, opp: 5700, fin: 8500, move: 8700 }) };

/* ══════════ 11 접선과 현이 이루는 각 — 쿠션에 튕기는 공 ══════════ */
const cushionDraw = (t, d, math, T) => {
  const O = [480, 290], R = 210, Tt = polarS(O, R, 270), Pp = polarS(O, R, 30), Q = polarS(O, R, 145);
  const gy = Tt[1];
  const run = ease(t, 300, 2600, E.in), bounce = ease(t, T.bounce, T.bounce + 1600, E.out);
  const out = [Tt[0] - (Pp[0] - Tt[0]) * 0.9, Tt[1] - (Pp[1] - Tt[1]) * 0.9];
  const ball = bounce > 0 ? lerp2(Tt, out, bounce) : lerp2(Pp, Tt, run);
  const th = ease(t, T.th, T.th + 900), ins = ease(t, T.ins, T.ins + 900);
  return (
    <g>
      {d.circle(O, R, { color: math ? "line" : "soft", w: math ? 3 : 2.4, dash: math ? undefined : "8 7" })}
      {math ? d.line([[120, gy], [860, gy]], { color: "teal", w: 4 }) : d.poly([[110, gy], [870, gy], [870, gy + 26], [110, gy + 26]], { fill: "pig:verdi", w: 2.4 })}
      {d.word([800, gy + 50], math ? "접선" : "쿠션 = 접선", { size: 26, color: "teal" })}
      {d.line([Pp, Tt], { color: "gold", w: 3.4 })}
      {math ? d.dot(ball, { r: 12, color: "coral" }) : P.Ball(d, [ball[0], ball[1] - 12], 26, { color: "pig:white" })}
      {angMark(d, Tt, [Tt[0] + 100, gy], Pp, { r: 64, color: "coral", label: "θ", size: 30, op: th })}
      <g opacity={ins}>
        {d.line([Q, Tt], { color: "lilac", w: 2.6 })}{d.line([Q, Pp], { color: "lilac", w: 2.6 })}
        {angMark(d, Q, Tt, Pp, { r: 52, color: "coral", label: "θ", size: 30 })}
        {d.arc(O, R + 10, 270, 390, { color: "coral", w: 5 })}
      </g>
      {math && <>{d.label([Tt[0] - 10, gy + 34], "T", { size: 28 })}{d.label(polarS(O, R + 30, 30), "P", { size: 28 })}{d.label(polarS(O, R + 30, 145), "Q", { size: 28 })}</>}
      {d.eq(480, 610, math ? "접선-현 각 = 원주각" : "접선과 현의 각 = 그 호의 원주각", { size: 32, anchor: "middle", color: "gold", op: ease(t, T.ins + 900, T.ins + 1600) })}
    </g>
  );
};
const cushionArt = { title: "쿠션에 튕기는 공", dur: 12400,
  caps: [[0, "쿠션(접선)을 향해 공이 현을 따라 다가와"], [3000, "접점에서 튕겨 나가요"], [6000, "접선과 현이 이루는 각 θ는"], [9000, "그 현이 잘라낸 호의 원주각과 같아요"]],
  draw: (t, d) => cushionDraw(t, d, false, { bounce: 3100, th: 6100, ins: 9100 }) };
const cushionMath = { title: "접선과 현이 이루는 각 = 원주각", dur: 12000,
  caps: [[0, "쿠션이 접선, 접점에서 공이 튕겨요"], [2800, "접선과 현이 이루는 각 θ"], [5600, "그 현이 잘라낸 호의 원주각도 θ"], [8400, "접선-현 각 = 원주각"]],
  draw: (t, d) => cushionDraw(t, d, true, { bounce: 2700, th: 2900, ins: 5700 }) };

/* ══════════ 12 대푯값 — 키 순서로 줄 서기(중3) ══════════ */
const lineup3 = {
  ...lineupArt,
  caps: [[0, "키가 제각각인 다섯 명"], [2600, "키 순서로 줄을 세우면"], [5000, "가운데가 중앙값"], [7400, "가장 많은 키가 최빈값"], [9800, "균형점이 평균 — 셋의 쓰임이 달라요"]],
};
const lineup3Math = {
  title: "중앙값 · 최빈값 · 평균 — 극단값이 있으면",
  dur: 13600,
  caps: [[0, "145, 150, 150, 160, 175"], [2600, "가운데 값 — 중앙값"], [5000, "가장 많은 값 — 최빈값"], [7400, "균형점 — 평균"], [9800, "극단값이 있으면 셋이 갈려요"]],
  draw(t, d) {
    const xOf = (v) => 120 + (v - 140) * 9.4;
    const ext = ease(t, 9900, 11200), last = lerp(175, 235, ext);
    const vals = [145, 150, 150, 160, last];
    const mean = vals.reduce((s, v) => s + v, 0) / 5;
    const med = ease(t, 2700, 3400), mode = ease(t, 5100, 5800), bal = ease(t, 7500, 8200);
    const f = bal > 0 ? lerp(170, mean, ease(t, 7500, 9000)) : mean;
    return (
      <g>
        {d.eq(480, 110, `145,  150,  150,  160,  ${Math.round(last)}`, { size: 40, anchor: "middle" })}
        {(() => {
          const y = 400, tq = vals.reduce((s, v) => s + (v - f), 0), tilt = clamp(tq * 0.25, -9, 9), piv = [xOf(f), y];
          const seen = {};
          return (
            <g opacity={ease(t, 500, 1300)}>
              <g transform={`rotate(${tilt} ${piv[0]} ${piv[1]})`}>
                {d.line([[xOf(140), y], [xOf(240), y]], { color: "line", w: 4 })}
                {[140, 160, 180, 200, 220, 240].map((v) => <g key={v}>{d.line([[xOf(v), y - 8], [xOf(v), y + 8]], { color: "line", w: 2.4 })}{d.label([xOf(v), y + 30], `${v}`, { size: 22, color: "soft", weight: 500, halo: false })}</g>)}
                {vals.map((v, i) => { seen[Math.round(v)] = (seen[Math.round(v)] || 0) + 1; return <g key={i}>{d.dot([xOf(v), y - 14 - (seen[Math.round(v)] - 1) * 27], { r: 12, color: i === 4 && ext > 0 ? "coral" : "teal" })}</g>; })}
              </g>
              {d.poly([piv, [piv[0] + 22, piv[1] + 40], [piv[0] - 22, piv[1] + 40]], { fill: "pig:metal", fo: 0.6, w: 2.4 })}
            </g>
          );
        })()}
        <g opacity={med}>{d.poly([[xOf(150), 478], [xOf(150) - 12, 500], [xOf(150) + 12, 500]], { fill: "gold", fo: 1, color: "gold", w: 2 })}{d.word([xOf(150), 528], "중앙값 150", { size: 26, color: "gold" })}</g>
        {d.word([xOf(150), 300], "최빈값 150", { size: 26, color: "teal", op: mode })}
        {d.word([xOf(mean), 580], `평균 ${Math.round(mean)}`, { size: 28, color: "coral", op: ease(t, 8800, 9400) })}
        {d.word([760, 200], "극단값 하나에 평균만 끌려가요", { size: 28, color: "coral", op: ease(t, 11000, 11700) })}
      </g>
    );
  },
};

/* ══════════ 13 산포도 — 같은 평균, 다른 흩어짐 ══════════ */
const HITS = { L: [[14, -10], [-12, 8], [6, 16], [-16, -6], [8, -8]], R: [[70, -40], [-80, 30], [30, 82], [-60, -78], [40, 6]] };
const targetDraw = (t, d, math, T) => {
  const CL = [260, 320], CR = [700, 320], Rr = 150;
  const shot = (k, i) => ease(t, 400 + i * 420 + (k ? 210 : 0), 700 + i * 420 + (k ? 210 : 0), E.out);
  const mean = ease(t, T.mean, T.mean + 900), dev = ease(t, T.dev, T.dev + 900), fin = ease(t, T.fin, T.fin + 900);
  return (
    <g>
      {[[CL, HITS.L], [CR, HITS.R]].map(([C, H], k) => (
        <g key={k}>
          {math ? <>{[1, 0.66, 0.33].map((s, i) => <g key={i}>{d.circle(C, Rr * s, { color: "soft", w: 2 })}</g>)}</> : P.Target(d, C, Rr)}
          {H.map(([dx, dy], i) => { const p = [C[0] + dx, C[1] + dy], v = shot(k, i); return <g key={i}>
            {d.line([p, [C[0] + dx, C[1] + dy]], { color: "coral", w: 2, dash: "5 5", op: dev })}
            {d.line([C, p], { color: k ? "coral" : "teal", w: 2, dash: "5 5", op: dev })}
            {d.dot(p, { r: 8, color: "ink", op: v, ring: d.art ? "gold" : undefined })}
          </g>; })}
          <g opacity={mean}>{d.line([[C[0] - 16, C[1]], [C[0] + 16, C[1]]], { color: "gold", w: 4 })}{d.line([[C[0], C[1] - 16], [C[0], C[1] + 16]], { color: "gold", w: 4 })}</g>
          {d.word([C[0], C[1] + Rr + 40], k ? "들쭉날쭉" : "촘촘", { size: 30, color: k ? "coral" : "teal", op: dev })}
        </g>
      ))}
      {d.word([480, 90], "평균 위치는 둘 다 한가운데", { size: 30, color: "gold", op: mean * (1 - fin) })}
      {d.word([480, 90], math ? "평균은 같아도 흩어짐(표준편차)이 다르다" : "흩어짐(표준편차)이 실력을 가른다", { size: 30, color: "gold", op: fin })}
    </g>
  );
};
const targetArt = { title: "과녁 — 같은 평균, 다른 산포", dur: 12000,
  caps: [[0, "두 궁수가 다섯 발씩"], [3000, "둘 다 평균 위치는 한가운데"], [5800, "왼쪽은 촘촘, 오른쪽은 들쭉날쭉"], [8600, "흩어짐(표준편차)이 실력을 가른다"]],
  draw: (t, d) => targetDraw(t, d, false, { mean: 3100, dev: 5900, fin: 8700 }) };
const targetMath = { title: "평균이 같아도 표준편차가 다르다", dur: 11600,
  caps: [[0, "두 궁수 다섯 발씩"], [2800, "왼쪽은 촘촘"], [5600, "오른쪽은 들쭉날쭉"], [8400, "평균은 같아도 흩어짐이 다르다 — 표준편차"]],
  draw: (t, d) => targetDraw(t, d, true, { mean: 2900, dev: 2900, fin: 8500 }) };

/* ══════════ 14 산점도와 상관관계 — 별들이 그리는 기울기 ══════════ */
const PTS = Array.from({ length: 22 }, (_, i) => { const r = (k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1; const x = 0.06 + 0.88 * r(1); return [x, clamp(0.12 + 0.72 * x + (r(2) - 0.5) * 0.3, 0.04, 0.98)]; });
const scatterDraw = (t, d, math) => {
  const o = [150, 540], W = 640, H = 420;
  const Q = ([x, y]) => [o[0] + x * W, o[1] - y * H];
  const band = ease(t, 5900, 6900), arrow = ease(t, 8700, 9600);
  return (
    <g>
      {d.arrow([o[0] - 10, o[1]], [o[0] + W + 40, o[1]], { color: "line", w: 3 })}
      {d.arrow([o[0], o[1] + 10], [o[0], o[1] - H - 40], { color: "line", w: 3 })}
      {d.word([o[0] + W, o[1] + 36], "공부 시간", { size: 26, color: "soft" })}
      {d.word([o[0] + 10, o[1] - H - 56], "성적", { size: 26, color: "soft" })}
      {d.wash([Q([0, 0.02]), Q([1, 0.72]), Q([1, 1.02]), Q([0, 0.3])], { color: "gold", op: band, fo: d.art ? 0.2 : 0.22 })}
      {PTS.map((p, i) => { const v = ease(t, 300 + i * 110, 600 + i * 110, E.back); const c = Q(p); return <g key={i}>{math ? d.dot(c, { r: 8 * v, color: "teal" }) : d.poly(P.starPts(c, 12 * v), { fill: "pig:yellow", k: 0.75, color: "gold", w: 1.2 })}</g>; })}
      {d.arrow(Q([0.05, 0.12]), Q([0.97, 0.86]), { color: "coral", w: 4, prog: arrow })}
      {d.word([360, 120], "양의 상관관계", { size: 34, color: "coral", op: arrow })}
      {d.word([360, 170], "한쪽이 늘면 다른 쪽도 느는 경향", { size: 24, color: "soft", op: arrow })}
    </g>
  );
};
const scatterArt = { title: "별들이 그리는 기울기", dur: 12000,
  caps: [[0, "공부 시간과 성적을 점으로 찍어요"], [3000, "점 하나하나는 제멋대로 같아도"], [5800, "모아 놓으면 띠가 보여요"], [8600, "띠의 방향이 상관관계"]],
  draw: (t, d) => scatterDraw(t, d, false) };
const scatterMath = { title: "산점도 — 띠의 방향이 상관관계", dur: 12000,
  caps: [[0, "공부 시간과 성적을 점으로"], [3000, "점 하나하나는 제멋대로 같아도"], [5800, "모아 놓으면 띠가 보여요"], [8600, "띠의 방향이 상관관계"]],
  draw: (t, d) => scatterDraw(t, d, true) };

export const SCENES = {
  "m3-2-01:a": { art: bowArt, math: bowMath },
  "m3-2-02:f": { art: foldArt, math: foldMath },
  "m3-2-03:q": { art: unitArt, math: unitMath },
  "m3-2-04:s": { art: sightArt, math: sightMath },
  "m3-2-05:s": { art: scissorArt, math: scissorMath },
  "m3-2-06:d": { art: plateArt, math: plateMath },
  "m3-2-07:w": { art: wheelArt, math: wheelMath },
  "m3-2-08:i": { art: coinArt, math: coinMath },
  "m3-2-09:e": { art: theaterArt, math: theaterMath },
  "m3-2-10:t": { art: tableArt, math: tableMath },
  "m3-2-11:b": { art: cushionArt, math: cushionMath },
  "m3-2-12:r": { art: lineup3, math: lineup3Math },
  "m3-2-13:k": { art: targetArt, math: targetMath },
  "m3-2-14:s": { art: scatterArt, math: scatterMath },
};
