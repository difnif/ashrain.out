// 초등 연습문제 행 검사 — node elemitems/check.mjs
//   ① 발문 · 방침 · 판서 · 확인의 mathir 문법 오류 0  ② 답 비어 있음 0  ③ 답을 그대로 넣으면 정답 판정(isCorrect)
//   ④ 같은 개념 안 발문+그림 겹침 0  ⑤ 개념마다 문항 수 · 난이도 1 ~ 5 분포
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseText } from "../src/lib/mathir.js";
import { isCorrect } from "../src/lib/answers.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, process.argv.includes("--dir") ? process.argv[process.argv.indexOf("--dir") + 1] : "data");
let n = 0, perr = 0, empty = 0, selfBad = 0, dup = 0;
const ex = { perr: [], selfBad: [] };
const per = {};
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const rows = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const seen = new Set();
  for (const r of rows) {
    n++;
    const c = r.concept_ids[0];
    (per[c] ||= { n: 0, d: [0, 0, 0, 0, 0] }).n++;
    per[c].d[r.difficulty - 1]++;
    const texts = [r.question, r.answer, ...r.solution.levels.flatMap((l) => (l.steps || [l.text]))];
    for (const t of texts) {
      const e = parseText(String(t || "")).errs;
      if (e.length) { perr++; if (ex.perr.length < 5) ex.perr.push([r.item_key, t, e[0]]); break; }
    }
    if (!String(r.answer || "").trim()) empty++;
    if (!isCorrect(r, r.answer)) { selfBad++; if (ex.selfBad.length < 8) ex.selfBad.push([r.item_key, r.answer]); }
    const k = c + "|" + r.question + "|" + JSON.stringify(r.figure);
    if (seen.has(k)) dup++; seen.add(k);
  }
}
const thin = Object.entries(per).filter(([, v]) => v.n < 150);
console.log(JSON.stringify({ n, concepts: Object.keys(per).length, perr, empty, selfBad, dup, thin, ex }, null, 1));
if (perr || empty || selfBad || dup) process.exit(1);
