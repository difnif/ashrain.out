// node tests/lincoef-prints.test.mjs — 중등 프린트 해설 「일차식의 덧셈과 뺄셈 200」(WMS-SH4) · 「식 A, B, C를 넣어 계산하기 100」(HBK-HXX) ·
//   「두 식 A, B와 계수 비교 40 — 안내 10」(4GC-X7J) 검산 (2026-12-14). 실패 시 exit 1.
// ① 차례: 문항 수(200 · 100 · 안내 10 + 40) · 안내는 「안내 n」으로 맨 앞 · 문제 번호 1 ~ n · 단계 1 ~ 5
// ② 답: 문제 답 = 프린트 자료의 등록 답(printav/p/data — 보관함 print.json 과 맞춘 것)
// ③ 다시 셈(여기서 따로): 그림의 덩어리(parts)로 x = 3 · −2 에서 식의 값을 셈 = 답의 값(200 · 100) — 그림이 판서와 같은 식인지
// ④ 그림: 화살표(꺾은선 + 화살촉) · 형광펜(칠만 있는 칸) · 밑줄 — 나타나는 때(at)가 문제 · 판서 줄 안 · 좌표가 그림 칸 안 · 위 화살표 라벨 「k × a = ka」 셈이 맞다
// ⑤ 그리기 훑기: 모든 문항 × (문제 · 방침 · 줄마다 · 답 · 끝) × 두 테마 — 오류 · NaN 없음
// ⑥ 액자(중등 프린트 해설): 세 장이 목록에 · 단계 1 ~ 5 · 들여온 뒤 장면 수 = 문항 수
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
const SETS = { WMSSH4: 200, HBKHXX: 100, "4GCX7J": 50 };
const IT = {}, DATA = {};
for (const k of Object.keys(SETS)) { IT[k] = rd(`public/av-prints/mprint-${k}.json`).items; DATA[k] = rd(`printav/p/data/${k}.json`); }

const fr = (v) => (typeof v === "string" && /^-?\d+\/\d+$/.test(v) ? Number(v.split("/")[0]) / Number(v.split("/")[1]) : v);
/** 「5x + 12」 · 「−{5/6}x − {1/2}」 → (계수, 상수) */
function linv(s, v = "x") {
  const t = String(s).replace(/−/g, "-").replace(/\s+/g, "").replace(/\{(\d+)\/(\d+)\}/g, "($1/$2)");
  const m = t.match(new RegExp(`^([-+]?[\\d()/]*)${v}([-+][\\d()/]+)?$`)) || t.match(/^([-+]?[\d()/]+)$/);
  assert.ok(m, `읽기 ${s}`);
  if (!t.includes(v)) return [0, Function(`return ${t}`)()];
  const c = m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Function(`return ${m[1]}`)();
  return [c, m[2] ? Function(`return ${m[2]}`)() : 0];
}
const near = (a, b) => Math.abs(a - b) < 1e-9;

await test("차례: 200 · 100 · 안내 10 + 40 — 안내가 맨 앞(「안내 n」) · 문제 번호 1 ~ n · 단계 1 ~ 5", () => {
  for (const [k, cnt] of Object.entries(SETS)) {
    const A = IT[k];
    assert.equal(A.length, cnt, k);
    const probs = A.filter((x) => !String(x.lab).startsWith("안내"));
    assert.deepEqual(probs.map((x) => String(x.lab)), probs.map((_, i) => String(i + 1)), `${k} 번호`);
    assert.deepEqual([...new Set(probs.map((x) => x.st))], [1, 2, 3, 4, 5], `${k} 단계`);
  }
  const G = IT["4GCX7J"].slice(0, 10);
  assert.deepEqual(G.map((x) => x.lab), G.map((_, i) => `안내 ${i + 1}`));
  assert.ok(G.every((x) => x.fig && x.fig.must === 1), "안내는 모두 그림");
});

await test("답: 문제 답 = 프린트 등록 답(자료)", () => {
  for (const k of Object.keys(SETS)) {
    const D = DATA[k].items;
    const probs = IT[k].filter((x) => !String(x.lab).startsWith("안내"));
    probs.forEach((it, i) => {
      assert.equal(D[i].no, i + 1);
      const ans = it.ans.replace(/^[a-z +−-]+= /, "");
      if (k === "4GCX7J") assert.ok(near(Number(fr(D[i].answer)), Number(ans.replace("−", "-"))), `${k} ${it.lab} ${it.ans} · ${D[i].answer}`);
      else assert.deepEqual(linv(it.ans, D[i].v || "x"), linv(D[i].answer.replace(/(\d+)\/(\d+)/g, "{$1/$2}"), D[i].v || "x"), `${k} ${it.lab}`);
    });
  }
});

await test("다시 셈: 덩어리(parts)로 x = 3 · −2 에서 식의 값 = 답의 값(200 · 100)", () => {
  let cnt = 0;
  for (const k of ["WMSSH4", "HBKHXX"]) {
    for (const d of DATA[k].items) {
      if (!d.parts) continue;
      const [ca, cb] = linv(d.answer.replace(/(\d+)\/(\d+)/g, "{$1/$2}"), d.v || "x");
      for (const x of [3, -2]) {
        let s = 0;
        for (const [kind, kk, a, b, dd] of d.parts) s += (kind === "mono" ? 1 : fr(kk)) * (fr(a) * x + fr(b)) / dd;
        assert.ok(near(s, ca * x + cb), `${k} ${d.no}: x = ${x} → ${s} · 답 ${ca * x + cb}`);
        cnt++;
      }
    }
  }
  console.log(`   ${cnt}번 셈`);
});

const COLORS = new Set(["ink", "soft", "gold", "sky", "coral", "lilac", "teal", "red", "leaf", "paper"]);
await test("그림: 화살표 · 형광펜 · 밑줄 — at 이 문제 · 판서 줄 안 · 좌표가 그림 칸 안 · 위 화살표 라벨의 곱셈이 맞다", () => {
  let figs = 0, arrows = 0, labs = 0;
  for (const k of Object.keys(SETS)) {
    for (const it of IT[k]) {
      if (!it.fig) continue;
      figs++;
      for (const el of it.fig.els) {
        if (el.at !== undefined && el.at !== "q") assert.ok(Number.isInteger(el.at) && el.at >= 0 && el.at < it.lines.length, `${k} ${it.lab} at ${el.at}`);
        for (const c of [el.c, el.f]) if (c && c !== "none") assert.ok(COLORS.has(c), `색 ${c}`);
        const pts = el.k === "P" ? el.pts : el.k === "L" ? [[el.x, el.y], [el.x2, el.y2]] : [[el.x, el.y]];
        for (const [x, y] of pts) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x >= -4 && x <= 664 && y >= 0 && y <= 680, `${k} ${it.lab} 좌표 ${x},${y}`);
        if (el.k === "P" && el.ar) arrows++;
        if (el.k === "T" && el.c === "coral" && / × .* = /.test(el.s) && !/[a-z]/.test(el.s.replace(/\{|\}/g, ""))) {
          const [lhs, rhs] = el.s.split(" = ");
          const num = (t) => Number(fr(t.replace(/[()]/g, "").replace("−", "-").replace(/\{(\d+)\/(\d+)\}/, "$1/$2")));
          const [p, q] = lhs.split(" × ").map(num);
          assert.ok(near(p * q, num(rhs)), `${k} ${it.lab} 라벨 ${el.s}`);
          labs++;
        }
      }
    }
  }
  assert.ok(figs === 300 && arrows > 600, `그림 ${figs} · 화살표 ${arrows}`);   // 200제는 통분 · x/3 · 중괄호 · 분수 세 덩어리 50문항이 그림 없음
  console.log(`   그림 ${figs}장 · 화살표 ${arrows}개 · 라벨 셈 ${labs}개`);
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lincoef-"));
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

  await test("액자: 중등 프린트 해설 목록에 세 장 · 단계 1 ~ 5 · 들여온 뒤 장면 수 = 문항 수", async () => {
    const F = m.PRINT_FRAMES.mprint;
    for (const [k, cnt] of Object.entries(SETS)) {
      assert.ok(F.keys.includes(k), `목록 ${k}`);
      assert.deepEqual(m.MPRINT_SPEC.stages(k).map((s) => s.v), [1, 2, 3, 4, 5]);
      await m.loadPrintSet("mprint", k);
      assert.equal(m.MPRINT_SPEC.scenes(k, 1, 0).length, cnt, `${k} 장면`);
    }
    assert.match(m.MPRINT_SPEC.scenes("4GCX7J", 1, 1)[0].sub.m, /안내 1/);
  });
} catch (e) {
  failed++;
  console.log("✗ 준비 실패\n  ", e.stack?.split("\n").slice(0, 4).join("\n   "));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
