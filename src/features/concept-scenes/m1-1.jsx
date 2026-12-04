// ashrain.out — 중1-1 개념 장면(움직이는 그림) — 소인수분해 · 정수와 유리수 · 문자와 식 · 일차방정식 · 좌표평면과 그래프
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs). 중1 장면이라 √ 는 쓰지 않는다.
// 자막 간격은 판마다 g(ms) 하나로 맞추고, 그림의 단계도 같은 g 로 맞물린다: 단계 i 는 자막 i 가 뜨는 때(i·g)에 시작한다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, mid, fade, check, cross, track, foot, polarS, chart } from "./parts";

const tv = (t, ks) => track(t, ks.map(([a, v]) => [a, [v, 0]]))[0];
/** 판 만들기 — 자막 글들을 g 간격으로 놓고, 마지막 자막 뒤 tail 만큼 더 보여 준다 */
const mk = (title, texts, draw, g = 2800, tail = 3200) => ({ title, dur: (texts.length - 1) * g + tail, caps: texts.map((s, i) => [i * g, s]), draw: (t, d) => draw(t, d, (i) => i * g + 100, g) });
const both = (art, math) => ({ art, math });

/* ══════════ 01 소수와 합성수 — 낱말의 뿌리 ══════════ */
const bundleDraw = (math) => (t, d, A) => {
  const tight = ease(t, A(2) - 300, A(2) + 900), wr = ease(t, A(1), A(2) + 200, E.lin);
  if (math) {
    const loop = ease(t, A(0) + 900, A(1)), div = ease(t, A(1), A(1) + 800), swap = ease(t, A(2), A(2) + 900);
    return <g>
      {d.eq(480, 360, "{6/8}", { size: 110, anchor: "middle", color: "ink", op: 1 - swap })}
      {d.eq(480, 360, "{3/4}", { size: 96, anchor: "middle", color: "gold", op: swap })}
      {d.curve(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2 * loop; return [480 + 110 * Math.sin(a), 330 - 140 * Math.cos(a)]; }), { color: "ju", w: 3.4, op: loop * (1 - swap * 0.6) })}
      <g opacity={div * (1 - swap)}>{d.label([600, 268], "÷ 2", { size: 34, color: "teal", anchor: "start" })}{d.label([600, 400], "÷ 2", { size: 34, color: "teal", anchor: "start" })}</g>
      {d.word([480, 560], "약분(約分) — 묶어서 줄이기", { size: 32, color: "gold", op: swap })}
    </g>;
  }
  return <g>
    {P.Bundle(d, [470, 520], 340, { tight, wraps: Math.round(wr * 5) })}
    {P.Yarn(d, [800, 470], 90 * (1 - 0.5 * wr), { op: ease(t, A(1) - 400, A(1)) })}
    {wr > 0 && wr < 1 && d.line([[790, 430], lerp2([520, 380], [420, 300], (t / 300) % 1)], { color: "pig:white", w: 2.4, op: 0.8 })}
    {d.word([780, 200], "約", { size: 96, color: "gold", op: ease(t, A(2) + 500, A(2) + 1100) })}
    {d.word([780, 270], "묶다 · 줄이다", { size: 26, color: "soft", op: ease(t, A(2) + 700, A(2) + 1300) })}
  </g>;
};
const cakeDraw = (math) => (t, d, A) => {
  const cut = ease(t, A(1), A(1) + 900), split = ease(t, A(2), A(2) + 900), sx = 70 * split;
  const half = (sg) => { const pts = Array.from({ length: 21 }, (_, i) => { const a = (-90 + (i * 180) / 20) * (Math.PI / 180); return [480 + sg * (180 * Math.cos(a)) + sg * sx, 380 + 100 * Math.sin(a)]; }); return pts; };
  return <g>
    {cut < 1 ? <g>{(() => { const E2 = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [480 + 180 * Math.cos(a), 380 + 100 * Math.sin(a)]; }); return math ? d.curve(E2, { closed: true, color: "line", w: 4, fill: "sky", fo: 0.16 }) : d.curve(E2, { closed: true, fill: "pig:white", k: 0.75, color: "line", w: 2.6 }); })()}</g>
      : [-1, 1].map((sg) => <g key={sg}>{math ? d.curve(half(sg), { closed: true, color: "line", w: 4, fill: "sky", fo: 0.16 }) : d.curve(half(sg), { closed: true, fill: "pig:white", k: 0.75, color: "line", w: 2.6 })}</g>)}
    {d.line([[480, 260], [480, 500]], { color: math ? "coral" : "soft", w: 3, dash: "8 7", op: cut * (1 - split) })}
    {!math && P.Knife(d, [480, lerp(150, 470, cut)], 230, { op: ease(t, A(1) - 400, A(1)) * (1 - split) })}
    {math ? <g>
      {d.label([480, 380], "1", { size: 54, color: "ink", op: 1 - split })}
      <g opacity={split}>{d.eq(480 - 90 - sx, 400, "{1/2}", { size: 46, anchor: "middle", color: "gold" })}{d.eq(480 + 90 + sx, 400, "{1/2}", { size: 46, anchor: "middle", color: "gold" })}</g>
      {d.eq(480, 590, "1 ÷ 2", { size: 40, anchor: "middle", color: "teal", op: split })}
    </g> : <g>
      {d.word([480, 120], "分", { size: 90, color: "gold", op: ease(t, A(1) + 600, A(1) + 1200) })}
      {d.word([480, 580], "한 덩이 → 두 조각", { size: 30, color: "soft", op: split })}
    </g>}
  </g>;
};
const yarnDraw = (math) => (t, d, A) => {
  if (math) {
    const s7 = ease(t, 200, 900), s6 = ease(t, A(2), A(2) + 800), fin = ease(t, A(3), A(3) + 900);
    return <g>
      <g opacity={s7}>
        {Array.from({ length: 7 }, (_, i) => <g key={i}>{d.dot([210 + i * 46, 200], { r: 14, color: "teal" })}</g>)}
        {d.eq(370, 270, "7 = 1 × 7", { size: 36, anchor: "middle", color: "ink" })}
        {P.Yarn(d, [700, 210], 80, { color: "pig:white" })}
      </g>
      {d.word([700, 300], "1과 자기 자신뿐", { size: 26, color: "teal", op: ease(t, A(1), A(1) + 700) })}
      <g opacity={s6}>
        {Array.from({ length: 6 }, (_, i) => <g key={i}>{d.dot([300 + (i % 3) * 46, 400 + Math.floor(i / 3) * 46], { r: 14, color: "coral" })}</g>)}
        {d.eq(346, 540, "6 = 2 × 3", { size: 36, anchor: "middle", color: "ink" })}
        {P.Yarn(d, [700, 440], 80, { color: "pig:red" })}
      </g>
      {d.word([480, 610], "흰 실 같은 수 — 소수", { size: 30, color: "gold", op: fin })}
    </g>;
  }
  const dip = ease(t, A(1), A(1) + 1400), dyed = ease(t, A(1) + 900, A(1) + 1500);
  const pos = [lerp(300, 640, dip), 380 - 140 * Math.sin(Math.PI * dip) + (dip > 0.5 ? 0 : 0)];
  return <g>
    {d.curve([[520, 470], [540, 560], [740, 560], [760, 470]], { closed: true, fill: "pig:lapis", color: "line", w: 2.6 })}
    {d.fillShape([[528, 478], [752, 478], [748, 500], [532, 500]], { color: "pig:red", k: 0.7 })}
    {P.Yarn(d, pos, 110, { color: dyed > 0.5 ? "pig:red" : "pig:white" })}
    {d.word([240, 200], "素", { size: 90, color: "gold", op: fade(t, 300, A(1) + 200) })}
    {d.word([240, 280], "물들기 전 흰 실", { size: 26, color: "soft", op: fade(t, 500, A(1) + 200) })}
    {d.word([480, 120], "소수 — 다른 수가 섞이기 전", { size: 32, color: "gold", op: ease(t, A(2), A(2) + 900) })}
  </g>;
};
const PZ = { c: [480, 330], r: 180 };
const pizzaDraw = (math) => (t, d, A) => {
  const c1 = ease(t, A(1), A(1) + 600), c2 = ease(t, A(1) + 700, A(1) + 1300), sp = ease(t, A(2), A(2) + 900);
  const sector = (q) => { const a0 = q * 90, off = polarS([0, 0], 22 * sp, a0 + 45); const cc = [PZ.c[0] + off[0], PZ.c[1] + off[1]];
    return [cc, ...Array.from({ length: 13 }, (_, i) => polarS(cc, PZ.r, a0 + (i * 90) / 12))]; };
  return <g>
    {[0, 1, 2, 3].map((q) => { const S = sector(q); return <g key={q}>
      {math ? d.poly(S, { fill: "sky", fo: 0.14, color: "line", w: 3 }) : <>{d.poly(S, { fill: "pig:ochre", k: 0.62, color: "line", w: 2.4 })}{d.curve(S.slice(1), { color: "pig:wood", w: 12 })}
        {[[0.45, 25], [0.62, 60], [0.35, 70]].map(([k, a], i) => <g key={i}>{d.circle(polarS(S[0], PZ.r * k, q * 90 + a), 13, { fill: "pig:red", color: "line", w: 1.4, k: 0.7 })}</g>)}</>}
      {math && d.eq(polarS(S[0], PZ.r * 0.55, q * 90 + 45)[0], polarS(S[0], PZ.r * 0.55, q * 90 + 45)[1] + 14, "{1/4}", { size: 36, anchor: "middle", color: "gold", op: sp })}
    </g>; })}
    {d.line([[PZ.c[0] - PZ.r - 20, PZ.c[1]], [PZ.c[0] + PZ.r + 20, PZ.c[1]]], { color: "coral", w: 3, dash: "8 7", p: c1, op: 1 - sp })}
    {d.line([[PZ.c[0], PZ.c[1] - PZ.r - 20], [PZ.c[0], PZ.c[1] + PZ.r + 20]], { color: "coral", w: 3, dash: "8 7", p: c2, op: 1 - sp })}
    {math ? <>{d.label(PZ.c, "1", { size: 54, op: 1 - c1 })}{d.eq(480, 600, "1 ÷ 4 = {1/4}", { size: 38, anchor: "middle", color: "teal", op: sp })}</>
      : d.word([480, 600], "divide — 하나를 여러 조각으로", { size: 30, color: "gold", op: sp })}
  </g>;
};
const blocksDraw = (math, house) => (t, d, A) => {
  const j = ease(t, A(1), A(1) + 1200), fin = ease(t, A(2), A(2) + 900);
  if (math) {
    const a2 = [[250, 300], [300, 300]], a3 = [[600, 300], [650, 300], [700, 300]];
    const grid = (i) => [400 + (i % 3) * 60, 260 + Math.floor(i / 3) * 60];
    return <g>
      {[...a2, ...a3].map((p, i) => <g key={i}>{d.dot(p, { r: 16, color: i < 2 ? "teal" : "coral", op: 1 - j })}</g>)}
      {Array.from({ length: 6 }, (_, i) => <g key={`g${i}`}>{d.dot(grid(i), { r: 16, color: Math.floor(i / 3) ? "coral" : "teal", op: j })}</g>)}
      {d.label([275, 360], "2", { size: 40, color: "teal", op: 1 - j })}{d.label([650, 360], "3", { size: 40, color: "coral", op: 1 - j })}
      {d.eq(460, 450, "2 × 3 = 6", { size: 44, anchor: "middle", color: "ink", op: j })}
      {d.word([460, 560], house ? "합쳐서 이룬 수 — 합성수" : "결과를 만든 재료 — 인수(factor)", { size: 30, color: "gold", op: fin })}
    </g>;
  }
  const S = 70, src = house ? [[200, 500], [270, 500], [620, 500], [690, 500], [760, 500]] : [[220, 520], [480, 520], [740, 520]];
  const dst = house ? [[410, 520], [480, 520], [550, 520], [410, 450], [480, 450], [550, 450]] : [[480, 520], [480, 450], [480, 380]];
  const cols = house ? ["pig:verdi", "pig:verdi", "pig:red", "pig:red", "pig:red"] : ["pig:red", "pig:lapis", "pig:yellow"];
  return <g>
    {src.map((p, i) => <g key={i}>{P.Cube(d, lerp2(p, dst[i], j), S, { color: cols[i] })}</g>)}
    {house && j > 0.95 && P.Cube(d, dst[5], S, { color: "pig:red", op: (j - 0.95) * 20 })}
    {house && d.poly([[380, 380], [480, 300], [610, 380]], { fill: "pig:wood", color: "line", w: 2.4, op: fin })}
    {house && <>{d.word([235, 420], "2", { size: 36, color: "teal", op: 1 - j })}{d.word([690, 420], "3", { size: 36, color: "coral", op: 1 - j })}</>}
    {d.word([480, 150], house ? "합(合)쳐서 이룬(成) 것 — 합성수" : "factor — 결과를 만든 재료", { size: 32, color: "gold", op: fin })}
    {d.word([480, 600], house ? "소수 부품 2 와 3 → 6" : "재료 셋 → 결과물 하나", { size: 26, color: "soft", op: ease(t, A(1), A(1) + 700) })}
  </g>;
};
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
const sieveDraw = (math) => (t, d, A) => {
  const shake = t > A(1) && t < A(2) + 600 ? Math.sin(t / 45) * 10 : 0, fall = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 1300, E.in), fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const rim = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [480 + shake + (math ? 320 : 300) * Math.cos(a), 300 + (math ? 115 : 70) * Math.sin(a)]; });
  const items = math ? Array.from({ length: 30 }, (_, i) => i + 1) : [2, 4, 3, 6, 5, 8, 7, 9, 11, 10, 13, 12];
  const pos = (i) => math ? [260 + (i % 10) * 49 + shake, 240 + Math.floor(i / 10) * 60] : [270 + (i % 6) * 84 + shake, 270 + Math.floor(i / 6) * 56];
  return <g>
    {d.wash(rim, { color: "soft", fo: 0.1 })}
    {Array.from({ length: 9 }, (_, i) => <g key={i}>{d.line([[230 + i * 62 + shake, 250], [230 + i * 62 + shake, 350]], { color: "soft", w: 1.2, op: 0.35 })}</g>)}
    {d.curve(rim, { closed: true, color: math ? "line" : "pig:wood", w: math ? 3 : 9 })}
    {items.map((n, i) => { const pr = PRIMES.has(n), p = pos(i), dy = pr ? 0 : 300 * fall, op = pr ? 1 : 1 - fall;
      return <g key={n} opacity={op}>
        {math ? d.label([p[0], p[1] + dy], `${n}`, { size: 30, color: pr && fin > 0 ? "gold" : "ink" })
          : pr ? <>{P.Pebble(d, [p[0], p[1] + dy], 62, { rot: i })}{d.label([p[0], p[1] + dy], `${n}`, { size: 24, color: "ink" })}</>
          : <>{d.circle([p[0], p[1] + dy], 16, { fill: "pig:yellow", k: 0.55, color: "line", w: 1.4 })}{d.label([p[0], p[1] + dy + 1], `${n}`, { size: 18, color: "ink" })}</>}
      </g>; })}
    {!math && d.curve([[380, 600], [480, 560], [580, 600]], { closed: true, fill: "pig:yellow", k: 0.4 * fall, color: "line", w: 1.6, op: fall })}
    {d.word([480, 110], math ? "에라토스테네스의 체 — 소수만 남아요" : "합성수는 빠지고 소수만 남는 체", { size: 30, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 02 거듭제곱 — 종이 접기 ══════════ */
const foldDraw = (math) => (t, d, A) => {
  if (math) {
    const vals = [1, 2, 4, 8, 16], fin = ease(t, A(2), A(2) + 900);
    return <g>
      {vals.map((v, i) => { const o = ease(t, 200 + i * (i < 2 ? 900 : 500) + (i >= 2 ? A(1) - 1500 : 0), 600 + i * (i < 2 ? 900 : 500) + (i >= 2 ? A(1) - 1500 : 0)); const x = 120 + i * 180; return <g key={i} opacity={o}>
        {d.plate(x - 50, 180, 100, 80)}{d.label([x, 220], `${v}`, { size: 40, color: i ? "ink" : "soft" })}
        {i > 0 && d.label([x - 90, 170], "×2", { size: 26, color: "teal" })}
        {i > 0 && d.arrow([x - 120, 220], [x - 58, 220], { color: "teal", w: 2.6, h: 11 })}
      </g>; })}
      <g opacity={fin}>
        {d.eq(480, 420, "2 × 2 × 2 = 2^{‹3›}", { size: 54, anchor: "middle", color: "ink" })}
        {d.word([400, 480], "3번 곱함", { size: 26, color: "gold" })}
        {d.word([480, 560], "거듭제곱", { size: 34, color: "gold" })}
      </g>
    </g>;
  }
  const k = Math.min(3, Math.floor(tv(t, [[0, 0], [A(1), 0], [A(1) + 600, 1], [A(2), 1], [A(2) + 600, 2], [A(2) + 1300, 2], [A(2) + 1900, 3]]) + 0.001));
  const n = 2 ** k, W = 560 / n, th = 9, x0 = 480 - W / 2, y0 = 470;
  return <g>
    {Array.from({ length: n }, (_, i) => <g key={i}>{d.poly([[x0, y0 - i * th], [x0 + W, y0 - i * th], [x0 + W, y0 - (i + 1) * th + 2], [x0, y0 - (i + 1) * th + 2]], { fill: "pig:paper", k: 0.8, color: "line", w: 1.4 })}</g>)}
    {d.word([480, 260], `${n}겹`, { size: 56, color: "gold" })}
    {d.word([480, 560], ["펼친 종이 한 장", "반 접으면 ×2", "또 접으면 ×2", "또 접으면 ×2"][k], { size: 28, color: "soft" })}
    {d.eq(480, 150, "2 × 2 × 2 = 2^{3}", { size: 44, anchor: "middle", color: "ink", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 03 소인수분해 — 로봇 분해 · 인수 나무 ══════════ */
const ROBOT = { head: [[440, 150], [520, 150], [520, 220], [440, 220]], body: [[420, 230], [540, 230], [540, 360], [420, 360]], armL: [[380, 240], [410, 240], [410, 340], [380, 340]], armR: [[550, 240], [580, 240], [580, 340], [550, 340]], legL: [[430, 370], [470, 370], [470, 470], [430, 470]], legR: [[490, 370], [530, 370], [530, 470], [490, 470]] };
const RPARTS = [["head", "pig:metal", [140, 520], "2"], ["armL", "pig:red", [270, 520], "2"], ["armR", "pig:red", [400, 520], "2"], ["body", "pig:lapis", [560, 520], "3"], ["legL", "pig:verdi", [700, 520], "3"], ["legR", "pig:verdi", [830, 520], null]];
const robotDraw = (math) => (t, d, A) => {
  if (math) {
    const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 900), s3 = ease(t, A(3), A(3) + 900);
    const node = (p, s, c, op) => <g opacity={op}>{d.circle(p, 30, { color: c, w: 3, fill: c, fo: 0.12 })}{d.label(p, s, { size: 28, color: "ink" })}</g>;
    return <g>
      {node([480, 120], "72", "line", 1)}
      <g opacity={s1}>{d.line([[480, 150], [330, 230]], { color: "soft", w: 2.4 })}{d.line([[480, 150], [630, 230]], { color: "soft", w: 2.4 })}</g>
      {node([330, 260], "8", "teal", s1)}{node([630, 260], "9", "coral", s1)}
      <g opacity={s2}>{[[230, 380], [330, 380], [430, 380]].map((p, i) => <g key={i}>{d.line([[330, 290], p], { color: "soft", w: 2.2 })}{node(p, "2", "gold", 1)}</g>)}
        {[[580, 380], [680, 380]].map((p, i) => <g key={i}>{d.line([[630, 290], p], { color: "soft", w: 2.2 })}{node(p, "3", "gold", 1)}</g>)}</g>
      {d.eq(480, 540, "72 = 2^{3} × 3^{2}", { size: 50, anchor: "middle", color: "ink", op: s3 })}
      {d.word([480, 600], "소인수분해", { size: 28, color: "gold", op: s3 })}
    </g>;
  }
  const sp = ease(t, A(1), A(1) + 1400), lab = ease(t, A(2), A(2) + 800), num = ease(t, A(3), A(3) + 800);
  return <g>
    {RPARTS.map(([k, c, to, n], i) => { const pts = ROBOT[k], cx = pts.reduce((s, p) => s + p[0], 0) / 4, cy = pts.reduce((s, p) => s + p[1], 0) / 4; const dx = (to[0] - cx) * sp, dy = (to[1] - 40 - cy) * sp;
      return <g key={k}>{d.poly(pts.map(([x, y]) => [x + dx, y + dy]), { fill: c, color: "line", w: 2.4 })}
        {k === "head" && <>{d.dot([465 + dx, 180 + dy], { r: 6, color: "gold" })}{d.dot([495 + dx, 180 + dy], { r: 6, color: "gold" })}</>}
        {n && d.label([to[0], to[1] + 30], n, { size: 30, color: "gold", op: num })}
      </g>; })}
    {d.word([480, 600], "머리 · 팔 · 몸통 · 다리 — 부품", { size: 26, color: "soft", op: lab * (1 - num) })}
    {d.eq(480, 610, "72 = 2 × 2 × 2 × 3 × 3", { size: 32, anchor: "middle", color: "gold", op: num })}
    {d.word([780, 160], "완성품", { size: 30, color: "soft", op: 1 - sp })}
  </g>;
};
const TREE = [["72", [480, 530], null], ["8", [330, 400], 0], ["9", [630, 400], 0], ["2", [240, 270], 1], ["4", [420, 270], 1], ["3", [570, 270], 2], ["3", [700, 270], 2], ["2", [370, 150], 4], ["2", [480, 150], 4]];
const treeDraw = (math) => (t, d, A) => {
  const lv = (i) => (i === 0 ? 1 : i <= 2 ? ease(t, A(1), A(1) + 800) : i <= 6 ? ease(t, A(2), A(2) + 800) : ease(t, A(2) + 900, A(2) + 1600));
  const prime = (i) => [3, 5, 6, 7, 8].includes(i), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {!math && d.line([[480, 620], [480, 530]], { color: "pig:wood", w: 22 })}
    {TREE.map(([, p, par], i) => par == null ? null : <g key={`b${i}`}>{d.line([TREE[par][1], p], { color: math ? "soft" : "pig:wood", w: math ? 2.6 : 12, p: lv(i) })}</g>)}
    {TREE.map(([n, p], i) => { const o = lv(i), fr = prime(i) && !math; return <g key={i} opacity={o}>
      {fr ? d.circle(p, 30, { fill: "pig:red", k: 0.75, color: "line", w: 2.2 }) : d.circle(p, 28, { fill: math ? (prime(i) ? "gold" : "sky") : "pig:green", fo: math ? 0.2 : undefined, k: 0.5, color: math ? (prime(i) ? "gold" : "line") : "line", w: 2.4 })}
      {d.label(p, n, { size: 28, color: "ink" })}
    </g>; })}
    {d.eq(480, 70, "72 = 2 × 2 × 2 × 3 × 3", { size: 38, anchor: "middle", color: "gold", op: fin })}
    {d.word([800, 600], math ? "끝의 수 — 소인수" : "끝마다 열매 — 소인수", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 04 약수의 개수 — 곱의 법칙 ══════════ */
const outfitDraw = (math) => (t, d, A) => {
  const SH = [["pig:red", 400], ["pig:yellow", 580], ["pig:verdi", 760]], PA = [["pig:lapis", 300], ["pig:wood", 460]];
  const fill = ease(t, A(1), A(2), E.lin), cnt = Math.min(6, Math.floor(fill * 6.999)), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {SH.map(([c, x], i) => <g key={i}>{math ? d.label([x, 150], "ABC"[i], { size: 36, color: "teal" }) : P.Shirt(d, [x, 150], 80, { color: c })}</g>)}
    {PA.map(([c, y], j) => <g key={j}>{math ? d.label([190, y], `${j + 1}`, { size: 36, color: "coral" }) : P.Pants(d, [190, y - 50], 100, { color: c })}</g>)}
    {d.line([[250, 220], [860, 220]], { color: "soft", w: 2, op: 0.6 })}{d.line([[300, 100], [300, 560]], { color: "soft", w: 2, op: 0.6 })}
    {Array.from({ length: 6 }, (_, k) => { const i = k % 3, j = Math.floor(k / 3), x = SH[i][1], y = PA[j][1]; return <g key={k} opacity={k < cnt ? 1 : 0}>
      {math ? d.label([x, y], `${"ABC"[i]}${j + 1}`, { size: 30, color: "ink" }) : <>{P.Shirt(d, [x, y - 34], 54, { color: SH[i][0] })}{P.Pants(d, [x, y - 8], 60, { color: PA[j][0] })}</>}
    </g>; })}
    {d.eq(560, 600, `3 × 2 = ${cnt}`, { size: 36, anchor: "middle", color: cnt === 6 ? "gold" : "ink", op: ease(t, A(1), A(1) + 500) * (1 - fin) })}
    <g opacity={fin}>
      {d.plate(330, 540, 460, 84)}
      {d.eq(560, 594, "12 = 2^{2} × 3 → 약수 3 × 2 = 6개", { size: 28, anchor: "middle", color: "gold" })}
    </g>
  </g>;
};

/* ══════════ 05 최대공약수 — 공통 부품 꺼내기 ══════════ */
const gcdDraw = (math) => (t, d, A) => {
  const L = [2, 2, 2, 3], R = [2, 2, 3, 3], comL = [0, 1, 3], comR = [0, 1, 2];
  const lift = ease(t, A(1), A(1) + 900), go = ease(t, A(2), A(2) + 1100), fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const pL = (i) => [120 + i * 80, 430], pR = (i) => [560 + i * 80, 430], pC = (k) => [330 + k * 110, 230];
  const blk = (p, n, c, glow) => math ? <g>{d.circle(p, 30, { color: glow ? "gold" : "line", w: 3, fill: glow ? "gold" : "sky", fo: 0.16 })}{d.label(p, `${n}`, { size: 30 })}</g>
    : <g>{P.Cube(d, [p[0], p[1] + 30], 56, { color: c })}{d.label([p[0] - 4, p[1] + 2], `${n}`, { size: 28, color: "ink" })}</g>;
  return <g>
    {!math && <>{P.Box(d, [240, 560], 300)}{P.Box(d, [680, 560], 300)}</>}
    {d.label([240, 600], "24", { size: 32, color: "teal" })}{d.label([680, 600], "36", { size: 32, color: "coral" })}
    {L.map((n, i) => { const c = comL.indexOf(i); const p0 = pL(i), p1 = c >= 0 ? lerp2([p0[0], p0[1] - 60 * lift], pC(c), go) : p0; return <g key={`l${i}`}>{blk(p1, n, n === 2 ? "pig:verdi" : "pig:red", c >= 0 && lift > 0.5)}</g>; })}
    {R.map((n, i) => { const c = comR.indexOf(i); const p0 = pR(i), p1 = c >= 0 ? lerp2([p0[0], p0[1] - 60 * lift], [pC(c)[0], pC(c)[1] - 70], go) : p0; return <g key={`r${i}`} opacity={c >= 0 ? 1 - go * 0.6 : 1}>{blk(p1, n, n === 2 ? "pig:verdi" : "pig:red", c >= 0 && lift > 0.5)}</g>; })}
    <g opacity={go}>{d.eq(480, 330, "2 × 2 × 3 = 12", { size: 40, anchor: "middle", color: "gold" })}</g>
    {d.word([480, 100], "공통 부품의 곱 — 최대공약수", { size: 32, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 06 최소공배수 — 기어가 다시 만날 때 ══════════ */
const gearDraw = (math) => (t, d, A, g) => {
  const C1 = math ? [690, 400] : [340, 330], R1 = math ? 84 : 132, C2 = [C1[0] + R1 + R1 * (2 / 3), C1[1]], R2 = R1 * (2 / 3);
  const th = 720 * ease(t, A(1), A(math ? 3 : 3) + 200, E.sine), teeth = Math.round((12 * th) / 360);
  const mk1 = polarS(C1, R1, -th), mk2 = polarS(C2, R2, 180 + th * 1.5);
  const meet = ease(t, A(3) + 200, A(3) + 700);
  if (math) {
    const rows = [[12, "teal", 120], [8, "coral", 200]], fin = ease(t, A(2), A(2) + 800);
    return <g>
      {rows.map(([m, c, y]) => <g key={m}>{d.label([70, y], `${m}의 배수`, { size: 24, color: c, anchor: "start" })}
        {Array.from({ length: m === 12 ? 3 : 4 }, (_, i) => { const v = m * (i + 1), x = 230 + i * 130, on = ease(t, A(1) + i * 300, A(1) + 300 + i * 300); return <g key={i} opacity={on}>{v === 24 && fin > 0 && <circle cx={x} cy={y} r={28} fill={d.col("gold")} fillOpacity={0.25 * fin} />}{d.label([x, y], `${v}`, { size: 30, color: v === 24 ? "gold" : "ink" })}</g>; })}</g>)}
      {d.word([360, 300], "처음 만나는 수 24 — 최소공배수", { size: 28, color: "gold", op: fin })}
      {P.Gear(d, C1, R1, 12, { rot: th, mark: null, op: ease(t, A(3) - 300, A(3)) })}{P.Gear(d, C2, R2, 8, { rot: -th * 1.5 + 22.5, mark: null, op: ease(t, A(3) - 300, A(3)) })}
    </g>;
  }
  return <g>
    {P.Gear(d, C1, R1, 12, { rot: th, mark: null })}
    {P.Gear(d, C2, R2, 8, { rot: -th * 1.5 + 22.5, mark: null, color: "pig:ochre" })}
    {d.circle(mk1, 12, { fill: "pig:red", color: "line", w: 2, k: 0.85 })}{d.circle(mk2, 12, { fill: "pig:lapis", color: "line", w: 2, k: 0.85 })}
    {meet > 0 && <circle cx={(C1[0] + C2[0]) / 2 + R1 / 6} cy={C1[1]} r={36} fill={d.col("gold")} fillOpacity={0.3 * meet} />}
    {d.label([C1[0], C1[1] + R1 + 50], "이 12개", { size: 26, color: "soft" })}{d.label([C2[0], C2[1] + R2 + 50], "이 8개", { size: 26, color: "soft" })}
    {d.plate(700, 90, 230, 120)}
    {d.word([815, 128], "지나간 이", { size: 24, color: "soft" })}
    {d.label([815, 178], `${teeth}`, { size: 44, color: teeth === 24 ? "gold" : "ink" })}
    {d.word([815, 280], `큰 기어 ${Math.floor(teeth / 12)}바퀴 · 작은 기어 ${Math.floor(teeth / 8)}바퀴`, { size: 22, color: "soft" })}
    {d.word([480, 600], "다시 만남! 24 = 12와 8의 최소공배수", { size: 30, color: "gold", op: meet })}
  </g>;
};

/* ══════════ 07 최소공배수의 활용 — 동시 출발, 그리고 재회 ══════════ */
const busDraw = (math) => (t, d, A) => {
  const tau = tv(t, [[0, 0], [600, 0], [A(1) + 300, 6.6], [A(math ? 2 : 3) - 300, 19], [A(math ? 2 : 3) + 500, 24]]);
  const TL = { x0: 170, u: 30, y: 560 }, tx = (v) => TL.x0 + v * TL.u;
  const lane = [[250, 6, "teal", "pig:yellow"], [400, 8, "coral", "pig:red"]];
  const meet = ease(t, A(math ? 2 : 3) + 400, A(math ? 2 : 3) + 900);
  return <g>
    {d.line([[tx(0), TL.y], [tx(24) + 30, TL.y]], { color: "line", w: 3 })}
    {Array.from({ length: 25 }, (_, i) => <g key={i}>{d.line([[tx(i), TL.y - (i % 2 ? 4 : 7)], [tx(i), TL.y + (i % 2 ? 4 : 7)]], { color: "line", w: 2 })}{i % 4 === 0 && d.label([tx(i), TL.y + 28], `${i}`, { size: 20, color: "soft" })}</g>)}
    {d.label([tx(24) + 54, TL.y], "분", { size: 22, color: "soft" })}
    {d.line([[tx(tau), TL.y - 26], [tx(tau), TL.y + 12]], { color: "gold", w: 4 })}
    {lane.map(([y, m, c, bc]) => { const x = 230 + 300 * (1 - Math.cos((2 * Math.PI * tau) / m)) / 2; return <g key={m}>
      {d.line([[200, y + 14], [600, y + 14]], { color: "soft", w: 2, dash: "10 8", op: 0.6 })}
      {math ? d.dot([x, y], { r: 12, color: c }) : P.Bus(d, [x, y + 10], 110, { color: bc })}
      {d.label([660, y], `${m}분마다`, { size: 26, color: c, anchor: "start" })}
      {Array.from({ length: Math.floor(tau / m + 1e-6) }, (_, i) => <g key={i}>{d.dot([tx((i + 1) * m), TL.y - (m === 6 ? 44 : 70)], { r: 9, color: c })}</g>)}
    </g>; })}
    {!math && <>{d.line([[180, 440], [180, 190]], { color: "pig:metal", w: 8 })}{d.poly([[146, 190], [214, 190], [214, 150], [146, 150]], { fill: "pig:lapis", color: "line", w: 2 })}{d.word([180, 170], "정류장", { size: 18, color: "ink", halo: false })}</>}
    {meet > 0 && <circle cx={tx(24)} cy={TL.y - 57} r={42} fill={d.col("gold")} fillOpacity={0.25 * meet} />}
    {d.word([480, 110], "24분 — 다시 나란히! 최소공배수", { size: 32, color: "gold", op: meet })}
  </g>;
};

/* ══════════ 08 최대공약수와 최소공배수의 관계 — 공통 밑동 ══════════ */
const glDraw = (math) => (t, d, A) => {
  const s1 = ease(t, A(1), A(1) + 800), s2 = ease(t, A(2), A(2) + 900), fin = ease(t, A(3), A(3) + 900);
  if (math) return <g>
    {d.eq(480, 130, "12 = ‹6› × 2,   18 = ‹6› × 3", { size: 38, anchor: "middle", color: "ink" })}
    {d.word([480, 200], "공통 밑동 G = 6", { size: 28, color: "gold", op: s1 })}
    {d.eq(480, 300, "L = ‹6› × 2 × 3 = 36", { size: 40, anchor: "middle", color: "teal", op: s2 })}
    <g opacity={fin}>{d.plate(220, 380, 520, 120)}{d.eq(480, 432, "G × L = 6 × 36 = 216", { size: 36, anchor: "middle", color: "ink" })}{d.eq(480, 480, "= 12 × 18", { size: 32, anchor: "middle", color: "gold" })}</g>
  </g>;
  const tower = (x, tops, lab, op) => <g opacity={op}>
    {P.Cube(d, [x, 540], 110, { color: "pig:ochre" })}{d.label([x - 6, 485], "6", { size: 36, color: "ink" })}
    {tops.map(([n, c], i) => <g key={i}>{P.Cube(d, [x, 430 - i * 80], 78, { color: c })}{d.label([x - 4, 391 - i * 80], n, { size: 30, color: "ink" })}</g>)}
    {d.label([x, 600], lab, { size: 32, color: "gold" })}
  </g>;
  return <g>
    {tower(190, [["2", "pig:verdi"]], "12", 1)}
    {tower(420, [["3", "pig:red"]], "18", 1)}
    {tower(720, [["2", "pig:verdi"], ["3", "pig:red"]], "36", s2)}
    <g opacity={s1}>{d.word([300, 120], "공통 밑동 G = 6", { size: 30, color: "gold" })}</g>
    {d.word([720, 120], "밑동 × 서로 다른 윗부분", { size: 26, color: "teal", op: fin })}
  </g>;
};

/* ══════════ 09 양수와 음수 — 언덕의 두 얼굴 ══════════ */
const hillDraw = (math) => (t, d, A) => {
  const sw = ease(t, A(2), A(2) + 1600), sx = lerp(820, 140, sw), right = sw < 0.5;
  if (math) {
    const nl = d.numberLine({ x0: 140, x1: 820, y: 400, from: -5, to: 5, size: 24 });
    return <g>
      {nl.node}
      <g opacity={ease(t, A(1), A(1) + 700)}>{d.line([[480, 400], [830, 400]], { color: "gold", w: 8, op: 0.5 })}{d.word([660, 330], "양(+)", { size: 36, color: "gold" })}</g>
      <g opacity={ease(t, A(2), A(2) + 700)}>{d.line([[130, 400], [480, 400]], { color: "lilac", w: 8, op: 0.5 })}{d.word([300, 330], "음(−)", { size: 36, color: "lilac" })}</g>
      {d.label([480, 360], "기준 0", { size: 26, color: "ink" })}
      {d.word([480, 540], "기준이 먼저, 이름은 그다음", { size: 32, color: "gold", op: ease(t, A(3), A(3) + 900) })}
    </g>;
  }
  const hill = Array.from({ length: 41 }, (_, i) => { const a = Math.PI - (i * Math.PI) / 40; return [480 + 300 * Math.cos(a), 520 - 200 * Math.sin(a)]; });
  const lit = hill.filter((p) => (right ? p[0] >= 480 : p[0] <= 480));
  return <g>
    {d.line([[60, 520], [900, 520]], { color: "soft", w: 3 })}
    {d.fillShape([...hill, [780, 520]], { color: "pig:green", k: 0.22 })}
    {d.fillShape([[480, 520], ...lit, [480, 320]], { color: "pig:yellow", k: 0.42 })}
    {d.curve(hill, { color: "line", w: 3 })}
    {P.Sun(d, [sx, 150 + 60 * Math.sin(Math.PI * sw)], 80, { spin: t / 50 })}
    {d.word([right ? 640 : 320, 450], "陽", { size: 60, color: "gold" })}
    {d.word([right ? 320 : 640, 450], "陰", { size: 60, color: "lilac" })}
    {d.word([480, 600], "해가 옮겨 가면 양과 음도 바뀌어요 — 기준이 먼저", { size: 26, color: "soft", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 10 정수와 유리수 — 수의 마트료시카 ══════════ */
const nestDraw = (math) => (t, d, A) => {
  const e1 = ease(t, A(1), A(1) + 1100), e2 = ease(t, A(2), A(2) + 1100);
  const D = [["유리수", "pig:red", 300, [210, 570], "−{1/2},  0.3"], ["정수", "pig:lapis", 220, [490, 570], "−2,  0"], ["자연수", "pig:verdi", 150, [740, 570], "1, 2, 3"]];
  if (math) {
    const ring = (rx, ry, c, op) => d.curve(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [480 + rx * Math.cos(a), 340 + ry * Math.sin(a)]; }), { closed: true, color: c, w: 3.4, fill: c, fo: 0.07, op });
    return <g>
      {ring(400, 250, "teal", 1)}{ring(260, 160, "lilac", ease(t, A(1), A(1) + 700))}{ring(130, 80, "coral", ease(t, A(2), A(2) + 700))}
      {d.word([480, 120], "유리수", { size: 30, color: "teal" })}{d.eq(220, 340, "−{1/2}", { size: 30, color: "ink", anchor: "middle" })}{d.eq(740, 360, "0.3", { size: 30, color: "ink", anchor: "middle" })}
      <g opacity={ease(t, A(1), A(1) + 700)}>{d.word([480, 205], "정수", { size: 28, color: "lilac" })}{d.eq(310, 350, "−2", { size: 30, anchor: "middle" })}{d.eq(650, 350, "0", { size: 30, anchor: "middle" })}</g>
      <g opacity={ease(t, A(2), A(2) + 700)}>{d.word([480, 300], "자연수", { size: 26, color: "coral" })}{d.eq(480, 370, "1, 2, 3", { size: 28, anchor: "middle" })}</g>
    </g>;
  }
  return <g>
    {D.map(([nm, c, s, at, ex], i) => { const op = i === 0 ? 1 : i === 1 ? e1 : e2; const from = i === 0 ? at : D[i - 1][3]; const pos = lerp2(from, at, i === 1 ? e1 : i === 2 ? e2 : 1);
      return <g key={nm} opacity={op}>{P.Doll(d, pos, s, { color: c })}{d.word([pos[0], pos[1] - s - 26], nm, { size: 30, color: "gold" })}{d.eq(pos[0], pos[1] + 44, ex, { size: 24, anchor: "middle", color: "soft" })}</g>; })}
    {d.word([480, 90], "유리수 ⊃ 정수 ⊃ 자연수 — 포개진 수의 가족", { size: 28, color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 11 수직선 — 간격은 똑같이 ══════════ */
const NLX = { x0: 160, u: 100, y: 450 };
const nx = (v) => NLX.x0 + v * NLX.u;
const nlDraw = (math) => (t, d, A) => {
  const nl = d.numberLine({ x0: nx(-1), x1: nx(6), y: NLX.y, from: -1, to: 6, size: 26, p: ease(t, 0, 900) });
  const k = tv(t, [[A(1), 0], [A(1) + 500, 1], [A(1) + 900, 1], [A(1) + 1400, 2], [A(1) + 1800, 2], [A(1) + 2300, 3]]), walking = t > A(1) && t < A(1) + 2400;
  return <g>
    {nl.node}
    {math ? d.dot([nx(0), NLX.y], { r: 10, color: "gold" }) : P.Post(d, [nx(0), NLX.y], [nx(0), NLX.y - 130], { w: 12 })}
    {d.label([nx(0), NLX.y - (math ? 30 : 160)], "원점 0", { size: 26, color: "gold" })}
    {[1, 2, 3].map((v) => <g key={v} opacity={clamp(k - v + 1)}>{d.curve([[nx(v - 1), NLX.y - 14], [nx(v - 0.5), NLX.y - 56], [nx(v), NLX.y - 14]], { color: "teal", w: 3 })}{d.label([nx(v - 0.5), NLX.y - 74], "1칸", { size: 22, color: "teal" })}</g>)}
    {!math && P.Kid(d, [nx(k), NLX.y - 4], 90, { walk: walking ? (t / 600) % 1 : null, color: "pig:verdi", op: ease(t, A(1) - 400, A(1)) })}
    <g opacity={ease(t, A(2), A(2) + 900)}>{d.arrow([nx(0.5), 590], [nx(5.5), 590], { color: "gold", w: 4, h: 18 })}{d.word([nx(3), 560], "오른쪽으로 갈수록 큰 수", { size: 28, color: "gold" })}</g>
  </g>;
};

/* ══════════ 12 절댓값 — 방향은 달라도 거리는 같다 ══════════ */
const absDraw = (math) => (t, d, A) => {
  const X = { x0: 130, u: 70, y: 450 }, px = (v) => X.x0 + (v + 5) * X.u;
  const nl = d.numberLine({ x0: px(-5), x1: px(5), y: X.y, from: -5, to: 5, size: 24 });
  const v = tv(t, [[0, 0], [500, 0], [A(1) - 200, -3], [A(2), -3], [A(2) + 400, 0], [A(2) + 1600, 3]]);
  const runs = (t > 500 && t < A(1) - 200) || (t > A(2) && t < A(2) + 1600), l3 = ease(t, A(1), A(1) + 700), r3 = ease(t, A(2) + 1600, A(2) + 2200);
  const br = (a, b, y, c, s) => <g>{d.line([[px(a), y], [px(b), y]], { color: c, w: 3 })}{d.line([[px(a), y - 10], [px(a), y + 10]], { color: c, w: 3 })}{d.line([[px(b), y - 10], [px(b), y + 10]], { color: c, w: 3 })}{d.label([px((a + b) / 2), y - 26], s, { size: 28, color: c })}</g>;
  return <g>
    {nl.node}
    {math ? d.dot([px(0), X.y], { r: 9, color: "line" }) : P.House(d, [px(0), X.y - 4], 90)}
    {math ? d.dot([px(v), X.y], { r: 11, color: "gold" }) : P.Puppy(d, [px(v) - 10, X.y - 2], 70, { face: v < 0 && t < A(2) ? -1 : 1, run: runs ? (t / 260) % 1 : null })}
    <g opacity={l3}>{br(-3, 0, 560, "teal", "3")}{d.eq(px(-1.5), 620, "|−3| = 3", { size: 30, anchor: "middle", color: "teal" })}</g>
    <g opacity={r3}>{br(0, 3, 560, "coral", "3")}{d.eq(px(1.5), 620, "|+3| = 3", { size: 30, anchor: "middle", color: "coral" })}</g>
    {d.word([480, 120], math ? "방향은 달라도 거리는 같다 — 절댓값" : "집에서 떨어진 거리", { size: 30, color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 13 수의 대소 — 물 위의 새, 물 아래의 물고기 ══════════ */
const waterDraw = (math) => (t, d, A) => {
  const Y0 = 330, u = 50, py = (v) => Y0 - v * u;
  const bv = tv(t, [[0, 4], [A(1), 4], [A(1) + 1400, 0.4]]), fv = tv(t, [[0, -4], [A(2), -4], [A(2) + 1400, -0.4]]);
  const wave = Array.from({ length: 25 }, (_, i) => [60 + i * 35, Y0 + 5 * Math.sin(i * 0.9 + t / 300)]);
  return <g>
    {math ? d.wash([[60, Y0], [900, Y0], [900, 620], [60, 620]], { color: "sky", fo: 0.16 }) : d.fillShape([...wave, [900, 620], [60, 620]], { color: "pig:lapis", k: 0.3 })}
    {d.curve(wave, { color: math ? "sky" : "pig:lapis", w: 4 })}
    {d.line([[480, py(5.5)], [480, py(-5.5)]], { color: "line", w: 2.6 })}
    {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((v) => <g key={v}>{d.line([[470, py(v)], [490, py(v)]], { color: "line", w: 2 })}{d.label([510, py(v)], v < 0 ? `−${-v}` : `${v}`, { size: 20, color: "soft", anchor: "start" })}</g>)}
    {math ? d.dot([400, py(bv)], { r: 12, color: "gold" }) : P.Bird(d, [400, py(bv) - 6], 60, { flap: t / 220 })}
    {math ? d.dot([400, py(fv)], { r: 12, color: "teal" }) : P.Fish(d, [400, py(fv)], 80, { color: "pig:ochre", face: -1 })}
    {d.label([300, py(bv)], math ? "양수" : "새", { size: 26, color: "gold", anchor: "end" })}
    {d.label([300, py(fv)], math ? "음수" : "물고기", { size: 26, color: "teal", anchor: "end" })}
    {d.word([700, py(0) - 30], "0 (물 표면)", { size: 24, color: "soft" })}
    {d.eq(700, 140, "(음수) < 0 < (양수)", { size: 34, anchor: "middle", color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 14 부등호 — 악어 입은 큰 쪽으로 ══════════ */
const crocDraw = (math) => (t, d, A) => {
  const turn = ease(t, A(2), A(2) + 900), face = turn < 0.5 ? 1 : -1, open = 0.55 + 0.25 * Math.sin(t / 260);
  const L = turn < 0.5 ? "3" : "9", R = turn < 0.5 ? "7" : "2", fin = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  if (math) return <g>
    {d.eq(480, 200, "3 < 7", { size: 70, anchor: "middle", color: "ink", op: ease(t, 200, 800) })}
    {d.eq(480, 330, "9 > 2", { size: 70, anchor: "middle", color: "ink", op: ease(t, 900, 1500) })}
    {d.word([480, 410], "벌어진 쪽이 큰 수", { size: 30, color: "gold", op: ease(t, A(1), A(1) + 800) })}
    <g opacity={fin}>{d.eq(480, 520, "*x* ≤ 3", { size: 54, anchor: "middle", color: "teal" })}{d.word([480, 590], "≤ — 같아도 된다는 뜻", { size: 28, color: "teal" })}</g>
  </g>;
  return <g>
    {P.Fish(d, [190, 360], 150, { label: L, face: 1, color: "pig:ochre" })}
    {P.Fish(d, [770, 360], 150, { label: R, face: -1, color: "pig:verdi" })}
    {P.Croc(d, [480 - face * 90, 370], 230, { open, face })}
    {d.word([480, 120], face > 0 ? "입이 7 쪽으로" : "이번엔 9 쪽으로", { size: 30, color: "gold" })}
    {d.eq(480, 560, face > 0 ? "3 < 7" : "9 > 2", { size: 54, anchor: "middle", color: "ink" })}
    {d.word([480, 620], "부등호는 큰 쪽으로 벌어진 입", { size: 26, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 15 유리수의 덧셈 — 수직선 걷기 ══════════ */
const walkDraw = (math) => (t, d, A) => {
  const X = { x0: 120, u: 60 }, px = (v) => X.x0 + (v + 6) * X.u, Y = 430;
  const nl = d.numberLine({ x0: px(-6), x1: px(6), y: Y, from: -6, to: 6, size: 22 });
  const f1 = math ? A(1) : A(0) + 500, f2 = math ? A(2) : A(1);
  const v = tv(t, [[0, 0], [f1, 0], [f1 + 1300, 3], [f2, 3], [f2 + 2200, -4]]), walking = (t > f1 && t < f1 + 1300) || (t > f2 && t < f2 + 2200);
  const a1 = ease(t, f1, f1 + 1300), a2 = ease(t, f2, f2 + 2200), fin = ease(t, A(math ? 3 : 2), A(math ? 3 : 2) + 900);
  return <g>
    {nl.node}
    {math ? d.dot([px(0), Y], { r: 9, color: "line" }) : P.Flag(d, [px(0), Y - 2], 110, { wave: t / 700 })}
    {d.arrow([px(0), 330], [px(3), 330], { color: "teal", w: 4, h: 16, prog: a1 })}
    {d.label([px(1.5), 300], "+3", { size: 30, color: "teal", op: a1 })}
    {d.arrow([px(3), 260], [px(-4), 260], { color: "coral", w: 4, h: 16, prog: a2 })}
    {d.label([px(-0.5), 230], "−7", { size: 30, color: "coral", op: a2 })}
    {math ? d.dot([px(v), Y], { r: 11, color: "gold" }) : P.Kid(d, [px(v), Y - 4], 86, { walk: walking ? (t / 600) % 1 : null, face: t > f2 ? -1 : 1, color: "pig:verdi" })}
    {d.eq(480, 580, "(+3) + (−7) = −4", { size: 40, anchor: "middle", color: "gold", op: fin })}
  </g>;
};

/* ══════════ 16 유리수의 곱셈 — 반대의 반대 ══════════ */
const revDraw = (math) => (t, d, A) => {
  if (math) {
    const X = { x0: 130, u: 50 }, px = (v) => X.x0 + (v + 7) * X.u, Y = 470;
    const nl = d.numberLine({ x0: px(-7), x1: px(7), y: Y, from: -7, to: 7, size: 20, every: 1 });
    const s1 = ease(t, A(1), A(1) + 1200), s2 = ease(t, A(2), A(2) + 1200);
    return <g>
      {d.plate(200, 50, 560, 120)}
      {d.eq(480, 100, "같은 부호 → +,  다른 부호 → −", { size: 32, anchor: "middle", color: "ink" })}
      {d.eq(480, 150, "(−) × (−) = (+) — 반대의 반대", { size: 28, anchor: "middle", color: "gold", op: ease(t, A(1), A(1) + 700) })}
      {nl.node}
      {d.arrow([px(0), 380], [px(-3), 380], { color: "coral", w: 3.4, h: 14, prog: s1 })}{d.arrow([px(-3), 380], [px(-6), 380], { color: "coral", w: 3.4, h: 14, prog: clamp(s1 * 2 - 1) })}
      {d.label([px(-3), 350], "(−3) × 2 = −6", { size: 24, color: "coral", op: s1 })}
      {d.arrow([px(0), 300], [px(3), 300], { color: "teal", w: 3.4, h: 14, prog: s2 })}{d.arrow([px(3), 300], [px(6), 300], { color: "teal", w: 3.4, h: 14, prog: clamp(s2 * 2 - 1) })}
      {d.label([px(3), 270], "(−3) × (−2) = +6", { size: 24, color: "teal", op: s2 })}
      {d.word([480, 600], "−2 는 방향까지 뒤집어요", { size: 26, color: "gold", op: s2 })}
    </g>;
  }
  const rev = t > A(1) + 600, x = rev ? lerp(260, 680, ease(t, A(1) + 600, A(3) - 200, E.lin)) : lerp(680, 260, ease(t, 300, A(1) - 100, E.lin));
  const frame = [[150, 120], [810, 120], [810, 500], [150, 500]];
  return <g>
    {d.poly(frame, { fill: "pig:dark", fo: 0.5, k: 0.5, color: "line", w: 3 })}
    {Array.from({ length: 12 }, (_, i) => <g key={i}>{d.poly([[170 + i * 54, 100], [196 + i * 54, 100], [196 + i * 54, 112], [170 + i * 54, 112]], { fill: "pig:white", k: 0.6, w: 0.5 })}{d.poly([[170 + i * 54, 508], [196 + i * 54, 508], [196 + i * 54, 520], [170 + i * 54, 520]], { fill: "pig:white", k: 0.6, w: 0.5 })}</g>)}
    {d.line([[180, 440], [780, 440]], { color: "soft", w: 2 })}
    {P.Kid(d, [x, 440], 120, { walk: (t / 600) % 1 * (rev ? -1 : 1), face: 1, color: "pig:verdi" })}
    {d.word([480, 170], rev ? "◀◀ 거꾸로 재생" : "앞을 보고 뒤로 걷기 = (−)", { size: 28, color: rev ? "teal" : "coral" })}
    {d.word([480, 580], "앞으로 걷는 것처럼 보여요", { size: 28, color: "teal", op: ease(t, A(2), A(2) + 800) })}
    {d.eq(480, 620, "(−) × (−) = (+)", { size: 32, anchor: "middle", color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 17 혼합 계산 — 눈사람은 순서대로 ══════════ */
const snowDraw = (math) => (t, d, A) => {
  if (math) {
    const steps = [["3 + 4 × ‹2^{3}›", "거듭제곱 먼저"], ["3 + ‹4 × 8›", "곱셈"], ["‹3 + 32›", "덧셈은 마지막"], ["35", ""]];
    return <g>
      {P.Hat(d, [180, 300], 90, { op: fade(t, 200, A(1) - 200) })}{cross(d, [180, 230], 40, { op: fade(t, 900, A(1) - 200) })}
      {d.word([180, 360], "모자부터? ✕", { size: 24, color: "coral", op: fade(t, 900, A(1) - 200) })}
      {steps.map(([s, w], i) => { const o = ease(t, i === 0 ? 200 : A(i) , (i === 0 ? 200 : A(i)) + 700); return <g key={i} opacity={o}>
        {d.eq(520, 150 + i * 110, i < 3 ? s : "= 35", { size: 40, anchor: "middle", color: i === 3 ? "gold" : "ink" })}
        {w && d.word([780, 142 + i * 110], w, { size: 24, color: "teal", anchor: "start" })}
      </g>; })}
    </g>;
  }
  const bad = t < A(2), drop = ease(t, A(1), A(1) + 700, E.drop), squash = ease(t, A(1) + 500, A(1) + 700);
  const b1 = ease(t, A(2), A(2) + 600, E.drop), b2 = ease(t, A(2) + 700, A(2) + 1300, E.drop), b3 = ease(t, A(2) + 1400, A(2) + 2000, E.drop), hat = ease(t, A(3), A(3) + 700, E.drop);
  const ball = (cx, cy, r, k) => <g opacity={k > 0 ? 1 : 0}>{d.circle([cx, lerp(-80, cy, k)], r, { fill: "pig:white", k: 0.85, color: "line", w: 2.4 })}</g>;
  return <g>
    {d.line([[100, 560], [860, 560]], { color: "soft", w: 3 })}
    {bad ? <g>
      {P.Hat(d, [480, 560], 120, { squash })}
      {ball(480, 480, 80, drop)}
      {cross(d, [640, 420], 40, { op: squash })}
      {d.word([480, 140], "모자부터 놓으면?", { size: 30, color: "coral" })}
    </g> : <g>
      {ball(480, 480, 82, b1)}{ball(480, 345, 60, b2)}{ball(480, 245, 44, b3)}
      {b3 > 0.9 && <>{d.dot([466, 238], { r: 5, color: "pig:dark" })}{d.dot([494, 238], { r: 5, color: "pig:dark" })}</>}
      {P.Hat(d, [480, lerp(-40, 205, hat)], 92, { op: hat > 0 ? 1 : 0 })}
      {d.word([700, 480], "① 큰 공", { size: 24, color: "soft", anchor: "start", op: b1 })}{d.word([700, 345], "② 중간 공", { size: 24, color: "soft", anchor: "start", op: b2 })}
      {d.word([700, 245], "③ 머리", { size: 24, color: "soft", anchor: "start", op: b3 })}{d.word([700, 170], "④ 모자", { size: 24, color: "gold", anchor: "start", op: hat })}
      {d.word([480, 610], "계산도 순서가 있어요", { size: 28, color: "gold", op: hat })}
    </g>}
  </g>;
};

/* ══════════ 18 유리수 계산의 활용 — 두 집 사이, 한가운데 ══════════ */
const midDraw = (math) => (t, d, A) => {
  const X = { x0: 130, u: 70 }, px = (v) => X.x0 + (v + 4) * X.u, Y = 440;
  const nl = d.numberLine({ x0: px(-4), x1: px(6), y: Y, from: -4, to: 6, size: 22 });
  const v = tv(t, [[0, -3], [A(1), -3], [A(1) + 2000, 5], [A(math ? 2 : 3), 5], [A(math ? 2 : 3) + 1200, 1]]);
  const walking = (t > A(1) && t < A(1) + 2000) || (t > A(math ? 2 : 3) && t < A(math ? 2 : 3) + 1200);
  const dist = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800), midO = ease(t, A(math ? 2 : 3) + 1000, A(math ? 2 : 3) + 1600);
  return <g>
    {nl.node}
    {math ? <>{d.dot([px(-3), Y], { r: 9, color: "teal" })}{d.dot([px(5), Y], { r: 9, color: "coral" })}{d.label([px(-3), Y - 34], "A(−3)", { size: 26 })}{d.label([px(5), Y - 34], "B(5)", { size: 26 })}</>
      : <>{P.House(d, [px(-3), Y - 4], 80)}{P.House(d, [px(5), Y - 4], 80)}{d.label([px(-3), Y + 64], "A", { size: 26 })}{d.label([px(5), Y + 64], "B", { size: 26 })}</>}
    <g opacity={dist}>{d.line([[px(-3), 300], [px(5), 300]], { color: "teal", w: 3 })}{d.line([[px(-3), 290], [px(-3), 310]], { color: "teal", w: 3 })}{d.line([[px(5), 290], [px(5), 310]], { color: "teal", w: 3 })}
      {d.label([px(1), 274], "5 − (−3) = 8", { size: 28, color: "teal" })}</g>
    {!math && P.Kid(d, [px(v), Y - 4], 80, { walk: walking ? (t / 600) % 1 : null, face: t > A(3) ? -1 : 1, color: "pig:verdi", op: ease(t, A(1) - 400, A(1)) })}
    {math ? d.dot([px(1), Y], { r: 11, color: "gold", op: midO }) : P.Flag(d, [px(1) + 14, Y - 2], 100, { wave: t / 700, op: midO, color: "pig:yellow" })}
    {d.eq(480, 590, math ? "한가운데 = {(−3) + 5/2} = 1" : "절반 4 만큼 돌아오면 — 한가운데 1", { size: math ? 34 : 28, anchor: "middle", color: "gold", op: midO })}
  </g>;
};

/* ══════════ 19 곱셈 기호의 생략 — 붙여 쓰면 곱하기 ══════════ */
const omitDraw = (math) => (t, d, A) => {
  const j1 = ease(t, A(1), A(1) + 900), s2 = ease(t, A(2), A(2) + 900), s3 = ease(t, A(3), A(3) + 900);
  return <g>
    {d.eq(lerp(380, 430, j1), 180, "3", { size: 70, anchor: "middle", color: "ink" })}
    {d.eq(480, 180, "×", { size: 60, anchor: "middle", color: "coral", op: 1 - j1 })}
    {d.eq(lerp(580, 490, j1), 180, "*a*", { size: 70, anchor: "middle", color: "ink" })}
    {d.word([480, 250], "기호를 지우고 딱 붙이면 3a", { size: 26, color: "gold", op: j1 })}
    <g opacity={s2}>
      {d.eq(260, 420, "*a* × *a* = *a*^{2}", { size: 52, anchor: "middle", color: "ink" })}
      {!math && <>{P.Cube(d, [640, 520], 80, { color: "pig:verdi" })}{P.Cube(d, [640, 440], 80, { color: "pig:verdi" })}{d.label([636, 476], "*a*", { size: 30 })}{d.label([636, 396], "*a*", { size: 30 })}{d.word([760, 440], "층으로 쌓아요", { size: 24, color: "soft", anchor: "start" })}</>}
    </g>
    {math && <g opacity={s3}>{d.plate(470, 360, 430, 110)}{d.eq(685, 404, "*b* × 2 × *a* = 2*ab*", { size: 36, anchor: "middle", color: "ink" })}{d.word([685, 450], "수는 앞, 문자는 알파벳 순", { size: 22, color: "gold" })}</g>}
    {!math && d.eq(480, 600, "*a*^{2} — 거듭제곱으로 써요", { size: 30, anchor: "middle", color: "gold", op: s3 })}
  </g>;
};

/* ══════════ 20 문자를 사용한 식 — 값을 담는 상자 ══════════ */
const varBoxDraw = (math) => (t, d, A) => {
  const n = Math.min(3, Math.floor(tv(t, [[0, 0], [A(1), 0], [A(1) + 300, 1], [A(2), 1], [A(2) + 300, 2], [A(2) + 1000, 2], [A(2) + 1300, 3]]) + 0.001));
  const rows = [[1, 5], [2, 10], [3, 15]];
  return <g>
    {math ? <g>{d.poly([[200, 520], [380, 520], [380, 380], [200, 380]], { fill: "teal", fo: 0.12, color: "teal", w: 3 })}{d.label([290, 450], n ? `${n}` : "*x*", { size: 60, color: n ? "gold" : "teal" })}</g>
      : <g>{P.Box(d, [290, 540], 200, { label: "x" })}{Array.from({ length: n }, (_, i) => <g key={i}>{P.Apple(d, [230 + i * 60, 430], 56)}</g>)}</g>}
    {d.eq(290, 600, "5*x*", { size: 40, anchor: "middle", color: "gold" })}
    {d.plate(560, 160, 330, 300)}
    {d.eq(610, 210, math ? "*x*" : "사과", { size: 28, color: "soft" })}{d.eq(780, 210, "5*x*", { size: 28, color: "soft" })}
    {rows.map(([a, p], i) => <g key={i} opacity={n > i ? 1 : 0.15}>{d.eq(610, 280 + i * 64, `${a}`, { size: 32, color: "ink" })}{d.eq(780, 280 + i * 64, `${p}${math ? "" : "원"}`, { size: 32, color: n === i + 1 ? "gold" : "ink" })}</g>)}
    {d.word([725, 520], math ? "문자 = 아직 안 정해진 값" : "무엇을 넣어도 5x 는 그대로", { size: 24, color: "gold", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900) })}
  </g>;
};

/* ══════════ 21 식의 값 — 같은 기계, 다른 개수 ══════════ */
const juiceDraw = (math) => (t, d, A) => {
  const n = Math.min(3, Math.floor(tv(t, [[0, 0], [A(1), 0], [A(1) + 600, 1], [A(2) - 400, 1], [A(2), 2], [A(2) + 900, 2], [A(2) + 1300, 3]]) + 0.001));
  const lv = tv(t, [[0, 0], [A(1), 0], [A(1) + 900, 1], [A(2) - 400, 1], [A(2) + 300, 2], [A(2) + 900, 2], [A(2) + 1600, 3]]) / 3;
  return <g>
    {math ? <g>{d.poly([[240, 520], [460, 520], [460, 360], [240, 360]], { fill: "teal", fo: 0.12, color: "teal", w: 3 })}{d.eq(350, 450, "100*x*", { size: 44, anchor: "middle", color: "teal" })}{d.label([350, 330], `*x* = ${n || "?"}`, { size: 30, color: "gold" })}</g>
      : <g>{P.Juicer(d, [340, 540], 200, { label: "100x", spin: t / 70 })}{Array.from({ length: n }, (_, i) => <g key={i}>{P.Orange(d, [270 + i * 56, 330], 50)}</g>)}</g>}
    {P.Jar(d, [600, 560], 120, 230, { level: lv, liquid: "pig:ochre" })}
    {d.label([600, 300], `${Math.round(lv * 300)} mL`, { size: 32, color: "gold" })}
    {d.plate(700, 200, 220, 230)}
    {[1, 2, 3].map((k, i) => <g key={k} opacity={n > i ? 1 : 0.2}>{d.eq(720, 260 + i * 64, `${k}개 → ${k * 100}`, { size: 28, color: "ink" })}</g>)}
    {d.word([480, 110], math ? "대입해서 나온 값 — 식의 값" : "넣는 개수에 따라 나오는 값 — 식의 값", { size: 28, color: "gold", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900) })}
  </g>;
};

/* ══════════ 22 다항식과 일차식 — 항은 기차 칸 ══════════ */
const trainDraw = (math) => (t, d, A) => {
  const roll = 40 * (1 - ease(t, 0, 1400, E.out)), Y = 470;
  const cars = [["−3*x*", "pig:red"], ["+8*y*", "pig:lapis"], ["−5", "pig:verdi"]];
  const cx = (i) => 330 + i * 200 + roll;
  const hl = ease(t, A(1), A(1) + 700), cst = ease(t, A(2), A(2) + 700), cf = ease(t, A(3), A(3) + 700);
  return <g>
    {d.line([[40, Y + 30], [930, Y + 30]], { color: "soft", w: 3 })}
    {!math && <g>
      {d.poly([[70 + roll, Y + 10], [230 + roll, Y + 10], [230 + roll, Y - 90], [160 + roll, Y - 90], [160 + roll, Y - 130], [110 + roll, Y - 130], [110 + roll, Y - 90], [70 + roll, Y - 70]], { fill: "pig:dark", k: 0.6, color: "line", w: 2.6 })}
      {d.poly([[120 + roll, Y - 130], [150 + roll, Y - 130], [156 + roll, Y - 160], [114 + roll, Y - 160]], { fill: "pig:metal", color: "line", w: 2 })}
      {[110, 190].map((x) => <g key={x}>{d.circle([x + roll, Y + 14], 20, { fill: "pig:dark", color: "line", w: 2 })}</g>)}
    </g>}
    {cars.map(([s, c], i) => { const x = cx(i), on = i === 2 ? cst : i === 0 ? cf : 0; return <g key={i}>
      {math ? d.poly([[x - 85, Y + 10], [x + 85, Y + 10], [x + 85, Y - 90], [x - 85, Y - 90]], { fill: on ? "gold" : "sky", fo: 0.15, color: on ? "gold" : "line", w: 3 })
        : <>{d.poly([[x - 85, Y + 10], [x + 85, Y + 10], [x + 85, Y - 90], [x - 85, Y - 90]], { fill: c, color: on ? "gold" : "line", w: on ? 4 : 2.6 })}{[-50, 50].map((dx) => <g key={dx}>{d.circle([x + dx, Y + 14], 18, { fill: "pig:dark", color: "line", w: 2 })}</g>)}</>}
      {d.eq(x, Y - 30, s, { size: 40, anchor: "middle", color: "ink" })}
      {i < 2 && d.line([[x + 85, Y - 20], [x + 115, Y - 20]], { color: "line", w: 4 })}
    </g>; })}
    <g opacity={hl * (1 - cst)}>{d.word([530, 300], "부호까지 한 칸 — 항 3개", { size: 28, color: "gold" })}</g>
    <g opacity={cst}>{d.word([cx(2), 300], "문자 없는 칸 — 상수항", { size: 26, color: "gold" })}</g>
    <g opacity={cf}>{d.word([cx(0), 260], "*x* 앞의 −3 — 계수", { size: 26, color: "teal" })}{d.arrow([cx(0) - 20, 290], [cx(0) - 30, Y - 70], { color: "teal", w: 3, h: 12 })}</g>
    {d.eq(480, 120, "−3*x* + 8*y* − 5", { size: 44, anchor: "middle", color: "ink" })}
  </g>;
};

/* ══════════ 23 동류항 — 같은 것끼리 모으기 ══════════ */
const likeDraw = (math) => (t, d, A) => {
  const sort = ease(t, A(1), A(math ? 2 : 1) + 1400);
  if (math) {
    const toks = [["2*a*", 0], ["+ *b*", 1], ["+ 3*a*", 0]];
    const pos0 = (i) => [280 + i * 170, 220], pos1 = (i) => (toks[i][1] === 0 ? [300 + (i ? 160 : 0), 400] : [700, 400]);
    return <g>
      {toks.map(([s, k], i) => <g key={i}>{d.eq(...lerp2(pos0(i), pos1(i), sort), s, { size: 44, anchor: "middle", color: k ? "coral" : "teal" })}</g>)}
      {d.word([380, 480], "a 끼리", { size: 26, color: "teal", op: sort })}{d.word([700, 480], "b 끼리", { size: 26, color: "coral", op: sort })}
      {d.eq(480, 590, "5*a* + *b*", { size: 50, anchor: "middle", color: "gold", op: ease(t, A(3), A(3) + 800) })}
    </g>;
  }
  const items = [[1, 0], [0, 1], [1, 2], [0, 3], [1, 4]], start = (i) => [200 + i * 140, 220 + (i % 2) * 60];
  let ai = 0, oi = 0;
  return <g>
    {P.Basket(d, [300, 560], 220)}{P.Basket(d, [680, 560], 220)}
    {items.map(([isA], i) => { const end = isA ? [240 + ai++ * 60, 470] : [650 + oi++ * 60, 470]; const p = lerp2(start(i), end, sort);
      return <g key={i}>{isA ? P.Apple(d, p, 56) : P.Orange(d, p, 56)}</g>; })}
    {d.eq(300, 610, "3*a*", { size: 36, anchor: "middle", color: "gold", op: ease(t, A(2), A(2) + 700) })}
    {d.eq(680, 610, "2*b*", { size: 36, anchor: "middle", color: "gold", op: ease(t, A(2), A(2) + 700) })}
    {d.word([480, 100], "종류가 다르면 더 합칠 수 없어요 — 동류항끼리만", { size: 28, color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 24 방정식과 항등식 — 맞는 열쇠만 여는 자물쇠 ══════════ */
const keyLockDraw = (math) => (t, d, A) => {
  const LX = 280, RX = 700, LY = 420;
  const tryK = (i) => ease(t, 400 + i * 900, 900 + i * 900), tryOff = (i) => fade(t, 400 + i * 900, 1200 + i * 900, 400, 300);
  const openL = ease(t, A(2), A(2) + 600, E.back), openR = ease(t, A(3) + 600, A(3) + 1100, E.back);
  const kOn = (i) => (i < 2 ? tryOff(i) : ease(t, A(1) + 600, A(1) + 1200));
  return <g>
    {P.Lock(d, [LX, LY], 170, { open: openL })}{P.Lock(d, [RX, LY], 170, { open: openR })}
    {d.plate(LX - 150, 470, 300, 110)}{d.word([LX, 500], "방정식", { size: 26, color: "teal" })}{d.eq(LX, 556, "*x* + 2 = 5", { size: 30, anchor: "middle" })}
    {d.plate(RX - 170, 470, 340, 110)}{d.word([RX, 500], "항등식", { size: 26, color: "coral" })}{d.eq(RX, 556, "2(*x* + 1) = 2*x* + 2", { size: 28, anchor: "middle" })}
    {[1, 2, 3].map((k, i) => { const op = i < 2 ? kOn(i) : kOn(2); const p = i < 2 ? lerp2([LX - 200, 200], [LX - 10, LY - 50], tryK(i)) : lerp2([LX - 200, 200], [LX - 10, LY - 50], ease(t, A(1) + 600, A(2)));
      return <g key={k} opacity={t < A(3) ? op : 0}>{P.Key(d, p, 110, { rot: 0, color: ["pig:red", "pig:lapis", "pig:yellow"][i] })}{d.label([p[0], p[1] - 30], `${k}`, { size: 26, color: "ink" })}</g>; })}
    {[0, 1].map((i) => <g key={i}>{cross(d, [LX + 120, 200 + i * 60], 26, { op: ease(t, 1000 + i * 900, 1200 + i * 900) * (1 - ease(t, A(2), A(2) + 400)) })}</g>)}
    {d.word([LX, 140], "*x* = 3 만 열려요 — 해", { size: 26, color: "gold", op: openL })}
    {[1, 2, 3].map((k, i) => { const p = lerp2([RX + 220, 160 + i * 70], [RX + 10, LY - 50], ease(t, A(3) + i * 250, A(3) + 600 + i * 250)); return <g key={`r${k}`} opacity={ease(t, A(3) - 300, A(3))}>{P.Key(d, p, 90, { rot: 180, color: ["pig:red", "pig:lapis", "pig:yellow"][i] })}</g>; })}
    {d.word([RX, 140], "어떤 열쇠든 열려요", { size: 26, color: "coral", op: openR })}
  </g>;
};

/* ══════════ 25 등식의 성질 — 양팔저울 ══════════ */
const scaleDraw = (math) => (t, d, A) => {
  const cnt = (ks) => tv(t, ks);
  const L = math ? cnt([[0, 3], [A(1), 3], [A(1) + 600, 0]]) : cnt([[0, 2], [A(1), 2], [A(1) + 500, 3], [A(5), 3], [A(5) + 500, 4], [A(7), 4], [A(7) + 600, 2]]);
  const R = math ? cnt([[0, 7], [A(2), 7], [A(2) + 600, 4]]) : cnt([[0, 2], [A(3), 2], [A(3) + 500, 3], [A(5), 3], [A(5) + 500, 4], [A(7), 4], [A(7) + 600, 2]]);
  const pouch = math ? 4 : 0, diff = (pouch + L) - R;
  const wob = !math && t > A(5) && t < A(6) + 800 ? Math.sin((t - A(5)) / 120) * 6 * (1 - clamp((t - A(5)) / 2400)) : 0;
  const tilt = clamp(diff * 7, -14, 14) + wob;
  const B = P.Balance(d, [480, 560], 330, { tilt });
  const pile = (sg, n, kind) => { const p = B.pan(sg), out = []; const N = Math.round(n * 100) / 100, whole = Math.floor(N + 1e-6), frac = N - whole;
    for (let i = 0; i < Math.ceil(N - 1e-6); i++) { const op = i < whole ? 1 : frac; const x = p[0] + ((i % 4) - 1.5) * (math ? 30 : 40), y = p[1] - 4 - Math.floor(i / 4) * (math ? 30 : 42);
      out.push(<g key={i} opacity={op}>{kind === "unit" ? d.poly([[x - 13, y], [x + 13, y], [x + 13, y - 26], [x - 13, y - 26]], { fill: "pig:ochre", fo: 0.5, k: 0.6, color: "line", w: 1.8 }) : P.Weight(d, [x, y], 36)}</g>); }
    return out; };
  return <g>
    {B.node}
    {math && <g>{P.Pouch(d, [B.pan(-1)[0] - 70, B.pan(-1)[1] - 4], 62, { label: "x" })}</g>}
    {pile(-1, L, math ? "unit" : "w")}{pile(1, R, math ? "unit" : "w")}
    {math ? <g>
      {d.eq(480, 100, ["*x* + 3 = 7", "왼쪽만 − 3 → 기울어요", "*x* + 3 − 3 = 7 − 3", "*x* = 4", "4 + 3 = 7 ✓"][Math.max(0, Math.min(4, Math.floor((t - 100) / 2400 + 0.0001)))], { size: 44, anchor: "middle", color: "ink" })}
    </g> : <g>
      {d.word([480, 100], Math.abs(tilt) < 1.5 ? "균형 — 양쪽이 같아요" : "기울어요", { size: 32, color: Math.abs(tilt) < 1.5 ? "gold" : "coral" })}
      {d.word([480, 160], "양쪽에 같은 일을 하면 등식은 그대로", { size: 26, color: "soft", op: ease(t, A(7) + 600, A(7) + 1400) })}
    </g>}
  </g>;
};

/* ══════════ 26 일차방정식의 풀이 — 양쪽에서 똑같이 덜어내기(이항) ══════════ */
const moveDraw = (math) => (t, d, A) => {
  const rm = ease(t, A(1), A(1) + 900), B = P.Balance(d, [480, 560], 330, { tilt: 0 }), fin = ease(t, A(3), A(3) + 900);
  const lp = B.pan(-1), rp = B.pan(1);
  return <g>
    {B.node}
    {P.Pouch(d, [lp[0] - 30, lp[1] - 4], 66, { label: "x" })}
    {P.Weight(d, [lp[0] + 50, lp[1] - 4 - 120 * rm], 40, { op: 1 - rm })}
    {[0, 1, 2].map((i) => <g key={i}>{P.Weight(d, [rp[0] - 46 + i * 46, rp[1] - 4 - (i === 2 ? 120 * rm : 0)], 40, { op: i === 2 ? 1 - rm : 1 })}</g>)}
    <g opacity={ease(t, A(2), A(2) + 700)}>{d.word([480, 170], math ? "x = 2 — 남은 무게가 해" : "주머니 하나 = 추 둘", { size: 30, color: "gold" })}</g>
    {d.eq(480, 90, rm < 0.5 ? "*x* + ‹1› = 3" : "*x* = 3 ‹− 1› = 2", { size: 44, anchor: "middle", color: "ink" })}
    {d.word([480, 620], "+1 이 건너가 −1 — 이항", { size: 28, color: "teal", op: fin })}
  </g>;
};

/* ══════════ 27 일차방정식의 활용 — 모르는 것에 이름표 ══════════ */
const tagDraw = (math) => (t, d, A) => {
  const tag = ease(t, A(1), A(1) + 800, E.back), sen = ease(t, A(2), A(2) + 800), eq = ease(t, A(2) + 900, A(2) + 1700), sol = ease(t, A(3), A(3) + 900);
  return <g>
    {math ? d.poly([[180, 400], [320, 400], [320, 260], [180, 260]], { fill: "lilac", fo: 0.14, color: "lilac", w: 3 }) : P.Pouch(d, [250, 420], 150)}
    {d.word([250, math ? 340 : 350], "?", { size: 60, color: "coral", op: 1 - tag })}
    {!math && P.Lens(d, [390, 260], 90, { rot: 40, op: 1 - tag * 0.7 })}
    {P.Tag(d, [250, math ? 330 : 340], 110, { label: "x", op: tag, color: "pig:yellow" })}
    <g opacity={sen}>{d.plate(420, 190, 480, 80)}{d.word([660, 230], "어떤 수의 3배에서 4를 빼면 11", { size: 26, color: "ink" })}</g>
    {d.eq(660, 340, "3*x* − 4 = 11", { size: 48, anchor: "middle", color: "teal", op: eq })}
    {d.eq(660, 440, "*x* = 5", { size: 48, anchor: "middle", color: "gold", op: sol })}
    {d.word([480, 590], "이름표 덕분에 문장이 식이 됐어요", { size: 28, color: "gold", op: ease(t, A(3) + 600, A(3) + 1400) })}
  </g>;
};

/* ══════════ 28 거리 · 속력 · 시간 — 시계 한 바퀴 동안 달린 길 ══════════ */
const speedDraw = (math) => (t, d, A) => {
  const hr = tv(t, [[0, 0], [A(1) - 1600, 0], [A(1), 1], [A(2) + 200, 1], [A(2) + 1800, 2]]), X0 = 140, U = 300, Y = 470;
  return <g>
    {d.line([[X0 - 40, Y + 6], [X0 + 2 * U + 80, Y + 6]], { color: math ? "line" : "pig:metal", w: math ? 3 : 14 })}
    {[0, 1, 2].map((k) => <g key={k}>{d.line([[X0 + k * U, Y + 20], [X0 + k * U, Y + 40]], { color: "line", w: 3 })}{d.label([X0 + k * U, Y + 64], `${k * 60} km`, { size: 24, color: "soft" })}</g>)}
    {math ? d.dot([X0 + hr * U, Y - 10], { r: 12, color: "gold" }) : P.Bus(d, [X0 + hr * U, Y], 140, { color: "pig:yellow", roll: t / 60 })}
    {d.circle([800, 180], 70, { color: "line", w: 3, fill: "pig:white", fo: 0.1 })}
    {d.line([[800, 180], polarS([800, 180], 50, 90 - hr * 360)], { color: "coral", w: 4 })}
    {d.label([800, 290], `${Math.floor(hr + 1e-6)}시간`, { size: 28, color: "coral" })}
    {d.eq(330, 180, `${Math.round(hr * 60)} km`, { size: 50, anchor: "middle", color: "gold" })}
    {d.eq(480, 600, "거리 = 속력 × 시간", { size: 36, anchor: "middle", color: "ink", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 29 순서쌍과 좌표평면 — 두 수로 자리 찾기 ══════════ */
const seatDraw = (math) => (t, d, A) => {
  const O = [210, 520], U = 110, pt = (x, y) => [O[0] + x * U, O[1] - y * U];
  const go = tv(t, [[0, 0], [A(1), 0], [A(1) + 1400, 3]]), up = tv(t, [[0, 0], [A(1) + 1500, 0], [A(2), 2]]);
  const pos = pt(go, up), hit = ease(t, A(2), A(2) + 600), fin = ease(t, A(3), A(3) + 900);
  return <g>
    {math ? d.axes({ o: O, u: U, xr: [-0.4, 5.6], yr: [-0.3, 3.8], labels: true, size: 22 }).node
      : [1, 2, 3].map((r) => [1, 2, 3, 4, 5].map((c) => <g key={`${r}-${c}`}>{P.Seat(d, [pt(c, r)[0], pt(c, r)[1] + 40], 72, { color: r === 2 && c === 3 && hit > 0 ? "pig:yellow" : "pig:red" })}</g>))}
    {!math && <>{[1, 2, 3, 4, 5].map((c) => <g key={c}>{d.label([pt(c, 0)[0], O[1] + 20], `${c}번`, { size: 22, color: "soft" })}</g>)}{["A", "B", "C"].map((r, i) => <g key={r}>{d.label([O[0] - 40, pt(0, i + 1)[1]], `${r}열`, { size: 22, color: "soft" })}</g>)}</>}
    {d.line([pt(0, 0), pt(go, 0)], { color: "teal", w: 4, op: ease(t, A(1), A(1) + 300) })}
    {d.line([pt(3, 0), pt(3, up)], { color: "coral", w: 4, op: ease(t, A(1) + 1500, A(1) + 1800) })}
    {math ? d.dot(pos, { r: 11, color: "gold", op: ease(t, A(1), A(1) + 300) }) : P.Kid(d, [pos[0], pos[1] + 30], 70, { color: "pig:verdi", walk: t > A(1) && t < A(2) ? (t / 600) % 1 : null, op: ease(t, A(1) - 300, A(1)) })}
    <g opacity={hit}>{d.label([pt(3, 2)[0] + 40, pt(3, 2)[1] - 50], math ? "(3, 2)" : "B열 3번", { size: 30, color: "gold", anchor: "start" })}</g>
    {!math && <g opacity={ease(t, 200, 800) * (1 - fin)}>{d.plate(680, 40, 240, 70)}{d.word([800, 76], "표: B열 3번", { size: 26, color: "ink" })}</g>}
    {d.word([700, 76], math ? "자리가 딱 하나 — (3, 2)" : "좌표 (a, b) 도 같은 원리", { size: 28, color: "gold", op: fin })}
  </g>;
};

/* ══════════ 30 사분면 — 네 조각, 반시계 방향 ══════════ */
const quadDraw = (math) => (t, d, A) => {
  const C = [480, 330], R = 220, on = (q) => ease(t, q === 0 ? A(1) : A(2) + (q - 1) * 600, (q === 0 ? A(1) : A(2) + (q - 1) * 600) + 500);
  const SIG = ["(+, +)", "(−, +)", "(−, −)", "(+, −)"];
  return <g>
    {[0, 1, 2, 3].map((q) => { const S = [C, ...Array.from({ length: 13 }, (_, i) => polarS(C, R, q * 90 + (i * 90) / 12))]; const o = on(q), mid2 = polarS(C, R * 0.55, q * 90 + 45);
      return <g key={q}>
        {math ? d.wash(S, { color: ["gold", "teal", "lilac", "coral"][q], op: 1, fo: 0.08 + 0.2 * o }) : <>{d.poly(S, { fill: "pig:ochre", k: 0.45 + 0.25 * o, color: "line", w: 2 })}{d.curve(S.slice(1), { color: "pig:wood", w: 12 })}</>}
        {d.label(mid2, `${q + 1}`, { size: 44, color: "gold", op: o })}
        {d.label([mid2[0], mid2[1] + 44], math ? SIG[q] : "", { size: 24, color: "ink", op: o })}
      </g>; })}
    {d.arrow([C[0] - R - 40, C[1]], [C[0] + R + 50, C[1]], { color: "line", w: 3.4 })}{d.arrow([C[0], C[1] + R + 40], [C[0], C[1] - R - 50], { color: "line", w: 3.4 })}
    {d.curve(Array.from({ length: 20 }, (_, i) => polarS(C, R + 26, 30 + i * 12)), { color: "teal", w: 3, op: ease(t, A(2), A(2) + 800) })}
    {d.word([800, 80], math ? "부호 짝으로 기억" : "피자 조각 순서로", { size: 26, color: "gold", op: ease(t, A(3), A(3) + 900) })}
  </g>;
};

/* ══════════ 31~34 그래프 · 정비례 · 반비례 — 표에서 그림으로 ══════════ */
const plotBox = (d, { op, pts, n, line, ux = 70, uy = 22, ymax = 12, xmax = 4.6, xs = [1, 2, 3, 4], ys = [2, 4, 6, 8, 10, 12], fy = (v) => `${v}`, xname = "x", yname = "y", curve }) => {
  const C = chart(d, { o: [560, 560], ux, uy, xr: [-0.3, xmax], yr: [-0.3, ymax + 1], xs, ys, op, size: 20, xname, yname, fy });
  return <g>{C.node}
    {curve && d.curve(curve.map(([x, y]) => C.P(x, y)), { color: "gold", w: 3.6, op: op * line })}
    {!curve && line > 0 && d.line([C.P(0, 0), C.P(pts[pts.length - 1][0], pts[pts.length - 1][1])], { color: "gold", w: 3.6, p: line, op })}
    {pts.slice(0, n).map(([x, y], i) => <g key={i}>{d.dot(C.P(x, y), { r: 8, color: "coral", op })}</g>)}
  </g>;
};
const jarGraphDraw = (math) => (t, d, A) => {
  const tt = tv(t, [[0, 0], [A(1) - 600, 0], [A(math ? 2 : 2), 3]]), n = Math.floor(tt + 1e-6), line = ease(t, A(math ? 2 : 2) + 200, A(math ? 2 : 2) + 1200);
  return <g>
    {P.Jar(d, [240, 560], 160, 320, { level: tt / 4, liquid: "pig:lapis" })}
    {[1, 2, 3].map((k) => <g key={k}>{d.line([[330, 556 - (k / 4) * 310], [350, 556 - (k / 4) * 310]], { color: "soft", w: 2 })}</g>)}
    {d.label([240, 190], `${Math.floor(tt + 1e-6)}분`, { size: 30, color: "teal" })}
    {plotBox(d, { op: ease(t, A(1) - 400, A(1)), pts: [[1, 2], [2, 4], [3, 6]], n, line, ymax: 8, ys: [2, 4, 6, 8], xname: "분", yname: "높이" })}
    {d.word([700, 100], "올라가는 선 — 변화를 그린 그림", { size: 26, color: "gold", op: ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900) })}
  </g>;
};
const coinDraw = (math) => (t, d, A) => {
  const n = Math.min(3, Math.floor(tv(t, [[0, 1], [A(1), 1], [A(1) + 400, 2], [A(math ? 1 : 2), 2], [A(math ? 1 : 2) + 1200, 3]]) + 1e-6)), line = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 1000);
  return <g>
    {Array.from({ length: n }, (_, i) => <g key={i}>
      {P.Apple(d, [110, 200 + i * 130], 64)}
      {d.arrow([160, 175 + i * 130], [220, 175 + i * 130], { color: "soft", w: 2.4, h: 11 })}
      {[0, 1].map((k) => <g key={k}>{P.Coin(d, [270 + k * 64, 175 + i * 130], 54, { mark: math ? "" : "₩" })}</g>)}
    </g>)}
    {plotBox(d, { op: 1, pts: [[1, 2], [2, 4], [3, 6]], n, line, ymax: 8, ys: [2, 4, 6, 8], xname: "사과", yname: "동전" })}
    {d.eq(720, 110, "*y* = 2*x*", { size: 44, anchor: "middle", color: "gold", op: line })}
  </g>;
};
const tileDraw = (math) => (t, d, A) => {
  const W = tv(t, math ? [[0, 6], [A(1), 6], [A(1) + 700, 4], [A(1) + 1400, 3], [A(1) + 2100, 2]] : [[0, 6], [A(1), 6], [A(1) + 800, 4], [A(2), 4], [A(2) + 800, 3], [A(2) + 1300, 2]]);
  const H = 12 / W, u = 36, x0 = 70, y0 = 560;
  const seen = [[6, 2], [4, 3], [3, 4], [2, 6]].filter(([w]) => W <= w + 0.05);
  const line = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 1000);
  return <g>
    {d.fillShape([[x0, y0], [x0 + W * u, y0], [x0 + W * u, y0 - H * u], [x0, y0 - H * u]], { color: "pig:verdi", k: 0.35, fo: math ? 0.18 : undefined })}
    {Array.from({ length: Math.ceil(W) + 1 }, (_, i) => <g key={`v${i}`}>{d.line([[x0 + Math.min(i, W) * u, y0], [x0 + Math.min(i, W) * u, y0 - H * u]], { color: "line", w: 1.6, op: 0.7 })}</g>)}
    {Array.from({ length: Math.ceil(H) + 1 }, (_, i) => <g key={`h${i}`}>{d.line([[x0, y0 - Math.min(i, H) * u], [x0 + W * u, y0 - Math.min(i, H) * u]], { color: "line", w: 1.6, op: 0.7 })}</g>)}
    {d.label([x0 + (W * u) / 2, y0 + 30], `가로 ${Math.round(W * 10) / 10}`, { size: 22, color: "teal" })}
    {d.label([x0 + W * u + 16, y0 - (H * u) / 2], `세로 ${Math.round(H * 10) / 10}`, { size: 22, color: "coral", anchor: "start" })}
    {d.word([200, 100], "넓이는 늘 12", { size: 30, color: "gold" })}
    {plotBox(d, { op: 1, pts: seen, n: seen.length, line, ux: 46, uy: 34, ymax: 12, xmax: 7.2, xs: [2, 4, 6], ys: [4, 8, 12], xname: "가로", yname: "세로", curve: Array.from({ length: 30 }, (_, i) => { const x = 1.2 + (i * 5.6) / 29; return [x, 12 / x]; }) })}
    {d.eq(760, 110, "*xy* = 12", { size: 40, anchor: "middle", color: "gold", op: line })}
  </g>;
};
const faucetDraw = (math) => (t, d, A) => {
  const tt = tv(t, [[0, 0], [A(1) - 300, 0], [A(math ? 2 : 2) - 200, 3]]), n = Math.floor(tt + 1e-6), line = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 1000);
  const flow = t > A(1) - 300 && tt < 3 ? 1 : 0;
  return <g>
    {P.Faucet(d, [240, 170], 90, { flow, fall: 380 })}
    {P.Jar(d, [240, 560], 170, 300, { level: (tt / 3) * 0.9, liquid: "pig:lapis" })}
    {d.label([240, 600], `${n}분 → ${n * 3} L`, { size: 26, color: "teal" })}
    {plotBox(d, { op: 1, pts: [[1, 3], [2, 6], [3, 9]], n, line, ymax: 9, uy: 40, ys: [3, 6, 9], xname: "분", yname: "L" })}
    {d.eq(720, 100, "*y* = 3*x*", { size: 44, anchor: "middle", color: "gold", op: line })}
    {d.word([720, 160], "'~당 얼마' — 정비례", { size: 26, color: "soft", op: line })}
  </g>;
};

/* ══════════ 장면 목록 ══════════ */
const sc = (title, artTexts, mathTexts, draw, o = {}) => both(mk(title, artTexts, draw(false), o.ga || 2800), mk(o.mt || title, mathTexts, draw(true), o.gm || 2800));
const caps = (s) => s.split(" | ");
export const SCENES = {
  "m1-1-01:a": sc("約 — 실로 묶어서 줄이기", caps("느슨하게 싼 보따리예요 | 실로 뱅뱅 감으면? | 꽉 조여져서 작아졌어요 — 이게 約(약)"), caps("6/8 — 위아래를 실로 묶어 줄여 볼까요 | 위아래를 같은 2로 나누면 | 3/4 — 묶어서 줄이기, 약분(約分)"), bundleDraw),
  "m1-1-01:b": sc("分 — 칼로 쪼개기", caps("둥근 떡 한 덩이 | 칼로 가르면(分)… | 한 덩이가 두 조각으로 — 조각이 늘어나요"), caps("한 덩이 = 1 | 칼로 가르면(分) | 1 ÷ 2 — 한 덩이가 1/2씩 두 조각"), cakeDraw),
  "m1-1-01:c": sc("素 — 물들이기 전의 흰 실", caps("물들이기 전, 흰 실 — 이게 素(소)예요 | 물감에 담그면 색이 들어요 | 소수는 다른 수가 섞이기 전의 흰 실"), caps("7은 1 × 7로만 쓸 수 있어요 | 1과 자기 자신뿐 — 물들기 전 흰 실 | 6은 2 × 3 — 다른 수가 섞였어요 | 흰 실 같은 수가 소수"), yarnDraw, { gm: 2400 }),
  "m1-1-01:e1": sc("divide — 나누다", caps("피자 한 판이 있어요 | 칼로 두 번 — 4등분! | 한 판이 네 조각으로 나뉘었어요 — divide"), caps("피자 한 판 = 1 | 칼로 두 번 | 1 ÷ 4 = 1/4 — 하나를 여러 조각으로"), pizzaDraw),
  "m1-1-01:e2": sc("factor — 재료", caps("블록 조각 셋 — 재료예요 | 합치면? | 결과물이 됐어요 — 결과를 만든 재료가 factor"), caps("재료 2와 3 | 곱하면 6 | 결과를 만든 재료가 factor — 인수"), (m) => blocksDraw(m, false)),
  "m1-1-01:g": sc("재료를 합쳐서 이루다", caps("소수 부품 2와 3 | 합(合)쳐서 이루면(成)… | 6이 됐어요 — 합성수는 조립품"), caps("소수 부품 2와 3 | 합쳐서 이루면 | 6 — 조립품, 합성수"), (m) => blocksDraw(m, true)),
  "m1-1-01:s": sc("체로 거르기", caps("체 위에 모래와 조약돌이 섞여 있어요 | 흔들어 볼까요? | 모래는 빠지고 조약돌만 남았어요 | 합성수는 빠지고 소수만 남기는 체"), caps("1부터 30까지 체 위에 올려요 | 합성수(다른 수가 섞인 수)는 빠지고 | 소수만 남아요 — 에라토스테네스의 체"), sieveDraw, { mt: "에라토스테네스의 체" }),
  "m1-1-02:a": sc("종이 접기 — 두 배의 마법", caps("종이 한 장, 1겹이에요 | 반 접으면 2겹 | 또 접으면 4겹, 또 접으면 8겹 | 2를 계속 곱하는 것 — 2의 거듭제곱"), caps("1에서 시작, 접을 때마다 ×2 | 2, 4, 8, 16 — 금방 커져요 | 2를 3번 곱하면 2³ — 거듭제곱"), foldDraw, { mt: "거듭제곱 — 같은 수를 거듭 곱하기" }),
  "m1-1-03:g": sc("분해 — 부품이 보인다", caps("조립된 로봇 — 완성품이에요 | 분해하면? | 머리·몸통·팔·다리 — 부품이 보여요 | 72도 부품으로 분해되죠 — 그 부품이 소수"), caps("완성품 72 | 8과 9로 분해 | 더 쪼개면 2, 2, 2, 3, 3 — 소수 부품 | 72 = 2³ × 3², 소인수분해"), robotDraw, { mt: "소인수분해 — 72 = 2³ × 3²" }),
  "m1-1-03:t": sc("가지치기 — 갈라질 때까지", caps("72라는 줄기에서 시작해요 | 나눌 수 있으면 가지가 갈라져요 | 더 못 나눌 때까지 — 끝마다 열매 | 열매 2·2·2·3·3이 72의 소인수"), caps("72라는 줄기 | 8과 9로 갈라져요 | 더 나눌 수 있으면 또 갈라지고 | 끝마다 열매 2·2·2·3·3 — 소인수"), treeDraw, { mt: "인수 나무 — 소인수까지" }),
  "m1-1-04:c": sc("조합 격자 — 곱의 법칙", caps("상의 3벌, 하의 2벌 | 상의 하나마다 하의 둘 — 짝을 지어요 | 3 × 2 = 6가지, 하나도 안 빠져요 | 약수 표도 이렇게 곱해서 세요"), caps("상의 3벌 × 하의 2벌 | 짝을 하나씩 지어요 | 3 × 2 = 6 — 하나도 안 빠져요 | 약수 개수도 이렇게 곱해서"), outfitDraw, { mt: "곱의 법칙과 약수의 개수" }),
  "m1-1-05:k": sc("공통 부품 꺼내기", caps("24의 부품 상자, 36의 부품 상자 | 둘 다 가진 부품만 꺼내요 — 2, 2, 3 | 꺼낸 부품을 곱하면 12 | 공통 부품의 곱이 최대공약수"), caps("24와 36을 소수 부품으로 | 둘 다 가진 부품만 고르면 2, 2, 3 | 곱해서 12 — 최대공약수"), gcdDraw, { mt: "최대공약수 — 공통 부품의 곱" }),
  "m1-1-06:g": sc("기어가 다시 만날 때", caps("12이 기어와 8이 기어 — 표시점이 지금 만났어요 | 큰 기어가 두 바퀴 도는 동안… | 작은 기어는 세 바퀴를 돌아요 | 다시 만남! 지나간 이 24개 = 12와 8의 최소공배수"), caps("12의 배수와 8의 배수를 나란히 놓으면? | 12, 24, 36… 그리고 8, 16, 24… | 처음 만나는 수 24 — 이것이 최소공배수 | 기어 표시점이 다시 만나는 것도 같은 이야기예요"), gearDraw, { mt: "최소공배수 — 처음 만나는 배수" }),
  "m1-1-07:b": sc("동시 출발, 그리고 재회", caps("6분 버스와 8분 버스, 지금 동시에 출발! | 6분 버스가 먼저 돌아오고… | 12분, 16분, 18분 — 자꾸 엇갈려요 | 24분 — 다시 나란히! 이게 최소공배수"), caps("6분 버스와 8분 버스, 동시 출발 | 6, 12, 18… / 8, 16… | 24분에 다시 만나요 — 최소공배수"), busDraw, { gm: 3000, mt: "최소공배수의 활용" }),
  "m1-1-08:t": sc("공통 밑동 + 서로 다른 윗부분", caps("12와 18의 공통 밑동 G = 6 | 그 위에 2와 3을 하나씩 얹으면 12와 18 | 밑동 하나에 2도 3도 다 얹으면? | 최소공배수 36 — 공통 밑동 × 서로 다른 윗부분"), caps("12와 18 | 공통 밑동 6 | 밑동에 2와 3을 다 얹으면 36 — 최소공배수 | G × L = 두 수의 곱"), glDraw, { mt: "G × L = 두 수의 곱" }),
  "m1-1-09:y": sc("陽과 陰 — 언덕의 두 얼굴", caps("언덕 하나, 해가 오른쪽에서 비춰요 | 볕 드는 쪽이 陽(양), 그늘진 쪽이 陰(음) | 해가 반대편으로 가면? | 양과 음도 자리를 바꿔요 — 기준이 먼저"), caps("기준은 0 | 볕 드는 오른쪽이 양(+) | 그늘진 왼쪽이 음(−) | 기준이 먼저, 이름은 그다음"), hillDraw, { mt: "양수와 음수 — 기준이 먼저" }),
  "m1-1-10:m": sc("수의 마트료시카", caps("제일 큰 인형이 유리수 | 열어 보면 정수 인형이 들어 있어요 | 또 열면 자연수 인형이 | 안에서 밖으로 포개진 수의 가족"), caps("제일 큰 인형 — 유리수 | 그 안에 정수 | 그 안에 자연수 — 포개진 수의 가족"), nestDraw, { mt: "유리수 ⊃ 정수 ⊃ 자연수" }),
  "m1-1-11:n": sc("간격은 똑같이, 오른쪽이 큰 수", caps("기둥이 원점 0 — 여기서 출발! | 한 칸, 두 칸, 세 칸 — 보폭은 똑같이 | 오른쪽으로 갈수록 큰 수예요"), caps("원점 0에서 출발 | 한 칸, 두 칸, 세 칸 — 보폭은 똑같이 | 오른쪽으로 갈수록 큰 수"), nlDraw, { mt: "수직선 — 원점과 단위 길이" }),
  "m1-1-12:d": sc("방향은 달라도 거리는 같다", caps("집이 원점 — 강아지가 왼쪽으로 세 칸 | 집에서 떨어진 거리는 3 → |−3| = 3 | 이번엔 오른쪽으로 세 칸 | 방향은 반대여도 거리는 똑같이 3"), caps("집은 원점 0 | 왼쪽으로 3칸 — 거리 3 | 오른쪽으로 3칸 — 거리도 3 | 방향은 달라도 거리는 같다 — 절댓값"), absDraw, { mt: "절댓값 — 원점까지의 거리" }),
  "m1-1-13:w": sc("물 위의 새, 물 아래의 물고기", caps("물 표면이 0 — 위는 새, 아래는 물고기 | 새가 아무리 낮게 날아도 물 위 | 물고기가 아무리 높이 떠도 물 아래 | 음수는 아무리 커도 양수를 못 이겨요"), caps("물 표면이 0 | 음수는 아무리 커도 0 왼쪽 | 양수는 아무리 작아도 0 오른쪽 | (음수) < 0 < (양수)"), waterDraw, { mt: "수의 대소 — (음수) < 0 < (양수)" }),
  "m1-1-14:c": sc("악어 입은 큰 쪽으로", caps("악어는 늘 큰 쪽을 향해 입을 벌려요 | 3과 7 — 입이 7쪽으로 | 9와 2 — 이번엔 9쪽으로 | 부등호는 큰 쪽으로 벌어진 입"), caps("3 < 7, 9 > 2 | 입은 늘 큰 쪽으로 벌어져요 | ≤는 같아도 된다는 뜻"), crocDraw, { mt: "부등호 — 큰 쪽으로 벌어진 입" }),
  "m1-1-15:w": sc("수직선 걷기", caps("깃발이 0 — 앞으로 3칸 | 이제 뒤로 7칸 | 도착은 −4 — (+3)+(−7) = −4"), caps("0에서 출발 | 앞으로 3칸 | 뒤로 7칸 | 도착은 −4"), walkDraw, { ga: 3000, gm: 2400, mt: "(+3) + (−7) = −4" }),
  "m1-1-16:r": sc("반대의 반대", caps("앞을 보고 뒤로 걷기 — 이걸 (−)라고 해요 | 이 장면을 거꾸로 재생하면? | 앞으로 걷는 것처럼 보여요 | (−) × (−) = (+) — 반대의 반대"), caps("부호가 같으면 +, 다르면 − | (−) × (−)는 반대의 반대 = + | (−2) × (−3) = +6"), revDraw, { mt: "(−) × (−) = (+)" }),
  "m1-1-17:o": sc("눈사람은 순서대로", caps("눈사람 만들기 — 모자부터 놓으면? | 큰 공이 떨어져서… 모자가 눌려 버렸어요 | 다시! 큰 공 → 중간 공 → 머리 | 마지막에 모자 — 계산도 순서가 있어요"), caps("모자부터 놓으면 안 돼요 — 순서! | 거듭제곱 먼저 | 곱셈 | 덧셈은 마지막 — 35"), snowDraw, { gm: 2400, mt: "계산 순서 — 3 + 4 × 2³" }),
  "m1-1-18:m": sc("두 집 사이, 그리고 한가운데", caps("집 A는 −3, 집 B는 5 | A에서 B까지 걸어 보면? | 거리는 큰 수 − 작은 수 = 8 | 절반인 4만큼 돌아오면 한가운데 — 1"), caps("A는 −3, B는 5 | 거리 = 큰 수 − 작은 수 = 8 | 한가운데는 두 수의 평균 1"), midDraw, { mt: "두 점 사이 거리와 한가운데" }),
  "m1-1-19:j": sc("붙여 쓰면 곱하기", caps("3 × a — 기호가 사이에 있어요 | 기호를 지우고 딱 붙이면 3a | a × a는? 같은 것끼리는 층으로 쌓아요 | a² — 거듭제곱으로 써요"), caps("3 × a — 기호를 지우고 붙이면 | 3a | 같은 것끼리는 층으로 — a² | 수는 앞, 문자는 알파벳 순"), omitDraw, { gm: 2400, mt: "곱셈 기호의 생략" }),
  "m1-1-20:x": sc("문자 = 값을 담는 상자", caps("상자 x — 아직 정해지지 않은 값을 담아요 | 사과 1개를 넣으면 5원 | 2개면 10원, 3개면 15원 | 무엇을 넣어도 식 5x는 그대로 작동해요"), caps("x는 값을 담는 상자 | 1을 넣으면 5, 2면 10, 3이면 15 | 문자 = 아직 안 정해진 값"), varBoxDraw, { mt: "문자를 사용한 식" }),
  "m1-1-21:j": sc("같은 기계, 다른 개수", caps("착즙기가 식, 투입구가 문자 x | 오렌지 1개를 넣으면 100mL | 2개면 200mL, 3개면 300mL | 넣는 개수에 따라 나오는 값 — 식의 값"), caps("식은 기계, x는 투입구 | 1개 100, 2개 200, 3개 300 | 대입해서 나온 값이 식의 값"), juiceDraw, { mt: "식의 값 — 대입" }),
  "m1-1-22:t": sc("항은 기차 칸", caps("−3x + 8y − 5, 식을 기차로 볼까요? | 칸마다 부호를 달고 이어져요 — 항 | 문자 없는 마지막 칸이 상수항 | x 앞에 곱해진 −3은 계수"), caps("−3x + 8y − 5 | 부호까지 한 칸 — 항이 셋 | 문자 없는 칸이 상수항 | x 앞의 −3이 계수"), trainDraw, { mt: "항 · 상수항 · 계수" }),
  "m1-1-23:s": sc("같은 것끼리 모으기", caps("사과와 오렌지가 섞여 있어요 | 같은 것끼리 바구니에 모아요 | 사과 3개는 3a, 오렌지 2개는 2b | 종류가 다르면 더 합칠 수 없어요 — 동류항"), caps("사과와 오렌지가 섞여 있어요 | a끼리 모으고 | b끼리 모으고 | 5a + b — 동류항끼리만"), likeDraw, { mt: "동류항끼리 계산" }),
  "m1-1-24:k": sc("맞는 열쇠만 여는 자물쇠", caps("왼쪽 자물쇠는 방정식 — 아무 열쇠나 넣으면? | 안 맞아요 | 맞는 열쇠만 열려요 — 그 열쇠가 해 | 오른쪽은 항등식 — 어떤 열쇠든 열려요"), caps("자물쇠 두 개 | 방정식은 x = 3에서만 열려요 — 해 | 항등식은 아무 값이나 넣어도 열려요 | 맞는 열쇠만 vs 어떤 열쇠든"), keyLockDraw, { mt: "방정식과 항등식" }),
  "m1-1-25:s": sc("양팔저울의 법칙", caps("지금은 균형 — 양쪽이 같아요 | 왼쪽에만 추를 더하면? | 기울어요 — 한쪽만 더하면 달라져요 | 오른쪽에도 똑같은 추를 더하면? | 다시 균형 — 양쪽에 같은 걸 더하면 같아요 | 이번엔 양쪽에 동시에 더해 볼까요 | 출렁 — 그래도 균형은 그대로 | 양쪽에서 똑같이 빼도 그대로 — 이게 등식의 성질"), caps("x + 3 = 7 — 저울이 수평이에요 | 왼쪽에서만 3을 빼면? 기울어요 | 오른쪽에서도 3을 빼면 다시 수평 | x = 4 — 양변에 같은 일을 하면 등식은 그대로 | 확인: 4 + 3 = 7 ✓"), scaleDraw, { ga: 2200, gm: 2400, mt: "등식의 성질" }),
  "m1-1-26:b": sc("양쪽에서 똑같이 덜어내기", caps("왼쪽엔 주머니 x와 추 하나, 오른쪽엔 추 셋 — 균형 | 양쪽에서 추 하나씩 걷어내면? | 균형은 그대로 — 주머니 하나 = 추 둘 | x = 2, 남은 무게가 해예요 — 이항"), caps("주머니 x와 추 1 = 추 3 | 양쪽에서 1씩 걷어내면 | x = 2 — 남은 무게가 해 | 이게 이항"), moveDraw, { mt: "이항 — x + 1 = 3" }),
  "m1-1-27:f": sc("모르는 것에 이름표 붙이기", caps("찾고 싶은 것이 뭔지 아직 몰라요 — ? | 먼저 이름표부터 붙여요 — x | '어떤 수의 3배에서 4를 빼면 11' | 이름표 덕분에 문장이 식이 됐어요"), caps("찾고 싶은 것이 아직 몰라요 | 이름표부터 — x | 문장이 식으로 | 풀면 x = 5"), tagDraw, { mt: "일차방정식의 활용 — 이름표 x" }),
  "m1-1-28:r": sc("시계 한 바퀴 동안 달린 길", caps("시속 60km 버스가 출발! | 1시간 뒤 — 60km | 같은 빠르기로 1시간 더 가면? | 2시간에 120km — 시간이 2배면 거리도 2배"), caps("시속 60km | 1시간 뒤 60km | 2시간 뒤 120km | 거리 = 속력 × 시간"), speedDraw, { mt: "거리 = 속력 × 시간" }),
  "m1-1-29:s": sc("두 수로 자리 찾기", caps("표 'B열 3번' — 정보가 두 개예요 | 3번 줄로 가서, B열까지 올라가면 | 자리가 딱 하나로 정해져요 | 좌표평면의 (a, b)도 같은 원리"), caps("두 정보로 자리 찾기 | x축으로 3 | y축으로 2 | 자리가 딱 하나 — (3, 2)"), seatDraw, { mt: "순서쌍과 좌표" }),
  "m1-1-30:q": sc("네 조각, 반시계 방향", caps("축 두 개로 자르면 네 조각 | 오른쪽 위가 제1사분면 | 반시계 방향으로 2, 3, 4 | 피자 조각 순서로 기억해요"), caps("축 두 개로 자르면 네 조각 | 오른쪽 위가 제1사분면 | 반시계 방향으로 2, 3, 4 | 부호 짝으로 기억해요"), quadDraw, { mt: "사분면 — 부호 짝" }),
  "m1-1-31:g": sc("차오르는 물, 올라가는 선", caps("병에 물을 받으며 1분마다 높이를 재요 | 1분, 2분, 3분… 높이가 올라가요 | 높이를 점으로 찍어 이으면? | 올라가는 선 — 변화를 그린 그림"), caps("1분마다 높이를 재요 | 1분 2, 2분 4, 3분 6 | 점을 이으면 올라가는 선 — 변화의 그림"), jarGraphDraw, { mt: "그래프 — 변화의 그림" }),
  "m1-1-32:p": sc("하나 늘면 같이 는다", caps("사과 하나에 동전 둘 | 사과 둘이면 동전 넷 | 사과 셋이면 동전 여섯 | 사과가 2배, 3배면 동전도 2배, 3배 — y = 2x"), caps("사과 하나에 동전 둘 | 둘이면 넷, 셋이면 여섯 | y = 2x — 비율이 일정한 정비례"), coinDraw, { mt: "정비례 y = 2x" }),
  "m1-1-33:r": sc("곱이 일정한 직사각형", caps("타일 12장 — 가로 6, 세로 2 | 가로를 줄이면 세로는 늘어요 | 가로 2, 세로 6 — 넓이는 늘 12 | 곱을 지키는 관계 — 반비례"), caps("넓이 12를 지키는 직사각형들 | 가로 1이면 세로 12, 2면 6, 3이면 4… | 곱이 늘 12 — 반비례 xy = 12"), tileDraw, { mt: "반비례 xy = 12" }),
  "m1-1-34:t": sc("'~당 얼마'면 정비례", caps("수도꼭지에서 1분에 3L씩 | 1분 3L, 2분 6L, 3분 9L | 시간이 2배면 물도 2배 — '~당 얼마' | 비율이 일정 — y = 3x, 정비례"), caps("1분에 3L씩 | 1분 3, 2분 6, 3분 9 | '~당 얼마'가 보이면 정비례 y = 3x"), faucetDraw, { mt: "정비례의 활용 y = 3x" }),
};
