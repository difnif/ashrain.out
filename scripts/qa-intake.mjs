// scripts/qa-intake.mjs — 바깥 모델(제미나이 등)이 쓴 단원 받아들이기
//   node scripts/qa-intake.mjs [과목=sci]
// src/shared/qa/<과목>/incoming/ 의 *.txt · *.md 를 읽어 단원(=== id | 제목)마다:
//   ① 시드가 있는지 · 아직 안 쓴 단원인지  ② 라벨 · 제목은 시드 것으로 덮어쓴다
//   ③ 이어짐(->)에서 없는 곳은 지운다      ④ 형식 · 사전 검증(format.validate) + 대량 기준(seeds.checkBulk)
//   통과 → packs/gen-<가지>-NN.txt 에 덧붙임(팩 하나에 8단원)   반려 → incoming/_rejected/<id>.txt (맨 위 // 사유, 고쳐서 incoming에 다시 넣으면 된다)
// 다 읽은 incoming 파일은 지운다. 끝에 색인을 다시 쓴다. 반려가 있어도 exit 0 (워크플로가 통과분을 커밋하게).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, unlinkSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { parsePack, validate, serializeUnit, indexText } from "../src/shared/qa/format.js";
import { checkBulk } from "../src/shared/qa/seeds.js";
import { PEOPLE } from "../src/shared/qa/labels.js";
import { QA_DIR, readPacks, readSeeds, fullRegistry, readSubject } from "./qa-lib.mjs";

const SID = process.argv[2] || "sci";
const IN = join(QA_DIR, SID, "incoming"), REJ = join(IN, "_rejected"), PACKS = join(QA_DIR, SID, "packs");
const PER_PACK = 8;
const names = Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v[0]]));

// 모델 출력 다듬기: 코드 울타리 · 마크다운 굵게 · 머리 앞 잡글을 걷어 내고 단원 덩어리로 나눈다
function chunks(text) {
  const lines = text.replace(/\r/g, "").split("\n")
    .filter((l) => !/^\s*```/.test(l))
    .map((l) => l.replace(/^\s*\*\*(.*)\*\*\s*$/, "$1").replace(/^#+\s*(?====)/, ""));
  const out = []; let cur = null;
  for (const l of lines) {
    if (/^\s*===/.test(l)) { cur = [l.trim()]; out.push(cur); }
    else if (cur) cur.push(l);
  }
  return out.map((c) => c.join("\n").trim() + "\n");
}

const files = existsSync(IN) ? readdirSync(IN).filter((f) => /\.(txt|md)$/.test(f)).sort() : [];
if (!files.length) { console.log("incoming이 비어 있어요"); process.exit(0); }

const { units } = readPacks(SID), { seeds } = readSeeds(SID);
const seedBy = Object.fromEntries(seeds.map((s) => [s.id, s]));
const reg = fullRegistry(SID, seeds);
const have = new Set(units.map((u) => u.id));
const passed = [], rejected = [];

const reject = (id, text, why) => {
  mkdirSync(REJ, { recursive: true });
  writeFileSync(join(REJ, `${id}.txt`), why.map((w) => `// ${w}`).join("\n") + "\n" + text);
  rejected.push([id, why]);
};

for (const f of files) {
  for (const raw of chunks(readFileSync(join(IN, f), "utf8"))) {
    const p = parsePack(raw, "incoming");
    const id = raw.match(/^===\s*([a-z0-9-]+)/)?.[1] || "no-id-" + Date.now();
    if (p.errors.length || p.units.length !== 1) { reject(id, raw, ["형식 오류", ...p.errors.slice(0, 12)]); continue; }
    const u = p.units[0], seed = seedBy[u.id];
    if (!seed) { reject(id, raw, [`시드가 없는 id: ${u.id}`]); continue; }
    if (have.has(u.id)) { reject(id, raw, [`이미 쓴 단원: ${u.id} — 고쳐 쓰려면 팩에서 직접`]); continue; }
    // 라벨 · 제목은 시드 것으로, 없는 이어짐은 지운다
    u.title = seed.title;
    u.labels = JSON.parse(JSON.stringify(seed.labels));
    const ok = (to) => to !== u.id && (have.has(to) || reg.backlog.has(to));
    const dropped = [];
    for (const q of u.qs) { const keep = q.to.filter(ok); dropped.push(...q.to.filter((t) => !ok(t))); q.to = keep; }
    // 팩 이름 정하기(가지별로 8단원씩)
    const br = (u.labels.field[0] || "sci.misc").split(".")[1] || "misc";
    let n = 1;
    while (existsSync(join(PACKS, `gen-${br}-${String(n).padStart(2, "0")}.txt`)) &&
      parsePack(readFileSync(join(PACKS, `gen-${br}-${String(n).padStart(2, "0")}.txt`), "utf8")).units.length >= PER_PACK) n++;
    const pack = `gen-${br}-${String(n).padStart(2, "0")}`;
    const text = serializeUnit(u);
    const fresh = parsePack(text, pack).units[0];
    const v = validate([...units, fresh], reg).errors.filter((e) => e.startsWith(`${pack}/${u.id}:`)).map((e) => e.replace(`${pack}/${u.id}: `, ""));
    const b = checkBulk(fresh, seed, names);
    if (v.length || b.length) { reject(u.id, raw, [...v, ...b]); continue; }
    const fp = join(PACKS, `${pack}.txt`);
    appendFileSync(fp, (existsSync(fp) ? "\n" : `// 과학 · 대량 생성 (${br}) — scripts/qa-intake.mjs 가 받아들인 단원\n\n`) + text);
    units.push(fresh); have.add(u.id);
    if (existsSync(join(REJ, `${u.id}.txt`))) unlinkSync(join(REJ, `${u.id}.txt`));   // 고쳐서 다시 낸 것이 통과하면 반려 기록은 지운다
    passed.push([u.id, pack, fresh.qs.length, fresh.qs.reduce((k, q) => k + q.vars.length, 0), [...new Set(dropped)]]);
  }
  unlinkSync(join(IN, f));
}

// 색인은 팩을 다시 읽어서 쓴다(qa-build와 같은 순서가 되게)
const S = readSubject(SID);
writeFileSync(S.indexPath, indexText(S.index));
if (S.errors.length) { console.log("✗ 받아들인 뒤 전체 검증 오류 — 확인 필요"); S.errors.slice(0, 20).forEach((e) => console.log("  " + e)); }
console.log(`받아들임 ${passed.length} · 반려 ${rejected.length}`);
for (const [id, pack, nq, nv, dr] of passed) console.log(`  ✓ ${id} → ${pack} (질문 ${nq} · 다른 표현 ${nv}${dr.length ? " · 지운 이어짐 " + dr.join(" ") : ""})`);
for (const [id, why] of rejected) console.log(`  ✗ ${id}: ${why.slice(0, 4).join(" / ")}${why.length > 4 ? " …" : ""}`);
