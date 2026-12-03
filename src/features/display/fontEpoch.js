// ashrain.out — 글꼴이 늦게 와도 판서 자리를 다시 잡기 (features/display/fontEpoch.js)
// 판서 글자(draw.jsx MText)는 글자 폭을 재서 자리를 잡는다 — Pretendard 가 늦게 오면 잰 폭을 버리고 판을 다시 그린다.
// 재생 카드 두 곳(components/ConceptAv.jsx 「움직이는 예시」 · components/SceneAv.jsx 「움직이는 그림」)이 같이 쓴다.
import { useEffect, useState } from "react";
import { clearMeasureCache } from "./draw.jsx";

const PRETENDARD = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

/** 글꼴 차례 — 글꼴이 다 오면 1씩 늘어난다(그때 글자 폭 기억을 비운다) */
export function useFontEpoch() {
  const [ep, setEp] = useState(0);
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (!document.getElementById("pretendard-css")) {
      const l = document.createElement("link");
      l.id = "pretendard-css"; l.rel = "stylesheet"; l.href = PRETENDARD;
      document.head.appendChild(l);
    }
    const fonts = document.fonts;
    let live = true;
    const onDone = () => { if (!live) return; clearMeasureCache(); setEp((v) => v + 1); };
    fonts?.ready?.then(onDone).catch(() => {});
    fonts?.addEventListener?.("loadingdone", onDone);
    return () => { live = false; fonts?.removeEventListener?.("loadingdone", onDone); };
  }, []);
  return ep;
}
