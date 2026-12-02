// scripts/qa-lib.mjs — 정반합 콘텐츠를 node에서 읽기 (검증 스크립트 · 테스트 공용)
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parsePack, validate, buildIndex } from "../src/shared/qa/format.js";
import { registryFor, checkRegistry } from "../src/shared/qa/registry.js";

export const QA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "shared", "qa");

// 과목의 팩을 모두 읽어 검증까지 → { units, errors, warns, index, indexPath }
export function readSubject(id) {
  const dir = join(QA_DIR, id, "packs");
  const units = [], errors = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".txt")).sort()) {
    const r = parsePack(readFileSync(join(dir, f), "utf8"), f.replace(/\.txt$/, ""));
    units.push(...r.units);
    errors.push(...r.errors);
  }
  const v = validate(units, registryFor(id));
  errors.push(...checkRegistry(id), ...v.errors);
  return { units, errors, warns: v.warns, index: buildIndex(units), indexPath: join(QA_DIR, id, "index.gen.json") };
}
