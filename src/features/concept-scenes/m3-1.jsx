// ashrain.out — 중3-1 개념 장면(움직이는 그림) — 제곱근과 실수 · 다항식의 곱셈과 인수분해 · 이차방정식 · 이차함수
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 자막 간격은 판마다 g 하나로 맞추고 그림 단계도 같은 g 로 맞물린다(parts.jsx scene2 · mkPane).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, check, cross, tv, scene2, capList } from "./parts";

/** 사발(포물선) — 좌표 사상 Q, y = a(x − p)² + q, x0..x1 */
const parab = (Q, a, p, q, x0, x1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return Q(x, a * (x - p) ** 2 + q); });
const bowl = (d, pts, math, o = {}) => (math ? d.curve(pts, { color: o.color || "teal", w: 4.4, op: o.op ?? 1, dash: o.dash })
  : <g opacity={o.op ?? 1}>{d.curve(pts, { color: o.dash ? "soft" : "pig:ochre", w: o.dash ? 3 : 13, dash: o.dash })}{!o.dash && d.curve(pts, { color: "line", w: 1.6, op: 0.7 })}</g>);
const tiles = (d, x0, y0, nx, ny, u, o = {}) => {
  const out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [[x0 + i * u, y0 - j * u], [x0 + (i + 1) * u, y0 - j * u], [x0 + (i + 1) * u, y0 - (j + 1) * u], [x0 + i * u, y0 - (j + 1) * u]];
    out.push(<g key={`${i}-${j}`} opacity={o.op ?? 1}>{d.art ? d.fillShape(q, { color: (i + j) % 2 ? "pig:ochre" : "pig:paper", k: (i + j) % 2 ? 0.4 : 0.2 }) : d.wash(q, { color: "sky", op: 1, fo: 0.14 })}{d.line(q, { closed: true, color: "line", w: 1.6, op: 0.8 })}</g>); }
  return out;
};
const plate1 = (d, x, y, w, s, o = {}) => <g opacity={o.op ?? 1}>{d.plate(x - w / 2, y - 40, w, 70, { color: o.pc })}{d.eq(x, y + 8, s, { size: o.size || 32, anchor: "middle", color: o.color || "ink" })}</g>;

/* ══════════ 01 제곱근 — 넓이에서 한 변을 거꾸로 ══════════ */
const sqDraw = (math) => (t, d, A) => {
  const u = 80, on9 = ease(t, 200, 1200), s5 = ease(t, A(1), A(1) + 900), rt = ease(t, A(3), A(3) + 800), side = Math.sqrt(5) * u;
  const Q = [560, 500], q5 = [[Q[0], Q[1]], [Q[0] + side, Q[1]], [Q[0] + side, Q[1] - side], [Q[0], Q[1] - side]];
  return <g>
    {tiles(d, 110, 500, 3, 3, u, { op: on9 })}
    {d.label([230, 540], "3", { size: 32, color: "teal", op: on9 })}{d.label([90, 380], "3", { size: 32, color: "teal", op: on9 })}
    {d.word([230, 150], "넓이 9 → 한 변 3", { size: 28, color: "soft", op: on9 })}
    <g opacity={s5}>
      {d.art ? d.fillShape(q5, { color: "pig:yellow", k: 0.3 }) : d.wash(q5, { color: "gold", op: 1, fo: 0.18 })}
      {d.line(q5, { closed: true, color: "gold", w: 3.4 })}
      {d.label([Q[0] + side / 2, Q[1] - side / 2], "넓이 5", { size: 28, color: "ink" })}
      {d.label([Q[0] + side / 2, Q[1] + 40], rt > 0.5 ? "√{5}" : "?", { size: 34, color: rt > 0.5 ? "gold" : "coral" })}
    </g>
    {d.eq(Q[0] + side / 2, 150, "□ × □ = 5", { size: 36, anchor: "middle", color: "ink", op: ease(t, A(2), A(2) + 700) * (1 - rt) })}
    {d.eq(Q[0] + side / 2, 150, "□ = √{5} ≈ 2.236", { size: 36, anchor: "middle", color: "gold", op: rt })}
  </g>;
};

/* ══════════ 02 무리수와 실수 — 벽돌 사이의 틈 ══════════ */
const realDraw = (math) => (t, d, A) => {
  const X = { x0: 130, u: 220, y: 450 }, px = (v) => X.x0 + v * X.u;
  const nl = d.numberLine({ x0: px(0), x1: px(3), y: X.y, from: 0, to: 3, size: 26 });
  const rats = []; for (let n = 1; n <= 6; n++) for (let k = 0; k <= 3 * n; k++) rats.push(k / n);
  const br = ease(t, 300, A(1) - 300), g2 = ease(t, A(1), A(1) + 1200), g3 = ease(t, A(2), A(2) + 900), fill = ease(t, A(3), A(3) + 1200);
  const sq = [[px(0), X.y], [px(1), X.y], [px(1), X.y - X.u], [px(0), X.y - X.u]];
  const r2 = Math.SQRT2, swing = 45 * (1 - g2);
  const arcEnd = [px(0) + X.u * r2 * Math.cos((swing * Math.PI) / 180), X.y - X.u * r2 * Math.sin((swing * Math.PI) / 180)];
  return <g>
    {nl.node}
    {rats.map((v, i) => <g key={i} opacity={clamp(br * rats.length - i)}>{math ? d.line([[px(v), X.y - 8], [px(v), X.y + 8]], { color: "teal", w: 2, op: 0.7 }) : d.poly([[px(v) - 5, X.y - 5], [px(v) + 5, X.y - 5], [px(v) + 5, X.y - 17], [px(v) - 5, X.y - 17]], { fill: "pig:red", k: 0.5, color: "line", w: 1 })}</g>)}
    <g opacity={g2 > 0 ? 1 : 0}>
      {d.line(sq, { closed: true, color: "soft", w: 2.4, dash: "6 6" })}
      {d.line([[px(0), X.y], arcEnd], { color: "gold", w: 3 })}
      {d.arc([px(0), X.y], X.u * r2, swing, 45, { color: "gold", w: 2.4, dash: "5 6" })}
      {d.circle([px(r2), X.y], 9, { color: "gold", w: 3, op: g2 })}
      {d.label([px(r2), X.y + 64], "√{2}", { size: 30, color: "gold", op: g2 })}
    </g>
    <g opacity={g3}>{d.circle([px(Math.sqrt(3)), X.y], 9, { color: "coral", w: 3 })}{d.label([px(Math.sqrt(3)), X.y + 64], "√{3}", { size: 30, color: "coral" })}</g>
    {d.word([px(1.55), 170], "유리수만으로는 틈이 남아요", { size: 28, color: "soft", op: ease(t, A(1) + 600, A(1) + 1200) * (1 - fill) })}
    {fill > 0 && d.line([[px(0), X.y], [px(3) * fill + px(0) * (1 - fill), X.y]], { color: "gold", w: 8, op: 0.55 })}
    {d.word([px(1.5), 170], "유리수 + 무리수 = 실수 — 수직선 완성", { size: 30, color: "gold", op: fill })}
  </g>;
};

/* ══════════ 03 실수의 대소 관계 ══════════ */
const cmpDraw = (math) => (t, d, A, g) => {
  const X = { x0: 140, u: 220, y: 440 }, px = (v) => X.x0 + v * X.u;
  const nl = d.numberLine({ x0: px(0), x1: px(3), y: X.y, from: 0, to: 3, size: 26 });
  const s5 = Math.sqrt(5), v = tv(t, [[0, 0], [A(1) - 1600, 0], [A(1), 2], [A(math ? 1 : 2), 2], [A(math ? 1 : 2) + 900, s5]]);
  const walking = t > A(1) - 1600 && t < A(math ? 1 : 2) + 900, fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  return <g>
    {nl.node}
    {math ? d.dot([px(v), X.y], { r: 11, color: "gold" }) : P.Kid(d, [px(v), X.y - 4], 86, { walk: walking ? (t / 600) % 1 : null, color: "pig:verdi" })}
    {d.dot([px(2), X.y], { r: 8, color: "teal" })}{d.label([px(2), X.y - 34], "2", { size: 28, color: "teal" })}
    {d.dot([px(s5), X.y], { r: 8, color: "gold", op: ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900) })}
    {d.label([px(s5) + 10, X.y - 120], "√{5} ≈ 2.236", { size: 28, color: "gold", anchor: "start", op: ease(t, A(math ? 1 : 2) + 600, A(math ? 1 : 2) + 1200) })}
    <g opacity={fin}>{d.eq(480, 160, "√{5} > 2", { size: 50, anchor: "middle", color: "gold" })}{d.eq(480, 230, math ? "제곱해서: 5 > 4" : "오른쪽에 선 쪽이 커요", { size: 28, anchor: "middle", color: "soft" })}</g>
  </g>;
};

/* ══════════ 04 제곱근의 곱셈 — 한 보자기에 싸기 ══════════ */
const mulRDraw = (math) => (t, d, A) => {
  const mg = ease(t, A(1), A(1) + 1200), s2 = ease(t, A(2), A(2) + 800), fin = ease(t, A(3), A(3) + 900);
  if (math) return <g>
    {d.eq(480, 160, "√{2} × √{3}", { size: 56, anchor: "middle", color: "ink" })}
    {d.eq(480, 270, "= √{2 × 3}", { size: 48, anchor: "middle", color: "teal", op: mg })}
    {d.eq(480, 370, "= √{6}", { size: 56, anchor: "middle", color: "gold", op: s2 })}
    <g opacity={fin}>{d.plate(200, 440, 560, 120)}{d.eq(480, 492, "2√{3} × 3√{2} = (2 × 3)√{3 × 2} = 6√{6}", { size: 30, anchor: "middle", color: "ink" })}{d.word([480, 538], "밖은 밖끼리, 안은 안끼리", { size: 24, color: "gold" })}</g>
  </g>;
  const L = lerp2([250, 480], [480, 480], mg), R = lerp2([710, 480], [480, 480], mg);
  return <g>
    {P.Bundle(d, L, 200, { op: 1 - s2, color: "pig:lapis" })}{P.Bundle(d, R, 200, { op: 1 - s2, color: "pig:verdi" })}
    {d.label([L[0], L[1] - 60], "√{2}", { size: 40, color: "ink", op: 1 - s2 })}{d.label([R[0], R[1] - 60], "√{3}", { size: 40, color: "ink", op: 1 - s2 })}
    {P.Bundle(d, [480, 500], 280, { op: s2, color: "pig:red", tight: 0.4, wraps: 3 })}
    {d.label([480, 420], "√{6}", { size: 50, color: "ink", op: s2 })}
    {d.word([480, 120], "근호 안끼리 곱해요", { size: 30, color: "gold", op: s2 })}
    {d.word([480, 600], "밖은 밖끼리, 안은 안끼리", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 05 제곱근의 덧셈 — 근호 안이 같은 것끼리 ══════════ */
const addRDraw = (math) => (t, d, A) => {
  const sort = ease(t, A(1), A(1) + 1400), res = ease(t, A(2), A(2) + 800), no = ease(t, A(3), A(3) + 800);
  const IT = [[1, 0], [0, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6]];
  let ai = 0;
  return <g>
    {!math && <>{P.Basket(d, [300, 560], 260)}{P.Basket(d, [700, 560], 200)}</>}
    {math ? <g>
      {d.eq(480, 160, "2√{3} + √{2} + 3√{3}", { size: 46, anchor: "middle", color: "ink" })}
      {d.eq(480, 290, "= 5√{3} + √{2}", { size: 46, anchor: "middle", color: "gold", op: res })}
      {d.word([480, 360], "근호 안이 같은 것끼리만", { size: 26, color: "teal", op: sort })}
    </g> : IT.map(([isA], i) => { const s = [140 + i * 110, 200 + (i % 2) * 50], e = isA ? [200 + (ai++ % 5) * 50, 480] : [700, 480]; const p = lerp2(s, e, sort);
      return <g key={i}>{isA ? P.Apple(d, p, 56) : P.Orange(d, p, 56)}{d.label([p[0], p[1] - 70], isA ? "√{3}" : "√{2}", { size: 22, color: "soft", op: 1 - sort })}</g>; })}
    {!math && <>{d.eq(300, 612, "5√{3}", { size: 34, anchor: "middle", color: "gold", op: res })}{d.eq(700, 612, "√{2}", { size: 34, anchor: "middle", color: "gold", op: res })}</>}
    <g opacity={no}>{d.eq(math ? 480 : 480, math ? 460 : 110, "√{3} + √{2} ≠ √{5}", { size: 40, anchor: "middle", color: "coral" })}{cross(d, [math ? 720 : 720, math ? 446 : 96], 30)}</g>
  </g>;
};

/* ══════════ 06 근호를 포함한 식 — 정수 부분과 소수 부분 ══════════ */
const partDraw = (math) => (t, d, A) => {
  const v = Math.sqrt(7), pour = tv(t, [[0, 0], [A(1) - 1400, 0], [A(1) + 400, 2], [A(2), 2], [A(2) + 800, v]]);
  const fin = ease(t, A(3), A(3) + 900);
  const lv = (i) => clamp(pour - i);
  return <g>
    {[0, 1, 2].map((i) => <g key={i}>
      {P.Jar(d, [250 + i * 230, 540], 130, 260, { level: lv(i), liquid: "pig:lapis" })}
      {d.label([250 + i * 230, 580], i < 2 ? "1" : `${(v - 2).toFixed(3)}…`, { size: 26, color: i < 2 ? "teal" : "coral", op: clamp(lv(i) * 1.2) })}
    </g>)}
    {d.eq(480, 120, "√{7} ≈ 2.646", { size: 44, anchor: "middle", color: "ink" })}
    <g opacity={ease(t, A(1) + 200, A(1) + 900)}>{d.word([365, 220], "가득 찬 병 둘 — 정수 부분 2", { size: 26, color: "teal" })}</g>
    <g opacity={ease(t, A(2) + 600, A(2) + 1200)}>{d.eq(710, 230, "소수 부분 √{7} − 2", { size: 28, anchor: "middle", color: "coral" })}</g>
    {d.eq(480, 620, "2 < √{7} < 3", { size: 34, anchor: "middle", color: "gold", op: fin })}
  </g>;
};

/* ══════════ 07 다항식의 곱셈 — 악수 네 번 ══════════ */
const shakeDraw = (math) => (t, d, A) => {
  const L = [[260, 240, "a"], [260, 420, "b"]], R = [[700, 240, "c"], [700, 420, "d"]];
  const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const on = (k) => ease(t, (k < 2 ? A(1) : A(2)) + (k % 2) * 700, (k < 2 ? A(1) : A(2)) + (k % 2) * 700 + 600);
  return <g>
    {d.eq(480, 90, "(*a* + *b*)(*c* + *d*)", { size: 44, anchor: "middle", color: "ink" })}
    {pairs.map(([i, j], k) => { const a = [L[i][0] + 40, L[i][1] - 30], b = [R[j][0] - 40, R[j][1] - 30], m = mid(a, b); return <g key={k} opacity={on(k)}>
      {d.line([a, b], { color: ["teal", "teal", "coral", "coral"][k], w: 3 })}
      {d.label([m[0] + (k === 1 ? -40 : k === 2 ? 40 : 0), m[1] - 18], `*${L[i][2]}${R[j][2]}*`, { size: 30, color: ["teal", "teal", "coral", "coral"][k] })}
    </g>; })}
    {[...L, ...R].map(([x, y, n], i) => <g key={n}>{math ? <>{d.circle([x, y - 30], 30, { color: i < 2 ? "teal" : "coral", w: 3, fill: i < 2 ? "teal" : "coral", fo: 0.12 })}{d.label([x, y - 30], `*${n}*`, { size: 32 })}</>
      : <>{P.Kid(d, [x, y + 40], 100, { color: i < 2 ? "pig:verdi" : "pig:red", face: i < 2 ? 1 : -1 })}{P.Tag(d, [x, y - 70], 50, { label: n, color: "pig:white" })}</>}</g>)}
    {d.eq(480, 590, "*ac* + *ad* + *bc* + *bd*", { size: 40, anchor: "middle", color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 08 곱셈 공식 — 그림이 곧 공식 ══════════ */
const sqFormDraw = (math) => (t, d, A) => {
  const a = 230, b = 120, x0 = 150, y0 = 540, cut = ease(t, A(1), A(1) + 900), lab = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y - h], [x, y - h]];
  const pieces = [[R(x0, y0, a, a), "*a*^{2}", "teal"], [R(x0 + a, y0, b, a), "*ab*", "gold"], [R(x0, y0 - a, a, b), "*ab*", "gold"], [R(x0 + a, y0 - a, b, b), "*b*^{2}", "coral"]];
  return <g>
    {pieces.map(([q, s, c], i) => <g key={i}>
      {d.art ? d.fillShape(q, { color: c === "teal" ? "pig:verdi" : c === "gold" ? "pig:yellow" : "pig:red", k: 0.18 + 0.25 * lab }) : d.wash(q, { color: c, op: 1, fo: 0.06 + 0.16 * lab })}
      {d.label(mid(q[0], q[2]), s, { size: 32, color: c, op: lab })}
    </g>)}
    {d.line(R(x0, y0, a + b, a + b), { closed: true, color: "line", w: 3.4 })}
    {d.line([[x0 + a, y0], [x0 + a, y0 - a - b]], { color: "line", w: 2.6, p: cut, dash: "8 6" })}{d.line([[x0, y0 - a], [x0 + a + b, y0 - a]], { color: "line", w: 2.6, p: cut, dash: "8 6" })}
    {d.label([x0 + a / 2, y0 + 30], "*a*", { size: 28 })}{d.label([x0 + a + b / 2, y0 + 30], "*b*", { size: 28 })}
    {d.label([x0 - 26, y0 - a / 2], "*a*", { size: 28 })}{d.label([x0 - 26, y0 - a - b / 2], "*b*", { size: 28 })}
    <g opacity={fin}>{d.plate(560, 220, 370, 130)}{d.eq(745, 270, "(*a* + *b*)^{2}", { size: 34, anchor: "middle" })}{d.eq(745, 320, "= *a*^{2} + 2*ab* + *b*^{2}", { size: 30, anchor: "middle", color: "gold" })}</g>
    {d.word([745, 420], "그림이 곧 공식", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 09 곱셈 공식을 이용한 수의 계산 — 101² ══════════ */
const n101Draw = (math) => (t, d, A) => {
  const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 900), s3 = ease(t, A(3), A(3) + 900);
  return <g>
    {!math && <>{P.Bill(d, [330, 220], 200, { mark: "100" })}{d.word([470, 220], "+", { size: 50, color: "ink" })}{P.Coin(d, [570, 220], 80, { mark: "1" })}</>}
    {d.eq(480, math ? 160 : 360, "101^{2}", { size: 52, anchor: "middle", color: "ink", op: math ? 1 - s1 * 0.4 : 0 })}
    {d.eq(480, math ? 240 : 360, "(100 + 1)^{2}", { size: 48, anchor: "middle", color: "teal", op: s1 })}
    {d.eq(480, math ? 340 : 450, "100^{2} + 2 × 100 × 1 + 1^{2}", { size: 40, anchor: "middle", color: "ink", op: s2 })}
    {d.eq(480, math ? 440 : 540, "= 10000 + 200 + 1 = 10201", { size: 38, anchor: "middle", color: "gold", op: s3 })}
  </g>;
};

/* ══════════ 10 곱셈 공식의 변형 — 부품 재조립 ══════════ */
const recDraw = (math) => (t, d, A) => {
  const a = 230, b = 120, x0 = 150, y0 = 540, lift = ease(t, A(2), A(2) + 1000), fin = ease(t, A(3), A(3) + 900);
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y - h], [x, y - h]];
  const off = (q, dx, dy) => q.map(([x, y]) => [x + dx * lift, y + dy * lift]);
  return <g>
    {d.plate(560, 60, 370, 110)}{d.eq(745, 104, "*a* + *b* = 5,  *ab* = 3", { size: 30, anchor: "middle" })}{d.word([745, 146], "a, b 는 몰라요", { size: 22, color: "soft" })}
    {[[R(x0, y0, a, a), "teal", 0, 0], [R(x0 + a, y0, b, a), "gold", 420, 0], [R(x0, y0 - a, a, b), "gold", 420, 140], [R(x0 + a, y0 - a, b, b), "coral", 0, 0]].map(([q, c, dx, dy], i) => { const Q = off(q, dx, dy); return <g key={i}>
      {d.art ? d.fillShape(Q, { color: c === "teal" ? "pig:verdi" : c === "gold" ? "pig:yellow" : "pig:red", k: 0.35 }) : d.wash(Q, { color: c, op: 1, fo: 0.18 })}
      {d.line(Q, { closed: true, color: "line", w: 2.4 })}
      {d.label(mid(Q[0], Q[2]), c === "teal" ? "*a*^{2}" : c === "gold" ? "*ab*" : "*b*^{2}", { size: 28, color: c })}
    </g>; })}
    {d.eq(x0 + (a + b) / 2, 150, "(*a* + *b*)^{2} = 25", { size: 32, anchor: "middle", color: "ink", op: ease(t, A(1), A(1) + 800) })}
    {d.word([780, 360], "2ab = 6 떼어 내기", { size: 24, color: "gold", op: lift })}
    {d.eq(480, 610, "*a*^{2} + *b*^{2} = 25 − 6 = 19", { size: 36, anchor: "middle", color: "gold", op: fin })}
  </g>;
};

/* ══════════ 11 인수분해 공식 — 조립과 분해 ══════════ */
const facDraw = (math) => (t, d, A) => {
  const X = 150, Y = 160, x = 220, two = 70, three = 105;
  const sp = ease(t, A(1), A(1) + 1000) * 26, s2 = ease(t, A(1) + 900, A(1) + 1600), fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const R = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
  const P4 = [[R(X, Y, x, x), "*x*^{2}", "teal", 0, 0], [R(X + x, Y, three, x), "3*x*", "gold", 1, 0], [R(X, Y + x, x, two), "2*x*", "gold", 0, 1], [R(X + x, Y + x, three, two), "6", "coral", 1, 1]];
  return <g>
    {P4.map(([q, s, c, i, j], k) => { const Q = q.map(([px, py]) => [px + i * sp, py + j * sp]); return <g key={k}>
      {d.art ? d.fillShape(Q, { color: c === "teal" ? "pig:verdi" : c === "gold" ? "pig:yellow" : "pig:red", k: 0.38 }) : d.wash(Q, { color: c, op: 1, fo: 0.18 })}
      {d.line(Q, { closed: true, color: "line", w: 2.4 })}{d.label(mid(Q[0], Q[2]), s, { size: 30, color: c })}
    </g>; })}
    <g opacity={s2}>{d.label([X + (x + three + sp) / 2, Y - 30], "*x* + 3", { size: 30, color: "teal" })}{d.label([X - 50, Y + (x + two + sp) / 2], "*x* + 2", { size: 30, color: "teal" })}</g>
    {d.eq(720, 220, "*x*^{2} + 5*x* + 6", { size: 40, anchor: "middle", color: "ink" })}
    {d.word([720, 280], "전개 = 조립", { size: 24, color: "soft" })}
    <g opacity={s2}>{d.arrow([720, 310], [720, 370], { color: "gold", w: 3, h: 14 })}{d.eq(720, 420, "(*x* + 2)(*x* + 3)", { size: 40, anchor: "middle", color: "gold" })}{d.word([720, 470], "인수분해 = 분해", { size: 24, color: "gold" })}</g>
    {d.word([720, 560], "곱의 꼴 → 방정식을 풀 준비", { size: 26, color: "teal", op: fin })}
  </g>;
};

/* ══════════ 12 복잡한 식의 인수분해 — 꼬리표 A ══════════ */
const subsDraw = (math) => (t, d, A) => {
  const tag = ease(t, A(1), A(1) + 800), sol = ease(t, A(2), A(2) + 900), back = ease(t, A(3), A(3) + 900);
  return <g>
    {d.eq(480, 140, "(‹*x* + *y*›)^{2} + 3(‹*x* + *y*›) + 2", { size: 44, anchor: "middle", color: "ink" })}
    {P.Tag(d, [360, 80], 70, { label: "A", op: tag, color: "pig:yellow" })}{P.Tag(d, [610, 80], 70, { label: "A", op: tag, color: "pig:yellow" })}
    {d.eq(480, 270, "*A*^{2} + 3*A* + 2", { size: 44, anchor: "middle", color: "teal", op: tag })}
    {d.eq(480, 370, "= (*A* + 1)(*A* + 2)", { size: 44, anchor: "middle", color: "teal", op: sol })}
    {d.word([480, 420], "아는 문제", { size: 24, color: "soft", op: sol })}
    {d.eq(480, 530, "= (*x* + *y* + 1)(*x* + *y* + 2)", { size: 42, anchor: "middle", color: "gold", op: back })}
    {d.word([480, 590], "꼬리표를 떼고 원래대로", { size: 26, color: "gold", op: back })}
  </g>;
};

/* ══════════ 13 인수분해 공식의 활용 — 지름길 ══════════ */
const shortDraw = (math) => (t, d, A) => {
  const road = [[120, 520], [200, 300], [330, 480], [440, 260], [560, 470], [680, 250], [800, 500], [840, 520]];
  const s1 = ease(t, A(1), A(1) + 900), s2 = ease(t, A(2), A(2) + 900), s3 = ease(t, A(3), A(3) + 900);
  return <g>
    {math ? <g>
      {d.eq(480, 150, "97^{2} + 6 · 97 + 9", { size: 48, anchor: "middle", color: "ink" })}
      {d.eq(480, 250, "= 97^{2} + 2 × 97 × 3 + 3^{2}", { size: 38, anchor: "middle", color: "teal", op: s1 })}
      {d.eq(480, 350, "= (97 + 3)^{2} = 100^{2}", { size: 42, anchor: "middle", color: "teal", op: s2 })}
      {d.eq(480, 460, "= 10000", { size: 52, anchor: "middle", color: "gold", op: s3 })}
    </g> : <g>
      {d.curve(road, { color: "pig:metal", w: 26 })}{d.curve(road, { color: "pig:white", w: 2, dash: "12 10" })}
      {d.line([[120, 520], [840, 520]], { color: "gold", w: 8, p: s1 })}
      {d.label([480, 300], "97^{2} + 6 · 97 + 9", { size: 34, color: "soft" })}
      {d.label([480, 580], "(97 + 3)^{2} = 100^{2}", { size: 34, color: "gold", op: s2 })}
      {d.eq(480, 140, "10000 — 3초면 끝", { size: 44, anchor: "middle", color: "gold", op: s3 })}
      {P.Kid(d, lerp2([120, 516], [840, 516], s2), 70, { walk: s2 > 0 && s2 < 1 ? (t / 500) % 1 : null, color: "pig:verdi" })}
    </g>}
  </g>;
};

/* ══════════ 14 인수분해로 푸는 이차방정식 — 두 꼭지 ══════════ */
const tapDraw = (math) => (t, d, A) => {
  const shut = ease(t, A(1), A(1) + 600), eq = ease(t, A(2), A(2) + 800), sol = ease(t, A(3), A(3) + 800);
  const flow = 1 - shut;
  const valve = (x, lab, open) => <g>{d.circle([x, 230], 34, { fill: open ? "pig:verdi" : "pig:red", fo: math ? 0.2 : undefined, k: 0.5, color: "line", w: 2.4 })}
    {d.line([[x - 24 * Math.cos(open ? 0 : 1.57), 230 - 24 * Math.sin(open ? 0 : 1.57)], [x + 24 * Math.cos(open ? 0 : 1.57), 230 + 24 * Math.sin(open ? 0 : 1.57)]], { color: "line", w: 5 })}
    {d.label([x, 170], lab, { size: 32, color: "ink" })}</g>;
  return <g>
    {d.line([[80, 230], [800, 230], [800, 330]], { color: math ? "line" : "pig:metal", w: math ? 6 : 20 })}
    {valve(300, "*A*", true)}{valve(560, "*B*", shut < 0.5)}
    {flow > 0.02 && d.line([[800, 330], [800, 470]], { color: "pig:lapis", w: 10 * flow, op: 0.8 })}
    {P.Jar(d, [800, 560], 120, 90, { level: 0.6 * (1 - shut * 0.5) })}
    {d.word([560, 330], "곱이 0 → 적어도 하나는 잠김", { size: 26, color: "coral", op: shut })}
    {d.eq(400, 470, "(*x* − 2)(*x* − 3) = 0", { size: 44, anchor: "middle", color: "ink", op: eq })}
    {d.eq(400, 560, "*x* − 2 = 0 또는 *x* − 3 = 0", { size: 32, anchor: "middle", color: "teal", op: sol })}
    {d.eq(400, 615, "*x* = 2 또는 3", { size: 36, anchor: "middle", color: "gold", op: sol })}
  </g>;
};

/* ══════════ 15 제곱근을 이용한 풀이 — 갈림길 ══════════ */
const forkDraw = (math) => (t, d, A) => {
  const L = ease(t, A(1), A(1) + 900), R = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  const S = [480, 560], J = [480, 380], LP = [200, 150], RP = [760, 150];
  return <g>
    {d.line([S, J], { color: math ? "line" : "pig:metal", w: math ? 4 : 30 })}
    {d.line([J, LP], { color: math ? "teal" : "pig:metal", w: math ? 4 : 30, p: math ? R : 1 })}
    {d.line([J, RP], { color: math ? "teal" : "pig:metal", w: math ? 4 : 30, p: math ? L : 1 })}
    {d.eq(480, 610, "*x*^{2} = 7", { size: 40, anchor: "middle", color: "ink" })}
    <g opacity={L}>{d.plate(RP[0] - 90, RP[1] - 80, 180, 66)}{d.eq(RP[0], RP[1] - 36, "√{7}", { size: 40, anchor: "middle", color: "gold" })}</g>
    <g opacity={R}>{d.plate(LP[0] - 90, LP[1] - 80, 180, 66)}{d.eq(LP[0], LP[1] - 36, "−√{7}", { size: 40, anchor: "middle", color: "gold" })}</g>
    {!math && P.Kid(d, [J[0], J[1] + 60], 90, { color: "pig:verdi" })}
    {d.eq(480, 300, "*x* = ±√{7}", { size: 50, anchor: "middle", color: "gold", op: fin })}
  </g>;
};

/* ══════════ 16 완전제곱식 — 모자란 모서리 채우기 ══════════ */
const ctsDraw = (math) => (t, d, A) => {
  const X = 220, Y = 520, x = 200, two = 80, gap = ease(t, A(1), A(1) + 700), fill = ease(t, A(2), A(2) + 900, E.back), fin = ease(t, A(3), A(3) + 900);
  const R = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 - h], [x0, y0 - h]];
  const tile = (q, c, lab, op = 1) => <g opacity={op}>{d.art ? d.fillShape(q, { color: c, k: 0.4 }) : d.wash(q, { color: c === "pig:verdi" ? "teal" : c === "pig:yellow" ? "gold" : "coral", op: 1, fo: 0.2 })}{d.line(q, { closed: true, color: "line", w: 2.4 })}{d.label(mid(q[0], q[2]), lab, { size: 28 })}</g>;
  return <g>
    {tile(R(X, Y, x, x), "pig:verdi", "*x*^{2}")}
    {tile(R(X + x, Y, two, x), "pig:yellow", "2*x*")}
    {tile(R(X, Y - x, x, two), "pig:yellow", "2*x*")}
    {d.line(R(X + x, Y - x, two, two), { closed: true, color: "coral", w: 3, dash: "7 6", op: gap * (1 - fill) })}
    {d.word([X + x + two / 2, Y - x - two / 2], "?", { size: 40, color: "coral", op: gap * (1 - fill) })}
    {fill > 0 && tile(R(X + x, Y - x, two * fill, two * fill), "pig:red", fill > 0.8 ? "4" : "")}
    {d.label([X + x / 2, Y + 30], "*x*", { size: 28 })}{d.label([X + x + two / 2, Y + 30], "2", { size: 28 })}
    <g opacity={fin}>{d.plate(560, 200, 370, 140)}{d.eq(745, 256, "*x*^{2} + 4*x* + 4", { size: 34, anchor: "middle" })}{d.eq(745, 310, "= (*x* + 2)^{2}", { size: 36, anchor: "middle", color: "gold" })}</g>
    {d.word([745, 400], "완전제곱식", { size: 30, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 17 근의 공식 — 만능 열쇠 ══════════ */
const formulaDraw = (math) => (t, d, A) => {
  const eqs = ["*x*^{2} − 5*x* + 6 = 0", "2*x*^{2} + 3*x* − 2 = 0", "*x*^{2} + 2*x* − 1 = 0"];
  const key = ease(t, math ? A(1) : A(1), (math ? A(1) : A(1)) + 900), op = (i) => ease(t, (math ? A(3) : A(2)) + i * 500, (math ? A(3) : A(2)) + 400 + i * 500, E.back);
  return <g>
    {eqs.map((s, i) => { const x = 180 + i * 300; return <g key={i}>
      {P.Lock(d, [x, 470], 150, { open: op(i) })}
      {d.eq(x, 540, s, { size: 22, anchor: "middle", color: "ink" })}
    </g>; })}
    <g opacity={key}>
      {d.plate(170, 50, 620, 140)}
      {d.eq(480, 132, "*x* = {−*b* ± √{*b*^{2} − 4*ac*}/2*a*}", { size: 40, anchor: "middle", color: "gold" })}
    </g>
    {!math && P.Key(d, [480, 250], 130, { rot: 0, op: key, color: "pig:yellow" })}
    {d.word([480, 610], math ? "완전제곱식 변형을 한 번에 — 열쇠 하나로 전부" : "만능 열쇠 — 근의 공식", { size: 28, color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 18 복잡한 이차방정식 — 잔돈을 지폐로 ══════════ */
const decDraw = (math) => (t, d, A) => {
  const x10 = ease(t, A(1), A(1) + 900), cl = ease(t, A(2), A(2) + 900), sol = ease(t, A(3), A(3) + 900);
  return <g>
    {d.eq(480, 140, "0.2*x*^{2} − 0.5*x* − 0.3 = 0", { size: 44, anchor: "middle", color: "ink", op: 1 - cl * 0.5 })}
    {!math && <g opacity={1 - x10}>{[0, 1, 2, 3, 4].map((i) => <g key={i}>{P.Coin(d, [300 + i * 70, 260], 50, { mark: "" })}</g>)}</g>}
    {d.eq(480, 240, "× 10", { size: 40, anchor: "middle", color: "teal", op: x10 * (1 - cl) })}
    {!math && <g opacity={cl}>{[0, 1, 2].map((i) => <g key={i}>{P.Bill(d, [320 + i * 160, 270], 130, { mark: "" })}</g>)}</g>}
    {d.eq(480, 380, "2*x*^{2} − 5*x* − 3 = 0", { size: 46, anchor: "middle", color: "teal", op: cl })}
    {d.eq(480, 480, "(2*x* + 1)(*x* − 3) = 0", { size: 40, anchor: "middle", color: "ink", op: sol })}
    {d.eq(480, 570, "*x* = −{1/2} 또는 3", { size: 40, anchor: "middle", color: "gold", op: sol })}
  </g>;
};

/* ══════════ 19 근의 판별 — 땅을 몇 번 지나나 ══════════ */
const discDraw = (math) => (t, d, A) => {
  const O = [480, 470], u = 60, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const c = tv(t, math ? [[0, -3], [A(2), -3], [A(2) + 900, 1], [A(3), 1], [A(3) + 900, 3]] : [[0, -3], [A(1), -3], [A(1) + 900, 1], [A(2), 1], [A(2) + 900, 3]]);
  const D = 4 - 4 * c, roots = D > 0.02 ? [1 - Math.sqrt(D) / 2, 1 + Math.sqrt(D) / 2] : Math.abs(D) <= 0.02 ? [1] : [];
  const ax = d.axes({ o: O, u, xr: [-5.5, 6.5], yr: [-4.6, 2.4], labels: false });
  return <g>
    {ax.node}
    {d.line([Q(-5.5, 0), Q(6.5, 0)], { color: math ? "teal" : "pig:green", w: math ? 3 : 10, op: math ? 0.6 : 0.8 })}
    {bowl(d, parab(Q, 1, 1, c - 1, -1.4, 3.4), math)}
    {roots.map((r, i) => <g key={i}>{d.dot(Q(r, 0), { r: 10, color: roots.length === 1 ? "gold" : "coral" })}</g>)}
    {d.plate(30, 40, 360, 120)}
    {d.eq(210, 92, `근 ${roots.length}개`, { size: 38, anchor: "middle", color: roots.length === 2 ? "coral" : roots.length === 1 ? "gold" : "soft" })}
    {d.eq(210, 140, D > 0.02 ? "*b*^{2} − 4*ac* > 0" : D < -0.02 ? "*b*^{2} − 4*ac* < 0" : "*b*^{2} − 4*ac* = 0", { size: 28, anchor: "middle", color: "ink" })}
    {d.word([700, 100], roots.length === 1 ? "딱 스침 — 중근" : roots.length === 0 ? "못 닿아요 — 근 없음" : "땅을 두 번 지나요", { size: 28, color: "gold" })}
  </g>;
};

/* ══════════ 20 이차방정식 구하기 — 근을 말뚝처럼 ══════════ */
const stakeDraw = (math) => (t, d, A) => {
  const O = [480, 330], u = 56, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-6.5, 6.5], yr: [-5, 4.2], labels: false });
  const st = ease(t, 200, 900, E.back), cv = ease(t, A(1), A(1) + 1200), ex = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {ax.node}
    {[2, -3].map((r) => <g key={r} opacity={st}>{math ? d.dot(Q(r, 0), { r: 10, color: "gold" }) : P.Stake(d, [Q(r, 0)[0], Q(r, 0)[1] + 8], 50)}{d.label([Q(r, 0)[0], Q(r, 0)[1] + 40], `${r}`, { size: 28, color: "gold" })}</g>)}
    {d.curve(parab(Q, 0.6, -0.5, -0.6 * 6.25, -3.8, 2.8), { color: "teal", w: 4, p: cv, op: cv > 0 ? 1 : 0 })}
    {d.eq(250, 90, "(*x* − 2)(*x* + 3) = 0", { size: 36, anchor: "middle", color: "ink", op: cv })}
    {d.eq(720, 90, "*x*^{2} + *x* − 6 = 0", { size: 36, anchor: "middle", color: "gold", op: ex })}
    {d.arrow([440, 90], [560, 90], { color: "soft", w: 2.6, h: 12, op: ex })}
    {d.word([480, 600], "풀이의 역방향 — 근에서 식을", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 21 이차방정식의 활용 — 조건이라는 체 ══════════ */
const condSieveDraw = (math) => (t, d, A) => {
  const on = ease(t, 300, 1000), sv = ease(t, math ? A(2) : A(1), (math ? A(2) : A(1)) + 700), fall = ease(t, math ? A(2) + 800 : A(2), (math ? A(2) + 800 : A(2)) + 1200, E.in), fin = ease(t, A(3), A(3) + 900);
  const rim = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [480 + 260 * Math.cos(a), 330 + 60 * Math.sin(a)]; });
  return <g>
    {d.eq(480, 110, "*x*^{2} + *x* − 56 = 0  →  *x* = 7 또는 −8", { size: 32, anchor: "middle", color: "ink", op: on })}
    <g opacity={sv}>{d.wash(rim, { color: "soft", fo: 0.1 })}{d.curve(rim, { closed: true, color: math ? "line" : "pig:wood", w: math ? 3 : 9 })}{d.word([760, 250], "조건: 자연수", { size: 26, color: "teal", anchor: "start" })}</g>
    {[[7, 400, false], [-8, 560, true]].map(([n, x, out]) => { const y = 320 + (out ? 300 * fall : 0); return <g key={n} opacity={on * (out ? 1 - fall : 1)}>
      {math ? d.circle([x, y], 36, { color: out ? "coral" : "gold", w: 3, fill: out ? "coral" : "gold", fo: 0.15 }) : P.Ball(d, [x, y], 72, { color: out ? "pig:red" : "pig:yellow" })}
      {d.label([x, y], n < 0 ? `−${-n}` : `${n}`, { size: 34, color: "ink" })}
    </g>; })}
    {d.word([480, 600], "7 만 남아요 — 해는 반드시 조건 확인", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 22 이차함수 — 던진 공의 길(抛物線) ══════════ */
const throwDraw = (math) => (t, d, A) => {
  const O = [150, 520], Q = (x, y) => [O[0] + x * 90, O[1] - y * 90];
  const k = ease(t, A(1) - 1000, A(1) + 1400, E.lin), path = (s) => Q(s * 7, 3.6 * (1 - ((2 * s - 1) ** 2))), ball = path(k);
  const fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  return <g>
    {d.line([[60, O[1]], [900, O[1]]], { color: "soft", w: 3 })}
    {d.curve(Array.from({ length: 41 }, (_, i) => path((i / 40) * k)), { color: "gold", w: 3, dash: "8 8", op: k > 0.02 ? 1 : 0 })}
    {!math && P.Kid(d, [O[0] - 40, O[1]], 110, { arms: k < 0.05 ? "up" : null, color: "pig:verdi" })}
    {math ? d.dot(ball, { r: 12, color: "coral" }) : P.Ball(d, ball, 34, { color: "pig:red" })}
    {!math && d.word([480, 120], "抛 物 線", { size: 60, color: "gold", op: ease(t, A(2), A(2) + 900) })}
    {!math && d.word([480, 190], "던져진 물체가 그리는 선", { size: 26, color: "soft", op: ease(t, A(2) + 300, A(2) + 1100) })}
    {d.word([480, 600], math ? "포물선 — 이차함수의 그래프" : "이 곡선이 이차함수의 그래프", { size: 30, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 23~26 이차함수 y = ax² 의 그래프와 평행이동 — 사발 ══════════ */
const AXQ = { O: [480, 520], u: 60 };
const aq = (x, y) => [AXQ.O[0] + x * AXQ.u, AXQ.O[1] - y * AXQ.u];
const bowlBallDraw = (math) => (t, d, A) => {
  const ax = d.axes({ o: AXQ.O, u: AXQ.u, xr: [-6.5, 6.5], yr: [-0.6, 7.3], labels: false });
  const a = 0.3, ph = Math.max(0, t - 600) / 1700, x = -4 * Math.cos(ph * Math.PI), hb = a * 16;
  const mk = ease(t, A(1), A(1) + 700), mk2 = ease(t, A(2), A(2) + 700), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {ax.node}
    {bowl(d, parab(aq, a, 0, 0, -4.8, 4.8), math)}
    <g opacity={mk}>{d.line([aq(-4, 0), aq(-4, hb)], { color: "teal", w: 2.6, dash: "6 6" })}{d.label([aq(-4, 0)[0], aq(-4, 0)[1] + 28], "−4", { size: 24, color: "teal" })}</g>
    <g opacity={mk2}>{d.line([aq(4, 0), aq(4, hb)], { color: "teal", w: 2.6, dash: "6 6" })}{d.label([aq(4, 0)[0], aq(4, 0)[1] + 28], "4", { size: 24, color: "teal" })}
      {d.line([aq(-4.6, hb), aq(4.6, hb)], { color: "gold", w: 2.4, dash: "8 6" })}{d.word([aq(0, hb)[0], aq(0, hb)[1] - 24], "같은 높이", { size: 24, color: "gold" })}</g>
    {math ? d.dot(aq(x, a * x * x), { r: 11, color: "coral" }) : P.Ball(d, [aq(x, a * x * x)[0], aq(x, a * x * x)[1] - 18], 34, { color: "pig:red" })}
    {d.word([480, 90], "y 축에 대칭 — 좌우대칭 곡선", { size: 30, color: "gold", op: fin })}
    {d.eq(820, 160, "*y* = *ax*^{2}", { size: 34, anchor: "middle", color: "teal" })}
  </g>;
};
const shiftDraw = (kind) => (math) => (t, d, A) => {
  const ax = d.axes({ o: AXQ.O, u: AXQ.u, xr: [-6.5, 6.5], yr: [-0.6, 7.3], labels: false });
  const dx = kind === "y" ? 0 : 2 * ease(t, A(1), A(1) + 1400), dy = kind === "x" ? 0 : 3 * ease(t, kind === "y" ? A(1) : A(2), (kind === "y" ? A(1) : A(2)) + 1400);
  const fin = ease(t, A(kind === "y" && math ? 2 : 3), A(kind === "y" && math ? 2 : 3) + 900), lab = ease(t, A(2), A(2) + 800);
  const V = aq(dx, dy);
  const form = kind === "y" ? "*y* = *x*^{2} + 3" : kind === "x" ? "*y* = (*x* ‹− 2›)^{2}" : "*y* = *a*(*x* − *p*)^{2} + *q*";
  const vtx = kind === "y" ? "(0, 3)" : kind === "x" ? "(2, 0)" : "(*p*, *q*)";
  return <g>
    {ax.node}
    {bowl(d, parab(aq, 0.6, 0, 0, -3.2, 3.2), math, { dash: "7 7", op: 0.7 })}
    {bowl(d, parab(aq, 0.6, dx, dy, dx - 3.2, dx + 3.2), math)}
    {dx > 0.02 && d.arrow(aq(0, 0), aq(dx, 0), { color: "coral", w: 3, h: 13 })}
    {dy > 0.02 && d.arrow(aq(dx, 0), aq(dx, dy), { color: "lilac", w: 3, h: 13 })}
    {kind === "v" && <>{d.label([aq(1, 0)[0], aq(1, 0)[1] + 30], "*p*", { size: 28, color: "coral", op: ease(t, A(1), A(1) + 600) })}{d.label([aq(2, 1.5)[0] + 24, aq(2, 1.5)[1]], "*q*", { size: 28, color: "lilac", anchor: "start", op: ease(t, A(2), A(2) + 600) })}</>}
    {d.dot(V, { r: 9, color: "gold" })}
    {d.label([V[0] + 20, V[1] + 30], vtx, { size: 28, color: "gold", anchor: "start", op: lab })}
    {d.plate(560, 40, 370, 80)}{d.eq(745, 92, form, { size: 34, anchor: "middle", color: "ink" })}
    {kind === "x" && d.word([745, 170], "괄호 안은 −2, 이동은 +2!", { size: 28, color: "coral", op: fin })}
    {kind !== "x" && d.word([745, 170], kind === "y" ? "모양은 그대로, 위치만 이동" : "꼭짓점 (p, q) — 표준형", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 27 y = ax² + bx + c 의 그래프 — 숨은 꼭짓점 ══════════ */
const ctsGraphDraw = (math) => (t, d, A) => {
  const O = [600, 400], u = 52, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-1.6, 6], yr: [-4, 4.6], labels: false });
  const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 800), s3 = ease(t, A(3), A(3) + 900);
  return <g>
    {ax.node}
    {bowl(d, parab(Q, 1, 2, -3, -0.6, 4.6), math)}
    {d.eq(250, 120, "*y* = *x*^{2} − 4*x* + 1", { size: 34, anchor: "middle", color: "ink" })}
    {d.eq(250, 220, "= (*x*^{2} − 4*x* ‹+ 4›) ‹− 4› + 1", { size: 30, anchor: "middle", color: "teal", op: s1 })}
    {d.eq(250, 320, "= (*x* − 2)^{2} − 3", { size: 36, anchor: "middle", color: "gold", op: s2 })}
    <g opacity={s3}>{d.dot(Q(2, -3), { r: 11, color: "gold" })}<circle cx={Q(2, -3)[0]} cy={Q(2, -3)[1]} r={28} fill={d.col("gold")} fillOpacity={0.22} />{d.label([Q(2, -3)[0] + 90, Q(2, -3)[1] + 6], "(2, −3)", { size: 30, color: "gold" })}</g>
    {d.word([250, 420], "숨어 있던 꼭짓점이 보여요", { size: 26, color: "gold", op: s3 })}
  </g>;
};

/* ══════════ 28 이차함수의 식 구하기 — 못 두 개에 사발 걸기 ══════════ */
const nailDraw = (math) => (t, d, A) => {
  const O = [380, 470], u = 48, Q = (x, y) => [O[0] + x * u, O[1] - y * u];
  const ax = d.axes({ o: O, u, xr: [-4.5, 7.5], yr: [-3.6, 7.6], labels: false });
  const a = tv(t, [[0, 0.5], [A(2), 0.5], [A(2) + 1400, 2]]), on = ease(t, A(math ? 2 : 1), A(math ? 2 : 1) + 800), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {ax.node}
    {[[1, -2, "(1, −2)"], [3, 6, "(3, 6)"]].map(([x, y, s], i) => <g key={i} opacity={ease(t, i ? A(1) - 2700 + 1400 : 200, (i ? A(1) - 2700 + 1400 : 200) + 600)}>
      {math ? d.dot(Q(x, y), { r: 9, color: "coral" }) : P.Nail(d, Q(x, y), 20)}
      {d.label([Q(x, y)[0] + 22, Q(x, y)[1] - 18], s, { size: 26, color: "coral", anchor: "start" })}
    </g>)}
    {bowl(d, parab(Q, a, 1, -2, 1 - 2.8 / Math.sqrt(a + 0.4), 1 + 2.8 / Math.sqrt(a + 0.4)), math, { op: on })}
    {d.plate(560, 40, 370, 120)}
    {d.eq(745, 90, "*y* = *a*(*x* − 1)^{2} − 2", { size: 30, anchor: "middle", color: "ink" })}
    {d.eq(745, 138, `*a* = ${(Math.round(a * 10) / 10).toFixed(1)}`, { size: 30, anchor: "middle", color: a > 1.95 ? "gold" : "teal", op: on })}
    {d.word([745, 220], "정보에 따라 출발 꼴이 달라요", { size: 24, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 29 최댓값과 최솟값 — 골짜기와 언덕 ══════════ */
const mmDraw = (math) => (t, d, A) => {
  const L = { O: [250, 460] }, R = { O: [710, 300] }, u = 50;
  const QL = (x, y) => [L.O[0] + x * u, L.O[1] - y * u], QR = (x, y) => [R.O[0] + x * u, R.O[1] - y * u];
  const ph = Math.max(0, t - 300) / 900, damp = Math.exp(-ph * 0.35), xb = 3.2 * Math.cos(ph * Math.PI) * damp;
  const minO = ease(t, A(1), A(1) + 800), hill = ease(t, A(2), A(2) + 900), maxO = ease(t, A(math ? 3 : 3), A(math ? 3 : 3) + 900);
  return <g>
    {bowl(d, parab(QL, 0.3, 0, 0, -4, 4), math)}
    {math ? d.dot(QL(xb, 0.3 * xb * xb), { r: 11, color: "coral" }) : P.Ball(d, [QL(xb, 0.3 * xb * xb)[0], QL(xb, 0.3 * xb * xb)[1] - 16], 30, { color: "pig:red" })}
    <g opacity={minO}>{d.line([QL(-4.5, 0), QL(4.5, 0)], { color: "teal", w: 2.4, dash: "6 6" })}{d.word([L.O[0], L.O[1] + 50], "바닥 — 최솟값", { size: 28, color: "teal" })}</g>
    <g opacity={hill}>
      {bowl(d, parab(QR, -0.3, 0, 0, -4, 4), math, { color: "coral" })}
      {math ? d.dot(QR(0, 0), { r: 11, color: "gold" }) : P.Ball(d, [QR(0, 0)[0], QR(0, 0)[1] - 16], 30, { color: "pig:yellow" })}
    </g>
    <g opacity={maxO}>{d.line([QR(-4.5, 0), QR(4.5, 0)], { color: "coral", w: 2.4, dash: "6 6" })}{d.word([R.O[0], R.O[1] - 50], "꼭대기 — 최댓값", { size: 28, color: "coral" })}</g>
    {d.word([480, 600], "둘 다 꼭짓점의 y좌표", { size: 30, color: "gold", op: ease(t, A(math ? 4 : 3) + 400, A(math ? 4 : 3) + 1200) })}
  </g>;
};

/* ══════════ 30 이차함수의 활용 — 울타리 20 m ══════════ */
const fence2Draw = (math) => (t, d, A) => {
  const w = tv(t, [[0, 8], [A(1), 8], [A(1) + 800, 6], [A(2), 6], [A(2) + 800, 5]]), h = 10 - w, u = 30, x0 = 90, y0 = 560;
  const R = [[x0, y0], [x0 + w * u, y0], [x0 + w * u, y0 - h * u], [x0, y0 - h * u]];
  const C = [560, 540], ux = 34, uy = 12, G = (x, y) => [C[0] + x * ux, C[1] - y * uy];
  const pts = [[2, 16], [4, 24], [5, 25]].filter(([x]) => 10 - w >= x - 0.05), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {d.art ? d.fillShape(R, { color: "pig:green", k: 0.28 }) : d.wash(R, { color: "teal", op: 1, fo: 0.14 })}
    {d.line(R, { closed: true, color: math ? "line" : "pig:wood", w: math ? 3.4 : 7 })}
    {d.label([x0 + (w * u) / 2, y0 + 28], `${Math.round(w * 10) / 10}`, { size: 24, color: "teal" })}{d.label([x0 - 22, y0 - (h * u) / 2], `${Math.round(h * 10) / 10}`, { size: 24, color: "coral", anchor: "end" })}
    {d.label([x0 + (w * u) / 2, y0 - (h * u) / 2], `${Math.round(w * h * 10) / 10}`, { size: 30, color: "gold" })}
    {d.arrow(G(-0.3, 0), [G(10.5, 0)[0] + 20, C[1]], { color: "line", w: 2.6, h: 12 })}{d.arrow(G(0, -0.5), [C[0], G(0, 28)[1] - 16], { color: "line", w: 2.6, h: 12 })}
    {d.curve(Array.from({ length: 41 }, (_, i) => { const x = (10 * i) / 40; return G(x, x * (10 - x)); }), { color: "teal", w: 3, op: fin })}
    {pts.map(([x, y], i) => <g key={i}>{d.dot(G(x, y), { r: 8, color: x === 5 ? "gold" : "coral" })}{d.label([G(x, y)[0], G(x, y)[1] - 22], `${y}`, { size: 22, color: x === 5 ? "gold" : "ink" })}</g>)}
    {d.label([G(10.5, 0)[0] + 10, C[1] + 26], "세로", { size: 20, color: "soft" })}{d.label([C[0] + 30, G(0, 28)[1] - 4], "넓이", { size: 20, color: "soft", anchor: "start" })}
    {d.eq(745, 90, "*S* = *x*(10 − *x*)", { size: 34, anchor: "middle", color: "ink", op: fin })}
    {d.word([745, 140], "넓이가 최대인 때가 꼭짓점", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 장면 목록 ══════════ */
const S = scene2, C = capList;
export const SCENES = {
  "m3-1-01:q": S("넓이에서 거꾸로 — 제곱근", C("타일 9장을 정사각형으로 — 한 변은 3 | 넓이가 5인 정사각형이면 한 변은? | 제곱해서 5가 되는 수 — 거꾸로 찾는 것이 제곱근 | 그 수를 √5라고 써요"), C("타일 9장 정사각형 — 한 변 3 | 넓이 5인 정사각형의 한 변은? | 제곱해서 5가 되는 수 | 그 수를 √5라 써요 — 제곱근"), sqDraw, { gm: 2400 }),
  "m3-1-02:g": S("벽돌 사이의 틈 — 무리수", C("수직선에 유리수 벽돌을 깔아요 | 그런데 벽돌 사이에 틈이 남아요 | 그 틈을 빈틈없이 메우는 수가 무리수 | 유리수 + 무리수 = 실수, 수직선 완성"), C("수직선에 유리수를 깔아도 | √2 자리엔 유리수가 없어요 | √3도 — 그 틈을 메우는 수가 무리수 | 유리수 + 무리수 = 실수, 수직선 완성"), realDraw, { mt: "무리수와 실수" }),
  "m3-1-03:n": S("√5와 2, 누가 클까", C("√5와 2, 누가 클까? | 둘 다 수직선 위의 한 점 — 2까지 걸어가서 | 조금 더 가면 √5 ≈ 2.236 | 오른쪽에 선 쪽이 커요 — √5 > 2"), C("√5와 2, 누가 클까 | √5 ≈ 2.236 — 2보다 오른쪽 | 제곱해서 비교: 5 > 4"), cmpDraw, { mt: "실수의 대소 관계" }),
  "m3-1-04:b": S("한 보자기에 싸기", C("√2 보자기와 √3 보자기 | 한 보자기에 싸면? | √6 — 근호 안끼리 곱해요 | 밖은 밖끼리, 안은 안끼리"), C("√2와 √3 | 근호 안끼리 곱해요 | √6 | 밖은 밖끼리, 안은 안끼리"), mulRDraw, { mt: "제곱근의 곱셈" }),
  "m3-1-05:s": S("근호 안이 같은 것끼리", C("√3은 사과, √2는 오렌지 | 근호 안이 같은 것끼리만 모아요 | 사과 5개는 5√3, 오렌지 1개는 √2 | 근호 안이 다르면 그대로 둬요"), C("√3은 사과, √2는 오렌지 | 근호 안이 같은 것끼리 | 5√3 + √2 | √3 + √2 ≠ √5 — 절대 금지"), addRDraw, { mt: "제곱근의 덧셈과 뺄셈" }),
  "m3-1-06:j": S("크기 1인 병에 붓기", C("√7만큼의 물을 크기 1인 병에 부어요 | 가득 찬 병 2개 — 정수 부분 2 | 덜 찬 병 하나 — 소수 부분 √7 − 2 | 2 < √7 < 3이니까요"), C("√7만큼의 물을 크기 1인 병에 | 가득 찬 병 둘 — 정수 부분 2 | 덜 찬 병 — 소수 부분 √7 − 2 | 2 < √7 < 3"), partDraw, { mt: "정수 부분과 소수 부분" }),
  "m3-1-07:h": S("악수 네 번", C("앞 괄호 팀 a, b — 뒤 괄호 팀 c, d | a가 c, d와 악수 | b도 c, d와 악수 — 총 4번 | ac + ad + bc + bd — 빠짐없이 곱해서 더해요"), C("앞 괄호 a, b — 뒤 괄호 c, d | a가 c, d와 | b도 c, d와 | 빠짐없이 곱해서 더해요"), shakeDraw, { mt: "다항식과 다항식의 곱셈" }),
  "m3-1-08:t": S("그림이 곧 공식", C("한 변이 a+b인 정사각형 | 선을 그어 나누면 네 조각 | a², ab, ab, b² | 그림이 곧 공식"), C("한 변이 a+b인 정사각형 | 선을 그어 나누면 | a² 하나, ab 둘, b² 하나 | 그림이 곧 공식"), sqFormDraw, { mt: "곱셈 공식 (a + b)²" }),
  "m3-1-09:m": S("공식이 계산기가 돼요", C("101 — 지폐 한 장에 동전 하나 | (100 + 1)²으로 보면 | 100² + 2×100×1 + 1² | 10201 — 공식이 계산기가 돼요"), C("101을 그냥 제곱하면 힘들어요 | 100 + 1로 보면 | 공식 그대로 | 10201 — 공식이 계산기"), n101Draw, { mt: "곱셈 공식으로 수 계산" }),
  "m3-1-10:a": S("부품 재조립", C("a, b는 몰라요 — 합과 곱만 알아요 | (a+b)²에서 2ab를 떼어 내면 | a² + b² = 25 − 6 = 19 | 공식을 이항해서 원하는 값을 조립"), C("a, b는 몰라요 — 합과 곱만 | (a+b)²을 펼치면 2ab가 끼어 있어요 | 2ab를 떼어 내면 | a² + b² = 19 — 부품 재조립"), recDraw, { mt: "곱셈 공식의 변형" }),
  "m3-1-11:r": S("조립과 분해", C("전개는 조립 — x² + 5x + 6이라는 완성품 | 인수분해는 분해 | (x+2)(x+3) — 다시 부품으로 | '곱이 0'인 꼴로 풀기 위한 준비"), C("전개는 조립 — 완성품 x² + 5x + 6 | 인수분해는 분해 — 다시 부품으로 | 곱의 꼴이면 방정식이 풀려요"), facDraw, { mt: "인수분해 — 다시 부품으로" }),
  "m3-1-12:n": S("꼬리표 A를 달면", C("(x+y)² + 3(x+y) + 2 — 이름이 길어요 | x+y 덩어리에 꼬리표 A를 달면 | A² + 3A + 2 = (A+1)(A+2) — 아는 문제 | 마지막엔 꼬리표를 떼고 원래대로"), C("긴 덩어리 x+y가 반복돼요 | 꼬리표 A를 달면 | 아는 문제 — (A+1)(A+2) | 꼬리표를 떼고 원래대로"), subsDraw, { mt: "치환 — 복잡한 식의 인수분해" }),
  "m3-1-13:c": S("인수분해라는 지름길", C("굽은 길을 다 걸을까요? 97² + 6·97 + 9 | 인수분해라는 지름길로 | (97+3)² = 100² | 10000 — 3초면 끝"), C("굽은 길을 다 걸을까요? | 완전제곱 꼴이 보여요 | (97+3)² | 10000 — 3초"), shortDraw, { mt: "인수분해 공식의 활용" }),
  "m3-1-14:z": S("두 꼭지와 곱이 0", C("꼭지 두 개를 거쳐 물이 나와요 — A × B | 물이 안 나온다면? (곱이 0) | 적어도 하나는 잠긴 것 — A = 0 또는 B = 0 | (x−2)(x−3) = 0 → x = 2 또는 3"), C("두 꼭지를 거쳐 나오는 물 — A × B | 안 나오면 적어도 하나는 잠긴 것 | (x−2)(x−3) = 0 | x = 2 또는 3"), tapDraw, { mt: "AB = 0 이면 A = 0 또는 B = 0" }),
  "m3-1-15:f": S("갈림길 — ±√7", C("x² = 7 — 갈림길에 섰어요 | √7일 수도, −√7일 수도 | 두 방향 모두 답 — x = ±√7 | 제곱근으로 푸는 최단 루트"), C("x² = 7 — 갈림길 | √7일 수도 | −√7일 수도 | x = ±√7"), forkDraw, { mt: "제곱근을 이용한 풀이" }),
  "m3-1-16:s": S("모자란 모서리 채우기", C("x² 타일과 2x 타일 둘을 ㄱ자로 | 모서리가 비어 있어요 | 모자란 조각 4를 채우면 정사각형 | x² + 4x + 4 = (x+2)² — 완전제곱식"), C("x² 타일과 2x 타일 둘을 ㄱ자로 | 모서리가 비어 있어요 | 모자란 조각 4를 채우면 | (x+2)² — 완전제곱식"), ctsDraw, { mt: "완전제곱식 만들기" }),
  "m3-1-17:k": S("만능 열쇠 — 근의 공식", C("이차방정식 세 개 — 자물쇠 셋 | 근의 공식이라는 열쇠 하나로 | 전부 열려요 | 완전제곱식 변형을 한 번만 해 둔 만능 열쇠"), C("모든 이차방정식의 모양 | 완전제곱식 변형을 한 번만 해 둔 것 — 근의 공식 | 자물쇠 셋 | 열쇠 하나로 전부"), formulaDraw, { mt: "근의 공식" }),
  "m3-1-18:x": S("잔돈을 지폐로", C("0.2x² − 0.5x − 0.3 = 0 — 소수 계수, 잔돈 같아요 | 양변에 10을 곱하면 | 2x² − 5x − 3 = 0 — 정수 계수 지폐로 | 깨끗하게 만든 다음에 풀어요"), C("소수 계수 — 잔돈 같아요 | 양변에 10을 곱해 | 정수 계수 지폐로 | 깨끗하게 만든 다음 푼다"), decDraw, { mt: "계수를 정수로 — 복잡한 이차방정식" }),
  "m3-1-19:d": S("땅을 몇 번 지나나", C("포물선이 땅을 두 번 지나면 근 2개 | 땅에 딱 스치면 근 1개 — 중근 | 땅에 못 닿으면 근이 없어요 | b² − 4ac의 부호가 결정해요"), C("포물선이 땅(x축)을 몇 번 지나나 | 두 번 — 근 2개 | 딱 스치면 — 중근 | 못 닿으면 — 근 없음 | b² − 4ac의 부호가 결정"), discDraw, { gm: 2400, mt: "근의 판별 — b² − 4ac" }),
  "m3-1-20:p": S("근을 말뚝처럼", C("근 2와 −3을 말뚝처럼 박고 | (x − 2)(x + 3) = 0 | 전개하면 x² + x − 6 = 0 | 풀이의 역방향 — 근에서 식을 세워요"), C("근 2와 −3을 말뚝처럼 | (x−2)(x+3) = 0 | 전개하면 | x² + x − 6 = 0 — 풀이의 역방향"), stakeDraw, { mt: "이차방정식 구하기" }),
  "m3-1-21:s": S("조건이라는 체", C("식이 내놓은 해 — 7과 −8 | 조건이라는 체에 걸러요 — 자연수여야 해요 | −8은 빠지고 | 7만 남아요 — 해는 반드시 조건 확인"), C("식이 내놓은 해 | 7과 −8 | 조건이라는 체 — 자연수여야 해요 | 7만 남아요 — 해는 반드시 조건 확인"), condSieveDraw, { mt: "이차방정식의 활용 — 조건 확인" }),
  "m3-1-22:b": S("던진 공의 길 — 抛物線", C("공을 비스듬히 던지면 | 포물선을 그리며 날아가요 | 던져진(抛) 물체(物)의 선(線) | 이 곡선이 이차함수의 그래프"), C("공을 비스듬히 던지면 | 올라갔다 내려오는 곡선 | 포물선 — 이차함수의 그래프"), throwDraw, { mt: "이차함수와 포물선" }),
  "m3-1-23:w": S("사발 속의 공", C("사발 왼쪽 위에서 공을 놓으면 | 바닥을 지나 오른쪽으로 — 같은 높이까지 | 다시 왼쪽으로, 또 같은 높이 | y = ax² 그래프는 좌우대칭 곡선"), C("y = ax² 사발 | 왼쪽 x = −4에서의 높이 | 오른쪽 x = 4에서도 같은 높이 | y축에 대칭인 곡선"), bowlBallDraw, { mt: "y = ax² — y축 대칭" }),
  "m3-1-24:u": S("사발을 위로 들어 올리기", C("y = x² 사발 — 꼭짓점은 원점 | 통째로 위로 3만큼 들어 올리면 | y = x² + 3 — 꼭짓점 (0, 3) | 모양은 그대로, 위치만 이동"), C("y = x² 사발 — 꼭짓점 원점 | 통째로 위로 3 | y = x² + 3 — 꼭짓점 (0, 3)"), shiftDraw("y"), { mt: "y = x² + q — 위아래 이동" }),
  "m3-1-25:r": S("사발을 옆으로 밀기", C("y = x² 사발 | 옆으로 2만큼 밀면 | y = (x − 2)² — 꼭짓점 (2, 0) | 괄호 안은 −2인데 이동은 +2 방향!"), C("y = x² 사발 | 옆으로 2만큼 밀면 | 꼭짓점 (2, 0) | 괄호 안은 −2인데 이동은 +2!"), shiftDraw("x"), { mt: "y = (x − p)² — 옆으로 이동" }),
  "m3-1-26:v": S("옆으로 p, 위로 q", C("y = ax² 사발 | 옆으로 p만큼 | 그리고 위로 q만큼 | 꼭짓점 (p, q) — 표준형"), C("y = ax² | 옆으로 p | 그리고 위로 q | 꼭짓점 (p, q) — 표준형"), shiftDraw("v"), { mt: "y = a(x − p)² + q — 표준형" }),
  "m3-1-27:c": S("숨어 있던 꼭짓점", C("y = x² − 4x + 1 — 꼭짓점이 안 보여요 | x² − 4x에 4를 더하고 그만큼 빼면 | (x − 2)² − 3 | 숨어 있던 꼭짓점 (2, −3)이 보여요"), C("꼭짓점이 안 보여요 | x² − 4x에 4를 더하고 그만큼 빼면 | (x−2)² − 3 | 숨은 꼭짓점 (2, −3)"), ctsGraphDraw, { mt: "y = ax² + bx + c → 표준형" }),
  "m3-1-28:e": S("못 두 개에 사발 걸기", C("꼭짓점 (1, −2)에 못 하나, 지나는 점 (3, 6)에 못 하나 | 못 자리에 맞춰 사발을 놓으면 | 위치와 크기가 정해져요 — a = 2 | 정보에 따라 출발 꼴이 달라요"), C("꼭짓점 (1, −2)에 못 하나 | 지나는 점 (3, 6)에 못 하나 | 못 자리에 맞춰 사발을 | a = 2 — 위치와 크기 결정"), nailDraw, { mt: "이차함수의 식 구하기" }),
  "m3-1-29:m": S("골짜기와 언덕", C("아래로 볼록 — 골짜기 | 공이 멈추는 바닥이 최솟값 | 위로 볼록 — 언덕 꼭대기가 최댓값 | 둘 다 꼭짓점의 y좌표"), C("아래로 볼록 — 골짜기 | 바닥이 최솟값 | 위로 볼록 — 언덕 | 꼭대기가 최댓값 | 둘 다 꼭짓점의 y좌표"), mmDraw, { gm: 2400, mt: "최댓값과 최솟값" }),
  "m3-1-30:f": S("울타리 20m — 가장 넓은 밭", C("울타리 20m로 밭을 둘러요 — 8×2면 넓이 16 | 6×4면 24 | 5×5 정사각형일 때 25 — 가장 넓어요 | 넓이가 최대인 때가 꼭짓점"), C("울타리 20m — 가로 8이면 넓이 16 | 6×4면 24 | 5×5 정사각형이 25 — 최대 | S = x(10−x)의 꼭짓점"), fence2Draw, { mt: "이차함수의 활용 — 최대 넓이" }),
};
