// 시록고 · 격언 데이터(public/gyeokeon/gyeokeon.v2.json) — 화면을 열 때 한 번만 받는다(격언 도우미 · 강의실 모니터 같이 씀)
let dataP = null;
export const loadGyeokeon = () => {
  dataP ??= fetch("/gyeokeon/gyeokeon.v2.json").then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  return dataP.catch((e) => { dataP = null; throw e; });
};

/** 유형 이름 · 색(격언 도우미 칩과 같다) */
export const TY = {
  rush: ["조급", "#C8452D"], shadow: ["그림자", "#CF7F2A"], cross: ["갈림길", "#B8901F"], steady: ["꾸준", "#5E8C4A"],
  stubborn: ["고집", "#2E897D"], cue: ["단서", "#3A7DB0"], evap: ["증발", "#3B4F9A"], shrink: ["위축", "#6C4E9E"],
  auto: ["자동화", "#9A4A8E"], none: ["주 유형 없음", "#6B6157"],
};
export const TY_ORDER = ["rush", "shadow", "cross", "steady", "stubborn", "cue", "evap", "shrink", "auto", "none"];
