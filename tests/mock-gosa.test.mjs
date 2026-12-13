// 학교별 모의고사 「서술형 연습 — 고사성어 20」(munjeong-2026-2f-w02) 해설 영상 덧장면 — src/pages/mock/extras
//   node tests/mock-gosa.test.mjs
// ① 데이터(gosa20-data.js) — 20문항 · 한자 네 글자(훈 · 음) · 뜻 · 쓰임 · 출전 · 이야기 줄 · 수학으로 바꾸면 · 풀이 줄 · 그림 요소
//    줄이 차례대로 나타나고(시각이 커짐) 장면 길이 안에 · 그림 요소는 그림 칸(660 × 680) 안 · 모든 요소가 장면이 끝나기 전에 나타남
// ② 장면 — 이 시험이면 서답형 문항마다 판서 장면 앞에 한자 풀이 · 이야기 · 그림으로 풀기(같은 번호 「서N」 · 서답형 단계) · 해설 3단은 그림으로 풀기만
//    다른 시험은 덧장면 없음 · 빠르기 · 「서1」을 고르면 첫 덧장면부터
// ③ 그리기(서버 렌더) — 덧장면을 여러 순간 × 두 테마 × 단일 · 반쪽 판으로 그려 NaN · undefined 가 없는지 · 한자 · 이야기 줄이 실제로 그려지는지
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok  " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n      " + (e && e.stack || e).toString().split("\n").slice(0, 6).join("\n      ")); }
}

const page = { img: "problems-1-aaaa.webp", w: 1700, h: 2400 };
const mkExam = (id, N = 20) => ({
  v: 1, id, school: "munjeong", ed: "서술형", grade: "중2", year: 2026, term: "2학기 기말고사 대비", no: 2, title: "서술형 연습 — 고사성어 20", sub: "",
  n: { mc: 0, sa: 20 }, pts: { mc: 0, sa: 122 },
  docs: [{ id: "problems", label: "문제지", pdf: "problems-x.pdf", bytes: 1000, pages: [page] }],
  items: Array.from({ length: N }, (_, k) => ({
    i: k + 1, kind: "sa", no: k + 1, label: `서답형 ${k + 1}`, pts: 6, title: "고사성어", answer: "1", box: { p: 0, x: 0.07, y: 0.2, w: 0.42, h: 0.3 },
    steps: { plan: "방침", lines: [{ t: 3, k: "define", e: "y = 2x" }, { t: 1, k: "calc", e: "2 × 3 = 6" }, { t: 3, k: "answer", e: "6" }] },
  })),
  notes: [],
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mock-gosa-"));
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const P = (p) => JSON.stringify(path.join(ROOT, p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { mockScenes, sceneNo } from ${P("src/pages/mock/mockScenes.jsx")};
import { GOSA20 } from ${P("src/pages/mock/extras/gosa20-data.js")};
import { DEEP12 } from ${P("src/pages/mock/extras/deep12-data.js")};
import { GOSA20_EXAM, DEEP12_EXAM } from ${P("src/pages/mock/extras/gosa20.jsx")};
import { hasExtras } from ${P("src/pages/mock/extras/index.js")};
import { PALETTE } from ${P("src/features/display/draw.jsx")};
export { mockScenes, sceneNo, GOSA20, GOSA20_EXAM, DEEP12, DEEP12_EXAM, hasExtras };
export const single = (sc, t, th) => renderToStaticMarkup(<svg viewBox="0 0 1600 900">{sc.render("m", t, PALETTE[th])}</svg>);
export const pane = (sc, t, th, uid = "dL") => renderToStaticMarkup(<svg viewBox="0 0 800 900">{sc.pane(t, PALETTE[th], uid)}</svg>);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".js": "jsx" },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const m = await import(pathToFileURL(out).href);
  const BAD = /NaN|undefined|\[object Object\]/;
  const SETS = [["고사성어 20", m.GOSA20, 20], ["경전 · 사기 12", m.DEEP12, 12]];

  console.log("데이터");
  for (const [SN, G, N] of SETS) {
  test(`${SN}: ${N}문항 · 번호 1 ~ ${N} · 한자마다 한자 · 훈 · 음 · 뜻 · 쓰임 · 출전`, () => {
    assert.equal(m.GOSA20_EXAM, "munjeong-2026-2f-w02");
    assert.equal(m.DEEP12_EXAM, "munjeong-2026-2f-w03");
    assert.deepEqual(G.map((g) => g.no), Array.from({ length: N }, (_, i) => i + 1));
    for (const g of G) {
      assert.ok([4, 7].includes(g.hz.length), g.name);
      assert.equal(g.name.length, g.hz.length, g.name);
      g.hz.forEach(([h, hoon, eum], i) => {
        assert.ok(/^[㐀-鿿豈-﫿]$/.test(h), `${g.name} 한자 ${h}`);
        assert.ok(hoon && eum === g.name[i], `${g.name} ${i + 1}째 음 ${eum}`);
      });
      assert.ok(g.lit && g.mean.length >= 1 && g.use.includes(g.name) && g.src, g.name);
    }
  });
  test(`${SN}: 이야기 · 수학으로 바꾸면 · 풀이 줄 — 차례대로 나타나고 장면이 끝나기 전에`, () => {
    for (const g of G) {
      for (const [nm, L, dur] of [["이야기", [...g.story.lines, ...g.story.map], g.story.dur], ["풀이", g.solve.lines, g.solve.dur]]) {
        assert.ok(L.length >= 3, `${g.name} ${nm} 줄 수`);
        L.forEach((x, i) => { if (i) assert.ok(x.t > L[i - 1].t, `${g.name} ${nm} ${i + 1}째 줄 시각`); });
        assert.ok(L.at(-1).t + 2500 <= dur, `${g.name} ${nm} 마지막 줄 뒤 여유`);
      }
      assert.ok(g.solve.lines.length <= 8 && g.story.lines.length <= 6, `${g.name} 줄이 칸에 든다`);
      assert.ok(g.solve.lines.some((x) => /^\(1\)/.test(x.s)) && g.solve.lines.some((x) => /^\(2\)/.test(x.s)), `${g.name} (1) · (2) 결론 줄`);
    }
  });
  test(`${SN}: 그림 요소 — 그림 칸(660 × 680) 안 · 장면이 끝나기 전에 나타남 · 아는 종류`, () => {
    const KINDS = new Set(["L", "P", "R", "C", "D", "T", "A", "G", "X"]);
    for (const g of G) {
      for (const [nm, S] of [["이야기", g.story], ["풀이", g.solve]]) {
        assert.ok(S.els.length >= 3, `${g.name} ${nm} 그림`);
        for (const e of S.els) {
          assert.ok(KINDS.has(e.k), `${g.name} ${nm} 종류 ${e.k}`);
          for (const k of ["x", "x2"]) if (e[k] != null) assert.ok(e[k] >= -40 && e[k] <= 700, `${g.name} ${nm} ${e.k}.${k} = ${e[k]}`);
          for (const k of ["y", "y2"]) if (e[k] != null) assert.ok(e[k] >= -40 && e[k] <= 720, `${g.name} ${nm} ${e.k}.${k} = ${e[k]}`);
          if (e.pts) for (const [x, y] of e.pts) assert.ok(x >= -40 && x <= 700 && y >= -40 && y <= 720, `${g.name} ${nm} P`);
          assert.ok(e.dl + 400 < S.dur, `${g.name} ${nm} 요소가 끝나기 전에 (${e.dl} / ${S.dur})`);
        }
      }
    }
  });
  }

  console.log("장면");
  const ex = mkExam("munjeong-2026-2f-w02");
  test("서답형 문항마다 한자 풀이 · 이야기 · 그림으로 풀기 → 판서 — 같은 번호 「서N」 · 서답형 단계 · 「서1」은 첫 덧장면부터", () => {
    const L = m.mockScenes(ex, 1, 0, 1);
    assert.equal(L.length, 80);
    for (let k = 0; k < 20; k++) {
      const four = L.slice(k * 4, k * 4 + 4);
      assert.deepEqual(four.map((s) => s.extra || "board"), ["han", "story", "solve", "board"]);
      assert.ok(four.every((s) => s.no === `서${k + 1}` && s.st === 2 && s.grp === "서답형"), `서${k + 1}`);
      assert.equal(new Set(four.map((s) => s.key)).size, 4);
    }
    assert.equal(L.findIndex((s) => s.no === m.sceneNo(ex.items[0])), 0);
    assert.equal(m.mockScenes(ex, 1, 2, 1).length, 80, "서답형 단계");
    assert.ok(m.hasExtras(ex.id) && !m.hasExtras("munjeong-2026-2f-w01"));
  });
  test("해설 3단은 그림으로 풀기 + 판서만 · 다른 시험은 덧장면 없음 · 빠르기", () => {
    const L3 = m.mockScenes(ex, 1, 0, 3);
    assert.equal(L3.length, 40);
    assert.deepEqual(L3.slice(0, 2).map((s) => s.extra || "board"), ["solve", "board"]);
    assert.equal(m.mockScenes(mkExam("munjeong-2026-2f-w01"), 1, 0, 1).length, 20);
    const a = m.mockScenes(ex, 1, 0, 1)[1], b = m.mockScenes(ex, 2, 0, 1)[1];
    assert.ok(Math.abs(b.dur * 2 - a.dur) <= 2, "2× 길이");
    assert.ok(Math.abs(b.marks.at(-1).t * 2 - a.marks.at(-1).t) <= 2, "2× 눈금");
    for (const s of m.mockScenes(ex, 1, 0, 1).filter((x) => x.extra)) {
      assert.ok(s.dur >= 12000 && s.dur <= 60000, `${s.title.e} 길이 ${s.dur}`);
      s.marks.forEach((x, i) => { assert.ok(x.t >= 0 && x.t < s.dur); if (i) assert.ok(x.t > s.marks[i - 1].t, `${s.title.e} 눈금 차례`); });
      assert.ok(s.card && s.cardTag?.s && s.title.e.includes("서답형"));
    }
  });

  test("경전 · 사기 12(w03) — 12문항 × (한자 풀이 · 이야기 · 그림으로 풀기 · 판서) · 일곱 글자 한자도 그린다", () => {
    const ex3 = mkExam("munjeong-2026-2f-w03", 12);
    const L = m.mockScenes(ex3, 1, 0, 1);
    assert.equal(L.length, 48);
    assert.deepEqual(L.slice(32, 36).map((s) => s.extra || "board"), ["han", "story", "solve", "board"]);
    assert.ok(m.hasExtras(ex3.id));
    const han9 = m.single(L[32], L[32].dur - 10, "dark");
    for (const h of "三人行必有我師") assert.ok(han9.includes(`>${h}<`), `한자 ${h}`);
    assert.ok(!BAD.test(han9));
    for (const s of L.filter((x) => x.extra)) for (const k of [0.3, 0.999]) {
      const a = m.single(s, Math.round(s.dur * k), "light");
      assert.ok(!BAD.test(a), `${s.title.e} ${k}`);
    }
  });

  console.log("그리기");
  test("덧장면 60개 × 여러 순간 × 두 테마 × 단일 · 반쪽 — NaN · undefined 없음", () => {
    const L = m.mockScenes(ex, 1, 0, 1).filter((s) => s.extra);
    for (const s of L) {
      for (const k of [0, 0.15, 0.4, 0.7, 0.999]) {
        const t = Math.round(s.dur * k);
        for (const th of ["dark", "light"]) {
          const a = m.single(s, t, th);
          assert.ok(!BAD.test(a), `${s.title.e} t=${t} ${th}: ${a.match(BAD)?.[0]}`);
          if (k === 0.4) { const b = m.pane(s, t, th); assert.ok(!BAD.test(b), `${s.title.e} 반쪽 t=${t}`); }
        }
      }
    }
  });
  test("다 그려진 순간 — 한자 · 훈음 · 이야기 줄 · 풀이 줄 · 그림이 판에 있다", () => {
    const L = m.mockScenes(ex, 1, 0, 1);
    const g = m.GOSA20[0];
    const han = m.single(L[0], L[0].dur - 10, "dark");
    for (const [h, hoon, eum] of g.hz) assert.ok(han.includes(`>${h}<`) && han.includes(hoon) && han.includes(eum), `한자 ${h}`);
    assert.ok(han.includes("아침에 셋") && han.includes("쓰임"), "글자 그대로 · 쓰임");
    const st = m.single(L[1], L[1].dur - 10, "light");
    assert.ok(st.includes("저공") && st.includes("수학으로 바꾸면") && st.includes("🐒"), "이야기 줄 · 그림");
    const sv = m.single(L[2], L[2].dur - 10, "dark");
    assert.ok(sv.includes("그림으로 풀기") && (sv.match(/<line/g) || []).length > 10, "풀이 · 그래프");
    const early = m.single(L[2], 10, "dark");
    assert.ok((early.match(/<line/g) || []).length < (sv.match(/<line/g) || []).length, "그림은 박자에 맞춰 늘어난다");
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
