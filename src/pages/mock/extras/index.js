// ashrain.out — 학교별 모의고사 「해설 영상」 덧장면 — 시험마다 따로 만든 그림 해설을 판서 장면 앞에 끼운다 (mockScenes.jsx 가 부른다)
// 시험 자료(exam.json)는 버킷에서 오지만, 그림 · 애니메이션 해설은 앱에 들어 있다 — 시험 id 로 찾는다.
//   munjeong-2026-2f-w02 서술형 연습 — 고사성어 20: 문항마다 한자 풀이 · 이야기 · 그림으로 풀기(./gosa20.jsx)
//   munjeong-2026-2f-w03 서술형 연습 — 경전 · 사기 고사 12 (심화): 같은 세 장면(데이터 ./deep12-data.js)
import { GOSA20_EXAM, DEEP12_EXAM, gosaScenes } from "./gosa20.jsx";

const EXTRAS = { [GOSA20_EXAM]: gosaScenes, [DEEP12_EXAM]: gosaScenes };

/** 이 문항 앞에 넣을 덧장면(없으면 []) — base: 그 문항의 판서 장면 */
export function extraScenes(exam, it, sp, lv, base) {
  const fn = exam && EXTRAS[exam.id];
  return fn && it.kind === "sa" ? fn(exam, it, sp, lv, base) : [];
}
export const hasExtras = (id) => !!EXTRAS[id];
