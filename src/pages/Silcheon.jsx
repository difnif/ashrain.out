// 예상문제 페이지 — 사회복지실천론 · 의료사회복지론 · 장애인복지론 (경로 /seirocco/<과목> · 로그인 없이 · 링크를 아는 사람만, 시록고 화면에는 안 보임)
// 과목 설정은 pages/subjects.js — 이 화면 하나가 과목마다 세트 · 회차 크기 · 파일별/대제목별 · 저장 키를 받아 그린다.
// 공부하기: 문제 · (객관식 보기) · 정답 · 코멘트(해설) · 자료(파일/대제목 · 쪽)를 카드로. 정답 가리기.
// 시험 보기: 채점 방식(바로 · 다 풀고) → 한 문제씩 → 객관식은 고르면 자동 채점, 서술/단답은 맞음/틀림 스스로 표시(동물 리액션) → 점수 · 틀린 것만 다시.
//   나갈 때 · 끝낼 때 오답 기록 여부를 묻는다.
// 오답보기: 기록된 오답을 오답률 높은 순으로 — 상위 N개로 시험. 기록은 이 기기 localStorage 에만(서버 저장 없음).
// 묶음: 전체 · 회차(실천론 5회분 · 40 / 두 과목 8회분 · 25) · 랜덤 · 파일별(대제목별). 로직은 lib/silcheon.js
import { useEffect, useMemo, useRef, useState } from "react";
import SilcheonContent, { CONTENT_CSS, ToTop } from "./SilcheonContent";
import Essay, { ESSAY_CSS } from "./Essay";
import { SUBJECTS, SUBJECT_SLUGS } from "./subjects";
import { modesFor, fileGroups, labelOf, pick, score, reaction, loadWrong, saveWrong, wrongKey, addResults, wrongRank, clearWrong,
  CIRCLED, isChoice, answerSet, checkChoice, answerText, chosenText } from "../lib/silcheon";

// 배포 버전 코드 — 커밋 7자리 · 빌드 시각(한국 시간). vite.config.js 의 define 이 넣어 준다
const BUILD = (() => {
  const sha = typeof __BUILD_SHA__ === "string" ? __BUILD_SHA__ : "dev";
  const at = typeof __BUILD_AT__ === "string" ? new Date(__BUILD_AT__) : null;
  const kst = at ? new Date(at.getTime() + 9 * 3600e3) : null;
  const p = (n) => String(n).padStart(2, "0");
  return kst ? `v${sha} · ${p(kst.getUTCMonth() + 1)}/${p(kst.getUTCDate())} ${p(kst.getUTCHours())}:${p(kst.getUTCMinutes())}` : `v${sha}`;
})();

const CSS = `
.sc-root { min-height: 100vh; background: var(--bg); color: var(--ink);
  font-family: 'Pretendard Variable', Pretendard, 'Malgun Gothic', system-ui, sans-serif;
  font-size: 15px; line-height: 1.55; -webkit-tap-highlight-color: transparent; }
.sc-root * { box-sizing: border-box; }
.sc-light { --bg:#F4F3EF; --card:#fff; --ink:#1D1F24; --mut:#6B6E76; --bd:#E2E0DA; --soft:#ECEBE6;
  --pri:#2F5597; --pri-soft:#E7EEFA; --warm:#B45309; --warm-soft:#FFF4E5; --ok:#2F8A5F; --ng:#C2412D; --stem:#F6F8FB; }
.sc-dark { --bg:#15161A; --card:#1E2026; --ink:#ECEBE7; --mut:#9A9CA4; --bd:#2E3038; --soft:#262830;
  --pri:#8AB0F0; --pri-soft:#22304A; --warm:#F0B46A; --warm-soft:#3A2D1C; --ok:#5CC28F; --ng:#EE7A66; --stem:#23262E; color-scheme: dark; }
.sc-wrap { max-width: 760px; margin: 0 auto; padding: 14px 16px 64px; }
.sc-head h1 { font-size: 21px; font-weight: 800; margin: 4px 0 0; letter-spacing: -.01em; }
.sc-head { position: relative; }
.sc-head h1 { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.sc-subj { display: inline-flex; gap: 4px; }
.sc-subj a { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: 12px; font-weight: 700;
  color: var(--pri); background: var(--pri-soft); text-decoration: none; position: relative; }
.sc-subj a::before { content: ""; position: absolute; inset: -6px; }
.sc-subj a:active { opacity: .7; }
.sc-head p { color: var(--mut); font-size: 12.5px; margin: 2px 0 0; padding-right: 150px; }
.sc-ver { position: absolute; right: 0; bottom: 1px; font-size: 10.5px; color: var(--mut); opacity: .8; font-variant-numeric: tabular-nums;
  font-family: ui-monospace, Menlo, Consolas, monospace; background: var(--soft); border-radius: 6px; padding: 1px 6px; white-space: nowrap; }
.sc-bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--bg);
  margin: 10px -16px 0; padding: 10px 16px; border-bottom: 1px solid var(--bd); display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.sc-seg { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); background: var(--soft); border-radius: 12px; padding: 3px; gap: 3px; }
.sc-seg button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 700; font-size: 14px;
  padding: 8px 6px; border-radius: 9px; cursor: pointer; min-width: 0; overflow-wrap: anywhere; }
.sc-seg button[aria-pressed="true"] { background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.12); }
.sc-seg.sub button { font-size: 13px; padding: 6px 3px; word-break: keep-all; }
.sc-seg button small { display: block; font-size: 10.5px; font-weight: 600; opacity: .75; margin-top: 1px; }
.sc-chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.sc-hide { order: 99; margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--mut);
  cursor: pointer; user-select: none; letter-spacing: .02em; }
.sc-hide input { width: 14px; height: 14px; margin: 0; accent-color: var(--pri); }
@media (max-width: 359px) { .sc-chip { font-size: 12px; padding: 5px 9px; } .sc-chips { gap: 5px; } }
.sc-chip { border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-weight: 700;
  font-size: 13px; padding: 6px 12px; border-radius: 999px; cursor: pointer; }
.sc-chip[aria-pressed="true"] { background: var(--pri); border-color: var(--pri); color: #fff; }
.sc-chip.sm { font-size: 12.5px; padding: 5px 10px; }
.sc-sel { width: 100%; font: inherit; font-size: 14px; padding: 8px 10px; border-radius: 10px; border: 1.5px solid var(--bd);
  background: var(--card); color: var(--ink); min-width: 0; }
.sc-note { color: var(--mut); font-size: 12.5px; }
.sc-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.sc-tog { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--mut); cursor: pointer; }
.sc-card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 14px 15px; margin-top: 12px; min-width: 0; }
.sc-num { color: var(--pri); font-weight: 800; font-size: 13px; }
.sc-sec { color: var(--mut); font-size: 12px; margin-left: 6px; }
.sc-stem { background: var(--stem); border-left: 3px solid var(--pri); padding: 8px 11px; margin: 8px 0; font-size: 14px;
  white-space: pre-line; border-radius: 0 8px 8px 0; overflow-wrap: anywhere; }
.sc-q { font-weight: 700; margin-top: 4px; overflow-wrap: anywhere; }
.sc-tag { display: inline-block; font-size: 11px; font-weight: 800; padding: 1px 6px; border-radius: 4px; margin-right: 6px; vertical-align: 1px; }
.sc-ans { margin-top: 8px; overflow-wrap: anywhere; }
.sc-ans .sc-tag { background: var(--pri-soft); color: var(--pri); }
.sc-x { margin-top: 6px; color: var(--mut); font-size: 14px; overflow-wrap: anywhere; }
.sc-x .sc-tag { background: var(--warm-soft); color: var(--warm); }
.sc-src { margin-top: 8px; font-size: 12px; color: var(--mut); display: flex; flex-wrap: wrap; gap: 4px 10px; }
.sc-cover { margin-top: 8px; width: 100%; border: 1.5px dashed var(--bd); background: transparent; color: var(--mut);
  font: inherit; font-size: 13.5px; padding: 9px; border-radius: 10px; cursor: pointer; }
.sc-star { color: #c2410c; } .sc-warn { color: var(--ng); }
.sc-btn { border: 0; background: var(--pri); color: #fff; font: inherit; font-weight: 800; font-size: 15px;
  padding: 11px 16px; border-radius: 12px; cursor: pointer; }
.sc-btn.ghost { background: var(--soft); color: var(--ink); }
.sc-btn.ok { background: var(--ok); } .sc-btn.ng { background: var(--ng); }
.sc-btn:disabled { opacity: .45; cursor: default; }
.sc-btns { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.sc-prog { height: 6px; background: var(--soft); border-radius: 99px; overflow: hidden; margin-top: 12px; }
.sc-prog i { display: block; height: 100%; background: var(--pri); border-radius: 99px; transition: width .2s; }
.sc-ta { width: 100%; min-height: 84px; margin-top: 10px; font: inherit; font-size: 14.5px; padding: 10px 11px;
  border-radius: 10px; border: 1.5px solid var(--bd); background: var(--bg); color: var(--ink); resize: vertical; }
.sc-big { font-size: 40px; font-weight: 800; color: var(--pri); line-height: 1.1; }
.sc-mark { font-weight: 800; margin-left: 6px; } .sc-mark.o { color: var(--ok); } .sc-mark.x { color: var(--ng); }
.sc-list { margin-top: 6px; }
.sc-list button { display: block; width: 100%; text-align: left; border: 0; border-top: 1px solid var(--bd); background: transparent;
  color: var(--ink); font: inherit; font-size: 14px; padding: 9px 2px; cursor: pointer; overflow-wrap: anywhere; }
.sc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; }
.sc-top b { font-size: 15px; } .sc-quit { border: 0; background: var(--soft); color: var(--ink); font: inherit; font-weight: 700; font-size: 13px; padding: 7px 12px; border-radius: 999px; cursor: pointer; }
.sc-mine { margin-top: 8px; background: var(--soft); border-radius: 10px; padding: 8px 10px; font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-mine .sc-tag { background: var(--card); color: var(--mut); }
.sc-pick { display: grid; gap: 8px; margin-top: 12px; }
.sc-opt { text-align: left; border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; padding: 11px 13px; border-radius: 12px; cursor: pointer; }
.sc-opt b { display: block; font-size: 15px; } .sc-opt span { color: var(--mut); font-size: 13px; }
.sc-opt[aria-pressed="true"] { border-color: var(--pri); background: var(--pri-soft); }
.sc-react { display: flex; align-items: flex-end; gap: 8px; margin-top: 12px; animation: sc-pop .28s ease-out; }
.sc-react img { width: 92px; height: 120px; object-fit: contain; flex: 0 0 auto; filter: drop-shadow(0 4px 8px rgba(0,0,0,.25)); animation: sc-hop .6s ease-out; }
.sc-bub { background: var(--card); color: var(--ink); border: 2px solid var(--c); border-radius: 16px 16px 16px 4px; padding: 10px 13px; font-weight: 800; font-size: 15px;
  box-shadow: 0 4px 12px rgba(0,0,0,.12); margin-bottom: 18px; overflow-wrap: anywhere; flex: 1 1 auto; min-width: 0; }
@keyframes sc-pop { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes sc-hop { 0% { transform: translateY(12px) scale(.9); } 55% { transform: translateY(-10px) scale(1.04); } 100% { transform: none; } }
.sc-dim { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.45); display: grid; place-items: center; padding: 16px; }
.sc-dlg { background: var(--card); color: var(--ink); border-radius: 16px; padding: 18px 16px 14px; width: min(100%, 380px); }
.sc-dlg h3 { margin: 0 0 6px; font-size: 17px; } .sc-dlg .sc-btns { grid-template-columns: minmax(0, 1fr); }
.sc-hero { display: flex; align-items: center; gap: 12px; }
.sc-hero img { width: 84px; height: 110px; object-fit: contain; flex: 0 0 auto; }
.sc-save { margin-top: 14px; border: 1.5px dashed var(--bd); border-radius: 12px; padding: 11px 12px; }
.sc-rate { display: inline-block; font-size: 12px; font-weight: 800; color: var(--ng); background: color-mix(in srgb, var(--ng) 14%, transparent); padding: 2px 8px; border-radius: 99px; }
/* 객관식 보기 — 고른 것 파랑 · 정답 초록 · 내가 고른 오답 빨강 */
.sc-kind { display: inline-block; font-size: 10.5px; font-weight: 800; padding: 1px 6px; border-radius: 4px; margin-left: 6px; background: var(--soft); color: var(--mut); vertical-align: 1px; }
.sc-kind.ms { background: var(--warm-soft); color: var(--warm); }
.sc-opts { display: grid; gap: 6px; margin-top: 10px; }
.sc-o { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 6px; align-items: baseline; text-align: left; width: 100%;
  border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-size: 14.5px; line-height: 1.5; padding: 8px 10px; border-radius: 10px; min-width: 0; }
button.sc-o { cursor: pointer; } button.sc-o:disabled { cursor: default; opacity: 1; }
.sc-o .c { font-weight: 800; color: var(--mut); } .sc-o .tx { overflow-wrap: anywhere; min-width: 0; }
.sc-o .mk { font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; white-space: nowrap; align-self: center; }
.sc-o.sel { border-color: var(--pri); background: var(--pri-soft); } .sc-o.sel .c { color: var(--pri); }
.sc-o.ok { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 12%, var(--card)); } .sc-o.ok .c { color: var(--ok); } .sc-o.ok .mk { background: var(--ok); color: #fff; }
.sc-o.ng { border-color: var(--ng); background: color-mix(in srgb, var(--ng) 10%, var(--card)); } .sc-o.ng .c { color: var(--ng); } .sc-o.ng .mk { background: var(--ng); color: #fff; }
.sc-o.sel:not(.ok):not(.ng) .mk { background: var(--pri); color: #fff; }
`;

function Marked({ text }) {
  const parts = String(text).split(/(★|⚠)/u);
  return parts.map((p, i) => (p === "★" ? <span key={i} className="sc-star">★</span> : p === "⚠" ? <span key={i} className="sc-warn">⚠</span> : p));
}

function Src({ src }) {
  if (!src?.length) return null;
  return <div className="sc-src">📄 {src.map((s, i) => <span key={i}>{s.f} · {s.p}</span>)}</div>;
}

const KIND_T = { mc: "객관식", ms: "모두 고르기", short: "단답" };
function QHead({ it }) {
  return (
    <>
      <div>
        <span className="sc-num">{it.n}</span><span className="sc-sec">{it.sec}{it.from ? ` · ${it.from}번에서` : ""}</span>
        {it.t ? <span className={`sc-kind ${it.t}`}>{KIND_T[it.t]}</span> : null}
      </div>
      {it.stem ? <div className="sc-stem"><Marked text={it.stem} /></div> : null}
      <div className="sc-q"><Marked text={it.q} /></div>
    </>
  );
}

// 객관식 보기 — onPick 이 있으면 눌러서 고르기(시험), 없으면 보기만(공부하기 · 오답). reveal 이면 정답 초록 · 내가 고른 오답 빨강
function Choices({ it, chosen, onPick, reveal }) {
  const ans = new Set(answerSet(it));
  const sel = new Set(it.t === "ms" ? chosen || [] : chosen == null ? [] : [chosen]);
  return (
    <div className="sc-opts" role={onPick ? (it.t === "ms" ? "group" : "radiogroup") : undefined}>
      {it.o.map((o, i) => {
        const ok = reveal && ans.has(i), ng = reveal && sel.has(i) && !ans.has(i);
        const cls = `sc-o${sel.has(i) ? " sel" : ""}${ok ? " ok" : ""}${ng ? " ng" : ""}`;
        const mk = ok ? (sel.has(i) ? "정답 · 내 답" : "정답") : ng ? "내 답" : sel.has(i) ? "✓" : "";
        const body = <><span className="c">{CIRCLED[i]}</span><span className="tx"><Marked text={o} /></span>{mk ? <span className="mk">{mk}</span> : <span />}</>;
        return onPick
          ? <button key={i} type="button" className={cls} aria-pressed={sel.has(i)} disabled={reveal} onClick={() => onPick(i)}>{body}</button>
          : <div key={i} className={cls}>{body}</div>;
      })}
    </div>
  );
}

function AnswerBlock({ it, set }) {
  return (
    <>
      <div className="sc-ans"><span className="sc-tag">{set.ans}</span><Marked text={answerText(it)} /></div>
      {it.x ? <div className="sc-x"><span className="sc-tag">{set.x}</span><Marked text={it.x} /></div> : null}
      <Src src={it.src} />
    </>
  );
}

function StudyCard({ it, set, hide }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [hide]);
  const show = !hide || open;
  return (
    <div className="sc-card">
      <QHead it={it} />
      {isChoice(it) ? <Choices it={it} reveal={show} /> : null}
      {show ? <AnswerBlock it={it} set={set} /> : <button className="sc-cover" onClick={() => setOpen(true)}>정답 보기</button>}
    </div>
  );
}

// 정답 가리기(hide)는 위 고정 막대에 — 부모가 들고 있다
function Study({ list, set, hide }) {
  const nc = list.filter(isChoice).length;
  return (
    <>
      <div className="sc-row" style={{ marginTop: 10 }}>
        <span className="sc-note">{list.length}문항{nc ? ` · 객관식 ${nc} · 단답 ${list.length - nc}` : ""}</span>
      </div>
      {list.map((it) => <StudyCard key={it.n} it={it} set={set} hide={hide} />)}
    </>
  );
}


// ○ · × 를 누르면 그 문제 밑에 동물 한 마리가 한마디 — 「다음 문제」를 누를 때까지 그대로 있다
function PetSays({ r }) {
  if (!r) return null;
  return (
    <div className="sc-react" key={r.key} role="status" aria-live="polite" style={{ "--c": r.ok ? "var(--ok)" : "var(--ng)" }}>
      <img src={r.img} alt={r.name} />
      <div className="sc-bub">{r.text}</div>
    </div>
  );
}

function Dialog({ title, children }) {
  return <div className="sc-dim"><div className="sc-dlg" role="dialog" aria-modal="true"><h3>{title}</h3>{children}</div></div>;
}

// 시험 — 채점 방식(바로 · 다 풀고) 고르기 → 풀기 → (다 풀고면) 채점 → 결과. 나가거나 끝낼 때 오답 기록 여부를 묻는다.
// 객관식(mc · ms)은 고르면 자동 채점: 바로 채점이면 「정답 확인」을 누를 때, 다 풀고 채점이면 끝낼 때 한꺼번에 — 남은 서술/단답만 스스로 ○ · ×.
// 진행 중인 시험은 sessionStorage(<store>.quiz.<skey>)에 — 새로고침해도 이어서. 뒤로가기는 부모가 막고 askExit 로 「그만할까요?」를 띄운다.
const QKEY = (store, k) => `${store}.quiz.${k}`;
function loadQuiz(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch { return null; } }
const picked = (it, c) => (it.t === "ms" ? (c || []).length > 0 : c != null);

function Quiz({ list, set, title, onRunning, onSaved, skey, askExit, onStart, onLeave, store, wkey }) {
  const qk = skey ? QKEY(store, skey) : "";
  const s0 = useMemo(() => (qk ? loadQuiz(qk) : null), [qk]);
  const [phase, setPhase] = useState(s0?.phase || "setup"); // setup · solve · grade · result
  const [grading, setGrading] = useState(s0?.grading || "now"); // now 바로 채점 · later 다 풀고 채점
  const [order, setOrder] = useState(s0?.order || null); // 틀린 것만 다시 — 문항 번호들
  const [idx, setIdx] = useState(s0?.idx || 0);
  const [typed, setTyped] = useState(s0?.typed || {});
  const [chosen, setChosen] = useState(s0?.chosen || {}); // 객관식에서 고른 것 — mc: 번호 · ms: 번호 배열
  const [shown, setShown] = useState(!!s0?.shown);
  const [marks, setMarks] = useState(s0?.marks || {});
  const [react, setReact] = useState(null); // 방금 표시한 ○ · × 의 동물 리액션 — 다음 문제로 넘어갈 때까지
  const [ask, setAsk] = useState(null); // null · "exit"
  const [saved, setSaved] = useState(s0?.saved || null); // null · "yes" · "no" — 이번 판을 기록했는지
  useEffect(() => {
    if (!qk) return;
    try {
      if (phase === "setup") sessionStorage.removeItem(qk);
      else sessionStorage.setItem(qk, JSON.stringify({ phase, grading, order, idx, typed, chosen, shown, marks, saved }));
    } catch { /* 저장 못 해도 진행 */ }
  }, [qk, phase, grading, order, idx, typed, chosen, shown, marks, saved]);
  useEffect(() => { if (askExit && phase !== "setup") setAsk("exit"); }, [askExit]); // eslint-disable-line react-hooks/exhaustive-deps

  const seq = order ? list.filter((x) => order.includes(x.n)) : list;
  const gseq = seq.filter((x) => !isChoice(x)); // 다 풀고 채점 — 스스로 채점할 것(서술/단답)만
  const cur = phase === "grade" ? gseq : seq;
  const it = cur[idx];
  const running = phase !== "setup";
  useEffect(() => { onRunning?.(running); }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onRunning?.(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!running) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [running]);

  const graded = Object.keys(marks).length;
  const begin = (only) => {
    if (phase === "setup") onStart?.();
    setOrder(only || null); setIdx(0); setTyped({}); setChosen({}); setShown(false); setMarks({}); setSaved(null); setReact(null); setPhase("solve");
    window.scrollTo({ top: 0 });
  };
  const leave = () => { setAsk(null); setPhase("setup"); setOrder(null); setMarks({}); setTyped({}); setChosen({}); setSaved(null); onLeave?.(); };
  const record = () => {
    const st = addResults(loadWrong(wkey), set.k, marks);
    saveWrong(st, wkey); onSaved?.(st); setSaved("yes");
  };
  // 다 풀고 채점 — 끝낼 때 객관식은 한꺼번에 자동 채점(안 고른 것은 틀림), 서술/단답이 있으면 스스로 채점하러
  const finishSolve = () => {
    const auto = {};
    for (const x of seq) if (isChoice(x)) auto[x.n] = checkChoice(x, chosen[x.n]) ? "o" : "x";
    setMarks((m) => ({ ...m, ...auto }));
    setIdx(0);
    setPhase(gseq.length ? "grade" : "result");
  };
  const next = (lastPhase) => {
    setShown(false); setReact(null);
    if (idx + 1 < cur.length) setIdx(idx + 1);
    else if (lastPhase === "solve" && grading === "later") finishSolve();
    else setPhase("result");
    window.scrollTo({ top: 0 });
  };
  const mark = (v) => {
    setMarks((m) => ({ ...m, [it.n]: v }));
    setReact({ ...reaction(v === "o"), key: Date.now() });
  };
  const pickOpt = (i) => setChosen((c) => {
    if (it.t === "mc") return { ...c, [it.n]: i };
    const on = new Set(c[it.n] || []);
    if (on.has(i)) on.delete(i); else on.add(i);
    return { ...c, [it.n]: [...on].sort((p, q) => p - q) };
  });
  const checkNow = () => { // 바로 채점 — 객관식 정답 확인
    const ok = checkChoice(it, chosen[it.n]);
    setMarks((m) => ({ ...m, [it.n]: ok ? "o" : "x" }));
    setReact({ ...reaction(ok), key: Date.now() });
    setShown(true);
  };
  const last = idx + 1 >= cur.length;
  const quit = () => (phase === "result" && saved ? leave() : setAsk("exit"));
  const hasChoice = list.some(isChoice);

  if (!list.length) return <div className="sc-card sc-note">문항이 없습니다.</div>;

  if (phase === "setup") {
    const nc = list.filter(isChoice).length;
    return (
      <div className="sc-card">
        <div style={{ fontWeight: 800, fontSize: 17 }}>{title} · {list.length}문항</div>
        {nc ? <div className="sc-note">객관식 {nc} · 단답 {list.length - nc}</div> : null}
        <div className="sc-note" style={{ marginTop: 2 }}>
          {hasChoice
            ? "채점 방식을 고르고 시작하세요. 객관식은 고르면 자동 채점, 단답은 정답과 내 답을 비교해 맞았는지 스스로 표시합니다."
            : "채점 방식을 고르고 시작하세요. 정답과 내 답을 비교해 맞았는지 스스로 표시합니다."}
        </div>
        <div className="sc-pick">
          <button className="sc-opt" aria-pressed={grading === "now"} onClick={() => setGrading("now")}>
            <b>⚡ 바로 채점</b><span>{hasChoice ? "한 문제 풀 때마다 정답 확인 — 객관식은 자동, 단답은 ○ · ×" : "한 문제 풀 때마다 정답을 보고 ○ · ×"}</span>
          </button>
          <button className="sc-opt" aria-pressed={grading === "later"} onClick={() => setGrading("later")}>
            <b>📝 다 풀고 채점</b><span>{hasChoice ? "정답은 가린 채 끝까지 풀고, 마지막에 객관식은 자동 채점 · 단답만 한꺼번에 ○ · ×" : "정답은 가린 채 끝까지 풀고, 마지막에 한꺼번에 채점"}</span>
          </button>
        </div>
        <div className="sc-btns" style={{ "--n": 1 }}><button className="sc-btn" onClick={() => begin(null)}>시작</button></div>
      </div>
    );
  }

  const exitDlg = ask === "exit" ? (
    graded && saved !== "yes" ? (
      <Dialog title="시험을 그만할까요?">
        <div className="sc-note">지금까지 채점한 {graded}문항(틀림 {Object.values(marks).filter((v) => v === "x").length})을 오답 기록에 남길까요? 기록하면 「오답보기」에서 오답률 순으로 다시 시험 볼 수 있어요.</div>
        <div className="sc-btns">
          <button className="sc-btn" onClick={() => { record(); leave(); }}>기록하고 나가기</button>
          <button className="sc-btn ghost" onClick={leave}>기록 없이 나가기</button>
          <button className="sc-btn ghost" onClick={() => setAsk(null)}>계속 풀기</button>
        </div>
      </Dialog>
    ) : (
      <Dialog title="시험을 그만할까요?">
        <div className="sc-note">{phase === "solve" && grading === "later" ? "아직 채점 전이라 기록할 오답이 없어요. 푼 답은 사라집니다." : "나가면 이번 판은 끝납니다."}</div>
        <div className="sc-btns">
          <button className="sc-btn" onClick={leave}>나가기</button>
          <button className="sc-btn ghost" onClick={() => setAsk(null)}>계속 풀기</button>
        </div>
      </Dialog>
    )
  ) : null;

  const top = (
    <div className="sc-top">
      <b>{title}{order ? " · 틀린 것 다시" : ""}</b>
      <button className="sc-quit" onClick={quit}>{phase === "result" ? "나가기" : "그만하기"}</button>
    </div>
  );

  if (phase === "result") {
    const s = score(marks);
    const wrong = seq.filter((x) => marks[x.n] === "x");
    const hero = reaction(s.pct >= 60);
    return (
      <>
        {top}
        <div className="sc-card">
          <div className="sc-hero">
            <img src={hero.img} alt={hero.name} />
            <div>
              <div className="sc-note">결과</div>
              <div className="sc-big">{s.ok} / {seq.length}</div>
              <div className="sc-note">정답률 {s.pct}% · 틀림 {wrong.length}</div>
            </div>
          </div>
          <div className="sc-save">
            {saved === "yes" ? <div className="sc-note">✅ 오답 기록에 남겼어요. 「오답보기」 탭에서 확인할 수 있어요.</div>
              : saved === "no" ? <div className="sc-note">이번 판은 기록하지 않았어요.</div>
              : (
                <>
                  <div style={{ fontWeight: 800 }}>이번 결과를 오답 기록에 남길까요?</div>
                  <div className="sc-note">남기면 문항별 오답률이 쌓여서, 많이 틀린 순으로 다시 시험 볼 수 있어요.</div>
                  <div className="sc-btns">
                    <button className="sc-btn" onClick={record}>기록하기</button>
                    <button className="sc-btn ghost" onClick={() => setSaved("no")}>안 남기기</button>
                  </div>
                </>
              )}
          </div>
          <div className="sc-btns">
            <button className="sc-btn" disabled={!wrong.length} onClick={() => begin(wrong.map((x) => x.n))}>틀린 것만 다시</button>
            <button className="sc-btn ghost" onClick={() => begin(null)}>처음부터</button>
          </div>
          {wrong.length ? (
            <>
              <div style={{ fontWeight: 800, marginTop: 16 }}>틀린 문제</div>
              <div className="sc-list">{wrong.map((x) => <WrongRow key={x.n} it={x} set={set} mine={isChoice(x) ? chosenText(x, chosen[x.n]) : typed[x.n]} chosen={chosen[x.n]} />)}</div>
            </>
          ) : null}
        </div>
        {exitDlg}
      </>
    );
  }

  const isGrade = phase === "grade";
  const choice = isChoice(it);
  const checked = choice && shown; // 바로 채점에서 「정답 확인」을 누른 객관식
  const showAns = isGrade || shown;
  const ok = Object.values(marks).filter((v) => v === "o").length, ng = Object.values(marks).filter((v) => v === "x").length;
  return (
    <>
      {top}
      <div className="sc-row" style={{ marginTop: 8 }}>
        <span className="sc-note">{isGrade ? `단답 채점 ` : ""}{idx + 1} / {cur.length}</span>
        <span className="sc-note">{grading === "later" && !isGrade ? "다 풀고 채점" : `맞음 ${ok} · 틀림 ${ng}`}</span>
      </div>
      <div className="sc-prog"><i style={{ width: `${(idx / cur.length) * 100}%`, background: isGrade ? "var(--ok)" : undefined }} /></div>
      {isGrade && idx === 0 && seq.length > gseq.length ? <div className="sc-note" style={{ marginTop: 8 }}>객관식 {seq.length - gseq.length}문항은 자동으로 채점했어요. 단답 {gseq.length}문항만 정답과 비교해 ○ · × 를 골라 주세요.</div> : null}
      <div className="sc-card">
        <QHead it={it} />
        {choice ? (
          <>
            {it.t === "ms" && !checked ? <div className="sc-note" style={{ marginTop: 6 }}>해당하는 것을 모두 고르세요 — 빠짐없이, 더하지 않고 골라야 정답</div> : null}
            <Choices it={it} chosen={chosen[it.n]} onPick={checked ? null : pickOpt} reveal={checked} />
            {checked ? (
              <>
                <AnswerBlock it={it} set={set} />
                <PetSays r={react} />
                <div className="sc-btns" style={{ "--n": 1 }}><button className="sc-btn" onClick={() => next(phase)}>{last ? "결과 보기" : "다음 문제 →"}</button></div>
              </>
            ) : grading === "now" ? (
              <div className="sc-btns">
                <button className="sc-btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>이전</button>
                <button className="sc-btn" disabled={!picked(it, chosen[it.n])} onClick={checkNow}>정답 확인</button>
              </div>
            ) : (
              <div className="sc-btns">
                <button className="sc-btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>이전</button>
                <button className="sc-btn" onClick={() => next("solve")}>{idx + 1 < seq.length ? "다음" : "다 풀었어요 · 채점하기"}</button>
              </div>
            )}
          </>
        ) : (
          <>
            {isGrade
              ? <div className="sc-mine"><span className="sc-tag">내 답</span>{typed[it.n]?.trim() || "(비워 둠)"}</div>
              : <textarea className="sc-ta" placeholder="답을 적어 보세요 (안 적어도 됩니다)" value={typed[it.n] || ""}
                  onChange={(e) => setTyped((t) => ({ ...t, [it.n]: e.target.value }))} />}
            {showAns ? (
              <>
                <AnswerBlock it={it} set={set} />
                {react ? (
                  <>
                    <PetSays r={react} />
                    <div className="sc-btns">
                      <button className="sc-btn ghost" onClick={() => setReact(null)}>표시 바꾸기</button>
                      <button className="sc-btn" onClick={() => next(phase)}>{last ? "결과 보기" : "다음 문제 →"}</button>
                    </div>
                  </>
                ) : (
                  <div className="sc-btns">
                    <button className="sc-btn ok" onClick={() => mark("o")}>○ 맞음</button>
                    <button className="sc-btn ng" onClick={() => mark("x")}>× 틀림</button>
                  </div>
                )}
              </>
            ) : grading === "now" ? (
              <div className="sc-btns">
                <button className="sc-btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>이전</button>
                <button className="sc-btn" onClick={() => setShown(true)}>정답 보기</button>
              </div>
            ) : (
              <div className="sc-btns">
                <button className="sc-btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>이전</button>
                <button className="sc-btn" onClick={() => next("solve")}>{idx + 1 < seq.length ? "다음" : "다 풀었어요 · 채점하기"}</button>
              </div>
            )}
          </>
        )}
      </div>
      {exitDlg}
    </>
  );
}

function WrongRow({ it, set, mine, chosen }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)}>
      <span className="sc-num">{it.n}</span> <Marked text={it.q} />
      {open ? (
        <div style={{ marginTop: 4 }}>
          {isChoice(it) ? <Choices it={it} chosen={chosen} reveal /> : null}
          {mine?.trim() ? <div className="sc-mine"><span className="sc-tag">내 답</span>{mine}</div> : null}
          <AnswerBlock it={it} set={set} />
        </div>
      ) : null}
    </button>
  );
}

// 오답보기 — 기록된 오답을 오답률 높은 순으로. 위에서부터 N개로 시험 보기 · 기록 지우기
function Wrongs({ data, set, wrong, setWrong, wq, setWq, quizProps }) {
  const items = data.items, kind = set.k;
  const rank = useMemo(() => wrongRank(wrong, kind, items), [wrong, kind, items]);
  const [cnt, setCnt] = useState(20);
  const [sure, setSure] = useState(false);
  useEffect(() => { setSure(false); }, [kind]);
  // 시험 문항은 시작할 때의 오답률 순서로 고정(시험 중에 기록이 바뀌어도 흔들리지 않게)
  const quiz = useMemo(() => (wq ? rank.slice(0, wq).map((x) => x.it) : null), [wq, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  if (quiz && quiz.length) {
    return (
      <>
        <div className="sc-btns" style={{ "--n": 1, marginTop: 10 }}>
          <button className="sc-btn ghost" onClick={() => setWq(0)}>← 오답 목록으로</button>
        </div>
        <Quiz list={quiz} set={set} title={`오답 상위 ${quiz.length}`} skey={`wrong|${kind}|${wq}`} {...quizProps} />
      </>
    );
  }
  if (!rank.length) {
    return (
      <div className="sc-card">
        <div style={{ fontWeight: 800 }}>아직 기록된 오답이 없어요</div>
        <div className="sc-note" style={{ marginTop: 4 }}>「시험 보기」에서 풀고 나서(끝낼 때나 그만할 때) 「기록」을 고르면, 여기 오답률 높은 순으로 모입니다. 기록은 이 기기에만 저장돼요.</div>
      </div>
    );
  }
  const opts = [10, 20, 40].filter((c) => c < rank.length).concat([rank.length]);
  const n = Math.min(cnt, rank.length);
  return (
    <>
      <div className="sc-card">
        <div style={{ fontWeight: 800 }}>틀린 적 있는 문항 {rank.length}개</div>
        <div className="sc-note">오답률 = 틀린 횟수 ÷ 푼 횟수. 높은 순으로 위에서부터 골라 시험을 만듭니다.</div>
        <div className="sc-chips" style={{ marginTop: 10 }}>
          {opts.map((c) => <button key={c} className="sc-chip sm" aria-pressed={n === c} onClick={() => setCnt(c)}>{c === rank.length ? `전체 ${c}` : `상위 ${c}`}</button>)}
        </div>
        <div className="sc-btns">
          <button className="sc-btn" onClick={() => setWq(n)}>오답률 순 {n}문항 시험 보기</button>
          {sure
            ? <button className="sc-btn ng" onClick={() => { const st = clearWrong(wrong, kind); saveWrong(st, quizProps.wkey); setWrong(st); setSure(false); }}>정말 지울까요? (한 번 더)</button>
            : <button className="sc-btn ghost" onClick={() => setSure(true)}>이 세트 기록 지우기</button>}
        </div>
      </div>
      {rank.map((x) => (
        <div key={x.it.n}>
          <div style={{ marginTop: 14, marginBottom: -6 }}><span className="sc-rate">오답률 {Math.round(x.rate * 100)}% · {x.t}번 중 {x.w}번 틀림</span></div>
          <StudyCard it={x.it} set={set} hide />
        </div>
      ))}
    </>
  );
}

// 주소 ⇄ 화면 상태. 기본값은 주소에서 뺀다 — /seirocco/silcheonlon?t=study&k=content&cf=w57&c=w57-12
const navZero = (cfg) => ({ t: "study", k: cfg.sets[0].k, m: "all", r: 1, f: "", s: 0, v: "all", cf: "", c: "", wq: 0, es: 0 });
const STUDY_ONLY = ["content", "essay"]; // 공부하기에만 있는 아래 탭
function readNav(cfg) {
  const NAV0 = navZero(cfg);
  const q = new URLSearchParams(location.search), n = { ...NAV0 };
  for (const key of Object.keys(NAV0)) if (q.has(key)) n[key] = typeof NAV0[key] === "number" ? Number(q.get(key)) || 0 : q.get(key);
  if (!["study", "exam", "wrong"].includes(n.t)) n.t = "study";
  if (![...cfg.sets.map((x) => x.k), ...STUDY_ONLY].includes(n.k) || (STUDY_ONLY.includes(n.k) && n.t !== "study")) n.k = NAV0.k;
  if (!["all", "file"].includes(n.v)) n.v = "all";
  if (!modesFor(cfg).some((m) => m.id === n.m) || (n.t === "study" && n.m === "rand")) n.m = "all";
  if (n.m === "rand" && !n.s) n.s = (Date.now() % 100000) + 1;
  n.r = n.r || 1;
  return n;
}
function navURL(n, cfg) {
  const NAV0 = navZero(cfg), q = new URLSearchParams();
  for (const [key, v] of Object.entries(n)) if (v !== NAV0[key] && v !== "" && v !== 0) q.set(key, String(v));
  const qs = q.toString();
  return location.pathname + (qs ? `?${qs}` : "");
}

export default function Silcheon({ theme = "light", subject = "silcheonlon" }) {
  const cfg = SUBJECTS[subject] || SUBJECTS.silcheonlon;
  const wkey = wrongKey(cfg.store), hkey = `${cfg.store}.hide`;
  const [data, setData] = useState(null);
  const [nav, setNav] = useState(() => readNav(cfg));
  const [running, setRunning] = useState(false);
  const [askExit, setAskExit] = useState(0);
  const [wrong, setWrong] = useState(() => loadWrong(wkey));
  const [hide, setHide] = useState(() => { try { return localStorage.getItem(hkey) === "1"; } catch { return false; } });
  const toggleHide = (v) => { setHide(v); try { localStorage.setItem(hkey, v ? "1" : "0"); } catch { /* 무시 */ } };
  const runRef = useRef(false), navRef = useRef(nav), skipPop = useRef(false);
  runRef.current = running; navRef.current = nav;
  const { t: tab, k: kind, m: mode, r: round, s: seed } = nav;

  useEffect(() => {
    document.title = `${cfg.title} 예상문제`;
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    cfg.load().then(setData);
    try { history.scrollRestoration = "manual"; } catch { /* 옛 브라우저 */ }
    history.replaceState({ ...(history.state || {}), nav: readNav(cfg) }, "", navURL(readNav(cfg), cfg));
    return () => meta.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 화면 이동: 지금 자리(스크롤)를 현재 기록에 남기고 새 기록을 쌓는다
  const go = (patch, { push = true, keep = false } = {}) => {
    const next = { ...navRef.current, ...patch };
    if (patch.t && patch.t !== "study" && STUDY_ONLY.includes(next.k)) next.k = cfg.sets[0].k;
    if (next.t === "study" && next.m === "rand") next.m = "all";
    if (next.m === "rand" && !next.s) next.s = (Date.now() % 100000) + 1;
    if (!("c" in patch)) next.c = "";
    if (!("wq" in patch) && (patch.t || patch.k)) next.wq = 0;
    if (push) {
      history.replaceState({ ...(history.state || {}), y: scrollY }, "", location.href);
      history.pushState({ nav: next, y: 0 }, "", navURL(next, cfg));
    } else history.replaceState({ ...(history.state || {}), nav: next }, "", navURL(next, cfg));
    setNav(next);
    if (push && !keep && !next.c) requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };

  // 뒤로 · 앞으로: 그 기록의 화면과 스크롤로. 시험 중이면 나가지 않고 「그만할까요?」
  useEffect(() => {
    const onPop = (e) => {
      if (skipPop.current) { skipPop.current = false; return; }
      if (runRef.current) {
        history.pushState({ nav: navRef.current, quiz: true }, "", navURL(navRef.current, cfg));
        setAskExit((n) => n + 1);
        return;
      }
      const n = e.state?.nav || readNav(cfg);
      setNav(n);
      const y = e.state?.y || 0;
      setTimeout(() => { if (y || !n.c) window.scrollTo({ top: y }); else document.getElementById(`ct-${n.c}`)?.scrollIntoView({ block: "start" }); }, 60);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 새로고침해도 보던 자리 — 스크롤 위치를 현재 기록에 계속 적어 둔다
  useEffect(() => {
    let tm = 0;
    const onScroll = () => { clearTimeout(tm); tm = setTimeout(() => { try { history.replaceState({ ...(history.state || {}), y: scrollY }, "", location.href); } catch { /* 무시 */ } }, 150); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); clearTimeout(tm); };
  }, []);
  const restored = useRef(false);
  useEffect(() => {
    if (!data || restored.current) return;
    restored.current = true;
    const y = history.state?.y || 0, c = navRef.current.c;
    setTimeout(() => { if (y) window.scrollTo({ top: y }); else if (c) document.getElementById(`ct-${c}`)?.scrollIntoView({ block: "start" }); }, 80);
  }, [data]);

  // 시험 시작 = 기록 하나(뒤로가기를 붙잡을 자리), 나가기 = 그 기록을 걷어 낸다
  const quizProps = {
    onRunning: setRunning, onSaved: setWrong, askExit, store: cfg.store, wkey,
    onStart: () => { history.replaceState({ ...(history.state || {}), y: scrollY }, "", location.href); history.pushState({ nav: navRef.current, quiz: true }, "", navURL(navRef.current, cfg)); },
    onLeave: () => { if (history.state?.quiz) { skipPop.current = true; history.back(); } },
  };

  const chapter = cfg.unit === "chapter";
  const keyOfFile = (f) => (data ? data.content.keys[data.content.files.indexOf(f)] : "");
  const fileOfKey = (k) => (data ? data.content.files[data.content.keys.indexOf(k)] || "" : "");
  const isContent = tab === "study" && kind === "content";
  const isEssay = tab === "study" && kind === "essay" && !!data?.essay;
  const cfile = (data && fileOfKey(nav.cf)) || data?.content.files[0] || "";
  const setCfg = cfg.sets.find((x) => x.k === kind) || cfg.sets[0];
  const set = data?.[isContent || isEssay ? cfg.sets[0].k : setCfg.k];
  const groups = useMemo(() => (set ? fileGroups(set.items, chapter ? data.content.files : undefined) : []), [set]); // eslint-disable-line react-hooks/exhaustive-deps
  const file = (data && fileOfKey(nav.f) && groups.some((g) => g.f === fileOfKey(nav.f)) ? fileOfKey(nav.f) : groups[0]?.f) || "";
  const modes = modesFor({ ...cfg, total: set?.items.length || 200 }).filter((m) => tab !== "study" || m.id !== "rand");
  const list = useMemo(() => (set ? pick(set.items, { mode, round, file, seed, n: cfg.randN }) : []), [set, mode, round, file, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const quizKey = [kind, mode, round, file, seed].join("|");
  const chapNo = (f) => (data ? data.content.files.indexOf(f) + 1 : 0);
  const groupLabel = (g) => (chapter ? `${chapNo(g.f)}. ${g.label}` : g.label);
  const titleOf = () => {
    const k = setCfg.name.replace(/^\S+\s(?=이야기치료)/u, "");
    if (mode === "round") return `${k} · ${set?.rounds[round - 1] ? setCfg.roundTitle(set.rounds[round - 1]) : ""}`;
    if (mode === "rand") return `${k} · 랜덤 ${Math.min(cfg.randN, set?.items.length || cfg.randN)}`;
    if (mode === "file") return `${k} · ${groups.find((g) => g.f === file)?.label || (chapter ? "대제목별" : "파일별")}`;
    return `${k} · 전체 ${set?.items.length || ""}`;
  };
  const wrongCount = (k) => Object.entries(wrong).filter(([key, v]) => key.startsWith(k + ":") && v.w > 0).length;
  const total = (k) => data?.[k]?.items.length || "";
  const nTabs = cfg.sets.length + (tab === "study" ? (data?.content ? 1 : 0) + (data?.essay ? 1 : 0) : 0);

  return (
    <div className={`sc-root sc-${theme === "dark" ? "dark" : "light"}`}>
      <style>{CSS + CONTENT_CSS + ESSAY_CSS}</style>
      <ToTop />
      <div className="sc-wrap">
        <div className="sc-head">
          <h1>
            {cfg.title}
            <span className="sc-subj">
              {SUBJECT_SLUGS.filter((x) => x !== cfg.slug).map((x) => (
                <a key={x} href={`/seirocco/${x}`} title={`${SUBJECTS[x].title} 예상문제로`} aria-label={`${SUBJECTS[x].title}로 가기`}>{SUBJECTS[x].mark}</a>
              ))}
            </span>
          </h1>
          <p>{cfg.sub(data)}</p>
          <span className="sc-ver" title="배포 버전 — 머지가 반영됐는지 볼 때">{BUILD}</span>
        </div>
        {running ? null : (
          <div className="sc-bar">
            <div className="sc-seg" style={{ "--n": 3 }}>
              <button aria-pressed={tab === "study"} onClick={() => go({ t: "study" })}>📖 공부하기</button>
              <button aria-pressed={tab === "exam"} onClick={() => go({ t: "exam" })}>✏️ 시험 보기</button>
              <button aria-pressed={tab === "wrong"} onClick={() => go({ t: "wrong" })}>🗂 오답보기</button>
            </div>
            <div className="sc-seg sub" style={{ "--n": nTabs }}>
              {cfg.sets.map((x) => (
                <button key={x.k} aria-pressed={kind === x.k} onClick={() => go({ k: x.k, ...(x.resetR && mode === "round" ? { r: 1 } : {}) })}>
                  {x.name}<small>{total(x.k)}문항{tab === "wrong" ? ` · 오답 ${wrongCount(x.k)}` : ""}</small>
                </button>
              ))}
              {tab === "study" && data?.content ? <button aria-pressed={kind === "content"} onClick={() => go({ k: "content" })}>🧩 콘텐츠<small>카드 {data.content.cards.length}</small></button> : null}
              {tab === "study" && data?.essay ? <button aria-pressed={kind === "essay"} onClick={() => go({ k: "essay" })}>✍️ 약술<small>{data.essay.items.length}문</small></button> : null}
            </div>
            {isContent ? (
              <div className="sc-seg sub" style={{ "--n": 2 }}>
                <button aria-pressed={nav.v === "all"} onClick={() => go({ v: "all" })}>📚 한 번에 보기</button>
                <button aria-pressed={nav.v === "file"} onClick={() => go({ v: "file" })}>📂 {chapter ? "대제목별로 보기" : "파일별로 보기"}</button>
              </div>
            ) : null}
            {isContent && data && nav.v === "file" ? (
              <select className="sc-sel" value={cfile} onChange={(e) => go({ cf: keyOfFile(e.target.value) })}>
                {data.content.files.map((f, i) => <option key={f} value={f}>{chapter ? `${i + 1}. ${f}` : labelOf(f)} ({data.content.cards.filter((c) => c.f === f).length})</option>)}
              </select>
            ) : null}
            {tab === "wrong" || isContent || isEssay ? null : (
              <>
                <div className="sc-chips">
                  {tab === "study" ? (
                    <label className="sc-hide" title="정답 가리기 — 카드마다 눌러서 보기">
                      <input type="checkbox" checked={hide} onChange={(e) => toggleHide(e.target.checked)} />hide
                    </label>
                  ) : null}
                  {modes.map((m) => <button key={m.id} className="sc-chip" aria-pressed={mode === m.id} onClick={() => go({ m: m.id })}>{setCfg.modeLabel ? setCfg.modeLabel(m, total(kind)) : m.label}</button>)}
                </div>
                {mode === "round" && set ? (
                  <div className="sc-chips">
                    {set.rounds.map((r) => (
                      <button key={r.r} className="sc-chip sm" aria-pressed={round === r.r} onClick={() => go({ r: r.r })}>{setCfg.chip(r)}</button>
                    ))}
                  </div>
                ) : null}
                {mode === "round" && set && setCfg.desc ? <div className="sc-note">{set.rounds[round - 1]?.d}</div> : null}
                {mode === "file" ? (
                  <select className="sc-sel" value={file} onChange={(e) => go({ f: keyOfFile(e.target.value) })}>
                    {groups.map((g) => <option key={g.f} value={g.f}>{groupLabel(g)} ({g.ns.length})</option>)}
                  </select>
                ) : null}
                {mode === "rand" ? (
                  <div className="sc-row">
                    <span className="sc-note">{total(kind)}문항 중 {Math.min(cfg.randN, total(kind) || cfg.randN)}개를 무작위로</span>
                    <button className="sc-chip sm" onClick={() => go({ s: (seed * 7919 + 13) % 100000 + 1 })}>🔀 새로 뽑기</button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        )}
        {!set ? <div className="sc-card sc-note">불러오는 중…</div>
          : isContent ? <SilcheonContent data={data.content} file={cfile} view={nav.v} unit={cfg.unit} art={data.art} nav={{
              go: (card) => go({ cf: keyOfFile(card.f), c: card.id ?? card.id }),
              open: (f) => go({ cf: keyOfFile(f), v: "file" }),
              mark: () => go({}, { keep: true }),
            }} />
          : isEssay ? <Essay data={data.essay} section={nav.es} onSection={(i, keep) => go({ es: i }, { keep })} hide={hide} setHide={toggleHide} />
          : tab === "study" ? <Study list={list} set={setCfg} hide={hide} />
          : tab === "exam" ? <Quiz key={quizKey} list={list} set={setCfg} title={titleOf()} skey={`exam|${quizKey}`} {...quizProps} />
          : <Wrongs data={set} set={setCfg} wrong={wrong} setWrong={setWrong} wq={nav.wq} setWq={(n) => go({ wq: n })} quizProps={quizProps} />}
      </div>
    </div>
  );
}
