// ashrain.out — 시청각 학습 「공 떨어뜨리기 확률 32제」 계산 (drop32.js) — JSX 없음
// 못이 박힌 판(파스칼 삼각형) 맨 위에서 공을 떨어뜨려 맨 아래 그릇에 들어갈 확률.
//   그릇 3개(못 2층 · 길 1 · 2 · 1 / 4) · 그릇 4개(못 3층 · 길 1 · 3 · 3 · 1 / 8) × 공 3 ~ 6개 × 4가지 = 32문항.
//   판서: 포지티브 · 네거티브 → 길 세기(파스칼 삼각형) → 공 1개의 확률 → 그릇마다 순서 → 순서의 수 → 한 순서의 확률 → 확률.
// 1단계는 카드뉴스 열 장(frames/drop32.jsx — 공 4개를 A 1 · B 1 · C 2로 나누는 문제를 먼저 풀어 보인다), 2 ~ 9단계가 문항.
// 그림(못 판 · 길의 수 · 그릇에 든 공)은 frames/drop32fig.jsx, 문항은 ./drop32-items.js(생성기 — 답은 길을 모두 늘어놓아 센 값과 맞춰 봄).
import { DROP32_ITEMS, DROP32_STAGE } from "./drop32-items.js";

export { DROP32_ITEMS, DROP32_STAGE };
export const DROP32_KEY = "drop32";
export const DROP32_SET = "main";
export const BOWLS = "ABCD";

/** n 개 중 r 개(자격이 같음) */
export function comb(n, r) {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 0; i < r; i++) v = (v * (n - i)) / (i + 1);
  return Math.round(v);
}
/** 그릇 k 개 판 — 그릇마다 오는 길의 수(파스칼 삼각형 맨 아래 줄) · 모든 길 */
export const pathsOf = (k) => Array.from({ length: k }, (_, i) => comb(k - 1, i));
export const totalOf = (k) => 2 ** (k - 1);

/** 공 하나가 가는 길(0 왼 · 1 오) — 시각 번호로 정해지는 의사 난수(그릴 때마다 같다) */
export function pathBits(k, m, seed = 7) {
  let h = (m + 1) * 2654435761 + seed * 40503;
  const out = [];
  for (let r = 0; r < k - 1; r++) {
    h = (h ^ (h >>> 13)) * 1274126177;
    h >>>= 0;
    out.push((h >>> 7) & 1);
  }
  return out;
}
