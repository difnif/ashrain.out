// node tests/numline-prints.test.mjs — 중등 프린트 해설 「절댓값 5단계 100」(RP6-NMW) · 「수의 대소관계 5단계 100」(FUR-XDS) 검산 (2026-12-11). 실패 시 exit 1.
// ① 차례: 절댓값 = 단계마다 사례 6(「사례 n」) → 문제 20 · 대소 = 1단계 20 → 예시 60세트(「예시 n」, 2단계) → 2 ~ 5단계 · 단계 이름
// ② 답: 문제 답 = 프린트 자료의 등록 답(printav/p/data — 보관함 print.json 과 맞춘 것) 글자 그대로 · 예시 답 = 프린트의 부등호
// ③ 다시 셈(여기서 따로): 절댓값 4 · 5단계와 대소 3 · 4단계의 정수 답을 발문만 읽어 새로 세면 답과 같다
// ④ 그림: 모두 컬러 수직선 DSL — 나타나는 때(at)가 문제 · 판서 줄 · 답 안 · 팔레트 색 이름 · 좌표 유한 · 사례 · 예시는 꼭 보이는 그림(must)
// ⑤ 그리기 훑기: 모든 문항 × (문제 · 방침 · 줄마다 · 답 · 끝) × 두 테마 — 오류 · NaN 없음 · 두 테마에서 색이 다르다
// ⑥ 액자(중등 프린트 해설): 두 프린트가 목록에 · 단계 1 ~ 5 · 들여온 뒤 장면 수 = 문항 수 · 단계 고르기(대소 2단계 = 예시 60 + 20)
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
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const AB = rd("public/av-prints/mprint-RP6NMW.json").items, CM = rd("public/av-prints/mprint-FURXDS.json").items;
const DAB = rd("printav/p/data/RP6NMW.json"), DCM = rd("printav/p/data/FURXDS.json");

const NUMS = /[−+]?(?:\d+\{\d+\/\d+\}|\{\d+\/\d+\}|\d+(?:\.\d+)?)/;
const NUMG = new RegExp(NUMS.source, "g");
const val = (t) => {
  const s = /^[−-]/.test(t) ? -1 : 1, u = t.replace(/^[−+-]/, "");
  const m = u.match(/^(\d*)\{(\d+)\/(\d+)\}$/);
  return s * (m ? Number(m[1] || 0) + Number(m[2]) / Number(m[3]) : Number(u));
};
/** 무대 글자 답 → 등록 정보의 꼴(「−2{1/3}」 → 「-2 1/3」) */
const plain = (s) => String(s).replace(/(\d)\{(\d+)\/(\d+)\}/g, "$1 $2/$3").replace(/\{(\d+)\/(\d+)\}/g, "$1/$2").replace(/−/g, "-");
const ints = (lo, hi, ok) => { const o = []; for (let k = lo; k <= hi; k++) if (ok(k)) o.push(k); return o; };
const listOf = (s) => (String(s).match(NUMG) || []).map(val);
const isNum = (lab) => /^\d+$/.test(String(lab));

await test("차례: 절댓값 = 단계마다 사례 6 → 문제 20(130) · 대소 = 1단계 20 → 예시 60 → 2 ~ 5단계(160) · 단계 이름", () => {
  const ab = [];
  for (let s = 1; s <= 5; s++) {
    for (let c = 6 * (s - 1) + 1; c <= 6 * s; c++) ab.push([`사례 ${c}`, s]);
    for (let q = 20 * (s - 1) + 1; q <= 20 * s; q++) ab.push([String(q), s]);
  }
  assert.deepEqual(AB.map((it) => [String(it.lab), it.st]), ab);
  const cm = [];
  for (let q = 1; q <= 20; q++) cm.push([String(q), 1]);
  for (let e = 1; e <= 60; e++) cm.push([`예시 ${e}`, 2]);
  for (let q = 21; q <= 100; q++) cm.push([String(q), Math.ceil(q / 20)]);
  assert.deepEqual(CM.map((it) => [String(it.lab), it.st]), cm);
  for (const [items, D] of [[AB, DAB], [CM, DCM]]) items.forEach((it, i) => {
    assert.equal(it.no, i + 1);
    assert.equal(it.sub, D.stages[String(it.st)]);
    assert.ok(it.q && it.plan && it.ans && it.lines.length >= 1 && it.lines.every((l) => l.s), `${it.lab} 칸`);
    assert.ok(!/undefined|NaN|\[object/.test(JSON.stringify(it)), `${it.lab} 글자`);
  });
});

await test("답: 문제 답 = 프린트 등록 답(글자 그대로) · 예시 답 = 프린트의 부등호 · 사례 답 = 프린트의 답", () => {
  for (const [items, D] of [[AB, DAB], [CM, DCM]]) {
    const reg = new Map(D.items.map((x) => [String(x.no), x.ans_t]));
    let k = 0;
    for (const it of items.filter((x) => isNum(x.lab))) { assert.equal(plain(it.ans), reg.get(String(it.lab)), `${D.code} ${it.lab}`); k++; }
    assert.equal(k, 100);
  }
  const sets = new Map(DCM.sets.map((s) => [`예시 ${s.no}`, s.ineq]));
  for (const it of CM.filter((x) => !isNum(x.lab))) assert.equal(it.ans, sets.get(it.lab), it.lab);
  const cases = new Map(DAB.groups.flatMap((g) => g.cases).map((c) => [`사례 ${c.no}`, c.ans]));
  for (const it of AB.filter((x) => !isNum(x.lab))) assert.equal(it.ans, cases.get(it.lab), it.lab);
});

await test("다시 셈: 절댓값 4 · 5단계 정수 답(배수 · 약수 · 짝수 · 홀수는 자연수에서) — 발문만 읽어서", () => {
  let k = 0;
  for (const it of AB.filter((x) => isNum(x.lab) && x.st >= 4)) {
    const q = it.q;
    let ok;
    let m = q.match(new RegExp(`절댓값이 (${NUMS.source}) (이상|초과) (${NUMS.source}) (이하|미만)인`));
    if (m) { const a = val(m[1]), b = val(m[3]); ok = (t) => (m[2] === "이상" ? t >= a : t > a) && (m[4] === "이하" ? t <= b : t < b); }
    else if ((m = q.match(new RegExp(`절댓값이 (${NUMS.source})보다 작은`)))) { const c = val(m[1]); ok = (t) => t < c; }
    else { m = q.match(new RegExp(`절댓값이 (${NUMS.source}) (이하|미만)인`)); assert.ok(m, q); const c = val(m[1]); ok = m[2] === "이하" ? (t) => t <= c : (t) => t < c; }
    const all = ints(-60, 60, (z) => ok(Math.abs(z))), nat = all.filter((z) => z > 0);
    let want;
    if (it.st === 4) want = q.includes("몇 개") ? `${all.length}개` : all;
    else if ((m = q.match(/(\d+)의 배수/))) want = nat.filter((z) => z % Number(m[1]) === 0);
    else if (q.includes("짝수")) want = nat.filter((z) => z % 2 === 0);
    else if (q.includes("홀수")) want = nat.filter((z) => z % 2 === 1);
    else if (q.includes("음의 정수를")) want = all.filter((z) => z < 0);
    else if ((m = q.match(/(\d+)의 약수/))) want = nat.filter((z) => Number(m[1]) % z === 0);
    else if (q.includes("가장 작은")) want = [Math.min(...all)];
    else if (q.includes("음수는 모두 몇 개")) want = `${all.filter((z) => z < 0).length}개`;
    else if (q.includes("자연수는 모두 몇 개")) want = `${nat.length}개`;
    assert.ok(want !== undefined, q);
    if (typeof want === "string") assert.equal(it.ans, want, `${it.lab}: ${q}`);
    else assert.deepEqual(listOf(it.ans), want, `${it.lab}: ${q}`);
    k++;
  }
  assert.equal(k, 40);
});

// 대소: 말 → 범위(프린트의 말 꼴 — 한쪽 · 두 조건 · 또는 · 아니다)
const ONE = { "보다 크다": ">", "보다 작다": "<", " 초과이다": ">", " 미만이다": "<", " 이상이다": "≥", "보다 작지 않다": "≥", "보다 크거나 같다": "≥", " 이하이다": "≤", "보다 크지 않다": "≤", "보다 작거나 같다": "≤" };
const LEFT = { "보다 크고": "<", " 초과": "<", " 이상": "≤", "보다 작지 않고": "≤", "보다 크거나 같고": "≤", " 초과이고": "<", " 이상이고": "≤" };
const RIGHT = { "보다 작다": "<", " 미만이다": "<", " 이하이다": "≤", "보다 크지 않다": "≤", "보다 작거나 같다": "≤" };
const ORL = { "보다 작거나": "<", " 이하이거나": "≤", " 미만이거나": "<" }, ORR = { "보다 크다": ">", " 이상이다": "≥", " 초과이다": ">", "보다 크거나 같다": "≥" };
const alt = (o) => Object.keys(o).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const cmp = { "<": (a, b) => a < b, "≤": (a, b) => a <= b, ">": (a, b) => a > b, "≥": (a, b) => a >= b };
function phraseOk(p) {
  const N = `(${NUMS.source})`;
  let m;
  if ((m = p.match(new RegExp(`^${N}(${alt(LEFT)}) ${N}(${alt(RIGHT)})$`)))) { const a = val(m[1]), b = val(m[3]), s1 = LEFT[m[2]], s2 = RIGHT[m[4]]; return (x) => cmp[s1](a, x) && cmp[s2](x, b); }
  if ((m = p.match(new RegExp(`^${N}(${alt(ORL)}) ${N}(${alt(ORR)})$`)))) { const a = val(m[1]), b = val(m[3]), s1 = ORL[m[2]], s2 = ORR[m[4]]; return (x) => cmp[s1](x, a) || cmp[s2](x, b); }
  if ((m = p.match(new RegExp(`^${N} 이상 ${N} 미만이 아니다$`)))) { const a = val(m[1]), b = val(m[2]); return (x) => !(x >= a && x < b); }
  if ((m = p.match(new RegExp(`^${N}(${alt(ONE)})$`)))) { const a = val(m[1]), s = ONE[m[2]]; return (x) => cmp[s](x, a); }
  return null;
}

await test("다시 셈: 대소 3 · 4단계 정수 답 — 부등식 · 말을 읽어서(「또는」 · 절댓값 조건 · 가장 큰/작은 · 개수)", () => {
  let k = 0;
  for (const it of CM.filter((x) => isNum(x.lab) && (x.st === 3 || x.st === 4))) {
    const q = it.q;
    let ok, m;
    if (it.st === 3) {
      const N = `(${NUMS.source})`;
      if ((m = q.match(new RegExp(`^${N} ([<≤]) x ([<≤]) ${N}[을를] `)))) { const a = val(m[1]), b = val(m[4]); ok = (x) => cmp[m[2]](a, x) && cmp[m[3]](x, b); }
      else if ((m = q.match(new RegExp(`^x ([<≤]) ${N}[을를] `)))) { const b = val(m[2]); ok = (x) => cmp[m[1]](x, b); }
      else { m = q.match(new RegExp(`^${N} ([<≤]) x[을를] `)); assert.ok(m, q); const a = val(m[1]); ok = (x) => cmp[m[2]](a, x); }
    } else {
      m = q.match(/^x는 (.+?)\. 이를 만족하는/); assert.ok(m, q);
      ok = phraseOk(m[1]); assert.ok(ok, `말 꼴: ${m[1]}`);
    }
    let zs = ints(-60, 60, ok);
    if (q.includes("자연수 x")) zs = zs.filter((z) => z > 0);
    if (q.includes("음의 정수 x")) zs = zs.filter((z) => z < 0);
    const c = q.match(/절댓값이 (\d+) 이하인 것/);
    if (c) zs = zs.filter((z) => Math.abs(z) <= Number(c[1]));
    if (q.includes("몇 개")) assert.equal(it.ans, `${zs.length}개`, `${it.lab}: ${q}`);
    else if (q.includes("가장 큰")) assert.deepEqual(listOf(it.ans), [Math.max(...zs)], q);
    else if (q.includes("가장 작은")) assert.deepEqual(listOf(it.ans), [Math.min(...zs)], q);
    else assert.deepEqual(listOf(it.ans), zs, `${it.lab}: ${q}`);
    k++;
  }
  assert.equal(k, 40);
});

const PAL = new Set(["ink", "soft", "gold", "coral", "teal", "sky", "lilac", "leaf", "red", "blue", "yellow", "paper"]);
await test("그림: 컬러 수직선 DSL — at 이 문제 · 판서 줄 · 답 안 · 팔레트 색 · 좌표 유한 · 사례 · 예시는 must · 띠 · 점 · 거리 화살", () => {
  const kinds = new Map();
  for (const it of [...AB, ...CM]) {
    const f = it.fig;
    assert.ok(f && f.kind === "dsl" && f.els.length >= 10, `${it.lab} 그림`);
    if (!isNum(it.lab)) assert.equal(f.must, 1, `${it.lab} must`);
    for (const el of f.els) {
      const at = el.at ?? "q";
      assert.ok(at === "q" || at === "p" || at === "a" || (Number.isInteger(at) && at >= 0 && at < it.lines.length), `${it.lab}: at ${at}`);
      for (const k of ["c", "f"]) if (el[k] != null) assert.ok(PAL.has(el[k]), `${it.lab}: 색 ${el[k]}`);
      for (const k of ["x", "y", "x2", "y2", "r"]) if (el[k] != null) assert.ok(Number.isFinite(el[k]), `${it.lab}: ${k}`);
      if (el.pts) for (const p of el.pts) assert.ok(p.every(Number.isFinite), `${it.lab}: pts`);
      kinds.set(el.k, (kinds.get(el.k) || 0) + 1);
    }
  }
  for (const k of ["L", "T", "D", "C", "P", "X"]) assert.ok(kinds.get(k) > 0, `요소 ${k}`);
  // 대소 예시의 띠 수 = 부등호의 「또는」 + 1
  for (const it of CM.filter((x) => !isNum(x.lab))) {
    const bands = it.fig.els.filter((e) => e.k === "L" && e.sw === 11).length;
    assert.equal(bands, it.ans.split(" 또는 ").length, `${it.lab} 띠`);
  }
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "numline-prints-"));
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.fetch = async (url) => {
  const f = path.join(ROOT, "public", String(url).split("?")[0]);
  if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => null };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, json: async () => JSON.parse(b.toString("utf8")) };
};
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const F = (p) => JSON.stringify(path.join(ROOT, "src/features/display", p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { PALETTE } from ${F("draw.jsx")};
import { L10Art } from ${F("frames/lin10.jsx")};
export { MPRINT_SPEC } from ${F("frames/prints.jsx")};
export { PRINT_FRAMES, printCached, loadPrintSet } from ${F("prints/index.js")};
export { l10Plan } from ${F("lin10.js")};
export const art = (it, t, th) => renderToStaticMarkup(<svg><L10Art it={it} t={t} C={PALETTE[th]} uid="t" /></svg>);
export { PALETTE };
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", loader: { ".js": "jsx" },
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env": JSON.stringify({ VITE_SUPABASE_URL: "http://localhost:1", VITE_SUPABASE_ANON_KEY: "test" }) },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" } });
  const m = await import(pathToFileURL(out).href);
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const bad = (s) => (s.match(/.{50}(NaN|undefined|Infinity|\[object Object\]).{30}/) || [""])[0];

  await test("그리기 훑기: 모든 문항 × (문제 · 방침 · 줄마다 · 답 · 끝) × 두 테마 — 오류 · NaN 없음 · 테마마다 색이 다름", () => {
    let cnt = 0;
    for (const it of [...AB, ...CM]) {
      const P = m.l10Plan(it), ts = [0, 900, P.plan[0] + 300, P.ans + 300, P.dur - 1];
      for (const L of P.lines) ts.push(L.a + 200, (L.a + L.b) / 2);
      for (const t of ts) { const s = m.art(it, t, cnt++ % 2 ? "dark" : "light"); assert.ok(!BAD.test(s), `${it.lab} t=${Math.round(t)}: ${bad(s)}`); }
    }
    const it = CM.find((x) => x.lab === "예시 50"), P = m.l10Plan(it);
    const d = m.art(it, P.dur - 1, "dark"), l = m.art(it, P.dur - 1, "light");
    assert.ok(d.includes(m.PALETTE.dark.teal) && l.includes(m.PALETTE.light.teal) && d !== l, "띠 색이 테마를 따른다");
    console.log(`   그림 ${cnt}장`);
  });

  await test("액자: 중등 프린트 해설 목록에 두 장 · 단계 1 ~ 5 · 들여온 뒤 장면 수 = 문항 수 · 대소 2단계 = 예시 60 + 20", async () => {
    const F = m.PRINT_FRAMES.mprint;
    for (const [k, cnt] of [["RP6NMW", 130], ["FURXDS", 160]]) {
      assert.ok(F.keys.includes(k), `목록 ${k}`);
      assert.deepEqual(m.MPRINT_SPEC.stages(k).map((s) => s.v), [1, 2, 3, 4, 5]);
      await m.loadPrintSet("mprint", k);
      assert.equal(m.MPRINT_SPEC.scenes(k, 1, 0).length, cnt, `${k} 장면`);
    }
    assert.equal(m.MPRINT_SPEC.scenes("FURXDS", 1, 2).length, 80);
    assert.equal(m.MPRINT_SPEC.scenes("RP6NMW", 1, 3).length, 26);
    assert.match(m.MPRINT_SPEC.scenes("RP6NMW", 1, 1)[0].sub.m, /사례 1/);
  });
} catch (e) {
  failed++;
  console.log("✗ 준비 실패\n  ", e.stack?.split("\n").slice(0, 4).join("\n   "));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
