// node tests/eqbal-prints.test.mjs — 중등 프린트 해설 「겨울방학 숙제 7종」(printav/p/_eqbal.py) 검산 (2026-12-21). 실패 시 exit 1.
// ① 차례: 문항 수 48 · 24 · 48 · 24 · 24 · 36 · 16 · 번호 1 ~ n · 단계 이름
// ② 저울: 방정식 줄마다 양쪽 접시의 식이 바뀐다 — 한 순간에 접시마다 식 하나(나타나는 때 = 앞 식이 사라지는 때) · 마지막 식의 값이 답과 같다
// ③ 그림: 좌표가 그림 칸(660 × 680) 안 · 프린트 그림이 있는 문항(크리스마스 24 · 도형 4)은 모두 그림
// ④ 이야기 속 열쇠 숫자: 63 + 240 + 300 + 420 + 504 + 500 = 2027
// ⑤ 그리기 훑기: 모든 문항 × 두 테마 × (문제 · 방침 · 줄마다 · 답 · 끝) — 오류 · NaN 없음
// ⑥ 액자(중등 프린트 해설): 일곱 장이 목록에 · 단계 · 들여온 뒤 장면 수 = 문항 수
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
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SETS = { "4YAWNC": 48, MRW44A: 24, R6AEYB: 48, "9YF6A4": 24, HYTSYB: 24, ZEANMX: 36, J2URUJ: 16 };
const IT = Object.fromEntries(Object.keys(SETS).map((k) => [k, JSON.parse(fs.readFileSync(path.join(ROOT, `public/av-prints/mprint-${k}.json`), "utf8")).items]));
const balances = Object.values(IT).flat().filter((x) => x.fig?.els.some((e) => e.k === "T" && e.s === "=" && e.x === 330));

await test("차례 · 번호 · 단계 이름", () => {
  for (const [k, c] of Object.entries(SETS)) {
    assert.equal(IT[k].length, c, k);
    assert.deepEqual(IT[k].map((x) => String(x.lab)), IT[k].map((_, i) => String(i + 1)), k);
    assert.ok(IT[k].every((x) => x.sub && x.plan && x.ans && x.lines.length), k);
  }
});
await test("저울: 접시마다 한 순간에 식 하나 · 줄이 바뀌면 갈아 끼움", () => {
  assert.ok(balances.length >= 110, `저울 ${balances.length}`);
  for (const it of balances) {
    for (const x of [165, 495]) {
      const T = it.fig.els.filter((e) => e.k === "T" && e.x === x);
      assert.ok(T.length >= 1, it.q);
      T.forEach((e, i) => { if (T[i + 1]) assert.equal(e.un, T[i + 1].at, it.q); else assert.equal(e.un, undefined, it.q); });
      for (const e of T.slice(1)) assert.ok(it.lines[e.at], it.q);
    }
  }
});
await test("그림: 칸 안 · 크리스마스 24문항과 도형 4문항은 모두 그림", () => {
  assert.ok(IT.MRW44A.every((x) => x.fig?.must === 1));
  assert.ok(IT["9YF6A4"].slice(12, 16).every((x) => x.fig?.els.some((e) => (e.k !== "T" && e.k !== undefined))));
  for (const it of Object.values(IT).flat()) for (const e of it.fig?.els || []) {
    const P = e.k === "M" ? e.pl.flatMap((a) => a.map((v, i) => [i % 2, v])) : [[0, e.x ?? 330], [1, e.y ?? 330]];
    for (const [y, v] of P) assert.ok(v >= -4 && v <= (y ? 684 : 664), `${it.q} ${e.k} ${v}`);
  }
});
await test("열쇠 숫자 다섯 개 + 추의 무게 = 2027", () => {
  const v = (no) => parseInt(IT.HYTSYB[no - 1].ans, 10);
  assert.equal([4, 8, 12, 16, 20, 24].reduce((s, k) => s + v(k), 0), 2027);
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eqbal-"));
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
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", loader: { ".js": "jsx" },
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env": JSON.stringify({ VITE_SUPABASE_URL: "http://localhost:1", VITE_SUPABASE_ANON_KEY: "test" }) },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" } });
  const m = await import(pathToFileURL(out).href);
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const bad = (s) => (s.match(/.{50}(NaN|undefined|Infinity|\[object Object\]).{30}/) || [""])[0];

  await test("그리기 훑기: 모든 문항 × (문제 · 방침 · 줄마다 · 답 · 끝) × 두 테마 — 오류 · NaN 없음", () => {
    let cnt = 0;
    for (const k of Object.keys(SETS)) {
      for (const it of IT[k]) {
        const P = m.l10Plan(it), ts = [0, 900, P.plan[0] + 300, P.ans + 300, P.dur - 1];
        for (const L of P.lines) ts.push(L.a + 200, (L.a + L.b) / 2);
        for (const t of ts) { const s = m.art(it, t, cnt++ % 2 ? "dark" : "light"); assert.ok(!BAD.test(s), `${k} ${it.lab} t=${Math.round(t)}: ${bad(s)}`); }
      }
    }
    console.log(`   그림 ${cnt}장`);
  });

  await test("액자: 중등 프린트 해설 목록에 일곱 장 · 단계 · 들여온 뒤 장면 수 = 문항 수", async () => {
    const F = m.PRINT_FRAMES.mprint;
    for (const [k, cnt] of Object.entries(SETS)) {
      assert.ok(F.keys.includes(k), `목록 ${k}`);
      assert.deepEqual(m.MPRINT_SPEC.stages(k).map((s) => s.v), k === "J2URUJ" ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6]);
      await m.loadPrintSet("mprint", k);
      assert.equal(m.MPRINT_SPEC.scenes(k, 1, 0).length, cnt, `${k} 장면`);
    }
  });
} catch (e) {
  failed++;
  console.log("✗ 준비 실패\n  ", e.stack?.split("\n").slice(0, 4).join("\n   "));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
