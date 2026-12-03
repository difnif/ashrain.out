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

/** 유형 한 줄(교실 화면 · 원 읽는 법 — 아이들이 보는 말) */
export const TY_DESC = {
  rush: "마음이 앞서 서두르기 쉬운 달", shadow: "빠른 이해가 실수로도 이어지기 쉬운 달", cross: "선행과 심화 사이에서 길을 고르는 달",
  steady: "흔들림 없이 자기 속도로 쌓은 달", stubborn: "자기만의 방식을 지키며 푼 달", cue: "문장 속 단서를 놓치기 쉬운 달",
  evap: "배운 것이 금세 날아가기 쉬운 달", shrink: "자신감이 조금 움츠러든 달", auto: "기초를 손에 익혀 가는 달",
  none: "아직 어느 결도 두드러지지 않은 달",
};
/** 관측(누가 그달을 봤는지) → 원의 선 모양 */
export const WHO_DESC = {
  P: ["박재우 선생님이 직접 본 달", "실선"], O: ["다른 선생님이 본 달", "끊은 선"],
  AI: ["AI 문장으로 본 달", "끊은 선"], E: ["코멘트 없이 넘어간 달", "점선"],
};
/** 강의실 모니터 그림의 낙관 */
export const SEAL = "애쉬래인";
