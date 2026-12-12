// ashrain.out — 「공 떨어뜨리기 확률 32제」 그림: 못 판 · 길의 수 · 그릇에 든 공 (frames/drop32fig.jsx)
// 판서 줄에 맞춰 움직인다(문항 — frames/lin10.jsx 의 FIGS.pegs, 카드뉴스 — frames/drop32.jsx 가 ph 를 직접 준다):
//   drop  — 공 하나가 못에 부딪히며 왼쪽 · 오른쪽으로 떨어져 그릇에 든다(시각마다 다른 길 — 끝없이)
//   num   — 파스칼 삼각형: 못마다 「그 자리까지 오는 길의 수」가 한 줄씩 나타나고, 들어오는 두 갈래가 빛난다
//   prob  — 그릇 아래 공 1개의 확률 {길/모든 길}
//   balls — 그릇마다 [그릇, 시각]: 그 시각에 그릇의 공이 하나씩 떨어져 쌓인다(순서 세기 줄)
//   fin   — 공이 든 그릇 글자가 금빛으로
import { MText, SANS } from "../draw.jsx";
import { seg, E } from "../core.js";
import { l10Plan } from "../lin10.js";
import { BOWLS, comb, pathsOf, totalOf, pathBits } from "../drop32.js";

const SP = 116, ROWY = 88, PEG0 = 112, BALLR = 13;
const DROP_T = 1500, DROP_GAP = 350;

/** 판 모양 — 그릇 k 개 */
export function pegGeom(k) {
  const W = k * SP, cx = W / 2;
  const pegs = [];
  for (let r = 0; r < k - 1; r++) for (let j = 0; j <= r; j++) pegs.push({ r, j, x: cx + (j - r / 2) * SP, y: PEG0 + r * ROWY });
  const yb0 = PEG0 + (k - 2) * ROWY + 66, yb1 = yb0 + 140;
  const bowls = Array.from({ length: k }, (_, i) => ({ i, x: cx + (i - (k - 1) / 2) * SP }));
  return { k, W, cx, pegs, yb0, yb1, bowls, box: { x0: -8, y0: 0, x1: W + 8, y1: yb1 + 80 } };
}
const pegAt = (G, r, j) => G.pegs.find((p) => p.r === r && p.j === j);

/** 공 하나의 자취(위 → 못마다 → 그릇) */
function route(G, bits) {
  const pts = [[G.cx, 26]];
  let j = 0;
  for (let r = 0; r < G.k - 1; r++) {
    const p = pegAt(G, r, j);
    pts.push([p.x, p.y - BALLR - 9]);
    j += bits[r];
  }
  pts.push([G.bowls[j].x, G.yb1 - BALLR - 4]);
  return { pts, bin: j };
}
function along(pts, u) {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), k = f - i;
  const [a, b] = [pts[i], pts[i + 1]];
  // 못에서 튀어 옆으로 · 아래로 — 위로 살짝 볼록하게
  const lift = Math.sin(k * Math.PI) * (i === 0 ? 0 : 16);
  return [a[0] + (b[0] - a[0]) * E.sine(k), a[1] + (b[1] - a[1]) * (k * k) - lift];
}

/** 그림 — k 그릇 수 · cnt 그릇마다 공 수(없으면 공을 쌓지 않음) · ph 시각표 */
export function PegsDraw({ k, cnt = null, ph = {}, t, C }) {
  const G = pegGeom(k), P = pathsOf(k), tot = totalOf(k);
  const base = seg(t, 0, 600, E.sine);
  const els = [];
  const numT = ph.num ?? Infinity, rowT = (r) => numT + r * 750;
  // 길(갈래) — 숫자가 나올 때 그 줄로 들어오는 두 갈래가 빛난다
  const edge = (a, b, r, key) => {
    const g = t >= rowT(r) ? Math.max(0, 1 - (t - rowT(r)) / 1400) : 0;
    els.push(<line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={g > 0.02 ? C.gold : C.soft} strokeWidth={4 + 4 * g}
      strokeDasharray={t >= numT ? undefined : "9 9"} opacity={0.55 + 0.45 * g} />);
  };
  for (const p of G.pegs) {
    if (p.r < k - 2) { edge([p.x, p.y], [pegAt(G, p.r + 1, p.j).x, pegAt(G, p.r + 1, p.j).y], p.r + 1, `e${p.r}${p.j}a`); edge([p.x, p.y], [pegAt(G, p.r + 1, p.j + 1).x, pegAt(G, p.r + 1, p.j + 1).y], p.r + 1, `e${p.r}${p.j}b`); }
    else { edge([p.x, p.y], [G.bowls[p.j].x, G.yb0 + 4], k - 1, `e${p.r}${p.j}a`); edge([p.x, p.y], [G.bowls[p.j + 1].x, G.yb0 + 4], k - 1, `e${p.r}${p.j}b`); }
  }
  // 그릇 벽 · 바닥
  const wx = Array.from({ length: k + 1 }, (_, i) => G.cx + (i - k / 2) * SP);
  wx.forEach((x, i) => els.push(<line key={`w${i}`} x1={x} y1={G.yb0} x2={x} y2={G.yb1} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />));
  els.push(<line key="floor" x1={wx[0]} y1={G.yb1} x2={wx[k]} y2={G.yb1} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />);
  // 못 — 숫자가 나오면 둥근 판에 길의 수
  for (const p of G.pegs) {
    const u = seg(t, rowT(p.r), rowT(p.r) + 450, E.back);
    if (u > 0) {
      els.push(<circle key={`p${p.r}${p.j}`} cx={p.x} cy={p.y} r={14 + 12 * u} fill={C.card} stroke={C.ink} strokeWidth={4} />,
        <text key={`pn${p.r}${p.j}`} x={p.x} y={p.y + 11} textAnchor="middle" fontFamily={SANS} fontSize={32} fontWeight={800} fill={C.ink} opacity={u}>{comb(p.r, p.j)}</text>);
    } else els.push(<circle key={`p${p.r}${p.j}`} cx={p.x} cy={p.y} r={13} fill={C.ink} />);
  }
  // 그릇 글자 · 길의 수 · 확률
  const ballsIn = new Map((ph.balls || []).map(([i, t0]) => [i, t0]));
  for (const b of G.bowls) {
    const lit = ph.fin != null && t >= ph.fin && cnt && cnt[b.i] > 0;
    els.push(<text key={`L${b.i}`} x={b.x} y={G.yb0 + 50} textAnchor="middle" fontFamily={SANS} fontSize={44} fontWeight={900} fill={lit ? C.gold : C.ink}>{BOWLS[b.i]}</text>);
    const u = seg(t, rowT(k - 1), rowT(k - 1) + 450, E.back);
    if (u > 0) els.push(<text key={`N${b.i}`} x={b.x} y={G.yb0 + 92} textAnchor="middle" fontFamily={SANS} fontSize={32} fontWeight={800} fill={C.coral} opacity={Math.min(1, u)}>{P[b.i]}</text>);
    const pr = ph.prob != null ? seg(t, ph.prob + b.i * 250, ph.prob + b.i * 250 + 500, E.sine) : 0;
    if (pr > 0) els.push(<MText key={`F${b.i}`} x={b.x} y={G.yb1 + 58} s={`{${P[b.i]}/${tot}}`} size={34} weight={800} anchor="middle" fill={C.ink} opacity={pr} C={C} />);
    // 공 쌓기
    if (cnt && ballsIn.has(b.i)) {
      const c = cnt[b.i], t0 = ballsIn.get(b.i);
      for (let q = 0; q < c; q++) {
        const a = t0 + 300 + q * 380, v = seg(t, a, a + 520, E.in);
        if (t < a) continue;
        const x = b.x + (q - (c - 1) / 2) * (BALLR * 2 + 3), y1 = G.yb1 - BALLR - 5, y0 = G.yb0 - 40;
        els.push(<circle key={`B${b.i}${q}`} cx={x} cy={y0 + (y1 - y0) * v} r={BALLR} fill={C.gold} stroke={C.ink} strokeWidth={2.5} />);
      }
    }
  }
  // 떨어지는 공 하나(시범)
  if (ph.drop && t >= ph.drop[0] && t < ph.drop[1]) {
    const per = DROP_T + DROP_GAP, m = Math.floor((t - ph.drop[0]) / per), u = ((t - ph.drop[0]) % per) / DROP_T;
    const R = route(G, pathBits(k, m, ph.seed || 7));
    if (u <= 1) {
      const [x, y] = along(R.pts, u);
      els.push(<circle key="drop" cx={x} cy={y} r={BALLR} fill={C.coral} stroke={C.ink} strokeWidth={2.5} />);
    } else els.push(<circle key="drop" cx={G.bowls[R.bin].x} cy={G.yb1 - BALLR - 4} r={BALLR} fill={C.coral} opacity={1 - (u - 1) * DROP_T / DROP_GAP} />);
  } else if (!ph.drop || t < ph.drop[0]) {
    els.push(<circle key="top" cx={G.cx} cy={26} r={BALLR} fill={C.coral} opacity={0.9} />);
  }
  return <g opacity={base}>{els}</g>;
}

/* ══════════ 문항 그림(frames/lin10.jsx FIGS.pegs) ══════════ */
export const pegsBox = (f) => pegGeom(f.k).box;
/** 판서 줄 시각으로 시각표를 만든다 */
export function pegsPhase(it) {
  const P = l10Plan(it), at = it.fig.at, L = (i) => P.lines[i].a;
  const nz = it.fig.cnt.map((c, i) => [c, i]).filter(([c]) => c > 0).map(([, i]) => i);
  return {
    drop: [0, L(at.path)], num: L(at.path), prob: L(at.prob),
    balls: nz.map((i, q) => [i, L(at.ord[q]) + q * 900]), fin: L(at.fin),      // 순서 고르기 줄: 그릇마다 차례로 공이 떨어져 쌓인다
  };
}
const PH = new WeakMap();
export function PegsFig({ it, t, C }) {
  if (!PH.has(it)) PH.set(it, pegsPhase(it));
  return <PegsDraw k={it.fig.k} cnt={it.fig.cnt} ph={PH.get(it)} t={t} C={C} />;
}
