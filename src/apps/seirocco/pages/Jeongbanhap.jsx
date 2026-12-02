// 시록고 정반합 — 질문으로 배우기 (#/jbh · #/jbh/<단원id>, 더보기에서). 화면 · 콘텐츠 · 기록은 src/shared/qa (앱 공용)
import QaApp from "../../../shared/qa/QaApp";

export default function Jeongbanhap({ param }) {
  return <QaApp app="seirocco" route="jbh" param={param} />;
}
