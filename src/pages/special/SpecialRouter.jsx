// ashrain.out — 공부하기 › 시험 보기 › 스페셜 › 시험 하나 (#/special/<id>/*) — 기능 화면(FeatureBar)
//   #/special/<id>          첫 화면 — 소개 · 진도 · 한 문제씩(이어서) · 시험지 보기 · 장별 번호판 · 제출
//   #/special/<id>/q/<i>    한 문제씩 — 시험지에서 제시문과 그 문항만 잘라 크게 · 기호 고르기 + 고른 까닭(쓰는 문항은 답 쓰기)
//   #/special/<id>/paper    시험지 그대로 보기(쪽 그림 · PDF)
//   #/special/<id>/done     제출 — 안 쓴 문항 · 제출하기(test_runs 한 줄, 못 넣으면 이 기기에) · 제출 기록
// 설문이라 채점 · 정답 표시가 없다. 답은 이 기기 · 계정에 바로바로 저장되고, 제출하면 선생님(강사도구)이 문항 번호로 맞춰 본다.
// 데이터 · 진도 · 제출 줄은 lib/special.js. 문항 자르기는 학교별 모의고사(ItemCrop)와 같은 방식 — 쪽 그림에서 비율 상자만.
import { useEffect, useMemo, useRef, useState } from "react";
import FeatureBar, { FbAct } from "../../components/FeatureBar";
import { supabase } from "../../supabaseClient";
import { saveRunLocal } from "../../lib/exam";
import {
  loadSpecialExam, parseSpecialHash, specialFileUrl, shortSub, itemOf, sectionOf, isWrite, isDone, countDone, nextTodo, sectionStats,
  setAnswer, addStay, readProgress, saveProgress, surveyRow, mergeRegions, hasWhy, optLayout, WHY_MAX, TEXT_MAX,
} from "../../lib/special";
import "../solve/solve.css";
import "../sets/sets.css";
import "./special.css";

export default function SpecialRouter({ hash, theme }) {
  const r = parseSpecialHash(hash);
  if (!r.id) { location.replace("#/study/exam"); return null; }
  return <SpecialScreen key={r.id} r={r} theme={theme} />;
}

/** 로그인한 계정 id — undefined 확인 중 | "" 없음 | id */
function useUid() {
  const [uid, setUid] = useState(undefined);
  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) setUid(data?.session?.user?.id || ""); })
      .catch(() => { if (alive) setUid(""); });
    return () => { alive = false; };
  }, []);
  return uid;
}

function useSpecialExam(id) {
  const [st, setSt] = useState({ exam: null, err: null });
  useEffect(() => {
    let alive = true;
    loadSpecialExam(id).then((exam) => { if (alive) setSt({ exam, err: null }); })
      .catch((e) => { if (alive) setSt({ exam: null, err: e?.message || String(e) }); });
    return () => { alive = false; };
  }, [id]);
  return st;
}

function useSay() {
  const [msg, setMsg] = useState(null);
  const say = useMemo(() => {
    let t = 0;
    return (m) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), 2800); };
  }, []);
  return [msg, say];
}

function SpecialScreen({ r, theme }) {
  const { exam, err } = useSpecialExam(r.id);
  const uid = useUid();
  const [msg, say] = useSay();
  const [pg, setPg] = useState(null);                 // 진도 { answers, started, submitted } — 계정 확인 뒤 읽는다
  const [stimOpen, setStimOpen] = useState(true);      // 한 문제씩: 제시문 펼침(문항을 넘겨도 그대로)
  useEffect(() => { if (uid !== undefined) setPg(readProgress(r.id, uid)); }, [r.id, uid]);
  const update = (fn) => setPg((prev) => {
    if (!prev) return prev;
    const next = fn(prev);
    saveProgress(r.id, uid, next);
    return next;
  });

  const home = `#/special/${r.id}`;
  const back = r.view === "home" ? "#/study/exam" : home;
  const fall = <div className="cs-wrap sv-muted">불러오는 중…</div>;
  let body;
  if (err) body = <div className="cs-wrap"><div className="sv-empty">시험을 불러오지 못했어요.<br />{err}</div></div>;
  else if (!exam || !pg) body = fall;
  else if (r.view === "q") body = <SpItem exam={exam} i={r.i} pg={pg} update={update} stimOpen={stimOpen} setStimOpen={setStimOpen} />;
  else if (r.view === "paper") body = <SpPaper exam={exam} />;
  else if (r.view === "done") body = <SpDone exam={exam} pg={pg} update={update} uid={uid} say={say} />;
  else body = <SpHome exam={exam} pg={pg} />;
  const it = exam && r.view === "q" ? itemOf(exam, r.i) : null;
  const sub = r.view === "q" ? it?.label || "" : r.view === "paper" ? "시험지" : r.view === "done" ? "제출" : exam ? shortSub(exam) : "";
  const actions = exam && r.view === "q" ? <FbAct onClick={() => (location.hash = `${home}/done`)}>📮 제출</FbAct>
    : exam && r.view !== "home" ? <FbAct onClick={() => (location.hash = home)}>목록</FbAct> : null;
  return (
    <>
      <FeatureBar theme={theme} title={exam?.title || "스페셜"} sub={sub} back={back} actions={actions} />
      {body}
      {msg && <div className="sv-toast cs-toast" role="status">{msg}</div>}
    </>
  );
}

// ── 쪽 그림에서 상자만 잘라 보기 ─────────────────────────────────────────────────
function Crop({ exam, box, alt = "" }) {
  const doc = exam.docs.find((d) => d.id === "problems") || exam.docs[0];
  const pg = doc?.pages?.[box.p];
  if (!pg || !(box.w > 0) || !(box.h > 0)) return null;
  const ar = (box.w * pg.w) / (box.h * pg.h);
  const style = { width: `${100 / box.w}%`, left: `${(-box.x / box.w) * 100}%`, top: `${(-box.y / box.h) * 100}%` };
  return (
    <div className="sp-strip" style={{ aspectRatio: String(ar) }}>
      <img src={specialFileUrl(exam, pg.img)} alt={alt} style={style} draggable={false} loading="lazy" />
    </div>
  );
}

// ── 첫 화면 ───────────────────────────────────────────────────────────────────
function SpHome({ exam, pg }) {
  const total = exam.items.length;
  const done = countDone(exam, pg.answers);
  const pct = Math.round((done / Math.max(1, total)) * 100);
  const secs = sectionStats(exam, pg.answers);
  const nx = nextTodo(exam, pg.answers);
  const go = (p) => { location.hash = `#/special/${exam.id}${p}`; };
  const pages = exam.docs.find((d) => d.id === "problems")?.pages.length || exam.pages || 0;
  const sub = pg.submitted;
  return (
    <div className="cs-wrap sp-home">
      <div className="cs-hero">
        <span className="ic" aria-hidden="true">{exam.icon || "🙋"}</span>
        <div className="tx">
          <h1>{exam.title}</h1>
          <div className="sub">{exam.sub}</div>
          <div className="sp-meta">
            <span className="cs-tagx">{total}문항</span>
            <span className="cs-tagx">⏱ 약 {exam.minutes}분</span>
            {pages > 0 && <span className="cs-tagx">{pages}쪽</span>}
            <span className="cs-tagx">설문</span>
          </div>
          <div className="cs-pbar" aria-label={`답한 문항 ${done}/${total}`}><i style={{ width: `${pct}%` }} /></div>
          <div className="cs-pt">답한 문항 <b>{done}</b>/{total}{sub ? ` · ${fmtDay(sub.at)} 제출함${sub.saved === "local" ? "(이 기기)" : ""}` : ""}</div>
        </div>
      </div>
      {exam.desc && <p className="sp-desc">{exam.desc}</p>}

      <button type="button" className="sv-btn pri full cs-go" onClick={() => go(`/q/${(nx || exam.items[0]).i}`)}>
        ☝ {done === 0 ? "한 문제씩 시작하기" : nx ? `이어서 하기 · ${nx.label}` : "다 했어요 · 처음부터 다시 보기"}
      </button>
      <div className="cs-go2">
        <button type="button" className="sv-btn" onClick={() => go("/paper")}>📄 시험지 보기</button>
        <button type="button" className={"sv-btn" + (done && !nx && !sub ? " pri" : "")} onClick={() => go("/done")}>📮 {sub ? "다시 제출하기" : "제출하기"}</button>
      </div>

      <div className="cs-card sp-how">
        <div className="cs-ch"><b>이렇게 해요</b></div>
        <ol>
          <li>대부분 정답이 없는 문항이에요. 내 생각에 가장 맞는 것을 골라요.</li>
          <li>고른 다음에는 <b>까닭</b>을 짧게 써요. 한 낱말이어도 좋아요.</li>
          <li>답은 이 기기에 바로바로 저장돼요. 끝까지 하고 <b>제출하기</b>를 누르면 선생님께 전해져요.</li>
        </ol>
      </div>

      {secs.map((s) => (
        <div key={s.k} className="cs-card sp-sec">
          <div className="cs-ch"><b>{s.title}</b><span>{s.done}/{s.items.length}</span></div>
          <div className="sp-grid">
            {s.items.map((it) => (
              <button key={it.i} type="button" className={"sp-no" + (isDone(it, pg.answers[it.i]) ? " on" : "") + (isWrite(it) ? " w" : "")}
                aria-label={`${it.label}${isDone(it, pg.answers[it.i]) ? " · 답함" : ""}`} onClick={() => go(`/q/${it.i}`)}>{it.no}</button>
            ))}
          </div>
        </div>
      ))}
      <p className="sp-legend"><span className="sp-no on sm">1</span> 답한 문항 · <span className="sp-no w sm">1</span> 직접 쓰는 문항</p>
      {exam.code && <p className="sp-code">프린트 코드 {exam.code}</p>}
    </div>
  );
}

// ── 한 문제씩 ─────────────────────────────────────────────────────────────────
function SpItem({ exam, i, pg, update, stimOpen, setStimOpen }) {
  const it = itemOf(exam, i) || exam.items[0];
  const k = exam.items.findIndex((x) => x.i === it.i);
  const prevIt = exam.items[k - 1], nextIt = exam.items[k + 1];
  const sec = sectionOf(exam, it);
  const a = pg.answers[it.i] || {};
  const write = isWrite(it);
  const why = hasWhy(it);
  const optCls = optLayout(it);
  const stims = useMemo(() => mergeRegions(it.stim || []), [it]);
  const total = exam.items.length;
  const done = countDone(exam, pg.answers);
  const go = (x) => { location.hash = `#/special/${exam.id}/q/${x.i}`; };

  // 처음 연 때 · 머문 시간(한 번에 10분까지)
  useEffect(() => { if (!pg.started) update((p) => ({ ...p, started: p.started || new Date().toISOString() })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const t0 = useRef(Date.now());
  useEffect(() => {
    window.scrollTo?.(0, 0);
    t0.current = Date.now();
    const flush = () => { const ms = Date.now() - t0.current; t0.current = Date.now(); if (ms > 800) update((p) => ({ ...p, answers: addStay(p.answers, it, ms) })); };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); else t0.current = Date.now(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); flush(); };
  }, [it.i]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (o) => update((p) => ({ ...p, answers: setAnswer(p.answers, it, { pick: o }) }));
  const setWhy = (v) => update((p) => ({ ...p, answers: setAnswer(p.answers, it, { why: v }) }));
  const setText = (v) => update((p) => ({ ...p, answers: setAnswer(p.answers, it, { text: v }) }));

  return (
    <div className="cs-wrap sp-item">
      <div className="sp-ih">
        <span className="sp-ino">{it.no}</span>
        <div className="tx"><b>{sec?.title || exam.title}</b><small>{it.label} · {done}/{total} 답함</small></div>
        {isDone(it, a) && <span className="sp-okb">답함</span>}
      </div>
      <div className="cs-pbar sp-pbar" aria-hidden="true"><i style={{ width: `${Math.round((done / Math.max(1, total)) * 100)}%` }} /></div>

      {stims.length > 0 && (
        <div className="sp-stim">
          <button type="button" className="sp-stimh" aria-expanded={stimOpen} onClick={() => setStimOpen(!stimOpen)}>
            <b>제시문</b><span>{stimOpen ? "접기 ▴" : "펼치기 ▾"}</span>
          </button>
          {stimOpen && <div className="sp-crop">{stims.map((b, j) => <Crop key={j} exam={exam} box={b} alt={j === 0 ? `${it.label} 제시문` : ""} />)}</div>}
        </div>
      )}
      <div className="sp-crop sp-q"><Crop exam={exam} box={it.box} alt={`${it.label} 문항`} /></div>

      <div className="cs-card sp-ans">
        {write ? (
          <>
            <label className="sp-lab" htmlFor={`sp-t-${it.i}`}>✍ 직접 쓰기</label>
            <textarea id={`sp-t-${it.i}`} className="sp-ta" rows={3} maxLength={TEXT_MAX} value={a.text || ""} placeholder="여기에 써요"
              onChange={(e) => setText(e.target.value)} />
            {why && (
              <>
                <label className="sp-lab sp-lab2" htmlFor={`sp-w-${it.i}`}>까닭 <small>짧게 · 한 낱말도 좋아요</small></label>
                <textarea id={`sp-w-${it.i}`} className="sp-ta" rows={2} maxLength={WHY_MAX} value={a.why || ""} placeholder="왜 그렇게 썼나요?"
                  onChange={(e) => setWhy(e.target.value)} />
              </>
            )}
          </>
        ) : (
          <>
            <div className="sp-lab">고르기</div>
            <div className={"sp-opts" + optCls}>
              {it.opts.map((o, j) => (
                <button key={o} type="button" className={"sp-opt" + (a.pick === o ? " on" : "")} aria-pressed={a.pick === o} onClick={() => pick(o)}>
                  {it.optl?.[j] || o}
                </button>
              ))}
            </div>
            {why && (
              <>
                <label className="sp-lab" htmlFor={`sp-w-${it.i}`}>고른 까닭 <small>짧게 · 한 낱말도 좋아요</small></label>
                <textarea id={`sp-w-${it.i}`} className="sp-ta" rows={2} maxLength={WHY_MAX} value={a.why || ""} placeholder="왜 그것을 골랐나요?"
                  onChange={(e) => setWhy(e.target.value)} />
              </>
            )}
          </>
        )}
      </div>

      <div className="cs-nav">
        <button type="button" className="sv-btn" disabled={!prevIt} onClick={() => prevIt && go(prevIt)}>← {prevIt ? prevIt.label : "처음"}</button>
        {nextIt ? (
          <button type="button" className={"sv-btn" + (isDone(it, a) ? " pri" : "")} onClick={() => go(nextIt)}>{nextIt.label} →</button>
        ) : (
          <button type="button" className="sv-btn pri" onClick={() => (location.hash = `#/special/${exam.id}/done`)}>📮 제출하러 가기</button>
        )}
      </div>
    </div>
  );
}

// ── 시험지 그대로 보기 ─────────────────────────────────────────────────────────
function SpPaper({ exam }) {
  const doc = exam.docs.find((d) => d.id === "problems") || exam.docs[0];
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  if (!doc) return <div className="cs-wrap"><div className="sv-empty">시험지가 없어요.</div></div>;
  return (
    <div className="cs-wrap sp-paper">
      <p className="sp-desc">시험지를 그대로 봐요. 답은 「한 문제씩」에서 골라요.{doc.pdf ? " 종이로 풀려면 PDF를 받아 인쇄해요." : ""}</p>
      {doc.pdf && <a className="sv-btn full sp-pdf" href={specialFileUrl(exam, doc.pdf)} target="_blank" rel="noreferrer">📄 PDF로 열기</a>}
      {doc.pages.map((p, k) => (
        <figure key={k} className="sp-page">
          <img src={specialFileUrl(exam, p.img)} alt={`${k + 1}쪽`} loading={k < 2 ? "eager" : "lazy"} style={{ aspectRatio: `${p.w} / ${p.h}` }} />
          <figcaption>{k + 1} / {doc.pages.length}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// ── 제출 ─────────────────────────────────────────────────────────────────────
function SpDone({ exam, pg, update, uid, say }) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  const total = exam.items.length;
  const done = countDone(exam, pg.answers);
  const todo = exam.items.filter((it) => !isDone(it, pg.answers[it.i]));
  const noWhy = exam.items.filter((it) => hasWhy(it) && isDone(it, pg.answers[it.i]) && !String(pg.answers[it.i]?.why || "").trim()).length;
  const go = (p) => { location.hash = `#/special/${exam.id}${p}`; };
  const submit = async () => {
    if (!done || busy) return;
    if (todo.length && !sure) { setSure(true); return; }
    setBusy(true);
    const row = surveyRow(uid || null, exam, pg);
    let saved = "local";
    if (uid) {
      try { const { error } = await supabase.from("test_runs").insert(row); if (!error) saved = "db"; } catch { /* 표가 없음 등 → 이 기기 */ }
    }
    if (saved !== "db") saveRunLocal({ ...row, user_id: uid || null });
    update((p) => ({ ...p, submitted: { at: row.finished_at, n: row.n, saved } }));
    setBusy(false); setSure(false);
    say(saved === "db" ? "제출했어요 — 선생님께 전해졌어요" : "이 기기에 저장했어요 — 인터넷이 될 때 다시 제출해 주세요");
  };
  const sub = pg.submitted;
  return (
    <div className="cs-wrap sp-done">
      <div className="cs-card">
        <div className="cs-ch"><b>📮 제출하기</b><span>정답을 매기지 않아요 — 고른 것과 까닭을 모아 선생님께 보내요</span></div>
        <div className="sp-big"><b>{done}</b> / {total} 문항에 답했어요</div>
        <div className="cs-pbar" aria-hidden="true"><i style={{ width: `${Math.round((done / Math.max(1, total)) * 100)}%` }} /></div>
        {noWhy > 0 && <p className="cs-dnote">고른 까닭을 안 쓴 문항이 {noWhy}개 있어요. 까닭은 짧게라도 쓰면 좋아요.</p>}
        {sure && todo.length > 0 && <p className="sp-warn">아직 안 한 문항이 {todo.length}개 있어요. 그래도 지금까지 한 것만 제출할까요?</p>}
        <div className="cs-dbtns">
          {sure ? (
            <>
              <button type="button" className="sv-btn" onClick={() => { setSure(false); go(`/q/${todo[0].i}`); }}>마저 하기</button>
              <button type="button" className="sv-btn pri" disabled={busy} onClick={submit}>{busy ? "보내는 중…" : "이대로 제출"}</button>
            </>
          ) : (
            <button type="button" className="sv-btn pri" disabled={!done || busy} onClick={submit}>{busy ? "보내는 중…" : sub ? "다시 제출하기" : "제출하기"}</button>
          )}
        </div>
        {sub && <p className="sp-subd">✓ {fmtDay(sub.at)} {fmtTime(sub.at)}에 {sub.n}문항 제출{sub.saved === "local" ? " — 이 기기에만 저장됨(로그인 · 인터넷을 확인하고 다시 제출해 주세요)" : ""}</p>}
        {sub && <p className="cs-dnote">답을 고친 뒤 다시 제출하면 마지막에 낸 것으로 봐요.</p>}
      </div>
      {todo.length > 0 && (
        <div className="cs-card">
          <div className="cs-ch"><b>안 한 문항</b><span>{todo.length}개 · 누르면 그 문항으로</span></div>
          <div className="sp-grid">
            {todo.map((it) => <button key={it.i} type="button" className={"sp-no" + (isWrite(it) ? " w" : "")} onClick={() => go(`/q/${it.i}`)}>{it.no}</button>)}
          </div>
        </div>
      )}
      <button type="button" className="sv-btn full" onClick={() => go("")}>← 첫 화면으로</button>
    </div>
  );
}

const fmtDay = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }); };
const fmtTime = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", hour12: true }); };
