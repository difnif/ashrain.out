// 강사도구 「시험 만들기」 (#/tt/maker, 2026-12-07 — 시험 보기 전용방)
// 시험 보기의 형식(단원 테스트 · 모의고사 · Ash · Out …)과 앱 문항 DB 로 시험을 만들고, 출제 전에 미리 보며 고친 뒤 코드로 낸다.
//   ① 범위: 학기 → 단원(여러 개) · 개념(여러 개)을 더하고 빼기
//   ② 난이도 분포: 비율(%) · 개수 · 자동(적당히 · 어렵게 · 매우 어렵게)
//   ③ 대상 학생: 앱 시험으로 낸 적 있는 문항 빼기(켜고 끄기) · 채점 정답률로 예상 점수 어림 → 오른쪽 아래 키위새가 표정 · 몸짓 · 대사로
//   ④ 미리 보기: 문항마다 설정 난이도(하 ~ 상 — 정답률이 아님)를 그대로 표시 · 지우기 · 바꾸기 · 위아래 · 끌어 옮기기 ·
//      정렬(난이도 ↑↓ · 단원 차례 · 섞기 — 기준을 화면에 적음) · 조건으로 더하기 / 빼기(단원 · 난이도 · 개수 · 도형 · 객관식 · 주관식)
//   ⑤ 만들고 출제: exam_sets 코드 발급 → 채점 프린트 등록(tt_prints) → 대상 학생에게 출제(tt_targets). 학생앱 「코드로 시험 보기」로도 같은 시험.
// 서비스 순간 AI 없음 — 문항은 open_items(관리자는 live 전체) 무작위 표본에서 규칙으로 고른다.
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../supabaseClient";
import { listConcepts } from "../../../lib/concepts";
import { CONCEPT_UNIT_NAMES, CONCEPT_UNIT_ORDER, CONCEPT_LEVELS, levelOfUnit } from "../../../lib/items";
import { chaptersOf, conceptIdsInChapter } from "../../../lib/chapters";
import { TEST_TYPES } from "../../../lib/exam";
import { createExamSet } from "../../../lib/examsets";
import {
  LEVELS, LEVEL_NAME, AUTO_PRESETS, planCounts, sumCounts, countsOf, fallbackOrder, spreadPick, matchItem, hasFigure,
  sortItems, SORT_NOTES, shuffleSeeded, moveItem, expectScore, moodOf, lineOf, itemSec, fmtCode,
} from "../../../lib/testmaker";
import { correctAnswerText } from "../../../lib/setplay";
import ItemQuestion from "../../../components/ItemQuestion";
import KiwiBuddy from "../../../components/KiwiBuddy";
import "../../../components/item.css";

const FORMATS = [
  ...["unit", "mock", "ash", "out"].map((c) => {
    const t = TEST_TYPES.find((x) => x.code === c);
    return { code: c, name: t.name, n: t.n, min: t.timer?.kind === "total" ? Math.round(t.timer.sec / 60) : 0 };
  }),
  { code: "free", name: "자유", n: 20, min: 0 },
];
const LS = "tt:maker:cfg";
const loadCfg = () => { try { return JSON.parse(localStorage.getItem(LS) || "null") || {}; } catch { return {}; } };
const DEF = { fmt: "unit", n: 20, minutes: 30, mode: "auto", auto: "hard", pct: { 1: 0, 2: 15, 3: 40, 4: 30, 5: 15 }, counts: { 1: 0, 2: 3, 3: 8, 4: 6, 5: 3 },
  qtypes: ["choice", "short"], figure: "", excludeSeen: true };
const DIFF_DOT = (d) => "●".repeat(d) + "○".repeat(5 - d);

const CSS = `
.tm-root { --text:var(--ink); --muted:var(--sub); --border:var(--line); --surface:#fff; --surface2:#f8fafc; --surface3:#eef2f7; --accent:var(--acc); padding-bottom:150px; }
.tm-root h1 { margin:0 0 12px; }
.tm-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:14px; }
@media (max-width:900px) { .tm-grid { grid-template-columns:1fr; } }
.tm-sec { font-weight:800; margin:0 0 8px; display:flex; align-items:center; gap:8px; }
.tm-chips { display:flex; flex-wrap:wrap; gap:6px; }
.tm-chip { border:1.5px solid var(--line); background:#fff; border-radius:999px; padding:4px 11px; font-size:13px; font-weight:600; color:var(--sub); cursor:pointer; }
.tm-chip.on { background:var(--ink); border-color:var(--ink); color:#fff; }
.tm-chip.part { border-color:var(--ink); color:var(--ink); }
.tm-lv { font-size:12px; color:var(--mute); min-width:34px; }
.tm-chs { display:flex; flex-direction:column; gap:4px; margin-top:8px; }
.tm-ch { display:flex; gap:8px; align-items:flex-start; padding:6px 8px; border:1px solid var(--line); border-radius:10px; }
.tm-ch.on { background:#f1f5f9; border-color:var(--ink); }
.tm-ch .cs { display:flex; flex-wrap:wrap; gap:4px; margin-top:4px; }
.tm-ch .cs .tm-chip { font-size:12px; padding:2px 8px; }
.tm-sel { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.tm-sel span { background:var(--ink); color:#fff; border-radius:999px; padding:3px 6px 3px 10px; font-size:12.5px; font-weight:600; display:inline-flex; gap:4px; align-items:center; }
.tm-sel button { background:none; border:none; color:#fff; font-weight:900; cursor:pointer; }
.tm-dist { display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); gap:6px; margin-top:8px; }
.tm-dist label { display:flex; flex-direction:column; align-items:center; gap:3px; font-size:12px; font-weight:700; color:var(--sub); }
.tm-dist input { width:100%; box-sizing:border-box; text-align:center; padding:6px 4px; border:1.5px solid var(--line); border-radius:9px; font-weight:800; font-size:15px; }
.tm-dist .pv { font-size:11px; color:var(--mute); font-weight:600; }
.tm-bars { display:flex; gap:4px; align-items:flex-end; height:46px; }
.tm-bars div { flex:1; background:var(--ink); border-radius:4px 4px 0 0; position:relative; min-height:2px; }
.tm-bars div span { position:absolute; top:-16px; left:0; right:0; text-align:center; font-size:11px; font-weight:800; color:var(--ink); }
.tm-barl { display:flex; gap:4px; font-size:11px; color:var(--sub); font-weight:700; }
.tm-barl span { flex:1; text-align:center; }
.tm-sum { display:flex; flex-wrap:wrap; gap:14px; align-items:flex-end; }
.tm-sum .k { font-size:12px; color:var(--sub); }
.tm-sum .v { font-size:20px; font-weight:900; }
.tm-tools { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
.tm-list { display:flex; flex-direction:column; gap:8px; }
.tm-item { display:grid; grid-template-columns:74px minmax(0,1fr) 116px; gap:10px; background:#fff; border:1.5px solid var(--line); border-radius:14px; padding:10px 12px; }
.tm-item.drag { opacity:.4; }
.tm-item.over { border-color:var(--acc); box-shadow:0 0 0 2px var(--acc) inset; }
.tm-no { display:flex; flex-direction:column; align-items:center; gap:4px; }
.tm-no b { font-size:20px; cursor:grab; }
.tm-diff { font-size:11px; font-weight:800; padding:2px 7px; border-radius:999px; color:#fff; white-space:nowrap; }
.tm-d1 { background:#64748b } .tm-d2 { background:#0f766e } .tm-d3 { background:#1d4ed8 } .tm-d4 { background:#b45309 } .tm-d5 { background:#b91c1c }
.tm-dots { font-size:10px; letter-spacing:-1px; color:var(--sub); }
.tm-meta { display:flex; flex-wrap:wrap; gap:4px; margin-bottom:4px; }
.tm-acts { display:flex; flex-direction:column; gap:4px; }
.tm-acts .btn { padding:4px 8px; font-size:12px; }
.tm-ans { font-size:12px; color:var(--sub); margin-top:4px; border-top:1px dashed var(--line); padding-top:4px; }
.tm-done { text-align:center; }
.tm-done .codebig { font-size:34px; display:inline-block; margin:6px 0 10px; }
.tm-filt { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.tm-filt select, .tm-filt input { padding:6px 8px; border:1.5px solid var(--line); border-radius:9px; font-weight:600; }
.tm-note { font-size:12px; color:var(--sub); }
.tm-warn { color:#b45309; font-size:12.5px; font-weight:700; }
`;

// ── 문항 풀(서버) ─────────────────────────────────────────────────────────────
async function fetchPool({ concepts, difficulty = null, qtypes = null, figure = "", limit = 120, seed = "" }) {
  const { data, error } = await supabase.rpc("open_items", {
    p_concept: null, p_concepts: concepts && concepts.length ? concepts : null, p_unit: null,
    p_qtypes: qtypes && qtypes.length ? qtypes : null, p_rubric: false, p_figure: figure === "yes", p_difficulty: difficulty,
    p_limit: Math.min(400, Math.max(20, limit)), p_seed: seed || Math.random().toString(36).slice(2),
  });
  if (error) throw error;
  return (data || []).filter((it) => (figure === "no" ? !hasFigure(it) : true));
}

export default function TestMaker({ api, toast }) {
  const say = (m, ms) => (toast ? toast(m, ms) : null);
  const [cfg, setCfg] = useState(() => ({ ...DEF, ...loadCfg() }));
  const upd = (patch) => setCfg((c) => { const n = { ...c, ...patch }; try { localStorage.setItem(LS, JSON.stringify(n)); } catch { /* */ } return n; });
  const [concepts, setConcepts] = useState([]);
  const [term, setTerm] = useState(() => loadCfg().term || "m1-1");
  const [sel, setSel] = useState([]);                       // 고른 개념 id
  const [students, setStudents] = useState([]);
  const [sid, setSid] = useState("");
  const [stu, setStu] = useState(null);                     // { seen[], acc, n_marks }
  const [title, setTitle] = useState("");
  const [items, setItems] = useState([]);
  const [sortHow, setSortHow] = useState("diff-asc");
  const [busy, setBusy] = useState("");
  const [notes, setNotes] = useState([]);
  const [showAns, setShowAns] = useState(false);
  const [done, setDone] = useState(null);                   // { code, title }
  const [addF, setAddF] = useState({ scope: "all", difficulty: "", n: 3, qtype: "", figure: "" });
  const [rmF, setRmF] = useState({ scope: "all", difficulty: "", n: "all", qtype: "", figure: "" });
  const [dragI, setDragI] = useState(-1);
  const [overI, setOverI] = useState(-1);
  const [lineKey, setLineKey] = useState(0);
  const seedRef = useRef(Date.now() % 100000);

  useEffect(() => {
    listConcepts().then((cs) => setConcepts(cs || [])).catch(() => setConcepts([]));
    api("students").then((ss) => setStudents((ss || []).filter((s) => s.active))).catch(() => setStudents([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!sid) { setStu(null); return; }
    let alive = true;
    api("maker/student/" + sid).then((r) => { if (alive) setStu(r); }).catch(() => { if (alive) setStu(null); });
    return () => { alive = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps

  const byId = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);
  const rank = useMemo(() => {
    const r = {};
    for (const c of concepts) r[c.id] = CONCEPT_UNIT_ORDER.indexOf(c.unit_id) * 1000 + (Number(c.sort_order) || 0);
    return r;
  }, [concepts]);
  const termConcepts = (u) => concepts.filter((c) => c.unit_id === u).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const chapterIds = (u, i) => conceptIdsInChapter(concepts, u, i);
  const toggleIds = (ids) => setSel((s) => {
    const all = ids.every((x) => s.includes(x));
    return all ? s.filter((x) => !ids.includes(x)) : [...new Set([...s, ...ids])];
  });
  const selSorted = useMemo(() => sel.slice().sort((a, b) => (rank[a] ?? 1e9) - (rank[b] ?? 1e9)), [sel, rank]);
  const student = students.find((s) => String(s.id) === String(sid)) || null;
  const seenSet = useMemo(() => new Set(stu ? stu.seen || [] : []), [stu]);
  const exclude = useMemo(() => (cfg.excludeSeen ? seenSet : new Set()), [cfg.excludeSeen, seenSet]);
  const plan = planCounts(cfg);
  const planN = sumCounts(plan);
  const minutes = Number(cfg.minutes) || 0;

  const est = useMemo(() => expectScore(items, { acc: stu ? stu.acc : null, nMarks: stu ? stu.n_marks : 0, minutes }), [items, stu, minutes]);
  const mood = moodOf(est);
  useEffect(() => { setLineKey((k) => k + 1); }, [mood.id, items.length, minutes]);

  const autoTitle = () => {
    const units = [...new Set(selSorted.map((c) => byId.get(c)?.unit_id).filter(Boolean))];
    const f = FORMATS.find((x) => x.code === cfg.fmt);
    return `${units.map((u) => CONCEPT_UNIT_NAMES[u]).join("·") || "시험"} ${f && f.code !== "free" ? f.name : "테스트"}`;
  };
  const applySort = (list, how = sortHow) => (how === "shuffle" ? shuffleSeeded(list, ++seedRef.current) : how === "manual" ? list : sortItems(list, how, rank));

  // ── 만들기 ──
  const generate = async () => {
    if (!sel.length) return say("범위(단원 · 개념)를 먼저 골라 주세요");
    if (!planN) return say("문항 수를 정해 주세요");
    if (!cfg.qtypes.length) return say("객관식 · 주관식 중 하나는 골라 주세요");
    setBusy("문항을 고르는 중…"); setDone(null);
    const got = [], used = new Set(exclude), msg = [];
    try {
      const short = {};
      for (const d of LEVELS) {
        const k = plan[d];
        if (!k) continue;
        const pool = await fetchPool({ concepts: sel, difficulty: d, qtypes: cfg.qtypes, figure: cfg.figure, limit: k * 8 });
        const pick = spreadPick(pool, k, { exclude: used, conceptOrder: selSorted });
        pick.forEach((it) => used.add(it.id));
        got.push(...pick);
        if (pick.length < k) short[d] = k - pick.length;
      }
      for (const d of Object.keys(short).map(Number)) {           // 모자란 난이도는 가까운 난이도에서(같으면 어려운 쪽 먼저)
        let need = short[d];
        for (const fd of fallbackOrder(d)) {
          if (need <= 0) break;
          const pool = await fetchPool({ concepts: sel, difficulty: fd, qtypes: cfg.qtypes, figure: cfg.figure, limit: need * 8 });
          const pick = spreadPick(pool, need, { exclude: used, conceptOrder: selSorted });
          pick.forEach((it) => used.add(it.id));
          got.push(...pick); need -= pick.length;
          if (pick.length) msg.push(`${LEVEL_NAME[d]} ${pick.length}문항을 ${LEVEL_NAME[fd]}로 채웠어요(범위에 ${LEVEL_NAME[d]} 문항이 모자라요)`);
        }
        if (need > 0) msg.push(`${LEVEL_NAME[d]} ${need}문항은 채우지 못했어요`);
      }
      if (exclude.size) msg.push(`${student ? student.name + "에게 " : ""}낸 적 있는 문항 ${exclude.size}개는 뺐어요`);
      setItems(applySort(got));
      setNotes(msg);
      if (!title) setTitle(autoTitle());
      if (!got.length) say("조건에 맞는 문항이 없어요 — 범위나 조건을 넓혀 주세요", 4000);
    } catch (e) {
      say("문항을 불러오지 못했어요: " + (e.message || e), 5000);
    }
    setBusy("");
  };

  // ── 고치기 ──
  const removeAt = (i) => setItems((a) => a.filter((_, k) => k !== i));
  const move = (i, j) => { setItems((a) => moveItem(a, i, j)); setSortHow("manual"); };
  const swapAt = async (i) => {
    const it = items[i];
    if (!it) return;
    setBusy("비슷한 문항을 찾는 중…");
    try {
      const cur = new Set([...items.map((x) => x.id), ...exclude]);
      const pool = await fetchPool({ concepts: it.concept_ids?.length ? [it.concept_ids[0]] : sel, difficulty: it.difficulty, qtypes: cfg.qtypes, figure: cfg.figure, limit: 60 });
      const alt = pool.find((x) => !cur.has(x.id) && x.template_id !== it.template_id) || pool.find((x) => !cur.has(x.id));
      if (alt) setItems((a) => a.map((x, k) => (k === i ? alt : x)));
      else say("같은 개념 · 같은 난이도의 다른 문항이 없어요");
    } catch (e) { say(e.message || String(e)); }
    setBusy("");
  };
  const scopeIds = (s) => (s === "all" ? sel : s.startsWith("c:") ? [s.slice(2)] : sel);
  const addMore = async () => {
    const n = Math.max(1, Math.min(40, Number(addF.n) || 1));
    const cs = scopeIds(addF.scope);
    if (!cs.length) return say("더할 범위를 골라 주세요");
    setBusy("더할 문항을 고르는 중…");
    try {
      const qt = addF.qtype ? [addF.qtype] : cfg.qtypes;
      const pool = await fetchPool({ concepts: cs, difficulty: addF.difficulty ? +addF.difficulty : null, qtypes: qt, figure: addF.figure, limit: n * 8 });
      const pick = spreadPick(pool, n, { exclude: new Set([...items.map((x) => x.id), ...exclude]), conceptOrder: selSorted });
      if (!pick.length) say("조건에 맞는 새 문항이 없어요");
      else { setItems((a) => applySort([...a, ...pick])); say(`${pick.length}문항을 더했어요${pick.length < n ? ` (조건에 맞는 문항이 ${pick.length}개뿐)` : ""}`); }
    } catch (e) { say(e.message || String(e)); }
    setBusy("");
  };
  const removeBy = () => {
    const f = { concepts: rmF.scope === "all" ? [] : scopeIds(rmF.scope), difficulty: rmF.difficulty ? +rmF.difficulty : null, qtype: rmF.qtype, figure: rmF.figure };
    const hit = items.map((it, i) => (matchItem(it, f) ? i : -1)).filter((i) => i >= 0);
    if (!hit.length) return say("조건에 맞는 문항이 없어요");
    const k = rmF.n === "all" ? hit.length : Math.min(hit.length, Math.max(1, Number(rmF.n) || 1));
    const drop = new Set(shuffleSeeded(hit, ++seedRef.current).slice(0, k));
    setItems((a) => a.filter((_, i) => !drop.has(i)));
    say(`${k}문항을 뺐어요`);
  };
  const resort = (how) => { setSortHow(how); setItems((a) => applySort(a, how)); };

  // ── 만들고 출제 ──
  const publish = async () => {
    if (!items.length) return;
    const t = (title || autoTitle()).trim();
    setBusy("코드를 만들고 출제하는 중…");
    try {
      const code = await createExamSet({
        source: "teacher", title: t, testType: cfg.fmt === "free" ? "unit" : cfg.fmt,
        scope: { concepts: selSorted, units: [...new Set(selSorted.map((c) => byId.get(c)?.unit_id).filter(Boolean))] },
        itemIds: items.map((x) => x.id),
        settings: { minutes: minutes || null, diffMode: cfg.mode, auto: cfg.mode === "auto" ? cfg.auto : null, plan, qtypes: cfg.qtypes, figure: cfg.figure || null,
          target: student ? { tt_id: student.id } : null, excludeSeen: !!cfg.excludeSeen, sort: sortHow, est: est.score },
      });
      await api("appset/register", { code, title: t, targets: student ? [student.id] : [] });
      setDone({ code, title: t, student: student ? student.name : "" });
      say(`${fmtCode(code)} — 만들고 ${student ? student.name + "에게 " : ""}출제했어요`, 4000);
    } catch (e) {
      say("만들지 못했어요: " + (e.message || e), 6000);
    }
    setBusy("");
  };

  // ── 화면 ──
  const counts = countsOf(items);
  const maxC = Math.max(1, ...LEVELS.map((d) => counts[d]));
  const scopeOptions = [["all", "고른 범위 전체"], ...selSorted.map((c) => [`c:${c}`, `${CONCEPT_UNIT_NAMES[byId.get(c)?.unit_id] || ""} · ${byId.get(c)?.title || c}`])];
  const pctSum = LEVELS.reduce((a, d) => a + (Number(cfg.pct[d]) || 0), 0);

  return (
    <div className="tm-root">
      <style>{CSS}</style>
      <h1>시험 만들기 <span className="sub small">앱 문항으로 시험을 만들어 미리 보고 고친 뒤, 코드로 출제 · 인쇄 · 채점</span></h1>

      {done && (
        <div className="card tm-done">
          <div className="sub">「{done.title}」{done.student ? ` · ${done.student}에게 출제` : ""}</div>
          <div className="codebig">{fmtCode(done.code)}</div>
          <div className="row" style={{ justifyContent: "center" }}>
            <a className="btn" href={`#/tt/paper/${done.code}`}>🖨 시험지 인쇄</a>
            <a className="btn ghost" href={`#/tt/grade/${done.code}`}>채점 열기</a>
            <a className="btn ghost" href={`#/tt/print/${done.code}`}>프린트 보기</a>
            <button className="btn ghost" onClick={() => { setDone(null); setItems([]); setTitle(""); }}>새로 만들기</button>
          </div>
          <p className="tm-note" style={{ marginTop: 10 }}>학생앱 「시험 보기 › 코드로 시험 보기」에 이 코드를 넣으면 같은 문항 · 같은 차례로 앱에서 볼 수 있어요.</p>
        </div>
      )}

      <div className="tm-grid">
        <div className="card" style={{ margin: 0 }}>
          <div className="tm-sec">① 범위 <span className="sub small">단원을 누르면 통째로, 개념을 누르면 하나씩 · 여러 학기를 섞어도 돼요</span></div>
          {CONCEPT_LEVELS.map((lv) => (
            <div key={lv} className="tm-chips" style={{ marginBottom: 6, alignItems: "center" }}>
              <span className="tm-lv">{lv}</span>
              {CONCEPT_UNIT_ORDER.filter((u) => levelOfUnit(u) === lv).map((u) => {
                const ids = termConcepts(u).map((c) => c.id);
                const k = ids.filter((x) => sel.includes(x)).length;
                return <button key={u} className={"tm-chip" + (term === u ? " on" : k ? " part" : "")} onClick={() => { setTerm(u); upd({ term: u }); }}>
                  {CONCEPT_UNIT_NAMES[u]}{k ? ` ·${k}` : ""}</button>;
              })}
            </div>
          ))}
          <div className="tm-chs">
            {chaptersOf(term).map(([t], i) => {
              const ids = chapterIds(term, i);
              if (!ids.length) return null;
              const all = ids.every((x) => sel.includes(x)), some = ids.some((x) => sel.includes(x));
              return (
                <div key={i} className={"tm-ch" + (some ? " on" : "")}>
                  <input type="checkbox" checked={all} ref={(el) => { if (el) el.indeterminate = some && !all; }} onChange={() => toggleIds(ids)} aria-label={t} />
                  <div style={{ flex: 1 }}>
                    <b style={{ cursor: "pointer" }} onClick={() => toggleIds(ids)}>{i + 1}. {t}</b>
                    {ids.length > 1 && <div className="cs">{ids.map((c) => (
                      <button key={c} className={"tm-chip" + (sel.includes(c) ? " on" : "")} onClick={() => toggleIds([c])}>{byId.get(c)?.title || c}</button>))}</div>}
                  </div>
                </div>
              );
            })}
          </div>
          {sel.length > 0 && (
            <div className="tm-sel">
              {selSorted.map((c) => <span key={c}>{CONCEPT_UNIT_NAMES[byId.get(c)?.unit_id] || ""} {byId.get(c)?.title || c}<button onClick={() => toggleIds([c])} title="빼기">×</button></span>)}
              <button className="btn ghost small" onClick={() => setSel([])}>모두 빼기</button>
            </div>
          )}
        </div>

        <div className="card" style={{ margin: 0 }}>
          <div className="tm-sec">② 형식 · 난이도</div>
          <div className="row">
            <span className="seg">{FORMATS.map((f) => <button key={f.code} type="button" className={cfg.fmt === f.code ? "on" : ""}
              onClick={() => upd({ fmt: f.code, n: f.n, minutes: f.min || cfg.minutes })}>{f.name}</button>)}</span>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <label className="row" style={{ gap: 4 }}>제한 시간 <input className="tin" style={{ minWidth: 0, width: 64 }} type="number" min="0" max="180" value={cfg.minutes}
              onChange={(e) => upd({ minutes: Math.max(0, Math.min(180, +e.target.value || 0)) })} />분</label>
            <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={cfg.qtypes.includes("choice")}
              onChange={(e) => upd({ qtypes: e.target.checked ? [...new Set([...cfg.qtypes, "choice"])] : cfg.qtypes.filter((x) => x !== "choice") })} />객관식</label>
            <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={cfg.qtypes.includes("short")}
              onChange={(e) => upd({ qtypes: e.target.checked ? [...new Set([...cfg.qtypes, "short"])] : cfg.qtypes.filter((x) => x !== "short") })} />주관식</label>
            <select className="tin" style={{ minWidth: 0 }} value={cfg.figure} onChange={(e) => upd({ figure: e.target.value })}>
              <option value="">도형 상관없음</option><option value="yes">도형 있는 문항만</option><option value="no">도형 없는 문항만</option>
            </select>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <b>난이도 분포</b>
            <span className="seg">{[["ratio", "비율"], ["count", "개수"], ["auto", "자동"]].map(([k, t]) => <button key={k} type="button" className={cfg.mode === k ? "on" : ""} onClick={() => upd({ mode: k })}>{t}</button>)}</span>
            {cfg.mode !== "count" && <label className="row" style={{ gap: 4 }}>문항 수 <input className="tin" style={{ minWidth: 0, width: 64 }} type="number" min="1" max="100" value={cfg.n}
              onChange={(e) => upd({ n: Math.max(1, Math.min(100, +e.target.value || 1)) })} /></label>}
          </div>
          {cfg.mode === "auto" && (
            <div className="row" style={{ marginTop: 8 }}>
              <span className="seg">{Object.entries(AUTO_PRESETS).map(([k, p]) => <button key={k} type="button" className={cfg.auto === k ? "on" : ""} onClick={() => upd({ auto: k })}>{p.label}</button>)}</span>
              <span className="tm-note">테스트라 「하」는 거의 넣지 않아요</span>
            </div>
          )}
          {cfg.mode === "ratio" && (
            <div className="tm-dist">{LEVELS.map((d) => (
              <label key={d}>{LEVEL_NAME[d]} %<input type="number" min="0" max="100" value={cfg.pct[d]} onChange={(e) => upd({ pct: { ...cfg.pct, [d]: Math.max(0, Math.min(100, +e.target.value || 0)) } })} /><span className="pv">→ {plan[d]}문항</span></label>))}
            </div>
          )}
          {cfg.mode === "ratio" && pctSum !== 100 && <div className="tm-warn">비율 합이 {pctSum}%예요 — 합에 맞춰 나눠요</div>}
          {cfg.mode === "count" && (
            <div className="tm-dist">{LEVELS.map((d) => (
              <label key={d}>{LEVEL_NAME[d]}<input type="number" min="0" max="60" value={cfg.counts[d]} onChange={(e) => upd({ counts: { ...cfg.counts, [d]: Math.max(0, Math.min(60, +e.target.value || 0)) } })} /></label>))}
            </div>
          )}
          {cfg.mode !== "ratio" && (
            <div className="tm-note" style={{ marginTop: 6 }}>계획: {LEVELS.map((d) => `${LEVEL_NAME[d]} ${plan[d]}`).join(" · ")} = {planN}문항</div>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <b>대상 학생</b>
            <select className="tin" value={sid} onChange={(e) => setSid(e.target.value)}>
              <option value="">(없음)</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name}{s.grade ? ` · ${s.grade}` : ""}</option>)}
            </select>
            <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={!!cfg.excludeSeen} onChange={(e) => upd({ excludeSeen: e.target.checked })} />낸 적 있는 문항 빼기</label>
          </div>
          {student && stu && <div className="tm-note">앱 시험으로 낸 문항 {stu.seen.length}개 · 채점 기록 {stu.n_marks}문항{stu.acc != null ? ` · 정답률 ${Math.round(stu.acc * 100)}%` : ""}</div>}
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn big" disabled={!!busy} onClick={generate}>{items.length ? "다시 만들기" : "문항 만들기"}</button>
            {busy && <span className="sub"><span className="busy"></span>{busy}</span>}
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="card" style={{ marginTop: 14 }}>
            <div className="tm-sum">
              <div><div className="k">문항</div><div className="v">{items.length}</div></div>
              <div style={{ minWidth: 200, flex: "0 1 260px" }}>
                <div className="tm-bars">{LEVELS.map((d) => <div key={d} style={{ height: `${(counts[d] / maxC) * 100}%` }}><span>{counts[d] || ""}</span></div>)}</div>
                <div className="tm-barl">{LEVELS.map((d) => <span key={d}>{LEVEL_NAME[d]}</span>)}</div>
              </div>
              <div><div className="k">객관식 · 주관식</div><div className="v">{items.filter((x) => x.qtype === "choice").length} · {items.filter((x) => x.qtype !== "choice").length}</div></div>
              <div><div className="k">도형</div><div className="v">{items.filter(hasFigure).length}</div></div>
              <div><div className="k">필요 시간(어림)</div><div className="v">{Math.round(items.reduce((a, x) => a + itemSec(x), 0) / 60)}분{minutes ? <span className="sub small"> / {minutes}분</span> : null}</div></div>
              <div><div className="k">예상 점수</div><div className="v">{est.score}점</div></div>
            </div>
            <div className="tm-note" style={{ marginTop: 6 }}>예상 점수 근거: 난이도별 기본 정답 확률(하 93 · 중하 82 · 중 66 · 중상 48 · 상 30%) · {est.notes.join(" · ")}</div>
            {notes.map((n, i) => <div key={i} className="tm-warn">{n}</div>)}
          </div>

          <div className="card">
            <div className="tm-tools">
              <b>정렬</b>
              <span className="seg">{[["diff-asc", "난이도 ↑"], ["diff-desc", "난이도 ↓"], ["unit", "단원 차례"], ["shuffle", "섞기"]].map(([k, t]) =>
                <button key={k} type="button" className={sortHow === k ? "on" : ""} onClick={() => resort(k)}>{t}</button>)}</span>
              <span className="tm-note">기준: {SORT_NOTES[sortHow]}</span>
              <label className="row" style={{ gap: 4, marginLeft: "auto" }}><input type="checkbox" checked={showAns} onChange={(e) => setShowAns(e.target.checked)} />정답 보기</label>
            </div>
            <div className="tm-filt" style={{ marginTop: 10 }}>
              <b>더하기</b>
              <select value={addF.scope} onChange={(e) => setAddF({ ...addF, scope: e.target.value })}>{scopeOptions.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              <select value={addF.difficulty} onChange={(e) => setAddF({ ...addF, difficulty: e.target.value })}><option value="">난이도 아무거나</option>{LEVELS.map((d) => <option key={d} value={d}>{LEVEL_NAME[d]}</option>)}</select>
              <input type="number" min="1" max="40" style={{ width: 56 }} value={addF.n} onChange={(e) => setAddF({ ...addF, n: e.target.value })} />개
              <select value={addF.qtype} onChange={(e) => setAddF({ ...addF, qtype: e.target.value })}><option value="">객관식 · 주관식</option><option value="choice">객관식만</option><option value="short">주관식만</option></select>
              <select value={addF.figure} onChange={(e) => setAddF({ ...addF, figure: e.target.value })}><option value="">도형 상관없음</option><option value="yes">도형 있음</option><option value="no">도형 없음</option></select>
              <button className="btn small" disabled={!!busy} onClick={addMore}>더하기</button>
            </div>
            <div className="tm-filt" style={{ marginTop: 6 }}>
              <b>빼기</b>
              <select value={rmF.scope} onChange={(e) => setRmF({ ...rmF, scope: e.target.value })}>{scopeOptions.map(([v, t]) => <option key={v} value={v}>{v === "all" ? "모든 범위" : t}</option>)}</select>
              <select value={rmF.difficulty} onChange={(e) => setRmF({ ...rmF, difficulty: e.target.value })}><option value="">난이도 아무거나</option>{LEVELS.map((d) => <option key={d} value={d}>{LEVEL_NAME[d]}</option>)}</select>
              <select value={rmF.n} onChange={(e) => setRmF({ ...rmF, n: e.target.value })}><option value="all">맞는 것 모두</option>{[1, 2, 3, 5, 10].map((k) => <option key={k} value={k}>{k}개(무작위)</option>)}</select>
              <select value={rmF.qtype} onChange={(e) => setRmF({ ...rmF, qtype: e.target.value })}><option value="">객관식 · 주관식</option><option value="choice">객관식만</option><option value="short">주관식만</option></select>
              <select value={rmF.figure} onChange={(e) => setRmF({ ...rmF, figure: e.target.value })}><option value="">도형 상관없음</option><option value="yes">도형 있음</option><option value="no">도형 없음</option></select>
              <button className="btn ghost small" onClick={removeBy}>빼기</button>
            </div>
          </div>

          <div className="tm-list">
            {items.map((it, i) => {
              const c = byId.get((it.concept_ids || [])[0]);
              const d = Math.min(5, Math.max(1, Number(it.difficulty) || 3));
              return (
                <div key={it.id} className={"tm-item" + (dragI === i ? " drag" : "") + (overI === i && dragI !== i ? " over" : "")}
                  draggable onDragStart={() => setDragI(i)} onDragEnd={() => { setDragI(-1); setOverI(-1); }}
                  onDragOver={(e) => { e.preventDefault(); if (overI !== i) setOverI(i); }}
                  onDrop={(e) => { e.preventDefault(); if (dragI >= 0 && dragI !== i) move(dragI, i); setDragI(-1); setOverI(-1); }}>
                  <div className="tm-no">
                    <b title="끌어서 옮기기">{i + 1}</b>
                    <span className={`tm-diff tm-d${d}`}>{LEVEL_NAME[d]}</span>
                    <span className="tm-dots" title={`설정 난이도 ${d} / 5`}>{DIFF_DOT(d)}</span>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="tm-meta">
                      <span className="tag">{CONCEPT_UNIT_NAMES[it.unit_id] || it.unit_id}</span>
                      {c && <span className="tag">{c.title}</span>}
                      <span className="tag">{it.qtype === "choice" ? "객관식" : "주관식"}</span>
                      {hasFigure(it) && <span className="tag">도형</span>}
                      {seenSet.has(it.id) && <span className="tag" style={{ background: "#fde68a" }}>낸 적 있음</span>}
                    </div>
                    <ItemQuestion item={it} compact figWidth={260} />
                    {showAns && <div className="tm-ans">정답: {correctAnswerText(it)}</div>}
                  </div>
                  <div className="tm-acts">
                    <button className="btn ghost" onClick={() => swapAt(i)} disabled={!!busy} title="같은 개념 · 같은 난이도의 다른 문항으로">↻ 바꾸기</button>
                    <button className="btn ghost" onClick={() => move(i, i - 1)} disabled={i === 0}>↑ 위로</button>
                    <button className="btn ghost" onClick={() => move(i, i + 1)} disabled={i === items.length - 1}>↓ 아래로</button>
                    <button className="btn ghost warn-t" onClick={() => removeAt(i)}>✕ 빼기</button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <div className="row">
              <b>시험 이름</b>
              <input className="tin" style={{ flex: 1, minWidth: 220 }} value={title} placeholder={autoTitle()} onChange={(e) => setTitle(e.target.value)} />
              <button className="btn big" disabled={!!busy || !items.length} onClick={publish}>만들고 출제 ({items.length}문항)</button>
            </div>
            <p className="tm-note" style={{ marginTop: 6 }}>코드를 만들면 채점 프린트로 등록되고{student ? ` ${student.name}에게 출제돼요` : ""} — 시험지 인쇄 · 채점 · 학생앱 「코드로 시험 보기」가 모두 같은 코드예요.</p>
          </div>
        </>
      )}

      <KiwiBuddy mood={mood.id} line={lineOf(mood, lineKey)} score={items.length ? est.score : null}
        name={student ? student.name : ""} sub={items.length ? `${items.length}문항 · 필요 ${est.need}분${minutes ? ` / ${minutes}분` : ""}` : ""} />
    </div>
  );
}
