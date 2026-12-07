// ashrain.out — 시청각 해설에 함께 나오는 동물의 움직임 (features/display/mascot.js — JSX 없음 · node 로 시험)
// 동물 테마 프린트(키위새판 단원 — 「동물」 옵션으로 다른 동물)의 해설 판 오른쪽 아래에 동물이 산다. 풀이와 상관없이도 움직인다:
//   ① 그 세트 첫 문항에서는 오른쪽 밖에서 걸어 들어온다(그 뒤 문항은 오른쪽 아래 제자리에서).
//   ② 문제를 읽는 동안 왼쪽으로 다가온다(글 쪽을 본다).
//   ③ 판서 줄이 길게 뻗어 오면 쓰는 동안 밀려나듯 오른쪽으로 물러났다가 돌아오고, 판서가 제 키 높이까지 내려오면 아예 비켜난다 —
//      자리가 없으면 화면 끝에 몸을 반쯤 숨긴다.
//      (두 단 판 · 넘쳐 흐르는 판은 판서가 시작되면 끝으로 물러난다.)
//   ④ 그림(도형 · 애니메이션)이 있는 문항은 문제를 읽고 나면 그림 속으로 폴짝 들어가 바닥에 작게 앉는다.
//   ⑤ 답이 나오면 제자리에서 폴짝폴짝.
// 자리는 시각 t 만의 함수다(막대로 풀이를 옮겨도 그 순간의 자리) — 판 배치(board.js boardLayout) · 박자표(lin10.js l10Plan)에서 계산.
import { STAGE_REGION, PANE_W } from "./board.js";

const STAGE_W = 1600;
const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
export const MASCOT = { IN: 1100, WAIT: 700, WALK: 2600, PUSH: 800, STAY: 500, BACK: 1400, JUMP: 900, CHEER: 1500 };

/** 판에서의 크기 · 자리 기준 — asp: 그림의 가로 ÷ 세로 */
export function mascotBase(region = STAGE_REGION, asp = 1) {
  const stage = region.key === "stage";
  const h = stage ? 150 : 116, w = h * asp, edge = stage ? STAGE_W : PANE_W;
  const home = region.right - w - 6, span = region.right - region.left;
  return { h, w, edge, ground: region.bottom + 8, home, near: home - Math.min(span * 0.3, stage ? 430 : 200), peek: edge - w * 0.34, out: edge + 12 };
}

/** 시각 t 에 보이는 글자 칸들 가운데 동물 키 높이에 걸리는 것 → 비켜야 할 가장 오른쪽 자리(왼쪽 끝 x). 걸리는 것이 없으면 −∞ */
function pushAt(Lo, P, B, t, x0) {
  const band = B.ground - B.h * 1.35;                           // 머리 위로 조금 더(다가오는 줄에 미리 물러난다)
  let x = -Infinity;
  const hit = (right, bot, at) => {
    if (at == null || t < at || bot < band) return;
    x = Math.max(x, lerp(Math.min(x0(at), right + 30), right + 30, ease((t - at) / MASCOT.PUSH)));
  };
  if (Lo.scroll || Lo.two) hit(B.edge, B.ground, P.lines.length ? P.lines[0].a : P.plan[1]);      // 넘치는 판 · 두 단 판 — 판서가 시작되면 끝으로
  else {
    (Lo.rows || []).forEach((r, i) => {
      const L = P.lines[i];
      if (!L) return;
      if (r.bot >= band) { hit(r.right, r.bot, L.a); return; }
      // 머리 위의 줄이라도 쓰는 동안 길게 뻗어 오면 그만큼 물러났다가, 다 쓰면 슬금슬금 돌아온다
      if (t < L.a) return;
      const k = ease((t - L.a) / MASCOT.PUSH) * (1 - ease((t - L.b - MASCOT.STAY) / MASCOT.BACK));
      if (k > 0) x = Math.max(x, lerp(Math.min(x0(t), r.right + 30), r.right + 30, k));
    });
    if (Lo.ans) hit(Lo.ans.x - 8 + Lo.ans.w, Lo.ans.top + Lo.ans.h, P.ans);
  }
  if (Number.isFinite(Lo.planBottom) && Lo.planBottom >= band) hit(Lo.colR ?? B.home, Lo.planBottom, P.plan[0]);
  return x;
}

/**
 * 동물의 자리 — { x 왼쪽 끝, y 발바닥, h 키, w, flip 왼쪽을 보는가, lift 떠오른 높이, s 크기 배율, o 보이는 정도 }
 * Lo 판 배치 · P 박자표 · t 문항 안 시각(ms — 1배속 기준) · first 그 세트 첫 문항(걸어 들어온다)
 */
export function mascotPose({ Lo, P, t, region = STAGE_REGION, asp = 1, first = false }) {
  const B = mascotBase(region, asp);
  const want = (u) => {                                          // 글자에 밀리지 않을 때 있고 싶은 자리
    const a = P.q[0] + (first ? MASCOT.IN : 0) + MASCOT.WAIT;
    const x = lerp(B.home, B.near, ease((u - a) / MASCOT.WALK));
    return first && u < MASCOT.IN ? lerp(B.out, B.home, ease(u / MASCOT.IN)) : x;
  };
  const at = (u) => {
    const fig = Lo.fig;
    if (fig) {                                                   // 그림 속으로 — 문제를 읽고 나면 폴짝
      const k = ease((u - P.q[1]) / MASCOT.JUMP), s = lerp(1, 0.62, k);
      const gx = fig.x + 10, gy = fig.y + fig.h - 4;
      return { x: lerp(want(Math.min(u, P.q[1])), gx, k), y: lerp(B.ground, gy, k), s, arc: Math.sin(Math.PI * k) * B.h * 0.55, inFig: k };
    }
    if (first && u < MASCOT.IN) return { x: want(u), y: B.ground, s: 1, arc: 0, inFig: 0 };       // 걸어 들어오는 중(밖에서부터)
    return { x: Math.min(B.peek, Math.max(want(u), pushAt(Lo, P, B, u, want))), y: B.ground, s: 1, arc: 0, inFig: 0 };
  };
  const now = at(t), was = at(t - 90);
  const v = now.x - was.x;
  const moving = Math.abs(v) > 0.6;
  const cheer = t >= P.ans + 500 && t < P.ans + 500 + MASCOT.CHEER;
  const lift = now.arc + (cheer ? Math.abs(Math.sin((t - P.ans - 500) / 150)) * B.h * 0.16
    : moving ? Math.abs(Math.sin(t / 85)) * B.h * 0.055 : (Math.sin(t / 520) + 1) * 0.9);
  return { x: now.x, y: now.y, h: B.h * now.s, w: B.w * now.s, s: now.s, lift, flip: moving ? v < 0 : true, moving, cheer, inFig: now.inFig,
    hide: Math.max(0, (now.x + B.w * now.s - B.edge) / (B.w * now.s)) };
}
