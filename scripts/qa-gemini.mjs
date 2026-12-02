// scripts/qa-gemini.mjs — 바깥 모델에 넘길 다음 시드 묶음 찍기
//   node scripts/qa-gemini.mjs [묶음 크기=3] [가지 접두=sci]     예) node scripts/qa-gemini.mjs 3 sci.phys
// 아직 단원이 없고 incoming/_rejected 에도 없는 시드를, 기초에 가까운(수준이 낮은) 것부터 골라 그대로 찍는다.
// 지시서는 src/shared/qa/GEMINI.md — 제미나이 Gem의 지침에 한 번 넣어 두고, 여기서 찍힌 시드 블록만 붙여 넣으면 된다.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { LEVELS } from "../src/shared/qa/format.js";
import { QA_DIR, readPacks, readSeeds } from "./qa-lib.mjs";

const n = Number(process.argv[2] || 3), pre = process.argv[3] || "sci";
const sid = pre.split(".")[0];
const { units } = readPacks(sid), { seeds } = readSeeds(sid);
const have = new Set(units.map((u) => u.id));
const rej = join(QA_DIR, sid, "incoming", "_rejected");
const out = new Set(existsSync(rej) ? readdirSync(rej).map((f) => f.replace(/\.txt$/, "")) : []);
const todo = seeds.filter((s) => !have.has(s.id) && !out.has(s.id) && (s.labels.field[0] || "").startsWith(pre))
  .sort((a, b) => LEVELS.indexOf(a.labels.level[0]) - LEVELS.indexOf(b.labels.level[0]));
const raw = Object.fromEntries(readdirSync(join(QA_DIR, sid, "seeds")).filter((f) => f.endsWith(".txt"))
  .flatMap((f) => readFileSync(join(QA_DIR, sid, "seeds", f), "utf8").split(/\n(?=@)/).map((b) => [b.match(/^@\s*([a-z0-9-]+)/)?.[1], b.trim()])));
console.log(`// 남은 시드 ${todo.length}개 (${pre}) — 이번 묶음 ${Math.min(n, todo.length)}개\n`);
console.log(todo.slice(0, n).map((s) => raw[s.id]).join("\n\n"));
