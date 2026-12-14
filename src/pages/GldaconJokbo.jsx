// 글다콘 📜 족보 — 문항마다 모범 답안 A · B · C(+ 내 코퍼스로 만든 새 안), 색 각주 · 출처 이동 · 단락 책갈피
// 데이터: src/data/gldacon/jokbo.json (답안 단락 안의 [[근거 글|각주 키]] → 강의 근거 파랑 · 강의 밖 근거 주황)
import { Fragment, useMemo, useState } from "react";
import { jbParts, jbOrder, jbBmId, jbPlain, a4Pages, draftParts, tagSentences, lecLabel, readJSON, writeJSON, JBX_KEY } from "../lib/gldacon";

export const JB_CSS = `
.gd-jq { font-size: 15.5px; font-weight: 800; line-height: 1.5; margin-top: 4px; }
.gd-jguess { font-size: 12px; color: var(--mut); margin-top: 6px; }
.gd-leg { display: flex; flex-wrap: wrap; gap: 6px 12px; font-size: 12px; color: var(--mut); margin-top: 8px; }
.gd-leg i { font-style: normal; padding: 0 6px; border-radius: 4px; }
.gd-cl { background: rgba(59,130,246,.16); border-bottom: 2px solid rgba(59,130,246,.55); border-radius: 3px; padding: 0 1px; }
.gd-ce { background: rgba(245,158,11,.18); border-bottom: 2px solid rgba(245,158,11,.7); border-radius: 3px; padding: 0 1px; }
.gd-cc { background: rgba(34,197,94,.16); border-bottom: 2px solid rgba(34,197,94,.6); border-radius: 3px; padding: 0 1px; }
.gd-fn { display: inline-block; min-width: 17px; height: 17px; line-height: 17px; padding: 0 4px; margin: 0 1px 0 2px; border-radius: 9px; border: 0; cursor: pointer;
  font-size: 10.5px; font-weight: 800; vertical-align: 5px; color: #fff; background: #3b82f6; }
.gd-fn.e { background: #d97706; } .gd-fn.c { background: #16a34a; }
.gd-fn[aria-expanded="true"] { outline: 2px solid var(--ink); }
.gd-jp { font-size: 15px; line-height: 1.85; text-indent: .6em; margin: 0; overflow-wrap: anywhere; word-break: keep-all; }
.gd-pop { margin: 6px 0 4px; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--bd); background: var(--soft, rgba(127,127,127,.08)); font-size: 13px; line-height: 1.55; }
.gd-pop b { display: block; margin-bottom: 2px; }
.gd-pop .acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
.gd-pop .acts a, .gd-pop .acts button { font: inherit; font-size: 12.5px; font-weight: 800; padding: 4px 10px; border-radius: 99px; border: 1px solid var(--bd); background: var(--card); color: var(--pri); text-decoration: none; cursor: pointer; }
.gd-fns { margin-top: 14px; border-top: 1px dashed var(--bd); padding-top: 8px; }
.gd-fns h5 { margin: 0 0 4px; font-size: 13px; }
.gd-fns li { font-size: 12.5px; line-height: 1.5; margin: 3px 0; list-style: none; }
.gd-fns ol { margin: 0; padding: 0; }
.gd-fns button.lk { border: 0; background: none; padding: 0; font: inherit; color: var(--pri); font-weight: 800; cursor: pointer; text-decoration: underline; }
.gd-ans { display: flex; gap: 6px; align-items: center; margin-top: 8px; }
.gd-ans button { flex: 1; min-width: 0; padding: 7px 0; border-radius: 10px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); font-weight: 900; font-size: 14px; cursor: pointer; }
.gd-ans button[aria-pressed="true"] { background: var(--pri); color: #fff; border-color: var(--pri); }
.gd-ans button.plus { flex: 0 0 44px; font-size: 18px; color: var(--pri); }
.gd-ans button:disabled { opacity: .5; }
.gd-atitle { font-weight: 900; font-size: 14.5px; }
.gd-ameta { font-size: 12px; color: var(--mut); margin-top: 2px; }
.gd-jrow { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; align-items: start; padding: 8px 0; border-bottom: 1px dashed var(--bd); }
.gd-jrow:last-of-type { border-bottom: 0; }
.gd-jsel { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px; align-items: center; }
.gd-jsel select { min-width: 0; width: 100%; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 700; }
.gd-jsel > button { width: 34px; height: 36px; border-radius: 10px; border: 1px solid var(--bd); background: var(--card); color: var(--ink); font-size: 18px; cursor: pointer; }
.gd-jsel > button:disabled { opacity: .35; }
.gd-gen { font-size: 13px; color: var(--mut); white-space: pre-wrap; line-height: 1.6; }
`;

const SEARCH = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
const CLS = { lec: "l", ext: "e" };

/** 각주 하나의 설명 + 이동 단추 */
function FnBody({ f, topics, goLearn }) {
  if (!f) return null;
  if (f.k === "lec") {
    const t = topics.find((x) => x.id === f.topic);
    return (
      <>
        <b>📘 강의 근거 · {lecLabel(f.n)}{t ? ` · ${t.t}` : ""}</b>{f.note}
        <div className="acts"><button onClick={() => goLearn(f)}>📖 학습하기에서 보기</button></div>
      </>
    );
  }
  return (
    <>
      <b>📙 강의 밖 근거 · {f.src}</b>{f.note}
      <div className="acts">
        {f.topic ? <button onClick={() => goLearn(f)}>📖 학습하기에서 보기</button> : null}
        {f.url ? <a href={f.url} target="_blank" rel="noreferrer">🔗 출처 열기</a> : null}
        <a href={SEARCH(f.q || f.src)} target="_blank" rel="noreferrer">🔎 검색</a>
      </div>
    </>
  );
}

function Para({ text, fns, num, pid, bm, onBm, topics, goLearn, M }) {
  const [open, setOpen] = useState(null);
  const parts = jbParts(text);
  return (
    <div className="gd-jrow" id={`jp-${pid}`}>
      <div>
        <p className="gd-jp">
          {parts.map((p, i) => {
            if (p.k === "t") return <M key={i} text={p.x} />;
            const f = fns[p.f], c = CLS[f?.k] || "e";
            return (
              <Fragment key={i}>
                <span className={c === "l" ? "gd-cl" : "gd-ce"}><M text={p.x} /></span>
                <button type="button" className={`gd-fn ${c}`} aria-expanded={open === p.f} aria-label={`각주 ${num[p.f]}`} onClick={() => setOpen(open === p.f ? null : p.f)}>{num[p.f]}</button>
              </Fragment>
            );
          })}
        </p>
        {open && fns[open] ? <div className="gd-pop"><FnBody f={fns[open]} topics={topics} goLearn={goLearn} /></div> : null}
      </div>
      <button type="button" className="gd-bm" aria-pressed={!!bm[pid]} aria-label={bm[pid] ? "책갈피 빼기" : "책갈피"} onClick={() => onBm(pid)}>🔖</button>
    </div>
  );
}

/** + 로 만든 새 안: 꼬리표 달린 문장을 색칠 */
function GenPara({ text, pid, bm, onBm, goLec, M }) {
  const segs = tagSentences(text);
  return (
    <div className="gd-jrow" id={`jp-${pid}`}>
      <p className="gd-jp">
        {segs.map((s, i) => {
          if (!s.tags.length) return <M key={i} text={s.x} />;
          const t = s.tags[0], cls = t.k === "lec" ? "gd-cl" : t.k === "cor" ? "gd-cc" : "gd-ce";
          return (
            <Fragment key={i}>
              <span className={cls}><M text={s.x} /></span>
              {s.tags.map((g, j) => (g.k === "lec"
                ? <button key={j} type="button" className="gd-fn" title={`${lecLabel(g.n)} 학습하기로`} onClick={() => goLec(g.n)}>{g.n}강</button>
                : <span key={j} className={`gd-fn ${g.k === "cor" ? "c" : "e"}`} style={{ cursor: "default" }}>{g.k === "cor" ? "코퍼스" : "보충"}</span>))}
            </Fragment>
          );
        })}
      </p>
      <button type="button" className="gd-bm" aria-pressed={!!bm[pid]} aria-label={bm[pid] ? "책갈피 빼기" : "책갈피"} onClick={() => onBm(pid)}>🔖</button>
    </div>
  );
}

export function useJbx() {
  const [jbx, setJbx] = useState(() => readJSON(JBX_KEY, {}));
  const save = (qid, v) => setJbx((all) => { const n = { ...all }; if (v) n[qid] = v; else delete n[qid]; writeJSON(JBX_KEY, n); return n; });
  return [jbx, save];
}

/** 위 고정 막대에 들어가는 문항 고르기 + 안 전환 */
export function JokboBar({ items, q, a, go, gen, busy, onPlus }) {
  const i = items.findIndex((x) => x.id === q.id);
  const keys = [...q.ans.map((x) => x.k), ...(gen ? ["D"] : [])];
  return (
    <>
      <div className="gd-jsel">
        <button disabled={i <= 0} aria-label="이전 문항" onClick={() => go({ q: items[i - 1].id, a: "A" })}>‹</button>
        <select value={q.id} onChange={(e) => go({ q: e.target.value, a: "A" })} aria-label="족보 문항">
          {items.map((x) => <option key={x.id} value={x.id}>{x.n}. {x.imp ? "⭐ " : ""}{x.t}</option>)}
        </select>
        <button disabled={i >= items.length - 1} aria-label="다음 문항" onClick={() => go({ q: items[i + 1].id, a: "A" })}>›</button>
      </div>
      <div className="gd-ans" role="group" aria-label="답안 고르기">
        {keys.map((k) => <button key={k} aria-pressed={a === k} onClick={() => go({ a: k }, { push: false })}>{k}안</button>)}
        <button className="plus" disabled={busy} aria-label="내 코퍼스로 새 안 만들기" title="돌아보기 책갈피 · 생각하기 노트로 새 안 만들기" onClick={onPlus}>＋</button>
      </div>
    </>
  );
}

export function Jokbo({ q, a, topics, bm, onBm, go, goLearn, M, gen, genLive, err }) {
  const fns = q.fn || {};
  const ans = q.ans.find((x) => x.k === a);
  const showGen = a === "D" && (gen || genLive);
  const order = useMemo(() => (ans ? jbOrder(ans.p) : []), [ans]);
  const num = useMemo(() => Object.fromEntries(order.map((k, i) => [k, i + 1])), [order]);
  const goLec = (n) => go({ t: "learn", v: "glance", l: n });

  return (
    <>
      <div className="sc-card">
        <span className="sc-num">📜 족보 {q.n}{q.imp ? " · ⭐ 중요" : ""}</span>
        <div className="gd-jq">{q.t}</div>
        <div className="gd-q" style={{ marginTop: 6 }}>{q.q}</div>
        {q.guess ? <div className="gd-jguess">ⓘ {q.guess}</div> : null}
        <div className="gd-leg"><span><i className="gd-cl">파랑</i> 강의 자료 근거</span><span><i className="gd-ce">주황</i> 강의 밖 근거</span>{showGen ? <span><i className="gd-cc">초록</i> 내 코퍼스</span> : null}<span>숫자를 누르면 출처</span></div>
      </div>
      {err ? <div className="gd-err">⚠ {err}</div> : null}
      {showGen ? (
        <div className="sc-card" style={{ marginTop: 10 }}>
          {genLive != null ? (
            <><div className="gd-atitle">D안 · 내 코퍼스로 쓰는 중…</div><div className="gd-gen" style={{ marginTop: 8 }}>{genLive}</div><div className="gd-busy">쓰는 중</div></>
          ) : (() => {
            const d = draftParts(gen.text);
            const chars = d.paras.join("").replace(/\s*\[(?:\d{1,2}강|코퍼스|보충)\]/gu, "").length;
            return (
              <>
                <div className="gd-atitle">D안 · {d.title || "내 코퍼스로 쓴 안"}</div>
                <div className="gd-ameta">{chars.toLocaleString()}자 · 손글씨 A4 약 {a4Pages(chars)}쪽 · {new Date(gen.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" })}에 만듦 · AI 작성(사실 확인 필요)</div>
                <div style={{ marginTop: 6 }}>{d.paras.map((p, i) => <GenPara key={`${gen.at}-${i}`} text={p} pid={jbBmId(q.id, "D", i)} bm={bm} onBm={onBm} goLec={goLec} M={M} />)}</div>
              </>
            );
          })()}
        </div>
      ) : ans ? (
        <div className="sc-card" style={{ marginTop: 10 }}>
          <div className="gd-atitle">{ans.k}안 · {ans.t}</div>
          <div className="gd-ameta">{jbPlain(ans.p).length.toLocaleString()}자 · 손글씨 A4 약 {a4Pages(jbPlain(ans.p).length)}쪽 · 각주 {order.length}개</div>
          <div style={{ marginTop: 6 }}>
            {ans.p.map((p, i) => <Para key={`${q.id}-${a}-${i}`} text={p} fns={fns} num={num} pid={jbBmId(q.id, a, i)} bm={bm} onBm={onBm} topics={topics} goLearn={goLearn} M={M} />)}
          </div>
          <div className="gd-fns">
            <h5>각주</h5>
            <ol>
              {order.map((k) => {
                const f = fns[k];
                if (!f) return null;
                return (
                  <li key={k}>
                    <span className={`gd-fn ${CLS[f.k] || "e"}`} style={{ cursor: "default" }}>{num[k]}</span>{" "}
                    {f.k === "lec"
                      ? <><button className="lk" onClick={() => goLearn(f)}>{lecLabel(f.n)}{topics.find((x) => x.id === f.topic) ? ` · ${topics.find((x) => x.id === f.topic).t}` : ""}</button> — {f.note}</>
                      : f.topic ? <><button className="lk" onClick={() => goLearn(f)}>{f.src}</button> — {f.note}</>
                      : <>{f.url ? <a href={f.url} target="_blank" rel="noreferrer">{f.src}</a> : <a href={SEARCH(f.q || f.src)} target="_blank" rel="noreferrer">{f.src}</a>} — {f.note}</>}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      ) : <div className="sc-card sc-note" style={{ marginTop: 10 }}>＋ 를 누르면 돌아보기 책갈피와 생각하기 노트로 새 안을 만들어요.</div>}
    </>
  );
}

/** 돌아보기 — 족보 단락 책갈피 */
export function JokboReview({ items, jbx, bm, onBm, go, M }) {
  const rows = [];
  for (const id of Object.keys(bm).sort((x, y) => bm[x] - bm[y])) {
    const m = id.match(/^jb-(.+)-([A-D])-(\d+)$/u);
    if (!m) continue;
    const q = items.find((x) => x.id === m[1]);
    if (!q) continue;
    let text = null;
    if (m[2] === "D") { const g = jbx[q.id]; if (g) text = draftParts(g.text).paras[+m[3]]?.replace(/\s*\[(?:\d{1,2}강|코퍼스|보충)\]/gu, "") ?? null; }
    else { const p = q.ans.find((x) => x.k === m[2])?.p[+m[3]]; if (p) text = jbParts(p).map((x) => x.x).join(""); }
    if (text != null) rows.push({ id, q, a: m[2], i: +m[3], text });
  }
  if (!rows.length) return null;
  const byQ = [];
  for (const r of rows) { let g = byQ.find((x) => x.q.id === r.q.id); if (!g) { g = { q: r.q, list: [] }; byQ.push(g); } g.list.push(r); }
  return byQ.map(({ q, list }) => (
    <div key={q.id}>
      <div className="gd-thd"><b>📜 족보 {q.n} · {q.t}</b><button className="gd-open" onClick={() => go({ t: "jokbo", q: q.id, a: list[0].a })}>족보로 ›</button></div>
      <div className="sc-card" style={{ marginTop: 6 }}>
        {list.map((r) => (
          <div key={r.id} className="gd-p">
            <div className="tx"><span className="gd-lec">{r.a}안 {r.i + 1}단락</span><M text={r.text} /></div>
            <button type="button" className="gd-bm" aria-pressed="true" aria-label="책갈피 빼기" onClick={() => onBm(r.id)}>🔖</button>
          </div>
        ))}
      </div>
    </div>
  ));
}

/** + 버튼에 보낼 코퍼스: 생각하기(동의한 정리 · 꾸러미) → 책갈피한 배경 · 족보 단락 */
export function buildCorpus({ notes, topics, bm, items, jbx }) {
  const out = [];
  for (const [tid, n] of Object.entries(notes || {})) {
    const t = topics.find((x) => x.id === tid);
    const head = t ? `[생각하기 · ${t.t}] ` : "[생각하기] ";
    if (n.sum?.status === "agreed" && n.sum.text) out.push(head + "동의한 정리: " + n.sum.text);
    for (const b of n.bundles || []) out.push(head + b.text);
  }
  for (const id of Object.keys(bm).sort((x, y) => bm[y] - bm[x])) {
    const t = topics.find((x) => x.bg.some((b) => b.id === id));
    if (t) { const b = t.bg.find((x) => x.id === id); out.push(`[책갈피 · ${t.t}] ${b.x}`); continue; }
    const m = id.match(/^jb-(.+)-([A-C])-(\d+)$/u);
    const q = m && items.find((x) => x.id === m[1]);
    const p = q?.ans.find((x) => x.k === m[2])?.p[+m[3]];
    if (p) out.push(`[족보 책갈피 · ${q.t}] ${jbParts(p).map((x) => x.x).join("")}`);
  }
  void jbx;
  return out.slice(0, 40);
}
