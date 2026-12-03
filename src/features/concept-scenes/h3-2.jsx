// ashrain.out — 고3-2(확률과 통계) 개념 장면(움직이는 그림) — 경우의 수 · 확률 · 통계
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형체는 예전 이미지 슬롯(public/slots.json — 둥근 식탁 · 아이 · 바구니와 과일 · 못과 공 · 주사위 · 꼬리표 · 극장 좌석 ·
// 동전 · 주머니 · 범종 · 전구 · 밧줄 · 깃발)을 따른다.
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { E, lerp, clamp } from "../display/core";
import * as P from "./props";
import { ease, lerp2, check, cross, tv, scene2, capList, polarS } from "./parts";

const rect = (x, y, w, h) => [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]];
const box = (d, c, w, h, s, o = {}) => <g opacity={o.op ?? 1}>{d.poly(rect(c[0], c[1], w, h), { fill: o.fill || (d.art ? "pig:lapis" : "sky"), fo: d.art ? undefined : (o.fo ?? 0.16), k: 0.45, color: o.color || "line", w: o.lw || 2.6 })}{s != null && d.eq(c[0], c[1] + (o.size || 34) * 0.34, s, { size: o.size || 34, anchor: "middle", color: o.tc || "ink" })}</g>;
const hr = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const C_ = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return Math.round(r); };
const flipCoin = (d, at, s, face, spin, math) => { const sx = Math.abs(Math.cos(spin)) * 0.9 + 0.1;
  return <g transform={`translate(${at[0]} ${at[1]}) scale(${sx} 1) translate(${-at[0]} ${-at[1]})`}>{math ? <>{d.circle(at, s / 2, { fill: face === "앞" ? "gold" : "sky", fo: 0.3, color: face === "앞" ? "gold" : "line", w: 2.6 })}{d.word(at, sx > 0.4 ? face : "", { size: s * 0.4, color: "ink" })}</> : P.Coin(d, at, s, { mark: sx > 0.4 ? face : "" })}</g>; };
const kidDot = (d, at, math, o = {}) => (math ? d.dot(at, { r: o.r || 10, color: o.color || "teal" }) : P.Kid(d, [at[0], at[1] + (o.s || 46) * 0.5], o.s || 46, { color: o.pig || "pig:lapis" }));

/* ══════════ 01 원순열 — 원탁에 앉히기 ══════════ */
const NAMES = ["A", "B", "C", "D"], NCOL = ["pig:red", "pig:lapis", "pig:verdi", "pig:yellow"], MCOL = ["coral", "teal", "lilac", "gold"];
const mini = (d, c, order, r = 34, o = {}) => <g opacity={o.op ?? 1}>{d.circle(c, r, { color: "line", w: 2, fill: d.art ? "pig:wood" : "sky", fo: d.art ? undefined : 0.1, k: 0.3 })}
  {order.map((n, i) => { const p = polarS(c, r + 16, 90 - i * 90); return <g key={i}>{d.label(p, n, { size: 18, color: n === "A" && o.fixA ? "gold" : "ink" })}</g>; })}</g>;
const roundDraw = (math) => (t, d, A) => {
  const Cc = [300, 350], R = 120, rot = 90 * ease(t, A(1), A(1) + 1400), same = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900), fix = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900);
  const perms = ["BCD", "BDC", "CBD", "CDB", "DBC", "DCB"];
  return <g>
    {math ? d.circle(Cc, R, { color: "line", w: 3, fill: "sky", fo: 0.12 }) : <g>{d.circle(Cc, R, { fill: "pig:wood", color: "line", w: 3 })}{d.circle(Cc, R * 0.82, { color: "pig:ochre", w: 2, op: 0.6 })}</g>}
    {NAMES.map((n, i) => { const a = 90 - i * 90 - rot, p = polarS(Cc, R + 70, a);
      return <g key={n}>{math ? <>{d.circle(p, 26, { fill: MCOL[i], fo: 0.25, color: MCOL[i], w: 2.6 })}{d.label(p, n, { size: 26 })}</> : <>{P.Kid(d, [p[0], p[1] + 40], 80, { color: NCOL[i] })}{d.label([p[0], p[1] - 52], n, { size: 24, color: "gold" })}</>}
        {n === "A" && fix > 0 && <circle cx={p[0]} cy={p[1] - (math ? 0 : 10)} r={math ? 36 : 50} fill="none" stroke={d.col("gold")} strokeWidth={3} opacity={fix} />}</g>; })}
    {d.word([300, 90], "돌아앉아도 이웃 순서는 그대로", { size: 24, color: "soft", op: ease(t, A(1) + 800, A(1) + 1400) * (1 - same) })}
    <g opacity={same * (1 - fix)}>{[["ABCD", 0], ["DABC", 1], ["CDAB", 2], ["BCDA", 3]].map(([s, i]) => <g key={s}>{mini(d, [620 + (i % 2) * 190, 200 + Math.floor(i / 2) * 170], s.split(""))}{i < 3 && d.label([620 + (i % 2) * 190 + 95, 200 + Math.floor(i / 2) * 170], i % 2 ? "" : "=", { size: 30, color: "gold" })}</g>)}
      {d.word([715, 470], "회전한 네 배치 = 한 가지", { size: 24, color: "gold" })}</g>
    <g opacity={fix}>{perms.map((p, i) => <g key={p}>{mini(d, [600 + (i % 3) * 120, 180 + Math.floor(i / 3) * 140], ["A", ...p.split("")], 30, { fixA: true })}</g>)}
      {d.plate(560, 420, 360, 110)}{d.eq(740, 476, "{4!/4} = (4 − 1)! = 6", { size: 32, anchor: "middle", color: "gold" })}{d.word([740, 512], "한 명 고정, 나머지 3!", { size: 20, color: "soft" })}</g>
  </g>;
};

/* ══════════ 02 중복조합 — 같은 과일을 여러 번 골라도 ══════════ */
const PICK = [0, 0, 1, 1, 2];
const repCombDraw = (math) => (t, d, A) => {
  const F = [P.Apple, P.Orange, P.Pear], FX = [180, 340, 500];
  const pickT = (i) => 500 + i * (math ? 420 : 900), strip = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900);
  const cnt = ease(t, A(2) + (math ? 0 : 900), A(2) + (math ? 800 : 1700)), fm = ease(t, A(3), A(3) + 900), choose = ease(t, A(math ? 2 : 3) + (math ? 1000 : 0), A(math ? 2 : 3) + (math ? 1800 : 800));
  const slots = ["○", "○", "|", "○", "○", "|", "○"], SX = (i) => 250 + i * 70, SY = 470;
  return <g>
    {d.word([340, 70], "세 종류에서 다섯 개 — 같은 종류를 여러 번", { size: 24, color: "soft", op: ease(t, 200, 800) })}
    {!math && FX.map((x, i) => <g key={i}>{F[i](d, [x, 150], 56)}{F[i](d, [x + 26, 166], 50)}</g>)}
    {!math && P.Basket(d, [780, 340], 220)}
    {PICK.map((f, i) => { const k = ease(t, pickT(i), pickT(i) + 600); if (k <= 0) return null; const to = math ? [620 + i * 60, 262] : [720 + (i % 3) * 50, 302 - Math.floor(i / 3) * 34];
      return <g key={i}>{math ? <>{d.circle(lerp2([FX[f], 150], to, k), 22, { fill: ["coral", "gold", "teal"][f], fo: 0.35, color: ["coral", "gold", "teal"][f], w: 2 })}{d.label(lerp2([FX[f], 150], to, k), "사오배"[f], { size: 18 })}</>
        : F[f](d, lerp2([FX[f], 150], to, k), 50)}</g>; })}
    {math && ["사과", "오렌지", "배"].map((s, i) => <g key={s}>{d.circle([FX[i], 150], 26, { fill: ["coral", "gold", "teal"][i], fo: 0.25, color: ["coral", "gold", "teal"][i], w: 2 })}{d.word([FX[i], 200], s, { size: 20, color: "soft" })}</g>)}
    <g opacity={ease(t, pickT(4) + 600, pickT(4) + 1100) * (1 - strip * 0.3)}>{d.eq(math ? 740 : 780, math ? 322 : 392, "사과 2 · 오렌지 2 · 배 1", { size: 22, anchor: "middle", color: "ink" })}</g>
    <g opacity={strip}>{slots.map((s, i) => <g key={i}>{s === "|" ? d.line([[SX(i), SY - 34], [SX(i), SY + 34]], { color: "coral", w: 5 }) : d.circle([SX(i), SY], 22, { color: "teal", w: 3.4 })}</g>)}
      {[[0, 1, "사과"], [3, 4, "오렌지"], [6, 6, "배"]].map(([a, b, s]) => <g key={s}>{d.word([(SX(a) + SX(b)) / 2, SY + 66], s, { size: 20, color: "soft" })}</g>)}</g>
    <g opacity={cnt}>{d.eq(480, 590, "○ 5개 + | 2개 — 7자리", { size: 26, anchor: "middle", color: "ink" })}</g>
    <g opacity={choose * (1 - fm)}>{d.word([480, 380], "7자리 중 | 가 설 2자리 고르기", { size: 22, color: "gold" })}</g>
    <g opacity={fm}>{d.plate(580, 110, 360, 96)}{d.eq(760, 170, "₃H₅ = ₇C₅ = 21", { size: 34, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 03 이항정리 — 못 사이로 떨어지는 공 ══════════ */
const PATHS = ["LLR", "RLR", "LRL", "RRL", "LLL", "RLL", "LRR", "RRR", "LRL", "RLR"];
const galtonDraw = (math) => (t, d, A) => {
  const nx = (i, k) => 300 + (k - i / 2) * 100, ny = (i) => 170 + i * 90, binY = 500, BIN = (k) => 300 + (k - 1.5) * 100;
  const cntOn = ease(t, A(1), A(1) + 900), pas = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 900), nums = ease(t, A(2), A(2) + 800);
  const bins = [0, 0, 0, 0], balls = [];
  PATHS.forEach((pth, b) => { const t0 = 300 + b * 480, u = (t - t0) / 1300; if (u < 0) return;
    let k = 0; const pts = [[300, 110]]; for (let i = 0; i < 3; i++) { pts.push([nx(i, k), ny(i) - 22]); if (pth[i] === "R") k++; } pts.push([BIN(k), binY - 16 - bins[k] * 26]);
    if (u >= 1) { bins[k]++; balls.push(<g key={b}>{math ? d.dot(pts[4], { r: 11, color: "coral" }) : P.Ball(d, pts[4], 24, { color: "pig:red" })}</g>); return; }
    const seg = Math.min(3, Math.floor(u * 4)), f = u * 4 - seg, p = lerp2(pts[seg], pts[seg + 1], f);
    balls.push(<g key={b}>{math ? d.dot([p[0], p[1] - 14 * Math.sin(Math.PI * f)], { r: 11, color: "coral" }) : P.Ball(d, [p[0], p[1] - 14 * Math.sin(Math.PI * f)], 24, { color: "pig:red" })}</g>); });
  const counts = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]];
  return <g>
    {[0, 1, 2].map((i) => Array.from({ length: i + 1 }, (_, k) => <g key={`${i}${k}`}>{math ? d.dot([nx(i, k), ny(i)], { r: 7, color: "line" }) : P.Nail(d, [nx(i, k), ny(i)], 20)}</g>))}
    {[0, 1, 2, 3, 4].map((k) => <g key={k}>{d.line([[BIN(k - 0.5), binY - 110], [BIN(k - 0.5), binY]], { color: "line", w: 2.4 })}</g>)}
    {d.line([[BIN(-0.5), binY], [BIN(3.5), binY]], { color: "line", w: 3 })}
    {balls}
    <g opacity={cntOn}>{counts.map((row, i) => row.map((v, k) => <g key={`${i}${k}`}>{d.label(i < 3 ? [nx(i, k) + 30, ny(i) - 22] : [BIN(k), binY + 34], `${v}`, { size: i < 3 ? 20 : 28, color: i < 3 ? "soft" : "gold" })}</g>))}</g>
    {d.word([300, 590], "왼쪽 아니면 오른쪽 — 길의 수 = 조합", { size: 22, color: "soft", op: ease(t, 600, 1200) * (1 - nums) })}
    <g opacity={nums}>{[0, 1, 2, 3].map((k) => <g key={k}>{d.eq(BIN(k), 590, `₃C${"₀₁₂₃"[k]}`, { size: 24, anchor: "middle", color: "ink" })}</g>)}</g>
    <g opacity={pas}>{[0, 1, 2, 3, 4].map((r) => Array.from({ length: r + 1 }, (_, k) => <g key={`${r}${k}`}>{d.label([760 + (k - r / 2) * 64, 150 + r * 66], `${C_(r, k)}`, { size: 26, color: r === 3 ? "gold" : "ink" })}</g>))}
      {d.word([760, 100], "파스칼 삼각형", { size: 24, color: "gold" })}
      {d.eq(760, 520, "(*a* + *b*)^{3} = *a*^{3} + 3*a*^{2}*b* + 3*ab*^{2} + *b*^{3}", { size: 22, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 04 확률의 뜻 — 여섯 면 중 짝수 면 ══════════ */
const PIP = { 1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.25, 0.22], [0.75, 0.22], [0.25, 0.5], [0.75, 0.5], [0.25, 0.78], [0.75, 0.78]] };
const face = (d, c, s, n, hi, o = {}) => <g opacity={o.op ?? 1}>{d.poly(rect(c[0], c[1], s, s), { fill: hi ? (d.art ? "pig:yellow" : "gold") : d.art ? "pig:paper" : "sky", fo: d.art ? undefined : hi ? 0.35 : 0.14, k: 0.8, color: hi ? "gold" : "line", w: hi ? 3.4 : 2.4 })}
  {PIP[n].map(([u, v], i) => <circle key={i} cx={c[0] - s / 2 + u * s} cy={c[1] - s / 2 + v * s} r={s * 0.08} fill={d.col(d.art ? "pig:dark" : "ink")} />)}</g>;
const diceDraw = (math) => (t, d, A) => {
  const roll = ease(t, 200, 2200), even = ease(t, A(1), A(1) + 700), fr = ease(t, A(2), A(2) + 800), fin = ease(t, A(math ? 2 : 3) + (math ? 900 : 0), A(math ? 2 : 3) + (math ? 1700 : 900));
  const dx = lerp(-80, 480, roll), dy = 250 - Math.abs(Math.sin(roll * Math.PI * 3)) * 90 * (1 - roll), pips = [1, 3, 1, 3][Math.floor(roll * 4) % 4];
  return <g>
    {roll < 1 && (math ? face(d, [dx, dy - 40], 80, Math.floor(roll * 6) % 6 + 1, false) : P.Cube(d, [dx, dy], 80, { pips }))}
    {[1, 2, 3, 4, 5, 6].map((n, i) => <g key={n} opacity={ease(t, 1500 + i * 150, 1900 + i * 150)}>{face(d, [140 + i * 136, 400], 100, n, n % 2 === 0 && even > 0)}
      {d.label([140 + i * 136, 478], `${n}`, { size: 22, color: n % 2 === 0 && even > 0 ? "gold" : "soft" })}</g>)}
    {d.word([480, 120], "짝수 면은 셋", { size: 28, color: "gold", op: even * (1 - fr) })}
    <g opacity={fr}>{d.eq(480, 160, "{3/6} = {1/2}", { size: 52, anchor: "middle", color: "gold" })}</g>
    <g opacity={fin}>{d.plate(180, 520, 600, 96)}{d.eq(480, 578, "확률 = {해당 경우의 수/전체 경우의 수}", { size: 28, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 05 확률의 덧셈정리 — 겹친 자리는 한 번만 ══════════ */
const VENN = [[180, 250, "A"], [200, 360, "A"], [250, 300, "A"], [190, 450, "A"], [320, 260, "AB"], [330, 380, "AB"], [440, 240, "B"], [460, 340, "B"], [430, 440, "B"], [120, 160, "O"], [520, 170, "O"], [520, 480, "O"]];
const vennDraw = (math) => (t, d, A) => {
  const tagA = ease(t, A(1), A(1) + 700), tagB = ease(t, A(1) + 700, A(1) + 1400), sub = ease(t, A(2), A(2) + 800), cmp = ease(t, A(3), A(3) + 900);
  const CA = [250, 320], CB = [400, 320];
  return <g>
    {d.poly([[70, 530], [580, 530], [580, 110], [70, 110]], { fill: d.art ? "pig:dark" : "sky", fo: d.art ? undefined : 0.06, k: 0.3, color: "line", w: 2.4 })}
    <g opacity={cmp}><path d={`M70 110H580V530H70Z M${CA[0] + 150} ${CA[1]}A150 150 0 1 0 ${CA[0] - 150} ${CA[1]}A150 150 0 1 0 ${CA[0] + 150} ${CA[1]}Z M${CB[0] + 140} ${CB[1]}A140 140 0 1 0 ${CB[0] - 140} ${CB[1]}A140 140 0 1 0 ${CB[0] + 140} ${CB[1]}Z`} fill={d.col("coral")} fillOpacity={0.16} fillRule="evenodd" /></g>
    {d.circle(CA, 150, { color: "teal", w: 3.4, fill: "teal", fo: 0.08 })}{d.circle(CB, 140, { color: "coral", w: 3.4, fill: "coral", fo: 0.08 })}
    {d.label([CA[0] - 110, 150], "A", { size: 30, color: "teal" })}{d.label([CB[0] + 110, 150], "B", { size: 30, color: "coral" })}
    {VENN.map(([x, y, g], i) => <g key={i}>{kidDot(d, [x, y], math, { pig: g === "O" ? "pig:metal" : g === "AB" ? "pig:yellow" : g === "A" ? "pig:verdi" : "pig:red", color: g === "O" ? "soft" : g === "AB" ? "gold" : g === "A" ? "teal" : "coral" })}
      {(g === "A" || g === "AB") && <g opacity={tagA * (g === "AB" ? 1 : 1)}>{P.Tag(d, [x + 34, y - 30], 34, { label: "1", color: "pig:verdi" })}</g>}
      {(g === "B" || g === "AB") && <g opacity={tagB * (g === "AB" ? 1 - sub : 1)}>{P.Tag(d, [x + 34, y - 6], 34, { label: "1", color: "pig:red" })}</g>}
      {g === "AB" && <g opacity={tagB * (1 - sub)}>{d.word([x, y + 46], "두 번!", { size: 18, color: "gold" })}</g>}</g>)}
    {d.eq(760, 150, "*P*(*A* ∪ *B*)", { size: 34, anchor: "middle", color: "ink", op: ease(t, 200, 800) })}
    <g opacity={tagB}>{d.eq(760, 230, "{6/12} + {5/12}", { size: 30, anchor: "middle", color: "ink" })}{d.word([760, 276], "겹친 2명이 두 번 세어져요", { size: 20, color: "gold", op: 1 - sub })}</g>
    <g opacity={sub}>{d.eq(760, 320, "− {2/12} = {9/12}", { size: 30, anchor: "middle", color: "gold" })}{d.eq(760, 380, "*P*(*A*) + *P*(*B*) − *P*(*A*∩*B*)", { size: 22, anchor: "middle", color: "soft" })}</g>
    <g opacity={cmp}>{d.plate(600, 420, 340, 120)}{d.word([770, 458], "적어도 하나 = 1 − 바깥", { size: 22, color: "coral" })}{d.eq(770, 510, "1 − {3/12} = {9/12}", { size: 30, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 06 조건부확률 — 조건이 붙으면 좌석이 줄어든다 ══════════ */
const condDraw = (math) => (t, d, A) => {
  const cx = (j) => 110 + j * 72, cy = (i) => 190 + i * 88;
  const STARS = ["00", "03", "11", "12", "21", "23", "30", "05", "24", "33"];
  const boy = (i, j) => (i < 3 && j < 4) || (i === 3 && j < 2), star = (i, j) => STARS.includes(`${i}${j}`);
  const know = ease(t, A(1), A(1) + 800), shrink = ease(t, A(2), A(2) + 900), ratio = ease(t, A(3), A(3) + 900);
  const cells = []; let nb = 0, ns = 0, nbs = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const b = boy(i, j), st = star(i, j); if (b) nb++; if (st) ns++; if (b && st) nbs++;
    const dim = b ? 1 : 1 - 0.75 * know;
    cells.push(<g key={`${i}${j}`} opacity={dim}>{math ? d.poly(rect(cx(j), cy(i), 58, 70), { fill: b ? "sky" : "coral", fo: b ? 0.3 : 0.2, color: "line", w: 1.6 }) : P.Seat(d, [cx(j), cy(i) + 34], 70, { color: b ? "pig:lapis" : "pig:red" })}
      {st && d.label([cx(j), cy(i) - (math ? 0 : 6)], "★", { size: 26, color: "gold" })}</g>); }
  const region = [[cx(0) - 36, cy(0) - 44], [cx(3) + 36, cy(0) - 44], [cx(3) + 36, cy(2) + 44], [cx(1) + 36, cy(2) + 44], [cx(1) + 36, cy(3) + 44], [cx(0) - 36, cy(3) + 44]];
  return <g>
    {cells}
    <g opacity={shrink}>{d.line(region, { closed: true, color: "gold", w: 4 })}</g>
    {d.word([290, 120], "★ 동아리 · 파랑 남학생 · 빨강 여학생", { size: 20, color: "soft" })}
    {d.eq(770, 150, `전체 ${24}명 → 한 명`, { size: 26, anchor: "middle", color: "ink", op: ease(t, 200, 800) })}
    {d.word([770, 210], "남학생인 걸 알았을 때", { size: 24, color: "teal", op: know })}
    <g opacity={shrink}>{d.eq(770, 290, `분모 24 → ${nb}`, { size: 32, anchor: "middle", color: "gold" })}</g>
    <g opacity={ratio}>{d.plate(590, 360, 350, 170)}{d.eq(765, 420, `*P*(★ | 남) = {${nbs}/${nb}}`, { size: 32, anchor: "middle", color: "gold" })}
      {d.eq(765, 490, "= {*P*(★ ∩ 남)/*P*(남)}", { size: 26, anchor: "middle", color: "ink" })}</g>
    {d.word([290, 600], `★ 전체 ${ns}명 중 남학생 ${nbs}명`, { size: 20, color: "soft", op: ratio })}
  </g>;
};

/* ══════════ 07 사건의 독립 — 첫 동전은 둘째 동전을 모른다 ══════════ */
const indepDraw = (math) => (t, d, A) => {
  const f1 = ease(t, 200, 1400), f2 = ease(t, 1100, 2400), tree = ease(t, A(math ? 0 : 1), A(math ? 0 : 1) + 1000), prod = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 900);
  const many = ease(t, A(math ? 2 : 3), A(math ? 2 : 3) + 800), fm = ease(t, A(3) + (math ? 0 : 900), A(3) + (math ? 900 : 1800));
  const R0 = [430, 330], L1 = [[600, 220], [600, 440]], L2 = [[790, 170], [790, 270], [790, 390], [790, 490]], leaf = ["앞앞", "앞뒤", "뒤앞", "뒤뒤"];
  return <g opacity={1}>
    <g opacity={1 - many}>{flipCoin(d, [150, 200], 90, "앞", f1 < 1 ? f1 * 14 : 0, math)}{flipCoin(d, [290, 200], 90, "뒤", f2 < 1 ? f2 * 14 : 0, math)}
      {d.word([220, 290], "첫 결과는 둘째를 몰라요", { size: 22, color: "soft", op: ease(t, 1500, 2100) })}</g>
    <g opacity={tree * (1 - many)}>
      {L1.map((p, i) => <g key={i}>{d.line([R0, p], { color: "line", w: 2.4 })}{d.label(lerp2(R0, p, 0.5), "{1/2}".replace(/[{}]/g, ""), { size: 18, color: "soft" })}{d.label([p[0], p[1] - 26], i ? "뒤" : "앞", { size: 22, color: "ink" })}</g>)}
      {L2.map((p, i) => <g key={i}>{d.line([L1[Math.floor(i / 2)], p], { color: "line", w: 2.4 })}{d.label(lerp2(L1[Math.floor(i / 2)], p, 0.5), "1/2", { size: 18, color: "teal" })}
        {d.eq(p[0] + 18, p[1] + 8, `${leaf[i]}`, { size: 22, anchor: "start", color: "ink" })}<g opacity={prod}>{d.eq(p[0] + 90, p[1] + 8, "{1/4}", { size: 22, anchor: "start", color: "gold" })}</g></g>)}
      {d.dot(R0, { r: 8, color: "line" })}</g>
    <g opacity={prod * (1 - many)}>{d.eq(300, 470, "{1/2} × {1/2} = {1/4}", { size: 36, anchor: "middle", color: "gold" })}{d.word([300, 520], "'그리고'는 그냥 곱", { size: 22, color: "soft" })}</g>
    <g opacity={many}>{["앞앞뒤", "앞뒤앞", "뒤앞앞"].map((s, i) => <g key={s}>{s.split("").map((c, j) => <g key={j}>{flipCoin(d, [180 + j * 70, 180 + i * 90], 56, c, 0, math)}</g>)}{d.eq(420, 192 + i * 90, "{1/8}", { size: 24, anchor: "middle", color: "gold" })}</g>)}
      {d.word([280, 470], "3번 중 앞면 2번 — 3가지", { size: 24, color: "ink" })}</g>
    <g opacity={fm}>{d.plate(500, 420, 430, 150)}{d.eq(715, 480, "₃C₂ ({1/2})^{2}({1/2})^{1} = {3/8}", { size: 28, anchor: "middle", color: "gold" })}{d.eq(715, 540, "*n*C*r* · *p*^{*r*} · *q*^{*n*−*r*}", { size: 26, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 08 확률변수와 확률분포 — 결과에 꼬리표로 수를 달기 ══════════ */
const OUT = [["앞", "앞", 2], ["앞", "뒤", 1], ["뒤", "앞", 1], ["뒤", "뒤", 0]];
const rvDraw = (math) => (t, d, A) => {
  const tags = (i) => ease(t, A(1) + i * 350, A(1) + i * 350 + 500), xOn = ease(t, A(2), A(2) + 800), dist = ease(t, A(3), A(3) + 1000);
  return <g>
    {OUT.map(([a, b, x], i) => <g key={i} opacity={ease(t, 200 + i * 250, 600 + i * 250)}>
      {flipCoin(d, [120, 150 + i * 110], 64, a, 0, math)}{flipCoin(d, [200, 150 + i * 110], 64, b, 0, math)}
      <g opacity={tags(i)}>{d.line([[236, 150 + i * 110], [300, 150 + i * 110]], { color: "line", w: 1.6 })}{P.Tag(d, [334, 150 + i * 110], 64, { label: `${x}`, color: "pig:yellow" })}</g></g>)}
    {d.word([200, 90], "동전 두 개의 결과", { size: 22, color: "soft", op: ease(t, 200, 800) })}
    {d.word([420, 600], "앞면의 개수 → 꼬리표", { size: 22, color: "soft", op: tags(0) * (1 - xOn) })}
    <g opacity={xOn}>{d.eq(200, 600, "확률변수 *X* — 결과를 수로 번역", { size: 24, anchor: "middle", color: "gold" })}</g>
    <g opacity={dist}>
      {d.plate(470, 90, 450, 150)}
      {[["*X*", "0", "1", "2"], ["*P*", "{1/4}", "{2/4}", "{1/4}"]].map((row, r) => row.map((s, c) => <g key={`${r}${c}`}>{d.eq(530 + c * 110, 150 + r * 60, s, { size: 28, anchor: "middle", color: c === 0 ? "soft" : r ? "gold" : "ink" })}</g>))}
      {d.line([[580, 116], [580, 226]], { color: "soft", w: 1.6 })}
      {[0, 1, 2].map((x) => { const p = [1, 2, 1][x] / 4, h = p * 420; return <g key={x}>{d.poly(rect(600 + x * 120, 560 - h / 2, 70, h), { fill: math ? "gold" : "pig:yellow", fo: math ? 0.35 : undefined, k: 0.55, color: "line", w: 2 })}{d.label([600 + x * 120, 586], `${x}`, { size: 22, color: "ink" })}</g>; })}
      {d.word([720, 290], "확률분포", { size: 24, color: "gold" })}</g>
  </g>;
};

/* ══════════ 09 기댓값 — 주머니에서 평균적으로 얼마 ══════════ */
const VAL = [[100, 6], [500, 3], [1000, 1]];
const expectDraw = (math) => (t, d, A) => {
  const pr = ease(t, A(1), A(1) + 900), mul = ease(t, A(2), A(2) + 1000), fm = ease(t, A(3), A(3) + 900);
  const coins = []; let n = 0;
  VAL.forEach(([v, c], k) => { for (let i = 0; i < c; i++, n++) { const x = 150 + (n % 5) * 44, y = 400 - Math.floor(n / 5) * 46; coins.push(<g key={n}>{math ? <>{d.circle([x, y], 20, { fill: ["sky", "gold", "coral"][k], fo: 0.35, color: "line", w: 2 })}{d.label([x, y], `${v}`, { size: 12 })}</> : P.Coin(d, [x, y], 40, { mark: `${v}` })}</g>); } });
  return <g>
    {!math && P.Pouch(d, [240, 520], 300, { color: "pig:red", open: 1 })}
    {math && d.poly([[110, 470], [370, 470], [370, 300], [110, 300]], { fill: "sky", fo: 0.08, color: "line", w: 2.4 })}
    {coins}
    {d.word([240, 110], "하나 뽑으면 얼마를 받을까?", { size: 24, color: "soft", op: ease(t, 200, 800) })}
    {VAL.map(([v, c], k) => <g key={v} opacity={pr}>
      {d.eq(560, 170 + k * 90, `${v}원`, { size: 30, anchor: "end", color: "ink" })}
      {d.line([[580, 160 + k * 90], [580 + c * 32, 160 + k * 90]], { color: math ? "teal" : "pig:verdi", w: 22 })}
      {d.eq(580 + c * 32 + 16, 170 + k * 90, `{${c}/10}`, { size: 24, anchor: "start", color: "teal" })}
      <g opacity={mul}>{d.eq(900, 170 + k * 90, `${(v * c) / 10}`, { size: 28, anchor: "end", color: "gold" })}</g></g>)}
    <g opacity={mul}>{d.line([[700, 420], [910, 420]], { color: "gold", w: 2.4 })}{d.eq(900, 462, "310", { size: 34, anchor: "end", color: "gold" })}{d.word([760, 500], "값 × 확률을 모두 더하면", { size: 20, color: "soft" })}</g>
    <g opacity={fm}>{d.plate(420, 530, 500, 90)}{d.eq(670, 588, "*E*(*X*) = ∑ *x* · *p* = 310원", { size: 30, anchor: "middle", color: "gold" })}</g>
  </g>;
};

/* ══════════ 10 이항분포 — 동전 n개, 앞면은 몇 개 ══════════ */
const binomDraw = (math) => (t, d, A) => {
  const toss = Math.floor(t / 420), still = t > (math ? A(1) : A(2)), bars = ease(t, A(1), A(1) + 1600), lab = ease(t, A(math ? 2 : 2), A(math ? 2 : 2) + 800), fm = ease(t, A(math ? 2 : 3) + (math ? 900 : 0), A(math ? 2 : 3) + (math ? 1700 : 900));
  const faces = [0, 1, 2, 3, 4].map((i) => (still ? (i < 3 ? "앞" : "뒤") : hr(i, toss) < 0.5 ? "앞" : "뒤")), heads = faces.filter((f) => f === "앞").length;
  const H = [1, 5, 10, 10, 5, 1], X = (k) => 420 + k * 86, base = 520;
  return <g>
    {faces.map((f, i) => <g key={i}>{flipCoin(d, [110 + (i % 3) * 90, 180 + Math.floor(i / 3) * 100], 70, f, still ? 0 : ((t % 420) / 420) * 3.14, math)}</g>)}
    {d.word([200, 400], `앞면 ${heads}개`, { size: 26, color: "gold" })}
    {d.line([[380, base], [930, base]], { color: "line", w: 2.4 })}
    {H.map((h, k) => { const hh = h * 30 * bars; return <g key={k}>{d.poly(rect(X(k), base - hh / 2, 60, Math.max(1, hh)), { fill: k === heads && !still ? "coral" : math ? "gold" : "pig:yellow", fo: math ? 0.35 : undefined, k: 0.55, color: "line", w: 2 })}
      {d.label([X(k), base + 26], `${k}`, { size: 22, color: "ink" })}<g opacity={bars}>{d.label([X(k), base - hh - 18], `${h}`, { size: 20, color: "soft" })}</g></g>; })}
    {d.word([680, 590], "앞면 개수 (÷ 32)", { size: 20, color: "soft", op: bars })}
    <g opacity={lab}>{d.eq(680, 120, "*X* ~ *B*(5, {1/2})", { size: 34, anchor: "middle", color: "gold" })}{d.word([680, 170], "같은 시행 n번 — 성공 횟수의 분포", { size: 20, color: "soft" })}</g>
    <g opacity={fm}>{d.plate(60, 450, 300, 130)}{d.eq(210, 500, "*E* = *np* = {5/2}", { size: 26, anchor: "middle", color: "gold" })}{d.eq(210, 556, "*V* = *npq* = {5/4}", { size: 26, anchor: "middle", color: "ink" })}</g>
  </g>;
};

/* ══════════ 11 정규분포 — 종 모양 ══════════ */
const NB = [0, 0, 1, 3, 6, 7, 6, 3, 1, 0, 0];
const BALLS = (() => { const out = []; for (let j = 0; j < 7; j++) for (let k = 0; k < 11; k++) if (NB[k] > j) out.push([k, j]); return out; })();
const normalDraw = (math) => (t, d, A) => {
  const base = 500, X0 = 480, cw = 52, sp = 82, Hpk = 170, phi = (u) => Math.exp(-(u * u) / 2);
  const curve = ease(t, A(1), A(1) + 900), nm = ease(t, A(2), A(2) + 800), z = ease(t, A(3), A(3) + 1000), step = (A(1) - 300) / BALLS.length;
  const cpts = Array.from({ length: 81 }, (_, i) => { const u = -4 + (8 * i) / 80; return [X0 + u * sp, base - Hpk * phi(u)]; });
  return <g>
    {d.line([[80, base], [880, base]], { color: "line", w: 2.4 })}
    <g opacity={1 - 0.6 * curve}>{BALLS.map(([k, j], i) => { const a = ease(t, 300 + i * step, 300 + i * step + 260, E.drop); if (a <= 0) return null; const c = [X0 + (k - 5) * cw, base - 12 - j * 22 - (1 - a) * 60];
      return <g key={i}>{math ? d.dot(c, { r: 9, color: "teal" }) : P.Ball(d, c, 20, { color: "pig:lapis" })}</g>; })}</g>
    <g opacity={curve}>{!math && <g>{d.fillShape([[cpts[0][0], base], ...cpts, [cpts[80][0], base]], { color: "pig:ochre", k: 0.3 })}{d.circle([X0, base - Hpk - 20], 14, { color: "pig:ochre", w: 5 })}{d.line([[cpts[10][0], base], [cpts[70][0], base]], { color: "pig:ochre", w: 8 })}</g>}
      {d.curve(cpts, { color: math ? "coral" : "pig:ochre", w: math ? 4 : 6 })}</g>
    <g opacity={nm}>{d.line([[X0, base], [X0, base - Hpk]], { color: "gold", w: 2.4, dash: "6 6" })}
      {[-1, 1].map((sg) => <g key={sg}>{d.line([[X0 + sg * sp, base], [X0 + sg * sp, base - Hpk * phi(1)]], { color: "teal", w: 2, dash: "5 6" })}</g>)}
      <g opacity={1 - z}>{d.eq(X0, base + 34, "*m*", { size: 26, anchor: "middle", color: "gold" })}{d.eq(X0 - sp, base + 34, "*m* − σ", { size: 22, anchor: "middle", color: "teal" })}{d.eq(X0 + sp, base + 34, "*m* + σ", { size: 22, anchor: "middle", color: "teal" })}
        {d.eq(770, 130, "*N*(*m*, σ^{2})", { size: 36, anchor: "middle", color: "gold" })}</g></g>
    <g opacity={z}>{[-2, -1, 0, 1, 2].map((k) => <g key={k}>{d.label([X0 + k * sp, base + 30], `${k}`.replace("-", "−"), { size: 22, color: "gold" })}</g>)}
      {d.eq(770, 130, "*Z* = {*X* − *m*/σ}", { size: 34, anchor: "middle", color: "gold" })}{d.eq(770, 184, "*N*(0, 1) — 표 하나로", { size: 24, anchor: "middle", color: "ink" })}</g>
    {d.word([240, 110], "자료를 쌓아 보면", { size: 24, color: "soft", op: ease(t, 200, 800) * (1 - nm) })}
    {d.word([240, 150], "가운데가 볼록한 종 모양", { size: 24, color: "gold", op: curve * (1 - nm) })}
  </g>;
};

/* ══════════ 12 모집단과 표본 — 전부 켤 수는 없다 ══════════ */
const bulb = (d, c, s, lit, o = {}) => <g opacity={o.op ?? 1}>
  {lit > 0 && <circle cx={c[0]} cy={c[1] - s * 0.15} r={s * 0.75} fill={d.col("gold")} fillOpacity={0.22 * lit} />}
  {d.circle([c[0], c[1] - s * 0.15], s * 0.36, { fill: lit > 0.5 ? (d.art ? "pig:yellow" : "gold") : d.art ? "pig:white" : "sky", fo: d.art ? undefined : 0.4, k: 0.7, color: "line", w: 1.8 })}
  {d.poly(rect(c[0], c[1] + s * 0.3, s * 0.32, s * 0.24), { fill: d.art ? "pig:metal" : "soft", fo: d.art ? undefined : 0.4, color: "line", w: 1.6 })}</g>;
const LIFE = [980, 1020, 1100, 950, 1050], SAMPLE = [3, 11, 18, 26, 33];
const sampleDraw = (math) => (t, d, A) => {
  const pick = ease(t, A(1), A(1) + 1200), guess = ease(t, A(math ? 2 : 2), A(math ? 2 : 2) + 800), again = ease(t, A(math ? 2 : 3) + (math ? 1200 : 0), A(math ? 2 : 3) + (math ? 2000 : 900));
  const gx = (i) => 80 + (i % 8) * 50, gy = (i) => 150 + Math.floor(i / 8) * 64, bench = (k) => [560 + k * 76, 250];
  const means = [1020, 995, 1040];
  return <g>
    {d.word([255, 100], "모집단 — 전구 40개", { size: 22, color: "soft" })}
    {Array.from({ length: 40 }, (_, i) => { const k = SAMPLE.indexOf(i); if (k >= 0 && pick > 0) return null; return <g key={i}>{bulb(d, [gx(i), gy(i)], 40, 0, { op: 1 - 0.4 * pick })}</g>; })}
    {SAMPLE.map((i, k) => { const p = lerp2([gx(i), gy(i)], bench(k), pick); return pick > 0 ? <g key={i}>{bulb(d, p, 52, pick)}<g opacity={ease(t, A(1) + 1200, A(1) + 1700)}>{d.label([p[0], p[1] + 46], `${LIFE[k]}`, { size: 18, color: "gold" })}</g></g> : null; })}
    {d.word([710, 170], "표본 5개만 켜서 시험", { size: 22, color: "teal", op: pick })}
    {d.word([255, 520], "전부 태울 수는 없어요", { size: 24, color: "coral", op: ease(t, 600, 1200) * (1 - pick) })}
    <g opacity={guess}>{d.arrow([560, 380], [440, 380], { color: "gold", w: 3, h: 14 })}{d.word([500, 352], "추측", { size: 20, color: "gold" })}
      {d.eq(710, 390, "*X̄* = 1020", { size: 30, anchor: "middle", color: "gold" })}</g>
    <g opacity={again}>{d.line([[560, 520], [880, 520]], { color: "line", w: 2.4 })}
      {means.map((m, i) => { const x = 560 + (m - 950) * 3.2; return <g key={i}>{d.dot([x, 520], { r: 9, color: ["gold", "coral", "teal"][i] })}{d.label([x, 548], `${m}`, { size: 16, color: "soft" })}</g>; })}
      {d.word([720, 590], "뽑을 때마다 달라지는 확률변수 X̄", { size: 20, color: "ink" })}</g>
  </g>;
};

/* ══════════ 13 모평균의 추정 — 이 범위 안에 있을 것 ══════════ */
const ciDraw = (math) => (t, d, A) => {
  const px = (v) => 120 + (v - 40) * 36, Y = 380, xb = 50.5, flag = ease(t, 200, 900);
  const k = tv(t, math ? [[0, 0], [A(1), 0], [A(1) + 1200, 1.96], [A(2) + 300, 1.96], [A(2) + 1200, 2.58], [A(2) + 2000, 2.58], [A(2) + 2800, 1.29]] : [[0, 0], [A(1), 0], [A(1) + 1200, 1.96], [A(3) + 200, 1.96], [A(3) + 1100, 2.58], [A(3) + 1800, 2.58], [A(3) + 2600, 1.29]]);
  const w = k * 2, mOn = ease(t, A(math ? 1 : 2), A(math ? 1 : 2) + 800) , fm = ease(t, A(math ? 1 : 2) + 600, A(math ? 1 : 2) + 1400);
  const note = t > A(math ? 2 : 3) + (math ? 2000 : 1800) ? "n이 크면 → 좁게" : t > A(math ? 2 : 3) + (math ? 300 : 200) ? "신뢰도 99% → 넓게" : "신뢰도 95%";
  return <g>
    {d.line([[80, Y], [880, Y]], { color: "line", w: 2.4 })}
    {[40, 45, 50, 55, 60].map((v) => <g key={v}>{d.line([[px(v), Y - 8], [px(v), Y + 8]], { color: "line", w: 2 })}{d.label([px(v), Y + 32], `${v}`, { size: 20, color: "soft" })}</g>)}
    {w > 0.05 && (math ? <g>{d.line([[px(xb - w), Y - 40], [px(xb + w), Y - 40]], { color: "teal", w: 6 })}{[-1, 1].map((s) => <g key={s}>{d.line([[px(xb + s * w), Y - 54], [px(xb + s * w), Y - 26]], { color: "teal", w: 3 })}</g>)}</g>
      : <g>{d.line([[px(xb - w), Y - 40], [px(xb + w), Y - 40]], { color: "pig:ochre", w: 10 })}{d.line([[px(xb - w), Y - 40], [px(xb + w), Y - 40]], { color: "teal", w: 3, dash: "3 9" })}{[-1, 1].map((s) => <g key={s}>{P.Stake ? P.Stake(d, [px(xb + s * w), Y - 4], 46) : null}</g>)}</g>)}
    {math ? <g opacity={flag}>{d.line([[px(xb), Y], [px(xb), Y - 110]], { color: "coral", w: 3 })}{d.poly([[px(xb), Y - 110], [px(xb) + 44, Y - 96], [px(xb), Y - 82]], { fill: "coral", fo: 0.6, color: "coral", w: 2 })}</g> : <g opacity={flag}>{P.Flag(d, [px(xb), Y], 110, { wave: t / 900 })}</g>}
    {d.eq(px(xb), Y - 130, "*x̄* = 50.5", { size: 24, anchor: "middle", color: "coral", op: flag })}
    <g opacity={mOn}>{d.label([px(52.3), Y + 64], "?", { size: 34, color: "gold" })}{d.word([px(52.3) + 22, Y + 70], "모평균 m", { size: 20, color: "gold", anchor: "start" })}</g>
    {w > 0.05 && d.word([480, 200], note, { size: 24, color: note.startsWith("n") ? "teal" : note.includes("99") ? "coral" : "soft" })}
    <g opacity={fm}>{d.plate(160, 480, 640, 110)}{d.eq(480, 540, "*x̄* − *k*{σ/√{*n*}} ≤ *m* ≤ *x̄* + *k*{σ/√{*n*}}", { size: 28, anchor: "middle", color: "gold" })}
      {d.word([480, 578], "95%면 k = 1.96, 99%면 k = 2.58", { size: 18, color: "soft" })}</g>
  </g>;
};

/* ══════════ 14 모비율의 추정 — 몇 명 중 몇 명이 찬성 ══════════ */
const VOTE = [1, 0, 0, 1, 0];
const propDraw = (math) => (t, d, A) => {
  const tag = (i) => ease(t, 400 + i * 350, 800 + i * 350), ph = ease(t, A(1), A(1) + 800), est = ease(t, A(2), A(2) + 900), cmp = ease(t, A(math ? 2 : 3) + (math ? 1000 : 0), A(math ? 2 : 3) + (math ? 1800 : 900));
  return <g>
    {VOTE.map((v, i) => { const x = 120 + i * 110; return <g key={i}>{kidDot(d, [x, 230], math, { s: 110, pig: v ? "pig:verdi" : "pig:metal", color: v ? "teal" : "soft", r: 20 })}
      <g opacity={tag(i)}>{P.Tag(d, [x, math ? 290 : 330], 76, { label: v ? "찬성" : "반대", color: v ? "pig:verdi" : "pig:metal" })}</g></g>; })}
    {d.word([340, 90], "표본 5명 중 찬성은?", { size: 26, color: "soft" })}
    <g opacity={ph}>{d.eq(340, 430, "*p̂* = {2/5} = 0.4", { size: 40, anchor: "middle", color: "gold" })}{d.word([340, 480], "표본비율", { size: 22, color: "soft" })}</g>
    <g opacity={est}>{d.plate(620, 110, 310, 160)}{d.word([775, 150], "평균 대신 비율을 추정", { size: 22, color: "ink" })}{d.eq(775, 220, "*p̂* ± *k*√{{*p̂q̂*/*n*}}", { size: 30, anchor: "middle", color: "gold" })}</g>
    <g opacity={cmp}>{d.plate(560, 320, 370, 200)}{d.word([745, 360], "구조는 판박이", { size: 22, color: "teal" })}
      {d.eq(745, 420, "모평균  *x̄* ± *k*{σ/√{*n*}}", { size: 24, anchor: "middle", color: "ink" })}{d.eq(745, 482, "모비율  *p̂* ± *k*√{{*p̂q̂*/*n*}}", { size: 24, anchor: "middle", color: "gold" })}</g>
  </g>;
};

const S = scene2, C = capList;
export const SCENES = {
  "h3-2-01:c": S("원탁에 둘러앉기", C("원탁에 네 사람 | 모두 한 자리씩 돌아앉으면? | 같은 배치예요 — 회전은 하나로 세요 | 한 명을 고정하고 나머지만 — (n−1)!"), C("원탁에 네 사람 | 회전한 것은 같은 배치 — 하나로 세요 | 한 명 고정, 나머지 3! — 원순열"), roundDraw, { mt: "원순열 — 한 명 고정" }),
  "h3-2-02:b": S("같은 과일을 여러 번 골라도", C("세 종류에서 다섯 개 | 같은 종류를 여러 번 골라도 돼요 | 사과 2, 오렌지 2, 배 1 — 한 가지 경우 | 중복조합 3H5 = 7C5 = 21"), ["세 종류에서 다섯 개, 중복 허용", "○와 칸막이로 그리면", "○ 5개 + | 2개의 배치 문제", "중복조합 ₃H₅ = ₇C₅"], repCombDraw, { mt: "중복조합 — ○와 칸막이" }),
  "h3-2-03:g": S("못 사이로 떨어지는 공", C("못을 지날 때마다 왼쪽 아니면 오른쪽 | 각 칸에 도착하는 길의 수를 세면 | 1, 3, 3, 1 — 조합 3Cr | 그 표가 파스칼 삼각형"), C("못을 지날 때마다 왼쪽 아니면 오른쪽 | 각 칸에 도착하는 길의 수 | 1, 3, 3, 1 — 조합, 파스칼 삼각형"), galtonDraw, { mt: "이항정리 — 파스칼 삼각형", ga: 3000 }),
  "h3-2-04:d": S("여섯 면 중 짝수 면", C("주사위를 굴려요 | 여섯 면 중 짝수 면은 세 개 | 3/6 = 1/2 | 가능성을 느낌이 아니라 수로 — 확률"), C("주사위 여섯 면 | 짝수 면은 셋 | 3/6 = 1/2 — 가능성을 수로"), diceDraw, { mt: "확률의 뜻" }),
  "h3-2-05:v": S("겹친 자리는 한 번만", C("A 또는 B — 두 동그라미 전부 | 그냥 더하면 겹친 자리가 두 번 세어져요 | 한 번 빼 주기 — P(A) + P(B) − P(A∩B) | '적어도 하나'는 바깥(여사건)을 1에서 빼요"), C("A 또는 B — 두 동그라미 전부 | 그냥 더하면 겹친 자리가 두 번 | 한 번 빼 주기 | 여사건은 1에서 빼요"), vennDraw, { mt: "확률의 덧셈정리" }),
  "h3-2-06:s": S("조건이 붙으면 좌석이 줄어든다", C("전체 학생 중 한 명을 뽑아요 | '뽑힌 사람이 남학생인 걸 알았을 때' | 분모가 남학생 구역으로 축소돼요 | 그 구역 안에서의 비율 — 조건부확률"), C("전체 학생 중 한 명 | '남학생인 걸 알았을 때' | 분모가 그 구역으로 축소 | 그 안에서의 비율 — 조건부확률"), condDraw, { mt: "조건부확률" }),
  "h3-2-07:i": S("첫 동전은 둘째 동전을 모른다", C("동전 두 개를 차례로 던져요 | 첫 결과는 둘째에 아무 영향이 없어요 — 독립 | '그리고'의 확률은 그냥 곱 — 1/2 × 1/2 | 독립시행 n번 중 r번 성공: nCr·pʳ·qⁿ⁻ʳ"), C("첫 동전은 둘째 동전을 몰라요 | '그리고'의 확률은 그냥 곱 | 같은 시행을 n번 | r번 성공 확률 — 독립시행"), indepDraw, { mt: "사건의 독립과 독립시행" }),
  "h3-2-08:x": S("결과에 꼬리표로 수를 달기", C("동전 두 개의 결과 | 앞면의 개수를 세어 꼬리표를 달아요 | 2, 1, 1, 0 — 결과를 수로 번역한 확률변수 X | X의 값마다 확률을 짝지으면 확률분포"), C("동전 두 개의 결과 | 앞면의 개수를 세어 꼬리표 | 결과를 수로 번역한 확률변수 X | 값마다 확률을 짝지으면 확률분포"), rvDraw, { mt: "확률변수와 확률분포" }),
  "h3-2-09:e": S("주머니에서 평균적으로 얼마", C("주머니에서 동전을 뽑으면 얼마를 받을까? | 값마다 나올 확률이 달라요 | 값 × 확률을 모두 더하면 — 평균적으로 받는 액수 | 기댓값 E(X) = Σ x·p"), C("주머니에서 뽑으면 얼마를 받을까 | 값마다 확률이 달라요 | 값 × 확률을 모두 더하면 | 평균적으로 받는 액수 — E(X) = Σxp"), expectDraw, { mt: "기댓값 E(X)" }),
  "h3-2-10:n": S("동전 n개, 앞면은 몇 개", C("동전 5개를 던지면 | 앞면은 몇 개? — 0부터 5까지 | 같은 시행 n번, 성공 횟수의 분포 — B(n, p) | E = np, V = npq — 공식 한 방"), C("동전 5개 — 앞면 개수 0~5 | 1, 5, 10, 10, 5, 1 / 32 | 이항분포 B(n, p) — E = np, V = npq"), binomDraw, { mt: "이항분포" }),
  "h3-2-11:b": S("쌓으면 종 모양", C("키, 점수 자료를 쌓아 보면 | 가운데가 볼록한 종 모양 | 정규분포 N(m, σ²) | 표준화 Z = (X − m)/σ 하면 표 하나로 계산"), C("키, 점수 자료를 쌓아 보면 | 가운데가 볼록한 종 모양 | 정규분포 N(m, σ²) | 표준화하면 표 하나로"), normalDraw, { mt: "정규분포와 표준화" }),
  "h3-2-12:s": S("전부 켤 수는 없다", C("전구 수명을 알려면 전부 태워야 할까요? | 몇 개만 뽑아 시험해요 — 표본 | 표본으로 전체(모집단)를 추측 | 표본평균 X̄ — 뽑을 때마다 달라지는 확률변수"), C("전구 수명을 알려면 전부 태워야 할까요 | 몇 개만 뽑아 시험 — 표본 | 표본으로 전체를 추측, 표본평균은 확률변수"), sampleDraw, { mt: "모집단과 표본" }),
  "h3-2-13:r": S("이 범위 안에 있을 것", C("표본평균 하나를 깃발로 꽂고 | 밧줄 길이만큼 좌우로 범위를 잡아요 | 모평균은 이 안에 있을 것 — 신뢰구간 | 신뢰도가 높을수록 넓게, n이 클수록 좁게"), C("표본평균을 깃발로 | 좌우로 범위 — 모평균은 이 안에 | 신뢰도가 높을수록 넓게, n이 클수록 좁게"), ciDraw, { mt: "모평균의 추정 — 신뢰구간" }),
  "h3-2-14:p": S("몇 명 중 몇 명이 찬성", C("표본 5명 중 찬성은? | 두 명 — 표본비율 p̂ = 2/5 | 평균이 아니라 비율을 추정 | 구조는 판박이 — 재료만 표본비율로"), C("표본 5명 중 찬성은? | 두 명 — 표본비율 0.4 | 평균이 아니라 비율을 추정 — 구조는 같아요"), propDraw, { mt: "모비율의 추정" }),
};
