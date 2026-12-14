// 배포 버전 코드 — 커밋 7자리 · 빌드 시각(한국 시간). vite.config.js 의 define(__BUILD_SHA__ · __BUILD_AT__)이 넣어 준다
// 실천론 · 의사복 · 장복 · 글다콘 머리 오른쪽 아래 「v1a2b3c4 · 12/14 22:30」
/* global __BUILD_SHA__, __BUILD_AT__ */
export const BUILD = (() => {
  const sha = typeof __BUILD_SHA__ === "string" ? __BUILD_SHA__ : "dev";
  const at = typeof __BUILD_AT__ === "string" ? new Date(__BUILD_AT__) : null;
  const kst = at ? new Date(at.getTime() + 9 * 3600e3) : null;
  const p = (n) => String(n).padStart(2, "0");
  return kst ? `v${sha} · ${p(kst.getUTCMonth() + 1)}/${p(kst.getUTCDate())} ${p(kst.getUTCHours())}:${p(kst.getUTCMinutes())}` : `v${sha}`;
})();
