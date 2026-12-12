// node tests/display-drop32.test.mjs — 시청각 학습 「공 떨어뜨리기 확률 32제」(frames/drop32.jsx) 검산. 실패 시 exit 1.
// 문항: 32개 · 번호 1 ~ 32 · 단계 2 ~ 9마다 4문항(그릇 3 · 4개 × 공 3 ~ 6개) · 그릇마다 공 수의 합 = 공 수.
// 답: 공 n개의 길(2^(그릇 − 1))^n 가지를 모두 늘어놓아 센 확률과 같은지 · 판서 줄의 「=」 양쪽 계산식이 모두 같은 값인지 · 마지막 값 = 답.
// 길 세기 줄의 수 = 파스칼 삼각형 맨 아래 줄 · 공 1개의 확률 줄 = 길 / 모든 길.
// 장면: 카드뉴스 17(1단계, 「카1」 ~ 「카17」 — 풀이 열 장 + 12가지를 세는 여러 방법 일곱 장) + 문항 32 · 단계를 고르면 그 단계만 · 모든 장면을 여러 순간 × 두 테마 × 단일 · 반쪽으로 그려 오류가 없는지.
// 학생앱: 유형별 문제 세트에 「drop32:main」(경우의 수와 확률 단원 뒤) · 프린트 코드 · 📄 원본.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DROP32_ITEMS, DROP32_STAGE, pathsOf, totalOf } from "../src/features/display/drop32.js";
import { l10Plan } from "../src/features/display/lin10.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.message}`); }
}

/* ══════════ 분수 계산 ══════════ */
const B = (v) => BigInt(v);
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
const Q = (p, q = 1n) => { if (q < 0n) { p = -p; q = -q; } const g = gcd(p, q); return { p: p / g, q: q / g }; };
const mul = (a, b) => Q(a.p * b.p, a.q * b.q), div = (a, b) => Q(a.p * b.q, a.q * b.p);
const add = (a, b) => Q(a.p * b.q + b.p * a.q, a.q * b.q), sub = (a, b) => Q(a.p * b.q - b.p * a.q, a.q * b.q);
const same = (a, b) => a.p === b.p && a.q === b.q;
/** 계산식(수 · {분자/분모} · 괄호 · + − × ÷) → 값, 아니면 null */
function calc(src) {
  const s = src.trim();
  let i = 0;
  const peek = () => { while (s[i] === " ") i++; return s[i]; };
  function atom() {
    const c = peek();
    if (c === "(") { i++; const v = expr(); if (peek() !== ")") throw 0; i++; return v; }
    if (c === "{") {
      i++; let depth = 0, j = i;
      for (; j < s.length; j++) { if (s[j] === "{") depth++; else if (s[j] === "}") { if (!depth) break; depth--; } }
      const inner = s.slice(i, j), k = inner.indexOf("/");
      i = j + 1;
      const a = calc(inner.slice(0, k)), b = calc(inner.slice(k + 1));
      if (!a || !b) throw 0;
      return div(a, b);
    }
    const m = /^\d+/.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return Q(B(m[0]));
  }
  function term() { let v = atom(); for (;;) { const c = peek(); if (c === "×") { i++; v = mul(v, atom()); } else if (c === "÷") { i++; v = div(v, atom()); } else return v; } }
  function expr() { let v = term(); for (;;) { const c = peek(); if (c === "+") { i++; v = add(v, term()); } else if (c === "−") { i++; v = sub(v, term()); } else return v; } }
  try { const v = expr(); return peek() === undefined ? v : null; } catch { return null; }
}
/** 판서 줄 「머리: 식 = 식 = …」 — 계산식인 쪽들 */
const sides = (s) => (s.includes(":") ? s.slice(s.indexOf(":") + 1) : s).split("=").map((x) => calc(x)).filter(Boolean);

/** 길을 모두 늘어놓아 센 확률 */
function brute(k, cnt) {
  const per = 2 ** (k - 1), n = cnt.reduce((a, b) => a + b, 0);
  let good = 0n, all = 0n;
  const bin = (p) => p.toString(2).split("").filter((c) => c === "1").length;
  const rec = (d, tally) => {
    if (d === n) { all++; if (tally.every((c, i) => c === cnt[i])) good++; return; }
    for (let p = 0; p < per; p++) { const b = bin(p); tally[b]++; rec(d + 1, tally); tally[b]--; }
  };
  rec(0, Array(k).fill(0));
  return Q(good, all);
}

test("문항 32 · 번호 1 ~ 32 · 단계 2 ~ 9마다 4문항 · 그릇마다 공 수의 합 = 공 수 · 그릇 3개는 2 ~ 5단계, 4개는 6 ~ 9단계", () => {
  assert.equal(DROP32_ITEMS.length, 32);
  assert.deepEqual(DROP32_ITEMS.map((it) => it.no), Array.from({ length: 32 }, (_, i) => i + 1));
  for (let st = 2; st <= 9; st++) {
    const L = DROP32_ITEMS.filter((it) => it.st === st);
    assert.equal(L.length, 4, `${st}단계`);
    const [k, n] = DROP32_STAGE[st].match(/\d+/g).map(Number);
    for (const it of L) {
      assert.equal(it.fig.kind, "pegs"); assert.equal(it.fig.k, k, `${it.no}번 그릇 수`);
      assert.equal(it.fig.cnt.length, k); assert.equal(it.fig.cnt.reduce((a, b) => a + b, 0), n, `${it.no}번 공 수`);
      assert.ok(it.q.includes(`공 ${n}개`), `${it.no}번 발문`);
      assert.ok(!/√|순열|조합|\d!/.test(it.q + it.lines.map((x) => x.s).join(" ")), `${it.no}번 중2 과정`);
    }
    assert.equal(new Set(L.map((it) => it.fig.cnt.join())).size, 4, `${st}단계 4가지가 모두 다름`);
  }
  assert.deepEqual(DROP32_ITEMS[4].fig.cnt, [1, 1, 2], "5번 = 카드뉴스 문제(A 1 · B 1 · C 2)");
});

test("답: 길을 모두 늘어놓아 센 확률과 같다 · 판서 「=」 양쪽이 같은 값 · 마지막 값 = 답 · 길의 수 = 파스칼 삼각형", () => {
  let eq = 0;
  for (const it of DROP32_ITEMS) {
    const ans = calc(it.ans);
    assert.ok(ans, `${it.no}번 답 ${it.ans}`);
    assert.ok(same(ans, brute(it.fig.k, it.fig.cnt)), `${it.no}번 답이 센 것과 다름`);
    for (const ln of it.lines) {
      const v = sides(ln.s);
      for (let j = 1; j < v.length; j++) { assert.ok(same(v[j], v[0]), `${it.no}번 「${ln.s}」`); eq++; }
    }
    const last = sides(it.lines.at(-1).s).at(-1);
    assert.ok(last && same(last, ans), `${it.no}번 마지막 줄 = 답`);
    const P = pathsOf(it.fig.k), tot = totalOf(it.fig.k), at = it.fig.at;
    assert.ok(it.lines[at.path].s.includes(P.map((v, i) => `${"ABCD"[i]} ${v}`).join(" · ")), `${it.no}번 길 세기`);
    assert.ok(it.lines[at.prob].s.includes(P.map((v, i) => `${"ABCD"[i]} {${v}/${tot}}`).join(" · ")), `${it.no}번 공 1개의 확률`);
    // 한 순서의 확률 = 그릇마다 (길/모든 길)^(공 수)
    let one = Q(1n);
    it.fig.cnt.forEach((c, i) => { for (let q = 0; q < c; q++) one = mul(one, Q(B(P[i]), B(tot))); });
    assert.ok(same(sides(it.lines[at.one].s).at(-1), one), `${it.no}번 한 순서`);
    const l = l10Plan(it);
    assert.equal(l.lines.length, it.lines.length);
  }
  console.log(`   다시 계산한 등식 ${eq}개`);
});

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "display-drop32-"));
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const F = (p) => JSON.stringify(path.join(ROOT, "src/features/display", p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { PALETTE } from ${F("draw.jsx")};
import { FRAMES } from ${F("frames/index.js")};
import { drop32Scenes, DROP32_SPEC, Drop32Thumb } from ${F("frames/drop32.jsx")};
import { layoutOf } from ${F("frames/lin10.jsx")};
import { STAGE_REGION, PANE_REGION } from ${F("board.js")};
import { avItem, avOfLevel } from ${JSON.stringify(path.join(ROOT, "src/lib/av.js"))};
import { sigOf } from ${JSON.stringify(path.join(ROOT, "src/lib/sigprint.js"))};
export { FRAMES, drop32Scenes, DROP32_SPEC, layoutOf, STAGE_REGION, PANE_REGION, avItem, avOfLevel, sigOf };
const svg = (el) => renderToStaticMarkup(<svg>{el}</svg>);
export const scene = (sc, t, th) => svg(sc.render("m", t, PALETTE[th]));
export const pane = (sc, t, th) => svg(sc.pane(t, PALETTE[th], "L"));
export const thumb = (th) => svg(<Drop32Thumb C={PALETTE[th]} />);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const m = await import(pathToFileURL(out).href);
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const bad = (s) => (s.match(/.{50}(NaN|undefined|Infinity|\[object Object\]).{30}/) || [""])[0];

  test("장면: 카드뉴스 17(1단계 · 카1 ~ 카17) 먼저 + 문항 32 · 단계를 고르면 그 단계만 · 빠르기마다 길이", () => {
    const L = m.drop32Scenes("main", 1, 0);
    assert.equal(L.length, 49);
    assert.deepEqual(L.slice(0, 17).map((x) => x.no), Array.from({ length: 17 }, (_, i) => `카${i + 1}`));
    assert.deepEqual(L.slice(17).map((x) => x.no), Array.from({ length: 32 }, (_, i) => i + 1));
    assert.equal(new Set(L.map((x) => x.key)).size, 49);
    for (const st of m.DROP32_SPEC.stages("main")) assert.ok(m.drop32Scenes("main", 1, st.v).every((x) => x.st === st.v) && m.drop32Scenes("main", 1, st.v).length === (st.v === 1 ? 17 : 4), st.lab);
    const L2 = m.drop32Scenes("main", 2, 0);
    L.forEach((x, i) => assert.ok(Math.abs(L2[i].dur * 2 - x.dur) <= 2, `${x.no} 2배속 길이`));
    for (const x of L) assert.ok(x.marks.length >= 3 && x.card && x.tsz === "lesson" && typeof x.pane === "function", `${x.no} 눈금 · 목록 글자`);
  });

  test("판 배치: 단일 무대는 32문항 모두 그림(못 판)과 함께 흐르지 않고 · 반쪽 판도 그림이 있다", () => {
    const S = m.drop32Scenes("main", 1, 0).slice(17).map((x) => x.it);
    for (const it of S) {
      const A = m.layoutOf(it, m.STAGE_REGION);
      assert.ok(A.fig && !A.scroll && A.fig.s >= 0.6, `${it.no}번 무대`);
      assert.ok(m.layoutOf(it, m.PANE_REGION).fig, `${it.no}번 반쪽`);
    }
  });

  test("그리기: 카드 17 · 문항 32를 여러 순간 × 두 테마 × 단일 · 반쪽 — 오류 · NaN 없음, 카드뉴스 글자 · 공 쌓기", () => {
    let cnt = 0;
    const L = m.drop32Scenes("main", 1, 0);
    for (const sc of L) for (const th of ["dark", "light"]) for (const f of [0, 0.15, 0.4, 0.7, 0.99]) {
      const t = sc.dur * f;
      for (const h of [m.scene(sc, t, th), m.pane(sc, t, th)]) { assert.ok(!BAD.test(h), `${sc.no} ${th} ${f}: ${bad(h)}`); cnt++; }
    }
    const end = m.scene(L[0], L[0].dur, "dark");
    assert.ok(end.includes("공 4개를 떨어뜨리면"), "표지 제목");
    const it5 = L.find((x) => x.no === 5);
    const h = m.scene(it5, it5.dur - 10, "light");
    assert.equal((h.match(/<circle[^>]*r="13"[^>]*fill="#B37A0E"/g) || []).length, 4, "5번 끝: 그릇에 공 4개");
    for (const th of ["dark", "light"]) assert.ok(!BAD.test(m.thumb(th)), "작은 그림");
    console.log(`   그림 ${cnt}장`);
  });

  test("학생앱: 유형별 문제 세트 중등에 「drop32:main」(경우의 수와 확률 뒤) · 프린트 코드 · 📄 원본", () => {
    const it = m.avItem("drop32:main");
    assert.ok(it && it.sig && it.cat === "sol" && it.level === "중등" && it.n === 32, "항목");
    assert.equal(it.code, "9KJ-HG2");
    assert.ok(m.sigOf("drop32:main"), "원본 받기");
    const L = m.avOfLevel("중등").map((x) => x.key);
    assert.ok(L.indexOf("drop32:main") > L.indexOf("m-prob"), "경우의 수와 확률 단원 뒤");
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
