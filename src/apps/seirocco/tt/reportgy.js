// 강사도구 보고서 · 격언 그림 — 학생의 PRZ-1 코드 줄(첫 달부터, 한 줄에 한 달) → 마지막 달의 격언 · 그림(시록고 격언 도우미와 같은 고르기 · 같은 그림)
// 코드 형식: 프로젝트 문서 SPEC-프리즘코드-PRZ1-코드북 · 고르기: gyeokeon/gyPick.js · 그림: gyeokeon/gyScene.js
// 정답률은 그림에도 문장에도 넣지 않는다(격언 도우미 원칙). 같은 코드면 같은 격언 · 같은 그림.
import { monthsFromCodes } from "../gyeokeon/codeline.js";
import { pickMonths, fillReport, dominantType } from "../gyeokeon/gyPick.js";
import { drawScene } from "../gyeokeon/gyScene.js";

// codes = 코드 줄 글, entries = gyeokeon.v2.json 의 entries → null | {svg, label, eum, src, story, kid, report, short, nMonths, type, who, id}
export function gyeokeonOf(codes, entries) {
  if (!codes || !String(codes).trim() || !entries?.length) return null;
  const { students, errors } = monthsFromCodes(codes);
  if (errors.length) throw new Error(`격언 그림 코드 ${errors[0].line}번째 줄: ${errors[0].error}`);
  if (students.length !== 1) throw new Error(students.length ? "격언 그림 코드에 학생이 둘 이상이에요" : "격언 그림 코드를 못 읽었어요");
  const st = students[0];
  const picks = pickMonths(st.short, st.months, entries);
  const e = picks[picks.length - 1].entry, m = st.months[st.months.length - 1];
  const svg = drawScene(e, { months: st.months, cum: m.cum, R: m.R, name: st.short, label: m.label, nth: m.nth });
  return { id: e.id, svg, label: e.label, eum: e.label_eum, src: e.src, story: e.story, kid: e.kid, report: fillReport(e, st.short, m.cum),
    short: st.short, nMonths: st.months.length, type: dominantType(m.S), who: m.who, monthLabel: m.label };
}
