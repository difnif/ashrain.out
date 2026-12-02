// scripts/qa-build.mjs — 정반합 콘텐츠 검증 + 색인(index.gen.json) 만들기
//   node scripts/qa-build.mjs            검증하고 색인을 다시 쓴다
//   node scripts/qa-build.mjs --check    검증만 — 오류가 있거나 색인이 낡았으면 exit 1
// 팩(src/shared/qa/<과목>/packs/*.txt)을 고치거나 더한 뒤에는 꼭 한 번 돌려서 색인을 함께 커밋한다.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { TYPES, LEVELS, indexText } from "../src/shared/qa/format.js";
import { SUBJECTS, subject } from "../src/shared/qa/registry.js";
import { readSubject } from "./qa-lib.mjs";

const check = process.argv.includes("--check");
let bad = false;
for (const s of SUBJECTS.filter((x) => x.ready)) {
  const { units, seeds, errors, warns, index, indexPath } = readSubject(s.id);
  const sub = subject(s.id);
  const qs = units.flatMap((u) => u.qs);
  console.log(`\n■ ${s.name}(${s.id}) — 단원 ${units.length} · 인지/이해 문항 ${units.reduce((n, u) => n + u.checks.cog.length + u.checks.comp.length, 0)} · 질문 ${qs.length}`);
  console.log("  질문: " + TYPES.map((t) => `${t} 좋음 ${qs.filter((q) => q.type === t && q.fit).length} · 아쉬움 ${qs.filter((q) => q.type === t && !q.fit).length}`).join(" | "));
  console.log("  가지: " + sub.branches.map((b) => [sub.fields[b], units.filter((u) => (u.labels.field[0] || "").startsWith(b)).length]).filter((x) => x[1]).map((x) => x.join(" ")).join(" · "));
  console.log("  수준: " + LEVELS.map((l) => `${l} ${units.filter((u) => u.labels.level.includes(l)).length}`).join(" · "));
  const used = (k) => new Set(units.flatMap((u) => u.labels[k])).size;
  console.log(`  라벨: 분야 ${used("field")} · 개념 ${used("concept")} · 인물 ${used("people")} · 단체 ${used("orgs")} · 학파 ${used("schools")} · 국가 ${used("countries")} · 시대 ${used("eras")} · 사건 ${used("events")}`);
  const into = {};
  for (const q of qs) for (const to of q.to) if (index.pending[to]) into[to] = (into[to] || 0) + 1;
  const next = Object.entries(into).sort((a, b) => b[1] - a[1]);
  const done = new Set(units.map((u) => u.id));
  console.log(`  시드 ${seeds.length}개(단원으로 쓴 것 ${seeds.filter((x) => done.has(x.id)).length}) · 준비 중 ${Object.keys(index.pending).length}개(시드 없는 backlog ${Object.keys(sub.backlog).filter((k) => !done.has(k) && !seeds.some((x) => x.id === k)).length})`);
  console.log("  다음에 쓸 차례(이어지는 질문 수): " + next.slice(0, 12).map(([k, n]) => `${k} ${n}`).join(" · "));
  if (warns.length) console.log(`  참고 ${warns.length}건: ` + warns.slice(0, 5).join(" / ") + (warns.length > 5 ? " …" : ""));
  if (errors.length) { bad = true; console.log(`  ✗ 오류 ${errors.length}건`); errors.slice(0, 40).forEach((e) => console.log("    " + e)); continue; }
  const text = indexText(index);
  if (check) {
    if (!existsSync(indexPath) || readFileSync(indexPath, "utf8") !== text) { bad = true; console.log("  ✗ 색인이 낡았어요 — node scripts/qa-build.mjs 로 다시 만들어 주세요"); }
    else console.log("  ✓ 검증 통과 · 색인 최신");
  } else { writeFileSync(indexPath, text); console.log("  ✓ 검증 통과 · 색인 씀 → " + indexPath.replace(/^.*src\//, "src/")); }
}
if (bad) process.exit(1);
