// ashrain.out — 초등 문항 그림(기본기 해설 그림 DSL)을 문항 판(ItemFigure · 해설)에 그린다 — 2026-11-30
// test_items.figure / solution.levels[].figure 의 { fn: "avdsl", args: { when: "q" | "end", it: { q, plan, lines, fig } } }
//   when "q"   = 문제 때 모습(그림을 보고 푸는 문항) · "end" = 다 푼 모습(해설)
// 그리는 코드(frames/figdsl.jsx · react-dom/server)는 처음 필요할 때 불러온다 — 그전에는 빈 글자(오류보다 침묵),
// 다 불러오면 useAvReady() 를 쓰는 화면이 다시 그린다. 생성기: elemitems/build.py (그림 DSL 은 avgen 그대로).
import { createElement, useEffect, useState } from "react";

let mod = null, loading = null, ver = 0;
const subs = new Set();

export function loadAvFig() {
  if (mod) return Promise.resolve(mod);
  if (!loading) {
    loading = Promise.all([
      import("react-dom/server"),
      import("../features/display/frames/figdsl.jsx"),
      import("../features/display/draw.jsx"),
      import("../features/display/lin10.js"),
    ]).then(([srv, fd, dr, l10]) => {
      mod = { srv, fd, dr, l10 }; ver++;
      subs.forEach((f) => { try { f(ver); } catch { /* 무시 */ } });
      return mod;
    }).catch(() => { loading = null; return null; });
  }
  return loading;
}

/** 그림 목록에 초등 그림이 있나 */
export const hasAv = (figure) => Array.isArray(figure) && figure.some((f) => f && f.fn === "avdsl");
/** 해설까지 포함해 문항에 초등 그림이 있나 */
export const itemHasAv = (item) => hasAv(item?.figure) || (item?.solution?.levels || []).some((l) => hasAv(l?.figure));

/** { when, it } → SVG 글자 ("" = 아직 못 그림) */
export function avFigHtml(args, width = 320) {
  if (!mod) { loadAvFig(); return ""; }
  try {
    const it = args?.it;
    if (!it?.fig || it.fig.kind !== "dsl") return "";
    const { FigDsl, FIG_BOX } = mod.fd;
    const P = mod.l10.l10Plan(it);
    const t = args.when === "q" ? Math.max(0, (P.plan?.[0] ?? 2000) - 1) : P.ans + 5000;
    const vb = `${FIG_BOX.x0} ${FIG_BOX.y0} ${FIG_BOX.x1 - FIG_BOX.x0} ${FIG_BOX.y1 - FIG_BOX.y0}`;
    return mod.srv.renderToStaticMarkup(
      createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: vb, width, style: { maxWidth: "100%", height: "auto" }, role: "img", "aria-label": "그림" },
        createElement(FigDsl, { it, t, C: mod.dr.PALETTE.light })),
    );
  } catch { return ""; }
}

/** 그림 코드가 다 불러와지면 다시 그리게 — need 가 false 면 아무것도 안 한다. 돌려주는 값을 memo 의존성에 넣는다 */
export function useAvReady(need = true) {
  const [v, setV] = useState(mod ? ver : 0);
  useEffect(() => {
    if (!need) return undefined;
    if (mod) { setV(ver); return undefined; }
    subs.add(setV);
    loadAvFig();
    return () => { subs.delete(setV); };
  }, [need]);
  return v;
}
