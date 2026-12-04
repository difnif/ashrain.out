// ashrain.out — 개념 장면 공용 도우미 (features/concept-scenes/parts.jsx)
// 학기 파일(m2-1.jsx · m1-2.jsx …)이 같이 쓰는 시간 도우미와 표시(✓ · ✕ · 중괄호 · 처진 실 · 눈금 다른 좌표평면 · 발자국).
// 모두 d = kit(look, C) 로 그리므로 두 그림체(art · math)에 그대로 맞는다.
import { seg, E, lerp, clamp } from "../display/core";

export const ease = (t, a, b, e = E.io) => seg(t, a, b, e);
export const lerp2 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
export const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
/** a 에서 나타나 b 에서 사라짐(나타남 fi · 사라짐 fo ms) */
export const fade = (t, a, b, fi = 500, fo = 400) => Math.min(ease(t, a, a + fi), 1 - ease(t, b - fo, b));
/** 두 판이 같은 그림일 때 */
export const both = (art, math) => ({ art, math: { ...art, ...math } });

/** ✓ — at 가운데, s 크기 */
export const check = (d, at, s = 36, o = {}) => d.line([[at[0] - s * 0.5, at[1]], [at[0] - s * 0.12, at[1] + s * 0.38], [at[0] + s * 0.55, at[1] - s * 0.45]], { color: o.color || "teal", w: o.w || 5, op: o.op ?? 1, p: o.p ?? 1 });
/** ✕ — at 가운데, s 크기 */
export const cross = (d, at, s = 34, o = {}) => {
  const op = o.op ?? 1;
  if (op <= 0.001) return null;
  const c = o.color || "coral", w = o.w || 5, h = s / 2;
  return <g opacity={op}>{d.line([[at[0] - h, at[1] - h], [at[0] + h, at[1] + h]], { color: c, w })}{d.line([[at[0] + h, at[1] - h], [at[0] - h, at[1] + h]], { color: c, w })}</g>;
};
/** 왼쪽 중괄호 { — x 에서 y0..y1 */
export const brace = (d, x, y0, y1, o = {}) => {
  const ym = (y0 + y1) / 2, w = o.w ?? 16;
  return d.curve([[x + w, y0], [x + w * 0.35, y0 + 12], [x + w * 0.35, ym - 14], [x - w * 0.4, ym], [x + w * 0.35, ym + 14], [x + w * 0.35, y1 - 12], [x + w, y1]], { color: o.color || "ink", w: o.sw || 3, op: o.op ?? 1, p: o.p ?? 1 });
};
/** 시간표를 따라 움직이는 자리 — [[t, [x, y]], …], 구간마다 E.io */
export const track = (t, ks) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp2(ks[i - 1][1], ks[i][1], ease(t, ks[i - 1][0], ks[i][0]));
  return ks[ks.length - 1][1];
};
/** 두 점 사이에 건 실 — sag 만큼 아래로 처짐(0 이면 팽팽), p 그려진 정도 */
export const strung = (d, a, b, sag, o = {}) => {
  const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + sag * 4 * k * (1 - k)]);
  return d.curve(pts, { color: o.color || "ju", w: o.w || 3.6, p: o.p ?? 1, op: o.op ?? 1 });
};
/** 가로 · 세로 단위가 다른 좌표평면(돈 · 시간처럼 큰 수) — P(x, y) → 무대 좌표 */
export function chart(d, { o, ux, uy, xr, yr, xs = [], ys = [], p = 1, op = 1, size = 22, xname = "x", yname = "y", fx = (v) => `${v}`, fy = (v) => `${v}` }) {
  const P = (x, y) => [o[0] + x * ux, o[1] - y * uy];
  if (op <= 0.001) return { P, node: null };
  const q = clamp(p * 2 - 1);
  const node = (
    <g opacity={op}>
      <g opacity={clamp(p * 2)}>
        {xs.map((v) => <line key={`gx${v}`} x1={P(v, 0)[0]} y1={P(v, Math.max(0, yr[0]))[1]} x2={P(v, yr[1])[0]} y2={P(v, yr[1])[1]} stroke={d.C.grid} strokeWidth={1.4} />)}
        {ys.map((v) => <line key={`gy${v}`} x1={P(Math.max(0, xr[0]), v)[0]} y1={P(0, v)[1]} x2={P(xr[1], v)[0]} y2={P(xr[1], v)[1]} stroke={d.C.grid} strokeWidth={1.4} />)}
      </g>
      {d.arrow(P(xr[0], 0), [P(xr[1], 0)[0] + 26, o[1]], { color: "line", w: 3, prog: clamp(p * 1.4) })}
      {d.arrow(P(0, yr[0]), [o[0], P(0, yr[1])[1] - 26], { color: "line", w: 3, prog: clamp(p * 1.4 - 0.2) })}
      <g opacity={q}>
        {xs.map((v) => <g key={`lx${v}`}>{d.line([[P(v, 0)[0], o[1] - 6], [P(v, 0)[0], o[1] + 6]], { color: "line", w: 2.4 })}{d.label([P(v, 0)[0], o[1] + size * 0.95], fx(v), { size, color: "soft", weight: 500 })}</g>)}
        {ys.map((v) => <g key={`ly${v}`}>{d.line([[o[0] - 6, P(0, v)[1]], [o[0] + 6, P(0, v)[1]]], { color: "line", w: 2.4 })}{d.label([o[0] - 12, P(0, v)[1]], fy(v), { size, color: "soft", weight: 500, anchor: "end" })}</g>)}
        {d.label([o[0] - size * 0.7, o[1] + size * 0.85], "O", { size, color: "soft", weight: 500 })}
        {xname && d.label([P(xr[1], 0)[0] + 32, o[1] + 28], xname, { size: size + 4, color: "soft" })}
        {yname && d.label([o[0] + 26, P(0, yr[1])[1] - 26], yname, { size: size + 4, color: "soft" })}
      </g>
    </g>
  );
  return { P, node };
}
/** 발자국 — at 가운데, ang 진행 방향(화면 각도, 도), s 길이 */
export function foot(d, at, ang, s, o = {}) {
  const { op = 1, color = "gold" } = o;
  if (op <= 0.001) return null;
  const a = (ang * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
  const pt = (f, g) => [at[0] + u[0] * f * s + n[0] * g * s, at[1] + u[1] * f * s + n[1] * g * s];
  const sole = [pt(0.3, 0), pt(0.16, 0.2), pt(-0.2, 0.16), pt(-0.46, 0.1), pt(-0.5, -0.04), pt(-0.22, -0.16), pt(0.14, -0.2)];
  return (
    <g opacity={op}>
      {d.curve(sole, { closed: true, fill: color, fo: 0.78, color, w: 1.4 })}
      {[-0.2, 0, 0.2].map((g, i) => { const q = pt(0.48, g); return <circle key={i} cx={q[0]} cy={q[1]} r={s * 0.075} fill={d.col(color)} fillOpacity={0.75} />; })}
    </g>
  );
}

/** 수학 각(도 · 반시계, 화면은 y 아래) 극좌표 */
export const polarS = (c, r, a) => [c[0] + r * Math.cos((a * Math.PI) / 180), c[1] - r * Math.sin((a * Math.PI) / 180)];
/** V 에서 본 Pt 의 수학 각(도) */
export const angOf = (V, Pt) => (Math.atan2(-(Pt[1] - V[1]), Pt[0] - V[0]) * 180) / Math.PI;
/** 각 표시(V 에서 A 쪽 → B 쪽, 작은 각) — 칠 · 호 · 이름 */
export const angMark = (d, V, A, B, o = {}) => {
  const { r = 46, color = "gold", label, size = 26, op = 1, fo = 0.4 } = o;
  if (op <= 0.001) return null;
  const a0 = angOf(V, A);
  let dd = angOf(V, B) - a0;
  while (dd > 180) dd -= 360;
  while (dd < -180) dd += 360;
  const pts = Array.from({ length: 15 }, (_, i) => polarS(V, r, a0 + (dd * i) / 14));
  return (
    <g opacity={op}>
      {d.art ? d.fillShape([V, ...pts], { color, k: 0.42 }) : d.wash([V, ...pts], { color, op: 1, fo })}
      {d.curve(pts, { color, w: 3 })}
      {label && d.label(polarS(V, r + size * 0.95, a0 + dd / 2), label, { size, color })}
    </g>
  );
};
/** 시간표의 값 하나 — [[t, v], …] (구간마다 E.io) */
export const tv = (t, ks) => track(t, ks.map(([a, v]) => [a, [v, 0]]))[0];
/** 판 만들기 — 자막 글들을 g 간격으로 놓고, 마지막 자막 뒤 tail 만큼 더 보여 준다. draw(t, d, A, g): A(i) = 자막 i 가 뜨는 때 + 100 */
export const mkPane = (title, texts, draw, g = 2800, tail = 3200) => ({ title, dur: (texts.length - 1) * g + tail, caps: texts.map((s, i) => [i * g, s]), draw: (t, d) => draw(t, d, (i) => i * g + 100, g) });
/** 장면 하나(두 판) — draw(math) 가 판 그리기를 돌려준다. o.ga · o.gm 자막 간격, o.mt 라이트 판 제목 */
export const scene2 = (title, artTexts, mathTexts, draw, o = {}) => ({ art: mkPane(title, artTexts, draw(false), o.ga || 2800, o.ta || 3200), math: mkPane(o.mt || title, mathTexts, draw(true), o.gm || 2800, o.tm || 3200) });
/** 「a | b | c」 → 자막 목록 */
export const capList = (s) => s.split(" | ");
