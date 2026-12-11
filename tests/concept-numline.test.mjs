// node tests/concept-numline.test.mjs — 개념 카드 「수직선 세트」(kind numline · 2026-12-11) 검산. 실패 시 exit 1.
// ① 자료 public/concept-numline/m1-1.json: 대소 60세트(묶음 5) · 절댓값 사례 30(묶음 5) · 번호 차례 · 수가 수직선 범위 안
// ② 60세트: 범위 띠를 부등호로 다시 쓰면(문장 · 부등호에 쓰인 모양으로) 카드의 부등호와 글자까지 같다 — 「또는」은 띠 둘
// ③ 사례 30: 답 점(빨강)이 답과 같다(목록 · 개수) · 1묶음은 주어진 수의 절댓값 = 답 · 지운 후보는 답에 없다
// ④ 수직선 좌표(lib/numline.js nlGeom): 모든 수가 유한 · 축 안 · 점 글자는 같은 층에서 가로로 안 겹침 · 눈금 수
// ⑤ 그리기(components/NumLinePanel.jsx): 두 세트 × 두 테마 — 카드 90장 · 수직선 90장 · NaN 없음 · 테마마다 색이 다름
// ⑥ 개념 화면 연결: Panels 가 kind numline 을 그린다 · 패널 src 학기 읽기 · SQL(바꾸기 · 되돌리기) 파일이 같은 src 를 쓴다
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

let n = 0, failed = 0;
async function test(name, fn) {
  n++;
  try { await fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.stack?.split("\n").slice(0, 3).join("\n   ") || e.message}`); }
}
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const D = JSON.parse(fs.readFileSync(path.join(ROOT, "public/concept-numline/m1-1.json"), "utf8"));
const { nlGeom, numVal, segText, labelWidth, mathParts } = await import(pathToFileURL(path.join(ROOT, "src/lib/numline.js")).href);

const NUM = /[−+]?(?:\d+\{\d+\/\d+\}|\{\d+\/\d+\}|\d+(?:\.\d+)?)/g;
/** 무대 글자 수 → 실수 */
const valOf = (t) => {
  const s = t.startsWith("−") || t.startsWith("-") ? -1 : 1, u = t.replace(/^[−+-]/, "");
  const m = u.match(/^(\d*)\{(\d+)\/(\d+)\}$/);
  return s * (m ? Number(m[1] || 0) + Number(m[2]) / Number(m[3]) : Number(u));
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const intText = (v) => (v < 0 ? `−${-v}` : String(v));
const SETS = D.sets["m1-1-14-sets"], CASES = D.sets["m1-1-12-cases"];
const all = (set) => set.groups.flatMap((g) => g.items);

await test("자료: 대소 60세트(한쪽 범위 12 · 같음 포함 12 · 두 조건 18 · 또는 12 · 절댓값 6) · 절댓값 사례 30(묶음마다 6) · 번호 차례 · 수가 범위 안", () => {
  assert.equal(D.unit, "m1-1");
  assert.deepEqual(SETS.groups.map((g) => [g.h, g.items.length]), [["한쪽 범위", 12], ["같음 포함", 12], ["두 조건", 18], ["또는", 12], ["절댓값", 6]]);
  assert.deepEqual(CASES.groups.map((g) => g.items.length), [6, 6, 6, 6, 6]);
  assert.deepEqual(all(SETS).map((x) => x.no), Array.from({ length: 60 }, (_, i) => i + 1));
  assert.deepEqual(all(CASES).map((x) => x.no), Array.from({ length: 30 }, (_, i) => i + 1));
  for (const it of [...all(SETS), ...all(CASES)]) {
    const { lo, hi } = it.nl;
    assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo < hi, `범위 ${it.no}`);
    const vs = [...(it.nl.segs || []).flatMap((s) => [s[0], s[2]]), ...(it.nl.dots || []).map((d) => d[0]), ...(it.nl.arcs || []).flatMap((a) => [a[0], a[1]])]
      .filter((v) => v != null).map(numVal);
    for (const v of vs) assert.ok(v >= lo && v <= hi, `${it.no}: ${v} 가 [${lo}, ${hi}] 밖`);
    assert.ok(it.s && it.a, `글자 ${it.no}`);
  }
});

await test("60세트: 범위 띠 → 부등호(문장 · 부등호에 쓰인 모양) = 카드의 부등호 · 「또는」은 띠 둘 · 두 조건은 작은 수가 왼쪽", () => {
  let or = 0;
  for (const it of all(SETS)) {
    const disp = new Map();
    for (const t of `${it.s} ${it.a}`.match(NUM) || []) { const v = valOf(t); if (![...disp.keys()].some((k) => near(k, v))) disp.set(v, t.replace(/^\+/, "")); }
    const fmt = (v) => { const x = numVal(v); for (const [k, t] of disp) if (near(k, x)) return t; return intText(x); };
    const txt = it.nl.segs.map((s) => segText(s, fmt)).join(" 또는 ");
    assert.equal(txt, it.a, `예시 ${it.no}`);
    if (it.nl.segs.length === 2) { or++; assert.ok(it.a.includes("또는")); }
    for (const [a, , b] of it.nl.segs) if (a != null && b != null) assert.ok(numVal(a) < numVal(b), `예시 ${it.no}: 작은 수가 왼쪽`);
  }
  assert.equal(or, 12 + 3, "띠가 둘인 세트 — 또는 12 + 절댓값 3(…보다 크다 · … 이상이다 · … 이상 … 미만이다)");
});

await test("사례 30: 답 점 = 답(목록 · 개수) · 1묶음은 |주어진 수| = 답 · 지운 후보는 답에 없음", () => {
  for (const [gi, g] of CASES.groups.entries()) for (const it of g.items) {
    const dots = it.nl.dots || [];
    const red = dots.filter((d) => d[1] === "r").map((d) => numVal(d[0])).sort((a, b) => a - b);
    const gone = dots.filter((d) => d[1] === "o").map((d) => numVal(d[0]));
    if (gi === 0) {                                        // 절댓값 구하기 — 주어진 수(보라)의 거리
      assert.equal(red.length, 0, `사례 ${it.no}: 1묶음은 답 점 없음`);
      const given = dots.filter((d) => d[1] === "f").map((d) => numVal(d[0]));
      if (given.length === 1) assert.ok(near(Math.abs(given[0]), valOf(it.a)), `사례 ${it.no}: |${given[0]}| ≠ ${it.a}`);
      continue;
    }
    const m = it.a.match(/^(\d+)개$/);
    if (m) assert.equal(red.length, Number(m[1]), `사례 ${it.no}: 개수`);
    else {
      const ans = (it.a.match(NUM) || []).map(valOf).sort((a, b) => a - b);
      assert.equal(ans.length, red.length, `사례 ${it.no}: 답 수`);
      ans.forEach((v, i) => assert.ok(near(v, red[i]), `사례 ${it.no}: ${v} ≠ ${red[i]}`));
    }
    for (const v of gone) assert.ok(!red.some((r) => near(r, v)), `사례 ${it.no}: 지운 후보가 답에`);
  }
});

await test("수직선 좌표: 모든 수가 유한 · 축 안 · 점 글자는 같은 층에서 안 겹침 · 눈금 = 범위 + 1 · 0 은 글자 · 높이 > 축", () => {
  for (const it of [...all(SETS), ...all(CASES)]) {
    const G = nlGeom(it.nl);
    const nums = JSON.stringify(G).match(/-?\d+(\.\d+)?(e-?\d+)?|NaN|null|Infinity/g) || [];
    assert.ok(!/NaN|Infinity/.test(JSON.stringify(G)), `${it.no}: NaN`);
    assert.ok(nums.length > 0);
    assert.equal(G.ticks.length, it.nl.hi - it.nl.lo + 1);
    assert.ok(G.ticks.some((t) => t.v === 0 ? t.lab === "0" : true));
    for (const d of G.dots) assert.ok(d.x >= G.x0 - 0.01 && d.x <= G.x1 + 0.01, `${it.no}: 점 밖`);
    for (const b of G.bands) assert.ok(b.xa < b.xb, `${it.no}: 띠 방향`);
    const byLv = new Map();
    for (const d of G.dots.filter((x) => x.lab)) {
      const w = labelWidth(d.lab, 14), seg = [d.x - w / 2, d.x + w / 2];
      const k = `${d.x}|${d.lab}`;
      const row = byLv.get(d.lv) || [];
      for (const [a, b, kk] of row) if (kk !== k) assert.ok(seg[1] <= a + 1 || seg[0] >= b - 1, `${it.no}: 점 글자 겹침 ${d.lab}`);
      row.push([...seg, k]);
      byLv.set(d.lv, row);
      assert.ok(d.ly < G.ay - 10, `${it.no}: 글자가 점 위`);
    }
    assert.ok(G.H > G.ay + 20, `${it.no}: 높이`);
  }
});

await test("글자 조각: 분수 · 대분수 · 변수 x a", () => {
  assert.deepEqual(mathParts("x는 −{5/2} 이하"), [{ v: "x" }, { t: "는 " }, { sg: "−", w: "", n: "5", d: "2" }, { t: " 이하" }]);
  assert.deepEqual(mathParts("2{1/3}"), [{ sg: "", w: "2", n: "1", d: "3" }]);
  assert.deepEqual(mathParts("|a| = 7이고 a < 0"), [{ t: "|" }, { v: "a" }, { t: "| = 7이고 " }, { v: "a" }, { t: " < 0" }]);
  assert.deepEqual(mathParts("max"), [{ t: "max" }]);
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "concept-numline-"));
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { NumLineSets, numlineUnit, NL_COLORS } from ${JSON.stringify(path.join(ROOT, "src/components/NumLinePanel.jsx"))};
export { numlineUnit, NL_COLORS };
export const html = (set, theme) => renderToStaticMarkup(<NumLineSets set={set} theme={theme} />);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" } });
  const m = await import(pathToFileURL(out).href);

  await test("그리기: 두 세트 × 두 테마 — 카드 · 수직선 수 · NaN 없음 · 테마마다 띠 · 답 색이 다름 · 사례는 풀이 줄 · 답 · 도움말", () => {
    for (const [key, set, cnt] of [["m1-1-14-sets", SETS, 60], ["m1-1-12-cases", CASES, 30]]) {
      const H = {};
      for (const th of ["light", "dark"]) {
        const s = m.html(set, th);
        H[th] = s;
        assert.ok(!/NaN|undefined|Infinity|\[object Object\]/.test(s), `${key} ${th}: ${(s.match(/.{40}(NaN|undefined|Infinity).{20}/) || [""])[0]}`);
        assert.equal((s.match(/class="nlp-card"/g) || []).length, cnt, `${key} ${th} 카드`);
        assert.equal((s.match(/class="nlp-svg"/g) || []).length, cnt, `${key} ${th} 수직선`);
        assert.ok(s.includes(m.NL_COLORS[th].band) && s.includes(m.NL_COLORS[th].ans), `${key} ${th} 색`);
      }
      assert.notEqual(H.light, H.dark);
      if (key === "m1-1-12-cases") {
        assert.equal((H.light.match(/class="nlp-steps"/g) || []).length, 30);
        assert.ok(H.light.includes("⚠️") && H.light.includes("💡"));
      } else assert.ok((H.light.match(/또는/g) || []).length >= 15);
    }
  });

  await test("개념 화면 연결: Panels 가 kind numline 을 src 로 그린다 · src → 학기 · SQL 바꾸기 · 되돌리기가 같은 src · 자료에 그 세트가 있다", () => {
    const cv = fs.readFileSync(path.join(ROOT, "src/components/ConceptViewer.jsx"), "utf8");
    assert.match(cv, /p\.kind === "numline" && p\.src && <NumLinePanel src=\{p\.src\} theme=\{theme\} \/>/);
    assert.equal(m.numlineUnit("m1-1-14-sets"), "m1-1");
    assert.equal(m.numlineUnit("e3-2-01-x"), "e3-2");
    assert.equal(m.numlineUnit("엉뚱"), null);
    const sql = fs.readFileSync(path.join(ROOT, "supabase/2026-12-11_concept_numline.sql"), "utf8");
    const back = fs.readFileSync(path.join(ROOT, "supabase/2026-12-11_concept_numline_rollback.sql"), "utf8");
    for (const src of ["m1-1-14-sets", "m1-1-12-cases"]) {
      assert.ok(sql.includes(`"src": "${src}"`), `SQL ${src}`);
      assert.ok(D.sets[src], `자료 ${src}`);
    }
    assert.match(sql, /jsonb_build_object\('prev', p\)/, "예전 표를 prev 에 넣어 둔다");
    assert.match(back, /then p->'prev'/, "되돌리기는 prev 로");
    for (const blk of sql.match(/\$new\$([\s\S]*?)\$new\$/g)) JSON.parse(blk.slice(5, -5));   // 패널 JSON 이 올바르다
  });
} catch (e) {
  failed++;
  console.log("✗ 준비 실패\n  ", e.stack?.split("\n").slice(0, 4).join("\n   "));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
