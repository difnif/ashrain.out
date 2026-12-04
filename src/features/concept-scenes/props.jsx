// ashrain.out — 개념 장면의 물건들 (features/concept-scenes/props.jsx)
// 예전 개념 무대의 그림 파일(감지과슈 컷 — 모양 설명은 public/slots.json)을 보고, 같은 모양을 붓(art) · 먹선(math)으로 다시 그렸다.
// 물건 = (d, at, s, o) → 그림. d = kit(look, C) 의 도구, at = 기준점(서 있는 것은 바닥 가운데, 납작한 것은 한가운데),
// s = 크기(px — 대개 물건의 높이 또는 폭), o = 모양 설정(각도 · 상태 · 색).
import { lerp, rad } from "../display/core";

/** 물건 좌표(u, v: s 배 · 위로 −) → 무대 좌표, rot 도 만큼 돌림 */
export function frame(at, s, rot = 0) {
  const c = Math.cos(rad(rot)), n = Math.sin(rad(rot));
  const M = ([u, v]) => [at[0] + (u * c - v * n) * s, at[1] + (u * n + v * c) * s];
  M.all = (pts) => pts.map(M);
  return M;
}
const ell = (cx, cy, rx, ry, n = 20, a0 = 0, a1 = 360) => {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = rad(a0 + ((a1 - a0) * i) / n); out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return out;
};

/* ══════════ 도구 · 물건 ══════════ */
/** 제도 컴퍼스(70) — at = 두 다리 끝의 가운데 바닥, s = 높이. o.spread: 두 다리 끝 사이 폭(s 배), o.tip(바늘 쪽 끝 위치 덮어쓰기) */
export function Compass(d, at, s, o = {}) {
  const { spread = 0.6, op = 1, legs } = o;
  const M = frame(at, s);
  const L = legs || [[-spread / 2, 0], [spread / 2, 0]];
  const top = [(L[0][0] + L[1][0]) / 2, -Math.sqrt(Math.max(0.05, 1 - ((L[1][0] - L[0][0]) / 2) ** 2)) * 0.92];
  const hinge = M(top), lA = M(L[0]), lB = M(L[1]);
  const knob = M([top[0], top[1] - 0.11]);
  const leg = (foot, w0, w1) => {
    const v = [foot[0] - hinge[0], foot[1] - hinge[1]], Ln = Math.hypot(v[0], v[1]) || 1, n = [-v[1] / Ln, v[0] / Ln];
    return [[hinge[0] + n[0] * w0, hinge[1] + n[1] * w0], [foot[0] + n[0] * w1, foot[1] + n[1] * w1], [foot[0] - n[0] * w1, foot[1] - n[1] * w1], [hinge[0] - n[0] * w0, hinge[1] - n[1] * w0]];
  };
  const pen = [lB[0] + (hinge[0] - lB[0]) * 0.13, lB[1] + (hinge[1] - lB[1]) * 0.13];
  return (
    <g opacity={op}>
      {d.poly(leg(lA, s * 0.026, s * 0.006), { fill: "pig:metal", color: "line", w: 2.2 })}
      {d.poly(leg(pen, s * 0.026, s * 0.016), { fill: "pig:metal", color: "line", w: 2.2 })}
      {d.poly([[pen[0] - s * 0.016, pen[1]], [pen[0] + s * 0.016, pen[1]], lB], { fill: "pig:ochre", color: "line", w: 1.8, k: 0.6 })}
      {d.line([hinge, knob], { color: "line", w: s * 0.024 })}
      {d.circle(hinge, s * 0.04, { fill: "pig:ochre", color: "line", w: 2.2, k: 0.55 })}
    </g>
  );
}
/** 못(97) — 벽에 박힌 둥근 머리만. at = 한가운데, s = 지름 */
export function Nail(d, at, s, o = {}) {
  const { op = 1, color = "pig:metal" } = o;
  return (
    <g opacity={op}>
      {d.circle(at, s / 2, { fill: color, color: "line", w: 2.6 })}
      <circle cx={at[0] - s * 0.14} cy={at[1] - s * 0.14} r={s * 0.12} fill="#fff" fillOpacity={d.art ? 0.35 : 0.8} />
    </g>
  );
}
/** 종이 뭉치(27) — 옆에서 본 여러 겹. at = 바닥 왼쪽 아래, w · h(px), shear = 위쪽이 옆으로 밀린 거리(px) */
export function PaperStack(d, at, w, h, o = {}) {
  const { shear = 0, n = 9, op = 1 } = o;
  const [x, y] = at;
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, yy = y - h * k, dx = shear * k;
    rows.push(<g key={i}>{d.line([[x + dx, yy], [x + w + dx, yy]], { color: i === 0 || i === n ? "line" : "soft", w: i === 0 || i === n ? 3 : 1.6, op: i === 0 || i === n ? 1 : 0.7 })}</g>);
  }
  const body = [[x, y], [x + w, y], [x + w + shear, y - h], [x + shear, y - h]];
  return (
    <g opacity={op}>
      {d.fillShape(body, { color: "pig:paper", fo: d.art ? undefined : 0.85 })}
      {rows}
      {d.line([[x, y], [x + shear, y - h]], { color: "line", w: 3 })}
      {d.line([[x + w, y], [x + w + shear, y - h]], { color: "line", w: 3 })}
    </g>
  );
}
/** 풍경 사진 액자(101) — at = 한가운데, w · h(px) */
export function Photo(d, at, w, h, o = {}) {
  const { op = 1 } = o;
  const [cx, cy] = at, x0 = cx - w / 2, y0 = cy - h / 2, f = Math.max(5, Math.min(w, h) * 0.07);
  const ix = x0 + f, iy = y0 + f, iw = w - 2 * f, ih = h - 2 * f;
  const P = (u, v) => [ix + u * iw, iy + v * ih];
  return (
    <g opacity={op}>
      {d.fillShape([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], { color: "pig:wood", fo: d.art ? undefined : 0.6, k: 0.42 })}
      {d.fillShape([[ix, iy], [ix + iw, iy], [ix + iw, iy + ih], [ix, iy + ih]], { color: d.art ? "pig:lapis" : "pig:white", fo: d.art ? undefined : 0.9, k: 0.12 })}
      {d.fillShape([P(0, 0.62), P(0.22, 0.38), P(0.45, 0.58), P(0.7, 0.3), P(1, 0.55), P(1, 1), P(0, 1)], { color: "pig:green", fo: d.art ? undefined : 0.55, curve: false })}
      {d.fillShape([P(0, 0.86), P(0.35, 0.78), P(0.62, 0.84), P(1, 0.76), P(1, 0.9), P(0.6, 0.97), P(0.3, 0.92), P(0, 0.99)], { color: "pig:lapis", fo: d.art ? undefined : 0.6 })}
      {d.circle(P(0.8, 0.2), Math.min(iw, ih) * 0.09, { fill: "pig:yellow", color: "pig:yellow", w: 1.5 })}
      {d.poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], { color: "line", w: 3 })}
      {d.poly([[ix, iy], [ix + iw, iy], [ix + iw, iy + ih], [ix, iy + ih]], { color: "line", w: 1.6 })}
    </g>
  );
}
/** 빈 액자(105) — at = 한가운데, w · h(px) */
export function Frame(d, at, w, h, o = {}) {
  const { op = 1, f = 18 } = o;
  const [cx, cy] = at, x0 = cx - w / 2, y0 = cy - h / 2;
  return (
    <g opacity={op}>
      <path d={`M${x0} ${y0}h${w}v${h}h${-w}Z M${x0 + f} ${y0 + f}v${h - 2 * f}h${w - 2 * f}v${-(h - 2 * f)}Z`} fill={d.art ? d.mix("pig:wood", 0.42) : d.col("pig:wood")} fillOpacity={d.art ? 1 : 0.55} fillRule="evenodd" />
      {d.poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], { color: "line", w: 3 })}
      {d.poly([[x0 + f, y0 + f], [x0 + w - f, y0 + f], [x0 + w - f, y0 + h - f], [x0 + f, y0 + h - f]], { color: "line", w: 2 })}
      {[[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b], i) => <g key={i}>{d.line([[x0 + a * w, y0 + b * h], [x0 + f + a * (w - 2 * f), y0 + f + b * (h - 2 * f)]], { color: "line", w: 1.6 })}</g>)}
    </g>
  );
}
/** 두 갈래 나무(31) — at = 밑동 바닥, s = 높이 */
export function Tree(d, at, s, o = {}) {
  const { op = 1, leaves = true } = o;
  const M = frame(at, s);
  const trunk = M.all([[-0.07, 0], [-0.05, -0.45], [-0.2, -0.82], [-0.12, -0.84], [0, -0.55], [0.13, -0.86], [0.2, -0.83], [0.05, -0.45], [0.07, 0]]);
  return (
    <g opacity={op}>
      {leaves && d.curve(M.all([[-0.42, -0.72], [-0.3, -1.0], [0, -1.04], [0.32, -0.98], [0.44, -0.72], [0.22, -0.6], [-0.2, -0.6]]), { closed: true, fill: "pig:verdi", fo: d.art ? undefined : 0.4, color: "pig:green", w: 2 })}
      {d.poly(trunk, { fill: "pig:wood", color: "line", w: 2.6 })}
    </g>
  );
}
/** 해(39) — at = 한가운데, s = 지름 */
export function Sun(d, at, s, o = {}) {
  const { op = 1, rays = 12, spin = 0 } = o;
  const r = s / 2;
  return (
    <g opacity={op}>
      <circle cx={at[0]} cy={at[1]} r={r * 1.5} fill={d.col("gold")} fillOpacity={0.14} />
      {Array.from({ length: rays }, (_, i) => {
        const a = rad((360 / rays) * i + spin);
        return <g key={i}>{d.line([[at[0] + Math.cos(a) * r * 1.18, at[1] + Math.sin(a) * r * 1.18], [at[0] + Math.cos(a) * r * 1.5, at[1] + Math.sin(a) * r * 1.5]], { color: "gold", w: 3, prof: "taper" })}</g>;
      })}
      {d.circle(at, r, { fill: "pig:yellow", color: "gold", w: 3 })}
    </g>
  );
}
/** 아이(72 서 있는 · 41 걷는) — at = 발 바닥 가운데, s = 키(px). o.walk: 0~1 걸음 위상(없으면 서 있음), o.face: 1 오른쪽 · −1 왼쪽, o.arms: "up"이면 두 팔 위로 */
export function Kid(d, at, s, o = {}) {
  const { op = 1, walk = null, face = 1, color = "pig:lapis", arms } = o;
  const M = frame(at, s);
  const ph = walk == null ? 0 : Math.sin(walk * Math.PI * 2);
  const hipY = -0.46, shY = -0.76, head = [0.0, -0.88];
  const legA = walk == null ? [-0.07, 0] : [0.12 * ph * face, 0];
  const legB = walk == null ? [0.07, 0] : [-0.12 * ph * face, 0];
  // 팔은 다리와 반대로 흔들되 몸 앞에서 엇갈리지 않게(왼팔은 늘 왼쪽, 오른팔은 늘 오른쪽)
  const armA = arms === "up" ? [-0.18, -1.0] : walk == null ? [-0.16, -0.5] : [-0.14 - 0.08 * ph * face, -0.5];
  const armB = arms === "up" ? [0.18, -1.0] : walk == null ? [0.16, -0.5] : [0.14 + 0.08 * ph * face, -0.5];
  const lw = Math.min(s * 0.06, 11), aw = Math.min(s * 0.045, 8);
  return (
    <g opacity={op}>
      {d.line([M([0, hipY]), M(legA)], { color: "line", w: lw })}
      {d.line([M([0, hipY]), M(legB)], { color: "line", w: lw })}
      {d.poly(M.all([[-0.1, shY], [0.1, shY], [0.13, hipY + 0.02], [-0.13, hipY + 0.02]]), { fill: color, color: "line", w: 2.4 })}
      {d.line([M([-0.09, shY + 0.02]), M(armA)], { color: "line", w: aw })}
      {d.line([M([0.09, shY + 0.02]), M(armB)], { color: "line", w: aw })}
      {d.circle(M(head), s * 0.085, { fill: "pig:paper", color: "line", w: 2.4, k: 0.55 })}
      {d.curve(M.all([[-0.085, -0.9], [-0.03, -0.97], [0.05, -0.97], [0.085, -0.9]]), { color: "line", w: s * 0.03 })}
    </g>
  );
}
/** 눈금 없는 자(71) — at = 한가운데, len(px), rot 도 */
export function Ruler(d, at, len, o = {}) {
  const { rot = 0, op = 1, th = 26 } = o;
  const M = frame(at, 1, rot);
  return <g opacity={op}>{d.poly(M.all([[-len / 2, -th / 2], [len / 2, -th / 2], [len / 2, th / 2], [-len / 2, th / 2]]), { fill: "pig:wood", fo: d.art ? undefined : 0.55, color: "line", w: 2.6 })}</g>;
}
/** 검지를 편 손(96) — at = 손가락 끝, s = 크기, rot: 0 이면 왼쪽을 가리킴, −90 이면 위를 */
export function Hand(d, at, s, o = {}) {
  const { rot = 0, op = 1 } = o;
  const M = frame(at, s, rot);
  const palm = M.all([[0.34, -0.12], [0.62, -0.18], [0.86, -0.1], [0.9, 0.18], [0.62, 0.26], [0.36, 0.2]]);
  return (
    <g opacity={op}>
      {d.curve(palm, { closed: true, fill: "pig:pink", fo: d.art ? undefined : 0.5, color: "line", w: 2.4 })}
      {d.poly(M.all([[0, -0.05], [0.36, -0.1], [0.36, 0.04], [0, 0.04]]), { fill: "pig:pink", fo: d.art ? undefined : 0.5, color: "line", w: 2.2 })}
      {[0.1, 0.17].map((v, i) => <g key={i}>{d.line(M.all([[0.42, v], [0.6, v + 0.02]]), { color: "line", w: 1.8 })}</g>)}
    </g>
  );
}
/** 나무 정육면체(76) · 주사위 — at = 앞 모서리 바닥, s = 한 변(px). o.pips: 윗면 · 앞면 · 옆면 눈(주사위) */
export function Cube(d, at, s, o = {}) {
  const { op = 1, color = "pig:wood", pips = null, k = 0.5 } = o;
  const [x, y] = at, dx = s * k * 0.86, dy = s * k * 0.5;
  const F = [[x - s / 2, y], [x + s / 2, y], [x + s / 2, y - s], [x - s / 2, y - s]];
  const T = [[x - s / 2, y - s], [x + s / 2, y - s], [x + s / 2 + dx, y - s - dy], [x - s / 2 + dx, y - s - dy]];
  const R = [[x + s / 2, y], [x + s / 2 + dx, y - dy], [x + s / 2 + dx, y - s - dy], [x + s / 2, y - s]];
  const pip = (cx, cy, r) => <circle cx={cx} cy={cy} r={r} fill={d.col("ink")} fillOpacity={d.art ? 0.85 : 0.75} />;
  return (
    <g opacity={op}>
      {d.poly(R, { fill: color, fo: d.art ? undefined : 0.32, color: "line", w: 2.4 })}
      {d.poly(T, { fill: color, fo: d.art ? undefined : 0.62, color: "line", w: 2.4 })}
      {d.poly(F, { fill: color, fo: d.art ? undefined : 0.46, color: "line", w: 2.6 })}
      {pips && pip(x, y - s / 2, s * 0.08)}
      {pips === 3 && <>{pip(x - s * 0.26, y - s * 0.76, s * 0.075)}{pip(x + s * 0.26, y - s * 0.24, s * 0.075)}</>}
    </g>
  );
}
/** 매듭 밧줄(103) — a → b, 매듭 knots 개(양 끝 포함 자리) */
export function Rope(d, a, b, o = {}) {
  const { knots = 0, op = 1, p = 1, w = 9 } = o;
  const e = [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
  return (
    <g opacity={op}>
      {d.line([a, e], { color: "pig:ochre", w })}
      {d.line([a, e], { color: "line", w: 1.6, dash: "6 7" })}
      {Array.from({ length: knots }, (_, i) => {
        const k = knots === 1 ? 0.5 : i / (knots - 1);
        if (k > p + 1e-6) return null;
        return <g key={i}>{d.circle([lerp(a[0], b[0], k), lerp(a[1], b[1], k)], w * 0.75, { fill: "pig:ochre", color: "line", w: 2 })}</g>;
      })}
    </g>
  );
}
/** 말뚝(104) — at = 땅에 박힌 자리, s = 크기 */
export function Stake(d, at, s, o = {}) {
  const { op = 1 } = o;
  const [x, y] = at;
  return (
    <g opacity={op}>
      <ellipse cx={x} cy={y + s * 0.08} rx={s * 0.5} ry={s * 0.16} fill={d.col("pig:ochre")} fillOpacity={d.art ? 0.35 : 0.3} />
      {d.poly([[x - s * 0.16, y + s * 0.05], [x - s * 0.16, y - s * 0.75], [x + s * 0.16, y - s * 0.75], [x + s * 0.16, y + s * 0.05]], { fill: "pig:wood", color: "line", w: 2.4 })}
      {d.curve(ell(x, y - s * 0.75, s * 0.16, s * 0.07, 12), { closed: true, fill: "pig:ochre", color: "line", w: 2 })}
    </g>
  );
}
/** 동전(63) — at = 한가운데, s = 지름. o.mark: 가운데 글자 */
export function Coin(d, at, s, o = {}) {
  const { op = 1, mark } = o;
  return (
    <g opacity={op}>
      {d.circle(at, s / 2, { fill: "pig:yellow", color: "gold", w: 2.6 })}
      {d.circle(at, s * 0.36, { color: d.art ? "pig:ochre" : "gold", w: 1.8 })}
      {mark && d.word(at, mark, { size: s * 0.42, color: d.art ? "pig:dark" : "ink", halo: false })}
    </g>
  );
}
/** 주머니(59) — at = 바닥 가운데, s = 높이. o.color, o.label: 가운데 글자 */
export function Pouch(d, at, s, o = {}) {
  const { op = 1, color = "pig:red", label, open = 0 } = o;
  const M = frame(at, s);
  const body = M.all([[-0.38, -0.1], [-0.42, -0.42], [-0.22, -0.7], [0.22, -0.7], [0.42, -0.42], [0.38, -0.1], [0.12, 0], [-0.12, 0]]);
  const neck = M.all([[-0.16 - open * 0.1, -0.72], [-0.24 - open * 0.16, -0.92], [0.24 + open * 0.16, -0.92], [0.16 + open * 0.1, -0.72]]);
  return (
    <g opacity={op}>
      {d.curve(body, { closed: true, fill: color, color: "line", w: 2.8 })}
      {d.poly(neck, { fill: color, color: "line", w: 2.4 })}
      {d.line(M.all([[-0.2, -0.74], [0.2, -0.74]]), { color: "gold", w: 3 })}
      {label && d.label(M([0, -0.38]), label, { size: s * 0.3, color: d.art ? "ink" : "ink" })}
    </g>
  );
}
/** 작은 공 · 구슬(98) — at = 한가운데, s = 지름, o.color */
export function Ball(d, at, s, o = {}) {
  const { op = 1, color = "pig:red" } = o;
  const k = color === "pig:white" ? 0.8 : color === "pig:dark" ? 0.05 : 0.78;
  return (
    <g opacity={op}>
      {d.circle(at, s / 2, { fill: color, color: "line", w: 2.2, k })}
      <circle cx={at[0] - s * 0.16} cy={at[1] - s * 0.16} r={s * 0.12} fill="#fff" fillOpacity={d.art ? 0.32 : 0.7} />
    </g>
  );
}
/** 사과(51) — at = 바닥 가운데, s = 높이 */
export function Apple(d, at, s, o = {}) {
  const { op = 1 } = o;
  const M = frame(at, s);
  return (
    <g opacity={op}>
      {d.curve(M.all([[0, -0.72], [0.28, -0.82], [0.46, -0.55], [0.4, -0.18], [0.18, 0], [0, -0.06], [-0.18, 0], [-0.4, -0.18], [-0.46, -0.55], [-0.28, -0.82]]), { closed: true, fill: "pig:red", color: "line", w: 2.6 })}
      {d.line(M.all([[0, -0.72], [0.04, -0.95]]), { color: "line", w: 3 })}
      {d.curve(M.all([[0.05, -0.88], [0.22, -0.98], [0.34, -0.92], [0.2, -0.84]]), { closed: true, fill: "pig:green", color: "line", w: 1.8 })}
    </g>
  );
}
/** 배(92) — at = 바닥 가운데, s = 높이 */
export function Pear(d, at, s, o = {}) {
  const { op = 1 } = o;
  const M = frame(at, s);
  return (
    <g opacity={op}>
      {d.curve(M.all([[0, -0.86], [0.17, -0.74], [0.2, -0.5], [0.4, -0.3], [0.32, -0.04], [0, 0], [-0.32, -0.04], [-0.4, -0.3], [-0.2, -0.5], [-0.17, -0.74]]), { closed: true, fill: "pig:yellow", k: 0.52, color: "line", w: 2.6 })}
      {d.line(M.all([[0, -0.86], [0.05, -1.0]]), { color: "line", w: 3 })}
    </g>
  );
}
/** 오렌지(53) — at = 바닥 가운데, s = 높이 */
export function Orange(d, at, s, o = {}) {
  const { op = 1 } = o;
  const c = [at[0], at[1] - s * 0.44];
  return (
    <g opacity={op}>
      {d.circle(c, s * 0.44, { fill: "pig:ochre", k: 0.5, color: "line", w: 2.6 })}
      {[[-0.12, -0.08], [0.1, 0.05], [-0.02, 0.18], [0.18, -0.15]].map(([u, v], i) => <circle key={i} cx={c[0] + u * s} cy={c[1] + v * s} r={s * 0.02} fill={d.col("line")} fillOpacity={0.35} />)}
      {d.curve([[c[0], c[1] - s * 0.42], [c[0] + s * 0.16, c[1] - s * 0.56], [c[0] + s * 0.26, c[1] - s * 0.5], [c[0] + s * 0.1, c[1] - s * 0.42]], { closed: true, fill: "pig:green", color: "line", w: 1.8 })}
    </g>
  );
}
/** 바구니(56) — at = 바닥 가운데, w(px) */
export function Basket(d, at, w, o = {}) {
  const { op = 1, label } = o;
  const [x, y] = at, h = w * 0.42;
  const body = [[x - w / 2, y - h], [x + w / 2, y - h], [x + w * 0.4, y], [x - w * 0.4, y]];
  return (
    <g opacity={op}>
      {d.poly(body, { fill: "pig:wood", color: "line", w: 2.6 })}
      {[0.33, 0.66].map((k, i) => <g key={i}>{d.line([[x - w / 2 + w * 0.1 * k, y - h + h * k], [x + w / 2 - w * 0.1 * k, y - h + h * k]], { color: "line", w: 1.6, op: 0.7 })}</g>)}
      {[-0.25, 0, 0.25].map((k, i) => <g key={`v${i}`}>{d.line([[x + w * k, y - h], [x + w * k * 0.8, y]], { color: "line", w: 1.4, op: 0.55 })}</g>)}
      {d.curve(ell(x, y - h, w / 2, h * 0.16, 16, 180, 360), { color: "line", w: 2.4 })}
      {label && d.label([x, y + 30], label, { size: 28, color: "soft" })}
    </g>
  );
}
/** 열린 상자(35) · 소포(87) — at = 바닥 가운데, w(px). o.closed 면 끈 묶은 소포, o.flap: 0~1 날개 벌림 */
export function Box(d, at, w, o = {}) {
  const { op = 1, closed = false, flap = 1, label } = o;
  const [x, y] = at, h = w * 0.62, k = w * 0.18;
  const F = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h], [x - w / 2, y - h]];
  const T = [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2 + k, y - h - k * 0.6], [x - w / 2 + k, y - h - k * 0.6]];
  return (
    <g opacity={op}>
      {d.poly([[x + w / 2, y], [x + w / 2 + k, y - k * 0.6], [x + w / 2 + k, y - h - k * 0.6], [x + w / 2, y - h]], { fill: "pig:ochre", fo: d.art ? undefined : 0.35, color: "line", w: 2.2 })}
      {d.poly(F, { fill: "pig:ochre", fo: d.art ? undefined : 0.5, color: "line", w: 2.6 })}
      {closed ? <>
        {d.poly(T, { fill: "pig:ochre", fo: d.art ? undefined : 0.6, color: "line", w: 2.2 })}
        {d.line([[x, y], [x, y - h], [x + k, y - h - k * 0.6]], { color: "pig:red", w: 3.2 })}
        {d.line([[x - w / 2 + k / 2, y - h - k * 0.3], [x + w / 2 + k / 2, y - h - k * 0.3]], { color: "pig:red", w: 3.2 })}
      </> : <>
        {d.poly([[x - w / 2, y - h], [x - w / 2 - w * 0.26 * flap, y - h - w * 0.16], [x - w * 0.06, y - h - w * 0.2 * flap], [x, y - h]], { fill: "pig:ochre", fo: d.art ? undefined : 0.4, color: "line", w: 2 })}
        {d.poly([[x + w / 2, y - h], [x + w / 2 + w * 0.26 * flap, y - h - w * 0.16], [x + w * 0.06, y - h - w * 0.2 * flap], [x, y - h]], { fill: "pig:ochre", fo: d.art ? undefined : 0.4, color: "line", w: 2 })}
      </>}
      {label && d.label([x, y - h / 2], label, { size: Math.min(34, w * 0.26) })}
    </g>
  );
}
/** 작은 집(43) — at = 바닥 가운데, s = 폭 */
export function House(d, at, s, o = {}) {
  const { op = 1, lit = 0 } = o;
  const [x, y] = at, h = s * 0.62;
  return (
    <g opacity={op}>
      {d.poly([[x - s / 2, y], [x + s / 2, y], [x + s / 2, y - h], [x - s / 2, y - h]], { fill: "pig:paper", fo: d.art ? undefined : 0.9, color: "line", w: 2.6 })}
      {d.poly([[x - s * 0.6, y - h], [x, y - h - s * 0.42], [x + s * 0.6, y - h]], { fill: "pig:red", color: "line", w: 2.6 })}
      {d.poly([[x - s * 0.1, y], [x + s * 0.1, y], [x + s * 0.1, y - h * 0.55], [x - s * 0.1, y - h * 0.55]], { fill: "pig:wood", color: "line", w: 2 })}
      {lit > 0 && <rect x={x - s * 0.38} y={y - h * 0.8} width={s * 0.18} height={s * 0.16} fill={d.col("gold")} fillOpacity={0.75 * lit} />}
      {d.poly([[x - s * 0.38, y - h * 0.8], [x - s * 0.2, y - h * 0.8], [x - s * 0.2, y - h * 0.8 + s * 0.16], [x - s * 0.38, y - h * 0.8 + s * 0.16]], { color: "line", w: 1.8 })}
    </g>
  );
}
/** 키 제한 막대(88) — at = 기둥 바닥, h(px) = 기둥 높이, bar = 막대 높이(px, 바닥에서) */
export function HeightGate(d, at, h, bar, o = {}) {
  const { op = 1 } = o;
  const [x, y] = at;
  return (
    <g opacity={op}>
      {d.poly([[x - 7, y], [x + 7, y], [x + 7, y - h], [x - 7, y - h]], { fill: "pig:red", color: "line", w: 2.4 })}
      {Array.from({ length: 5 }, (_, i) => <rect key={i} x={x - 7} y={y - h + (h / 5) * i} width={14} height={h / 10} fill={d.col("pig:white")} fillOpacity={d.art ? 0.6 : 0.95} />)}
      {d.poly([[x + 7, y - bar - 8], [x + 120, y - bar - 8], [x + 120, y - bar + 8], [x + 7, y - bar + 8]], { fill: "pig:yellow", color: "line", w: 2.4 })}
    </g>
  );
}
/** 시소 널판(89) — at = 가운데(받침 꼭대기), len(px), rot 도 */
export function Plank(d, at, len, o = {}) {
  const { rot = 0, op = 1, th = 16 } = o;
  const M = frame(at, 1, rot);
  return (
    <g opacity={op}>
      {d.poly(M.all([[-len / 2, -th], [len / 2, -th], [len / 2, 0], [-len / 2, 0]]), { fill: "pig:wood", color: "line", w: 2.6 })}
      {[-1, 1].map((sgn) => <g key={sgn}>{d.line(M.all([[sgn * (len / 2 - 26), -th], [sgn * (len / 2 - 26), -th - 22]]), { color: "line", w: 4 })}</g>)}
    </g>
  );
}
/** 받침(시소 · 저울 기둥) — at = 꼭대기, s = 높이 */
export function Fulcrum(d, at, s, o = {}) {
  const { op = 1 } = o;
  const [x, y] = at;
  return <g opacity={op}>{d.poly([[x, y], [x + s * 0.62, y + s], [x - s * 0.62, y + s]], { fill: "pig:metal", color: "line", w: 2.6 })}</g>;
}
/** 음료 병(90) — at = 바닥 가운데, s = 높이 */
export function Bottle(d, at, s, o = {}) {
  const { op = 1, color = "pig:verdi" } = o;
  const M = frame(at, s);
  return (
    <g opacity={op}>
      {d.curve(M.all([[-0.16, 0], [-0.17, -0.55], [-0.06, -0.72], [-0.055, -0.95], [0.055, -0.95], [0.06, -0.72], [0.17, -0.55], [0.16, 0]]), { closed: false, fill: color, fo: d.art ? undefined : 0.42, color: "line", w: 2.4 })}
      {d.line(M.all([[-0.16, 0], [0.16, 0]]), { color: "line", w: 2.4 })}
      {d.poly(M.all([[-0.17, -0.42], [0.17, -0.42], [0.17, -0.22], [-0.17, -0.22]]), { fill: "pig:paper", fo: d.art ? undefined : 0.9, color: "line", w: 1.6 })}
      {d.poly(M.all([[-0.065, -0.95], [0.065, -0.95], [0.065, -1.0], [-0.065, -1.0]]), { fill: "pig:red", color: "line", w: 1.6 })}
    </g>
  );
}
/** 가게(91) — at = 바닥 가운데, s = 폭. o.sign: 간판 글자 */
export function Shop(d, at, s, o = {}) {
  const { op = 1, sign, awning = "pig:red" } = o;
  const [x, y] = at, h = s * 0.62;
  return (
    <g opacity={op}>
      {d.poly([[x - s / 2, y], [x + s / 2, y], [x + s / 2, y - h], [x - s / 2, y - h]], { fill: "pig:paper", fo: d.art ? undefined : 0.9, color: "line", w: 2.6 })}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>{d.poly([[x - s / 2 + (s / 6) * i, y - h], [x - s / 2 + (s / 6) * (i + 1), y - h], [x - s / 2 + (s / 6) * (i + 1), y - h + s * 0.14], [x - s / 2 + (s / 6) * i, y - h + s * 0.14]], { fill: i % 2 ? "pig:white" : awning, fo: d.art ? undefined : 0.7, color: "line", w: 1.6 })}</g>
      ))}
      {d.poly([[x - s * 0.4, y - h * 0.62], [x + s * 0.05, y - h * 0.62], [x + s * 0.05, y - h * 0.12], [x - s * 0.4, y - h * 0.12]], { fill: "pig:lapis", fo: d.art ? undefined : 0.3, color: "line", w: 2 })}
      {d.poly([[x + s * 0.16, y], [x + s * 0.4, y], [x + s * 0.4, y - h * 0.6], [x + s * 0.16, y - h * 0.6]], { fill: "pig:wood", color: "line", w: 2 })}
      {sign && d.word([x, y - h - s * 0.12], sign, { size: s * 0.15 })}
    </g>
  );
}
/** 버스(36) — at = 바닥 가운데, s = 길이, 오른쪽을 본다 */
export function Bus(d, at, s, o = {}) {
  const { op = 1, color = "pig:yellow", roll = 0 } = o;
  const [x, y] = at, h = s * 0.46;
  const wheel = (cx) => <g>{d.circle([cx, y - s * 0.05], s * 0.08, { fill: "pig:dark", color: "line", w: 2.2 })}{d.line([[cx, y - s * 0.05], [cx + Math.cos(roll) * s * 0.06, y - s * 0.05 + Math.sin(roll) * s * 0.06]], { color: "soft", w: 2 })}</g>;
  return (
    <g opacity={op}>
      {d.curve([[x - s / 2, y - s * 0.06], [x - s / 2, y - h], [x + s * 0.38, y - h], [x + s / 2, y - h * 0.55], [x + s / 2, y - s * 0.06]], { closed: true, fill: color, color: "line", w: 2.6 })}
      {[0, 1, 2].map((i) => <g key={i}>{d.poly([[x - s * 0.42 + i * s * 0.22, y - h * 0.88], [x - s * 0.26 + i * s * 0.22, y - h * 0.88], [x - s * 0.26 + i * s * 0.22, y - h * 0.55], [x - s * 0.42 + i * s * 0.22, y - h * 0.55]], { fill: "pig:lapis", fo: d.art ? undefined : 0.4, color: "line", w: 1.8 })}</g>)}
      {wheel(x - s * 0.28)}{wheel(x + s * 0.3)}
    </g>
  );
}
/** 열쇠(58) — at = 고리 가운데, s = 길이, rot 도, o.color */
export function Key(d, at, s, o = {}) {
  const { rot = 0, op = 1, color = "pig:yellow", teeth = [1, 0, 1] } = o;
  const M = frame(at, s, rot);
  return (
    <g opacity={op}>
      {d.circle(at, s * 0.16, { fill: color, color: "line", w: 2.4 })}
      <circle cx={at[0]} cy={at[1]} r={s * 0.06} fill={d.col(d.art ? "pig:dark" : "pig:white")} />
      {d.poly(M.all([[0.15, -0.035], [1, -0.035], [1, 0.035], [0.15, 0.035]]), { fill: color, color: "line", w: 2 })}
      {teeth.map((v, i) => v ? <g key={i}>{d.poly(M.all([[0.66 + i * 0.12, 0.035], [0.74 + i * 0.12, 0.035], [0.74 + i * 0.12, 0.16], [0.66 + i * 0.12, 0.16]]), { fill: color, color: "line", w: 1.8 })}</g> : null)}
    </g>
  );
}
/** 자물쇠 — at = 몸통 바닥 가운데, s = 높이, o.open 0~1(고리가 들림), o.label */
export function Lock(d, at, s, o = {}) {
  const { open = 0, op = 1, color = "pig:metal", label } = o;
  const [x, y] = at, w = s * 0.72, bh = s * 0.56;
  const lift = open * s * 0.18;
  return (
    <g opacity={op}>
      {d.curve(ell(x, y - bh - lift, w * 0.3, s * 0.32, 18, 180, 360).concat([[x + w * 0.3, y - bh - lift + s * 0.08]]), { color: "line", w: s * 0.07 })}
      {d.line([[x - w * 0.3, y - bh - lift], [x - w * 0.3, y - bh + s * 0.05 - lift * (open ? 1.4 : 0)]], { color: "line", w: s * 0.07 })}
      {d.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - bh], [x - w / 2, y - bh]], { fill: color, color: "line", w: 2.6 })}
      {label ? d.label([x, y - bh / 2], label, { size: s * 0.26 }) : <circle cx={x} cy={y - bh * 0.5} r={s * 0.05} fill={d.col("line")} />}
    </g>
  );
}
/** 유리병(62) — at = 바닥 가운데, w · h(px), o.level 0~1(물 높이), o.liquid 색, o.grains 소금 알갱이 수 */
export function Jar(d, at, w, h, o = {}) {
  const { op = 1, level = 0, liquid = "pig:lapis", grains = 0, label } = o;
  const [x, y] = at;
  const lh = (h - 10) * level;
  const r = xr(hashStr(`${x},${y},${w}`));
  return (
    <g opacity={op}>
      {level > 0 && d.fillShape([[x - w / 2 + 4, y - 4], [x + w / 2 - 4, y - 4], [x + w / 2 - 4, y - 4 - lh], [x - w / 2 + 4, y - 4 - lh]], { color: liquid, fo: d.art ? undefined : 0.35 })}
      {Array.from({ length: grains }, (_, i) => <circle key={i} cx={x - w / 2 + 10 + r() * (w - 20)} cy={y - 8 - r() * Math.max(4, lh - 10)} r={2.4} fill={d.col("pig:white")} fillOpacity={0.9} />)}
      {d.line([[x - w / 2, y - h], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h]], { color: "line", w: 2.8 })}
      {d.line([[x - w / 2 - 5, y - h], [x + w / 2 + 5, y - h]], { color: "line", w: 3 })}
      {label && d.label([x, y + 30], label, { size: 28 })}
    </g>
  );
}
const hashStr = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const xr = (seed) => { let x = seed || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
/** 지폐(93) — at = 한가운데, w(px), o.mark */
export function Bill(d, at, w, o = {}) {
  const { op = 1, mark, rot = 0 } = o;
  const M = frame(at, 1, rot), h = w * 0.48;
  return (
    <g opacity={op}>
      {d.poly(M.all([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), { fill: "pig:green", fo: d.art ? undefined : 0.42, color: "line", w: 2.4 })}
      {d.poly(M.all([[-w / 2 + 8, -h / 2 + 8], [w / 2 - 8, -h / 2 + 8], [w / 2 - 8, h / 2 - 8], [-w / 2 + 8, h / 2 - 8]]), { color: "line", w: 1.4, op: 0.7 })}
      {d.circle(M([w * 0.26, 0]), h * 0.26, { color: "line", w: 1.6, op: 0.7 })}
      {mark && d.word(M([-w * 0.12, 0]), mark, { size: h * 0.36, halo: false })}
    </g>
  );
}
/** 두 접시 저울(3 · 4 · 5 · 6) — at = 기둥 바닥, s = 기둥 높이, tilt 도(+ 면 오른쪽이 내려감). 돌려주는 pan(i) = 접시 가운데 */
export function Balance(d, at, s, o = {}) {
  const { tilt = 0, op = 1, half = 0.62 } = o;
  const [x, y] = at, top = [x, y - s], L = s * half;
  const a = rad(tilt);
  const end = (sg) => [top[0] + sg * L * Math.cos(a), top[1] + sg * L * Math.sin(a)];
  const pan = (sg) => { const e = end(sg); return [e[0], e[1] + s * 0.42]; };
  const node = (
    <g opacity={op}>
      {d.poly([[x - s * 0.28, y], [x + s * 0.28, y], [x + s * 0.18, y - s * 0.08], [x - s * 0.18, y - s * 0.08]], { fill: "pig:ochre", color: "line", w: 2.4 })}
      {d.line([[x, y - s * 0.08], top], { color: "pig:ochre", w: s * 0.06 })}
      {d.line([[x, y - s * 0.08], top], { color: "line", w: 2 })}
      {d.line([end(-1), end(1)], { color: "pig:ochre", w: s * 0.045 })}
      {d.line([end(-1), end(1)], { color: "line", w: 2 })}
      {d.circle(top, s * 0.045, { fill: "pig:ochre", color: "line", w: 2 })}
      {[-1, 1].map((sg) => {
        const e = end(sg), p = pan(sg);
        return (
          <g key={sg}>
            {d.line([e, [p[0] - s * 0.22, p[1]]], { color: "line", w: 1.6, op: 0.8 })}
            {d.line([e, [p[0] + s * 0.22, p[1]]], { color: "line", w: 1.6, op: 0.8 })}
            {d.curve(ell(p[0], p[1], s * 0.26, s * 0.06, 14, 0, 180), { closed: true, fill: "pig:ochre", color: "line", w: 2.4 })}
          </g>
        );
      })}
    </g>
  );
  return { node, pan };
}
/** 추(6) — at = 바닥 가운데, s = 높이, o.label */
export function Weight(d, at, s, o = {}) {
  const { op = 1, label } = o;
  const [x, y] = at, w = s * 0.9;
  return (
    <g opacity={op}>
      {d.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - s * 0.8], [x - w / 2, y - s * 0.8]], { fill: "pig:metal", color: "line", w: 2.4 })}
      {d.circle([x, y - s * 0.9], s * 0.12, { fill: "pig:metal", color: "line", w: 2 })}
      {label && d.label([x, y - s * 0.4], label, { size: Math.min(30, s * 0.42) })}
    </g>
  );
}
/** 자판기(94) — at = 바닥 가운데, s = 높이 */
export function Vending(d, at, s, o = {}) {
  const { op = 1, pressed = -1, lights = [] } = o;
  const [x, y] = at, w = s * 0.62;
  return (
    <g opacity={op}>
      {d.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - s], [x - w / 2, y - s]], { fill: "pig:red", color: "line", w: 2.8 })}
      {d.poly([[x - w * 0.4, y - s * 0.92], [x + w * 0.12, y - s * 0.92], [x + w * 0.12, y - s * 0.36], [x - w * 0.4, y - s * 0.36]], { fill: "pig:lapis", fo: d.art ? undefined : 0.32, color: "line", w: 2 })}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          {d.circle([x + w * 0.3, y - s * (0.84 - i * 0.14)], s * 0.045, { fill: pressed === i ? "gold" : "pig:white", color: "line", w: 1.8 })}
          {lights[i] && d.label([x + w * 0.3 + s * 0.12, y - s * (0.84 - i * 0.14)], lights[i], { size: s * 0.07, anchor: "start" })}
        </g>
      ))}
      {d.poly([[x - w * 0.36, y - s * 0.24], [x + w * 0.36, y - s * 0.24], [x + w * 0.36, y - s * 0.08], [x - w * 0.36, y - s * 0.08]], { fill: "pig:dark", fo: d.art ? undefined : 0.55, color: "line", w: 2 })}
    </g>
  );
}
/** 음료 캔(95) — at = 바닥 가운데, s = 높이, o.label */
export function Can(d, at, s, o = {}) {
  const { op = 1, color = "pig:lapis", label } = o;
  const [x, y] = at, w = s * 0.56;
  return (
    <g opacity={op}>
      {d.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - s], [x - w / 2, y - s]], { fill: color, color: "line", w: 2.4 })}
      {d.poly([[x - w / 2, y - s * 0.66], [x + w / 2, y - s * 0.66], [x + w / 2, y - s * 0.34], [x - w / 2, y - s * 0.34]], { fill: "pig:white", fo: d.art ? undefined : 0.85, color: "line", w: 1.4 })}
      {label && d.label([x, y - s * 0.5], label, { size: Math.min(30, s * 0.3), halo: false, color: d.art ? "pig:dark" : "ink" })}
    </g>
  );
}
/** 양초(99) + 불꽃(100) — at = 바닥 가운데, w(px) 폭, h(px) 지금 길이, o.flame 0~1(흔들림 위상), o.lit */
export function Candle(d, at, w, h, o = {}) {
  const { op = 1, lit = true, flick = 0 } = o;
  const [x, y] = at;
  const fy = y - h;
  const sway = Math.sin(flick * Math.PI * 2) * 3;
  return (
    <g opacity={op}>
      {h > 1 && d.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, fy], [x - w / 2, fy]], { fill: "pig:white", fo: d.art ? undefined : 0.9, color: "line", w: 2.4, k: 0.72 })}
      {h > 1 && d.line([[x, fy], [x, fy - 10]], { color: "line", w: 2.4 })}
      {lit && h > 1 && <>
        <ellipse cx={x + sway} cy={fy - 30} rx={22} ry={30} fill={d.col("gold")} fillOpacity={0.18} />
        {d.curve([[x + sway, fy - 50], [x + 9 + sway * 0.5, fy - 26], [x, fy - 12], [x - 9 + sway * 0.5, fy - 26]], { closed: true, fill: "pig:yellow", color: "gold", w: 1.8 })}
        {d.curve([[x + sway * 0.6, fy - 36], [x + 4, fy - 22], [x, fy - 15], [x - 4, fy - 22]], { closed: true, fill: "pig:red", fo: 0.8, color: "pig:red", w: 1 })}
      </>}
    </g>
  );
}
/** 뱀(85) — 몸이 지나는 점들(머리 = 마지막 점), w = 몸 굵기, o.p 그려진 정도 */
export function Snake(d, pts, w, o = {}) {
  const { op = 1, p = 1, color = "pig:verdi" } = o;
  if (pts.length < 2) return null;
  const head = pts[pts.length - 1], prev = pts[pts.length - 2];
  const a = Math.atan2(head[1] - prev[1], head[0] - prev[0]);
  return (
    <g opacity={op}>
      {d.curve(pts, { color, w: w * 1.0, p, prof: "taper" })}
      {d.curve(pts, { color: "line", w: 1.4, p, dash: d.art ? undefined : "2 10", op: d.art ? 0.3 : 0.6 })}
      {p >= 0.98 && <g>
        {d.curve([[head[0] + Math.cos(a) * w * 1.1, head[1] + Math.sin(a) * w * 1.1], [head[0] + Math.cos(a + 1.8) * w * 0.8, head[1] + Math.sin(a + 1.8) * w * 0.8], [head[0] - Math.cos(a) * w * 0.4, head[1] - Math.sin(a) * w * 0.4], [head[0] + Math.cos(a - 1.8) * w * 0.8, head[1] + Math.sin(a - 1.8) * w * 0.8]], { closed: true, fill: color, color: "line", w: 2 })}
        <circle cx={head[0] + Math.cos(a - 0.7) * w * 0.45} cy={head[1] + Math.sin(a - 0.7) * w * 0.45} r={w * 0.13} fill={d.col("pig:dark")} />
      </g>}
    </g>
  );
}

/* ══════════ 중1-2 물건 ══════════ */
/** 붓펜(66) — at = 붓끝, s = 길이, rot 도(0 이면 붓끝이 왼쪽 아래, 몸통이 오른쪽 위로 비스듬히) */
export function BrushPen(d, at, s, o = {}) {
  const { op = 1, rot = 0 } = o;
  const M = frame(at, s, -50 + rot);
  return (
    <g opacity={op}>
      {d.poly(M.all([[0.27, -0.05], [1, -0.056], [1, 0.056], [0.27, 0.05]]), { fill: "pig:red", color: "line", w: 2.2 })}
      {d.poly(M.all([[0.18, -0.062], [0.27, -0.062], [0.27, 0.062], [0.18, 0.062]]), { fill: "pig:metal", color: "line", w: 1.8 })}
      {d.curve(M.all([[0, 0], [0.07, -0.036], [0.18, -0.058], [0.18, 0.058], [0.07, 0.036]]), { closed: true, fill: "pig:dark", fo: d.art ? 1 : 0.8, color: "line", w: 1.8 })}
    </g>
  );
}
/** 위에서 본 문짝(67) — at = 경첩, len(px), ang 도(0 = 닫힘 · 오른쪽, + 면 위쪽으로 열림) */
export function Door(d, at, len, o = {}) {
  const { ang = 0, op = 1, th = 20 } = o;
  const M = frame(at, 1, -ang);
  return (
    <g opacity={op}>
      {d.poly(M.all([[0, -th / 2], [len, -th / 2], [len, th / 2], [0, th / 2]]), { fill: "pig:wood", color: "line", w: 2.4 })}
      {d.circle(M([len - 30, -th / 2 - 9]), 8, { fill: "pig:ochre", color: "line", w: 1.8, k: 0.6 })}
      {d.circle(at, 10, { fill: "pig:metal", color: "line", w: 2 })}
    </g>
  );
}
/** 나무 사다리(69) — a → b 를 따라 눕힌 사다리, w 폭(px), n 가로대 수 */
export function Ladder(d, a, b, o = {}) {
  const { w = 48, n = 9, op = 1 } = o;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]];
  const off = (p, k) => [p[0] + nn[0] * k, p[1] + nn[1] * k];
  return (
    <g opacity={op}>
      {Array.from({ length: n }, (_, i) => {
        const k = (i + 0.5) / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
        return <g key={i}>{d.line([off(p, -w / 2), off(p, w / 2)], { color: "pig:wood", w: 7 })}</g>;
      })}
      {[-1, 1].map((sg) => <g key={sg}>{d.line([off(a, (sg * w) / 2), off(b, (sg * w) / 2)], { color: "pig:wood", w: 10 })}{d.line([off(a, (sg * w) / 2), off(b, (sg * w) / 2)], { color: "line", w: 1.6, op: 0.8 })}</g>)}
    </g>
  );
}
/** 별 꼭짓점(바깥 R · 안 r, n 갈래, 위가 꼭짓점) */
export const starPts = (c, R, r = R * 0.48, n = 5, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = rad(-90 + rot + (180 / n) * i), rr = i % 2 ? r : R; return [c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]; });
/** 쿠키 틀(별 · 금속 테) — at = 가운데, R 크기 */
export function StarCutter(d, at, R, o = {}) {
  const { op = 1 } = o;
  return (
    <g opacity={op}>
      {d.poly(starPts(at, R), { color: "pig:metal", w: 9 })}
      {d.poly(starPts(at, R), { color: "line", w: 2.2 })}
      {d.poly(starPts([at[0], at[1] - 8], R), { color: "line", w: 1.4, op: 0.6 })}
    </g>
  );
}
/** 별 쿠키 — at = 가운데, R 크기, bake 0~1(구워진 정도) */
export function StarCookie(d, at, R, o = {}) {
  const { op = 1, bake = 1 } = o;
  return <g opacity={op}>{d.poly(starPts(at, R), { fill: bake > 0.5 ? "pig:ochre" : "pig:paper", k: bake > 0.5 ? 0.6 : 0.5, color: "line", w: 2.2 })}</g>;
}
/** 접부채(75) — at = 사북(중심), r 반지름, open 펼친 각(도), dir 가운데 방향(도 · 수학 각) */
export function Fan(d, at, r, o = {}) {
  const { open = 120, dir = 90, ribs = 11, op = 1, inner = 0.36, leaf = "pig:paper" } = o;
  const a0 = dir - open / 2;
  const Pp = (ang, rr) => [at[0] + rr * Math.cos(rad(ang)), at[1] - rr * Math.sin(rad(ang))];
  const n = Math.max(6, Math.round(open / 5));
  const outer = Array.from({ length: n + 1 }, (_, i) => Pp(a0 + (open * i) / n, r));
  const innerA = Array.from({ length: n + 1 }, (_, i) => Pp(a0 + open - (open * i) / n, r * inner));
  return (
    <g opacity={op}>
      {open > 0.5 && d.fillShape([...outer, ...innerA], { color: leaf, k: 0.55, fo: d.art ? undefined : 0.75 })}
      {open > 0.5 && Array.from({ length: ribs }, (_, i) => { const ang = a0 + (open * i) / (ribs - 1); return <g key={`f${i}`}>{d.line([Pp(ang, r * inner), Pp(ang, r)], { color: "soft", w: 1.2, op: 0.55 })}</g>; })}
      {Array.from({ length: ribs }, (_, i) => { const ang = a0 + (open * i) / (ribs - 1), edge = i === 0 || i === ribs - 1; return <g key={i}>{d.line([at, Pp(ang, edge ? r : r * inner + 4)], { color: "pig:wood", w: edge ? 5 : 3.4 })}</g>; })}
      {open > 0.5 && d.curve(outer, { color: "line", w: 2.4 })}
      {d.circle(at, 8, { fill: "pig:ochre", color: "line", w: 2, k: 0.6 })}
    </g>
  );
}
/** 종이 원뿔컵(80) — at = 뾰족한 끝(아래), w 입구 폭, h 높이, o.level 0~1 물 높이(부피 아님 · 높이 비율) */
export function ConeCup(d, at, w, h, o = {}) {
  const { op = 1, level = 0, liquid = "pig:lapis", tilt = 0 } = o;
  const M = frame(at, 1, tilt);
  const rim = Array.from({ length: 17 }, (_, i) => { const a = (Math.PI * 2 * i) / 16; return M([(w / 2) * Math.cos(a), -h + (w * 0.12) * Math.sin(a)]); });
  const lh = h * level, lw = (w / 2) * level;
  return (
    <g opacity={op}>
      {level > 0.01 && d.fillShape(M.all([[0, 0], [lw, -lh], [-lw, -lh]]), { color: liquid, fo: d.art ? undefined : 0.42 })}
      {d.line(M.all([[-w / 2, -h], [0, 0], [w / 2, -h]]), { color: "line", w: 2.6 })}
      {d.curve(rim, { closed: true, color: "line", w: 2.2 })}
    </g>
  );
}
/** 귤(81) — at = 가운데, s 지름, o.peeled 0~1(껍질 벗김 — 속살 색으로) */
export function Tangerine(d, at, s, o = {}) {
  const { op = 1, peeled = 0 } = o;
  return (
    <g opacity={op}>
      {d.circle(at, s / 2, { fill: "pig:ochre", k: lerp(0.62, 0.3, peeled), color: "line", w: 2.6 })}
      {peeled > 0.05 && Array.from({ length: 8 }, (_, i) => { const a = rad(i * 45); return <g key={i}>{d.line([at, [at[0] + (s / 2) * 0.92 * Math.cos(a), at[1] + (s / 2) * 0.92 * Math.sin(a)]], { color: "line", w: 1.4, op: 0.5 * peeled })}</g>; })}
      {peeled < 0.95 && d.curve([[at[0] + 2, at[1] - s / 2], [at[0] + s * 0.16, at[1] - s * 0.66], [at[0] + s * 0.3, at[1] - s * 0.6], [at[0] + s * 0.12, at[1] - s * 0.5]], { closed: true, fill: "pig:green", color: "line", w: 1.8, op: 1 - peeled })}
    </g>
  );
}
/** 줄기(83) — base = 밑동, h 높이 */
export function Stem(d, base, h, o = {}) {
  const { op = 1, p = 1 } = o;
  return <g opacity={op}>{d.line([base, [base[0], base[1] - h]], { color: "pig:green", w: 9, p })}{d.line([base, [base[0], base[1] - h]], { color: "line", w: 1.4, p, op: 0.7 })}</g>;
}
/** 잎 한 장(84) — at = 잎자루 끝(줄기에 붙는 곳), s 길이, rot 도(0 = 오른쪽으로) */
export function Leaf(d, at, s, o = {}) {
  const { op = 1, rot = 0 } = o;
  const M = frame(at, s, rot);
  return (
    <g opacity={op}>
      {d.line(M.all([[0, 0], [0.22, 0]]), { color: "line", w: 2.2 })}
      {d.curve(M.all([[0.2, 0], [0.5, -0.24], [0.86, -0.12], [1, 0], [0.86, 0.12], [0.5, 0.24]]), { closed: true, fill: "pig:green", color: "line", w: 2 })}
      {d.line(M.all([[0.24, 0], [0.92, 0]]), { color: "line", w: 1.2, op: 0.6 })}
    </g>
  );
}

/* ══════════ 중3-2 물건 ══════════ */
/** 활(시위 걸린 각궁, 세워 든 모습) — c 원의 중심, R 반지름, a0 · a1 활 끝 각(도 · 수학 각), o.pull 0~1 시위 당김 */
export function Bow(d, c, R, a0, a1, o = {}) {
  const { op = 1, pull = 0, string = true } = o;
  const Pp = (a, r = R) => [c[0] + r * Math.cos(rad(a)), c[1] - r * Math.sin(rad(a))];
  const arc = Array.from({ length: 21 }, (_, i) => Pp(a0 + ((a1 - a0) * i) / 20));
  const tipA = Pp(a0), tipB = Pp(a1);
  const mid = [(tipA[0] + tipB[0]) / 2, (tipA[1] + tipB[1]) / 2], pullTo = [mid[0] + pull * 80, mid[1]];
  return (
    <g opacity={op}>
      {d.curve(arc, { color: "pig:wood", w: 13 })}
      {d.curve(arc, { color: "line", w: 1.6, op: 0.7 })}
      {d.poly([[Pp((a0 + a1) / 2, R - 9)[0] - 8, Pp((a0 + a1) / 2)[1] - 22], [Pp((a0 + a1) / 2, R - 9)[0] + 8, Pp((a0 + a1) / 2)[1] - 22], [Pp((a0 + a1) / 2, R - 9)[0] + 8, Pp((a0 + a1) / 2)[1] + 22], [Pp((a0 + a1) / 2, R - 9)[0] - 8, Pp((a0 + a1) / 2)[1] + 22]], { fill: "pig:red", w: 1.8 })}
      {string && d.line(pull > 0.01 ? [tipA, pullTo, tipB] : [tipA, tipB], { color: "ink", w: 2.2 })}
    </g>
  );
}
/** 가위 한쪽 날(+ 손잡이 고리) — piv = 사북, len 날 길이(px), ang 날 방향(도 · 수학 각) */
export function ScissorBlade(d, piv, len, ang, o = {}) {
  const { op = 1, ring = 70, color = "pig:metal" } = o;
  const u = [Math.cos(rad(ang)), -Math.sin(rad(ang))], n = [-u[1], u[0]];
  const at = (s, k) => [piv[0] + u[0] * s + n[0] * k, piv[1] + u[1] * s + n[1] * k];
  const blade = [at(-6, -12), at(len * 0.5, -11), at(len, -1), at(len, 2), at(len * 0.5, 9), at(-6, 10)];
  const rc = at(-ring - 34, 0);
  return (
    <g opacity={op}>
      {d.line([at(-8, 0), at(-ring, 0)], { color: "pig:dark", w: 12 })}
      {d.circle(rc, 34, { color: d.art ? "pig:red" : "coral", w: 9 })}
      {d.poly(blade, { fill: color, w: 2.2 })}
      {d.circle(piv, 7, { fill: "pig:ochre", color: "line", w: 2, k: 0.6 })}
    </g>
  );
}
/** 나무 수레바퀴 — c 가운데, R 반지름, spin 도 */
export function Wheel(d, c, R, o = {}) {
  const { op = 1, spin = 0, spokes = 8 } = o;
  return (
    <g opacity={op}>
      {d.circle(c, R, { color: "pig:wood", w: 16 })}
      {d.circle(c, R, { color: "line", w: 1.6, op: 0.7 })}
      {Array.from({ length: spokes }, (_, i) => { const a = rad(spin + (360 / spokes) * i); return <g key={i}>{d.line([c, [c[0] + (R - 6) * Math.cos(a), c[1] + (R - 6) * Math.sin(a)]], { color: "pig:wood", w: 6 })}</g>; })}
      {d.circle(c, R * 0.13, { fill: "pig:ochre", color: "line", w: 2.2, k: 0.55 })}
    </g>
  );
}
/** 과녁판 — c 가운데, R 반지름 */
export function Target(d, c, R, o = {}) {
  const { op = 1 } = o;
  const rings = [1, 0.8, 0.6, 0.4, 0.2], cols = ["pig:white", "pig:dark", "pig:lapis", "pig:red", "pig:yellow"];
  return (
    <g opacity={op}>
      {rings.map((k, i) => <g key={i}>{d.circle(c, R * k, { fill: cols[i], k: d.art ? [0.55, 0.15, 0.5, 0.55, 0.65][i] : undefined, fo: d.art ? undefined : 0.28, color: "line", w: 1.8 })}</g>)}
    </g>
  );
}

/* ══════════ 고3-3 물건 ══════════ */
/** 손전등(132) — at = 렌즈 가운데, s = 길이, rot 도(0 이면 오른쪽을 비춤 · −면 위로 듦). o.on 0~1 켜짐 */
export function Flashlight(d, at, s, o = {}) {
  const { rot = 0, op = 1, on = 0 } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s, rot);
  return (
    <g opacity={op}>
      {d.poly(M.all([[-0.3, -0.115], [-0.95, -0.105], [-0.95, 0.105], [-0.3, 0.115]]), { fill: "pig:lapis", color: "line", w: 2.4 })}
      {[-0.84, -0.77, -0.7].map((u, i) => <g key={i}>{d.line(M.all([[u, -0.1], [u, 0.1]]), { color: "line", w: 1.6, op: 0.6 })}</g>)}
      {d.poly(M.all([[-1, -0.115], [-0.95, -0.115], [-0.95, 0.115], [-1, 0.115]]), { fill: "pig:dark", color: "line", w: 2 })}
      {d.poly(M.all([[-0.56, -0.11], [-0.44, -0.11], [-0.44, -0.165], [-0.56, -0.165]]), { fill: "pig:red", color: "line", w: 1.8 })}
      {d.poly(M.all([[0, -0.19], [-0.3, -0.125], [-0.3, 0.125], [0, 0.19]]), { fill: "pig:metal", color: "line", w: 2.4 })}
      {on > 0 && <circle cx={at[0]} cy={at[1]} r={s * 0.22} fill={d.col("gold")} fillOpacity={0.3 * on} />}
      {d.line(M.all([[0.012, -0.18], [0.012, 0.18]]), { color: on > 0.5 ? "gold" : "line", w: 4.4 })}
    </g>
  );
}
/** 등대(125) — at = 바닥 가운데, s = 높이. o.lit 0~1 불빛 */
export function Lighthouse(d, at, s, o = {}) {
  const { op = 1, lit = 0 } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  const hw = (v) => 0.16 - 0.06 * (-v / 0.72);
  const band = (v0, v1) => M.all([[-hw(v0), v0], [hw(v0), v0], [hw(v1), v1], [-hw(v1), v1]]);
  const lamp = M([0, -0.83]);
  return (
    <g opacity={op}>
      {lit > 0 && <circle cx={lamp[0]} cy={lamp[1]} r={s * 0.34} fill={d.col("gold")} fillOpacity={0.28 * lit} />}
      {d.fillShape(band(0, -0.72), { color: "pig:white", k: 0.7 })}
      {d.fillShape(band(-0.14, -0.28), { color: "pig:red", k: 0.66 })}
      {d.fillShape(band(-0.42, -0.56), { color: "pig:red", k: 0.66 })}
      {d.line(band(0, -0.72), { closed: true, color: "line", w: 2.4 })}
      {d.poly(M.all([[-0.16, -0.72], [0.16, -0.72], [0.16, -0.765], [-0.16, -0.765]]), { fill: "pig:dark", color: "line", w: 2 })}
      {d.poly(M.all([[-0.085, -0.765], [0.085, -0.765], [0.085, -0.9], [-0.085, -0.9]]), { fill: lit > 0.3 ? "pig:yellow" : "pig:metal", k: lit > 0.3 ? 0.85 : undefined, color: "line", w: 2 })}
      {d.poly(M.all([[-0.12, -0.9], [0.12, -0.9], [0, -1]]), { fill: "pig:red", color: "line", w: 2 })}
    </g>
  );
}
/** 젓가락(133) — 굵은 끝 a → 가는 끝 b(무대 좌표), w 굵은 끝 폭(px) */
export function Stick(d, a, b, o = {}) {
  const { op = 1, w = 12, color = "pig:wood" } = o;
  if (op <= 0.001) return null;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  const q = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
  const band = [a[0] + (b[0] - a[0]) * 0.16, a[1] + (b[1] - a[1]) * 0.16];
  return (
    <g opacity={op}>
      {d.poly([q(a, w / 2), q(b, w * 0.18), q(b, -w * 0.18), q(a, -w / 2)], { fill: color, color: "line", w: 2 })}
      {d.line([q(band, w * 0.44), q(band, -w * 0.44)], { color: "pig:red", w: 4 })}
    </g>
  );
}
/** 표지 기둥(42) — 밑 base → 꼭대기 top(무대 좌표), w 폭(px). 붉은 띠 두 줄 · 둥근 머리 */
export function Post(d, base, top, o = {}) {
  const { op = 1, w = 14 } = o;
  if (op <= 0.001) return null;
  const at = (k) => [base[0] + (top[0] - base[0]) * k, base[1] + (top[1] - base[1]) * k];
  return (
    <g opacity={op}>
      {d.line([base, top], { color: "pig:white", w })}
      {d.line([at(0.56), at(0.7)], { color: "pig:red", w })}
      {d.line([at(0.82), at(0.94)], { color: "pig:red", w })}
      {d.circle(top, w * 0.62, { fill: "pig:ochre", color: "line", w: 2, k: 0.6 })}
    </g>
  );
}
/** 작은 새(45) — at = 몸 가운데, s = 몸길이, o.flap 날갯짓 위상(0~1), o.face 1 오른쪽 · −1 왼쪽 */
export function Bird(d, at, s, o = {}) {
  const { op = 1, flap = 0, face = 1 } = o;
  if (op <= 0.001) return null;
  const M = (p) => [at[0] + p[0] * s * face, at[1] + p[1] * s];
  const wy = Math.sin(flap * Math.PI * 2);
  const body = [[-0.48, 0.02], [-0.24, -0.15], [0.16, -0.17], [0.4, -0.08], [0.44, 0.06], [0.18, 0.17], [-0.2, 0.15]].map(M);
  const wing = [[-0.16, -0.05], [0.14, -0.07], [-0.02 - 0.08 * wy, -0.08 - 0.42 * wy], [-0.3, -0.06 - 0.3 * wy]].map(M);
  return (
    <g opacity={op}>
      {d.poly([[-0.44, -0.02], [-0.78, -0.16], [-0.74, 0.1]].map(M), { fill: "pig:lapis", color: "line", w: 1.8 })}
      {d.curve(body, { closed: true, fill: "pig:lapis", color: "line", w: 2 })}
      {d.circle(M([0.42, -0.13]), s * 0.15, { fill: "pig:lapis", color: "line", w: 2 })}
      {d.poly([[0.55, -0.16], [0.72, -0.11], [0.55, -0.07]].map(M), { fill: "pig:yellow", color: "line", w: 1.6, k: 0.8 })}
      {d.dot(M([0.46, -0.16]), { r: Math.max(2, s * 0.035), color: d.art ? "ink" : "pig:dark" })}
      {d.curve(wing, { closed: true, fill: "pig:verdi", color: "line", w: 1.8 })}
    </g>
  );
}
/** 풍선 — at = 풍선 가운데, s = 지름. 매듭은 balloonKnot(at, s) */
export function Balloon(d, at, s, o = {}) {
  const { op = 1, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const r = s / 2;
  const pts = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, k = 1 + 0.12 * Math.max(0, Math.sin(a)); return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a) * 1.1 * k]; });
  const kn = balloonKnot(at, s);
  return (
    <g opacity={op}>
      {d.curve(pts, { closed: true, fill: color, color: "line", w: 2.2, k: 0.62 })}
      {d.poly([[kn[0] - 6, kn[1] + 2], [kn[0], kn[1] - 6], [kn[0] + 6, kn[1] + 2]], { fill: color, color: "line", w: 1.6, k: 0.62 })}
      <ellipse cx={at[0] - r * 0.36} cy={at[1] - r * 0.4} rx={r * 0.15} ry={r * 0.26} fill="#fff" fillOpacity={d.art ? 0.3 : 0.6} transform={`rotate(-25 ${at[0] - r * 0.36} ${at[1] - r * 0.4})`} />
    </g>
  );
}
export const balloonKnot = (at, s) => [at[0], at[1] + s * 0.5 * 1.24 + 4];
/** 화살(135) — 꼬리 a → 촉 b(무대 좌표). o.fl 깃 색, o.color 살대 색, o.w 살대 굵기 */
export function Arrow(d, a, b, o = {}) {
  const { op = 1, color = "pig:wood", fl = "pig:red", w = 6, head } = o;
  if (op <= 0.001) return null;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 3) return null;
  const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]];
  const at = (s, k) => [a[0] + u[0] * s + n[0] * k, a[1] + u[1] * s + n[1] * k];
  const hl = head ?? Math.min(30, L * 0.3), hw = hl * 0.46;
  const fL = Math.min(38, L * 0.28), fw = Math.min(13, 5 + L * 0.035);
  return (
    <g opacity={op}>
      {[1, -1].map((sg) => <g key={sg}>{d.poly([at(1, sg * 2), at(fL * 0.3, sg * fw), at(fL, sg * fw * 0.85), at(fL * 0.92, sg * 2)], { fill: fl, color: "line", w: 1.4 })}</g>)}
      {d.line([at(0, 0), at(L - hl * 0.7, 0)], { color, w })}
      {d.poly([at(L, 0), at(L - hl, hw), at(L - hl * 0.72, 0), at(L - hl, -hw)], { fill: "pig:metal", color: "line", w: 1.8 })}
    </g>
  );
}

/* ══════════ 고1-2 물건 ══════════ */
/** 깃발 — at = 깃대 밑, s = 높이, o.wave 펄럭임 위상(0~1), o.color */
export function Flag(d, at, s, o = {}) {
  const { op = 1, wave = 0, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const top = [at[0], at[1] - s], w = Math.sin(wave * Math.PI * 2) * s * 0.035;
  return (
    <g opacity={op}>
      {d.poly([top, [top[0] + s * 0.26, top[1] + s * 0.06 + w], [top[0] + s * 0.5, top[1] + s * 0.14 - w], [top[0], top[1] + s * 0.3]], { fill: color, color: "line", w: 2 })}
      {d.line([at, top], { color: "pig:wood", w: 5 })}
      {d.circle(top, 5, { fill: "pig:ochre", color: "line", w: 1.6, k: 0.6 })}
    </g>
  );
}
/** 강아지(옆모습) — at = 발 바닥 가운데, s = 몸길이(px), o.face 1 오른쪽 · −1 왼쪽, o.run 달리기 위상(0~1, 없으면 서 있음) */
export function Puppy(d, at, s, o = {}) {
  const { op = 1, face = 1, run = null, color = "pig:ochre" } = o;
  if (op <= 0.001) return null;
  const M = (p) => [at[0] + p[0] * s * face, at[1] + p[1] * s];
  const ph = run == null ? 0 : Math.sin(run * Math.PI * 2), lw = Math.max(3, s * 0.07);
  const body = [[-0.42, -0.44], [-0.1, -0.52], [0.3, -0.5], [0.44, -0.38], [0.38, -0.24], [-0.1, -0.22], [-0.42, -0.27]].map(M);
  return (
    <g opacity={op}>
      {[[-0.3, 0.1], [-0.18, -0.1], [0.2, -0.1], [0.32, 0.1]].map(([x, k], i) => <g key={i}>{d.line([M([x, -0.3]), M([x + k * ph, 0])], { color: "line", w: lw })}</g>)}
      {d.line([M([-0.38, -0.42]), M([-0.6, -0.64 + ph * 0.05])], { color, w: lw })}
      {d.curve(body, { closed: true, fill: color, color: "line", w: 2 })}
      {d.circle(M([0.5, -0.62]), s * 0.17, { fill: color, color: "line", w: 2 })}
      {d.poly([M([0.6, -0.66]), M([0.8, -0.6]), M([0.78, -0.5]), M([0.6, -0.5])], { fill: "pig:paper", color: "line", w: 1.6, k: 0.6 })}
      {d.dot(M([0.79, -0.58]), { r: Math.max(2.4, s * 0.035), color: "pig:dark" })}
      {d.poly([M([0.4, -0.74]), M([0.5, -0.76]), M([0.42, -0.56])], { fill: "pig:wood", color: "line", w: 1.6, k: 0.5 })}
      {d.dot(M([0.56, -0.68]), { r: Math.max(2, s * 0.028), color: d.art ? "ink" : "pig:dark" })}
      {d.line([M([0.36, -0.52]), M([0.4, -0.4])], { color: "pig:red", w: Math.max(3, s * 0.055) })}
    </g>
  );
}
export const puppyCollar = (at, s, face = 1) => [at[0] + 0.38 * s * face, at[1] - 0.46 * s];
/** 거울 — a → b 를 따라 세운 거울 띠(무대 좌표), w 두께(px) */
export function Mirror(d, a, b, o = {}) {
  const { op = 1, w = 16 } = o;
  if (op <= 0.001) return null;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  const q = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k], at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  return (
    <g opacity={op}>
      {d.poly([q(a, w / 2), q(b, w / 2), q(b, -w / 2), q(a, -w / 2)], { fill: "pig:lapis", k: 0.55, fo: d.art ? undefined : 0.35, color: "pig:wood", w: 4 })}
      {[[0.18, 0.24], [0.56, 0.6]].map(([k0, k1], i) => <g key={i}>{d.line([q(at(k0), -w * 0.3), q(at(k1), w * 0.3)], { color: "#fff", w: 2, op: d.art ? 0.4 : 0.85 })}</g>)}
    </g>
  );
}
/** 마트료시카 — at = 바닥 가운데, s = 높이, o.color 옷 색 */
export function Doll(d, at, s, o = {}) {
  const { op = 1, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  const body = M.all([[-0.3, 0], [-0.37, -0.22], [-0.33, -0.46], [-0.23, -0.62], [-0.21, -0.8], [-0.12, -0.94], [0, -0.98], [0.12, -0.94], [0.21, -0.8], [0.23, -0.62], [0.33, -0.46], [0.37, -0.22], [0.3, 0]]);
  const oval = (cx, cy, rx, ry) => Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return M([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); });
  return (
    <g opacity={op}>
      {d.curve(body, { closed: true, fill: color, color: "line", w: 2.2 })}
      {d.curve(oval(0, -0.3, 0.24, 0.22), { closed: true, fill: "pig:paper", color: "line", w: 1.6, k: 0.72 })}
      {d.curve(oval(0, -0.76, 0.14, 0.13), { closed: true, fill: "pig:paper", color: "line", w: 1.6, k: 0.78 })}
      {[-0.05, 0.05].map((x) => <g key={x}>{d.dot(M([x, -0.77]), { r: Math.max(1.6, s * 0.014), color: "pig:dark" })}</g>)}
      {d.dot(M([0, -0.71]), { r: Math.max(1.6, s * 0.012), color: "pig:red" })}
    </g>
  );
}
/** 꼬리표 — at = 한가운데, s = 폭, o.label, o.color */
export function Tag(d, at, s, o = {}) {
  const { op = 1, label, color = "pig:yellow" } = o;
  if (op <= 0.001) return null;
  const h = s * 0.52, x0 = at[0] - s / 2, y0 = at[1] - h / 2;
  return (
    <g opacity={op}>
      {d.poly([[x0 + s * 0.22, y0], [x0 + s, y0], [x0 + s, y0 + h], [x0 + s * 0.22, y0 + h], [x0, at[1]]], { fill: color, k: 0.62, color: "line", w: 1.8 })}
      {d.circle([x0 + s * 0.17, at[1]], s * 0.05, { color: "line", w: 1.4 })}
      {label && d.word([at[0] + s * 0.1, at[1]], label, { size: h * 0.62, color: d.art ? "pig:dark" : "ink", halo: false })}
    </g>
  );
}
/** 조약돌 — at = 한가운데, s = 폭 */
export function Pebble(d, at, s, o = {}) {
  const { op = 1, rot = 0 } = o;
  if (op <= 0.001) return null;
  const pts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, r = 1 + 0.08 * Math.sin(i * 2.3); return [at[0] + (s / 2) * r * Math.cos(a + rot), at[1] + (s / 3) * r * Math.sin(a + rot)]; });
  return <g opacity={op}>{d.curve(pts, { closed: true, fill: "pig:metal", color: "line", w: 1.8, k: 0.5 })}<ellipse cx={at[0] - s * 0.14} cy={at[1] - s * 0.1} rx={s * 0.12} ry={s * 0.05} fill="#fff" fillOpacity={d.art ? 0.25 : 0.6} /></g>;
}
/** 극장 좌석 — at = 바닥 가운데, s = 높이, o.label 번호 */
export function Seat(d, at, s, o = {}) {
  const { op = 1, label, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  return (
    <g opacity={op}>
      {d.line(M.all([[-0.24, -0.3], [-0.24, 0]]), { color: "pig:metal", w: 5 })}{d.line(M.all([[0.24, -0.3], [0.24, 0]]), { color: "pig:metal", w: 5 })}
      {d.poly(M.all([[-0.32, -0.42], [0.32, -0.42], [0.36, -1], [-0.36, -1]]), { fill: color, color: "line", w: 2.2 })}
      {d.poly(M.all([[-0.4, -0.28], [0.4, -0.28], [0.36, -0.46], [-0.36, -0.46]]), { fill: color, k: 0.52, color: "line", w: 2 })}
      {label && d.word(M([0, -0.72]), label, { size: s * 0.3, color: "ink" })}
    </g>
  );
}
/** 착즙기 — at = 바닥 가운데, s = 높이, o.label 기계 이름 */
export function Juicer(d, at, s, o = {}) {
  const { op = 1, label = "f", spin = 0 } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  return (
    <g opacity={op}>
      {d.poly(M.all([[-0.4, 0], [0.4, 0], [0.34, -0.56], [-0.34, -0.56]]), { fill: "pig:verdi", color: "line", w: 2.4 })}
      {d.poly(M.all([[0.32, -0.32], [0.58, -0.26], [0.58, -0.18], [0.34, -0.2]]), { fill: "pig:metal", color: "line", w: 1.8 })}
      {d.poly(M.all([[-0.44, -0.56], [0.44, -0.56], [0.3, -0.74], [-0.3, -0.74]]), { fill: "pig:metal", color: "line", w: 2.2 })}
      {d.poly(M.all([[-0.13, -0.74], [0.13, -0.74], [0.02 * Math.sin(spin), -0.98]]), { fill: "pig:metal", k: 0.62, color: "line", w: 2 })}
      {label && d.label(M([0, -0.27]), label, { size: s * 0.3, color: "ink" })}
    </g>
  );
}

/* ══════════ 중1-1 물건 ══════════ */
/** 보따리 — at = 바닥 가운데, s = 폭, o.tight 0(느슨) ~ 1(꽉 묶임), o.wraps 감긴 실 줄 수 */
export function Bundle(d, at, s, o = {}) {
  const { op = 1, tight = 0, wraps = 0, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const k = 1 - 0.3 * tight, w = s * k, h = s * (0.62 - 0.06 * tight);
  const [x, y] = at;
  const body = [[x - w * 0.5, y], [x - w * 0.56, y - h * 0.4], [x - w * 0.34, y - h * 0.86], [x, y - h], [x + w * 0.34, y - h * 0.86], [x + w * 0.56, y - h * 0.4], [x + w * 0.5, y]];
  const knot = [x, y - h - s * 0.06];
  return (
    <g opacity={op}>
      {d.curve(body, { closed: true, fill: color, color: "line", w: 2.4 })}
      {d.poly([[knot[0] - s * 0.08, knot[1] + s * 0.06], [knot[0] - s * (0.24 - 0.12 * tight), knot[1] - s * 0.12], [knot[0], knot[1]], [knot[0] + s * (0.24 - 0.12 * tight), knot[1] - s * 0.12], [knot[0] + s * 0.08, knot[1] + s * 0.06]], { fill: color, color: "line", w: 2 })}
      {Array.from({ length: wraps }, (_, i) => { const yy = y - h * (0.25 + 0.5 * (i / Math.max(1, wraps - 1))); const ww = w * (0.52 - 0.1 * Math.abs(i / Math.max(1, wraps - 1) - 0.5)); return <g key={i}>{d.line([[x - ww, yy + 4], [x + ww, yy - 4]], { color: "pig:white", w: 3 })}</g>; })}
    </g>
  );
}
/** 실 뭉치 — at = 한가운데, s = 지름, o.color */
export function Yarn(d, at, s, o = {}) {
  const { op = 1, color = "pig:white" } = o;
  if (op <= 0.001) return null;
  const r = s / 2;
  return (
    <g opacity={op}>
      {d.circle(at, r, { fill: color, color: "line", w: 2.2, k: color === "pig:white" ? 0.8 : 0.62 })}
      {[-0.5, -0.15, 0.2, 0.5].map((v, i) => <g key={i}>{d.curve([[at[0] - r * Math.sqrt(1 - v * v) * 0.92, at[1] + r * v - r * 0.15], [at[0], at[1] + r * v + r * 0.12], [at[0] + r * Math.sqrt(1 - v * v) * 0.92, at[1] + r * v - r * 0.15]], { color: "line", w: 1.4, op: 0.55 })}</g>)}
      {d.curve([[at[0] + r * 0.7, at[1] + r * 0.5], [at[0] + r * 1.1, at[1] + r * 0.8], [at[0] + r * 1.5, at[1] + r * 0.7]], { color: d.art ? color : "line", w: 2.4 })}
    </g>
  );
}
/** 부엌칼 — at = 칼끝, len(px), rot 도(0 = 칼끝이 아래, 날이 왼쪽) */
export function Knife(d, at, len, o = {}) {
  const { op = 1, rot = 0 } = o;
  if (op <= 0.001) return null;
  const M = frame(at, len, rot);
  return (
    <g opacity={op}>
      {d.poly(M.all([[0, 0], [-0.13, -0.08], [-0.13, -0.62], [0.02, -0.62], [0.02, -0.1]]), { fill: "pig:metal", color: "line", w: 2 })}
      {d.poly(M.all([[-0.1, -0.62], [0.0, -0.62], [0.0, -1], [-0.1, -1]]), { fill: "pig:wood", color: "line", w: 2 })}
    </g>
  );
}
/** 톱니바퀴 — c 가운데, R 피치 반지름, n 이 수, rot 도, o.mark 표시 이(0번) 색 */
export function Gear(d, c, R, n, o = {}) {
  const { op = 1, rot = 0, color = "pig:metal", mark = "pig:red" } = o;
  if (op <= 0.001) return null;
  const tooth = Math.PI / n, pts = [];
  for (let i = 0; i < n; i++) {
    const a = rad(rot) + (i * 2 * Math.PI) / n;
    for (const [da, rr] of [[-tooth * 0.55, R - 9], [-tooth * 0.3, R + 9], [tooth * 0.3, R + 9], [tooth * 0.55, R - 9]]) pts.push([c[0] + rr * Math.cos(a + da), c[1] + rr * Math.sin(a + da)]);
  }
  const m = [c[0] + R * Math.cos(rad(rot)), c[1] + R * Math.sin(rad(rot))];
  return (
    <g opacity={op}>
      {d.poly(pts, { fill: color, k: 0.5, color: "line", w: 2 })}
      {d.circle(c, R * 0.45, { color: "line", w: 1.6, op: 0.6 })}
      {d.circle(c, R * 0.12, { fill: "pig:ochre", color: "line", w: 2, k: 0.6 })}
      {mark && d.circle(m, 8, { fill: mark, color: "line", w: 1.6, k: 0.8 })}
    </g>
  );
}
/** 물고기 — at = 몸 가운데, s = 길이, o.face 1 오른쪽 · −1 왼쪽, o.color */
export function Fish(d, at, s, o = {}) {
  const { op = 1, face = 1, color = "pig:ochre", label } = o;
  if (op <= 0.001) return null;
  const M = (p) => [at[0] + p[0] * s * face, at[1] + p[1] * s];
  return (
    <g opacity={op}>
      {d.poly([[-0.34, 0], [-0.56, -0.2], [-0.56, 0.2]].map(M), { fill: color, color: "line", w: 1.8 })}
      {d.curve([[-0.38, 0], [-0.1, -0.22], [0.3, -0.16], [0.46, 0], [0.3, 0.16], [-0.1, 0.22]].map(M), { closed: true, fill: color, color: "line", w: 2 })}
      {d.dot(M([0.28, -0.05]), { r: Math.max(2, s * 0.035), color: d.art ? "ink" : "pig:dark" })}
      {label && d.label(M([0, 0.02]), label, { size: s * 0.24, color: "ink", halo: true })}
    </g>
  );
}
/** 악어 머리(옆) — at = 턱 경첩, s = 길이, o.open 0~1 입 벌림, o.face 1 오른쪽으로 벌림 · −1 왼쪽 */
export function Croc(d, at, s, o = {}) {
  const { op = 1, open = 0.6, face = 1 } = o;
  if (op <= 0.001) return null;
  const a = open * 0.5, M = (p, rr = 0) => { const c = Math.cos(rr), sn = Math.sin(rr); return [at[0] + (p[0] * c - p[1] * sn) * s * face, at[1] + (p[0] * sn * face + p[1] * c) * s]; };
  const up = [[0, 0], [0.2, -0.16], [0.95, -0.1], [1, -0.02], [0.2, 0.02]].map((p) => M(p, -a * face));
  const lo = [[0, 0], [0.2, 0.14], [0.92, 0.08], [0.95, 0.0], [0.2, -0.02]].map((p) => M(p, a * face));
  const teethU = Array.from({ length: 6 }, (_, i) => { const x = 0.3 + i * 0.11; return [M([x, 0.0], -a * face), M([x + 0.04, 0.06], -a * face), M([x + 0.08, 0.0], -a * face)]; });
  return (
    <g opacity={op}>
      {d.poly([[-0.5, -0.18], [0.1, -0.2], [0.1, 0.18], [-0.5, 0.16]].map((p) => M(p)), { fill: "pig:green", color: "line", w: 2.2 })}
      {d.poly(lo, { fill: "pig:green", color: "line", w: 2.2 })}
      {d.poly(up, { fill: "pig:green", color: "line", w: 2.2 })}
      {teethU.map((tt, i) => <g key={i}>{d.poly(tt, { fill: "pig:white", k: 0.85, color: "line", w: 1 })}</g>)}
      {d.circle(M([0.24, -0.2], -a * face), s * 0.05, { fill: "pig:yellow", color: "line", w: 1.6, k: 0.8 })}
    </g>
  );
}
/** 돋보기 — at = 유리 가운데, s = 지름, rot 손잡이 방향(도) */
export function Lens(d, at, s, o = {}) {
  const { op = 1, rot = 45 } = o;
  if (op <= 0.001) return null;
  const a = rad(rot), h0 = [at[0] + (s / 2) * Math.cos(a), at[1] + (s / 2) * Math.sin(a)], h1 = [at[0] + s * 1.15 * Math.cos(a), at[1] + s * 1.15 * Math.sin(a)];
  return (
    <g opacity={op}>
      {d.line([h0, h1], { color: "pig:wood", w: s * 0.12 })}
      {d.circle(at, s / 2, { fill: "pig:lapis", fo: d.art ? 0.25 : 0.18, color: "line", w: 4 })}
      <path d={`M${at[0] - s * 0.28} ${at[1] - s * 0.05}A${s * 0.3} ${s * 0.3} 0 0 1 ${at[0] - s * 0.05} ${at[1] - s * 0.28}`} stroke="#fff" strokeOpacity={d.art ? 0.4 : 0.8} strokeWidth={3} fill="none" />
    </g>
  );
}
/** 수도꼭지 — at = 물 나오는 입, s = 크기, o.flow 0~1 물줄기, o.fall 물줄기 길이(px) */
export function Faucet(d, at, s, o = {}) {
  const { op = 1, flow = 0, fall = 120 } = o;
  if (op <= 0.001) return null;
  const [x, y] = at;
  return (
    <g opacity={op}>
      {flow > 0 && d.line([[x, y], [x, y + fall]], { color: "pig:lapis", w: 8 * flow, op: 0.8 })}
      {d.poly([[x - s * 0.9, y - s * 0.62], [x + s * 0.12, y - s * 0.62], [x + s * 0.12, y], [x - s * 0.12, y], [x - s * 0.12, y - s * 0.38], [x - s * 0.9, y - s * 0.38]], { fill: "pig:metal", color: "line", w: 2.4 })}
      {d.poly([[x - s * 0.5, y - s * 0.62], [x - s * 0.36, y - s * 0.62], [x - s * 0.36, y - s * 0.86], [x - s * 0.5, y - s * 0.86]], { fill: "pig:metal", color: "line", w: 2 })}
      {d.line([[x - s * 0.66, y - s * 0.9], [x - s * 0.2, y - s * 0.9]], { color: "pig:red", w: 8 })}
    </g>
  );
}
/** 티셔츠 — at = 한가운데, s = 폭, o.color */
export function Shirt(d, at, s, o = {}) {
  const { op = 1, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  return <g opacity={op}>{d.poly(M.all([[-0.18, -0.4], [-0.5, -0.24], [-0.4, -0.04], [-0.28, -0.1], [-0.28, 0.42], [0.28, 0.42], [0.28, -0.1], [0.4, -0.04], [0.5, -0.24], [0.18, -0.4], [0.08, -0.32], [-0.08, -0.32]]), { fill: color, color: "line", w: 2.2 })}</g>;
}
/** 바지 — at = 허리 가운데, s = 길이, o.color */
export function Pants(d, at, s, o = {}) {
  const { op = 1, color = "pig:lapis" } = o;
  if (op <= 0.001) return null;
  const M = frame(at, s);
  return <g opacity={op}>{d.poly(M.all([[-0.26, 0], [0.26, 0], [0.3, 1], [0.06, 1], [0, 0.3], [-0.06, 1], [-0.3, 1]]), { fill: color, color: "line", w: 2.2 })}</g>;
}
/** 작은 모자 — at = 챙 가운데, s = 폭, o.squash 0~1 눌림 */
export function Hat(d, at, s, o = {}) {
  const { op = 1, squash = 0, color = "pig:red" } = o;
  if (op <= 0.001) return null;
  const [x, y] = at, h = s * 0.55 * (1 - 0.75 * squash);
  return <g opacity={op}>{d.poly([[x - s * 0.3, y], [x - s * 0.26, y - h], [x + s * 0.26, y - h], [x + s * 0.3, y]], { fill: color, color: "line", w: 2 })}{d.line([[x - s * 0.5, y], [x + s * 0.5, y]], { color: d.art ? color : "line", w: 6 })}</g>;
}
