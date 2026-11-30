// 세트 풀기 페이지 (문제풀이 홈 → 개념 고르기 → 설정 → 풀기 → 결과)
//   #/solve/set                 개념 고르기 (ItemPicker) → #/solve/set/<conceptId>
//   #/solve/set/<conceptId>     설정 카드 → 세트 풀기 → 결과 화면
//   #/solve/item/<itemId>       문항 1개 다시 풀기 (오답노트 등에서) — hash 에 from=wrong 이 있으면 오답노트로 돌아간다
// props: { conceptId, itemId, hash }  (App.jsx 가 라우팅)
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../supabaseClient";
import SolveShell, { useToast } from "./SolveShell";
import PracticePicker from "./PracticePicker";
import ItemView from "../../components/ItemView";
import MathText from "../../components/MathText";
import { listConcepts } from "../../lib/concepts";
import { CONCEPT_UNIT_NAMES as UNIT_NAMES, countLive, fetchItem } from "../../lib/items";
import { saveItemWrongNotes } from "../../lib/wrongnotes";
import {
  QTYPE_OPTIONS, qtypesOf,
  assembleSet, newSetId, summarizeResults, groupMisconceptions, wrongEntries, resultMessage,
  correctAnswerText, myAnswerText, questionPreview, fmtClock, saveLastResult, readLastResult,
} from "../../lib/setplay";
import { LEVELS, N_MIN, N_MAX, N_CHIPS, PCT_PRESETS, normalizeMix, quotas, pctSum, pickReview, mixNotes } from "../../lib/practiceMix";
import { loadHistory, forgetHistory, seenInScope, buildSet, openDiffCounts, mineDig } from "../../lib/practiceData";
import "./solve.css";

const CSS = `
.ip-title { font-size:18px; font-weight:800; line-height:1.4; }
.ip-last { font-size:12px; color:var(--muted); margin-top:4px; }
.ip-err { margin-top:10px; font-size:13px; color:var(--bad); font-weight:700; line-height:1.5; }
.ip-prog { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
.ip-count { font-size:13px; font-weight:800; white-space:nowrap; font-variant-numeric:tabular-nums; }
.ip-prog .sv-bar { flex:1; }
.ip-score { text-align:center; padding:20px 14px; }
.ip-big { font-size:40px; font-weight:900; line-height:1.1; letter-spacing:-1px; }
.ip-big .ip-of { font-size:18px; font-weight:700; color:var(--muted); letter-spacing:0; }
.ip-pct { font-size:14px; font-weight:800; color:var(--accent); margin:2px 0 6px; }
.ip-score .sv-bar { margin:10px auto 0; max-width:280px; }
.ip-msg { font-size:13.5px; color:var(--muted); margin:10px 0 0; line-height:1.6; }
.ip-mc { margin:0; padding-left:18px; font-size:13.5px; line-height:1.7; }
.ip-row { border:1px solid var(--border); border-radius:12px; background:var(--surface); overflow:hidden; }
.ip-rowbtn { display:flex; align-items:center; gap:8px; width:100%; padding:10px 12px; background:none; border:none; color:var(--text); text-align:left; cursor:pointer; font:inherit; }
.ip-mark { flex:none; width:22px; height:22px; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; font-size:13px; font-weight:900; color:#fff; }
.ip-mark.ok { background:var(--good); }
.ip-mark.bad { background:var(--bad); }
.ip-no { flex:none; font-size:12px; color:var(--muted); font-weight:700; }
.ip-q { flex:1; font-size:13.5px; line-height:1.45; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
.ip-chev { flex:none; color:var(--muted); font-size:12px; }
.ip-ansline { display:flex; flex-wrap:wrap; gap:4px 10px; align-items:baseline; padding:0 12px 10px 42px; font-size:13.5px; }
.ip-ansline .ip-lab { font-size:11.5px; color:var(--muted); margin-right:2px; }
.ip-row .sv-card { border:none; border-radius:0; margin:0; padding:6px 12px 12px; background:var(--surface2); }
.ip-actions { display:flex; flex-direction:column; gap:8px; margin-top:16px; }
`;

let _conceptsP = null;
function conceptsOnce() {
  if (!_conceptsP) _conceptsP = listConcepts().catch(() => { _conceptsP = null; return []; });
  return _conceptsP;
}
const clean = (s) => String(s || "").split(/[?&#]/)[0].trim();
const toTop = () => { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* 무시 */ } };

export default function ItemPlay({ conceptId, itemId, hash }) {
  const [toast, setToast] = useToast();
  const [uid, setUid] = useState(null);
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data }) => { if (alive) setUid(data?.user?.id || null); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const h = hash ?? (typeof location !== "undefined" ? location.hash : "");
  const cid = clean(conceptId), iid = clean(itemId);

  if (iid) return <><style>{CSS}</style><SingleItem itemId={iid} uid={uid} hash={h} toast={toast} setToast={setToast} /></>;
  if (!cid) {
    return (
      <SolveShell title="문제 풀기" back="#/study/practice" toast={toast}>
        <PracticePicker hint="개념을 고르면 문항 수·유형·난이도를 정하고 바로 풀 수 있어요." />
      </SolveShell>
    );
  }
  return <><style>{CSS}</style><ConceptSet key={cid} conceptId={cid} uid={uid} toast={toast} setToast={setToast} /></>;
}

// ── 개념 세트: 설정 → 풀기 → 결과 ─────────────────────────────────────────────
// conceptId 는 하나(m1-1-03) 또는 여러 개를 「+」로 이은 것(m1-1-03+m1-1-04) — 연습문제에서 꾹 눌러 고른 묶음.
// 설정(2026-11-30): 문항 수 5 ~ 40 · 유형 · 난이도 5단계(하 · 중하 · 중 · 중상 · 상) 비율(%) · 복습 섞기(망각 곡선) — 규칙은 lib/practiceMix.js
const LS_MIX = "ash.solve.mix";
const readMix = () => { try { return normalizeMix(JSON.parse(localStorage.getItem(LS_MIX) || "null")); } catch { return normalizeMix(null); } };
const saveMix = (m) => { try { localStorage.setItem(LS_MIX, JSON.stringify(m)); } catch { /* 무시 */ } };

function ConceptSet({ conceptId, uid, toast, setToast }) {
  const ids = String(conceptId || "").split("+").map((x) => x.trim()).filter(Boolean);
  const multi = ids.length > 1;
  const [concepts, setConcepts] = useState(undefined);  // undefined 로딩 · [] 없음
  const [cfg, setCfg] = useState(() => readMix());
  const [count, setCount] = useState(null);
  const [byLv, setByLv] = useState(null);                // 단계별 열린 문항 수(묶음 합)
  const [digest, setDigest] = useState(null);
  const [phase, setPhase] = useState("config");         // config | loading | play | result
  const [items, setItems] = useState([]);
  const [setId, setSetId] = useState(null);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState([]);
  const [notice, setNotice] = useState(null);
  const [err, setErr] = useState(null);
  const [noteState, setNoteState] = useState("idle");   // idle | saving | done
  const [openIdx, setOpenIdx] = useState(null);
  const [dig, setDig] = useState(null);                  // 채굴 결과 { dug:[…] } | "none"

  useEffect(() => {
    let alive = true;
    conceptsOnce().then((list) => { if (alive) setConcepts(ids.map((id) => (list || []).find((c) => c.id === id)).filter(Boolean)); });
    return () => { alive = false; };
  }, [conceptId]); // eslint-disable-line react-hooks/exhaustive-deps

  const qtypes = qtypesOf(cfg.qtype);
  useEffect(() => {
    let alive = true;
    setCount(null); setByLv(null);
    Promise.all(ids.map((c) => countLive({ conceptId: c, qtypes }))).then((ns) => { if (alive) setCount(ns.reduce((a, b) => a + b, 0)); });
    openDiffCounts(ids, qtypes).then((m) => {
      if (!alive || !m) return;
      const lv = [0, 0, 0, 0, 0];
      for (const c of ids) for (const [d, n] of Object.entries(m[c] || {})) if (lv[d - 1] != null) lv[d - 1] += Number(n) || 0;
      setByLv(lv);
    });
    return () => { alive = false; };
  }, [conceptId, cfg.qtype]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true;
    loadHistory(uid).then((d) => { if (alive) setDigest(d); });
    return () => { alive = false; };
  }, [uid]);

  useEffect(() => { toTop(); }, [phase, idx]);

  const title = !concepts ? "…" : !concepts.length ? conceptId
    : multi ? `개념 ${concepts.length}개 묶음` : concepts[0].title;
  const unitName = !multi && concepts?.[0] ? UNIT_NAMES[concepts[0].unit_id] || "" : "";

  // 결과 화면에 들어오면 최근 결과를 남기고, 채굴을 부른다(서버가 첫 답 기록으로 다시 센다)
  useEffect(() => {
    if (phase !== "result" || !items.length) return;
    const s = summarizeResults(results, items.length);
    saveLastResult({ conceptId, title, n: s.n, ok: s.ok });
    forgetHistory();
    if (!uid || !setId) return;
    let alive = true;
    const t = setTimeout(() => {
      mineDig(setId).then((r) => { if (alive) setDig(r && Array.isArray(r.dug) ? r : "none"); });
    }, 1200);                                            // 마지막 답 기록이 들어갈 틈
    return () => { alive = false; clearTimeout(t); };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const seenN = digest ? seenInScope(digest, ids).size : 0;
  const preview = useMemo(() => {
    if (!digest) return { reviewN: 0 };
    const q = quotas(cfg.n, cfg.pct);
    return { reviewN: cfg.review ? pickReview(seenInScope(digest, ids), digest.tpl, cfg.n, q).length : 0 };
  }, [digest, cfg.n, cfg.pct, cfg.review, conceptId]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 세트 시작. fixed 가 있으면 그 문항들로(틀린 문제 다시 풀기), 없으면 설정대로 새로 뽑는다 */
  const start = async (fixed = null) => {
    setErr(null); setNotice(null); setDig(null); setPhase("loading");
    try {
      let picked;
      const msgs = [];
      if (fixed) {
        ({ items: picked } = assembleSet({ primary: fixed, n: fixed.length }));
      } else {
        const d = digest || await loadHistory(uid);
        const r = await buildSet({ conceptIds: ids, qtypes, n: cfg.n, pct: cfg.pct, review: cfg.review, digest: d });
        picked = r.items;
        if (r.reviewN) msgs.push(`복습 ${r.reviewN}문항을 섞었어요(🔁 표시).`);
        if (r.borrowed) msgs.push(`고른 난이도 문항이 모자라 가까운 난이도에서 ${r.borrowed}문항을 채웠어요.`);
        if (r.oldFill) msgs.push(`새 문제가 모자라 예전에 푼 문제 ${r.oldFill}문항을 넣었어요.`);
        if (r.short) msgs.push(`지금 열린 문항으로는 ${picked.length}문항까지예요 — 90 % 이상 맞히면 더 캐낼 수 있어요.`);
        saveMix(cfg);
      }
      if (!picked.length) { setPhase("config"); setErr("조건에 맞는 문항이 없어요. 유형이나 난이도를 바꿔 보세요."); return; }
      setNotice(msgs.length ? msgs.join(" ") : null);
      setItems(picked); setSetId(newSetId(multi ? "mix" : ids[0])); setIdx(0); setResults([]); setOpenIdx(null); setNoteState("idle");
      setPhase("play");
    } catch {
      setPhase("config"); setErr("문항을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const cur = items[idx];
  const record = (r) => setResults((prev) => {
    if (prev[idx]) return prev;                       // 첫 답만 점수에 반영 (다시 풀기는 학습용)
    const next = prev.slice(); next[idx] = { ...r, item: cur }; return next;
  });
  const goNext = () => { if (idx + 1 < items.length) setIdx(idx + 1); else setPhase("result"); };
  const skip = () => {
    record({ correct: false, skipped: true, rawAnswer: null, chosenIndex: null, chosenChoice: null, elapsedSec: 0, tag: null });
    goNext();
  };
  const quit = () => {
    const done = results.filter(Boolean).length;
    if (!done) { setPhase("config"); return; }
    setItems(items.slice(0, done)); setResults(results.slice(0, done)); setPhase("result");
  };

  const sum = summarizeResults(results, items.length);
  const groups = phase === "result" ? groupMisconceptions(results) : [];
  const wrong = phase === "result" ? wrongEntries(results) : [];

  const saveWrong = async () => {
    if (noteState !== "idle" || !wrong.length) return;
    if (!uid) { setToast("로그인이 필요해요"); return; }
    setNoteState("saving");
    const r = await saveItemWrongNotes({ uid, entries: wrong, source: "문제풀이" });
    if (r.error) { setNoteState("idle"); setToast("오답노트에 저장하지 못했어요"); return; }
    setNoteState("done");
    setToast(r.added ? `오답노트에 ${r.added}문항을 추가했어요${r.skipped ? ` · 이미 있는 ${r.skipped}문항은 건너뜀` : ""}` : "이미 오답노트에 있는 문항이에요");
  };

  // ── 설정 ──
  if (phase === "config" || phase === "loading") {
    const empty = count === 0;
    const last = readLastResult();
    const q = quotas(cfg.n, cfg.pct);
    const psum = pctSum(cfg.pct);
    const setPct = (i, v) => { const pct = cfg.pct.slice(); pct[i] = Math.max(0, Math.min(100, Math.round(Number(v) || 0))); setCfg({ ...cfg, pct }); };
    const fixRest = () => {                               // 합을 100 으로 — 가장 큰 칸에서 맞춘다
      const pct = cfg.pct.slice(); const k = pct.indexOf(Math.max(...pct));
      pct[k] = Math.max(0, pct[k] + (100 - psum)); setCfg({ ...cfg, pct });
    };
    const notes = mixNotes({ n: cfg.n, pct: cfg.pct, review: cfg.review, reviewN: preview.reviewN, hasHistory: seenN > 0, conceptsN: ids.length });
    return (
      <SolveShell title="문제 풀기" back="#/study/practice" toast={toast}>
        <div className="sv-card">
          <div className="ip-title">{title}</div>
          <div className="sv-small">
            {unitName}{!multi && concepts?.[0]?.subtitle ? ` · ${concepts[0].subtitle}` : ""}{unitName ? " · " : ""}열린 문항 {count == null ? "…" : `${count}개`}
          </div>
          {multi && concepts && (
            <div className="sv-row wrap" style={{ gap: 4, marginTop: 6 }}>
              {concepts.map((c) => <span key={c.id} className="sv-chip" style={{ cursor: "default" }}>{UNIT_NAMES[c.unit_id] || ""} {c.title}</span>)}
            </div>
          )}
          {last && last.conceptId === conceptId && last.n > 0 && (
            <div className="ip-last">최근 결과 {last.ok}/{last.n} · {new Date(last.at).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}</div>
          )}
          <div className="sv-sec">문항 수</div>
          <div className="mx-n">
            <input type="range" min={N_MIN} max={N_MAX} step={1} value={cfg.n} aria-label="문항 수" onChange={(e) => setCfg({ ...cfg, n: Number(e.target.value) })} />
            <span className="v">{cfg.n}문항</span>
          </div>
          <div className="sv-row wrap" style={{ gap: 6, marginTop: 6 }}>
            {N_CHIPS.map((n) => (
              <button key={n} className={"sv-chip" + (cfg.n === n ? " on" : "")} onClick={() => setCfg({ ...cfg, n })}>{n}</button>
            ))}
          </div>
          <div className="sv-sec">유형</div>
          <div className="sv-row wrap" style={{ gap: 6 }}>
            {QTYPE_OPTIONS.map((o) => (
              <button key={o.key} className={"sv-chip" + (cfg.qtype === o.key ? " on" : "")} onClick={() => setCfg({ ...cfg, qtype: o.key })}>{o.label}</button>
            ))}
          </div>
          <div className="sv-sec">난이도 비율 (%)</div>
          <div className="mx-grid">
            {LEVELS.map((l, i) => (
              <label key={l.d} className="mx-cell">
                <div className="lb">{l.label}</div>
                <input type="number" inputMode="numeric" min={0} max={100} value={cfg.pct[i]} aria-label={`${l.label} 비율`}
                  onFocus={(e) => e.target.select()} onChange={(e) => setPct(i, e.target.value)} />
                <div className="ct">{q[i]}문항{byLv ? ` / ${byLv[i]}` : ""}</div>
              </label>
            ))}
          </div>
          <div className={"mx-sum" + (psum !== 100 ? " bad" : "")}>
            합 {psum}%{psum !== 100 ? " — 100 %가 아니어도 비율대로 나눠요 " : ""}
            {psum !== 100 && <button className="sv-btn sm ghost" onClick={fixRest}>100 %로 맞추기</button>}
          </div>
          <div className="sv-row wrap" style={{ gap: 6, marginTop: 6 }}>
            {PCT_PRESETS.map((p) => (
              <button key={p.key} className={"sv-chip" + (p.pct.join() === cfg.pct.join() ? " on" : "")} onClick={() => setCfg({ ...cfg, pct: p.pct.slice() })}>{p.label}</button>
            ))}
          </div>
          <div className="sv-sec">복습 섞기</div>
          <div className="sv-row wrap" style={{ gap: 6 }}>
            <button className={"sv-chip" + (cfg.review ? " on" : "")} onClick={() => setCfg({ ...cfg, review: true })}>🔁 알아서 섞기</button>
            <button className={"sv-chip" + (!cfg.review ? " on" : "")} onClick={() => setCfg({ ...cfg, review: false })}>새 문제만</button>
          </div>
          {err && <div className="ip-err">{err}</div>}
          <button className="sv-btn pri full" style={{ marginTop: 16 }} disabled={empty || count == null || phase === "loading"} onClick={() => start()}>
            {phase === "loading" ? "문항을 고르는 중…" : `${cfg.n}문항 출제하기`}
          </button>
          <div className="mx-notes" aria-label="출제 안내">
            <b>이렇게 출제해요</b>
            <ul>{notes.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
        </div>
        {empty && (
          <div className="sv-empty">
            이 개념에는 아직 열린 문항이 없어요.<br />
            <a href="#/study/practice">다른 개념 고르기</a>
          </div>
        )}
      </SolveShell>
    );
  }

  // ── 풀기 ──
  if (phase === "play" && cur) {
    const done = results[idx] ? 1 : 0;
    return (
      <SolveShell title="문제 풀기" back="#/study/practice" toast={toast}
        right={<button className="sv-btn sm ghost" onClick={quit}>그만하기</button>}>
        <div className="ip-prog">
          <span className="ip-count">{idx + 1} / {items.length}</span>
          <div className="sv-bar"><i style={{ width: `${((idx + done) / items.length) * 100}%` }} /></div>
          {!done && <button className="sv-btn sm ghost" onClick={skip}>건너뛰기</button>}
        </div>
        {notice && <p className="sv-sub">{notice}</p>}
        {cur._review && (
          <p className="sv-sub" style={{ margin: "0 0 6px" }}>🔁 복습 문제 — {Math.max(1, Math.round(cur._review.days))}일 전에 {cur._review.lastCorrect ? "맞힌" : "틀린"} 문제예요(기억 약 {Math.round(cur._review.R * 100)}%).</p>
        )}
        <ItemView key={cur.id} item={cur} index={idx} uid={uid} setId={setId} seq={idx + 1}
          onAnswered={record} onNext={goNext} nextLabel={idx + 1 < items.length ? "다음 문제" : "결과 보기"} onToast={setToast} />
      </SolveShell>
    );
  }

  // ── 결과 ──
  return (
    <SolveShell title="문제 풀기" back="#/study/practice" toast={toast}>
      <div className="sv-card ip-score">
        <div className="ip-big">{sum.ok} <span className="ip-of">/ {sum.n}</span></div>
        <div className="ip-pct">정답률 {sum.pct}%</div>
        <div className="sv-small">{title} · 푼 시간 {fmtClock(sum.totalSec)}</div>
        <div className="sv-bar"><i style={{ width: `${sum.pct}%` }} /></div>
        <p className="ip-msg">{resultMessage(sum.pct, sum.n)}</p>
      </div>

      {dig && dig !== "none" && <MineResult dig={dig} concepts={concepts} />}
      {dig === "none" && null}

      {groups.length > 0 && (
        <div className="sv-card">
          <div className="sv-sec" style={{ marginTop: 0 }}>이런 실수를 했어요</div>
          <ul className="ip-mc">
            {groups.map((g) => (
              <li key={g.tag}><b>{g.label}</b> <span className="sv-small">{g.count}문항 · {g.idx.map((i) => i + 1).join(", ")}번</span></li>
            ))}
          </ul>
        </div>
      )}

      <div className="sv-sec">문항별 결과 <span className="sv-small">(누르면 해설을 볼 수 있어요)</span></div>
      <div className="sv-list">
        {items.map((it, i) => {
          const r = results[i];
          const ok = r?.correct === true;
          const open = openIdx === i;
          return (
            <div key={it.id} className="ip-row">
              <button className="ip-rowbtn" onClick={() => setOpenIdx(open ? null : i)}>
                <span className={"ip-mark " + (ok ? "ok" : "bad")}>{ok ? "✓" : "✗"}</span>
                <span className="ip-no">{i + 1}</span>
                <span className="ip-q">{questionPreview(it.question, 60)}</span>
                <span className="ip-chev">{open ? "▴" : "▾"}</span>
              </button>
              <div className="ip-ansline">
                <span><span className="ip-lab">내 답</span><MathText text={myAnswerText(it, r)} className={ok ? "sv-ok" : "sv-bad"} /></span>
                {!ok && <span><span className="ip-lab">정답</span><MathText text={correctAnswerText(it)} className="sv-ok" /></span>}
              </div>
              {open && <ItemView item={it} index={i} uid={uid} reveal initialAnswer={r} autoLog={false} showSolution onToast={setToast} />}
            </div>
          );
        })}
      </div>

      <div className="ip-actions">
        {wrong.length > 0 && (
          <button className="sv-btn pri full" disabled={noteState !== "idle"} onClick={saveWrong}>
            {noteState === "done" ? "오답노트에 저장했어요" : noteState === "saving" ? "저장 중…" : `틀린 문제 오답노트에 저장 (${wrong.length})`}
          </button>
        )}
        {wrong.length > 0 && <button className="sv-btn full" onClick={() => start(wrong.map((e) => e.item))}>틀린 문제만 다시 풀기</button>}
        <div className="sv-grid2">
          <button className="sv-btn" onClick={() => start()}>{multi ? "같은 묶음 새 세트" : "같은 개념 새 세트"}</button>
          <button className="sv-btn" onClick={() => { location.hash = "#/study/practice"; }}>다른 개념 고르기</button>
        </div>
        <button className="sv-btn ghost full" onClick={() => { location.hash = "#/study/practice"; }}>공부하기 홈</button>
      </div>
    </SolveShell>
  );
}

/** ⛏ 채굴 결과 카드 — 서버(mine_dig)가 센 개념별 결과 */
function MineResult({ dig, concepts }) {
  const name = (id) => (concepts || []).find((c) => c.id === id)?.title || id;
  const got = (dig.dug || []).filter((d) => d.opened > 0);
  const done = (dig.dug || []).filter((d) => d.done);
  return (
    <div className="sv-card mine-card">
      <div className="sv-sec" style={{ marginTop: 0 }}>⛏ 채굴</div>
      {got.length ? (
        <>
          <div style={{ fontWeight: 800, lineHeight: 1.5 }}>
            {got.map((d) => `「${name(d.concept_id)}」 ${d.opened}문항`).join(" · ")}을 캐냈어요 — 이제 모두에게 열렸어요.
          </div>
          {done.length > 0 && <div className="sv-small" style={{ marginTop: 4 }}>{done.map((d) => `「${name(d.concept_id)}」`).join(" · ")} 광맥을 끝까지 캤어요!</div>}
        </>
      ) : (
        <div className="sv-small" style={{ lineHeight: 1.6 }}>
          {(dig.dug || []).length ? "이 광맥은 이미 다 캤어요." : "한 개념에서 5문제 이상 풀고 90 % 이상(처음 낸 답 기준) 맞히면, 그 개념의 묻힌 문항이 모두에게 열려요. 같은 개념은 하루 세 번까지 캘 수 있어요."}
        </div>
      )}
      {dig.total != null && <div className="mine-row"><span>함께 캐낸 문항 <b>{Number(dig.total).toLocaleString("ko-KR")}</b></span></div>}
    </div>
  );
}

// ── 문항 1개 다시 풀기 ─────────────────────────────────────────────────────────
function SingleItem({ itemId, uid, hash, toast, setToast }) {
  const [item, setItem] = useState(undefined);
  const fromWrong = String(hash || "").includes("from=wrong");
  const backTo = fromWrong ? "#/learn/wrong" : "#/study/practice";
  const [setId] = useState(() => `${fromWrong ? "replay" : "single"}:${Date.now().toString(36)}`);

  useEffect(() => {
    let alive = true;
    setItem(undefined);
    fetchItem(itemId).then((it) => { if (alive) setItem(it || null); }).catch(() => { if (alive) setItem(null); });
    return () => { alive = false; };
  }, [itemId]);

  return (
    <SolveShell title="문제 풀기" back={backTo} toast={toast}>
      {item === undefined && <div className="sv-muted">문항을 불러오는 중…</div>}
      {item === null && (
        <div className="sv-empty">지금은 볼 수 없는 문항이에요.<br /><a href={backTo}>돌아가기</a></div>
      )}
      {item && (
        <ItemView item={item} uid={uid} setId={setId} seq={1} onToast={setToast}
          onNext={() => { location.hash = backTo; }} nextLabel={fromWrong ? "오답노트로 돌아가기" : "문제풀이 홈으로"} />
      )}
    </SolveShell>
  );
}
