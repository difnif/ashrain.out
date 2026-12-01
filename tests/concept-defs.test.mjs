// node tests/concept-defs.test.mjs — 개념 카드 「📘 교과서 정의」 단락(public/concept-defs/*.json · defgen/) 검산. 실패 시 exit 1.
// 파일: 학기마다 { v: 1, unit, count, items: { 개념 id: 단락 } } · 파일 이름 = 학기 · count = 개념 수 · 개념 id 가 그 학기 것.
// 단락: id "def" · type text · src "def" · 이름 「교과서 정의」 또는 「교과서 정리」 · 정의 문장 1 ~ 6줄 · 접기 칸 5개(차례 · id 고정) ·
//       🔗 칸의 단추는 개념 id 꼴이고 자기 자신이 아님 · 표가 있으면 칸 수가 머리와 같고 머리에 ** · == 가 없다(머리는 꾸밈 없이 그려진다).
// 글자: 빈 줄 없음 · ** · == 짝 · ASCII 빼기 · * 곱하기 없음 · 초등 · 중1 · 중2 에 √ 없음 · 한 줄 260자(표 칸 120자) 안 · [[ ]] 없음.
// 자리: withDefBlock 이 앞 네 단락 안의 정의 단락들(이름이 「핵심 정의」인 글 단락 포함) 바로 뒤 → 「왜 필요할까?」 바로 뒤 → 첫 단락 뒤에 끼우고, 이미 있으면 그대로 둔다.
// 생성기와 같은지: python3 이 있으면 defgen/build.py check-data 가 통과하고, 자료로 다시 만든 단락이 파일과 같다.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defPosition, defUnitOf, withDefBlock } from "../src/lib/conceptDefs.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.message}`); }
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DIR = path.join(ROOT, "public", "concept-defs");
const FILES = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort() : [];
const PANEL_IDS = ["dword", "dpoint", "dprior", "dconfuse", "dmath"];
const ID_RE = /^(e[1-6]-[12]-\d{2}|m[1-3]-[12]-\d{2}|h[1-3]-[1-3]-\d{2})$/;

function lineBad(u, s, limit = 260) {
  if (typeof s !== "string" || !s.trim()) return "빈 줄";
  if ((s.split("**").length - 1) % 2) return "** 짝";
  if ((s.split("==").length - 1) % 2) return "== 짝";
  if (/(^|[\s(=,])-(\d|[a-zA-Z])/.test(s) || s.includes(" - ")) return "ASCII 빼기";
  if (/\d\s*\*\s*\d/.test(s.replaceAll("**", ""))) return "* 곱하기";
  if ((u[0] === "e" || u.startsWith("m1") || u.startsWith("m2")) && s.includes("√")) return "√";
  if (s.length > limit) return `너무 김 ${s.length}`;
  if (s.includes("[[")) return "[[ ]]";
  return null;
}

test("학기 파일이 하나 이상 있다", () => assert.ok(FILES.length >= 1, "public/concept-defs/*.json 없음"));

let total = 0;
for (const f of FILES) {
  const u = f.replace(/\.json$/, "");
  const j = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
  test(`${u} — 파일 머리 · 개념 id`, () => {
    assert.equal(j.v, 1);
    assert.equal(j.unit, u);
    const ids = Object.keys(j.items);
    assert.equal(j.count, ids.length);
    for (const id of ids) assert.equal(defUnitOf(id), u, `${id} 는 ${u} 개념이 아님`);
  });
  test(`${u} — 단락 꼴 · 글자 규칙`, () => {
    const bad = [];
    for (const [id, b] of Object.entries(j.items)) {
      total++;
      if (b.id !== "def" || b.type !== "text" || b.src !== "def") bad.push(`${id}: id · type · src`);
      if (!["교과서 정의", "교과서 정리"].includes(b.label)) bad.push(`${id}: 이름 ${b.label}`);
      if (!Array.isArray(b.lines) || b.lines.length < 1 || b.lines.length > 6) bad.push(`${id}: 정의 줄 수`);
      const ps = b.panels || [];
      if (ps.map((p) => p.id).join() !== PANEL_IDS.join()) bad.push(`${id}: 접기 칸 차례 ${ps.map((p) => p.id)}`);
      for (const p of ps) {
        if (!p.title || !Array.isArray(p.lines) || !p.lines.length) bad.push(`${id}/${p.id}: 제목 · 줄`);
        for (const s of p.lines || []) { const e = lineBad(u, s); if (e) bad.push(`${id}/${p.id}: ${e} «${String(s).slice(0, 24)}»`); }
        if (p.kind === "table") {
          const hd = p.table?.headers || [];
          if (hd.length < 2 || hd.length > 4) bad.push(`${id}: 표 머리 ${hd.length}칸`);
          if (hd.some((h) => /\*\*|==/.test(h))) bad.push(`${id}: 표 머리에 꾸밈(** · ==) — 머리는 글 그대로 보인다`);
          for (const r of p.table?.rows || []) {
            if (r.length !== hd.length) bad.push(`${id}: 표 칸 수`);
            for (const c of r) { const e = lineBad(u, c, 120); if (e) bad.push(`${id}: 표 ${e}`); }
          }
        }
      }
      for (const s of b.lines || []) { const e = lineBad(u, s); if (e) bad.push(`${id}: ${e} «${String(s).slice(0, 24)}»`); }
      const links = ps.find((p) => p.id === "dprior")?.links || [];
      if (links.length < (id.startsWith("e1-1-") ? 0 : 1) || links.length > 4) bad.push(`${id}: 단추 ${links.length}개`); // 초1-1 첫 개념은 앞선 개념이 없어 0개도 된다
      for (const l of links) if (!ID_RE.test(l.id) || l.id === id || !l.label) bad.push(`${id}: 단추 ${l.id}`);
    }
    assert.deepEqual(bad, []);
  });
}

test("자리 — 정의 단락들 뒤 · 「왜 필요할까?」 뒤 · 첫 단락 뒤", () => {
  const D = { id: "def", type: "text", src: "def", lines: ["x"] };
  const a = [{ id: "b1", type: "text", label: "왜 필요할까?" }, { id: "b2", type: "definition" }, { id: "b3", type: "definition" }, { id: "b4", type: "text" }];
  assert.deepEqual(withDefBlock(a, D).map((b) => b.id), ["b1", "b2", "b3", "def", "b4"]);
  const b = [{ id: "b1", type: "text", label: "왜 필요할까?" }, { id: "b2", type: "text" }, { id: "b7", type: "text", label: "왜 그럴까?" }];
  assert.deepEqual(withDefBlock(b, D).map((x) => x.id), ["b1", "def", "b2", "b7"]);
  const c = [{ id: "b1", type: "text", label: "왜 필요할까?" }, { id: "b2", type: "text", label: "📖 낱말 풀이" }, { id: "b3", type: "definition" }, { id: "b4", type: "text" }];
  assert.deepEqual(withDefBlock(c, D).map((x) => x.id), ["b1", "b2", "b3", "def", "b4"]);
  const d = [{ id: "b1", type: "text", label: "왜 필요할까?" }, { id: "b2", type: "text", label: "핵심 정의" }, { id: "b3", type: "text", label: "근호로 나타내기" }];
  assert.deepEqual(withDefBlock(d, D).map((x) => x.id), ["b1", "b2", "def", "b3"], "이름이 「핵심 정의」인 글 단락도 정의 단락으로 본다");
  assert.equal(defPosition([{ id: "b1", type: "text" }, { id: "b2", type: "text" }]), 1);
  assert.equal(defPosition([]), 0);
  const has = [{ id: "b1", type: "text" }, { id: "b9", type: "text", src: "def" }];
  assert.equal(withDefBlock(has, D), has);
  assert.equal(withDefBlock(a, null), a);
});

test("개념 id → 학기", () => {
  assert.equal(defUnitOf("m2-1-12"), "m2-1");
  assert.equal(defUnitOf("e3-2-51"), "e3-2");
  assert.equal(defUnitOf("h3-3-07"), "h3-3");
  assert.equal(defUnitOf("m2-1"), null);
  assert.equal(defUnitOf(null), null);
});

const PYENV = { ...process.env, PYTHONDONTWRITEBYTECODE: "1" };   // defgen/__pycache__ 를 남기지 않는다
let py = null;
try { execFileSync("python3", ["--version"], { stdio: "ignore" }); py = "python3"; } catch { /* python 없음 — 생성기 비교는 건너뛴다 */ }
if (py) {
  test("생성기 자료 검사(defgen/build.py check-data)", () => {
    execFileSync(py, [path.join(ROOT, "defgen", "build.py"), "check-data"], { stdio: "pipe", env: PYENV });
  });
  test("파일 = 자료로 다시 만든 단락", () => {
    const code = "import json,sys; sys.path.insert(0,'defgen'); import build as B\n" +
      "print(json.dumps({u: {c: B.block(d) for c, d in B.load(u).items()} for u in B.UNITS if B.load(u)}, ensure_ascii=False))";
    const want = JSON.parse(execFileSync(py, ["-c", code], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20, env: PYENV }));
    const have = Object.fromEntries(FILES.map((f) => [f.replace(/\.json$/, ""), JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")).items]));
    assert.deepEqual(Object.keys(have).sort(), Object.keys(want).sort(), "자료가 있는 학기와 파일이 있는 학기가 다름 — python3 defgen/build.py build");
    for (const u of Object.keys(want)) assert.deepEqual(have[u], want[u], `${u} 파일이 자료와 다름 — python3 defgen/build.py build`);
  });
}

console.log(`\n${n - failed}/${n} 통과 · 단락 ${total}개`);
if (failed) process.exit(1);
