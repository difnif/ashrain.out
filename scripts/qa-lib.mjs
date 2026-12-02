// scripts/qa-lib.mjs — 정반합 콘텐츠를 node에서 읽기 (검증 스크립트 · 받아들이기 · 테스트 공용)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parsePack, validate, buildIndex } from "../src/shared/qa/format.js";
import { parseSeeds, validateSeeds } from "../src/shared/qa/seeds.js";
import { registryFor, checkRegistry, subject } from "../src/shared/qa/registry.js";

export const QA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "shared", "qa");
const txts = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".txt")).sort() : []);

export function readPacks(id) {
  const dir = join(QA_DIR, id, "packs"), units = [], errors = [];
  for (const f of txts(dir)) {
    const r = parsePack(readFileSync(join(dir, f), "utf8"), f.replace(/\.txt$/, ""));
    units.push(...r.units); errors.push(...r.errors);
  }
  return { units, errors };
}
export function readSeeds(id) {
  const dir = join(QA_DIR, id, "seeds"), seeds = [], errors = [];
  for (const f of txts(dir)) {
    const r = parseSeeds(readFileSync(join(dir, f), "utf8"), f.replace(/\.txt$/, ""));
    seeds.push(...r.seeds); errors.push(...r.errors);
  }
  return { seeds, errors };
}

// 검증에 쓰는 사전 + 아직 안 쓴 단원(backlog + 시드) + 시드의 갈래
export function fullRegistry(id, seeds) {
  const reg = registryFor(id);
  reg.backlog = new Set([...reg.backlog, ...seeds.map((s) => s.id)]);
  reg.edges = Object.fromEntries(seeds.map((s) => [s.id, s.to]));
  return reg;
}
export function pendingOf(id, seeds) {
  const p = Object.fromEntries(Object.entries(subject(id).backlog).map(([k, v]) => [k, [v[0], v[1]]]));
  for (const s of seeds) p[s.id] = [s.title, s.labels.field[0] || ""];
  return p;
}

// 과목의 팩 · 시드를 모두 읽어 검증까지 → { units, seeds, errors, warns, index, indexPath }
export function readSubject(id) {
  const P = readPacks(id), S = readSeeds(id);
  const reg = fullRegistry(id, S.seeds);
  const errors = [...P.errors, ...S.errors, ...checkRegistry(id)];
  errors.push(...validateSeeds(S.seeds, reg, P.units).errors);
  const v = validate(P.units, reg);
  errors.push(...v.errors);
  return { units: P.units, seeds: S.seeds, errors, warns: v.warns, reg,
    index: buildIndex(P.units, pendingOf(id, S.seeds)), indexPath: join(QA_DIR, id, "index.gen.json") };
}
