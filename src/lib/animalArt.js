// ashrain.out — 동물 버전 프린트의 선 그림 (animalArt.js) — 미드저니 그림이 없는 종(키위새 · 도도새 · 타조 · 홍학 · 달팽이)과 크리스마스 양식 장식
// 키위새는 키위새판 프린트(보관함 생성 코드 src2.py 의 kiwi_svg)와 같은 그림. 회색 칠 + 짙은 선이라 흑백으로 뽑아도 또렷하다.
// art(id, { h, flip, hat }) → <svg> 글. h = 높이(css 길이), flip = 좌우 뒤집기, hat = 산타 모자
const INK = "#262626";
const box = (vw, vh, h, flip, body) =>
  `<svg viewBox="0 0 ${vw} ${vh}" style="height:${h};width:auto;display:block" aria-hidden="true"><g${flip ? ` transform="translate(${vw},0) scale(-1,1)"` : ""}>${body}</g></svg>`;
const hatAt = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 9 Q6 -5 16 0 Q19 4 18 8 Z" fill="#8a8a8a" stroke="${INK}" stroke-width="1"/>
  <rect x="-1" y="6.5" width="18" height="4.2" rx="2" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="18" cy="0" r="2.6" fill="#fff" stroke="${INK}" stroke-width="0.9"/></g>`;

const ART = {
  kiwi: (hat) => [60, 51, `<ellipse cx="27" cy="31" rx="19" ry="14" fill="#cfcfcf" stroke="${INK}" stroke-width="1.2"/>
    <path d="M14 27 q3 -3 6 0 M20 34 q3 -3 6 0 M28 26 q3 -3 6 0 M30 36 q3 -3 6 0" fill="none" stroke="#777" stroke-width="0.8"/>
    <circle cx="42" cy="22" r="8" fill="#d9d9d9" stroke="${INK}" stroke-width="1.2"/>
    <path d="M49 23 Q57 28 59 36" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="44.5" cy="20.5" r="1.3" fill="${INK}"/>
    <path d="M22 44 l-2 6 M22 50 l-3 0 M22 50 l2 0 M31 44 l1 6 M32 50 l-3 0 M32 50 l3 0" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${hat ? `<path d="M34 17 Q40 3 50 8 Q53 12 52 16 Z" fill="#8a8a8a" stroke="${INK}" stroke-width="1"/><rect x="33" y="14.5" width="18" height="4.2" rx="2" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="52" cy="8" r="2.6" fill="#fff" stroke="${INK}" stroke-width="0.9"/>` : ""}`],
  dodo: (hat) => [56, 60, `<ellipse cx="25" cy="38" rx="19" ry="15" fill="#cfcfcf" stroke="${INK}" stroke-width="1.2"/>
    <path d="M8 33 q-6 4 -3 9 q4 -2 6 -4" fill="#e6e6e6" stroke="${INK}" stroke-width="1"/>
    <path d="M30 26 Q33 14 40 14 Q48 14 48 22 Q48 28 42 30" fill="#d9d9d9" stroke="${INK}" stroke-width="1.2"/>
    <path d="M45 18 Q55 18 55 25 Q55 29 51 29 Q50 24 45 24 Z" fill="#9c9c9c" stroke="${INK}" stroke-width="1.1"/>
    <circle cx="42" cy="19" r="1.4" fill="${INK}"/>
    <path d="M20 52 l-1 6 M17 58 l5 0 M30 52 l1 6 M28 58 l5 0" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    ${hat ? hatAt(32, 6, 0.9) : ""}`],
  ostrich: (hat) => [44, 72, `<ellipse cx="20" cy="36" rx="17" ry="11" fill="#9c9c9c" stroke="${INK}" stroke-width="1.2"/>
    <path d="M6 32 q-5 -3 -4 4 q2 2 6 1" fill="#e6e6e6" stroke="${INK}" stroke-width="1"/>
    <path d="M31 30 Q34 18 32 10" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><path d="M31 30 Q34 18 32 10" fill="none" stroke="#e0e0e0" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="34" cy="8" rx="5" ry="4" fill="#e0e0e0" stroke="${INK}" stroke-width="1.1"/><path d="M38 8 l5 1.5 -5 1.5" fill="#bdbdbd" stroke="${INK}" stroke-width="0.9"/>
    <circle cx="35" cy="7" r="1.1" fill="${INK}"/>
    <path d="M15 45 L13 70 M25 45 L27 70 M10 70 l5 0 M25 70 l5 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${hat ? hatAt(28, -2, 0.75) : ""}`],
  flamingo: (hat) => [44, 76, `<ellipse cx="18" cy="38" rx="15" ry="9" fill="#d4d4d4" stroke="${INK}" stroke-width="1.2"/>
    <path d="M7 36 q6 -5 14 -1" fill="none" stroke="#7a7a7a" stroke-width="0.9"/>
    <path d="M30 35 Q38 28 32 20 Q26 12 32 6" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M30 35 Q38 28 32 20 Q26 12 32 6" fill="none" stroke="#e3e3e3" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="34" cy="6" r="4" fill="#e3e3e3" stroke="${INK}" stroke-width="1.1"/><path d="M37 5 Q43 6 42 12 Q40 9 37 9" fill="#6b6b6b" stroke="${INK}" stroke-width="0.9"/>
    <circle cx="34.5" cy="5" r="1" fill="${INK}"/>
    <path d="M18 46 L18 74 M14 74 l8 0 M18 58 Q12 56 12 50 Q12 47 16 47" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${hat ? hatAt(27, -3, 0.7) : ""}`],
  snail: (hat) => [64, 48, `<path d="M4 44 Q4 36 14 36 L52 36 Q60 36 60 44 Z" fill="#e6e6e6" stroke="${INK}" stroke-width="1.2"/>
    <path d="M50 36 Q50 26 55 22 M56 36 Q58 28 61 25" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/><circle cx="55" cy="21" r="1.8" fill="${INK}"/><circle cx="61.2" cy="24" r="1.8" fill="${INK}"/>
    <circle cx="28" cy="24" r="15" fill="#bdbdbd" stroke="${INK}" stroke-width="1.2"/>
    <path d="M28 24 m0 -4 a4 4 0 1 1 -4 4 a8 8 0 1 1 8 8 a12 12 0 0 1 -12 -12" fill="none" stroke="${INK}" stroke-width="1"/>
    ${hat ? hatAt(20, 3, 0.85) : ""}`],
};
export const hasArt = (id) => !!ART[id];
/** 선 그림의 속(시청각 해설의 동물 — features/display/frames/mascot.jsx): { vw, vh, body } | null. ink — 선 색(어두운 판에서는 밝게) */
export function artParts(id, { hat = false, ink = INK } = {}) {
  const f = ART[id];
  if (!f) return null;
  const [vw, vh, body] = f(hat);
  return { vw, vh, body: ink === INK ? body : body.split(INK).join(ink) };
}
/** 선 그림 — 없는 종이면 "" */
export function art(id, { h = "16mm", flip = false, hat = true } = {}) {
  const f = ART[id];
  if (!f) return "";
  const [vw, vh, body] = f(hat);
  return box(vw, vh, h, flip, body);
}
export const treeSvg = (h = "17mm") => `<svg viewBox="0 0 40 50" style="height:${h};width:auto;display:block" aria-hidden="true"><path d="M20 3 L30 18 L25 18 L34 31 L28 31 L37 44 L3 44 L12 31 L6 31 L15 18 L10 18 Z" fill="#dcdcdc" stroke="${INK}" stroke-width="1"/>
  <rect x="17" y="44" width="6" height="5" fill="#9c9c9c" stroke="${INK}" stroke-width="0.8"/><path d="M20 0 l1.5 3 3 0.3 -2.3 2 0.8 3 -3 -1.6 -3 1.6 0.8 -3 -2.3 -2 3 -0.3z" fill="#fff" stroke="${INK}" stroke-width="0.7"/>
  <circle cx="16" cy="25" r="1.6" fill="#555"/><circle cx="24" cy="36" r="1.6" fill="#fff" stroke="${INK}" stroke-width="0.6"/><circle cx="14" cy="38" r="1.6" fill="#999"/><circle cx="25" cy="14" r="1.3" fill="#555"/></svg>`;
export function lightsSvg() {
  const fills = ["#fff", "#c9c9c9", "#707070", "#fff"];
  let s = `<svg width="190mm" height="9mm" viewBox="0 0 540 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 ${Array.from({ length: 6 }, (_, i) => `Q${45 + 90 * i} 16 ${90 * (i + 1)} 4`).join(" ")}" fill="none" stroke="${INK}" stroke-width="1"/>`;
  for (let i = 0; i < 12; i++) s += `<g transform="translate(${22 + 45 * i},9)"><rect x="-2.2" y="-1" width="4.4" height="4" fill="#4d4d4d"/><path d="M-3 3 C-6 7 -5 13 0 15 C5 13 6 7 3 3 Z" fill="${fills[i % 4]}" stroke="${INK}" stroke-width="0.8"/></g>`;
  return s + "</svg>";
}
