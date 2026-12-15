// ashrain.out — 듀얼 모드 「문제 풀이 해설 전부」 (frames/allspec.jsx)
// 해설 액자(공통 틀 frames/lesson.jsx)를 듀얼로 나누면 판마다 이 액자의 세트가 아니라 문제 풀이 해설 전부에서 고른다:
//   📚 유형별 문제 세트 — 프린트 목록 전부(학생앱 유형별 문제 세트와 같은 차례 — lib/av.js): 기본기 단원(초등 · 중등 · 고등 — e-ten)와
//     시그니처 프린트(해설 액자의 세트 하나 = 한 장 — 그래프 그리기 「graph:basic」 · 10단계 계산 「lin10:1」 · 그래프와 넓이 「area:A」 ·
//     경우의 수와 확률 100제 「cnt100:sel」 …)가 같은 서열로, 단원이 달라도 · 학교급이 달라도(처음엔 「전체」) — 단계는 프린트 안에(단계 목록).
//   · 🗓 주차별 회차(학년마다 104 — w-e3-07a).
//   왼쪽엔 중2 일차함수 그래프 그리기, 오른쪽엔 중2 확률 학년별 선발처럼 — 학교급 · 학년 · 액자가 달라도 된다. 문항은 고를 때 들여온다.
//   유형(단원의 한 단계 20문항 — e-ten.3)은 목록에 없지만, 예전에 듀얼에서 고른 것은 그대로 돈다.
// 액자마다 「전부」 spec 이 하나씩(기억 이름 <액자>.all — 기본기 해설은 단원 · 유형 · 주차별 보기가 한 기억 dualLsk) —
//   듀얼 두 판의 자리 · 고른 것을 액자마다 따로 기억하고, 처음 열면 두 판 다 단일 모드에서 보던 것(예전 듀얼 기억이 있으면 그대로 옮겨 온다).
// lesson.jsx 가 이 파일을 들이면 액자 모듈과 서로 물리므로, 이 파일이 읽힐 때 setDualAll 로 넣어 둔다(AdminDisplay 가 들인다).
// 📄 문서 — 단원 · 유형 · 회차 판은 문제지 · 해설지 · 빠른 정답 · OMR(frames/docsmenu.jsx), 시그니처 프린트 판은 원본 문제지 · 정답(frames/sigdocs.jsx).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GD_SPEC } from "./graphdraw.jsx";
import { L10_SPEC } from "./lin10.jsx";
import { AREA_SPEC } from "./area.jsx";
import { C100_SPEC } from "./cnt100.jsx";
import { DROP32_SPEC } from "./drop32.jsx";
import { LIN2_SPEC, MEET_SPEC, EPRINT_SPEC, MPRINT_SPEC } from "./prints.jsx";
import { basicScenes, TYPE_NO } from "./basics.jsx";
import { DocsMenu } from "./docsmenu.jsx";
import { SigDocsMenu } from "./sigdocs.jsx";
import { sigOf } from "../../../lib/sigprint.js";
import { setDualAll, centerIn } from "./lesson.jsx";
import { lsRead, lsWrite } from "./xkit.jsx";
import { basicOf, levelOf } from "../basics/index.js";
import { WGRADES, gradeOf, loadWeekIndex, weekIndexCached, weekMetaCached, parseWeekId, PERIODS, KIND_ICON, weekOfDate } from "../weeks/index.js";
import { avSource } from "../../../lib/avsrc.js";
import { typeMeta } from "../../../lib/avtypes.js";
import { unitLabel } from "../../../lib/units.js";
import { avOfCat, printItemOf, avNext, typesOfLevel } from "../../../lib/av.js";

/** 해설 액자 아홉(초등 · 중등 프린트 해설 — 세트 = 프린트 코드) — 세트 key 앞에 액자 key 를 붙인다(「graph:basic」) · 차례는 frames/index.js 와 같게 */
export const LESSON_FRAMES = [
  { fk: "graph", spec: GD_SPEC, icon: "📈", short: "그래프 그리기" },
  { fk: "lin10", spec: L10_SPEC, icon: "🔢", short: "10단계 계산" },
  { fk: "area", spec: AREA_SPEC, icon: "📐", short: "그래프와 넓이" },
  { fk: "lin2", spec: LIN2_SPEC, icon: "✏️", short: "두 점 → 식" },
  { fk: "meet", spec: MEET_SPEC, icon: "⚡", short: "교점 · 만날 조건" },
  { fk: "cnt100", spec: C100_SPEC, icon: "🎯", short: "경우의 수 100제" },
  { fk: "drop32", spec: DROP32_SPEC, icon: "🪣", short: "공 떨어뜨리기 32제" },
  { fk: "eprint", spec: EPRINT_SPEC, icon: "🧾", short: "초등 프린트" },
  { fk: "mprint", spec: MPRINT_SPEC, icon: "📗", short: "중등 프린트" },
];
const FRAME_RE = new RegExp(`^(${LESSON_FRAMES.map((f) => f.fk).join("|")}):(.+)$`);
const STAGES5 = [1, 2, 3, 4, 5];

/** key 하나 → 무엇인가 — { key, kind: "frame" | "unit" | "type" | "week", … } | null */
const SRC = new Map();
export function allSource(k) {
  const key = String(k ?? "");
  if (SRC.has(key)) return SRC.get(key);
  let r = null;
  const m = FRAME_RE.exec(key);
  if (m) {
    const F = LESSON_FRAMES.find((f) => f.fk === m[1]), S = F.spec.sets.find((x) => String(x.key) === m[2]);
    if (S) r = { key, kind: "frame", F, fs: F.spec, set: S.key, S };
  } else r = avSource(key);
  SRC.set(key, r);
  return r;
}
/** 이 액자(origin)의 세트 key → 「전부」 key */
const toAll = (origin, set) => {
  const F = LESSON_FRAMES.find((f) => f.spec === origin);
  return F ? `${F.fk}:${set}` : set;
};

/** 세트 이름표 */
function labelOf(key) {
  const r = allSource(key);
  if (!r) return null;
  if (r.kind === "frame") {
    const p = printItemOf(r.F.fk, r.set);
    return p ? { key, name: p.title, short: p.short, icon: p.icon, note: p.grade, sub: unitLabel(p.unit) }
      : { key, name: `${r.fs.title} · ${r.S.name}`, short: `${r.F.short} ${r.S.short || r.S.name}`, icon: r.F.icon, sub: r.S.name };
  }
  if (r.kind === "unit") { const b = basicOf(key); return { key, name: b.title, short: b.short, icon: b.icon, note: b.span, sub: unitLabel(b.unit) }; }
  if (r.kind === "type") { const m = typeMeta(key); return { key, name: m.title, short: m.short, icon: TYPE_NO[m.st], note: m.span, sub: `${m.name} · ${unitLabel(m.unit)}` }; }
  const m = weekMetaCached(key), p = parseWeekId(key), g = gradeOf(p.gk);
  return m ? { key, name: `${m.grade} ${m.week}주 ${m.slot} · ${m.title}`, short: `${m.grade} ${m.week}주 ${m.slot}`, icon: KIND_ICON[m.kind] || "🗓", note: m.kind, sub: m.title }
    : { key, name: `${g.grade} ${p.week}주 ${p.slot}`, short: `${g.grade} ${p.week}주 ${p.slot}`, icon: "🗓" };
}

/** 이어 재생 — 판이 다 본 것 다음(frames/loop.js): 유형별 문제 세트(기본기 단원 · 시그니처 프린트)는 학생앱 목록의 다음 줄(같은 학교급 · 끝 다음은 처음),
 *  회차는 그 학년의 다음 회차(104회차 — 끝 다음은 처음), 유형(예전 기억)은 그 학교급의 다음 유형 | null(모르는 key · 회차 목록이 아직 없음) */
export function allNext(k) {
  const r = allSource(k);
  if (!r) return null;
  if (r.kind === "frame" || r.kind === "unit") return avNext(r.key)?.key ?? null;
  if (r.kind === "week") {
    const L = weekIndexCached(parseWeekId(r.key).gk)?.sessions || [], i = L.findIndex((m) => m.id === r.key);
    return i < 0 ? null : L[(i + 1) % L.length].id;
  }
  const L = typesOfLevel(typeMeta(r.key)?.level), i = L.findIndex((m) => m.id === r.key);
  return i < 0 ? null : L[(i + 1) % L.length].id;
}

/** 액자 하나의 「전부」 spec — 액자마다 한 번 만든다 */
const SPECS = new Map();
export function allSpecFor(origin) {
  if (!origin?.lsk) return null;
  if (SPECS.has(origin.lsk)) return SPECS.get(origin.lsk);
  const lsk = `${origin.dualLsk || origin.lsk}.all`;
  // 예전 듀얼 기억(이 액자 세트끼리) → 「전부」 key 로 옮겨 온다(한 번)
  const old = lsRead(`${origin.lsk}.dual`);
  if (old && !lsRead(`${lsk}.dual`)) {
    const mv = (p) => (p && p.set != null ? { ...p, set: toAll(origin, p.set) } : p);
    lsWrite(`${lsk}.dual`, { L: mv(old.L), R: mv(old.R) });
  }
  const spec = {
    all: true, lsk, title: origin.title, defSet: toAll(origin, origin.defSet ?? origin.sets?.[0]?.key), cols: 5,
    setMenu: { word: "콘텐츠", title: "문제 풀이 해설 전부" },
    single0: () => { const o = lsRead(origin.lsk) || {}; const v = o.set ?? o.id; return v == null ? null : toAll(origin, v); },
    hasSet: (k) => !!allSource(k),
    setOf: (k) => labelOf(k),
    stages: (k) => {
      const r = allSource(k);
      if (!r) return [];
      if (r.kind === "frame") return r.fs.stages(r.set);
      if (r.kind === "type") return [];
      const m = r.meta();
      return STAGES5.map((v) => ({ v, lab: `${v}단계${m?.stages?.[v] ? ` ${m.stages[v]}` : ""}` }));
    },
    ready: (k) => { const r = allSource(k); return !r ? true : r.kind === "frame" ? (r.fs.ready ? r.fs.ready(r.set) : true) : r.ready(); },
    load: (k) => {
      const r = allSource(k);
      if (!r) return Promise.reject(new Error(`없는 콘텐츠: ${k}`));
      return r.kind === "frame" ? Promise.resolve(r.fs.load ? r.fs.load(r.set) : null) : r.load();
    },
    scenes: (k, sp, st) => { const r = allSource(k); return r.kind === "frame" ? r.fs.scenes(r.set, sp, st) : basicScenes(r.meta(), r.set(), sp, st); },
    paneHead: (S, s) => { const r = allSource(S.key); return r?.kind === "frame" && r.fs.paneHead ? r.fs.paneHead(r.S, s) : null; },
    topExtra: ({ set, open, onOpen, poke }) => {
      const r = allSource(set);
      if (r?.kind === "frame") {                     // 시그니처 프린트 — 원본(문제지 · 정답) 받기
        const sig = sigOf(set);
        return sig ? <SigDocsMenu sig={sig} open={open} onOpen={onOpen} poke={poke} /> : null;
      }
      if (!r || !r.ready()) return null;
      return <DocsMenu meta={r.meta()} set={r.set()} open={open} onOpen={onOpen} poke={poke} />;
    },
    titleOf: (k) => {
      const r = allSource(k);
      if (!r) return origin.title;
      if (r.kind === "frame") return r.fs.title;
      if (r.kind === "week") return `${gradeOf(parseWeekId(k).gk).grade} 주차별 기초 다지기`;
      return levelOf(r.meta()?.level)?.title || origin.title;
    },
    colsOf: (k) => { const r = allSource(k); return r?.kind === "frame" ? r.fs.cols || 5 : 5; },
    nextOf: (k) => allNext(k),
    Menu: AllMenu,
  };
  SPECS.set(origin.lsk, spec);
  return spec;
}
setDualAll(allSpecFor);

/* ══════════ 목록 — 유형별 문제 세트(프린트 전부) · 주차별 ══════════ */
const TABS = [
  { k: "unit", lab: "📚 유형별 문제 세트", hint: "프린트 목록 전부 — 학년마다 교과서 단원 차례로(기본기 단원 100제 · 시그니처 프린트) · 학년이 달라도 골라요 · 단계는 프린트 안에서(단계 목록)" },
  { k: "week", lab: "🗓 주차별", hint: "학년마다 주 2회(A · B) × 52주 = 104회차 · 회차마다 20문항" },
];
const ALL_LV = "전체";
let PRINTS = null;
/** 유형별 문제 세트 목록 줄 — 학생앱과 같은 차례(교과서 단원 차례 — 학년 → 학기 → 단원) · lv: 「전체」 또는 학년 key(e1 … h3).
 *  「전체」면 학년마다 묶음, 학년 하나면 단원마다 묶음 */
const printRows = (lv) => {
  PRINTS ||= avOfCat("sol").map((it) => ({ key: it.sig ? it.key : it.set, icon: it.icon, short: it.short, note: it.grade, sub: unitLabel(it.unit), level: it.level,
    gk: it.gk, sig: !!it.sig }));
  if (lv !== ALL_LV) return PRINTS.filter((x) => x.gk === lv).map((x) => ({ ...x, grp: x.sub }));
  const n = {};
  for (const x of PRINTS) n[x.gk] = (n[x.gk] || 0) + 1;
  return PRINTS.map((x) => ({ ...x, grp: `${gradeOf(x.gk)?.grade || x.level} · 유형별 문제 세트 ${n[x.gk]}` }));
};
/** 학년 칩 — 유형별 문제 세트가 있는 학년만 */
const unitGrades = () => { printRows(ALL_LV); return WGRADES.filter((g) => PRINTS.some((x) => x.gk === g.gk)); };

/** 지금 판이 보는 것으로 처음 탭 · 학교급 · 학년 — 유형별 문제 세트는 늘 「전체」부터(지금 것은 목록 가운데로) */
function startOf(cur) {
  const r = allSource(cur);
  const p = r?.kind === "week" ? parseWeekId(cur) : null;
  const lv = p ? gradeOf(p.gk).level : r && r.kind !== "frame" ? r.meta()?.level : "중등";
  const gk = p ? p.gk : (WGRADES.find((g) => g.level === lv) || WGRADES.find((g) => g.level === "중등") || WGRADES[0]).gk;
  return { tab: r?.kind === "week" ? "week" : "unit", lv: ALL_LV, gk };
}

/** 유형 key(예전 듀얼 기억) → 그 유형이 든 단원 줄을 「지금」으로 */
const curRow = (cur) => { const r = allSource(cur); return r?.kind === "type" ? typeMeta(cur)?.base ?? cur : cur; };

function AllMenu({ cur, side = "", onPick, onClose }) {
  const st0 = useMemo(() => startOf(cur), [cur]);
  const [tab, setTab] = useState(st0.tab);
  const [lv, setLv] = useState(st0.lv);
  const [gk, setGk] = useState(st0.gk);
  const [h, setH] = useState(() => weekIndexCached(st0.gk));
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (tab !== "week") return undefined;
    const c = weekIndexCached(gk);
    setErr(null);
    if (c) { setH(c); return undefined; }
    setH(null);
    let live = true;
    loadWeekIndex(gk).then((v) => { if (live) setH(v); }).catch(() => { if (live) setErr("회차 목록을 불러오지 못했어요"); });
    return () => { live = false; };
  }, [tab, gk]);
  const rows = useMemo(() => {
    if (tab === "unit") return printRows(lv);
    if (tab === "week") {
      if (!h || h.gk !== gk) return [];
      const now = Math.min(52, Math.max(1, weekOfDate().week));
      return h.sessions.map((m) => {
        const p = PERIODS.find((x) => m.week >= x.from && m.week <= x.to);
        return { key: m.id, icon: KIND_ICON[m.kind] || "•", short: `${m.week}주 ${m.slot}`, note: m.kind, sub: `${m.title} · ${unitLabel(m.unit)}`,
          grp: p ? `${p.key} · ${p.from} ~ ${p.to}주` : "", hot: m.week === now };
      });
    }
    return [];
  }, [tab, lv, gk, h]);
  const on = curRow(cur);
  const T = TABS.find((x) => x.k === tab);
  const stop = (e) => e.stopPropagation();
  // 듀얼은 판이 도는 동안 매 장면 다시 그린다 — 지금 것을 가운데로 굴리는 일은 열 때와 탭 · 학교급 · 학년을 바꿀 때(목록이 바뀔 때)만.
  //   그릴 때마다 굴리면 다른 것을 고르려고 내리던 목록이 자꾸 제자리로 튕긴다. 굴리는 것도 목록 상자 안에서만(바깥 화면은 그대로)
  const box = useRef(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.scrollTop = 0;
    centerIn(el, ".lsn-set.on");
  }, [rows]);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  // 줄들은 목록이나 지금 것이 바뀔 때만 다시 만든다(매 장면 다시 그려도 줄은 그대로)
  const list = useMemo(() => (
    <div className="lsn-sets">
      {rows.map((b, i) => [
        b.grp && b.grp !== rows[i - 1]?.grp ? <div key={"g" + b.key} className="lsn-grp">{b.grp}</div> : null,
        <button key={b.key} type="button" className={"lsn-set" + (b.key === on ? " on" : "") + (b.hot ? " hot" : "") + (b.sig ? " sig" : "")}
          onClick={() => pickRef.current(b.key)}>
          <span className="i" aria-hidden="true">{b.icon || "•"}</span>
          <span className="t">{b.short}{b.note && <small>{b.note}</small>}</span>
          <span className="u">{b.sub}</span>
        </button>,
      ])}
    </div>
  ), [rows, on]);
  return (
    <div className="dsp-list" onPointerDown={stop} onClick={onClose}>
      <div className="dsp-list-in" ref={box} onClick={stop} role="dialog" aria-label="문제 풀이 해설 전부">
        <style>{ALL_CSS}</style>
        <div className="lsn-head">
          <div className="dsp-list-h">
            <b>{side ? `${side} 판 · ` : ""}문제 풀이 해설 전부</b>
            <button type="button" onClick={onClose} aria-label="닫기">✕</button>
          </div>
          <div className="dsp-chips all-tabs" role="tablist" aria-label="콘텐츠 종류">
            {TABS.map((x) => (
              <button key={x.k} type="button" role="tab" aria-selected={tab === x.k} className={"dsp-chip" + (tab === x.k ? " on" : "")} onClick={() => setTab(x.k)}>{x.lab}</button>
            ))}
          </div>
          {tab === "unit" && (
            <div className="dsp-chips all-sub" role="group" aria-label="학년">
              {[{ gk: ALL_LV, grade: ALL_LV }, ...unitGrades()].map((g) => (
                <button key={g.gk} type="button" className={"dsp-chip" + (lv === g.gk ? " on" : "")} aria-pressed={lv === g.gk} onClick={() => setLv(g.gk)}>{g.grade}</button>))}
            </div>
          )}
          {tab === "week" && (
            <div className="dsp-chips all-sub" role="group" aria-label="학년">
              {WGRADES.map((g) => <button key={g.gk} type="button" className={"dsp-chip" + (gk === g.gk ? " on" : "")} aria-pressed={gk === g.gk} onClick={() => setGk(g.gk)}>{g.grade}</button>)}
            </div>
          )}
          <p className="dsp-gal-sub">{T.hint}</p>
        </div>
        {tab === "week" && !rows.length ? <p className="dsp-gal-sub">{err || "회차 목록을 불러오는 중…"}</p> : list}
      </div>
    </div>
  );
}

const ALL_CSS = `
.all-tabs { margin: .2cqw 0 .4cqw; }
.all-sub { margin: 0 0 .3cqw; }
.all-sub .dsp-chip { opacity: .9; }
`;
