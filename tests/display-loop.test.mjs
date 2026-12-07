// node tests/display-loop.test.mjs — 해설 액자 「다 보면」 단추(한 문항 반복 → 세트 반복 → 이어 재생) 시험. 실패 시 exit 1.
// ① 차례 · 이름 · 기억(frames/loop.js): 누를 때마다 한 문항 반복 → 세트 반복 → 이어 재생 → 한 문항 반복, 처음은 세트 반복,
//    예전 rep: true(이 문항 반복)는 한 문항 반복, 바꿨을 때 잠깐 뜨는 말(받침에 맞는 조사).
// ② 다음 프린트(lib/av.js avNext · solItemOf): 학교급마다 유형별 문제 세트를 한 바퀴 — 모든 줄을 한 번씩 · 끝 다음은 처음 · 학교급을 넘지 않음,
//    단원 다음은 그 단원 뒤에 붙은 시그니처 프린트, 붙은 프린트 끝 다음은 다음 단원. 유형 · 회차 key 는 목록에 없어 null.
// ③ 듀얼 「전부」 spec 의 nextOf(frames/allspec.jsx allNext): 프린트 · 단원은 ②와 같고, 회차는 그 학년의 다음 회차(104 — 끝 다음은 처음),
//    유형(예전 기억)은 그 학교급의 다음 유형, 모르는 key 는 null.
// ④ 판 기억(paneLoad): loop 가 먼저 · 예전 rep: true → 한 문항 반복 · 없으면 세트 반복 · 비운 동안은 이어 재생도 그 프린트 안에서(다음 프린트는 보는 동안만).
// ⑤ 그리기(SSR): 단일 모드 단추 이름이 기억(ash.display.loop)대로 · 세트 반복이 아니면 켜진 색 · 기억이 없으면 그 세트의 예전 「이 문항 반복」으로,
//    듀얼 판마다 단추 이름 · 머리 오른쪽 글자(한 문항 반복 · 이어 재생 — 세트 반복은 적지 않음) · 왼쪽 머리는 오른쪽과 겹치지 않는 폭(paneHead maxW).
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "display-loop-"));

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
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { PALETTE } from ${J("src/features/display/draw.jsx")};
import { Btn, Ic, FrameIc } from ${J("src/features/display/stage-ui.jsx")};
import { LessonFrame } from ${J("src/features/display/frames/lesson.jsx")};
export { paneLoad, paneHead } from ${J("src/features/display/frames/lesson.jsx")};
export { LOOPS, LOOP_DEF, LOOP_LSK, fixLoop, nextLoop, loopFrom, loopHint, loopTitle, nextIn } from ${J("src/features/display/frames/loop.js")};
export { L10_SPEC } from ${J("src/features/display/frames/lin10.jsx")};
export { AV_LEVELS, avOfCat, avNext, solItemOf, typesOfLevel } from ${J("src/lib/av.js")};
export { allSpecFor, allNext } from ${J("src/features/display/frames/allspec.jsx")};
export { WGRADES, loadWeekIndex } from ${J("src/features/display/weeks/index.js")};
const props = (th) => ({ C: PALETTE[th], ui: { Btn, Ic, FrameIc }, ctl: true, poke: () => {}, inert: false, isFs: false, toggleFs: () => {},
  onTheme: () => {}, onGallery: () => {}, onExit: () => {}, mode: "m", onMode: () => {} });
export const frame = (spec, th, extra = {}) => renderToStaticMarkup(<LessonFrame spec={spec} {...props(th)} {...extra} />);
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
  const BAD = /NaN|undefined|Infinity|\[object Object\]/;
  const SOL = m.avOfCat("sol");
  /** 단추 하나 — [켜진 색, 이름] (반복 · 이어 재생 이름을 가진 단추) */
  const loopBtns = (h) => [...h.matchAll(/class="dsp-btn( on)?" title="((?:한 문항 반복|세트 반복|이어 재생)[^"]*)"/g)].map((x) => [!!x[1], x[2]]);

  await test("차례 · 이름: 누를 때마다 한 문항 반복 → 세트 반복 → 이어 재생 → 한 문항 반복 · 처음은 세트 반복 · 모르는 값은 세트 반복", () => {
    assert.deepEqual(m.LOOPS.map((x) => x.lab), ["한 문항 반복", "세트 반복", "이어 재생"]);
    assert.equal(m.LOOP_DEF, "set");
    assert.deepEqual(["one", "set", "next"].map(m.nextLoop), ["set", "next", "one"]);
    let v = "one";
    const seen = [];
    for (let i = 0; i < 6; i++) { seen.push(v); v = m.nextLoop(v); }
    assert.deepEqual(seen, ["one", "set", "next", "one", "set", "next"]);
    assert.equal(m.fixLoop("xx"), "set");
    assert.equal(m.nextLoop(undefined), "next", "기억 없음(세트 반복) 다음은 이어 재생");
    assert.equal(m.loopTitle("set", "R"), "세트 반복 (R) · 누르면 이어 재생");
    assert.equal(m.loopTitle("next"), "이어 재생 · 누르면 한 문항 반복");
    assert.equal(m.loopTitle("one"), "한 문항 반복 · 누르면 세트 반복");
  });

  await test("기억: loop 가 먼저 · 예전 rep: true(이 문항 반복)는 한 문항 반복 · 없으면 세트 반복", () => {
    assert.equal(m.loopFrom(null), "set");
    assert.equal(m.loopFrom({ rep: true }), "one");
    assert.equal(m.loopFrom({ rep: false }), "set");
    assert.equal(m.loopFrom({ rep: true, loop: "next" }), "next");
    assert.equal(m.loopFrom({ loop: "bogus" }), "set");
  });

  await test("잠깐 뜨는 말 — 세트를 부르는 말에 맞는 조사(프린트를 · 프린트로 · 단원을 · 단원으로 · 회차로 · 시험으로)", () => {
    assert.equal(m.loopHint("one"), "이 문항만 되풀이해요");
    assert.equal(m.loopHint("set"), "이 프린트 전체를 돌고 돌아요");
    assert.equal(m.loopHint("next"), "이 프린트를 다 보면 다음 프린트로 넘어가요");
    assert.equal(m.loopHint("next", "단원"), "이 단원을 다 보면 다음 단원으로 넘어가요");
    assert.equal(m.loopHint("next", "회차"), "이 회차를 다 보면 다음 회차로 넘어가요");
    assert.equal(m.loopHint("next", "시험"), "이 시험을 다 보면 다음 시험으로 넘어가요");
    assert.equal(m.loopHint("next", "세트"), "이 세트를 다 보면 다음 세트로 넘어가요");
    assert.equal(m.loopHint("next", "유형"), "이 유형을 다 보면 다음 유형으로 넘어가요");
    assert.deepEqual([m.nextIn([1, 2, 3], 3), m.nextIn([1, 2, 3], 1), m.nextIn([1, 2], 9), m.nextIn([], 1)], [1, 2, 1, null]);
  });

  await test("다음 프린트(avNext): 학교급마다 유형별 문제 세트를 한 바퀴 — 모든 줄 한 번씩 · 끝 다음은 처음 · 학교급을 넘지 않음", () => {
    for (const lv of m.AV_LEVELS) {
      const L = SOL.filter((x) => x.level === lv);
      assert.ok(L.length > 10, lv);
      const seen = [];
      let k = L[0].key;
      for (let i = 0; i < L.length; i++) { seen.push(k); const nx = m.avNext(k); assert.equal(nx.level, lv, `${k} 다음이 다른 학교급`); k = nx.key; }
      assert.equal(k, L[0].key, `${lv} 한 바퀴 뒤 처음`);
      assert.deepEqual(seen, L.map((x) => x.key), `${lv} 목록 차례 그대로`);
      assert.equal(m.avNext(L.at(-1).key).key, L[0].key, `${lv} 끝 다음은 처음`);
    }
    assert.equal(m.avNext("e-ten.3"), null, "유형 key 는 목록에 없다");
    assert.equal(m.avNext("w-e3-07a"), null, "회차 key 는 목록에 없다");
  });

  await test("다음 프린트: 단원 다음은 그 단원 뒤에 붙은 시그니처 프린트 · 붙은 프린트 끝 다음은 다음 단원(액자가 바뀐다)", () => {
    let pairs = 0;
    for (let i = 0; i + 1 < SOL.length; i++) {
      const a = SOL[i], b = SOL[i + 1];
      if (a.level !== b.level) continue;
      assert.equal(m.avNext(a.key).key, b.key);
      if (!a.sig && b.sig) { pairs++; assert.notEqual(a.frame, b.frame, `${a.key} → ${b.key} 다른 액자`); }
    }
    assert.ok(pairs >= 10, `단원 → 시그니처 프린트 ${pairs}곳`);
    const mix = SOL.find((x) => x.key === "e-mix");
    if (mix) assert.ok(m.avNext("e-mix").sig, "e-mix 다음은 그 뒤에 붙은 시그니처 프린트");
  });

  await test("solItemOf: 액자 · 세트로 유형별 문제 세트 항목 찾기(기본기 단원 · 시그니처 프린트 · 숫자 세트) · 유형 · 회차는 null", () => {
    for (const it of SOL) assert.equal(m.solItemOf(it.frame, it.set)?.key, it.key, it.key);
    assert.equal(m.solItemOf("lin10", "1")?.key, "lin10:1", "숫자 세트는 글자로도");
    assert.equal(m.solItemOf("basic-e", "e-ten.3"), null);
    assert.equal(m.solItemOf("basic-e", "w-e3-07a"), null);
    assert.equal(m.solItemOf("hanoi", null), null);
  });

  await test("듀얼 「전부」 nextOf(allNext): 프린트 · 단원은 avNext · 회차는 그 학년 다음 회차(끝 다음은 처음) · 유형은 다음 유형 · 모르는 key 는 null", async () => {
    for (const it of SOL) assert.equal(m.allNext(it.key), m.avNext(it.key).key, it.key);
    const A = m.allSpecFor(m.L10_SPEC);
    assert.equal(A.nextOf("lin10:1"), m.avNext("lin10:1").key, "spec.nextOf");
    assert.equal(m.allNext("w-e3-07a"), null, "회차 목록을 아직 안 읽었으면 null(이 프린트 처음으로)");
    const h = await m.loadWeekIndex("e3");
    const S = h.sessions;
    assert.equal(S.length, 104);
    assert.equal(m.allNext(S[0].id), S[1].id);
    assert.equal(m.allNext(S[10].id), S[11].id);
    assert.equal(m.allNext(S.at(-1).id), S[0].id, "104회차 다음은 처음");
    const T = m.typesOfLevel("초등");
    assert.ok(T.length >= 5);
    assert.equal(m.allNext(T[0].id), T[1].id);
    assert.equal(m.allNext(T[4].id), T[5].id, "단원의 5단계 다음은 다음 단원의 1단계");
    assert.equal(m.allNext(T.at(-1).id), T[0].id);
    assert.equal(m.allNext("없는-key"), null);
  });

  await test("판 기억(paneLoad): loop 가 먼저 · 예전 rep → 한 문항 반복 · 없으면 세트 반복 · 비운 동안 이어 재생도 그 프린트 안에서 돈다", () => {
    const S = m.L10_SPEC, now = 1_700_000_000_000;
    assert.equal(m.paneLoad(S, null, "L", 1, now).loop, "set");
    const L = S.scenes(1, 2, 0);
    const o = { set: 1, st: 0, sp: 2, i: 1, t0: now - (L[1].dur + L[2].dur + 400), held: null };
    const a = m.paneLoad(S, { ...o, rep: true }, "L", 1, now);
    assert.deepEqual([a.loop, a.i, now - a.t0], ["one", 1, (L[1].dur + L[2].dur + 400) % L[1].dur], "한 문항 반복 — 그 문항 안에서");
    const b = m.paneLoad(S, { ...o, loop: "next" }, "L", 1, now);
    assert.deepEqual([b.loop, b.i, now - b.t0], ["next", 3, 400], "이어 재생 — 비운 동안은 이 프린트 안에서(세트 반복과 같은 자리)");
    const c = m.paneLoad(S, { ...o, loop: "set", rep: true }, "L", 1, now);
    assert.deepEqual([c.loop, c.i], ["set", 3]);
    assert.ok(!("rep" in c), "판 기억은 loop 하나로");
    const total = L.reduce((x, s) => x + s.dur, 0);
    const d = m.paneLoad(S, { ...o, t0: now - total * 3 - 250, i: 0, loop: "next" }, "L", 1, now);
    assert.deepEqual([d.i, now - d.t0], [0, 250], "세 바퀴 비워도 같은 프린트의 같은 자리");
  });

  await test("단일 모드 단추: 기억(ash.display.loop)대로 이름 · 세트 반복이 아니면 켜진 색 · 기억이 없으면 그 세트의 예전 「이 문항 반복」 — 두 테마", () => {
    const S = m.L10_SPEC;
    for (const th of ["dark", "light"]) {
      for (const [v, on, title] of [["one", true, "한 문항 반복 (R) · 누르면 세트 반복"], ["set", false, "세트 반복 (R) · 누르면 이어 재생"],
        ["next", true, "이어 재생 (R) · 누르면 한 문항 반복"]]) {
        store[m.LOOP_LSK] = JSON.stringify(v);
        const h = m.frame(S, th);
        assert.ok(!BAD.test(h), `${v} ${th}`);
        assert.deepEqual(loopBtns(h), [[on, title]], `${v} ${th}`);
        assert.ok(!h.includes("이 장면 반복"), "예전 켜고 끄기 단추는 없다");
      }
      delete store[m.LOOP_LSK];
      store[`${S.lsk}.1.0`] = JSON.stringify({ i: 2, t0: Date.now() - 500, held: null, rep: true });
      assert.deepEqual(loopBtns(m.frame(S, th)), [[true, "한 문항 반복 (R) · 누르면 세트 반복"]], "예전 이 문항 반복 기억");
      delete store[`${S.lsk}.1.0`];
      assert.deepEqual(loopBtns(m.frame(S, th)), [[false, "세트 반복 (R) · 누르면 이어 재생"]], "처음은 세트 반복");
      store[m.LOOP_LSK] = JSON.stringify("bogus");
      assert.deepEqual(loopBtns(m.frame(S, th)), [[false, "세트 반복 (R) · 누르면 이어 재생"]], "모르는 기억은 세트 반복");
      delete store[m.LOOP_LSK];
    }
  });

  await test("듀얼 판마다 단추 · 머리 오른쪽 글자(한 문항 반복 · 이어 재생 — 세트 반복은 적지 않음) · 단일 기억과 따로 · 두 테마", () => {
    const S = m.L10_SPEC, A = m.allSpecFor(S), now = Date.now();
    store[`${S.lsk}.mode`] = JSON.stringify("dual");
    store[m.LOOP_LSK] = JSON.stringify("one");
    const P = (set, extra) => ({ set, st: 0, sp: 1, i: 1, t0: now - 300, held: null, ...extra });
    for (const th of ["dark", "light"]) {
      store[`${A.lsk}.dual`] = JSON.stringify({ L: P("lin10:1", { loop: "next", sp: 1.5 }), R: P("lin10:2", { rep: true, held: 200 }) });
      const h = m.frame(S, th);
      assert.ok(!BAD.test(h), th);
      assert.equal((h.match(/class="lsn-pane-ctl /g) || []).length, 2, "판 둘");
      assert.deepEqual(loopBtns(h), [[true, "이어 재생 · 누르면 한 문항 반복"], [true, "한 문항 반복 · 누르면 세트 반복"]], "판마다(단일 기억과 따로)");
      assert.ok(h.includes(">1.5× · 이어 재생<"), "왼쪽 머리 — 이어 재생");
      assert.ok(h.includes(">1× · 한 문항 반복 · 멈춤<"), "오른쪽 머리 — 예전 rep 은 한 문항 반복");
      store[`${A.lsk}.dual`] = JSON.stringify({ L: P("lin10:1", { loop: "set" }), R: P("lin10:2", {}) });
      const g = m.frame(S, th);
      assert.deepEqual(loopBtns(g), [[false, "세트 반복 · 누르면 이어 재생"], [false, "세트 반복 · 누르면 이어 재생"]]);
      assert.ok(g.includes(">1×<") && !g.includes("세트 반복<"), "세트 반복은 머리에 적지 않는다");
    }
    delete store[`${S.lsk}.mode`]; delete store[m.LOOP_LSK]; delete store[`${A.lsk}.dual`];
  });

  await test("판 머리 폭: 오른쪽 글자가 길면 왼쪽 머리는 더 짧은 꼴로(겹치지 않게) · 폭을 안 주면 예전 그대로(540)", () => {
    const S = m.L10_SPEC, sc = S.scenes(1, 1, 0)[0], Sx = { key: 1, name: "아주 긴 세트 이름이 들어간 일차함수 10단계 계산 세트", short: "아주 긴 세트 이름이 들어간 일차함수 10단계 계산 세트" };
    const wide = m.paneHead(S, Sx, sc), narrow = m.paneHead(S, Sx, sc, 200);
    assert.ok(narrow.length < wide.length || narrow === wide, "좁으면 더 짧거나 같은 꼴");
    assert.ok(!narrow.includes("아주 긴 세트"), "좁은 폭에서는 세트 이름을 뺀 꼴");
    assert.equal(m.paneHead(S, Sx, sc, 540), wide);
  });
} catch (e) {
  failed++;
  console.log(`✗ 준비 실패\n   ${e.stack || e.message}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
