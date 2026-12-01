// 학교별 모의고사 「해설 영상」 — 시청각 해설과 같은 틀(frames/lesson.jsx) 위에서: 단일 | 듀얼 · 빠르기 · 단계 목록 · 해설 1 · 2 · 3단(spec.opts)
//   node tests/mock-video.test.mjs
// 시험 자료는 비공개 저장소(버킷)에만 있으므로 여기서는 지어낸 작은 시험(선택형 2 · 서답형 1)으로 시험한다.
// ① spec(src/pages/mock/mockVideoSpec.js) — 목록 → 세트(학교 · 시기 · 판 · 회차 차례) · 단계(선택형 · 서답형) · 해설 단(opts) · 판 머리
// ② 장면(src/pages/mock/mockScenes.jsx) — 해설 단마다 줄 거르기(1단 = 모두 + 설명 · 2단 = t ≥ 2 · 3단 = t = 3) · 3단 요령(steps.tip) ·
//    같은 단 표시(「해설 3단(2단과 같음)」 · 듀얼 「= 2단」) · 빠르기 · 눈금 · 해설그림으로 대신하기
// ③ 그리기(서버 렌더) — 장면 · 반쪽 판 · 두 테마에서 NaN · undefined 없음, 답 시각 뒤 선택형 동그라미 · 판서가 문제 칸을 돌아 흐름(칸 옆 → 칸 아래)
// ④ 틀(lesson.jsx) — 단일: 둘째 줄에 「해설 1단 · 2단 · 3단」 / 듀얼: 판마다 해설 단 · 판 머리 「해설 N단」 · paneLoad 가 설정을 기억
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

// ── 지어낸 시험 ──
const page = { img: "problems-1-aaaa.webp", w: 1700, h: 2400 };
const mkExam = (id, ed, no) => ({
  v: 1, id, school: "testschool", ed, grade: "중2", year: 2026, term: "2학기 기말고사 대비", no, title: `실전 모의고사 ${no}회`, sub: ed === "융합" ? "교과 융합" : "기본 다지기",
  n: { mc: 2, sa: 1 }, pts: { mc: 7, sa: 5 },
  docs: [{ id: "problems", label: "문제지", pdf: "problems-x.pdf", bytes: 1000, pages: [page] }, { id: "solutions", label: "해설지", pdf: "solutions-x.pdf", bytes: 900, pages: [page] }],
  items: [
    { i: 1, kind: "mc", no: 1, label: "1", pts: 3, ans: [2], unit: "일차함수의 뜻", box: { p: 0, x: 0.07, y: 0.2, w: 0.42, h: 0.12 }, ch: [{ x: 0.1, y: 0.3, r: 0.008 }, { x: 0.3, y: 0.3, r: 0.008 }],
      steps: { plan: "속력 × 시간으로 식을 세운다", lines: [
        { t: 3, k: "define", e: "(거리) = (속력) × (시간)", n: "1분마다 같은 거리" },
        { t: 2, k: "given", e: "1분 → 3 m · x분 → 3 × x m", n: "x배" },
        { t: 3, k: "calc", e: "y = 3 × x = 3x" },
        { t: 1, k: "check", e: "x = 2 → y = 6", n: "넣어 보기" },
        { t: 3, k: "answer", e: "② y = 3x" },
      ], tip: { plan: "1분에 3 m → 바로 y = 3x", lines: [{ k: "calc", e: "y = 3x" }] } } },
    { i: 2, kind: "mc", no: 2, label: "2", pts: 4, ans: [5], unit: "경우의 수", box: { p: 0, x: 0.07, y: 0.4, w: 0.42, h: 0.1 }, sol: { img: "sol-02-bbbb.webp", w: 800, h: 300 } },
    { i: 3, kind: "sa", no: 1, label: "서답형 1", pts: 5, title: "일차함수의 활용", answer: "y = [[1/2]]x + 1, 4", box: { p: 0, x: 0.52, y: 0.2, w: 0.42, h: 0.3 },
      seg: [{ y: 0.2, h: 0.1 }, { y: 0.35, h: 0.05 }],
      steps: { plan: "두 점으로 식을 구한다", lines: [
        { t: 3, k: "given", e: "(0, 1), (2, 2)" },
        { t: 1, k: "calc", e: "기울기 = (2 − 1) ÷ (2 − 0) = {1/2}", n: "증가량의 비" },
        { t: 3, k: "define", e: "y = {1/2}x + 1" },
        { t: 1, k: "calc", e: "{1/2} × 6 + 1 = 4" },
        { t: 3, k: "answer", e: "y = {1/2}x + 1, 4" },
      ] } },
  ],
  notes: [],
});
const EX = new Map([["testschool-2026-2f-f01", mkExam("testschool-2026-2f-f01", "융합", 1)], ["testschool-2026-2f-b01", mkExam("testschool-2026-2f-b01", "기본", 1)],
  ["testschool-2026-2f-b02", mkExam("testschool-2026-2f-b02", "기본", 2)]]);
const INDEX = {
  schools: [{ id: "testschool", name: "시험중학교", short: "시험중" }],
  exams: [...EX.values()].map((e) => ({ id: e.id, school: e.school, ed: e.ed, grade: e.grade, year: e.year, term: e.term, no: e.no, title: e.title, sub: e.sub, n: e.n })).reverse(),
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mock-video-"));
try {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const P = (p) => JSON.stringify(path.join(ROOT, p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { mockScenes, rowsOf, mathFix, regToStage, sceneNo, MOCK_LEVELS, cropOf, flatText, sameLevel, boardArea, ST, PN } from ${P("src/pages/mock/mockScenes.jsx")};
import { mockVideoSpec, mockVideoSets, MOCK_VIDEO_LSK } from ${P("src/pages/mock/mockVideoSpec.js")};
import { PALETTE } from ${P("src/features/display/draw.jsx")};
import { Btn, Ic, FrameIc } from ${P("src/features/display/stage-ui.jsx")};
import { LessonFrame, paneLoad, fixOpt } from ${P("src/features/display/frames/lesson.jsx")};
import ${P("src/features/display/frames/allspec.jsx")};
export { mockScenes, rowsOf, mathFix, regToStage, sceneNo, MOCK_LEVELS, cropOf, flatText, sameLevel, boardArea, ST, PN, mockVideoSpec, mockVideoSets, MOCK_VIDEO_LSK, paneLoad, fixOpt };
export const single = (sc, t, th) => renderToStaticMarkup(<svg viewBox="0 0 1600 900">{sc.render("m", t, PALETTE[th])}</svg>);
export const pane = (sc, t, th, uid = "dL") => renderToStaticMarkup(<svg viewBox="0 0 800 900">{sc.pane(t, PALETTE[th], uid)}</svg>);
const props = (th) => ({ C: PALETTE[th], ui: { Btn, Ic, FrameIc }, ctl: true, poke: () => {}, inert: false, isFs: false, toggleFs: () => {},
  onTheme: () => {}, onGallery: null, noGallery: true, onExit: () => {}, exitTitle: "나가기 — 시험으로", mode: "m", onMode: () => {} });
export const frame = (spec, th, pick = null, pickNo = null) => renderToStaticMarkup(<LessonFrame spec={spec} pick={pick} pickNo={pickNo} {...props(th)} />);
`);
  const out = path.join(tmp, "bundle.mjs");
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".js": "jsx" },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const m = await import(pathToFileURL(out).href);
  const BAD = /NaN|undefined|\[object Object\]/;
  const src = { get: (k) => EX.get(k), load: (k) => (EX.has(k) ? Promise.resolve(EX.get(k)) : Promise.reject(new Error(k))) };
  const spec = m.mockVideoSpec(INDEX, src);

  console.log("spec");
  test("세트 — 목록의 시험 전부 · 학교 · 시기 · 판(융합 먼저) · 회차 차례 · 시험 목록 단추(U) · 듀얼도 이 시험에서만", () => {
    assert.deepEqual(spec.sets.map((s) => s.key), ["testschool-2026-2f-f01", "testschool-2026-2f-b01", "testschool-2026-2f-b02"]);
    assert.equal(spec.lsk, m.MOCK_VIDEO_LSK);
    assert.ok(spec.ownDual && spec.setMenu?.word === "시험");
    const s = spec.sets[1];
    assert.equal(s.short, "기본 1회");
    assert.ok(s.name.includes("시험중") && s.grp.includes("시험중학교") && s.grp.includes("기본") && s.icon);
    assert.ok(spec.ready("testschool-2026-2f-f01") && !spec.ready("nope"));
  });
  test("단계 = 선택형 · 서답형(칩에 문항 수) · 해설 단(opts: 1단 · 2단 · 3단, 기본 1단, H 키, 판 머리 「해설 N단」)", () => {
    assert.deepEqual(spec.stages("testschool-2026-2f-f01").map((x) => [x.v, x.lab, x.chip]), [[1, "선택형", "선택형 2"], [2, "서답형", "서답형 1"]]);
    const op = spec.opts[0];
    assert.equal(op.key, "lv");
    assert.deepEqual(op.options.map((x) => x[1]), ["1단", "2단", "3단"]);
    assert.equal(op.def, 1);
    assert.equal(op.hot, "h");
    assert.equal(op.tag(2), "해설 2단");
    assert.deepEqual(m.fixOpt(spec, { lv: 9 }), { lv: 1 });
    assert.deepEqual(m.fixOpt(spec, { lv: 3 }), { lv: 3 });
    assert.deepEqual(m.fixOpt({}, { lv: 3 }), {}, "설정이 없는 액자는 빈 것");
  });

  console.log("장면 — 해설 단 · 빠르기 · 눈금");
  const ex = EX.get("testschool-2026-2f-f01");
  test("해설 1단 = 모든 줄 + 설명 · 2단 = 2 · 3단 줄 · 3단 = 3단 줄 — 답은 늘 마지막", () => {
    const st = { ...ex.items[0].steps, tip: undefined };
    const r1 = m.rowsOf(st, 1), r2 = m.rowsOf(st, 2), r3 = m.rowsOf(st, 3);
    assert.equal(r1.lines.length, 5);
    assert.equal(r2.lines.length, 4);
    assert.equal(r3.lines.length, 3);
    assert.ok(r1.lines[0].n && !r2.lines[0].n, "설명은 1단에서만");
    for (const r of [r1, r2, r3]) assert.equal(r.lines.at(-1).k, "answer");
    assert.ok(!r3.tip && r3.plan === "속력 × 시간으로 식을 세운다");
  });
  test("3단 요령(tip) — 3단에서만: 요령 방침 + 요령 줄 + 답 줄 · 1 · 2단은 그대로 · 눈금 「요령」 · 판에 「요령」 딱지", () => {
    const st = ex.items[0].steps;
    const r3 = m.rowsOf(st, 3);
    assert.ok(r3.tip);
    assert.equal(r3.plan, "1분에 3 `m` → 바로 y = 3x", "요령 방침도 판서 글자 다듬기(단위 세우기)");
    assert.deepEqual(r3.lines.map((L) => [L.k, L.e]), [["calc", "y = 3x"], ["answer", "② y = 3x"]]);
    assert.ok(!m.rowsOf(st, 2).tip && m.rowsOf(st, 2).lines.length === 4 && m.rowsOf(st, 1).lines.length === 5, "1 · 2단은 요령과 상관없다");
    const sc = m.mockScenes(ex, 1, 0, 3)[0];
    assert.deepEqual(sc.marks.map((x) => x.lab), ["문제", "요령", "1줄 · y = 3x", "답"]);
    const svg = m.single(sc, sc.dur - 10, "dark");
    assert.ok(svg.includes("요령") && !svg.includes(">방침<"), "판에 요령 딱지");
    assert.ok(m.single(m.mockScenes(ex, 1, 0, 2)[0], sc.dur - 10, "dark").includes("방침"), "2단은 방침");
  });
  test("같은 단 — 바로 아래 단과 똑같으면 판 머리에 「해설 3단(2단과 같음)」 · 듀얼 판 머리 「= 2단」 · 요령이 있으면 다름", () => {
    const sa = ex.items[2].steps;
    assert.equal(m.sameLevel(sa, 3), 2, "2단 줄이 없는 서답형 — 3단 = 2단");
    assert.equal(m.sameLevel(sa, 2), 0, "1단은 설명 · 1단 줄이 있어서 다름");
    assert.equal(m.sameLevel(sa, 1), 0);
    assert.equal(m.sameLevel(ex.items[0].steps, 3), 0, "요령이 있으면 다름");
    assert.equal(m.sameLevel({ ...ex.items[0].steps, tip: undefined }, 3), 0, "2단 줄이 있으면 다름");
    const L3 = m.mockScenes(ex, 1, 0, 3);
    assert.ok(L3[2].sub.m.endsWith("해설 3단(2단과 같음)") && L3[2].optNote === "= 2단");
    assert.ok(L3[0].sub.m.endsWith("해설 3단") && L3[0].optNote === "");
    assert.ok(m.mockScenes(ex, 1, 0, 2)[2].sub.m.endsWith("해설 2단"));
  });
  test("장면 목록 — 문항마다 하나 · 번호(선택형 1 · 2, 서답형 서1) · 단계 거르기 · 같은 인자면 같은 목록 · 해설 단마다 길이가 다름", () => {
    const L1 = m.mockScenes(ex, 1, 0, 1), L3 = m.mockScenes(ex, 1, 0, 3);
    assert.equal(L1, m.mockScenes(ex, 1, 0, 1));
    assert.deepEqual(L1.map((s) => s.no), [1, 2, "서1"]);
    assert.deepEqual(m.mockScenes(ex, 1, 1, 1).map((s) => s.no), [1, 2]);
    assert.deepEqual(m.mockScenes(ex, 1, 2, 1).map((s) => s.no), ["서1"]);
    assert.ok(L1[0].dur > L3[0].dur, "1단이 3단보다 길다");
    assert.equal(L1[1].dur, L3[1].dur, "해설 줄이 없는 문항(해설그림)은 단과 상관없다");
    assert.ok(L1[0].hasSteps && !L1[1].hasSteps);
    assert.ok(L1[1].sub.m.includes("해설지") && L1[0].sub.m.includes("해설 1단") && L3[0].sub.m.includes("해설 3단"));
    assert.equal(L1[2].title.m, "서답형 1 · 일차함수의 활용");
  });
  test("빠르기 넷: 길이 ÷ sp · 눈금(문제 · 방침 · 줄 · 답)이 장면 안 · 같은 순간은 같은 그림", () => {
    const base = m.mockScenes(ex, 1, 0, 1);
    for (const sp of [0.75, 1, 1.5, 2]) {
      const L = m.mockScenes(ex, sp, 0, 1);
      L.forEach((sc, i) => {
        assert.equal(sc.key, base[i].key);
        assert.equal(sc.dur, Math.round(base[i].timing.dur / sp));
        assert.ok(sc.marks.at(-1).t < sc.dur && sc.marks[0].t === 0);
      });
      if (sp !== 1) assert.equal(m.single(L[0], 20000 / sp, "dark"), m.single(base[0], 20000, "dark"), `${sp}× 같은 순간`);
    }
    const mk = base[0].marks.map((x) => x.lab);
    assert.deepEqual([mk[0], mk[1], mk.at(-1)], ["문제", "방침", "답"]);
    assert.deepEqual(base[1].marks.map((x) => x.lab), ["문제", "해설"]);
    // 눈금 이름(줄 글자 줄임) — 바로 세우기 표시(`m`) · 분수 · 지수 · ‹›는 풀어서
    assert.equal(m.flatText("2.7 `m`씩 · {1/2} · cm^{3} · ‹x›"), "2.7 m씩 · 1/2 · cm^3 · x");
  });

  console.log("그리기");
  test("단일 · 반쪽 판 · 두 테마 — 박자 지점마다 NaN · undefined 없음 · 판마다 그림 id 가 따로", () => {
    for (const lv of [1, 2, 3]) {
      for (const sc of m.mockScenes(ex, 1, 0, lv)) {
        const T = sc.timing;
        for (const t of [0, 1500, T.tQ - 200, T.tQ + 600, ...(T.steps || []).map((s) => s.t + 300), sc.dur - 10]) {
          for (const th of ["dark", "light"]) {
            const a = m.single(sc, t, th), b = m.pane(sc, t, th, "dL");
            assert.ok(!BAD.test(a), `${sc.key} ${lv}단 t=${t} ${th} 단일`);
            assert.ok(!BAD.test(b), `${sc.key} ${lv}단 t=${t} ${th} 반쪽`);
          }
        }
      }
    }
    const sc = m.mockScenes(ex, 1, 0, 1)[0];
    const t = sc.timing.steps[1].t + 400;
    assert.notEqual(m.pane(sc, t, "dark", "dL"), m.pane(sc, t, "dark", "dR"), "판마다 clipPath id 가 따로");
  });
  test("문제 칸 — 쪽 그림에서 그 칸(띠 둘이면 둘) · 선택형은 답 시각 뒤 정답 보기에 빨간 동그라미", () => {
    const sc = m.mockScenes(ex, 1, 0, 1)[0];
    const T = sc.timing;
    const before = m.single(sc, T.tAns - 100, "dark"), after = m.single(sc, T.tAns + 2000, "dark");
    assert.ok(before.includes("problems-1-aaaa.webp"));
    assert.ok(!before.includes("ellipse") && after.includes("<ellipse"), "답 뒤에만 동그라미");
    const sa = m.mockScenes(ex, 1, 0, 1)[2];
    assert.equal((m.single(sa, 1000, "dark").match(/problems-1-aaaa\.webp/g) || []).length, 2, "서답형 띠 둘");
    assert.ok(!m.single(sa, sa.dur - 10, "dark").includes("<ellipse"), "서답형은 동그라미 없음");
  });
  test("해설 줄이 없는 문항 — 해설그림(sol)으로 · 판서 글자 다듬기(단위 · 붙여 쓴 문자)", () => {
    const sc = m.mockScenes(ex, 1, 0, 1)[1];
    assert.ok(m.single(sc, sc.dur - 10, "dark").includes("sol-02-bbbb.webp"));
    assert.equal(m.mathFix("1분 → 3 m · x분 → 3 × x m"), "1분 → 3 `m` · x분 → 3 × x `m`");
    assert.equal(m.mathFix("10ax = −10bx + 120"), "10*ax* = −10*bx* + 120");
    assert.equal(m.mathFix("직선 l, m, n · 2.7 km"), "직선 l, m, n · 2.7 km");
    assert.equal(m.mathFix("ab ≤ 12 · ay + b = 0 · xy = 60"), "*ab* ≤ 12 · *ay* + b = 0 · *xy* = 60");
    assert.equal(m.mathFix("lit a candle at 7 · (ii) 일의 자리 · 21st, 23rd · twenty to four"), "lit a candle at 7 · (ii) 일의 자리 · 21st, 23rd · twenty to four");
    assert.equal(m.regToStage("y = [[1/2]]x + 1, x^2"), "y = {1/2}x + 1, x^{2}");
  });

  test("판서 배치 — 단일: 작은 문제 칸은 왼쪽 위 · 칸 옆 줄은 칸 오른쪽부터, 칸 아래로 내려간 줄은 판 왼쪽 끝부터 / 반쪽 판: 칸 옆이 좁으면 칸 아래부터", () => {
    const sc = m.mockScenes(ex, 1, 0, 1)[0];
    const a = sc.layout(), K = a.area.K;
    assert.equal(a.small.x, m.ST.small.x, "작은 문제 칸은 왼쪽에 붙인다");
    assert.ok(K && K.bx === Math.round(a.small.x + a.small.w + 14 + m.ST.board.gap) && K.y1 > a.small.y + a.small.h);
    const firsts = new Map();
    for (const r of a.B.rows) if (!r.note && !firsts.has(r.li)) firsts.set(r.li, r);
    let beside = 0, below = 0;
    for (const r of firsts.values()) {
      if (r.y - r.size < K.y1) { assert.equal(r.x0, K.bx); beside++; } else { assert.equal(r.x0, m.ST.board.x0); below++; }
    }
    assert.ok(beside >= 1 && below >= 1, `칸 옆 ${beside}줄 · 칸 아래 ${below}줄`);
    assert.ok(a.B.rows.every((r) => r.x0 === K.bx || r.x0 === m.ST.board.x0) && a.B.scroll === 0);
    const b = sc.paneLayout();
    assert.ok(!b.area.K && b.B.rows.every((r) => r.x0 === m.PN.board.x0 && r.y - r.size >= b.small.y + b.small.h), "반쪽 판 — 칸 아래부터");
    // 좁은 칸(세로로 긴 그림)이면 반쪽 판도 칸 옆부터
    const nar = m.boardArea(m.PN, { x: 48, y: 140, w: 200, h: 230 });
    assert.ok(nar.K && nar.K.bx === 48 + 200 + 14 + m.PN.board.gap && nar.y === m.PN.board.y);
  });
  console.log("틀(lesson.jsx) — 해설 단 설정");
  test("단일 — 둘째 줄: 보기 · 시험 목록 단추 · 빠르기 · 「해설 1단 · 2단 · 3단」(기억한 값) · pickNo 그 번호부터", () => {
    store[spec.lsk] = JSON.stringify({ set: "testschool-2026-2f-b01", sp: 1, st: 0, o: { lv: 2 } });
    const h = m.frame(spec, "dark");
    assert.ok(h.includes("1단") && h.includes("2단") && h.includes("3단"), "해설 단 칸");
    assert.match(h, /aria-label="해설 단계[^"]*"/);
    assert.match(h, /aria-checked="true"[^>]*>2단</, "기억한 2단");
    assert.ok(h.includes("기본 1회"), "시험 목록 단추");
    assert.ok(!BAD.test(h));
    const h2 = m.frame(spec, "light", "testschool-2026-2f-f01", "서1");
    assert.ok(h2.includes("서답형 1"), "pickNo 서1 — 서답형 1부터");
  });
  test("듀얼 — 판마다 해설 단 · 판 머리 「해설 N단」 · paneLoad 가 설정을 고르게 다듬는다", () => {
    const now = Date.now();
    const L = m.paneLoad(spec, { set: "testschool-2026-2f-f01", st: 0, sp: 1, opt: { lv: 3 }, i: 0, t0: now - 1000, held: null }, "L", spec.sets[0].key, now);
    assert.deepEqual(L.opt, { lv: 3 });
    const R = m.paneLoad(spec, { set: "testschool-2026-2f-b01", opt: { lv: 7 } }, "R", spec.sets[0].key, now);
    assert.deepEqual(R.opt, { lv: 1 }, "모르는 값은 기본값");
    store[spec.lsk + ".mode"] = JSON.stringify("dual");
    store[spec.lsk + ".dual"] = JSON.stringify({ L, R: { ...R, opt: { lv: 2 } } });
    const h = m.frame(spec, "dark");
    assert.ok(h.includes("해설 3단") && h.includes("해설 2단"), "판 머리에 해설 단");
    assert.ok((h.match(/aria-label="왼쪽 해설 단계/g) || []).length === 1 && (h.match(/aria-label="오른쪽 해설 단계/g) || []).length === 1, "판마다 해설 단 칸");
    assert.ok(!BAD.test(h));
    delete store[spec.lsk + ".mode"];
  });
  test("듀얼 판 머리 — 그 문항의 해설 단이 아래 단과 같으면 「해설 3단 = 2단」(요령이 있는 문항은 붙지 않음)", () => {
    const now = Date.now();
    const P = (set, i) => ({ set, st: 0, sp: 1, opt: { lv: 3 }, i, t0: now - 1000, held: null, rep: false });
    store[spec.lsk + ".mode"] = JSON.stringify("dual");
    store[spec.lsk + ".dual"] = JSON.stringify({ L: P("testschool-2026-2f-f01", 2), R: P("testschool-2026-2f-b01", 0) });
    const h = m.frame(spec, "dark");
    assert.equal((h.match(/해설 3단 = 2단/g) || []).length, 1, "왼쪽(서답형 1)만");
    assert.ok(!BAD.test(h));
    delete store[spec.lsk + ".mode"];
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${passed} 통과 · ${failed} 실패`);
process.exit(failed ? 1 : 0);
