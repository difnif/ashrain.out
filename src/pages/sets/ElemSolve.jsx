// ashrain.out — 컨셉 문제 초등부: 문항 하나 풀기(#/sets/elem/<NN>/q/<번호>) → 답 확인 → 3단 해설(방침 · 전개 · 확인) + 해설 영상으로
// 문항 · 해설은 시청각 해설 꼴(./elem.jsx — 그림 DSL · 판서 박자). 답 꼴: 보기(opt) · 수(int) · 글(txt) · 칸 여럿(multi) · 스스로 확인(open).
//   스스로 확인(그리기 · 미션 · 칸 여럿 가운데 그리기 칸만 있는 것)은 해설을 연 뒤 「맞았어요 · 다시 볼게요」로 스스로 매긴다.
// 맞히면 해설이 바로 열리고, 틀리면 「다시 풀기」와 「해설 보기」 중에 고른다(정답은 해설을 열 때 보인다) — ItemSolve 와 같은 흐름.
import { useEffect, useMemo, useRef, useState } from "react";
import { judge, saveAttempt, pad2 } from "../../lib/conceptsets";
import { AnswerInput, useProgress } from "./common";
import { kindLabel } from "./labels";
import { LV_COLOR } from "./render";
import { ElemQuestion, ElemSolution, elemAnsHtml, figPalette } from "./elem.jsx";

export default function ElemSolve({ catId, set, qno, uid, say, theme }) {
  const it = set.items.find((x) => x.no === qno) || set.items[0];
  return <ElemSolveInner key={it.id} catId={catId} set={set} it={it} uid={uid} say={say} theme={theme} />;
}

function ElemSolveInner({ catId, set, it, uid, say, theme }) {
  const [prog, refresh] = useProgress(catId, set.no, uid);
  const prev = prog.items[it.id] || null;
  const [raw, setRaw] = useState("");
  const [res, setRes] = useState(null);           // { ok, note, raw, self? }
  const [open, setOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const solRef = useRef(null);
  const C = useMemo(() => figPalette(theme), [theme]);
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  const idx = set.items.findIndex((x) => x.id === it.id);
  const prevIt = set.items[idx - 1], nextIt = set.items[idx + 1];
  const goNo = (no) => { location.hash = `#/sets/${catId}/${pad2(set.no)}/q/${no}`; };
  const selfOnly = it.a?.k === "open";

  const submit = () => {
    if (res) return;
    const r = judge(it, raw);
    if (r.self) { setRes({ ...r, raw, self: true }); setOpen(true); return; }      // 스스로 확인 — 해설부터
    if (r.ok === null) {
      say(r.note || "답을 써 주세요");
      setShake(true); setTimeout(() => setShake(false), 450);
      return;
    }
    saveAttempt(catId, set.no, it.id, raw, r.ok);
    refresh();
    setRes({ ...r, raw });
    if (r.ok) setOpen(true);
  };
  const selfMark = (ok) => {
    saveAttempt(catId, set.no, it.id, raw || "스스로 확인", ok);
    refresh();
    setRes((r) => ({ ...r, ok, marked: true }));
    say(ok ? "맞았어요 🎉" : "해설을 다시 보고 풀어 봐요");
  };
  const retry = () => { setRes(null); setRaw(""); setOpen(false); };
  useEffect(() => {
    if (open && solRef.current) setTimeout(() => solRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 60);
  }, [open]);

  const state = res && !res.self ? (res.ok ? "ok" : "bad") : shake ? "shake" : "";
  const partBad = res?.parts?.map((p, i) => (p.ok === false ? (it.a.parts[i]?.l || `${i + 1}`) : null)).filter(Boolean) || [];
  return (
    <div className="cs-wrap">
      <div className="cs-q">
        <div className="cs-qh">
          <span className="cs-no">{it.lab}</span>
          <span className="cs-lv" style={{ background: LV_COLOR[it.lv] || "#777" }}>{it.lv}</span>
          {it.sp && <span className="cs-sp">{it.sp}</span>}
          {it.ty && <span className="cs-ty">{it.ty}</span>}
        </div>
        <div className="cs-qb"><ElemQuestion it={it} C={C} /></div>
      </div>

      <div className="cs-card cs-ansbox">
        <div className="cs-ahint">{kindLabel(it)}</div>
        <div className="cs-arow">
          <AnswerInput item={it} value={res ? res.raw : raw} onChange={setRaw} onSubmit={submit} disabled={!!res} state={state} />
          {!res && <button className="sv-btn pri cs-sub" onClick={submit}>{selfOnly ? "해설 보기" : "채점"}</button>}
        </div>
        {prev && !res && (
          <div className="cs-prev">지난 기록 · 내 답 <b>{prev.raw || "—"}</b> {prev.ok ? <span className="sv-ok">정답</span> : <span className="sv-bad">오답</span>}{prev.n > 1 ? ` · ${prev.n}번 풀었어요` : ""}</div>
        )}
        {res && res.self && (
          <div className="cs-verdict iv-banner cs-selfbox">
            <div className="iv-verdict">{res.marked ? (res.ok ? "맞았어요 🎉" : "다시 볼게요") : "해설과 견주어 스스로 확인해요"}</div>
            <div className="iv-ans"><span className="iv-lab">답</span><span dangerouslySetInnerHTML={{ __html: elemAnsHtml(it) }} /></div>
            {!res.marked && (
              <div className="iv-row">
                <button className="sv-btn sm pri" onClick={() => selfMark(true)}>✓ 맞았어요</button>
                <button className="sv-btn sm" onClick={() => selfMark(false)}>✗ 틀렸어요</button>
              </div>
            )}
          </div>
        )}
        {res && !res.self && (
          <div className={"cs-verdict iv-banner " + (res.ok ? "ok" : "bad")}>
            <div className="iv-verdict">{res.ok ? "정답! 🎉" : "아쉬워요"}</div>
            {res.note && <div className="cs-note">{res.note}</div>}
            {!res.ok && partBad.length > 0 && <div className="cs-note">다시 볼 칸: {partBad.join(" · ")}</div>}
            {(res.ok || open) && <div className="iv-ans"><span className="iv-lab">정답</span><span dangerouslySetInnerHTML={{ __html: elemAnsHtml(it) }} /></div>}
            {!res.ok && <div className="iv-mine"><span className="iv-lab">내 답</span>{res.raw}</div>}
            {!res.ok && !open && (
              <div className="iv-row">
                <button className="sv-btn sm" onClick={retry}>↺ 다시 풀기</button>
                <button className="sv-btn sm pri" onClick={() => setOpen(true)}>해설 보기</button>
              </div>
            )}
          </div>
        )}
        {!res && !open && !selfOnly && <button className="sv-btn ghost sm cs-giveup" onClick={() => setOpen(true)}>모르겠어요 · 해설 먼저 보기</button>}
        {!res && open && <div className="iv-ans cs-ansline"><span className="iv-lab">정답</span><span dangerouslySetInnerHTML={{ __html: elemAnsHtml(it) }} /></div>}
      </div>

      {open && <div ref={solRef} className="cs-solwrap"><ElemSolution it={it} C={C} /></div>}
      {open && <button className="sv-btn full cs-vlink" onClick={() => (location.hash = `#/sets/${catId}/${pad2(set.no)}/video?no=${it.no}`)}>🎬 이 문제 해설 영상으로 보기</button>}
      {open && res && !res.self && !res.ok && <button className="sv-btn full cs-retry" onClick={retry}>↺ 다시 풀어 보기</button>}

      <div className="cs-nav">
        <button className="sv-btn" disabled={!prevIt} onClick={() => prevIt && goNo(prevIt.no)}>← {prevIt ? `${prevIt.lab}번` : "처음"}</button>
        <button className={"sv-btn" + (res || open ? " pri" : "")} disabled={!nextIt} onClick={() => nextIt && goNo(nextIt.no)}>{nextIt ? `${nextIt.lab}번 →` : "마지막 문제"}</button>
      </div>
    </div>
  );
}
