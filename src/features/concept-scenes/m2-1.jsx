// ashrain.out — 중2-1 개념 장면(움직이는 그림) — 수와 식 · 부등식 · 연립방정식 · 일차함수
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 식 · 수직선 · 좌표평면, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { seg, E, lerp, clamp, rot2, add2, sub2, mul2 } from "../display/core";
import { eqW } from "./kit";
import * as P from "./props";

const ease = (t, a, b, e = E.io) => seg(t, a, b, e);
const lerp2 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const fade = (t, a, b, fi = 500, fo = 400) => Math.min(ease(t, a, a + fi), 1 - ease(t, b - fo, b));
/** 두 판이 같은 그림일 때 */
const both = (art, math) => ({ art, math: { ...art, ...math } });

/* ══════════ 01 유리수의 소수 표현 — 꼬리를 문 순환 ══════════ */
const RING = (c, r, n, a0 = -90) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos(((a0 + (360 / n) * i) * Math.PI) / 180), c[1] + r * Math.sin(((a0 + (360 / n) * i) * Math.PI) / 180)]);
const ouroArt = {
  title: "우로보로스 — 꼬리를 문 순환",
  dur: 14400,
  caps: [[0, "0.333… 끝없이 이어지는 꼬리"], [3200, "자세히 보면 같은 숫자가 되돌아와요"], [6800, "꼬리를 문 뱀 — 제자리로 돌아오는 순환"], [10400, "끝나지 않고 되돌아오는 것 — 순환소수"]],
  draw(t, d) {
    const grow = ease(t, 300, 3000, E.out);
    const curl = ease(t, 6800, 9600);
    const c = [480, 330], R = 170;
    // 곧게 뻗은 몸(꼬리 → 머리) 이 둥글게 말려 머리가 꼬리를 문다
    const N = 26;
    const body = Array.from({ length: N }, (_, i) => {
      const k = i / (N - 1);
      const straight = [140 + k * 680 * grow, 330 + Math.sin(k * 9 + t / 300) * 10 * (1 - curl)];
      const a = (-90 + 20 + k * 330) * (Math.PI / 180);
      const ring = [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)];
      return lerp2(straight, ring, curl);
    });
    const digits = Array.from({ length: 8 }, (_, i) => i);
    const glow = ease(t, 3300, 4400) * (1 - curl * 0.6);
    return (
      <g>
        {d.eq(150, 190, "0.333333…", { size: 62, op: ease(t, 200, 1200) * (1 - curl), color: "ink" })}
        {P.Snake(d, body, 26, { p: Math.max(0.05, grow) })}
        {digits.map((i) => {
          const k = (i + 0.5) / digits.length, p = body[Math.min(N - 1, Math.round(k * (N - 1)))];
          return <g key={i}>{d.label([p[0], p[1] - 4], "3", { size: 30, color: i % 2 ? "gold" : "ink", op: Math.min(grow * 1.4, 1) * (0.4 + 0.6 * glow) })}</g>;
        })}
        {d.word([480, 340], "순환", { size: 56, color: "gold", op: ease(t, 9200, 10200) })}
        {d.word([480, 590], "끝나지 않고 되돌아오는 소수", { size: 34, color: "soft", op: ease(t, 10500, 11500) })}
      </g>
    );
  },
};
const ouroMath = {
  title: "끝나지 않고 되돌아오는 소수 — 순환소수",
  dur: 15000,
  caps: [[0, "1을 3으로 나누면 끝나지 않아요"], [3400, "나머지가 1로 되돌아오니 몫도 3이 되풀이 — 순환"], [6800, "되풀이되는 마디(순환마디) 위에 점 — 0.3̇"], [10000, "1/7은 여섯 자리 142857이 한 바퀴"]],
  draw(t, d) {
    const steps = [0, 1, 2, 3].map((i) => ease(t, 600 + i * 800, 1100 + i * 800));
    const back = ease(t, 3500, 4500), dot = ease(t, 6900, 7800), seven = ease(t, 10100, 11200);
    const DIG = ["1", "4", "2", "8", "5", "7"], ring = RING([700, 380], 120, 6);
    const w0 = eqW("0.", 48), w3 = eqW("3", 48);
    const dx = (i) => (i === 0 ? 280 : 280 + w0 + (i - 1) * w3);
    return (
      <g>
        <g opacity={1 - seven}>
          {d.eq(90, 150, "1 ÷ 3 =", { size: 48 })}
          {steps.map((k, i) => <g key={i}>{d.eq(dx(i), 150, i === 0 ? "0." : "3", { size: 48, op: k, color: i ? "gold" : "ink" })}</g>)}
          {d.eq(dx(4) + 6, 150, "…", { size: 48, op: steps[3] })}
          {[0, 1, 2].map((i) => <g key={i}>{d.eq(110, 230 + i * 60, "나머지 1 → 10 ÷ 3 = 3 … 1", { size: 30, color: "soft", op: steps[i + 1] })}</g>)}
          <g opacity={back}>{d.arrow([500, 360], [470, 250], { color: "coral", w: 3 })}{d.word([560, 390], "같은 나머지가 또!", { size: 26, color: "coral" })}</g>
          {d.eq(90, 520, "0.333… = 0.3", { size: 54, op: dot })}
          {dot > 0 && <circle cx={90 + eqW("0.333… = 0.", 54) + eqW("3", 54) / 2} cy={520 - 52} r={5.5} fill={d.col("coral")} opacity={dot} />}
        </g>
        <g opacity={seven}>
          {d.eq(70, 170, "{1/7} = 0.142857 142857 …", { size: 40 })}
          {d.circle([700, 380], 120, { color: "line", w: 2.4, p: seven })}
          {DIG.map((g, i) => <g key={i}>{d.circle(ring[i], 30, { fill: "gold", fo: 0.2, color: "gold", w: 2 })}{d.label(ring[i], g, { size: 34 })}</g>)}
          {d.arrow([700 + 150, 300], [700 + 150, 330], { color: "gold", w: 3 })}
          {d.word([330, 380], "여섯 자리가 한 바퀴", { size: 32, color: "gold" })}
        </g>
      </g>
    );
  },
};

/* ══════════ 02 순환소수를 분수로 — 꼬리끼리 지우기 ══════════ */
const tailDraw = (t, d, math) => {
  const x0 = 150, y1 = 210, y2 = 330;
  const tails = Array.from({ length: 8 }, (_, i) => i);
  const align = ease(t, 3300, 4600), sub = ease(t, 6700, 9000), res = ease(t, 9800, 11000);
  const st = x0 + 200 + eqW("7.", 46), sp = eqW("7", 46) + 4;
  const tx = (i) => st + i * sp;
  const cut = (i) => 1 - ease(t, 6900 + i * 180, 7600 + i * 180);
  const tail = (y) => [[st - 6, y + 40], [st + 4.5 * sp, y + 34], [st + 9 * sp + 10, y + 40]];
  return (
    <g>
      {!math && P.Snake(d, tail(y1), 20, { op: 0.55 * (1 - sub) })}
      {!math && P.Snake(d, tail(y2), 20, { op: 0.55 * (1 - sub) })}
      {d.eq(x0, y1, "10*x* =", { size: 46 })}{d.eq(st, y1, "7.", { size: 46, color: "gold", anchor: "end" })}
      {d.eq(x0, y2, "    *x* =", { size: 46 })}{d.eq(st, y2, "0.", { size: 46, color: "gold", anchor: "end" })}
      {tails.map((i) => <g key={i}>
        {d.eq(tx(i), y1, "7", { size: 46, op: cut(i) })}
        {d.eq(tx(i), y2, "7", { size: 46, op: cut(i) })}
        {<g opacity={align * cut(i)}>{d.line([[tx(i) + sp / 2 - 2, y1 + 14], [tx(i) + sp / 2 - 2, y2 - 44]], { color: "teal", w: 2, dash: "4 5" })}</g>}
      </g>)}
      {d.eq(tx(8), y1, "…", { size: 46, op: 1 - sub })}{d.eq(tx(8), y2, "…", { size: 46, op: 1 - sub })}
      {d.eq(x0 - 60, y2, "−", { size: 46, color: "coral", op: ease(t, 6700, 7200) })}
      {d.line([[x0 - 60, y2 + 32], [x0 + 760, y2 + 32]], { color: "line", w: 3, p: ease(t, 6700, 7600) })}
      {d.eq(x0, 440, "9*x* = 7", { size: 52, op: res, color: "gold" })}
      {math && d.eq(x0 + 300, 440, "*x* = {7/9}", { size: 52, op: ease(t, 11300, 12300), color: "coral" })}
      {!math && d.word([620, 440], "남는 건 머리 차이뿐", { size: 34, color: "soft", op: ease(t, 10400, 11400) })}
    </g>
  );
};
const tailArt = { title: "꼬리끼리 겹쳐 지우기", dur: 13800,
  caps: [[0, "10x = 7.777…, x = 0.777…"], [3200, "소수점 아래 꼬리가 똑같아요"], [6600, "빼면? 무한한 꼬리끼리 서로 지워져요"], [9700, "남는 건 머리 차이뿐 — 9x = 7"]],
  draw: (t, d) => tailDraw(t, d, false) };
const tailMath = { title: "10x − x = 7 → x = 7/9", dur: 14000,
  caps: [[0, "x = 0.777…의 양변에 10을 곱하면 10x = 7.777…"], [3200, "소수점 아래 꼬리가 같아요"], [6600, "빼면 무한한 꼬리끼리 지워지고"], [9700, "9x = 7 — x = 7/9, 순환소수가 분수로"]],
  draw: (t, d) => tailDraw(t, d, true) };

/* ══════════ 03 지수법칙 — 종이 반 접기 ══════════ */
const foldDraw = (t, d, math) => {
  // 접을 때마다 겹이 두 배 — 0~5번은 겹을 그리고, 그 뒤는 수로
  const n = Math.min(5, Math.floor(seg(t, 300, 6300, E.lin) * 5.999));
  const fk = (seg(t, 300, 6300, E.lin) * 5.999) % 1;
  const layers = 2 ** n;
  const W = 360 * Math.pow(0.5, n * 0.5), H = Math.min(200, 8 + layers * 5);
  const x = 250, y = 470;
  const ten = ease(t, 6600, 7600), moon = ease(t, 10000, 12400);
  return (
    <g>
      <g opacity={1 - moon}>
        {d.poly([[x - W / 2, y], [x + W / 2, y], [x + W / 2, y - H], [x - W / 2, y - H]], { fill: "pig:paper", k: 0.5, w: 2.6 })}
        {Array.from({ length: Math.min(layers, 32) - 1 }, (_, i) => <g key={i}>{d.line([[x - W / 2, y - (H * (i + 1)) / Math.min(layers, 32)], [x + W / 2, y - (H * (i + 1)) / Math.min(layers, 32)]], { color: "soft", w: 1.2, op: 0.7 })}</g>)}
        {fk > 0.55 && n < 5 && d.curve([[x + W / 2, y - H], [x + W / 2 - W * 0.25, y - H - 60 * (fk - 0.55)], [x, y - H]], { color: "gold", w: 3 })}
        {d.word([x, y + 40], `${n}번 접기 → ${layers}겹`, { size: 30, color: "gold" })}
      </g>
      {[1, 2, 3, 4, 5].map((k) => <g key={k}>{d.eq(470, 110 + k * 52, `${"×2 ".repeat(k)}= ${2 ** k}`, { size: 30, op: ease(t, 300 + k * 1200, 800 + k * 1200) * (1 - ten * 0.6) * (1 - moon), color: "soft" })}</g>)}
      {d.eq(470, 470, math ? "2^{10} = 1024" : "10번이면 1024겹", { size: 46, op: ten * (1 - moon * 0.65), color: "gold" })}
      <g opacity={moon}>
        {d.circle([878, 104], 46, { fill: "pig:yellow", k: 0.6, color: "gold", w: 2.6 })}
        {d.circle([896, 90], 40, { fill: d.art ? "pig:dark" : "pig:white", fo: d.art ? 0.95 : 1, color: d.art ? "pig:dark" : "pig:white", w: 1 })}
        {d.poly([[862, 600], [892, 600], [892, 600 - 440 * moon], [862, 600 - 440 * moon]], { fill: "pig:paper", k: 0.5, w: 2 })}
        {d.eq(120, 120, math ? "2^{42} × 0.1 `mm`" : "42번이면", { size: 44, color: "ink" })}
        {d.eq(120, 186, math ? "≈ 44만 `km` — 달까지!" : "달까지 닿아요", { size: 40, color: "gold" })}
        {d.word([470, 330], "지수의 폭발", { size: 48, color: "ju" })}
      </g>
    </g>
  );
};
const foldArt = { title: "종이 반 접기 — ×2의 폭발", dur: 14400,
  caps: [[0, "종이를 반으로 접으면 두께 2배"], [3200, "접을 때마다 ×2, ×2, ×2…"], [6600, "10번이면 1024겹"], [9900, "42번이면 달까지 닿아요 — 지수의 폭발"]],
  draw: (t, d) => foldDraw(t, d, false) };
const foldMath = { title: "2, 4, 8 … 2¹⁰ = 1024 … 2⁴²", dur: 14400,
  caps: [[0, "접을 때마다 두께 ×2"], [3200, "n번 접으면 2를 n번 곱한 2ⁿ겹"], [6600, "10번이면 2¹⁰ = 1024겹"], [9900, "42번이면 2⁴² — 0.1 mm 종이가 달까지, 지수의 폭발"]],
  draw: (t, d) => foldDraw(t, d, true) };

/* ══════════ 04 단항식의 곱셈 — 수는 수끼리, 문자는 문자끼리 ══════════ */
const monoDraw = (t, d, math) => {
  const sort = ease(t, 3300, 6000), calc = ease(t, 6800, 8400), res = ease(t, 10000, 11200);
  const pile = { c1: [380, 250], a1: [450, 230], c2: [520, 255], a2: [590, 235] };
  const bkA = [260, 520], bkB = [700, 520];
  const into = { c1: [225, 440], c2: [295, 440], a1: [665, 440], a2: [735, 440] };
  const pos = (k) => lerp2(pile[k], into[k], ease(t, 3400 + "c1a1c2a2".indexOf(k) * 120, 5600 + "c1a1c2a2".indexOf(k) * 120));
  const lab = { c1: "−3", c2: "2", a1: "*x*²", a2: "*x*⁴" };
  return (
    <g>
      {d.eq(480, 110, "(−3*x*²) × 2*x*⁴", { size: 46, anchor: "middle", op: ease(t, 200, 1000) })}
      {!math && <>{P.Basket(d, bkA, 200)}{P.Basket(d, bkB, 200)}</>}
      {math && <g opacity={sort}>{d.plate(150, 400, 220, 140, { color: "gold" })}{d.plate(590, 400, 220, 140, { color: "teal" })}</g>}
      {d.word([bkA[0], 590], "수(계수)", { size: 28, color: "gold", op: sort })}
      {d.word([bkB[0], 590], "문자", { size: 28, color: "teal", op: sort })}
      {["c1", "c2"].map((k) => <g key={k}>{math ? d.plate(pos(k)[0] - 36, pos(k)[1] - 30, 72, 60, { color: "gold" }) : P.Coin(d, pos(k), 70)}{d.label(pos(k), lab[k], { size: 30, color: math ? "gold" : "pig:dark", halo: !!math })}</g>)}
      {["a1", "a2"].map((k) => <g key={k}>{math ? d.plate(pos(k)[0] - 36, pos(k)[1] - 30, 72, 60, { color: "teal" }) : P.Apple(d, [pos(k)[0], pos(k)[1] + 34], 70)}{d.label([pos(k)[0], pos(k)[1] + (math ? 0 : 4)], lab[k], { size: 30, color: math ? "teal" : "ink" })}</g>)}
      {d.eq(bkA[0], 360, "−3 × 2 = −6", { size: 34, anchor: "middle", op: calc, color: "gold" })}
      {d.eq(bkB[0], 360, "*x*² × *x*⁴ = *x*⁶", { size: 34, anchor: "middle", op: calc, color: "teal" })}
      {d.eq(480, 206, "= −6*x*⁶", { size: 54, anchor: "middle", op: res, color: "gold" })}
    </g>
  );
};
const monoArt = { title: "계수는 계수끼리, 문자는 문자끼리", dur: 13600,
  caps: [[0, "(−3x²) × 2x⁴ — 수와 문자가 뒤섞인 더미"], [3200, "수는 수 바구니로, 문자는 문자 바구니로"], [6600, "계수끼리 −3 × 2 = −6, 문자는 x² × x⁴ = x⁶"], [9900, "합치면 −6x⁶"]],
  draw: (t, d) => monoDraw(t, d, false) };
const monoMath = { title: "계수는 계수끼리, 문자는 문자끼리", dur: 13600,
  caps: [[0, "수와 문자가 뒤섞인 곱"], [3200, "곱셈은 순서를 바꿔도 돼요 — 수끼리, 문자끼리 모아요"], [6600, "수는 −6, 문자는 지수를 더해 x⁶"], [9900, "합치면 −6x⁶"]],
  draw: (t, d) => monoDraw(t, d, true) };

/* ══════════ 05 다항식의 덧셈 — 상자 풀기 ══════════ */
const boxDraw = (t, d, math) => {
  const open = ease(t, 3300, 4300), pour = ease(t, 4300, 6200), group = ease(t, 6800, 9400), res = ease(t, 10000, 11000);
  // 상자 A: 사과 1 · 오렌지 3 (x² + 3x), 상자 B: 사과 2 · 오렌지 1 (2x² + x)
  const items = [["a", 0], ["o", 0], ["o", 0], ["o", 0], ["a", 1], ["a", 1], ["o", 1]];
  const boxC = [[260, 300], [680, 300]];
  const start = items.map(([, b], i) => [boxC[b][0] - 50 + (i % 4) * 34, boxC[b][1] - 40]);
  const spill = items.map(([, b], i) => [boxC[b][0] - 120 + i * 38 - b * 40, 450 + (i % 2) * 24]);
  let na = 0, no = 0;
  const goal = items.map(([k]) => (k === "a" ? [170 + na++ * 85, 470] : [520 + no++ * 85, 470]));
  return (
    <g>
      {d.eq(480, 90, "(*x*² + 3*x*) + (2*x*² + *x*)", { size: 42, anchor: "middle" })}
      {[0, 1].map((b) => <g key={b}>{P.Box(d, [boxC[b][0], boxC[b][1] + 60], 170, { closed: open < 0.5, flap: open, op: 1 - pour * 0.7 })}</g>)}
      {items.map(([k], i) => {
        const p = lerp2(lerp2(start[i], spill[i], pour), goal[i], group);
        const show = pour > 0.05 ? 1 : 0;
        if (math) return <g key={i} opacity={show}>{d.plate(p[0] - 32, p[1] - 28, 64, 56, { color: k === "a" ? "coral" : "gold" })}{d.label(p, k === "a" ? "*x*²" : "*x*", { size: 28, color: k === "a" ? "coral" : "gold", halo: false })}</g>;
        return <g key={i} opacity={show}>{k === "a" ? P.Apple(d, [p[0], p[1] + 30], 62) : P.Orange(d, [p[0], p[1] + 30], 58)}</g>;
      })}
      <g opacity={group}>
        {d.word([300, 560], "x²끼리", { size: 28, color: "coral" })}
        {d.word([650, 560], "x끼리", { size: 28, color: "gold" })}
      </g>
      {d.eq(480, 168, "= 3*x*² + 4*x*", { size: 54, anchor: "middle", op: res, color: "gold" })}
    </g>
  );
};
const boxArt = { title: "상자 풀어서 같은 것끼리", dur: 13400,
  caps: [[0, "괄호는 포장 상자 — 상자가 둘"], [3200, "상자를 풀어서 쏟으면"], [6600, "사과는 사과끼리, 오렌지는 오렌지끼리"], [9900, "3x² + 4x — 동류항 정리 끝"]],
  draw: (t, d) => boxDraw(t, d, false) };
const boxMath = { title: "괄호를 풀고 동류항끼리", dur: 13400,
  caps: [[0, "괄호 두 개 — (x² + 3x) + (2x² + x)"], [3200, "괄호를 풀면 항이 모두 나와요"], [6600, "문자와 차수가 같은 동류항끼리 모아요"], [9900, "3x² + 4x — 동류항 정리"]],
  draw: (t, d) => boxDraw(t, d, true) };

/* ══════════ 06 분배법칙 — 모든 집에 배달 ══════════ */
const deliverDraw = (t, d, math) => {
  const houses = [[300, 470], [520, 470], [740, 470]];
  const names = ["*x*", "*y*", "3"], outs = ["2*x*", "2*y*", "6"];
  const go = (i) => ease(t, 3200 + i * 2300, 4800 + i * 2300);
  const at = (() => {
    let p = [110, 470];
    for (let i = 0; i < 3; i++) p = lerp2(p, [houses[i][0] - 70, 470], go(i));
    return p;
  })();
  const walking = t > 3200 && t < 10000;
  const all = ease(t, 10300, 11300);
  const x2 = 480 - eqW("2(*x* + *y* + 3)", 50) / 2 + eqW("2", 50) / 2;
  return (
    <g>
      {d.eq(480, 100, "2(*x* + *y* + 3)", { size: 50, anchor: "middle", op: ease(t, 200, 1000) })}
      {d.line([[60, 472], [900, 472]], { color: "soft", w: 2.4 })}
      {houses.map((h, i) => <g key={i}>
        {math ? <g>{d.plate(h[0] - 60, h[1] - 120, 120, 110, { color: "line" })}</g> : P.House(d, h, 130, { lit: go(i) })}
        {d.label([h[0], h[1] - (math ? 60 : 100)], names[i], { size: math ? 36 : 32 })}
        {d.label([h[0], h[1] + 50], outs[i], { size: 38, color: "gold", op: ease(t, 4600 + i * 2300, 5200 + i * 2300) })}
        {math && d.arrow([x2, 134], [h[0], h[1] - 130], { color: "gold", w: 2.4, dash: "7 6", op: go(i) })}
      </g>)}
      {!math && <>{P.Kid(d, at, 150, { walk: walking ? (t / 700) % 1 : null, color: "pig:verdi" })}{P.Box(d, [at[0] + 42, at[1] - 62], 60, { closed: true })}{d.label([at[0] + 42, at[1] - 62 - 20], "2", { size: 28, color: "gold" })}</>}
      {d.eq(480, math ? 606 : 180, "= 2*x* + 2*y* + 6", { size: 44, anchor: "middle", op: all, color: "gold" })}
    </g>
  );
};
const deliverArt = { title: "모든 집에 빠짐없이 배달", dur: 13600,
  caps: [[0, "2(x + y + 3) — 괄호 안에 집이 세 채"], [3200, "2를 들고 첫 집에 배달 → 2x"], [5500, "둘째 집 → 2y, 셋째 집 → 6"], [10100, "한 집도 빼먹지 않기 — 분배법칙"]],
  draw: (t, d) => deliverDraw(t, d, false) };
const deliverMath = { title: "2(x + y + 3) = 2x + 2y + 6", dur: 13600,
  caps: [[0, "괄호 안에 항이 세 개"], [3200, "2를 첫째 항에 — 2x"], [5500, "둘째 항에 2y, 셋째 항에도 6"], [10100, "한 항도 빼먹지 않기 — 분배법칙"]],
  draw: (t, d) => deliverDraw(t, d, true) };

/* ══════════ 07 부등식 — 키 제한 막대 ══════════ */
const gateArt = {
  title: "키 제한 막대",
  dur: 14400,
  caps: [[0, "'이 막대 이상만 탑승'"], [2800, "키가 막대에 못 미치면?"], [5600, "탈 수 없어요"], [8200, "막대 이상이면 통과"], [11000, "세상의 조건은 대부분 등호가 아니라 부등호"]],
  draw(t, d) {
    const g = 520, bar = 280, ux = 505;
    const k1 = track(t, [[2900, [-80, g]], [4800, [ux, g]], [7900, [ux, g]], [9000, [-120, g]]]);
    const k2 = track(t, [[8300, [1050, g]], [10200, [ux, g]]]);
    const w1 = (t > 2900 && t < 4800) || (t > 7900 && t < 9000), w2 = t > 8300 && t < 10200;
    const no = fade(t, 5600, 8000), yes = ease(t, 10300, 10900);
    return (
      <g>
        {d.line([[40, g], [920, g]], { color: "soft", w: 3 })}
        {t < 9000 && P.Kid(d, k1, 236, { walk: w1 ? (t / 600) % 1 : null, face: t > 7900 ? -1 : 1 })}
        {t > 8300 && P.Kid(d, k2, 316, { walk: w2 ? (t / 600) % 1 : null, face: -1, color: "pig:verdi" })}
        {P.HeightGate(d, [440, g], 380, bar)}
        {d.word([590, 180], "이 막대 이상만", { size: 28, color: "gold", op: ease(t, 200, 1000) })}
        <g opacity={no}>
          {d.line([[ux + 44, g - bar + 10], [ux + 44, g - 0.965 * 236 - 2]], { color: "ju", w: 2.6, dash: "4 4" })}
          {d.word([290, 300], "✕ 탑승 불가", { size: 34, color: "ju" })}
        </g>
        {d.circle([ux, g - bar], 40, { color: "teal", w: 3, op: yes * fade(t, 10300, 14400, 500, 10) })}
        {d.word([700, 300], "○ 통과", { size: 36, color: "teal", op: yes })}
        {d.eq(200, 120, "키 ≥ 막대", { size: 46, color: "gold", op: ease(t, 11100, 12100) })}
      </g>
    );
  },
};
const gateMath = {
  title: "x ≥ 140 — ● 위에서 오른쪽으로",
  dur: 14000,
  caps: [[0, "'키 140 cm 이상만 탑승'"], [3200, "140에 ● — 140도 포함해요"], [6400, "그보다 큰 쪽으로 화살표 — x ≥ 140"], [9800, "130은 범위 밖, 150은 안"]],
  draw(t, d) {
    const { at, node } = d.numberLine({ x0: 110, x1: 850, y: 380, from: 110, to: 170, step: 10, every: 1, size: 28, p: ease(t, 200, 1600) });
    const dot = ease(t, 3300, 4100), ray = ease(t, 6500, 8400), tst = ease(t, 9900, 10900);
    return (
      <g>
        {node}
        {d.eq(480, 150, "키 140 cm 이상", { size: 42, anchor: "middle", op: ease(t, 300, 1200) })}
        {d.line([at(140), [lerp(at(140)[0], at(170)[0] + 40, ray), 380]], { color: "gold", w: 10, op: ray })}
        {d.dot(at(140), { r: 13, color: "gold", op: dot })}
        {d.eq(480, 240, "*x* ≥ 140", { size: 52, anchor: "middle", color: "gold", op: ray })}
        <g opacity={tst}>
          {d.dot([at(130)[0], 380], { r: 10, color: "coral" })}{d.label([at(130)[0], 330], "130 ✕", { size: 28, color: "coral" })}
          {d.dot([at(150)[0], 380], { r: 10, color: "teal" })}{d.label([at(150)[0], 330], "150 ○", { size: 28, color: "teal" })}
        </g>
      </g>
    );
  },
};

/* ══════════ 07 부등식의 성질 — 더하면 옆으로 ══════════ */
const shiftScene = {
  title: "더하면 옆으로 — 폭은 그대로",
  dur: 14000,
  caps: [[0, "1 < x < 3 — 1과 3 사이, 폭은 2"], [3200, "양변에 2를 더하면"], [6600, "3 < x + 2 < 5 — 통째로 오른쪽으로 2칸"], [10000, "폭은 그대로 2 — 빼기는 왼쪽으로"]],
  draw(t, d) {
    const { at, node } = d.numberLine({ x0: 110, x1: 850, y: 400, from: -2, to: 8, step: 1, every: 1, size: 28, p: ease(t, 200, 1500) });
    const mv = ease(t, 3400, 6200);
    const a = lerp(1, 3, mv), b = lerp(3, 5, mv);
    const ring = (v) => <g>{d.circle(at(v), 11, { fill: d.art ? "pig:dark" : "pig:white", fo: 1, color: "gold", w: 3.4 })}</g>;
    const wid = ease(t, 1200, 2200);
    return (
      <g>
        {node}
        {mv > 0 && d.line([at(1), at(3)], { color: "soft", w: 8, op: 0.35 })}
        {d.line([at(a), at(b)], { color: "gold", w: 10 })}
        {ring(a)}{ring(b)}
        <g opacity={wid}>
          {d.line([[at(a)[0], 330], [at(b)[0], 330]], { color: "teal", w: 2.6 })}
          {d.line([[at(a)[0], 318], [at(a)[0], 342]], { color: "teal", w: 2.6 })}{d.line([[at(b)[0], 318], [at(b)[0], 342]], { color: "teal", w: 2.6 })}
          {d.label([(at(a)[0] + at(b)[0]) / 2, 300], "폭 2", { size: 28, color: "teal" })}
        </g>
        {d.arrow([at(1)[0], 470], [at(3)[0], 470], { color: "coral", w: 3, op: fade(t, 3400, 7000), prog: mv })}
        {d.eq(480, 150, "1 < *x* < 3", { size: 46, anchor: "middle", op: 1 - ease(t, 6400, 6800) })}
        {d.eq(480, 150, "3 < *x* + 2 < 5", { size: 46, anchor: "middle", color: "gold", op: ease(t, 6600, 7400) })}
        {d.eq(480, 560, "빼면 왼쪽으로 — 폭은 그대로", { size: 32, anchor: "middle", color: "soft", op: ease(t, 10200, 11200) })}
      </g>
    );
  },
};

/* ══════════ 07 부등식의 성질 — 곱하면 0에서의 거리가 배, 음수면 뒤집힘 ══════════ */
const scaleScene = {
  title: "곱하면 0에서의 거리가 배 — 음수면 뒤집힌다",
  dur: 17200,
  caps: [[0, "1 < x < 3 — 양 끝은 0에서 1과 3만큼"], [3000, "양변에 2를 곱하면 0에서의 거리가 2배 → 2와 6"], [6600, "가운데가 고정이 아니라 0을 기준으로 늘어나요"], [9600, "−1을 곱하면 0을 기준으로 뒤집혀요 — 부등호 방향도 반대로"], [13400, "옮기고 · 늘리고 · 뒤집으며 풀면 검산도 쉬워요"]],
  draw(t, d) {
    const { at, node } = d.numberLine({ x0: 90, x1: 870, y: 400, from: -8, to: 8, step: 1, every: 2, size: 26, p: ease(t, 200, 1500) });
    const s2 = ease(t, 3200, 5600), flip = ease(t, 9800, 12400);
    const k = lerp(1, 2, s2) * lerp(1, -1, flip);
    const a = 1 * k, b = 3 * k;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const ring = (v) => <g>{d.circle(at(v), 11, { fill: d.art ? "pig:dark" : "pig:white", fo: 1, color: "gold", w: 3.4 })}</g>;
    const zero = at(0);
    const eqs = [["1 < *x* < 3", 0, 5400], ["2 < 2*x* < 6", 5400, 9800], ["−6 < −2*x* < −2", 12000, 99999]];
    return (
      <g>
        {node}
        {d.line([zero, [zero[0], 300]], { color: "coral", w: 2.4, dash: "6 6", op: ease(t, 6700, 7600) })}
        {d.word([zero[0], 280], "0 기준", { size: 26, color: "coral", op: ease(t, 6700, 7600) })}
        {d.line([at(lo), at(hi)], { color: "gold", w: 10 })}
        {ring(lo)}{ring(hi)}
        <g opacity={fade(t, 3200, 9600)}>
          {d.arrow([zero[0], 450], [at(a)[0], 450], { color: "teal", w: 2.6 })}
          {d.arrow([zero[0], 486], [at(b)[0], 486], { color: "teal", w: 2.6 })}
        </g>
        {flip > 0 && <g opacity={fade(t, 9800, 14000)}>
          {d.curve([at(2), [zero[0], 300], at(-2)], { color: "lilac", w: 2.6, dash: "7 6" })}
          {d.curve([at(6), [zero[0], 240], at(-6)], { color: "lilac", w: 2.6, dash: "7 6" })}
        </g>}
        {eqs.map(([s, a0, b0], i) => <g key={i}>{d.eq(480, 140, s, { size: 46, anchor: "middle", color: i === 2 ? "lilac" : i ? "gold" : "ink", op: fade(t, a0, b0) })}</g>)}
        {d.word([480, 580], "양 끝의 수 = 방정식의 해 — 수직선으로 검산", { size: 28, color: "soft", op: ease(t, 13500, 14500) })}
      </g>
    );
  },
};

/* ══════════ 08 부등식의 풀이 — 시소가 뒤집힌다 ══════════ */
const seesawArt = {
  title: "시소가 뒤집힌다",
  dur: 13600,
  caps: [[0, "a < b — 큰 b 쪽이 무거워 내려가요"], [3200, "양변에 음수를 곱하면?"], [6600, "시소가 통째로 뒤집혀요"], [10000, "높은 쪽과 낮은 쪽이 바뀜 — 부등호 방향 반전"]],
  draw(t, d) {
    const piv = [480, 380], L = 520;
    const flip = ease(t, 6700, 9600);
    const tilt = lerp(12, -12, flip);
    const end = (sg) => { const r = (tilt * Math.PI) / 180; return [piv[0] + sg * (L / 2 - 50) * Math.cos(r), piv[1] + sg * (L / 2 - 50) * Math.sin(r) - 16]; };
    const left = end(-1), right = end(1);
    return (
      <g>
        {d.line([[120, 470], [840, 470]], { color: "soft", w: 3 })}
        {P.Fulcrum(d, piv, 90)}
        {P.Plank(d, piv, L, { rot: tilt })}
        {P.Kid(d, left, 150 - 24 * (1 - flip) + 24 * flip, { color: "pig:verdi" })}
        {P.Kid(d, right, 150 + 24 * (1 - flip) - 24 * flip, { color: "pig:lapis" })}
        {d.label([left[0], left[1] - 190], flip < 0.5 ? "*a*" : "−*a*", { size: 40, color: "gold" })}
        {d.label([right[0], right[1] - 190], flip < 0.5 ? "*b*" : "−*b*", { size: 40, color: "gold" })}
        {d.eq(480, 110, "*a* < *b*", { size: 48, anchor: "middle", op: 1 - ease(t, 6600, 7000) })}
        {d.eq(480, 110, "−*a* > −*b*", { size: 48, anchor: "middle", color: "coral", op: ease(t, 9600, 10400) })}
        {d.word([480, 560], "× 음수 → 부등호 방향 반대", { size: 32, color: "ju", op: ease(t, 3400, 4400) })}
      </g>
    );
  },
};
const seesawMath = {
  title: "음수를 곱하면 0을 기준으로 뒤집힌다",
  dur: 13600,
  caps: [[0, "2 < 4 — 4가 수직선의 오른쪽"], [3200, "양변에 −1을 곱하면 0을 중심으로 뒤집혀요"], [6800, "이제 −2가 오른쪽 — −2 > −4"], [10200, "음수를 곱하거나 나누면 부등호 방향 반전"]],
  draw(t, d) {
    const { at, node } = d.numberLine({ x0: 110, x1: 850, y: 400, from: -5, to: 5, step: 1, every: 1, size: 28, p: ease(t, 200, 1500) });
    const flip = ease(t, 3400, 6400);
    const pa = lerp(2, -2, flip), pb = lerp(4, -4, flip);
    return (
      <g>
        {node}
        {d.dot(at(pa), { r: 12, color: "teal" })}{d.dot(at(pb), { r: 12, color: "coral" })}
        {d.label([at(pa)[0], 340], flip < 0.5 ? "2" : "−2", { size: 34, color: "teal" })}
        {d.label([at(pb)[0], 340], flip < 0.5 ? "4" : "−4", { size: 34, color: "coral" })}
        <g opacity={fade(t, 3300, 7200)}>
          {d.curve([at(2), [at(0)[0], 300], at(-2)], { color: "teal", w: 2.4, dash: "7 6" })}
          {d.curve([at(4), [at(0)[0], 250], at(-4)], { color: "coral", w: 2.4, dash: "7 6" })}
        </g>
        {d.eq(480, 140, "2 < 4", { size: 48, anchor: "middle", op: 1 - ease(t, 6600, 7000) })}
        {d.eq(480, 140, "−2 > −4", { size: 48, anchor: "middle", color: "coral", op: ease(t, 6900, 7700) })}
        {d.eq(480, 560, "부등호 방향 반전", { size: 36, anchor: "middle", color: "gold", op: ease(t, 10300, 11300) })}
      </g>
    );
  },
};

/* ══════════ 공용 표시 ══════════ */
/** ✓ — at 가운데, s 크기 */
const check = (d, at, s = 36, o = {}) => d.line([[at[0] - s * 0.5, at[1]], [at[0] - s * 0.12, at[1] + s * 0.38], [at[0] + s * 0.55, at[1] - s * 0.45]], { color: o.color || "teal", w: o.w || 5, op: o.op ?? 1, p: o.p ?? 1 });
/** ✕ — at 가운데, s 크기 */
const cross = (d, at, s = 34, o = {}) => {
  const op = o.op ?? 1;
  if (op <= 0.001) return null;
  const c = o.color || "coral", w = o.w || 5, h = s / 2;
  return <g opacity={op}>{d.line([[at[0] - h, at[1] - h], [at[0] + h, at[1] + h]], { color: c, w })}{d.line([[at[0] + h, at[1] - h], [at[0] - h, at[1] + h]], { color: c, w })}</g>;
};
/** 왼쪽 중괄호 { — x 에서 y0..y1 */
const brace = (d, x, y0, y1, o = {}) => {
  const ym = (y0 + y1) / 2, w = o.w ?? 16;
  return d.curve([[x + w, y0], [x + w * 0.35, y0 + 12], [x + w * 0.35, ym - 14], [x - w * 0.4, ym], [x + w * 0.35, ym + 14], [x + w * 0.35, y1 - 12], [x + w, y1]], { color: o.color || "ink", w: o.sw || 3, op: o.op ?? 1, p: o.p ?? 1 });
};
/** 시간표를 따라 움직이는 자리 — [[t, [x, y]], …], 구간마다 E.io */
const track = (t, ks) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp2(ks[i - 1][1], ks[i][1], ease(t, ks[i - 1][0], ks[i][0]));
  return ks[ks.length - 1][1];
};
/** 두 점 사이에 건 실 — sag 만큼 아래로 처짐(0 이면 팽팽), p 그려진 정도 */
const strung = (d, a, b, sag, o = {}) => {
  const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + sag * 4 * k * (1 - k)]);
  return d.curve(pts, { color: o.color || "ju", w: o.w || 3.6, p: o.p ?? 1, op: o.op ?? 1 });
};
/** 가로 · 세로 단위가 다른 좌표평면(돈 · 시간처럼 큰 수) — P(x, y) → 무대 좌표 */
function chart(d, { o, ux, uy, xr, yr, xs = [], ys = [], p = 1, op = 1, size = 22, xname = "x", yname = "y", fx = (v) => `${v}`, fy = (v) => `${v}` }) {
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
function foot(d, at, ang, s, o = {}) {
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

/* ══════════ 09 부등식의 활용 — 가진 돈으로 최대 몇 개 ══════════ */
const buyArt = {
  title: "가진 돈으로 최대 몇 개",
  dur: 14400,
  caps: [[0, "5000원으로 800원짜리 음료수를"], [2800, "하나, 둘, 셋… 800원씩 늘어요"], [5600, "6개면 4800원 — 아직 괜찮아요"], [8400, "7개는 5600원, 넘쳐요"], [11000, "넘치기 직전이 최대 — 6개"]],
  draw(t, d) {
    const x0 = 130, k = 0.124, by = 488, capX = x0 + 5000 * k;   // 예산 띠 — 1원 = 0.124 px
    const got = [0, 1, 2, 3, 4, 5].map((i) => ease(t, 2900 + i * 420, 3250 + i * 420, E.out));
    const seven = ease(t, 8500, 9000, E.out), back = ease(t, 11100, 11900);
    const n7 = seven * (1 - back);
    const cnt = got.reduce((s, v) => s + v, 0) + n7;
    const tot = cnt * 800, fill = Math.min(tot, 5000), over = Math.max(0, tot - 5000);
    const bx = (i) => 176 + i * 86;
    const ok = fade(t, 5700, 8400), bad = fade(t, 8700, 11200), fin = ease(t, 11200, 12000);
    return (
      <g>
        {d.wash([[132, 236], [bx(5) + 44, 236], [bx(5) + 44, 412], [132, 412]], { color: "gold", op: fin })}
        {P.Bill(d, [196, 118], 190, { mark: "5000원", op: ease(t, 0, 800) })}
        {d.word([196, 196], "가진 돈", { size: 26, color: "soft", op: ease(t, 300, 1100) })}
        {d.line([[120, 402], [800, 402]], { color: "soft", w: 3, op: ease(t, 200, 900) })}
        {got.map((v, i) => <g key={i}>{P.Bottle(d, [bx(i), 400 - 36 * (1 - v)], 140, { op: v })}{d.label([bx(i), 428], `${i + 1}`, { size: 22, color: "soft", op: v, halo: false })}</g>)}
        {seven > 0 && <g>{P.Bottle(d, [bx(6), 400 - 36 * (1 - seven)], 140, { op: n7, color: "pig:red" })}{d.label([bx(6), 428], "7", { size: 22, color: "coral", op: n7, halo: false })}{cross(d, [bx(6), 318], 52, { op: bad * (1 - back) })}</g>}
        <g opacity={ease(t, 600, 1400)}>
          <rect x={x0} y={by - 18} width={fill * k} height={36} rx={12} fill={d.mix("gold", 0.62)} fillOpacity={d.art ? 1 : 0.5} />
          {over > 0 && <rect x={capX} y={by - 18} width={over * k} height={36} rx={8} fill={d.mix("coral", 0.7)} fillOpacity={d.art ? 1 : 0.6} />}
          {[1, 2, 3, 4, 5, 6, 7].map((j) => (j * 800 < tot - 1 ? <line key={j} x1={x0 + j * 800 * k} y1={by - 18} x2={x0 + j * 800 * k} y2={by + 18} stroke={d.C.halo} strokeWidth={3} /> : null))}
          <rect x={x0} y={by - 18} width={5000 * k} height={36} rx={12} fill="none" stroke={d.col("line")} strokeOpacity={0.7} strokeWidth={2.4} />
          {d.line([[capX, by - 40], [capX, by + 40]], { color: "gold", w: 4 })}
          {d.label([capX, by - 58], "5000원", { size: 26, color: "gold" })}
        </g>
        {d.label([x0 + Math.min(tot, 5600) * k, by + 46], `${Math.round(cnt) * 800}원`, { size: 26, color: over > 0 ? "coral" : "ink", op: clamp(cnt) })}
        {check(d, [capX + 48, by - 4], 34, { op: ok })}
        {d.word([840, 300], "최대 6개", { size: 46, color: "gold", op: fin })}
      </g>
    );
  },
};
const buyMath = {
  title: "x ≤ 6.25 안의 자연수 — 최대 6개",
  dur: 13600,
  caps: [[0, "800원짜리 x개, 5000원 안에서"], [3000, "x ≤ 6.25 — 6.25까지 색칠"], [6400, "그 안의 자연수는 1, 2, … 6"], [9800, "7은 밖 — 최대 6개"]],
  draw(t, d) {
    const nl = ease(t, 2900, 3900);
    const { at, node } = d.numberLine({ x0: 110, x1: 850, y: 420, from: 0, to: 8, step: 1, every: 1, size: 28, p: nl, op: nl > 0 ? 1 : 0 });
    const sh = ease(t, 3900, 5200), fin = ease(t, 9900, 10800);
    const dots = [1, 2, 3, 4, 5, 6].map((v, i) => ease(t, 6500 + i * 380, 6800 + i * 380, E.out));
    const e = at(6.25);
    return (
      <g>
        {d.eq(480, 124, "800*x* ≤ 5000", { size: 50, anchor: "middle", op: ease(t, 200, 1000) })}
        {d.eq(480, 226, "*x* ≤ {5000/800} = 6.25", { size: 44, anchor: "middle", color: "gold", op: ease(t, 3000, 3800) })}
        {node}
        {sh > 0 && d.line([at(0), [lerp(at(0)[0], e[0], sh), 420]], { color: "gold", w: 10, op: 0.8 })}
        {d.dot(e, { r: 12, color: "gold", op: sh })}
        {d.label([e[0] + 6, 368], "6.25", { size: 28, color: "gold", op: sh })}
        {dots.map((v, i) => <g key={i}>{d.dot(at(i + 1), { r: 11, color: "teal", op: v })}</g>)}
        {d.circle(at(7), 12, { color: "coral", w: 3, op: fin })}
        {cross(d, [at(7)[0], 498], 26, { op: fin })}
        {d.word([480, 560], "최대 6개", { size: 46, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 10 부등식의 활용 — 가까운 가게 vs 먼 할인점 ══════════ */
const shopArt = {
  title: "가까운 가게 vs 먼 할인점",
  dur: 14000,
  caps: [[0, "가까운 가게 1200원 vs 먼 할인점 900원 + 교통비"], [3000, "6개면 7200원 대 7200원 — 똑같아요"], [6400, "7개면 8400원 대 8100원 — 할인점 이득"], [9800, "교통비까지 넣어야 '몇 개부터'가 보여요"]],
  draw(t, d) {
    const base = 574, k = 1 / 30, L = 250, R = 710, hw = 56;
    const busv = ease(t, 700, 1500, E.out);
    const it = (i) => (i < 6 ? ease(t, 1500 + i * 230, 1800 + i * 230, E.out) : ease(t, 6500, 7000, E.out));
    const n = [0, 1, 2, 3, 4, 5, 6].reduce((s, i) => s + it(i), 0), nn = Math.round(n);
    const hL = 1200 * k, hR = 900 * k, hB = 1800 * k;
    const topL = base - n * hL, topR = base - hB * busv - n * hR;
    const blk = (x, y0, h, fill, v, key, lab) => {
      if (v <= 0.001) return null;
      const dy = -40 * (1 - v);
      return <g key={key}>{d.poly([[x - hw, y0 + dy], [x + hw, y0 + dy], [x + hw, y0 - h + dy], [x - hw, y0 - h + dy]], { fill, w: 2.2, op: v })}{lab && d.word([x, y0 - h / 2 + dy], lab, { size: 22, op: v, halo: false })}</g>;
    };
    const eq6 = fade(t, 3100, 6400), win = ease(t, 7000, 7600), how = ease(t, 9900, 10800);
    return (
      <g>
        {P.Shop(d, [L, 200], 180, { sign: "가까운 가게" })}
        {P.Shop(d, [R, 200], 180, { sign: "먼 할인점", awning: "pig:lapis" })}
        {P.Bus(d, [lerp(1030, R + 152, busv), 200], 100, { roll: t / 160 })}
        {d.line([[120, base + 2], [840, base + 2]], { color: "soft", w: 3 })}
        {Array.from({ length: 7 }, (_, i) => blk(L, base - i * hL, hL, "pig:ochre", it(i), `l${i}`))}
        {blk(R, base, hB, "pig:lapis", busv, "bus", "교통비")}
        {Array.from({ length: 7 }, (_, i) => blk(R, base - hB - i * hR, hR, "pig:verdi", it(i), `r${i}`))}
        {how > 0 && d.glow([[R - hw, base], [R + hw, base], [R + hw, base - hB], [R - hw, base - hB], [R - hw, base]], { color: "gold", op: how, w: 14 })}
        {d.label([L, topL - 24], `${nn * 1200}원`, { size: 26, op: clamp(n) })}
        {d.label([R, topR - 24], `${1800 + nn * 900}원`, { size: 26, op: clamp(n) })}
        {d.word([480, 440], `${nn}개`, { size: 56, color: "gold", op: clamp(n) })}
        {d.word([L, 610], "개당 1200원", { size: 24, color: "soft" })}
        {d.word([R, 610], "개당 900원", { size: 24, color: "soft" })}
        <g opacity={eq6}>
          {d.line([[L - hw - 18, base - 240], [R + hw + 18, base - 240]], { color: "gold", w: 3, dash: "10 8" })}
          {d.word([480, base - 262], "똑같아요", { size: 30, color: "gold" })}
        </g>
        <g opacity={win}>
          {d.line([[L + hw, base - 280], [R + hw + 18, base - 280]], { color: "soft", w: 2, dash: "6 7" })}
          {d.word([R + 142, base - 276], "300원 이득", { size: 26, color: "teal" })}
        </g>
        {d.word([480, 510], "7개부터 할인점", { size: 32, color: "gold", op: how })}
      </g>
    );
  },
};
const shopMath = {
  title: "두 비용 그래프의 교점 6 — 그 오른쪽이 이득 구간",
  dur: 13800,
  caps: [[0, "가게: 개당 1200원"], [3000, "할인점: 개당 900원 + 교통비 1800원 — 처음부터 1800 위에서 출발"], [6400, "6개에서 두 비용이 같아요"], [9800, "그 오른쪽부터 할인점 선이 아래 — 7개부터 이득"]],
  draw(t, d) {
    const { P: Q, node } = chart(d, { o: [160, 560], ux: 70, uy: 0.04, xr: [0, 9.2], yr: [0, 11400], xs: [1, 2, 3, 4, 5, 6, 7, 8, 9], ys: [1800, 7200], p: ease(t, 0, 1200) });
    const l1 = ease(t, 600, 2400), l2 = ease(t, 3200, 5000), meet = ease(t, 6500, 7400), win = ease(t, 9900, 10900);
    const X = Q(6, 7200);
    return (
      <g>
        {node}
        {d.wash([X, Q(9.2, 11040), Q(9.2, 10080)], { color: "teal", op: win })}
        {d.line([Q(0, 0), Q(9.2, 11040)], { color: "coral", w: 4, p: l1 })}
        {d.line([Q(0, 1800), Q(9.2, 10080)], { color: "teal", w: 4, p: l2 })}
        {d.line([Q(0, 0), Q(0, 1800)], { color: "teal", w: 8, op: fade(t, 3200, 6400) * 0.7 })}
        {d.dot(Q(0, 1800), { r: 8, color: "teal", op: l2 > 0 ? 1 : 0 })}
        {d.eq(200, 150, "가게  *y* = 1200*x*", { size: 34, color: "coral", op: ease(t, 300, 1000) })}
        {d.eq(200, 204, "할인점  *y* = 900*x* + 1800", { size: 34, color: "teal", op: ease(t, 3100, 3800) })}
        <g opacity={meet}>
          {d.line([X, [X[0], 560]], { color: "gold", w: 2.4, dash: "7 6" })}
          {d.line([X, [160, X[1]]], { color: "gold", w: 2.4, dash: "7 6" })}
          {d.dot(X, { r: 10, color: "gold" })}
          {d.label([X[0] - 18, X[1] - 34], "(6, 7200)", { size: 28, color: "gold", anchor: "end" })}
        </g>
        <g opacity={win}>
          {d.line([[Q(6, 0)[0], 560], [Q(9.2, 0)[0] + 10, 560]], { color: "teal", w: 8 })}
          {d.circle(Q(6, 0), 9, { fill: d.art ? "pig:dark" : "pig:white", fo: 1, color: "teal", w: 3 })}
          {[7, 8, 9].map((v) => <g key={v}>{d.dot(Q(v, 0), { r: 8, color: "teal" })}</g>)}
          {d.word([Q(7.6, 0)[0], 616], "7개부터 할인점이 이득", { size: 26, color: "teal" })}
        </g>
      </g>
    );
  },
};

/* ══════════ 11 미지수가 2개인 일차방정식 — 사과와 배 ══════════ */
const PAIR_T = [2900, 5500, 8100];
const pairArt = {
  title: "사과와 배, 합해서 여덟",
  dur: 14400,
  caps: [[0, "사과 x개와 배 y개, 합해서 8개"], [2800, "사과 1개면 배 7개 — (1, 7)"], [5400, "사과 2개면 배 6개 — (2, 6)"], [8000, "사과 3개면 배 5개 — (3, 5)"], [10600, "답은 하나가 아니라 순서쌍의 묶음"]],
  draw(t, d) {
    const X = (i) => 124 + i * 64, Y = 404;
    const fill = ease(t, 2900, 3500);
    const k = PAIR_T.reduce((s, a) => s + ease(t, a, a + 600), 0);
    const n = Math.max(1, Math.round(k));
    const list = (j) => [800, 198 + j * 54];
    const all = ease(t, 10700, 11600);
    return (
      <g>
        {d.plate(722, 162, 156, 384, { op: all, color: "gold" })}
        {d.eq(110, 128, "*x* + *y* = 8", { size: 48, op: ease(t, 200, 1000) })}
        {d.line([[92, Y + 3], [640, Y + 3]], { color: "soft", w: 3 })}
        {Array.from({ length: 8 }, (_, i) => {
          const a = clamp(k - i);
          return (
            <g key={i}>
              {d.circle([X(i), Y - 36], 26, { color: "soft", w: 2, dash: "5 6", op: 1 - fill })}
              {d.label([X(i), Y - 36], "?", { size: 26, color: "soft", op: 1 - fill, halo: false })}
              {P.Pear(d, [X(i), Y], 78, { op: fill * (1 - a) })}
              {P.Apple(d, [X(i), Y], 74, { op: fill * a })}
            </g>
          );
        })}
        <g opacity={fill}>
          {d.line([[X(0) - 28, Y + 18], [X(0) - 28, Y + 28], [X(n - 1) + 28, Y + 28], [X(n - 1) + 28, Y + 18]], { color: "coral", w: 2.6 })}
          {d.line([[X(n) - 28, Y + 18], [X(n) - 28, Y + 28], [X(7) + 28, Y + 28], [X(7) + 28, Y + 18]], { color: "gold", w: 2.6 })}
          {d.word([(X(0) + X(n - 1)) / 2, Y + 60], `사과 ${n}`, { size: 26, color: "coral" })}
          {d.word([(X(n) + X(7)) / 2, Y + 60], `배 ${8 - n}`, { size: 26, color: "gold" })}
        </g>
        {PAIR_T.map((a, j) => {
          const on = ease(t, a + 500, a + 900), fly = ease(t, a + 1700, a + 2300);
          return <g key={j}>{d.label(lerp2([360, 244], list(j), fly), `(${j + 1}, ${7 - j})`, { size: lerp(50, 34, fly), color: fly < 0.99 ? "gold" : "ink", op: on })}</g>;
        })}
        {[3, 4, 5, 6].map((j) => <g key={j}>{d.label(list(j), `(${j + 1}, ${7 - j})`, { size: 34, color: "soft", op: ease(t, 10900 + (j - 3) * 260, 11300 + (j - 3) * 260) })}</g>)}
        {d.word([800, 590], "순서쌍의 묶음", { size: 28, color: "gold", op: all })}
      </g>
    );
  },
};
const pairMath = {
  title: "x + y = 8 — 해는 순서쌍들",
  dur: 12400,
  caps: [[0, "사과 x개 + 배 y개 = 8"], [3000, "(1, 7), (2, 6), (3, 5)…"], [7000, "답은 하나가 아니라 순서쌍의 묶음"]],
  draw(t, d) {
    const { P: Q, node } = d.axes({ o: [490, 560], u: 48, xr: [-0.4, 8.6], yr: [-0.4, 8.6], p: ease(t, 300, 1600), size: 20 });
    const row = (j) => (j < 3 ? ease(t, 3100 + j * 1100, 3500 + j * 1100) : ease(t, 7100 + (j - 3) * 280, 7400 + (j - 3) * 280));
    const all = ease(t, 7100, 8000);
    return (
      <g>
        {d.plate(96, 168, 288, 396, { op: all, color: "gold" })}
        {node}
        {d.eq(110, 122, "*x* + *y* = 8", { size: 46, op: ease(t, 100, 900) })}
        {d.label([170, 196], "사과 *x*", { size: 28, color: "coral", op: ease(t, 600, 1300) })}
        {d.label([300, 196], "배 *y*", { size: 28, color: "gold", op: ease(t, 600, 1300) })}
        {d.line([[110, 222], [370, 222]], { color: "line", w: 2.4, p: ease(t, 800, 1500) })}
        {d.line([[235, 178], [235, 552]], { color: "line", w: 2.4, p: ease(t, 800, 1500) })}
        {Array.from({ length: 7 }, (_, j) => {
          const v = row(j), y = 258 + j * 44;
          return <g key={j} opacity={v}>{d.label([170, y], `${j + 1}`, { size: 30 })}{d.label([300, y], `${7 - j}`, { size: 30 })}{d.dot(Q(j + 1, 7 - j), { r: 9, color: j < 3 ? "teal" : "sky" })}</g>;
        })}
        {d.word([240, 600], "순서쌍의 묶음", { size: 28, color: "gold", op: all })}
      </g>
    );
  },
};

/* ══════════ 12 연립방정식 — 두 자물쇠를 동시에 여는 열쇠 ══════════ */
const KEYS = [[1, 4], [4, 4], [3, 2], [2, 3], [5, 6]];
const keyArt = {
  title: "두 자물쇠를 동시에 여는 열쇠",
  dur: 15200,
  caps: [[0, "식 하나에 맞는 열쇠는 많아요"], [3000, "이 열쇠는 ①만 열고 ②는 못 열어요"], [5800, "저 열쇠는 ②만"], [8400, "둘 다 한꺼번에 여는 열쇠는?"], [11000, "딱 하나 — 그게 연립방정식의 해"]],
  draw(t, d) {
    const LA = [300, 300], LB = [660, 300], KS = 112;
    const H = (i) => [150 + i * 165, 540];
    const ins = (L) => [L[0], L[1] - 26 + KS], out = (L) => [L[0], L[1] + 140];
    const path = [
      [[3000, H(0)], [3600, ins(LA)], [4100, ins(LA)], [4300, out(LA)], [4700, out(LB)], [4900, ins(LB)], [5350, ins(LB)], [5800, H(0)]],
      [[5800, H(1)], [6400, ins(LB)], [6900, ins(LB)], [7100, out(LB)], [7450, out(LA)], [7650, ins(LA)], [8050, ins(LA)], [8400, H(1)]],
      [[11000, H(2)], [11600, ins(LA)], [12000, ins(LA)], [12200, out(LA)], [12550, out(LB)], [12750, ins(LB)], [13200, ins(LB)], [13800, H(2)]],
    ];
    const shake = (a, b) => (t > a && t < b ? Math.sin((t - a) / 38) * 5 * Math.sin(((t - a) / (b - a)) * Math.PI) : 0);
    const bob = fade(t, 8400, 11000);
    const pos = (i) => {
      let p = i < 3 ? track(t, path[i]) : H(i);
      if (i === 0) p = [p[0] + shake(4950, 5350), p[1]];
      if (i === 1) p = [p[0] + shake(7700, 8050), p[1]];
      if (bob > 0) p = [p[0], p[1] + Math.sin(t / 260 + i * 1.3) * 6 * bob];
      return p;
    };
    const openA = Math.max(ease(t, 3600, 3900) * (1 - ease(t, 4100, 4400)), ease(t, 11600, 11900));
    const openB = Math.max(ease(t, 6400, 6700) * (1 - ease(t, 6900, 7200)), ease(t, 12750, 13050));
    const win = ease(t, 13300, 14000);
    return (
      <g>
        {d.eq(LA[0], 96, "① *x* + *y* = 5", { size: 36, anchor: "middle", op: ease(t, 0, 800) })}
        {d.eq(LB[0], 96, "② 2*x* − *y* = 4", { size: 36, anchor: "middle", op: ease(t, 300, 1100) })}
        {KEYS.map((kk, i) => {
          const p = pos(i);
          return (
            <g key={i}>
              {i === 2 && win > 0 && <g><circle cx={p[0]} cy={p[1] - 44} r={72} fill={d.col("gold")} fillOpacity={0.1 * win} />{d.circle([p[0], p[1] - 44], 72, { color: "gold", w: 3, op: win })}</g>}
              {P.Key(d, p, KS, { rot: -90 })}
              {d.label([p[0], p[1] + 40], `(${kk[0]}, ${kk[1]})`, { size: 26, color: i === 2 && win > 0.5 ? "gold" : "ink" })}
            </g>
          );
        })}
        {P.Lock(d, LA, 150, { open: openA, label: "①" })}
        {P.Lock(d, LB, 150, { open: openB, label: "②" })}
        {check(d, [LA[0] - 100, 200], 40, { op: Math.max(fade(t, 3700, 4400), ease(t, 11700, 12000)) })}
        {cross(d, [LB[0] + 100, 200], 36, { op: fade(t, 4950, 5600) })}
        {check(d, [LB[0] + 100, 200], 40, { op: Math.max(fade(t, 6500, 7200), ease(t, 12850, 13150)) })}
        {cross(d, [LA[0] - 100, 200], 36, { op: fade(t, 7700, 8350) })}
        {d.word([480, 240], "?", { size: 96, color: "gold", op: fade(t, 8500, 11000) })}
        {d.label([480, 206], "(3, 2)", { size: 56, color: "gold", op: win })}
        {d.word([480, 272], "둘 다 여는 단 하나", { size: 28, color: "gold", op: win })}
      </g>
    );
  },
};
const keyMath = {
  title: "두 식을 동시에 만족하는 (3, 2)",
  dur: 13600,
  caps: [[0, "식 하나에 맞는 순서쌍은 여럿"], [3200, "두 목록에 같이 있는 건?"], [6600, "(3, 2) 하나 — 두 자물쇠를 동시에 여는 열쇠"], [10000, "연립방정식의 해"]],
  draw(t, d) {
    const A = [[1, 4], [2, 3], [3, 2], [4, 1]], B = [[1, -2], [2, 0], [3, 2], [4, 4]];
    const ry = (j) => 236 + j * 64;
    const fmt = ([x, y]) => `(${x}, ${y < 0 ? `−${-y}` : y})`;
    const rA = (j) => ease(t, 500 + j * 380, 800 + j * 380), rB = (j) => ease(t, 1900 + j * 380, 2200 + j * 380);
    const mark = (j) => ease(t, 3400 + j * 650, 3800 + j * 650);
    const hit = ease(t, 6700, 7600), sol = ease(t, 10100, 11000);
    const band = (x0) => [[x0, ry(2) - 27], [x0 + 220, ry(2) - 27], [x0 + 220, ry(2) + 27], [x0, ry(2) + 27]];
    return (
      <g>
        {d.plate(150, 186, 220, 284, { op: ease(t, 0, 600) })}
        {d.plate(590, 186, 220, 284, { op: ease(t, 1400, 2000) })}
        {d.wash(band(150), { color: "gold", op: hit })}
        {d.wash(band(590), { color: "gold", op: hit })}
        {d.eq(260, 140, "*x* + *y* = 5", { size: 38, anchor: "middle", color: "coral", op: ease(t, 0, 700) })}
        {d.eq(700, 140, "2*x* − *y* = 4", { size: 38, anchor: "middle", color: "teal", op: ease(t, 1400, 2100) })}
        {A.map((p, j) => <g key={`a${j}`}>{d.label([260, ry(j)], fmt(p), { size: 34, op: rA(j), color: j === 2 && hit > 0.5 ? "gold" : "ink" })}</g>)}
        {B.map((p, j) => <g key={`b${j}`}>{d.label([700, ry(j)], fmt(p), { size: 34, op: rB(j), color: j === 2 && hit > 0.5 ? "gold" : "ink" })}</g>)}
        {[0, 1, 3].map((j) => <g key={`m${j}`}>{cross(d, [480, ry(j)], 24, { op: mark(j) * (1 - hit * 0.6) })}</g>)}
        {d.line([[376, ry(2)], [584, ry(2)]], { color: "gold", w: 4, p: mark(2) })}
        {d.label([480, 540], "(3, 2)", { size: 56, color: "gold", op: hit })}
        {d.word([480, 602], "두 식을 동시에 만족 — 연립방정식의 해", { size: 28, color: "gold", op: sol })}
      </g>
    );
  },
};

/* ══════════ 13 연립방정식의 풀이 — 잔돈을 지폐로 ══════════ */
const changeArt = {
  title: "잔돈을 지폐로",
  dur: 13000,
  caps: [[0, "x/3 + y/2 = 2 — 계수가 잔돈 같아요"], [3000, "양변에 6을 곱하면"], [6000, "잔돈이 지폐로 — 2x + 3y = 12"], [9000, "정수 계수로 바꾸면 아는 문제"]],
  draw(t, d) {
    const G = [[250, 350], [480, 350], [710, 350]];
    const before = ["{*x*/3}", "{*y*/2}", "2"], after = ["2*x*", "3*y*", "12"];
    const flip = (i) => seg(t, 6100 + i * 380, 6900 + i * 380, E.lin);
    const badge = ease(t, 3100, 3800) * (1 - ease(t, 6000, 6600));
    const arr = (i) => ease(t, 3800 + i * 500, 4300 + i * 500);
    const neq = ease(t, 7400, 8200), ok = ease(t, 9100, 9900);
    return (
      <g>
        {d.plate(300, 72, 360, 82, { op: ok, color: "gold", fill: "none" })}
        {d.eq(480, 132, "{*x*/3} + {*y*/2} = 2", { size: 50, anchor: "middle", op: ease(t, 0, 800) * (1 - neq) })}
        {d.eq(480, 132, "2*x* + 3*y* = 12", { size: 54, anchor: "middle", color: "gold", op: neq })}
        {G.map((c, i) => {
          const f = flip(i), sx = Math.abs(Math.cos(f * Math.PI)), coin = f < 0.5;
          return (
            <g key={i}>
              <g transform={`translate(${c[0]} ${c[1]}) scale(${Math.max(0.02, sx)} 1) translate(${-c[0]} ${-c[1]})`}>
                {coin ? P.Coin(d, c, 110) : P.Bill(d, c, 176)}
              </g>
              {d.label([c[0], c[1] + (coin ? 94 : 74)], coin ? before[i] : after[i], { size: 34, color: coin ? "ink" : "gold", op: ease(t, 400, 1200) })}
              {d.label([c[0] + 52, c[1] - 64], "×6", { size: 26, color: "coral", op: arr(i) * (1 - ease(t, 6100 + i * 380, 6500 + i * 380)) })}
              {d.arrow([480, 236], [c[0] + (i - 1) * -20, c[1] - 72], { color: "coral", w: 2.6, dash: "6 6", prog: arr(i), op: badge })}
            </g>
          );
        })}
        {d.plate(400, 180, 160, 52, { op: badge, color: "coral" })}
        {d.word([480, 206], "양변 × 6", { size: 28, color: "coral", op: badge })}
        {check(d, [702, 106], 40, { op: ok })}
        {d.word([480, 564], "정수 계수 — 아는 문제", { size: 32, color: "gold", op: ok })}
      </g>
    );
  },
};
const changeMath = {
  title: "양변 ×6 → 2x + 3y = 12",
  dur: 12800,
  caps: [[0, "분수 계수는 잔돈 같아요"], [3000, "양변에 6을 곱하면"], [6000, "2x + 3y = 12 — 지폐로"], [9000, "정수 계수로 바꾸고 나서 푼다"]],
  draw(t, d) {
    const l2 = ease(t, 3200, 4200), l3 = ease(t, 6100, 7000), fin = ease(t, 9100, 9900);
    return (
      <g>
        {d.plate(290, 446, 380, 78, { op: fin, color: "gold", fill: "none" })}
        {d.eq(480, 150, "{*x*/3} + {*y*/2} = 2", { size: 50, anchor: "middle", op: ease(t, 0, 800) })}
        {d.word([480, 232], "분모 3과 2의 최소공배수 6", { size: 26, color: "soft", op: ease(t, 1400, 2200) })}
        {d.arrow([480, 256], [480, 292], { color: "coral", w: 3, op: l2 })}
        {d.eq(480, 360, "‹6 ×› {*x*/3} + ‹6 ×› {*y*/2} = ‹6 ×› 2", { size: 44, anchor: "middle", accent: "coral", op: l2 })}
        {d.arrow([480, 398], [480, 432], { color: "gold", w: 3, op: l3 })}
        {d.eq(480, 500, "2*x* + 3*y* = 12", { size: 54, anchor: "middle", color: "gold", op: l3 })}
        {d.word([480, 592], "정수 계수 — 이제 아는 방법으로", { size: 30, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 14 연립방정식의 활용 — 두 주머니, 합과 차 ══════════ */
const pouchArt = {
  title: "두 주머니, 합과 차",
  dur: 14400,
  caps: [[0, "두 주머니를 함께 올리면 추 30과 균형 — x + y = 30"], [3400, "주머니 하나를 반대편으로 옮겨 보면?"], [6400, "추 6을 더해야 균형 — x = y + 6"], [9400, "식 두 개가 나왔어요 — 연립방정식"]],
  draw(t, d) {
    const off30 = ease(t, 3500, 4300), mv = ease(t, 4300, 5500), w6 = ease(t, 6500, 7200, E.out);
    const tilt = -9 * ease(t, 5300, 6100) * (1 - ease(t, 7000, 7900));
    const B = P.Balance(d, [480, 600], 300, { tilt });
    const pl = B.pan(-1), pr = B.pan(1);
    const yFrom = [pl[0] + 40, pl[1]], yTo = [pr[0] - 40, pr[1]];
    const yPos = [lerp(yFrom[0], yTo[0], mv), lerp(yFrom[1], yTo[1], mv) - 110 * Math.sin(Math.PI * mv)];
    const sys = ease(t, 9500, 10400);
    return (
      <g>
        {B.node}
        {P.Pouch(d, [pl[0] - 40, pl[1]], 92, { label: "*x*", color: "pig:red" })}
        {P.Pouch(d, yPos, 80, { label: "*y*", color: "pig:lapis" })}
        {off30 < 1 && P.Weight(d, [pr[0], pr[1] - 140 * off30], 88, { label: "30", op: 1 - off30 })}
        {w6 > 0 && P.Weight(d, [pr[0] + 44, pr[1] - 120 * (1 - w6)], 60, { label: "6", op: w6 })}
        {d.eq(126, 110, "*x* + *y* = 30", { size: 44, op: ease(t, 1200, 2000) })}
        {d.eq(126, 178, "*x* = *y* + 6", { size: 44, color: "teal", op: ease(t, 7300, 8100) })}
        {brace(d, 96, 68, 194, { op: sys, color: "gold" })}
        {d.word([560, 140], "연립방정식", { size: 40, color: "gold", op: sys })}
      </g>
    );
  },
};
const pouchMath = {
  title: "x+y=30, x−y=6 → (18, 12)",
  dur: 13600,
  caps: [[0, "합이 30"], [3000, "차가 6"], [6000, "두 식을 더하면 y가 사라져요 — x = 18"], [9000, "y = 12"]],
  draw(t, d) {
    const c1 = 178, c2 = 238, c3 = 286;
    const e1 = ease(t, 200, 1000), e2 = ease(t, 3100, 3900), add = ease(t, 6100, 6800), cancel = ease(t, 6800, 7400);
    const r1 = ease(t, 7500, 8200), r2 = ease(t, 8300, 9000), y12 = ease(t, 9100, 9900), fin = ease(t, 10400, 11200);
    const u = 12, X0 = 540, xw = 18 * u, yw = 12 * u;
    const bar = (x, y, w, h, fill, lab, op, dash) => (
      <g opacity={op}>
        <rect x={x} y={y} width={w} height={h} rx={6} fill={d.col(fill)} fillOpacity={0.32} stroke={d.col(fill)} strokeWidth={2.4} strokeDasharray={dash} />
        {lab && d.label([x + w / 2, y + h / 2], lab, { size: 28, halo: false })}
      </g>
    );
    return (
      <g>
        {d.eq(c1, 170, "*x*", { size: 46, anchor: "middle", op: e1 })}
        {d.eq(c2, 170, "+ *y*", { size: 46, anchor: "middle", op: e1 })}
        {d.eq(c3, 170, "= 30", { size: 46, op: e1 })}
        {d.eq(c1, 240, "*x*", { size: 46, anchor: "middle", op: e2 })}
        {d.eq(c2, 240, "− *y*", { size: 46, anchor: "middle", op: e2 })}
        {d.eq(c3, 240, "= 6", { size: 46, op: e2 })}
        {d.eq(86, 240, "+", { size: 46, color: "coral", op: add })}
        {d.line([[78, 264], [404, 264]], { color: "line", w: 3, p: add })}
        {d.line([[c2 - 40, 160], [c2 + 40, 144]], { color: "coral", w: 3.4, p: cancel })}
        {d.line([[c2 - 40, 230], [c2 + 40, 214]], { color: "coral", w: 3.4, p: cancel })}
        {d.eq(c1, 320, "2*x*", { size: 46, anchor: "middle", op: r1 })}
        {d.eq(c3, 320, "= 36", { size: 46, op: r1 })}
        {d.eq(104, 396, "*x* = 18", { size: 48, color: "gold", op: r2 })}
        {d.eq(104, 470, "*y* = 30 − 18 = 12", { size: 44, color: "gold", op: y12 })}
        {d.eq(104, 552, "(*x*, *y*) = (18, 12)", { size: 44, op: fin })}
        {/* 띠: 위 — 합, 아래 — 차 */}
        {bar(X0, 150, xw, 44, "coral", r2 > 0.5 ? "18" : "*x*", e1)}
        {bar(X0 + xw, 150, yw, 44, "teal", y12 > 0.5 ? "12" : "*y*", e1)}
        <g opacity={e1}>
          {d.line([[X0, 132], [X0, 122], [X0 + xw + yw, 122], [X0 + xw + yw, 132]], { color: "ink", w: 2.4 })}
          {d.label([X0 + (xw + yw) / 2, 102], "30", { size: 30 })}
        </g>
        {bar(X0, 290, xw, 44, "coral", r2 > 0.5 ? "18" : "*x*", e2)}
        {bar(X0, 350, yw, 44, "teal", y12 > 0.5 ? "12" : "*y*", e2)}
        {bar(X0 + yw, 350, xw - yw, 44, "gold", "6", e2, "6 5")}
        {d.word([X0 + xw / 2, 440], "x가 y보다 6 크다", { size: 26, color: "soft", op: e2 })}
      </g>
    );
  },
};

/* ══════════ 15 연립방정식의 활용 — 섞어도 소금은 사라지지 않는다 ══════════ */
const mixDraw = (t, d, math) => {
  const go = ease(t, 3200, 4000), pour = ease(t, 4000, 6000, E.lin), back = ease(t, 6100, 6900);
  const tl = go * (1 - back);
  const A0 = [190, 330], B0 = [770, 330], C0 = [480, 584];
  const dA = mul2(sub2([318, 262], A0), tl), dB = mul2(sub2([642, 262], B0), tl);
  const aA = 64 * tl, aB = -64 * tl;
  const lvA = 0.62 * (1 - pour), lvB = 0.44 * (1 - pour), lvC = 0.66 * pour;
  const mouth = (J, dj, w, h, a, sgn) => add2(rot2([J[0] + (sgn * w) / 2, J[1] - h], (a * Math.PI) / 180, J), dj);
  const mA = mouth(A0, dA, 120, 150, aA, 1), mB = mouth(B0, dB, 100, 150, aB, -1);
  const surf = C0[1] - 4 - 210 * lvC;
  const streaming = pour > 0.01 && pour < 0.99;
  const cons = ease(t, 6500, 7300), two = ease(t, 9700, 10600);
  const lab = 1 - tl;
  return (
    <g>
      {streaming && <>{d.line([mA, [mA[0] + 2, surf]], { color: "pig:lapis", w: 6, op: 0.8 })}{d.line([mB, [mB[0] - 2, surf]], { color: "pig:verdi", w: 5, op: 0.8 })}</>}
      <g transform={`translate(${dA[0]} ${dA[1]}) rotate(${aA} ${A0[0]} ${A0[1]})`}>{P.Jar(d, A0, 120, 150, { level: lvA, grains: Math.round(10 * (1 - pour)), liquid: "pig:lapis" })}</g>
      <g transform={`translate(${dB[0]} ${dB[1]}) rotate(${aB} ${B0[0]} ${B0[1]})`}>{P.Jar(d, B0, 100, 150, { level: lvB, grains: Math.round(9 * (1 - pour)), liquid: "pig:verdi" })}</g>
      {P.Jar(d, C0, 200, 220, { level: lvC, grains: Math.round(19 * pour), liquid: "pig:lapis" })}
      {math ? <>
        {d.label([A0[0], A0[1] + 34], "5% · 200 `g`", { size: 28, op: lab })}
        {d.label([B0[0], B0[1] + 34], "9% · 100 `g`", { size: 28, op: lab })}
        {d.label([A0[0], 146], "소금 10 `g`", { size: 26, color: "soft", op: (1 - go) * ease(t, 600, 1400) })}
        {d.label([B0[0], 146], "소금 9 `g`", { size: 26, color: "soft", op: (1 - go) * ease(t, 600, 1400) })}
        {d.label([610, 450], "300 `g`", { size: 30, anchor: "start", op: cons })}
        {d.label([610, 500], "소금 19 `g`", { size: 30, anchor: "start", color: "gold", op: ease(t, 6600, 7400) })}
        {d.eq(480, 100, "200 + 100 = 300", { size: 38, anchor: "middle", op: two })}
        {d.eq(480, 158, "10 + 9 = 19", { size: 38, anchor: "middle", color: "gold", op: two })}
        {d.word([270, 88], "양", { size: 26, color: "soft", op: two })}
        {d.word([270, 146], "소금", { size: 26, color: "soft", op: two })}
      </> : <>
        {d.word([A0[0], A0[1] + 34], "5%", { size: 32, op: lab })}
        {d.word([B0[0], B0[1] + 34], "9%", { size: 32, op: lab })}
        {d.word([190, 470], "물 + 물 → 합쳐져요", { size: 26, color: "sky", op: cons })}
        {d.word([770, 470], "소금 + 소금 → 그대로", { size: 26, color: "gold", op: ease(t, 6700, 7500) })}
        {d.word([480, 96], "전체 양 = 두 병의 양의 합", { size: 30, op: two })}
        {d.word([480, 150], "소금 양 = 두 병의 소금의 합", { size: 30, color: "gold", op: two })}
      </>}
    </g>
  );
};
const mixArt = { title: "섞어도 소금은 사라지지 않는다", dur: 13400,
  caps: [[0, "5% 소금물과 9% 소금물"], [3200, "한 병에 부어 섞으면"], [6400, "물도 합쳐지고 소금도 그대로 합쳐져요"], [9600, "전체 양과 소금 양 — 보존 법칙 둘이 식 둘"]],
  draw: (t, d) => mixDraw(t, d, false) };
const mixMath = { title: "물도 소금도 사라지지 않는다 — 식 둘", dur: 13400,
  caps: [[0, "5% 200g의 소금 10g, 9% 100g의 소금 9g"], [3200, "한 병에 부으면 물 300g"], [6400, "소금은 10 + 9 = 19g 그대로"], [9600, "양 보존·소금 보존 — 식 둘"]],
  draw: (t, d) => mixDraw(t, d, true) };

/* ══════════ 16 함수 — 자판기 ══════════ */
const vendArt = {
  title: "자판기 — 함수라는 기계",
  dur: 13600,
  caps: [[0, "자판기에 버튼을 누르면"], [3000, "음료가 딱 하나 나와요"], [6000, "다른 버튼을 누르면 다른 음료가 하나"], [9000, "넣으면 하나 나온다 — 함수의 약속"]],
  draw(t, d) {
    const V = [330, 584], S = 440, W = S * 0.62;
    const btn = (i) => [V[0] + W * 0.3, V[1] - S * (0.84 - i * 0.14)];
    const tray = [V[0], V[1] - S * 0.09];
    const h1 = fade(t, 1100, 2900, 700, 500), h2 = fade(t, 6000, 7800, 700, 500);
    const handAt = (i, v) => [lerp(btn(i)[0] + 360, btn(i)[0] + 24, v), btn(i)[1]];
    const pressed = t > 1800 && t < 2600 ? 0 : t > 6700 && t < 7500 ? 1 : -1;
    const can = (a, spot, color, key) => {
      const v = ease(t, a, a + 400, E.out);
      const p = track(t, [[a, [tray[0], tray[1] - 24]], [a + 400, tray], [a + 900, tray], [a + 1700, spot]]);
      return <g key={key}>{P.Can(d, p, 74, { color, op: v })}</g>;
    };
    const map = ease(t, 9100, 10000);
    return (
      <g>
        {d.line([[110, V[1] + 2], [910, V[1] + 2]], { color: "soft", w: 3 })}
        {P.Vending(d, V, S, { pressed, lights: ["1", "2", "3"] })}
        {[298, 414].map((y, r) => <g key={r}>
          {d.line([[226, y + 2], [358, y + 2]], { color: "line", w: 2, op: 0.8 })}
          {["pig:lapis", "pig:green", "pig:red"].map((c, j) => <g key={j}>{P.Can(d, [248 + j * 44, y], 56, { color: c })}</g>)}
        </g>)}
        {can(2800, [640, V[1]], "pig:lapis", "c1")}
        {can(7700, [770, V[1]], "pig:green", "c2")}
        {h1 > 0 && P.Hand(d, handAt(0, h1), 120)}
        {h2 > 0 && P.Hand(d, handAt(1, h2), 120)}
        <g opacity={map}>
          {d.arrow([500, btn(0)[1]], [630, V[1] - 92], { color: "gold", w: 3, dash: "8 7" })}
          {d.arrow([500, btn(1)[1]], [760, V[1] - 92], { color: "gold", w: 3, dash: "8 7" })}
          {d.word([724, 176], "버튼 하나 → 음료 하나", { size: 30, color: "gold" })}
          {d.word([724, 236], "함수의 약속", { size: 40, color: "gold" })}
        </g>
      </g>
    );
  },
};
const vendMath = {
  title: "x 하나에 y 하나 — 함수",
  dur: 13800,
  caps: [[0, "기계 f(x) = 2x"], [3000, "1을 넣으면 2"], [5600, "2를 넣으면 4"], [8200, "3을 넣으면 6"], [10800, "넣으면 딱 하나 — 함수의 약속"]],
  draw(t, d) {
    const T0 = [3000, 5600, 8200], row = (i) => 252 + i * 60;
    const fin = ease(t, 10900, 11800);
    return (
      <g>
        {d.plate(250, 250, 300, 160, { op: ease(t, 0, 600) })}
        {d.eq(400, 344, "*f*(*x*) = 2*x*", { size: 42, anchor: "middle", op: ease(t, 200, 900) })}
        {d.arrow([150, 330], [244, 330], { color: "line", w: 3, op: ease(t, 600, 1200) })}
        {d.arrow([556, 330], [616, 330], { color: "line", w: 3, op: ease(t, 600, 1200) })}
        {d.word([150, 286], "넣는 수", { size: 24, color: "soft", op: ease(t, 900, 1600) })}
        {d.word([606, 286], "나오는 수", { size: 24, color: "soft", op: ease(t, 900, 1600) })}
        {d.label([760, 196], "*x*", { size: 32, op: ease(t, 1000, 1600) })}
        {d.label([870, 196], "*f*(*x*)", { size: 32, op: ease(t, 1000, 1600) })}
        {d.line([[710, 220], [920, 220]], { color: "line", w: 2.4, p: ease(t, 1100, 1700) })}
        {d.line([[815, 170], [815, 420]], { color: "line", w: 2.4, p: ease(t, 1100, 1700) })}
        {T0.map((a, i) => {
          const inp = track(t, [[a, [130, 330]], [a + 800, [300, 330]]]);
          const iop = ease(t, a, a + 200) * (1 - ease(t, a + 600, a + 800));
          const oop = fade(t, a + 900, a + 2300, 300, 400);
          return (
            <g key={i}>
              {d.label(inp, `${i + 1}`, { size: 46, op: iop })}
              {d.label([660, 330], `${2 * (i + 1)}`, { size: 46, color: "gold", op: oop })}
              {d.label([760, row(i)], `${i + 1}`, { size: 32, op: ease(t, a + 300, a + 700) })}
              {d.label([870, row(i)], `${2 * (i + 1)}`, { size: 32, color: "gold", op: ease(t, a + 1700, a + 2100) })}
              {d.arrow([782, row(i)], [846, row(i)], { color: "gold", w: 2.6, op: fin })}
            </g>
          );
        })}
        {d.word([815, 476], "x 하나에 y 하나", { size: 28, color: "gold", op: fin })}
      </g>
    );
  },
};

/* ══════════ 17 일차함수의 그래프 — 못 두 개면 직선 하나 ══════════ */
const nailDraw = (t, d, math) => {
  const T = math ? { tie: 3100, tight: 3600, ext: 4600, info: 6500, eq: 7400 } : { tie: 2900, tight: 4100, ext: 5700, info: 8500, eq: 9400 };
  const { P: Q, node } = d.axes({ o: [300, 540], u: 62, xr: [-1, 4], yr: [-1, 7], p: ease(t, 0, 1200), size: 22 });
  const A = Q(0, 6), B = Q(2, 0), R1 = Q(1, 6), R2 = Q(1, 3);
  const pin = ease(t, 500, 1300, E.out), tie = ease(t, T.tie, T.tie + 700), tight = ease(t, T.tight, T.tight + 1100);
  const ext = ease(t, T.ext, T.ext + 1100), info = ease(t, T.info, T.info + 900), eqv = ease(t, T.eq, T.eq + 900);
  const L0 = Q(-0.35, 7.05), L1 = Q(2.32, -0.96);
  return (
    <g>
      {node}
      {math ? <>
        {d.line([L0, L1], { color: "coral", w: 4, p: ext })}
        {d.line([A, B], { color: "coral", w: 4.4, p: tie })}
      </> : <>
        {d.line([A, L0], { color: "gold", w: 3, dash: "9 8", p: ext })}
        {d.line([B, L1], { color: "gold", w: 3, dash: "9 8", p: ext })}
        {strung(d, A, B, 120 * (1 - tight), { p: tie })}
      </>}
      {math ? <>{d.dot(A, { r: 10, color: "coral", op: pin })}{d.dot(B, { r: 10, color: "coral", op: pin })}</> : <>{P.Nail(d, A, 26, { op: pin })}{P.Nail(d, B, 26, { op: pin })}</>}
      {d.label([A[0] - 46, A[1] - 30], "(0, 6)", { size: 28, anchor: "end", op: pin })}
      {d.label([B[0] + 28, B[1] - 34], "(2, 0)", { size: 28, anchor: "start", op: pin })}
      <g opacity={info}>
        {d.line([A, R1], { color: "teal", w: 4 })}
        {d.line([R1, R2], { color: "coral", w: 4 })}
        {d.label([(A[0] + R1[0]) / 2, A[1] - 24], "1", { size: 26, color: "teal" })}
        {d.label([R1[0] + 30, (R1[1] + R2[1]) / 2], "−3", { size: 26, color: "coral", anchor: "start" })}
        {d.circle(A, 20, { color: "gold", w: 3 })}
      </g>
      {d.eq(640, 226, "기울기 −3", { size: 36, color: "coral", op: info })}
      {d.eq(640, 286, "*y*절편 6", { size: 36, color: "gold", op: info })}
      {d.eq(640, 384, "*y* = −3*x* + 6", { size: 46, color: "gold", op: eqv })}
      {d.word([760, 460], math ? "두 정보면 끝" : "두 정보면 그래프 끝", { size: 30, color: "soft", op: eqv })}
    </g>
  );
};
const nailArt = { title: "못 두 개면 직선 하나", dur: 12600,
  caps: [[0, "못 두 개 — (0, 6)과 (2, 0)"], [2800, "실을 팽팽히 걸면"], [5600, "직선 하나가 정해져요"], [8400, "기울기와 절편, 두 정보면 그래프 끝"]],
  draw: (t, d) => nailDraw(t, d, false) };
const nailMath = { title: "두 점이면 직선 하나", dur: 10800,
  caps: [[0, "못 두 개 — (0, 6)과 (2, 0)"], [3000, "실을 팽팽히 걸면 직선 하나"], [6400, "기울기 −3, y절편 6 — 두 정보면 끝"]],
  draw: (t, d) => nailDraw(t, d, true) };

/* ══════════ 18 기울기 — 경사로 ══════════ */
const rampDraw = (t, d, math) => {
  const u = 140, A = [150, 520];
  const steep = math ? 0 : ease(t, 9200, 10800);
  const rise = 1 + steep;
  const Cc = [A[0] + 4 * u, A[1]], B = [Cc[0], A[1] - rise * u];
  const walk = ease(t, 300, 2800, E.sine);
  const run = ease(t, 3100, 4100), up = ease(t, 4100, 4900), frac = ease(t, 6100, 7000), nf = ease(t, 10400, 11200);
  const ax = math ? d.axes({ o: A, u, xr: [-0.3, 4.5], yr: [-0.3, 2.3], p: ease(t, 0, 1000), size: 22 }) : null;
  const ly = math ? 578 : 560;
  return (
    <g>
      {math ? ax.node : <>
        {d.line([[70, A[1] + 2], [880, A[1] + 2]], { color: "soft", w: 3 })}
        {d.poly([A, Cc, B], { fill: "pig:wood", w: 3 })}
      </>}
      {math && <>
        {d.line([A, [A[0] + 4.4 * u, A[1] - 1.1 * u]], { color: "coral", w: 4, p: ease(t, 300, 1800) })}
        {d.glow([A, lerp2(A, B, walk)], { color: "gold", op: fade(t, 300, 3200) })}
        {d.dot(lerp2(A, B, walk), { r: 10, color: "gold", op: fade(t, 300, 3400) })}
      </>}
      {!math && P.Kid(d, lerp2(A, B, 0.08 + 0.72 * walk), 130, { walk: t > 300 && t < 2800 ? (t / 600) % 1 : null, color: "pig:verdi" })}
      <g opacity={run}>
        {d.line([A, Cc], { color: "teal", w: 4.4, p: run })}
        {[1, 2, 3].map((i) => <g key={i}>{d.line([[A[0] + i * u, A[1] - 8], [A[0] + i * u, A[1] + 8]], { color: "teal", w: 2.6 })}</g>)}
        {d.word([A[0] + 2 * u, ly], "가로 4", { size: 30, color: "teal" })}
      </g>
      {d.line([Cc, B], { color: "coral", w: 4.4, p: up })}
      {d.word([Cc[0] + 24, (Cc[1] + B[1]) / 2], `세로 ${steep > 0.5 ? 2 : 1}`, { size: 30, color: "coral", anchor: "start", op: up })}
      {d.eq(480, 116, math ? "기울기 = {세로 변화/가로 변화} = " : "기울기 = {세로/가로} = ", { size: 40, anchor: "end", op: frac })}
      {d.eq(490, 116, "{1/4}", { size: 44, color: "gold", op: frac * (1 - nf) })}
      {d.eq(490, 116, "{2/4} = {1/2}", { size: 44, color: "gold", op: nf })}
      {!math && d.word([330, 300], "더 가파르면 더 큰 기울기", { size: 28, color: "soft", op: nf })}
    </g>
  );
};
const rampArt = { title: "경사로 — 기울기의 실물", dur: 12600,
  caps: [[0, "경사로 — 오른쪽으로 갈수록 높아져요"], [3000, "가로로 4만큼 갈 때 세로로 1만큼 올라요"], [6000, "그 비율이 기울기"], [9000, "가파를수록 기울기가 커요"]],
  draw: (t, d) => rampDraw(t, d, false) };
const rampMath = { title: "기울기 = 세로 변화 ÷ 가로 변화", dur: 9800,
  caps: [[0, "경사로 — 오른쪽으로 갈수록 높아져요"], [3000, "가로 4에 세로 1"], [6000, "세로 ÷ 가로 = 1/4 — 기울기"]],
  draw: (t, d) => rampDraw(t, d, true) };

/* ══════════ 19 일차함수의 식 — 단서 두 개로 직선 완성 ══════════ */
const clueDraw = (t, d, math) => {
  const { P: Q, node } = d.axes({ o: [250, 560], u: 54, xr: [-1, 4.4], yr: [-1, 8.4], p: ease(t, 0, 1200), size: 20 });
  const A = Q(1, 3), B = Q(3, 7), K = Q(3, 3), C0 = Q(0, 1);
  const T = math ? { slope: 3100, line: 6100, back: 9100 } : { line: 3100, slope: 6100, back: 9100 };
  const pin = ease(t, 500, 1300, E.out), lineP = ease(t, T.line, T.line + 1400);
  const sl = ease(t, T.slope, T.slope + 1000), slEq = ease(t, T.slope + 700, T.slope + 1500);
  const back = ease(t, T.back, T.back + 1000), eqv = ease(t, T.back + 900, T.back + 1700);
  const L0 = Q(-0.45, 0.1), L1 = Q(3.7, 8.4);
  return (
    <g>
      {node}
      {math ? d.line([L0, L1], { color: "coral", w: 4, p: lineP }) : <>
        {d.line([A, L0], { color: "gold", w: 3, dash: "9 8", p: ease(t, T.line + 1100, T.line + 2000) })}
        {d.line([B, L1], { color: "gold", w: 3, dash: "9 8", p: ease(t, T.line + 1100, T.line + 2000) })}
        {strung(d, A, B, 90 * (1 - ease(t, T.line + 500, T.line + 1300)), { p: ease(t, T.line, T.line + 600) })}
      </>}
      <g opacity={sl}>
        {d.line([A, K], { color: "teal", w: 4 })}
        {d.line([K, B], { color: "coral", w: 4 })}
        {d.label([(A[0] + K[0]) / 2, A[1] - 24], "2", { size: 26, color: "teal" })}
        {d.label([K[0] + 22, (K[1] + B[1]) / 2], "4", { size: 26, color: "coral", anchor: "start" })}
      </g>
      {math ? <>{d.dot(A, { r: 10, color: "coral", op: pin })}{d.dot(B, { r: 10, color: "coral", op: pin })}</> : <>{P.Nail(d, A, 24, { op: pin })}{P.Nail(d, B, 24, { op: pin })}</>}
      {d.label([A[0] + 22, A[1] + 34], "(1, 3)", { size: 26, anchor: "start", op: pin })}
      {d.label([B[0] - 22, B[1] - 8], "(3, 7)", { size: 26, anchor: "end", op: pin })}
      {d.eq(560, 200, math ? "기울기 = {7 − 3/3 − 1} = 2" : "기울기 = 4 ÷ 2 = 2", { size: 38, color: "coral", op: slEq })}
      <g opacity={back}>
        {d.arrow(A, [C0[0] + 6, C0[1] + 12], { color: "gold", w: 3, dash: "7 6" })}
        {d.circle(C0, 16, { color: "gold", w: 3 })}
        {d.label([C0[0] + 24, C0[1] + 32], "(0, 1)", { size: 24, color: "gold", anchor: "start" })}
      </g>
      {d.eq(560, 290, "*y*절편 1", { size: 36, color: "gold", op: back })}
      {d.eq(560, 380, "*y* = 2*x* + 1", { size: 48, color: "gold", op: eqv })}
      {!math && d.word([700, 460], "단서 둘이면 완성", { size: 30, color: "soft", op: eqv })}
    </g>
  );
};
const clueArt = { title: "단서 두 개로 직선 완성", dur: 12600,
  caps: [[0, "단서 두 개 — 점 (1, 3)과 (3, 7)"], [3000, "실을 걸면 직선이 정해지고"], [6000, "기울기는 4 ÷ 2 = 2"], [9000, "y = 2x + 1 — 단서 둘이면 완성"]],
  draw: (t, d) => clueDraw(t, d, false) };
const clueMath = { title: "두 점 → 기울기 → 식", dur: 12600,
  caps: [[0, "단서 두 개 — (1, 3)과 (3, 7)"], [3000, "기울기 = (7−3)/(3−1) = 2"], [6000, "직선이 정해지고"], [9000, "y = 2x + 1 완성"]],
  draw: (t, d) => clueDraw(t, d, true) };

/* ══════════ 20 일차함수의 활용 — 일정하게 타는 양초 ══════════ */
const candleDraw = (t, d) => {
  const m = 20 * ease(t, 1300, 2800, E.lin) + 20 * ease(t, 3600, 5000, E.lin) + 20 * ease(t, 5800, 7200, E.lin);
  const len = 30 - 0.5 * m;
  const { P: Q, node } = chart(d, { o: [330, 560], ux: 9, uy: 12, xr: [0, 64], yr: [0, 33], xs: [10, 20, 30, 40, 50, 60], ys: [10, 20, 30], p: ease(t, 0, 1200), fy: () => "" });
  const cand = [214, 560], ch = len * 12, tip = Q(m, len);
  const eqv = ease(t, 9700, 10500);
  const ex = 520, es = 46, w0 = eqW("*y* = ", es), w30 = eqW("30", es), w1 = eqW("*y* = 30 ", es), wm = eqW("− 0.5", es);
  return (
    <g>
      {node}
      {d.line([Q(0, 30), tip], { color: "gold", w: 4.5 })}
      {d.dot(Q(0, 30), { r: 8, color: "gold" })}
      {d.label([Q(0, 30)[0] + 16, Q(0, 30)[1] - 26], "(0, 30)", { size: 22, anchor: "start" })}
      {[[20, 20], [40, 10], [60, 0]].map(([x, y], i) => (m >= x - 0.01 ? <g key={i}>{d.dot(Q(x, y), { r: 8, color: "gold" })}{d.label([Q(x, y)[0] + 12, Q(x, y)[1] - 26], `(${x}, ${y})`, { size: 22, anchor: "start" })}</g> : null))}
      {d.line([[cand[0] + 34, cand[1] - ch], tip], { color: "soft", w: 2, dash: "5 7", op: m > 0.5 && m < 59.5 ? 0.9 : 0 })}
      {d.dot(tip, { r: 10, color: "coral", op: m < 59.5 ? 1 : 0 })}
      {P.Candle(d, cand, 56, ch, { lit: m < 59.9, flick: t / 420 })}
      {d.word([cand[0], 602], `${Math.round(m)}분 · ${(60 - Math.round(m)) / 2}cm`, { size: 24, color: "gold" })}
      {d.eq(ex, 120, "*y* = 30 − 0.5*x*", { size: es, color: "gold", op: eqv })}
      {d.word([ex + w0 + w30 / 2, 172], "처음 양", { size: 24, color: "soft", op: eqv })}
      {d.word([ex + w1 + wm / 2 + 14, 172], "1분에 −0.5", { size: 24, color: "soft", op: eqv })}
    </g>
  );
};
const candleArt = { title: "일정하게 타는 양초", dur: 13400,
  caps: [[0, "30cm 양초, 1분에 0.5cm씩 타요"], [3000, "20분 뒤엔 20cm, 40분 뒤엔 10cm"], [6400, "60분이면 다 타서 0"], [9600, "처음 양 + 변화율 × x — y = 30 − 0.5x"]],
  draw: candleDraw };
const candleMath = { title: "y = 30 − 0.5x — 양초의 길이", dur: 13400,
  caps: [[0, "30cm 양초, 1분에 0.5cm씩"], [3000, "20분 뒤 20cm, 40분 뒤 10cm"], [6400, "60분에 다 타요"], [9600, "처음 양 + 변화율 × x"]],
  draw: candleDraw };

/* ══════════ 21 일차방정식과 일차함수 — 발자국을 다 찍으면 직선 ══════════ */
const STEP_X = (() => {
  const main = [0, 1, 2, 3], half = [0.5, 1.5, 2.5], q = [-0.25, 0.25, 0.75, 1.25, 1.75, 2.25, 2.75], e = [];
  for (let x = -0.375; x <= 3.13; x += 0.25) e.push(Math.round(x * 1000) / 1000);
  return { main, half, q, e };
})();
const stepDraw = (t, d, math) => {
  const { P: Q, node } = d.axes({ o: [290, 382], u: 44, xr: [-1.5, 3.6], yr: [-3.6, 7.4], p: ease(t, 0, 1200), size: 20 });
  const f = (x) => -3 * x + 6;
  const ang = (Math.atan2(132, 44) * 180) / Math.PI;
  const mt = [1100, 3200, 3900, 4600];
  const mk = (x, s, r, v, i, side) => {
    if (v <= 0.001) return null;
    const p = Q(x, f(x));
    if (math) return <g key={`${x}`}>{d.dot(p, { r, color: "teal", op: v })}</g>;
    const n = [Math.cos(((ang + 90) * Math.PI) / 180), Math.sin(((ang + 90) * Math.PI) / 180)];
    return <g key={`${x}`}>{foot(d, [p[0] + n[0] * side * 8, p[1] + n[1] * side * 8], ang, s, { op: v, color: "gold" })}</g>;
  };
  const line = ease(t, 7600, 8500), fin = ease(t, 9100, 9900);
  const pairs = ["(0, 6)", "(1, 3)", "(2, 0)", "(3, −3)"];
  return (
    <g>
      {node}
      {d.line([Q(-0.47, 7.4), Q(3.2, -3.6)], { color: math ? "coral" : "gold", w: 4, p: line, op: math ? 1 : 0.9 })}
      {STEP_X.main.map((x, i) => mk(x, 42, 9, ease(t, mt[i], mt[i] + 300, E.out), i, i % 2 ? 1 : -1))}
      {STEP_X.half.map((x, i) => mk(x, 32, 7, ease(t, 6100 + i * 120, 6300 + i * 120), i, i % 2 ? -1 : 1))}
      {STEP_X.q.map((x, i) => mk(x, 24, 5.5, ease(t, 6600 + i * 60, 6800 + i * 60), i, i % 2 ? 1 : -1))}
      {STEP_X.e.map((x, i) => mk(x, 17, 4.5, ease(t, 7100 + i * 25, 7300 + i * 25), i, 0))}
      {d.eq(540, 112, "3*x* + *y* = 6", { size: 44, op: ease(t, 200, 900) })}
      {pairs.map((s, i) => <g key={i}>{d.label([560, 182 + i * 50], s, { size: 32, anchor: "start", op: ease(t, mt[i] + 100, mt[i] + 500) })}</g>)}
      {d.label([560, 382], "…", { size: 32, anchor: "start", op: ease(t, 5000, 5600) })}
      {d.eq(540, 470, "*y* = −3*x* + 6", { size: 44, color: "gold", op: fin })}
      {d.word([690, 532], "일차함수의 그래프", { size: 30, color: "gold", op: fin })}
    </g>
  );
};
const stepArt = { title: "발자국을 다 찍으면 직선", dur: 12600,
  caps: [[0, "방정식의 해 (x, y)를 하나씩 찍어요"], [3000, "(0, 6), (1, 3), (2, 0) …"], [6000, "발자국을 이으면 한 줄 — 직선"], [9000, "그 직선이 일차함수의 그래프"]],
  draw: (t, d) => stepDraw(t, d, false) };
const stepMath = { title: "방정식의 해 = 직선 위의 점", dur: 12600,
  caps: [[0, "3x + y = 6의 해 (x, y)를 하나씩"], [3000, "(0, 6), (1, 3), (2, 0)…"], [6000, "발자국을 이으면 직선"], [9000, "그 직선이 일차함수의 그래프"]],
  draw: (t, d) => stepDraw(t, d, true) };

/* ══════════ 22 x = p, y = q 의 그래프 — 세운 자, 눕힌 자 ══════════ */
const rulerDraw = (t, d, math) => {
  const { P: Q, node } = d.axes({ o: [280, 540], u: 58, xr: [-1, 5], yr: [-1, 7], p: ease(t, 0, 1200), size: 22 });
  const T = math ? { meet: 6100, form: 1e9 } : { form: 6100, meet: 9100 };
  const stand = ease(t, 400, 1700), vl = ease(t, 1700, 2600), lay = ease(t, 3100, 4300, E.out), hl = ease(t, 4300, 5200);
  const L1 = 7.8 * 58, th = 28, Pb = Q(2, -0.9), a = 90 * stand;
  const dir = [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)], nrm = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
  const c1 = [Pb[0] + (dir[0] * L1) / 2 + (nrm[0] * th) / 2, Pb[1] + (dir[1] * L1) / 2 + (nrm[1] * th) / 2];
  const L2 = 6 * 58, c2 = [Q(2.1, 4)[0] + 700 * (1 - lay), Q(2.1, 4)[1] + th / 2];
  const form = ease(t, T.form, T.form + 900), meet = ease(t, T.meet, T.meet + 900);
  const X = Q(2, 4);
  return (
    <g>
      {node}
      {P.Ruler(d, c1, L1, { rot: -a, th, op: ease(t, 0, 500) })}
      {lay > 0 && P.Ruler(d, c2, L2, { rot: 0, th, op: lay })}
      {d.line([Q(2, -0.9), Q(2, 6.9)], { color: "gold", w: 4.4, p: vl })}
      {d.line([Q(-0.9, 4), Q(5.1, 4)], { color: "teal", w: 4.4, p: hl })}
      {d.label([Q(2, 7)[0], Q(2, 7)[1] - 22], "*x* = 2", { size: 30, color: "gold", op: vl })}
      {d.label([Q(5.1, 4)[0] + 14, Q(5.1, 4)[1] - 30], "*y* = 4", { size: 30, color: "teal", anchor: "start", op: hl })}
      <g opacity={form}>
        {d.eq(770, 204, "*y* = *ax* + *b*", { size: 36, anchor: "middle" })}
        {d.eq(770, 250, "(*a* ≠ 0)", { size: 28, anchor: "middle", color: "soft" })}
        {cross(d, [900, 214], 40)}
        {d.word([770, 330], "세로 · 가로 직선은", { size: 24, color: "soft" })}
        {d.word([770, 366], "일차함수의 그래프가 아니에요", { size: 24, color: "soft" })}
      </g>
      <g opacity={meet}>
        {d.circle(X, 22, { color: "gold", w: 3 })}
        {d.dot(X, { r: 10, color: "gold" })}
        {d.label([X[0] + 52, X[1] - 34], "(2, 4)", { size: 32, color: "gold", anchor: "start" })}
      </g>
    </g>
  );
};
const rulerArt = { title: "곧게 세운 자, 눕힌 자", dur: 12600,
  caps: [[0, "자를 세우면 x = 2 — 세로 직선"], [3000, "자를 눕히면 y = 4 — 가로 직선"], [6000, "y = ax + b(a ≠ 0)로는 못 그리는 두 직선"], [9000, "둘이 만나는 점은 (2, 4)"]],
  draw: (t, d) => rulerDraw(t, d, false) };
const rulerMath = { title: "x = 2, y = 4 — 세로·가로 직선", dur: 9600,
  caps: [[0, "자를 세우면 x = 2"], [3000, "자를 눕히면 y = 4"], [6000, "둘이 만나는 점 (2, 4)"]],
  draw: (t, d) => rulerDraw(t, d, true) };

/* ══════════ 23 연립방정식과 그래프 — 두 실이 만나는 한 점 ══════════ */
const crossDraw = (t, d, math) => {
  const { P: Q, node } = d.axes({ o: [250, 550], u: 62, xr: [-1, 5.2], yr: [-1, 6.6], p: ease(t, 0, 1200), size: 22 });
  const T = math ? { l1: 400, l2: 2900, q: 1e9, x: 5700, chk: 8500 } : { l1: 400, l2: 1500, q: 3100, x: 6100, chk: 9100 };
  const a1 = Q(-0.9, 0.1), b1 = Q(5, 6), a2 = Q(-0.7, 5.7), b2 = Q(5.2, -0.2), X = Q(2, 3);
  const s1 = ease(t, T.l1, T.l1 + 1300), s2 = ease(t, T.l2, T.l2 + 1300);
  const g1 = ease(t, T.l1 + 1100, T.l1 + 2100), g2 = ease(t, T.l2 + 1100, T.l2 + 2100);
  const hit = ease(t, T.x, T.x + 900), chk = ease(t, T.chk, T.chk + 900);
  const pulse = fade(t, T.q, T.x + 300) * (0.75 + 0.25 * Math.sin(t / 180));
  return (
    <g>
      {node}
      {math ? <>
        {d.line([a1, b1], { color: "coral", w: 4, p: s1 })}
        {d.line([a2, b2], { color: "teal", w: 4, p: s2 })}
      </> : <>
        {strung(d, a1, b1, 70 * (1 - g1), { p: s1, color: "coral" })}
        {strung(d, a2, b2, 70 * (1 - g2), { p: s2, color: "teal" })}
        {[a1, b1].map((p, i) => <g key={`n1${i}`}>{P.Nail(d, p, 20, { op: ease(t, T.l1 - 300 + i * 900, T.l1 + 200 + i * 900) })}</g>)}
        {[a2, b2].map((p, i) => <g key={`n2${i}`}>{P.Nail(d, p, 20, { op: ease(t, T.l2 - 300 + i * 900, T.l2 + 200 + i * 900) })}</g>)}
      </>}
      {pulse > 0.01 && <g>{d.circle(X, 34, { color: "gold", w: 2.6, dash: "6 6", op: pulse })}{d.word([X[0] + 54, X[1] - 40], "?", { size: 48, color: "gold", op: pulse })}</g>}
      <g opacity={hit}>
        {d.line([X, [X[0], 550]], { color: "gold", w: 2.4, dash: "7 6" })}
        {d.line([X, [250, X[1]]], { color: "gold", w: 2.4, dash: "7 6" })}
        <circle cx={X[0]} cy={X[1]} r={26} fill={d.col("gold")} fillOpacity={0.25} />
        {d.dot(X, { r: 10, color: "gold" })}
        {d.label([X[0] + 38, X[1] + 4], "(2, 3)", { size: 30, color: "gold", anchor: "start" })}
      </g>
      {d.eq(660, 168, "*y* = *x* + 1", { size: 38, color: "coral", op: ease(t, T.l1, T.l1 + 800) })}
      {d.eq(660, 228, "*y* = −*x* + 5", { size: 38, color: "teal", op: ease(t, T.l2, T.l2 + 800) })}
      {brace(d, 632, 128, 244, { op: hit, color: "ink" })}
      {d.eq(660, 324, "→ (2, 3)", { size: 44, color: "gold", op: hit })}
      {math ? <g opacity={chk}>
        {d.eq(660, 410, "3 = 2 + 1", { size: 32 })}{check(d, [860, 398], 30)}
        {d.eq(660, 462, "3 = −2 + 5", { size: 32 })}{check(d, [880, 450], 30)}
        {d.word([780, 540], "교점이 연립방정식의 해", { size: 28, color: "gold" })}
      </g> : <g opacity={chk}>
        {d.word([780, 420], "두 식을 동시에 만족하는", { size: 28, color: "gold" })}
        {d.word([780, 462], "유일한 점", { size: 28, color: "gold" })}
      </g>}
    </g>
  );
};
const crossArt = { title: "두 실이 만나는 한 점", dur: 12600,
  caps: [[0, "직선 하나는 y = x + 1, 또 하나는 y = −x + 5"], [3000, "두 실이 함께 지나는 곳은?"], [6000, "단 한 점 (2, 3) — 그 교점이 연립방정식의 해"], [9000, "두 식을 동시에 만족하는 유일한 점"]],
  draw: (t, d) => crossDraw(t, d, false) };
const crossMath = { title: "두 직선의 교점 (2, 3)", dur: 11800,
  caps: [[0, "직선 y = x + 1"], [2800, "직선 y = −x + 5"], [5600, "함께 지나는 점은 (2, 3) 하나"], [8400, "교점이 연립방정식의 해"]],
  draw: (t, d) => crossDraw(t, d, true) };

export const SCENES = {
  "m2-1-01:u": { art: ouroArt, math: ouroMath },
  "m2-1-02:t": { art: tailArt, math: tailMath },
  "m2-1-03:f": { art: foldArt, math: foldMath },
  "m2-1-04:d": { art: monoArt, math: monoMath },
  "m2-1-05:b": { art: boxArt, math: boxMath },
  "m2-1-06:p": { art: deliverArt, math: deliverMath },
  "m2-1-07:g": { art: gateArt, math: gateMath },
  "m2-1-07:t": both(shiftScene, {}),
  "m2-1-07:k": both(scaleScene, {}),
  "m2-1-08:s": { art: seesawArt, math: seesawMath },
  "m2-1-09:c": { art: buyArt, math: buyMath },
  "m2-1-10:w": { art: shopArt, math: shopMath },
  "m2-1-11:p": { art: pairArt, math: pairMath },
  "m2-1-12:k": { art: keyArt, math: keyMath },
  "m2-1-13:x": { art: changeArt, math: changeMath },
  "m2-1-14:w": { art: pouchArt, math: pouchMath },
  "m2-1-15:m": { art: mixArt, math: mixMath },
  "m2-1-16:v": { art: vendArt, math: vendMath },
  "m2-1-17:n": { art: nailArt, math: nailMath },
  "m2-1-18:r": { art: rampArt, math: rampMath },
  "m2-1-19:n": { art: clueArt, math: clueMath },
  "m2-1-20:c": { art: candleArt, math: candleMath },
  "m2-1-21:l": { art: stepArt, math: stepMath },
  "m2-1-22:v": { art: rulerArt, math: rulerMath },
  "m2-1-23:x": { art: crossArt, math: crossMath },
};
