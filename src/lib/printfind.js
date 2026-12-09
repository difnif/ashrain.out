// ashrain.out — 프린트 찾기: 종이 프린트 오른쪽 위의 코드(6글자) → 그 프린트가 앱 어디에 놓였는지 (2026-12-09)
//
// 코드 하나가 여러 곳에 놓일 수 있다(학교별 모의고사 = 시험 화면 + 시청각 해설 …). 곳마다 { where, title, icon, href } 한 줄.
//   한 곳뿐이면 바로 그리로 가고, 여러 곳이면 버튼으로 고르게 한다(components/PrintFind.jsx).
// 찾는 곳(전부 앱이 이미 쓰는 목록 — 따로 만든 색인 파일이 없어서 새 프린트가 올라오면 저절로 찾힌다):
//   ① 시청각 학습 › 문제 풀이 해설 › 유형별 문제 세트 — 기본기 단원(basics/index.js code) · 시그니처 프린트(초등 · 중등 프린트 해설 포함, lib/av.js)
//   ② 시청각 학습 › 문제 풀이 해설 › 주차별 기초 다지기 — 학년마다 104회차(/av-weeks/<학년>/index.json)
//   ③ 공부하기 › 컨셉 문제 › 초등부(/concept-sets/elem/index.json — 세트 = 수업 프린트 한 장)
//   ④ 시험 보기 › 학교별 모의고사 + 시청각 학습 › 학교별 모의고사(해설 영상) — 공개 버킷 mock index
//   ⑤ 시험 보기 › 스페셜(설문형) — 공개 버킷 special index
// 서버 · AI 없이 정해진 목록만 본다. 한 곳을 못 읽어도(네트워크) 나머지로 답하고, 못 읽은 곳은 failed 로 알린다.
import { normCode, fmtCode, isCode, CODE_ALPHA } from "./testmaker.js";

export { normCode, fmtCode, isCode };

/** 코드에 쓰지 않는 글자(0 · O · 1 · I · L)를 쳤는지 — 「코드에는 0 · O · 1 · I · L 이 없어요」 안내용 */
export const hasConfusable = (s) => /[01OIL]/i.test(String(s || ""));
/** 코드 글자만 남긴 길이(하이픈 · 빈칸은 무시) */
export const codeLen = (s) => normCode(s).length;
export const isCodeChar = (c) => CODE_ALPHA.includes(String(c).toUpperCase());

const AV = "시청각 학습 › 문제 풀이 해설";

/**
 * 모은 목록에서 코드 하나가 놓인 곳들. 순수 함수(테스트용) — src 의 각 칸은 없어도 된다.
 *   src.sol     [{ key, code?, title, icon, grade, sig }]          유형별 문제 세트(lib/av.js avOfLevel 의 줄들)
 *   src.basics  [{ id, code }]                                    기본기 단원의 코드(sol 줄에는 code 가 없어서)
 *   src.weeks   [{ id, code, grade, week, slot, title }]          주차별 회차
 *   src.elem    [{ no, code, title, icon, grade }]                컨셉 문제 초등부 세트
 *   src.mock    [{ id, code, title, school }]                     학교별 모의고사
 *   src.special [{ id, code, title, icon }]                       스페셜(설문형)
 */
export function placesOf(code, src = {}) {
  const c = normCode(code);
  if (c.length !== 6) return [];
  const same = (x) => normCode(x) === c;
  const out = [];
  const bcode = new Map((src.basics || []).map((b) => [b.id, b.code]));
  for (const it of src.sol || []) {
    const k = it.code || bcode.get(it.key);
    if (k && same(k)) out.push({ kind: "sol", where: `${AV} › 유형별 문제 세트`, title: it.title, icon: it.icon || "🎬", sub: it.grade || "", href: `#/av/${it.key}` });
  }
  for (const w of src.weeks || []) {
    if (w.code && same(w.code)) out.push({ kind: "week", where: `${AV} › 주차별 기초 다지기`, title: w.title, icon: "🗓",
      sub: `${w.grade} ${w.week}주 ${String(w.slot || "").toUpperCase()}`.trim(), href: `#/av/${w.id}` });
  }
  for (const s of src.elem || []) {
    if (s.code && same(s.code)) out.push({ kind: "elem", where: "공부하기 › 컨셉 문제 › 초등부", title: s.title, icon: s.icon || "🌱", sub: s.grade || "",
      href: `#/sets/elem/${String(s.no).padStart(2, "0")}` });
  }
  for (const e of src.mock || []) {
    if (!e.code || !same(e.code)) continue;
    out.push({ kind: "mock", where: "시험 보기 › 학교별 모의고사", title: e.title, icon: "🏫", sub: e.school || "", href: `#/mock/${e.id}` });
    out.push({ kind: "mockav", where: "시청각 학습 › 학교별 모의고사", title: `${e.title} — 해설 영상`, icon: "🎬", sub: e.school || "", href: `#/mock/${e.id}/video?from=av` });
  }
  for (const e of src.special || []) {
    if (e.code && same(e.code)) out.push({ kind: "special", where: "시험 보기 › 스페셜", title: e.title, icon: e.icon || "✨", sub: "", href: `#/special/${e.id}` });
  }
  // 같은 주소는 한 번만
  const seen = new Set();
  return out.filter((p) => (seen.has(p.href) ? false : (seen.add(p.href), true)));
}

/* ── 목록 모으기(브라우저) — 무거운 것은 처음 찾을 때 한 번만 ─────────────────────── */
let srcWait = null;
/** 찾기에 쓰는 목록 전부. 실패한 곳은 failed 에 이름만 */
export function loadFindSources(force = false) {
  if (srcWait && !force) return srcWait;
  srcWait = (async () => {
    const failed = [];
    const safe = async (name, fn) => { try { return await fn(); } catch { failed.push(name); return []; } };
    const [sol, weeks, elem, mock, special] = await Promise.all([
      safe("유형별 문제 세트", async () => {
        const [{ avOfLevel, AV_LEVELS }, { BASICS }] = await Promise.all([import("./av.js"), import("../features/display/basics/index.js")]);
        return { sol: AV_LEVELS.flatMap((lv) => avOfLevel(lv)), basics: BASICS.map((b) => ({ id: b.id, code: b.code })) };
      }),
      safe("주차별 기초 다지기", async () => {
        const { WGRADES, loadWeekIndex } = await import("../features/display/weeks/index.js");
        const hs = await Promise.all(WGRADES.map((g) => loadWeekIndex(g.gk).catch(() => null)));
        if (hs.every((h) => !h)) throw new Error("weeks");
        return hs.filter(Boolean).flatMap((h) => h.sessions.map((m) => ({ id: m.id, code: m.code, grade: m.grade, week: m.week, slot: m.slot, title: m.title })));
      }),
      safe("컨셉 문제 초등부", async () => {
        const { loadIndex } = await import("./conceptsets.js");
        const c = await loadIndex("elem");
        return (c?.sets || []).map((s) => ({ no: s.no, code: s.code, title: s.title, icon: s.icon, grade: s.grade }));
      }),
      safe("학교별 모의고사", async () => {
        const { loadMockIndex } = await import("./mockexams.js");
        const ix = await loadMockIndex();
        const nm = new Map((ix.schools || []).map((x) => [x.id, x.name || x.short || ""]));
        return (ix.exams || []).map((e) => ({ id: e.id, code: e.code, title: e.title, school: nm.get(e.school) || "" }));
      }),
      safe("스페셜", async () => {
        const { loadSpecialIndex } = await import("./special.js");
        const ix = await loadSpecialIndex();
        return (ix.exams || []).map((e) => ({ id: e.id, code: e.code, title: e.title, icon: e.icon }));
      }),
    ]);
    const out = { sol: sol.sol || [], basics: sol.basics || [], weeks, elem, mock, special, failed };
    if (failed.length) srcWait = null;          // 다음에 다시 시도
    return out;
  })();
  return srcWait;
}

/** 코드 → { code, places, failed } */
export async function findPrint(code) {
  const c = normCode(code);
  if (c.length !== 6) return { code: c, places: [], failed: [] };
  const src = await loadFindSources();
  return { code: c, places: placesOf(c, src), failed: src.failed };
}
