// elemitems/figs.mjs 가 esbuild 로 묶어 node 에서 돌린다 — 기본기 해설 그림 DSL(frames/figdsl.jsx)을 한지 팔레트 SVG 글자로 굽는다.
import { renderToStaticMarkup } from "react-dom/server";
import { FigDsl, FIG_BOX } from "../src/features/display/frames/figdsl.jsx";
import { PALETTE } from "../src/features/display/draw.jsx";
import { l10Plan } from "../src/features/display/lin10.js";
import fs from "node:fs";

const [, , inFile, outFile] = process.argv;
const list = JSON.parse(fs.readFileSync(inFile, "utf8"));
const C = PALETTE.light;
const out = {};
let bad = 0;
for (const { key, when, it } of list) {
  try {
    const P = l10Plan(it);
    const t = when === "q" ? Math.max(0, (P.plan?.[0] ?? 2000) - 1) : P.ans + 5000;
    // 그린 요소의 테두리로 보기 상자를 좁힌다(빈 여백 없이) — 먼저 전체 상자로 한 번 그린다
    const VB = `${FIG_BOX.x0} ${FIG_BOX.y0} ${FIG_BOX.x1 - FIG_BOX.x0} ${FIG_BOX.y1 - FIG_BOX.y0}`;
    let svg = renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" viewBox={VB} width="320" role="img"><FigDsl it={it} t={t} C={C} /></svg>);
    svg = svg.replace(/(\d+\.\d{2})\d+/g, "$1");          // 소수 둘째 자리까지 — 크기를 줄인다
    if (!/<(path|line|rect|circle|polygon|polyline|text)\b/.test(svg)) { bad++; continue; }
    (out[key] ||= {})[when] = svg;
  } catch (e) { bad++; }
}
fs.writeFileSync(outFile, JSON.stringify(out));
console.log("svg", Object.keys(out).length, "bad", bad);
