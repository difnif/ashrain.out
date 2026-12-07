// ashrain.out — 해설 액자 「다 보면」 돌기 (frames/loop.js — JSX 없음 · node 로 시험)
// 조작 막대의 단추 하나를 누를 때마다 한 문항 반복 → 세트 반복 → 이어 재생 → 한 문항 반복 … 으로 바뀐다(예전 「이 문항 반복」 켜고 끄기 자리).
//   · 한 문항 반복 — 지금 문항만 되풀이.
//   · 세트 반복 — 이 프린트(세트) 전체를 돌고 돈다(마지막 다음은 처음 — 처음 기본, 예전에 반복을 끈 것과 같다).
//   · 이어 재생 — 이 프린트를 다 보면 다음 프린트 1번부터(단계는 전체로).
//     다음 프린트: 교실 모니터 · 학생앱 시청각 학습은 유형별 문제 세트의 바로 다음 줄(같은 학교급 · 끝 다음은 처음 — lib/av.js avNext,
//     다른 액자의 프린트면 그 액자로 넘어간다 — pages/AdminDisplay.jsx), 그 밖(주차별 회차 · 유형 · 컨셉 문제 해설 영상 · 학교별 모의고사)은
//     그 틀의 세트 차례(목록 차례)로. 듀얼은 판마다 「전부」 spec 의 nextOf(frames/allspec.jsx)로.
// 기억: 단일 모드는 기기에 하나(LOOP_LSK — 프린트 · 액자가 바뀌어도 이어지게), 듀얼은 판마다(판 기억의 loop — 예전 rep: true 는 한 문항 반복).
export const LOOPS = [
  { v: "one", lab: "한 문항 반복", tag: "한 문항 반복" },
  { v: "set", lab: "세트 반복", tag: "" },
  { v: "next", lab: "이어 재생", tag: "이어 재생" },
];
export const LOOP_DEF = "set";
export const LOOP_LSK = "ash.display.loop";
const BY = Object.fromEntries(LOOPS.map((x) => [x.v, x]));
export const fixLoop = (v) => (BY[v] ? v : LOOP_DEF);
export const loopOf = (v) => BY[fixLoop(v)];
/** 누르면 다음 — 한 문항 반복 → 세트 반복 → 이어 재생 → 한 문항 반복 */
export const nextLoop = (v) => LOOPS[(LOOPS.findIndex((x) => x.v === fixLoop(v)) + 1) % LOOPS.length].v;
/** 기억에서 — loop 가 없으면 예전 rep(true = 이 문항 반복) */
export const loopFrom = (o) => fixLoop(o?.loop ?? (o?.rep === true ? "one" : LOOP_DEF));

const REP = "M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4";
/** 단추 그림(24 × 24 선) — 한 문항 반복은 고리 속 1, 세트 반복은 고리, 이어 재생은 목록 다음 화살 */
export const LOOP_IC = { one: `${REP}M10.6 10.6 12.4 9.4v5.4`, set: REP, next: "M4 6h12M4 11h12M4 16h6M13 16h8M18 13l3 3-3 3" };

/** 끝 글자에 받침이 있나(ㄹ 받침은 따로 — 「로」) */
const jong = (w) => { const s = String(w), c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c <= 11171 ? c % 28 : 0; };
const eul = (w) => (jong(w) ? "을" : "를");
const ro = (w) => { const j = jong(w); return j && j !== 8 ? "으로" : "로"; };
/** 바꿨을 때 잠깐 뜨는 말 — word: 세트를 부르는 말(프린트 · 단원 · 회차 · 유형 · 세트 · 시험) */
export function loopHint(v, word = "프린트") {
  const k = fixLoop(v);
  if (k === "one") return "이 문항만 되풀이해요";
  if (k === "set") return `이 ${word} 전체를 돌고 돌아요`;
  return `이 ${word}${eul(word)} 다 보면 다음 ${word}${ro(word)} 넘어가요`;
}
/** 단추 이름 — 「세트 반복 · 누르면 이어 재생」 */
export const loopTitle = (v, key = "") => `${loopOf(v).lab}${key ? ` (${key})` : ""} · 누르면 ${loopOf(nextLoop(v)).lab}`;
/** 차례 key 목록에서 k 다음(끝 다음은 처음 · 없으면 처음) | null */
export const nextIn = (keys, k) => (keys.length ? keys[(keys.indexOf(k) + 1) % keys.length] : null);
