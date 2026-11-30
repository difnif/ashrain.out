// ashrain.out — 학교별 모의고사 「해설 영상」을 해설 액자 공통 틀(features/display/frames/lesson.jsx)에 얹는 spec (JSX 없음 · node 로 시험)
// 시청각 해설(교실 모니터 해설 액자) · 컨셉 문제 해설 영상과 조작이 같다:
//   「보기 단일 | 듀얼」(D) · 「시험」(U — 학교별 모의고사 전부: 학교 · 시기 · 판마다 묶음) · 「빠르기 0.75× · 1× · 1.5× · 2×」(S) ·
//   「해설 1단 · 2단 · 3단」(H — spec.opts) · 번호 · 단계 목록(L — 선택형 · 서답형 칩을 고르면 그것만) · 두 막대(문항 이동 · 풀이 이동) · 📄 자료 받기.
//   듀얼 모드는 판마다 시험(같은 시험 둘도 됨) · 단계 · 번호 · 빠르기 · 해설 단 · 멈춤 · 반복 · 두 막대, 가운데 ⇄ 로 자리 바꾸기.
// 세트 key = 시험 id(munjeong-2026-2f-f01). 장면은 ./mockScenes.jsx(빠르기 · 단계 · 해설 단마다 한 목록), 시험(exam.json)은 고를 때 들여온다.
// 기억(기기): ash.mock.video — 단일 모드 { set, sp, st, o: { lv } } · .mode 단일/듀얼 · .dual 두 판 · 자리(벽시계)는 ash.mock.video.<시험>.<단계>.
import { mockScenes, MOCK_LEVELS } from "./mockScenes.jsx";
import { edInfo } from "../../lib/mockexams.js";

export const MOCK_VIDEO_LSK = "ash.mock.video";
const ED_RANK = { 융합: 0, 기본: 1 };
const termRank = (t) => (/기말/.test(t) ? 1 : 0) + (/2학기/.test(t) ? 2 : 0);

/** 목록(index.json) → 세트 이름표 — 학교 · 시기(최근부터) · 판(융합 · 기본) · 회차 차례 */
export function mockVideoSets(index) {
  const sch = new Map((index?.schools || []).map((s) => [s.id, s]));
  const ex = [...(index?.exams || [])].sort((a, b) => String(a.school).localeCompare(String(b.school))
    || b.year - a.year || termRank(b.term) - termRank(a.term) || (ED_RANK[a.ed] ?? 9) - (ED_RANK[b.ed] ?? 9) || a.no - b.no);
  return ex.map((e) => {
    const S = sch.get(e.school) || {};
    const ed = edInfo(e.ed);
    return {
      key: e.id, name: `${S.short || S.name || e.school} ${e.title} · ${e.ed}`, short: `${e.ed} ${e.no}회`, icon: ed.icon,
      sub: `${e.title}${e.sub ? ` · ${e.sub}` : ""}`, grp: `${S.name || e.school} · ${e.year}학년도 ${e.grade} ${e.term} · ${ed.icon} ${e.ed}`,
      n: e.n || null, school: e.school,
    };
  });
}

/**
 * 해설 액자 spec — index: 목록(lib/mockexams loadMockIndex), src: { get(id) → exam | undefined, load(id) → Promise }, topExtra: 오른쪽 위(📄 자료).
 * 시험이 많아 「시험」은 칸 대신 목록 단추(U)로 고른다. 듀얼 판도 학교별 모의고사에서만(ownDual).
 */
export function mockVideoSpec(index, src, topExtra = null) {
  const sets = mockVideoSets(index);
  const byKey = new Map(sets.map((s) => [s.key, s]));
  const stageCache = new Map();
  const stages = (k) => {
    if (stageCache.has(k)) return stageCache.get(k);
    const n = byKey.get(k)?.n || {};
    const L = [{ v: 1, lab: "선택형", chip: n.mc ? `선택형 ${n.mc}` : "선택형", short: "선택형" },
      { v: 2, lab: "서답형", chip: n.sa ? `서답형 ${n.sa}` : "서답형", short: "서답형" }];
    stageCache.set(k, L);
    return L;
  };
  return {
    lsk: MOCK_VIDEO_LSK, title: "학교별 모의고사 해설", ownDual: true, cols: 4,
    defSet: sets[0]?.key ?? null,
    sets,
    setMenu: { word: "시험", title: "학교별 모의고사", hint: `고르면 그 시험을 보던 자리에서 이어 봐요 · 시험 ${sets.length}회` },
    stages,
    scenes: (k, sp, st, o) => mockScenes(src.get(k), sp, st, o?.lv || 1),
    opts: [{ key: "lv", label: "해설", title: "해설 단계 — 1단 모든 줄 + 설명 · 2단 핵심 변형까지 · 3단 식 · 결과 · 답만 (H)", options: MOCK_LEVELS, def: 1, hot: "h", tag: (v) => `해설 ${v}단` }],
    ready: (k) => !!src.get(k),
    load: (k) => src.load(k),
    /** 듀얼 판 머리 — 판 · 회차 · 번호 */
    paneHead: (S, s) => `${S.short} · ${s.label}`,
    topExtra,
  };
}
