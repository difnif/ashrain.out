// ashrain.out — 로그인 없이 쓰는 「서술형 대비」(Park 2026-12-09: 서답형 기능에 한정해서, 12월 16일까지만)
// 열리는 것: 학교별 모의고사 중 판(ed)이 「서술형」인 시험 — 목록(#/guest) · 시험 화면(#/mock/<id>/…: 바로 풀기 · 한 문제씩 · 해설지 · 해설 영상 · 자료 받기)
//   · 그 시험의 「📮 채점 요청」(#/solve/photo/ask/<코드>, 서버는 서술형 판 코드만 받음). 그 밖의 화면은 로그인.
// 날짜가 지나면 앱 · 서버 모두 닫힌다(코드를 다시 배포하지 않아도). 서버 쪽: api/_lib/gradereq.js(guest).

export const GUEST_ESSAY_UNTIL = "2026-12-16T23:59:59+09:00";     // 이날 밤(한국 시간)까지
export const GUEST_ED = "서술형";
export const guestEssayOpen = (now = Date.now()) => now <= Date.parse(GUEST_ESSAY_UNTIL);
export const GUEST_UNTIL_KO = "12월 16일";

/** 로그인 없이 열어 줄 주소인지(날짜는 따로) — 목록 · 모의고사 화면 · 채점 요청 */
export const guestRoute = (hash) => /^#\/(guest(\/|$)|mock\/|solve\/photo\/ask(\/|$))/.test(String(hash || ""));

// 방학 숙제 검사 · 질문하기(#/hw — 로그인 없이, Park 2026-12-21): 날짜는 프린트마다(등록 정보 hw.until) — 서버가 가린다. 화면은 늘 열림.
export const hwRoute = (hash) => /^#\/hw(\/|$)/.test(String(hash || ""));

/** 이 기기의 손님 표(채점 요청 기록을 이 기기에서 다시 보려고) — 32자 16진수, localStorage */
const KEY = "ash.guest.token";
export function guestToken() {
  try {
    let t = localStorage.getItem(KEY) || "";
    if (!/^[a-f0-9]{32}$/.test(t)) {
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      t = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEY, t);
    }
    return t;
  } catch { return ""; }
}
