// node tests/display-mascot.test.mjs — 시청각 해설에 함께 나오는 동물(features/display/mascot.js · frames/mascot.jsx) 시험. 실패 시 exit 1.
// ① 누구: 키위새판 단원(m-kw…)만 — 기본 키위새, 「동물」 옵션이면 문항마다 그 동물(문항 글의 동물과 같은 종) · 다른 단원은 없음.
// ② 움직임(시각만의 함수): 첫 문항은 오른쪽 밖에서 들어옴 · 문제를 읽는 동안 왼쪽으로 다가옴 · 긴 줄을 쓰는 동안 물러났다 돌아옴 ·
//    제 키 높이까지 내려온 판서는 겹치지 않게 비켜남(자리가 없으면 끝에 숨되 조금은 보임) · 그림이 있으면 그림 속으로 · 답이 나오면 폴짝.
// ③ 전수: 키위새판 13단원 1,300문항 × 무대 · 반쪽 판 — 끊기지 않고(한 걸음이 작다) · 판 왼쪽 밖으로 안 나가고 · 보이는 글자 칸과 겹치지 않는다.
// ④ 그리기(SSR): 키위새는 선 그림(어두운 판에서는 밝은 선) · 다른 동물은 옆모습 그림 · 두 테마 · 듀얼 반쪽 판 · 오류 글자 없음.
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
const J = (p) => JSON.stringify(path.join(ROOT, p));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "display-mascot-"));
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { PALETTE } from ${J("src/features/display/draw.jsx")};
export { mascotPose, mascotBase, MASCOT } from ${J("src/features/display/mascot.js")};
export { petAsp } from ${J("src/features/display/frames/mascot.jsx")};
export { STAGE_REGION, PANE_REGION } from ${J("src/features/display/board.js")};
export { l10Plan } from ${J("src/features/display/lin10.js")};
export { layoutOf } from ${J("src/features/display/frames/lin10.jsx")};
export { BASICS, basicOf, loadBasic, basicCached } from ${J("src/features/display/basics/index.js")};
export { animalSet, avPetOf, animalById, animalFor, textName } from ${J("src/lib/animals.js")};
import { basicScenes } from ${J("src/features/display/frames/basics.jsx")};
export { basicScenes };
export const draw = (sc, t, th, pane) => renderToStaticMarkup(<svg>{pane ? sc.pane(t, PALETTE[th], "L") : sc.render("m", t, PALETTE[th])}</svg>);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env": JSON.stringify({ VITE_SUPABASE_URL: "http://localhost:1", VITE_SUPABASE_ANON_KEY: "test" }) },
    loader: { ".js": "jsx" },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const m = await import(pathToFileURL(out).href);
  const KW = m.BASICS.filter((b) => /^m-kw/.test(b.id));
  await Promise.all([...KW.map((b) => m.loadBasic(b.id)), m.loadBasic("m-eqage"), m.loadBasic("e-ten")]);
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const REG = [m.STAGE_REGION, m.PANE_REGION];
  const pose = (it, t, R, first = false, asp = 1.18) => m.mascotPose({ Lo: m.layoutOf(it, R), P: m.l10Plan(it), t, region: R, asp, first });

  await test("누구: 키위새판 13단원만 · 기본 키위새 · 「동물」 옵션이면 문항마다 그 동물(문항 글의 동물과 같은 종) · 다른 단원은 없음", () => {
    assert.equal(KW.length, 13);
    const meta = m.basicOf("m-kwage"), set = m.basicCached("m-kwage");
    assert.equal(m.avPetOf(meta.id, set.items[0]), "kiwi");
    assert.equal(m.avPetOf("m-eqage", set.items[0]), null);
    assert.equal(m.avPetOf("e-ten", {}), null);
    for (const pick of ["mix", "dog", "cat", "bird", "horse", "bear", "farm", "wild"]) {
      const v = m.animalSet(meta, set, pick);
      for (const it of v.set.items.slice(0, 30)) {
        const a = m.animalFor(pick, it.no);
        assert.equal(m.avPetOf(v.meta.id, it), a.id, `${pick} ${it.no}`);
        if (/키위새/.test(set.items[it.no - 1].q) && !/거북/.test(it.q)) assert.ok(it.q.includes(m.textName(a)), `${pick} ${it.no} 글과 같은 동물`);
      }
    }
    assert.equal(m.animalSet(meta, set, "kiwi").set, set, "키위새면 문항 그대로");
  });

  await test("움직임: 첫 문항은 오른쪽 밖에서 들어옴 · 그 뒤 문항은 제자리에서 · 문제를 읽는 동안 왼쪽으로 다가옴(왼쪽을 봄) · 답이 나오면 폴짝", () => {
    const it = m.basicCached("m-kwage").items[0], P = m.l10Plan(it);
    for (const R of REG) {
      const B = m.mascotBase(R, 1.18);
      const p0 = pose(it, 0, R, true), p1 = pose(it, m.MASCOT.IN, R, true), q0 = pose(it, 0, R, false);
      assert.ok(p0.x >= B.edge && p0.hide >= 1, `${R.key} 첫 문항 — 밖에서`);
      assert.ok(Math.abs(p1.x - B.home) < 2 && p1.hide === 0, `${R.key} 들어와 제자리`);
      assert.ok(pose(it, 500, R, true).moving && pose(it, 500, R, true).flip, "들어올 때 왼쪽을 보고 걷는다");
      assert.ok(Math.abs(q0.x - B.home) < 1e-6, `${R.key} 그 뒤 문항은 제자리`);
      const mid = pose(it, m.MASCOT.WAIT + m.MASCOT.WALK + 200, R);
      assert.ok(Math.abs(mid.x - B.near) < 2 && mid.x < B.home - 100 && mid.flip, `${R.key} 다가옴`);
      const ch = pose(it, P.ans + 500 + 230, R);
      assert.ok(ch.cheer && ch.lift > B.h * 0.1, `${R.key} 답이 나오면 폴짝`);
      assert.ok(!pose(it, P.ans + 500 + m.MASCOT.CHEER + 300, R).cheer);
    }
  });

  await test("밀려남: 긴 줄을 쓰는 동안 물러났다가 돌아옴 · 제 키 높이까지 내려온 줄은 비켜나 겹치지 않음 · 자리가 없으면 끝에 숨되 조금은 보임", () => {
    const R = m.STAGE_REGION, B = m.mascotBase(R, 1.2);
    const P = { q: [0, 3000], plan: [3000, 5000], lines: [{ a: 6000, b: 9000 }, { a: 10000, b: 13000 }], ans: 14000, dur: 20000 };
    const row = (right, bot) => ({ L: 60, top: bot - 50, right, bot });
    const high = { rows: [row(B.near + 200, 400), row(500, 470)], ans: { x: 60, top: 480, h: 60, w: 200 }, planBottom: 300 };
    const at = (Lo, t) => m.mascotPose({ Lo, P, t, region: R, asp: 1.2 });
    assert.ok(Math.abs(at(high, 5900).x - B.near) < 1, "쓰기 전엔 다가와 있다");
    const w = at(high, 8000);
    assert.ok(Math.abs(w.x - (B.near + 230)) < 1 && w.x > B.near + 100, "긴 줄 — 줄 끝 오른쪽으로 물러남");
    assert.ok(at(high, 6300).moving && !at(high, 6300).flip, "물러날 때는 오른쪽을 보고 달린다");
    assert.ok(Math.abs(at(high, 9000 + 500 + 1400 + 100).x - B.near) < 1, "다 쓰면 돌아온다");
    const low = { rows: [row(700, 500), row(B.home - 40, R.bottom - 30)], ans: { x: 60, top: 400, h: 50, w: 100 }, planBottom: 300 };
    const l = at(low, 12000);
    assert.ok(l.x >= B.home - 40 + 29 && l.x <= B.peek + 1e-6, "키 높이 줄 — 줄 끝 오른쪽으로");
    assert.ok(Math.abs(at(low, 19000).x - l.x) < 1, "그 줄이 있는 동안 그대로");
    const full = { rows: [row(R.right, R.bottom - 20)], ans: null, planBottom: 300 };
    const f = at(full, 9000);
    assert.ok(Math.abs(f.x - B.peek) < 1e-6 && f.hide > 0.3 && f.hide < 0.7, `자리가 없으면 끝에 반쯤(${f.hide.toFixed(2)})`);
    const two = at({ rows: [row(400, 300)], two: { x: 800, top: 200 }, planBottom: 250 }, 9000);
    assert.ok(Math.abs(two.x - B.peek) < 1e-6, "두 단 판 — 판서가 시작되면 끝으로");
  });

  await test("그림 속으로: 그림이 있는 문항은 문제를 읽고 나면 그림 바닥으로 폴짝(작아짐 · 포물선) — 글자에 밀리지 않음", () => {
    const R = m.STAGE_REGION, B = m.mascotBase(R, 1.2);
    const P = { q: [0, 3000], plan: [3000, 5000], lines: [{ a: 6000, b: 9000 }], ans: 10000, dur: 16000 };
    const Lo = { rows: [{ L: 60, top: 780, right: 1500, bot: 850 }], ans: null, planBottom: 300, fig: { x: 900, y: 260, w: 520, h: 380, s: 1 } };
    const at = (t) => m.mascotPose({ Lo, P, t, region: R, asp: 1.2 });
    assert.equal(at(2900).inFig, 0);
    const j = at(3000 + m.MASCOT.JUMP / 2);
    assert.ok(j.lift > B.h * 0.4 && j.inFig > 0.4 && j.inFig < 0.6, "뛰는 중");
    const s = at(3000 + m.MASCOT.JUMP + 100);
    assert.ok(Math.abs(s.x - 910) < 1e-6 && Math.abs(s.y - (260 + 380 - 4)) < 1e-6 && Math.abs(s.s - 0.62) < 1e-6, "그림 왼쪽 아래에 작게");
    assert.ok(Math.abs(at(9000).x - 910) < 1e-6, "판서가 내려와도 그림 속 그대로");
  });

  await test("전수: 키위새판 1,300문항 × 무대 · 반쪽 판 — 끊기지 않고 · 판 왼쪽 안 · 숨어도 조금은 보이고 · 보이는 판서 · 답 칸과 겹치지 않음", () => {
    let frames = 0, pushed = 0, peek = 0;
    for (const b of KW) for (const it of m.basicCached(b.id).items) for (const R of REG) {
      const Lo = m.layoutOf(it, R), P = m.l10Plan(it), B = m.mascotBase(R, 1.18);
      let prev = null;
      for (let t = 0; t <= P.dur; t += 40) {
        const p = m.mascotPose({ Lo, P, t, region: R, asp: 1.18, first: it.no === 1 });
        frames++;
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.lift) && p.h > 0, `${b.id} ${it.no} ${R.key} ${t}`);
        assert.ok(p.x >= R.left + 200 && p.hide <= 0.67 || (it.no === 1 && t < m.MASCOT.IN), `${b.id} ${it.no} ${R.key} ${t} 자리 ${p.x.toFixed(0)} · 숨음 ${p.hide.toFixed(2)}`);
        if (prev) assert.ok(Math.abs(p.x - prev.x) <= 42, `${b.id} ${it.no} ${R.key} ${t} 한 걸음 ${Math.abs(p.x - prev.x).toFixed(1)}`);
        prev = p;
        if (p.x > B.near + 5 && t > m.MASCOT.IN + m.MASCOT.WAIT + m.MASCOT.WALK) pushed++;
        if (p.hide > 0.05) peek++;
        if (Lo.scroll || Lo.two || Lo.fig) continue;
        // 다 드러난 칸(나타난 지 PUSH 지난 줄 · 답)과 몸이 겹치지 않는다
        const top = p.y - p.h;
        (Lo.rows || []).forEach((r, i) => {
          if (P.lines[i] && t >= P.lines[i].a + m.MASCOT.PUSH && r.bot > top + 1 && p.x < B.peek - 1e-6) assert.ok(p.x >= r.right, `${b.id} ${it.no} ${R.key} ${t} ${i}째 줄과 겹침`);
        });
        if (t >= P.ans + m.MASCOT.PUSH && Lo.ans.top + Lo.ans.h > top + 1 && p.x < B.peek - 1e-6) assert.ok(p.x >= Lo.ans.x - 8 + Lo.ans.w, `${b.id} ${it.no} ${R.key} ${t} 답 칸과 겹침`);
      }
    }
    console.log(`   자리 ${frames}번 · 밀려난 순간 ${pushed} · 끝에 숨은 순간 ${peek}`);
    assert.ok(pushed > 1000, "밀려나는 순간이 실제로 있다");
  });

  await test("그리기: 키위새는 선 그림(어두운 판은 밝은 선) · 다른 동물은 옆모습 그림 · 반쪽 판 · 두 테마 · 다른 단원에는 없음 · 오류 글자 없음", () => {
    const meta = m.basicOf("m-kwspd"), set = m.basicCached("m-kwspd");
    const K = m.basicScenes(meta, set, 1, 0);
    const D = (() => { const v = m.animalSet(meta, set, "dog"); return m.basicScenes(v.meta, v.set, 1, 0); })();
    for (const th of ["dark", "light"]) for (const pane of [false, true]) for (const t of [0, 400, 5000, 20000]) {
      const h = m.draw(K[3], t, th, pane);
      assert.ok(!BAD.test(h), `${th} ${pane} ${t}`);
      assert.equal((h.match(/class="av-pet"/g) || []).length, 1);
      assert.ok(h.includes('data-pet="kiwi"') && h.includes("<ellipse") && h.includes(th === "dark" ? 'stroke="#F2E8D0"' : 'stroke="#3B3021"'), `키위새 선 그림 ${th}`);
      const g = m.draw(D[3], t, th, pane);
      const id = m.animalFor("dog", D[3].no).id;
      assert.ok(!BAD.test(g) && g.includes(`data-pet="${id}"`) && g.includes(`href="/haeuso/pets/${id}-s.webp"`), `강아지 ${id}`);
    }
    assert.ok(m.draw(K[0], 300, "dark", false).includes('class="av-pet"'), "첫 문항 — 들어오는 중에도 그린다");
    for (const id of ["m-eqage", "e-ten"]) {
      const S = m.basicScenes(m.basicOf(id), m.basicCached(id), 1, 0);
      assert.ok(!m.draw(S[0], 3000, "dark", false).includes("av-pet"), `${id} 에는 없음`);
    }
    for (const id of ["kiwi", "corgi", "macaw"]) assert.ok(m.petAsp(id) > 0.4 && m.petAsp(id) < 2, id);
    assert.ok(fs.existsSync(path.join(ROOT, "public/haeuso/pets", `${m.animalFor("mix", 7).id}-s.webp`)), "옆모습 그림 파일");
  });
} catch (e) {
  failed++;
  console.log(`✗ 준비 실패\n   ${e.stack || e.message}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
