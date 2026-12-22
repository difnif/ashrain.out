// 강사도구 보고서 · 격언 그림 — 학생의 PRZ-1 코드 줄(첫 달부터, 한 줄에 한 달) → 마지막 달의 격언 · 그림(시록고 격언 도우미와 같은 고르기 · 같은 그림)
// 코드 형식: 프로젝트 문서 SPEC-프리즘코드-PRZ1-코드북 · 고르기: gyeokeon/gyPick.js · 그림: gyeokeon/gyScene.js
// 정답률은 그림에도 문장에도 넣지 않는다(격언 도우미 원칙). 같은 코드면 같은 격언 · 같은 그림.
import { monthsFromCodes } from "../gyeokeon/codeline.js";
import { pickMonths, fillReport, dominantType } from "../gyeokeon/gyPick.js";
import { drawScene, drawRing, ringGeom, sceneLayers } from "../gyeokeon/gyScene.js";

// codes = 코드 줄 글, entries = gyeokeon.v2.json 의 entries → null | {svg, label, eum, src, story, kid, report, short, nMonths, type, who, id, …}
//   ring · geom  가운데 원만 크게(3쪽 「원 읽는 법」) — 그림 속 원과 같은 원
//   pub          상세 보고서(웹)가 그림을 다시 그리고 움직이는 데 쓰는 것 — 격언 항목의 보이는 칸 + 달마다 {label, nth, who, seen, type, R, cum}.
//                코드 줄(정답률 밴드가 든 글)과 스펙트럼 값은 넣지 않는다.
export function gyeokeonOf(codes, entries) {
  if (!codes || !String(codes).trim() || !entries?.length) return null;
  const { students, errors } = monthsFromCodes(codes);
  if (errors.length) throw new Error(`격언 그림 코드 ${errors[0].line}번째 줄: ${errors[0].error}`);
  if (students.length !== 1) throw new Error(students.length ? "격언 그림 코드에 학생이 둘 이상이에요" : "격언 그림 코드를 못 읽었어요");
  const st = students[0];
  const picks = pickMonths(st.short, st.months, entries);
  const e = picks[picks.length - 1].entry, m = st.months[st.months.length - 1];
  const o = { months: st.months, cum: m.cum, R: m.R, name: st.short, label: m.label, nth: m.nth };
  const svg = drawScene(e, o);
  const ro = { months: st.months, name: st.short, label: m.label, entryId: e.id }, geom = ringGeom(ro);
  const months = st.months.map((x) => ({ label: x.label, nth: x.nth, who: x.who, seen: !!x.seen, type: dominantType(x.S || {}), R: x.R, cum: x.cum }));
  return { id: e.id, svg, label: e.label, eum: e.label_eum, src: e.src, story: e.story, kid: e.kid, report: fillReport(e, st.short, m.cum),
    short: st.short, nMonths: st.months.length, type: dominantType(m.S), who: m.who, monthLabel: m.label,
    cum: m.cum, firstLabel: st.months[0].label, circle: e.scene?.circle || "", grows: e.scene?.grows || "", months,
    ring: drawRing({ ...ro, view: geom.R + 6, wash: sceneLayers(e, o).wash }), geom,
    pub: { entry: pubEntry(e), months, name: st.short } };
}

/** 격언 항목에서 학부모 화면에 보이는 칸만 */
export const pubEntry = (e) => ({ id: e.id, label: e.label, label_eum: e.label_eum, label_kind: e.label_kind, text: e.text, eum: e.eum, meaning: e.meaning,
  src: e.src, story: e.story, kid: e.kid, primary: e.primary, scene: e.scene });

/** pub.months → 그림 엔진이 읽는 달 기록(S 는 주 유형 하나만 1 — dominantType 이 같은 값을 낸다) */
export const pubMonths = (months) => (months || []).map((x) => ({ ...x, S: x.type ? { [x.type]: 1 } : {} }));

/** 상세 보고서(웹)에서 그림을 다시 그릴 때의 옵션 — gyeokeonOf 가 그린 것과 같은 그림이 나온다 */
export function pubSceneOpts(pub, theme = "light") {
  const months = pubMonths(pub.months), m = months[months.length - 1];
  return { months, cum: m.cum, R: m.R, name: pub.name, label: m.label, nth: m.nth, theme };
}
