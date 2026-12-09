// ashrain.out — 「📮 채점 요청하기」 단추 — 종이에 푼 시험지 · 프린트를 쪽마다 찍어 보내면 선생님 강사도구에 바로 채점(pages/photo/AskGrade.jsx, 2026-12-09)
// 시험 페이지(학교별 모의고사 · 앱 시험 · 컨셉 문제 세트 …)마다 같은 단추. code 가 있으면 코드를 미리 넣어 연다(이름은 학생이 넣음).
import { normCode } from "../lib/testmaker";

const CSS = `
.agb { display:flex; align-items:center; gap:10px; width:100%; text-align:left; padding:11px 13px; border-radius:14px; cursor:pointer; font-family:inherit;
  border:1.5px solid color-mix(in srgb, var(--accent, #0D9488) 55%, var(--border, #DDE1E6)); background: color-mix(in srgb, var(--accent, #0D9488) 9%, var(--surface, #fff)); color: var(--text, #1F2937); }
.agb:active { transform: scale(.985); }
.agb .ic { font-size:22px; flex:none; }
.agb .tx { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.agb .tx b { font-size:14px; font-weight:800; }
.agb .tx small { font-size:11.5px; color: var(--muted, #6B7480); line-height:1.45; }
.agb .ar { color: var(--muted, #6B7480); font-size:18px; }
`;
export const askHref = (code) => `#/solve/photo/ask${normCode(code).length === 6 ? "/" + normCode(code) : ""}`;

export default function AskGradeButton({ code = "", label = "채점 요청하기", sub = "종이에 푼 시험지를 쪽마다 찍어 보내면 선생님 강사도구에 바로 채점돼서 돌아와요", style }) {
  return (
    <button type="button" className="agb" style={style} onClick={() => { location.hash = askHref(code); }}>
      <style>{CSS}</style>
      <span className="ic" aria-hidden="true">📮</span>
      <span className="tx"><b>{label}</b><small>{sub}</small></span>
      <span className="ar" aria-hidden="true">›</span>
    </button>
  );
}
