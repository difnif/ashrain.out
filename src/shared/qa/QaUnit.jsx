// src/shared/qa/QaUnit.jsx — 정반합 단원: 제시문 + 단계(인지 · 이해 · 응용 · 풀이, 연구는 잠금)
// 인지 · 이해 = 확인 문항, 응용 = 질문을 고르고 이유 쓰기, 풀이 = 질문을 직접 쓰고 은행의 질문과 맞춰 보기. 전부 API 없이 돈다.
import { useEffect, useMemo, useRef, useState } from "react";
import { Card, Chip, Row } from "../demo";
import { TYPES } from "./format.js";
import { STAGES, TYPE_INFO, passN, checkOrder, applyTask, openStage } from "./tasks.js";
import { makeMatcher, SHOW_MIN } from "./match.js";
import QaVisual from "./QaVisual";

const MIN_WHY = 8, MIN_Q = 8;
const uniq = (a) => [...new Set(a)];

export default function QaUnit({ unit, bg, prog, setProg, log, look, go }) {
  const finished = !!prog?.solve?.done;
  const max = finished ? 4 : openStage(prog);
  const [cur, setCur] = useState(Math.min(max, 3));
  const [round, setRound] = useState(0);
  const [showP, setShowP] = useState(cur <= 1);   // 제시문 — 질문을 고르거나 쓰는 단계에서는 접어 둔다(언제든 펼 수 있다)
  const stageRef = useRef(null), first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    stageRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [cur]);
  const toStage = (i) => { setCur(i); setShowP(i <= 1); };
  const stage = STAGES[cur];
  const patch = (k, f) => setProg((p) => ({ ...(p || {}), [k]: f((p || {})[k] || {}) }));
  const retry = () => setRound((r) => r + 1);
  const mine = uniq([...(prog?.apply?.reach || []), ...(prog?.solve?.reach || [])]);
  const leads = uniq([...mine, ...unit.qs.filter((q) => q.fit).flatMap((q) => q.to)]);

  return (
    <>
      <div className="qa-steps">
        {STAGES.map((s, i) => {
          const done = i < 4 && i < max;
          return (
            <button key={s.k} className={"qa-st" + (done ? " done" : "") + (cur === i ? " on" : "")}
              disabled={i < 4 && i > max} onClick={() => toStage(i)}>
              {s.name}<small>{i === 4 ? "준비 중" : done ? "통과" : i === max ? "지금" : "잠김"}</small>
            </button>
          );
        })}
      </div>

      <Card title="제시문">
        {showP
          ? unit.passage.map((b, i) => (b.t === "p" ? <p key={i} className="qa-p">{b.text}</p> : <QaVisual key={i} b={b} />))
          : <p className="d-note" style={{ margin: 0 }}>질문에 집중하도록 접어 두었어요. 필요하면 다시 펴 보세요.</p>}
        <div className="qa-acts"><button className="d-btn" onClick={() => setShowP(!showP)}>{showP ? "제시문 접기" : "제시문 펴기"}</button></div>
      </Card>

      <div ref={stageRef} style={{ scrollMarginTop: 8 }}>
      <Card title={`${stage.name} — ${stage.note}`}>
        {cur <= 1 && (
          <CheckStage key={stage.k + round} unit={unit} sec={stage.k} round={round} nextName={STAGES[cur + 1].name}
            onAnswer={(i, k, ok) => log(stage.k, { item: String(i + 1), picked: String(k), correct: ok })}
            onFinish={(score, n) => patch(stage.k, (o) => ({ done: !!o.done || score >= passN(n), best: Math.max(o.best || 0, score), n }))}
            onNext={() => toStage(cur + 1)} onRetry={retry} />
        )}
        {cur === 2 && (
          <ApplyStage key={"apply" + round} unit={unit} round={round} look={look}
            onAnswer={(f) => log("apply", f)}
            onFinish={(res) => patch("apply", (o) => {
              const score = res.filter((r) => r.correct).length;
              return { done: !!o.done || score >= passN(res.length), best: Math.max(o.best || 0, score), n: res.length,
                picks: res.map(({ type, picked, correct }) => ({ type, picked, correct })),
                reach: uniq([...(o.reach || []), ...res.flatMap((r) => r.to)]) };
            })}
            onNext={() => toStage(3)} onRetry={retry} />
        )}
        {cur === 3 && (
          <SolveStage key={"solve" + round} unit={unit} bg={bg} look={look}
            onAnswer={(f) => log("solve", f)}
            onFinish={(items) => patch("solve", (o) => ({ done: true, items: [...(o.items || []), ...items].slice(-30),
              reach: uniq([...(o.reach || []), ...items.flatMap((x) => x.to)]) }))}
            onRetry={retry} />
        )}
        {cur === 4 && (
          <div className="qa-lock">
            <b>연구 단계는 준비 중이에요.</b><br />
            여러 각도에서 깊이 있는 질문의 흐름을 짜고, 예상과 다른 답이 돌아왔을 때 내 생각에 맞는 것만 찾지 않고
            이어지는 질문을 고민하는 단계예요. 답이 그때그때 달라져야 해서 이 단계만 AI와 대화로 진행할 예정이에요.
            {!finished && " 먼저 풀이 단계까지 마쳐 주세요."}
          </div>
        )}
      </Card>
      </div>

      {finished && leads.length > 0 && (
        <Card title="이어지는 갈래 — 질문이 가리키는 곳">
          {leads.map((id) => {
            const t = look(id);
            return (
              <Row key={id} main={t.title} sub={mine.includes(id) ? "내 질문이 닿은 곳" : "이 단원의 다른 질문이 닿는 곳"}
                right={t.ready ? <Chip tone="ac">열기</Chip> : <Chip>준비 중</Chip>} onClick={t.ready ? () => go(id) : undefined} />
            );
          })}
        </Card>
      )}
    </>
  );
}

// ── 인지 · 이해: 확인 문항 ──
function CheckStage({ unit, sec, round, nextName, onAnswer, onFinish, onNext, onRetry }) {
  const items = unit.checks[sec];
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);     // 고른 보기(원래 번호)
  const [score, setScore] = useState(0);
  const [end, setEnd] = useState(false);
  const order = useMemo(() => checkOrder(unit, sec, i, round), [unit, sec, i, round]);

  if (end) {
    const ok = score >= passN(items.length);
    return (
      <>
        <div className={"qa-fb " + (ok ? "ok" : "no")}>
          <b>{items.length}문항 가운데 {score}개를 맞혔어요.</b>{" "}
          {ok ? "통과예요." : `${passN(items.length)}개 이상 맞히면 다음 단계가 열려요. 제시문을 다시 읽고 풀어 보세요.`}
        </div>
        <div className="qa-acts">
          {ok && <button className="d-btn pri" onClick={onNext}>다음 단계 — {nextName}</button>}
          <button className="d-btn" onClick={onRetry}>다시 풀기</button>
        </div>
      </>
    );
  }
  const c = items[i];
  const choose = (k) => {
    if (pick !== null) return;
    setPick(k);
    if (k === c.a) setScore((s) => s + 1);
    onAnswer(i, k, k === c.a);
  };
  const next = () => {
    if (i + 1 < items.length) { setI(i + 1); setPick(null); }
    else { setEnd(true); onFinish(score, items.length); }
  };
  return (
    <>
      <div className="qa-head">{i + 1} / {items.length}</div>
      <p className="qa-q">{c.q}</p>
      {order.map((k) => (
        <button key={k} className={"qa-opt" + (pick === null ? "" : k === c.a ? " ok" : k === pick ? " no" : "")}
          disabled={pick !== null} onClick={() => choose(k)}>{c.opts[k]}</button>
      ))}
      {pick !== null && (
        <>
          <div className={"qa-fb " + (pick === c.a ? "ok" : "no")}><b>{pick === c.a ? "맞았어요." : "아쉬워요."}</b> {c.why}</div>
          <div className="qa-acts"><button className="d-btn pri" onClick={next}>{i + 1 < items.length ? "다음" : "결과 보기"}</button></div>
        </>
      )}
    </>
  );
}

function TypeHead({ type, n }) {
  const info = TYPE_INFO[type];
  return <div className="qa-head"><span className="qa-type">{type}</span><span>{n} / {TYPES.length} · {info.tag} — {info.role}</span></div>;
}
const QChips = ({ q, extra }) => (
  <span className="qa-chips">
    <Chip tone="ac">{q.type}</Chip><Chip tone={q.fit ? "ok" : "warn"}>{q.fit ? "좋은 질문" : "아쉬운 질문"}</Chip>{extra}
  </span>
);
const leadText = (q, look) => (q.fit && q.to.length ? ` → 이어지는 곳: ${q.to.map((t) => look(t).title).join(" · ")}` : "");

// ── 응용: 알맞은 질문을 고르고 이유 쓰기 ──
function ApplyStage({ unit, round, look, onAnswer, onFinish, onNext, onRetry }) {
  const [ti, setTi] = useState(0);
  const [pick, setPick] = useState(null);
  const [why, setWhy] = useState("");
  const [shown, setShown] = useState(false);
  const [res, setRes] = useState([]);
  const [end, setEnd] = useState(false);
  const type = TYPES[ti];
  const task = useMemo(() => applyTask(unit, type, round), [unit, type, round]);

  if (end) {
    const score = res.filter((r) => r.correct).length, ok = score >= passN(res.length);
    return (
      <>
        <div className={"qa-fb " + (ok ? "ok" : "no")}>
          <b>{res.length}번 가운데 {score}번 알맞게 골랐어요.</b>{" "}
          {ok ? "통과예요. 쓴 이유는 기록해 두었어요." : `${passN(res.length)}번 이상 맞히면 풀이 단계가 열려요. 보기가 바뀌니 다시 해 보세요.`}
        </div>
        <div className="qa-chips">
          {res.map((r) => <Chip key={r.type} tone={r.correct ? "ok" : "down"}>{r.type} {r.correct ? "맞음" : "아쉬움"}</Chip>)}
        </div>
        <div className="qa-acts">
          {ok && <button className="d-btn pri" onClick={onNext}>다음 단계 — 풀이</button>}
          <button className="d-btn" onClick={onRetry}>다시 하기</button>
        </div>
      </>
    );
  }
  const info = TYPE_INFO[type];
  const picked = task.opts.find((o) => o.id === pick);
  const ok = pick === task.answer;
  const submit = () => {
    setShown(true);
    setRes((r) => [...r, { type, picked: pick, correct: ok, to: picked.to }]);
    onAnswer({ item: type, picked: pick, correct: ok, body: why.trim(), shown: task.opts.map((o) => o.id) });
  };
  const next = () => {
    if (ti + 1 < TYPES.length) { setTi(ti + 1); setPick(null); setWhy(""); setShown(false); }
    else { setEnd(true); onFinish(res); }
  };
  return (
    <>
      <TypeHead type={type} n={ti + 1} />
      <p className="qa-q">{info.prompt} 가장 알맞은 질문은 무엇일까요?</p>
      {task.opts.map((o) => (
        <button key={o.id} disabled={shown} onClick={() => setPick(o.id)}
          className={"qa-opt" + (!shown ? (pick === o.id ? " sel" : "") : o.id === task.answer ? " ok" : o.id === pick ? " no" : "")}>
          {shown && <QChips q={o} extra={<>{o.id === task.answer && <Chip tone="ok">가장 알맞음</Chip>}{o.id === pick && <Chip>내가 고름</Chip>}</>} />}
          {o.q}
          {shown && <span className="qa-why">{o.why}{leadText(o, look)}</span>}
        </button>
      ))}
      {!shown ? (
        <>
          <p className="d-lbl">이 질문을 고른 이유</p>
          <textarea className="d-in" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={600}
            placeholder={`왜 이 질문이 가장 알맞다고 생각했나요? (${MIN_WHY}자 이상)`} />
          <div className="qa-acts">
            <button className="d-btn pri" disabled={!pick || why.trim().length < MIN_WHY} onClick={submit}>제출</button>
          </div>
        </>
      ) : (
        <>
          <div className={"qa-fb " + (ok ? "ok" : "no")}>
            <b>{ok ? "알맞게 골랐어요." : picked.fit ? `좋은 질문이지만 '${picked.type}' 쪽이에요.` : "방향은 맞지만 아쉬운 질문이에요."}</b>{" "}
            {ok ? "보기마다 적힌 까닭을 내가 쓴 이유와 견주어 보세요." : `지금 찾던 것은 '${type}' — ${info.write}이에요.`}
          </div>
          <div className="qa-mine"><b>내가 쓴 이유</b>{why}</div>
          <div className="qa-acts"><button className="d-btn pri" onClick={next}>{ti + 1 < TYPES.length ? "다음" : "결과 보기"}</button></div>
        </>
      )}
    </>
  );
}

// ── 풀이: 질문을 직접 쓰고, 은행의 가까운 질문과 맞춰 보기 (원문은 그대로 기록) ──
function SolveStage({ unit, bg, look, onAnswer, onFinish, onRetry }) {
  const find = useMemo(() => makeMatcher(unit.qs, bg), [unit, bg]);
  const [ti, setTi] = useState(0);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState("write");   // write → match | new → fb
  const [cands, setCands] = useState([]);
  const [fb, setFb] = useState(null);
  const [items, setItems] = useState([]);
  const [end, setEnd] = useState(false);
  const type = TYPES[ti];

  if (end) return (
    <>
      <div className="qa-fb ok"><b>질문 {items.length}개를 직접 만들었어요.</b> 쓴 문장은 고치지 않고 그대로 기록했어요.</div>
      {items.map((x, i) => (
        <div key={i} className="qa-mine">
          <b>'{x.type}'을 쓰려 함 → {x.qid ? `은행의 '${x.qtype}' 질문과 통함${x.fit ? "" : " (아쉬운 질문)"}` : `새 질문 (스스로 보기에 '${x.qtype}')`}</b>
          {x.text}
        </div>
      ))}
      <div className="qa-acts"><button className="d-btn" onClick={onRetry}>다른 질문으로 다시 써 보기</button></div>
    </>
  );

  const info = TYPE_INFO[type];
  const search = () => {
    const c = find(text, 3).filter((x) => x.score >= SHOW_MIN);
    setCands(c);
    setPhase(c.length ? "match" : "new");
  };
  const settle = (q, self = null) => {
    const body = text.trim();
    setItems((a) => [...a, { type, text: body, qid: q?.id || null, qtype: q?.type || self, fit: q ? !!q.fit : null, to: q?.to || [] }]);
    setFb({ q, self });
    setPhase("fb");
    onAnswer({ item: type, picked: q?.id ?? null, correct: q ? q.type === type && !!q.fit : null, body,
      shown: cands.map((c) => [c.q.id, Math.round(c.score * 100) / 100]), none: !q, self_type: self });
  };
  const next = () => {
    if (ti + 1 < TYPES.length) { setTi(ti + 1); setText(""); setPhase("write"); setCands([]); setFb(null); }
    else { setEnd(true); onFinish(items); }
  };
  return (
    <>
      <TypeHead type={type} n={ti + 1} />
      <p className="qa-q">{info.write}을 직접 써 보세요.</p>
      <textarea className="d-in" value={text} onChange={(e) => setText(e.target.value)} disabled={phase !== "write"} maxLength={300}
        placeholder="제시문을 읽고 떠오른 질문을 한 문장으로" />
      {phase === "write" && (
        <div className="qa-acts"><button className="d-btn pri" disabled={text.trim().length < MIN_Q} onClick={search}>질문 내기</button></div>
      )}
      {phase === "match" && (
        <>
          <p className="d-lbl" style={{ marginTop: 12 }}>이런 뜻인가요? 가장 가까운 것을 골라 주세요. 쓴 문장은 그대로 남아요.</p>
          {cands.map((c) => <button key={c.q.id} className="qa-opt" onClick={() => settle(c.q)}>{c.q.q}</button>)}
          <button className="qa-opt" onClick={() => setPhase("new")}>해당 없음 — 다른 질문이에요</button>
          <div className="qa-acts"><button className="d-btn" onClick={() => setPhase("write")}>고쳐 쓰기</button></div>
        </>
      )}
      {phase === "new" && (
        <>
          <div className="qa-fb">
            <b>{cands.length ? "은행에 없는 새 질문이네요." : "비슷한 질문이 아직 은행에 없어요."}</b>{" "}
            새 질문으로 남길게요. 스스로 보기에 어느 쪽에 가까운가요?
          </div>
          <div className="qa-acts">
            {TYPES.map((t) => <button key={t} className="d-btn" onClick={() => settle(null, t)}>{t} · {TYPE_INFO[t].tag}</button>)}
            <button className="d-btn" onClick={() => setPhase("write")}>고쳐 쓰기</button>
          </div>
        </>
      )}
      {phase === "fb" && (
        <>
          {fb.q ? (
            <div className={"qa-fb " + (fb.q.fit && fb.q.type === type ? "ok" : "no")}>
              <QChips q={fb.q} />
              <b>{!fb.q.fit ? "은행에서는 아쉬운 질문으로 보는 쪽이에요."
                : fb.q.type === type ? `좋은 '${type}' 질문과 통해요.`
                : `좋은 질문이지만 '${fb.q.type}' 쪽에 가까워요 — 쓰려던 것은 '${type}'이었어요.`}</b>{" "}
              {fb.q.why}{leadText(fb.q, look)}
            </div>
          ) : (
            <div className="qa-fb">
              <b>새 질문으로 남겼어요.</b> 은행에 없던 질문이라, 다음에 질문을 더 만들 때 살펴봐요.
              {fb.self !== type && ` 스스로는 '${fb.self}' 쪽이라고 보았네요 — 쓰려던 것은 '${type}'이었어요.`}
            </div>
          )}
          <div className="qa-acts"><button className="d-btn pri" onClick={next}>{ti + 1 < TYPES.length ? "다음" : "마치기"}</button></div>
        </>
      )}
    </>
  );
}
