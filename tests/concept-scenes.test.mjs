// node tests/concept-scenes.test.mjs — 개념 장면(「움직이는 그림」 · features/concept-scenes) 검산. 실패 시 exit 1.
// ① 목록(index.js SCENE_KEYS)과 학기 파일의 SCENES 가 같은 씬을 담고, 씬마다 art(다크) · math(라이트) 두 판이 있다.
// ② 판마다: 제목 · 길이(6~20초) · 자막(0부터 · 차례대로 · 마지막 자막 뒤로 2.4초 이상 머묾 · 너무 길지 않음).
// ③ 그리기 훑기: 판마다 고른 간격 24곳 + 자막이 바뀌는 때 앞뒤 + 끝 — 오류 · NaN · undefined 없음, 중1 · 중2 장면에 √ 없음.
// ④ 재생 카드(components/SceneAv.jsx)가 두 그림체로 그려지고(제목 · 첫 자막 · 진행 막대 눈금), 자막 기울임은 변수 글자만.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

let n = 0, failed = 0;
async function test(name, fn) {
  n++;
  try { await fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.message}`); }
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "concept-scenes-"));
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const F = (p) => JSON.stringify(path.join(ROOT, "src", p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { kit, PALETTE, Paper } from ${F("features/concept-scenes/kit.jsx")};
import { SCENE_KEYS, loadSceneUnit, hasCodeScene, sceneUnitOf, sceneKeyOf } from ${F("features/concept-scenes/index.js")};
import { SCENES as M11 } from ${F("features/concept-scenes/m1-1.jsx")};
import { SCENES as M12 } from ${F("features/concept-scenes/m1-2.jsx")};
import { SCENES as M21 } from ${F("features/concept-scenes/m2-1.jsx")};
import { SCENES as M22 } from ${F("features/concept-scenes/m2-2.jsx")};
import { SCENES as M31 } from ${F("features/concept-scenes/m3-1.jsx")};
import { SCENES as M32 } from ${F("features/concept-scenes/m3-2.jsx")};
import { SCENES as H11 } from ${F("features/concept-scenes/h1-1.jsx")};
import { SCENES as H12 } from ${F("features/concept-scenes/h1-2.jsx")};
import { SCENES as H21 } from ${F("features/concept-scenes/h2-1.jsx")};
import { SCENES as H22 } from ${F("features/concept-scenes/h2-2.jsx")};
import { SCENES as H31 } from ${F("features/concept-scenes/h3-1.jsx")};
import { SCENES as H32 } from ${F("features/concept-scenes/h3-2.jsx")};
import { SCENES as H33 } from ${F("features/concept-scenes/h3-3.jsx")};
import SceneAv, { capRuns } from ${F("components/SceneAv.jsx")};
export const UNITS = { "m1-1": M11, "m1-2": M12, "m2-1": M21, "m2-2": M22, "m3-1": M31, "m3-2": M32, "h1-1": H11, "h1-2": H12, "h2-1": H21, "h2-2": H22, "h3-1": H31, "h3-2": H32, "h3-3": H33 };
export { SCENE_KEYS, loadSceneUnit, hasCodeScene, sceneUnitOf, sceneKeyOf, capRuns };
export const frame = (sc, look, t) => renderToStaticMarkup(<svg><Paper C={PALETTE[look]} uid="t" />{sc.draw(t, kit(look, PALETTE[look]))}</svg>);
export const card = (key, look) => renderToStaticMarkup(<SceneAv sceneKey={key} look={look} />);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const m = await import(pathToFileURL(out).href);
  const LOOKS = ["art", "math"];
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const bad = (s) => (s.match(/.{50}(NaN|undefined|Infinity|\[object Object\]).{30}/) || [""])[0];

  await test("목록과 학기 파일: 같은 씬 · 씬마다 두 판(art · math) · 열쇠 모양 「학기-번호:씬」", () => {
    for (const [u, keys] of Object.entries(m.SCENE_KEYS)) {
      const S = m.UNITS[u];
      assert.ok(S, `${u}: 학기 파일 없음`);
      assert.deepEqual(Object.keys(S).sort(), keys.map((k) => `${u}-${k}`).sort(), `${u}: 목록과 SCENES 가 다름`);
      for (const [key, pack] of Object.entries(S)) {
        assert.match(key, /^[a-z]\d-\d-\d{2}:[a-z][a-z0-9]*$/, `${key}: 열쇠 모양`);
        assert.equal(m.sceneUnitOf(key), u);
        for (const look of LOOKS) assert.equal(typeof pack[look]?.draw, "function", `${key}: ${look} 판 없음`);
      }
    }
    assert.ok(m.hasCodeScene("m2-1-07", "g") && m.hasCodeScene("m2-2-05", "pr"));
    assert.ok(!m.hasCodeScene("m2-1-07", "zz") && !m.hasCodeScene("m1-1-99", "a"));
    assert.equal(m.sceneKeyOf("m2-1-07", "k"), "m2-1-07:k");
  });

  await test("판마다: 제목 · 길이 6~20초 · 자막은 0부터 차례대로, 마지막 자막 뒤 2.4초 이상 · 자막 60자 이하", () => {
    for (const S of Object.values(m.UNITS)) for (const [key, pack] of Object.entries(S)) for (const look of LOOKS) {
      const sc = pack[look], at = `${key} ${look}`;
      assert.ok(typeof sc.title === "string" && sc.title.trim().length >= 4, `${at}: 제목`);
      assert.ok(sc.dur >= 6000 && sc.dur <= 20000, `${at}: 길이 ${sc.dur}`);
      assert.ok(Array.isArray(sc.caps) && sc.caps.length >= 2, `${at}: 자막 수`);
      assert.equal(sc.caps[0][0], 0, `${at}: 첫 자막은 0에서`);
      for (let i = 1; i < sc.caps.length; i++) assert.ok(sc.caps[i][0] - sc.caps[i - 1][0] >= 1800, `${at}: 자막 ${i} 간격 ${sc.caps[i][0] - sc.caps[i - 1][0]}`);
      assert.ok(sc.dur - sc.caps[sc.caps.length - 1][0] >= 2400, `${at}: 마지막 자막이 너무 늦음`);
      for (const [, s] of sc.caps) assert.ok(typeof s === "string" && s.trim() && s.length <= 60, `${at}: 자막 「${s}」`);
    }
  });

  await test("그리기 훑기: 판마다 고른 간격 24곳 + 자막 바뀌는 때 앞뒤 + 끝 — 오류 · NaN 없음 · 중1 · 중2 장면에 √ 없음", () => {
    let cnt = 0;
    for (const [u, S] of Object.entries(m.UNITS)) for (const [key, pack] of Object.entries(S)) for (const look of LOOKS) {
      const sc = pack[look];
      const ts = [0, sc.dur - 1, sc.dur];
      for (let i = 1; i < 24; i++) ts.push(Math.round((sc.dur * i) / 24));
      for (const [c] of sc.caps) if (c > 0) ts.push(c - 120, c + 400);
      for (const t of ts) {
        let s;
        try { s = m.frame(sc, look, t); } catch (e) { throw new Error(`${key} ${look} t=${t}: ${e.message}`); }
        cnt++;
        assert.ok(!BAD.test(s), `${key} ${look} t=${t}: ${bad(s)}`);
        assert.ok(s.length > 400, `${key} ${look} t=${t}: 그림이 비었음`);
        if (/^m[12]/.test(u)) assert.ok(!s.includes("√"), `${key} ${look} t=${t}: 중1 · 중2 장면에 √`);
      }
    }
    assert.ok(cnt > 2000, `훑은 순간 ${cnt}`);
  });

  await test("재생 카드: 두 그림체로 그려짐 — 제목 · 첫 자막 · 자막 눈금 · 처음 화면(처음부터 · 빠르기)", async () => {
    for (const u of Object.keys(m.SCENE_KEYS)) await m.loadSceneUnit(u);
    for (const [key, pack] of [["m2-1-12:k", m.UNITS["m2-1"]["m2-1-12:k"]], ["m2-2-10:t", m.UNITS["m2-2"]["m2-2-10:t"]]]) {
      for (const look of LOOKS) {
        const s = m.card(key, look), sc = pack[look];
        assert.ok(s.includes(`csv ${look}`) && s.includes("움직이는 그림"), `${key} ${look}: 카드 틀`);
        assert.ok(s.includes(sc.title.replace(/&/g, "&amp;")), `${key} ${look}: 제목`);
        assert.equal((s.match(/class="tick"/g) || []).length, sc.caps.length - 1, `${key} ${look}: 자막 눈금 수`);
        assert.ok(s.includes("1.5×") && s.includes("처음부터"), `${key} ${look}: 조작 단추`);
        assert.ok(!BAD.test(s), `${key} ${look}: ${bad(s)}`);
      }
    }
  });

  await test("자막 기울임: 변수 글자 덩이만(x · y · ax · f), 단위(g · cm · mm · km)는 그대로", () => {
    const it = (s) => m.capRuns(s).filter((r) => typeof r !== "string").map((r) => r.v);
    assert.deepEqual(it("x ≤ 6.25 — 6.25까지 색칠"), ["x"]);
    assert.deepEqual(it("y = ax + b(a ≠ 0)로는 못 그리는 두 직선"), ["y", "ax", "b", "a"]);
    assert.deepEqual(it("기계 f(x) = 2x"), ["f", "x", "x"]);
    assert.deepEqual(it("5% 200g의 소금 10g, 9% 100g의 소금 9g"), []);
    assert.deepEqual(it("30cm 양초, 1분에 0.5cm씩 · 44만 km · 0.1 mm"), []);
    assert.equal(m.capRuns("y절편 6").map((r) => (typeof r === "string" ? r : `<${r.v}>`)).join(""), "<y>절편 6");
    // 낱글자 변수(l · m · z · t)와 벡터 화살(⃗)은 함께 기울이고, 함수 이름(sin · cos · tan)과 숫자 뒤 단위는 그대로
    assert.deepEqual(it("p⃗ = a⃗ + t·d⃗ — 벡터 방정식"), ["p⃗", "a⃗", "t", "d⃗"]);
    assert.deepEqual(it("바닥 위의 직선 l과 공중의 직선 m, 세 수 (x, y, z)"), ["l", "m", "x", "y", "z"]);
    assert.deepEqual(it("그림자는 L·cosθ, 높이 = d × tanθ"), ["d"]);
    assert.deepEqual(it("'시속 60km'만으론 반쪽 · 길이 3 m"), []);
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
