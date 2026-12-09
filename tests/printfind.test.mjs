// 프린트 찾기(코드 → 놓인 곳) 시험.  node tests/printfind.test.mjs
// ① placesOf 순수 함수 — 곳마다 한 줄 · 모의고사는 두 곳(시험 · 해설 영상) · 하이픈 · 소문자 · 없는 코드
// ② 실제 목록 — 유형별 문제 세트(기본기 단원 · 시그니처 프린트) · 주차별 회차 · 초등부 세트의 코드가 모두 찾히고 주소가 맞다
// ③ 목록 하나를 못 읽어도 나머지로 답한다(failed) · ④ 입력칸 꼴(셋째 뒤 하이픈 · 0 O 1 I L 안내) · 칸 그리기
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "printfind-"));

// 공개 버킷(모의고사 · 스페셜)은 가짜 목록 — 그 밖은 public/ 파일
const FAKE = {
  "mock-exams/index.json": { v: 1, schools: [{ id: "fake", name: "가짜중학교" }], exams: [{ id: "mj-2-2-a", code: "ZZ2-3AB", title: "가짜중 2학년 2학기 기말 모의 1회", school: "fake" }] },
  "special-exams/index.json": { v: 1, exams: [{ id: "ask-elem", code: "QQ3-4CD", title: "어떤 질문이 더 좋을까? 초등부", icon: "❓" }] },
};
let down = new Set();
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.fetch = async (url) => {
  const u = String(url);
  for (const [k, v] of Object.entries(FAKE)) if (u.includes(k)) {
    if (down.has(k)) return { ok: false, status: 500, json: async () => null };
    return { ok: true, status: 200, json: async () => v };
  }
  if (down.has("weeks") && u.includes("/av-weeks/")) return { ok: false, status: 500, json: async () => null };
  const f = path.join(ROOT, "public", u.split("?")[0]);
  if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => null };
  return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, "utf8")) };
};

try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import PrintFind, { shownInput } from ${J("src/components/PrintFind.jsx")};
export { placesOf, findPrint, loadFindSources, hasConfusable, normCode, fmtCode } from ${J("src/lib/printfind.js")};
export { AV_LEVELS, avOfLevel } from ${J("src/lib/av.js")};
export { BASICS } from ${J("src/features/display/basics/index.js")};
export { WGRADES } from ${J("src/features/display/weeks/index.js")};
export { shownInput };
export const box = (th, init = "") => renderToStaticMarkup(<PrintFind theme={th} initial={init} />);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out, splitting: false,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env": JSON.stringify({ VITE_SUPABASE_URL: "http://localhost:1", VITE_SUPABASE_ANON_KEY: "test" }) },
    loader: { ".js": "jsx" },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const m = await import(pathToFileURL(out).href);
  const ALPHA = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

  await test("placesOf — 곳마다 한 줄 · 모의고사 두 곳 · 하이픈 · 소문자 · 없는 코드 · 같은 주소 한 번", () => {
    const src = {
      sol: [{ key: "eprint:X3K56Q", code: "X3K-56Q", title: "자리값 200제", icon: "🔟", grade: "초2" }, { key: "e-ten", title: "10 만들기", icon: "🔟", grade: "초1" }],
      basics: [{ id: "e-ten", code: "BHSCT4" }],
      weeks: [{ id: "w-e1-01a", code: "EPGYF5", grade: "초1", week: 1, slot: "A", title: "수 세기" }],
      elem: [{ no: 3, code: "X3K56Q", title: "같은 코드 다른 곳", icon: "🌱", grade: "초2" }],
      mock: [{ id: "mj-1", code: "ZZ23AB", title: "모의 1회", school: "가짜중" }],
      special: [{ id: "ask", code: "QQ34CD", title: "설문" }],
    };
    const a = m.placesOf("x3k-56q", src);
    assert.deepEqual(a.map((p) => p.href), ["#/av/eprint:X3K56Q", "#/sets/elem/03"]);
    assert.ok(a.every((p) => p.where && p.title && p.icon));
    assert.deepEqual(m.placesOf("BHS CT4", src).map((p) => p.href), ["#/av/e-ten"], "기본기 단원 — sol 줄에 code 가 없어도 basics 로");
    assert.equal(m.placesOf("EPGYF5", src)[0].sub, "초1 1주 A");
    assert.deepEqual(m.placesOf("ZZ2-3AB", src).map((p) => p.href), ["#/mock/mj-1", "#/mock/mj-1/video?from=av"]);
    assert.deepEqual(m.placesOf("QQ34CD", src).map((p) => p.href), ["#/special/ask"]);
    assert.deepEqual(m.placesOf("222222", src), []);
    assert.deepEqual(m.placesOf("X3K5", src), [], "6글자 아니면 없음");
    assert.equal(m.placesOf("X3K56Q", { sol: [src.sol[0], src.sol[0]] }).length, 1, "같은 주소는 한 번");
  });

  await test("목록 하나를 못 읽어도 나머지로 — 못 읽은 곳은 failed, 다음에 다시 읽음", async () => {
    down = new Set(["mock-exams/index.json", "weeks"]);
    const s2 = await m.loadFindSources(true);
    assert.deepEqual(s2.failed.sort(), ["주차별 기초 다지기", "학교별 모의고사"].sort(), s2.failed.join());
    assert.ok(s2.sol.length > 0 && s2.elem.length > 0, "나머지는 읽힘");
    down = new Set();
    const s3 = await m.loadFindSources();
    assert.deepEqual(s3.failed, [], "실패한 뒤에는 다시 읽는다");
  });

  const S = await m.loadFindSources(true);
  await test("실제 목록 — 다 읽힘 · 코드 글자 · 주소 꼴", () => {
    assert.deepEqual(S.failed, []);
    assert.ok(S.sol.length >= 200, `유형별 문제 세트 ${S.sol.length}`);
    assert.equal(S.weeks.length, m.WGRADES.length * 104, `주차별 회차 ${S.weeks.length}`);
    assert.ok(S.elem.length >= 17, `초등부 ${S.elem.length}`);
    const codes = [...S.basics.map((b) => b.code), ...S.sol.filter((x) => x.code).map((x) => m.normCode(x.code)), ...S.weeks.map((w) => w.code), ...S.elem.map((e) => e.code)];
    for (const c of codes) assert.match(m.normCode(c), ALPHA, `코드 ${c}`);
  });

  await test("실제 목록 — 모든 코드가 제자리로 찾힘(기본기 단원 · 시그니처 프린트 · 회차 · 초등부)", async () => {
    let k = 0;
    for (const it of S.sol) {
      const c = it.code || S.basics.find((b) => b.id === it.key)?.code;
      if (!c) continue;
      const r = await m.findPrint(c);
      assert.ok(r.places.some((p) => p.href === `#/av/${it.key}`), `${it.key} (${c})`); k++;
    }
    for (const w of S.weeks) { assert.ok(m.placesOf(w.code, S).some((p) => p.href === `#/av/${w.id}`), w.id); k++; }
    for (const e of S.elem) { assert.ok(m.placesOf(e.code, S).some((p) => p.href === `#/sets/elem/${String(e.no).padStart(2, "0")}`), `초등부 ${e.no}`); k++; }
    const mk = await m.findPrint("ZZ2-3AB");
    assert.equal(mk.places.length, 2, "모의고사 = 시험 + 해설 영상");
    assert.equal(mk.places[0].sub, "가짜중학교", "학교 id 가 아니라 이름");
    assert.equal(k, S.sol.length + S.weeks.length + S.elem.length - S.sol.filter((x) => !(x.code || S.basics.some((b) => b.id === x.key))).length, `확인한 코드 ${k}`);
  });

  await test("여러 곳에 놓인 코드 — 버튼으로 고르게 되는 실제 예가 있다면 모두 다른 주소", () => {
    const all = new Map();
    const add = (c, w) => { const x = m.normCode(c); all.set(x, [...(all.get(x) || []), w]); };
    for (const it of S.sol) { const c = it.code || S.basics.find((b) => b.id === it.key)?.code; if (c) add(c, it.key); }
    for (const w of S.weeks) add(w.code, w.id);
    for (const e of S.elem) add(e.code, `elem ${e.no}`);
    const multi = [...all].filter(([, v]) => v.length > 1);
    for (const [c] of multi) { const p = m.placesOf(c, S); assert.equal(new Set(p.map((x) => x.href)).size, p.length, c); }
    console.log(`   (여러 곳에 놓인 코드 ${multi.length}개${multi.length ? ` — 예: ${multi.slice(0, 3).map(([c, v]) => `${c}: ${v.join(", ")}`).join(" / ")}` : ""})`);
  });

  await test("입력칸 꼴 · 헷갈리는 글자 안내 · 칸 그리기(밝은 · 어두운)", () => {
    assert.equal(m.shownInput("x3k56q"), "X3K-56Q");
    assert.equal(m.shownInput("X3K-56Q-99"), "X3K-56Q");
    assert.equal(m.shownInput("x3"), "X3");
    assert.equal(m.shownInput("x3ko"), "X3K-O", "O 는 지우지 않고 보여 준다(안내용)");
    assert.equal(m.hasConfusable("X3K-O"), true);
    assert.equal(m.hasConfusable("X3K-56Q"), false);
    assert.equal(m.normCode("X3K-O"), "X3K", "O 는 코드가 아니다 → 찾기 단추 꺼짐");
    for (const th of ["light", "dark"]) {
      const h = m.box(th);
      assert.ok(h.includes("프린트 코드") && h.includes(`pf-${th}`) && !/undefined|NaN|\[object Object\]/.test(h), th);
    }
  });
} catch (e) {
  failed++; console.log("✗ 준비 실패\n  ", e.stack || e);
}
console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
