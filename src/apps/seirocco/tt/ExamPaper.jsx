// 강사도구 — 앱 시험 시험지 인쇄 (#/tt/paper/<코드>, 2026-12-07)
// exam_sets(학생앱 응시 · 시험 만들기)의 문항을 앱 화면과 같은 렌더러(ItemQuestion · 도형)로 A4 시험지에 그린다 → 브라우저 인쇄.
// 프린트 규칙: 모든 쪽 오른쪽 위 「코드 XXX-XXX」 회색 작은 글씨 · 앱 표기는 @ashrain.out · 흑백 인쇄 기준 · 저장본에 학생 이름 없음(이름 칸만).
import { useEffect, useMemo, useState } from "react";
import { getExamSet } from "../../../lib/examsets";
import { fmtCode, LEVEL_NAME } from "../../../lib/testmaker";
import { correctAnswerText } from "../../../lib/setplay";
import ItemQuestion from "../../../components/ItemQuestion";
import "../../../components/item.css";

const CSS = `
.xp-bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:0 0 12px; }
.xp-bar label { display:flex; gap:4px; align-items:center; font-size:13px; }
.xp-paper { background:#fff; color:#111; --text:#111; --muted:#555; --border:#999; --surface:#fff; --surface2:#f4f4f4; --surface3:#e8e8e8; --accent:#111;
  width:210mm; max-width:100%; margin:0 auto; box-shadow:0 1px 6px rgba(0,0,0,.18); padding:12mm 12mm 14mm; box-sizing:border-box; position:relative; font-size:13px; }
.xp-code { position:absolute; right:12mm; top:6mm; font-size:8pt; color:#888; letter-spacing:.5px; }
.xp-head { display:flex; align-items:flex-end; gap:12px; border-bottom:2px solid #111; padding-bottom:6px; margin-bottom:10px; }
.xp-head h1 { font-size:19px; margin:0; flex:1; }
.xp-head .nm { font-size:13px; white-space:nowrap; }
.xp-meta { font-size:11.5px; color:#444; margin:-4px 0 10px; }
.xp-cols { column-count:2; column-gap:9mm; column-rule:1px solid #ccc; }
.xp-cols.one { column-count:1; }
.xp-item { break-inside:avoid; page-break-inside:avoid; margin:0 0 14px; padding-bottom:6px; }
.xp-item .iq-no { background:#111 !important; color:#fff !important; }
.xp-item .xp-tag { font-size:10px; color:#666; margin-left:6px; }
.xp-space { height:var(--xp-space, 18mm); }
.xp-foot { margin-top:8px; font-size:9pt; color:#777; display:flex; justify-content:space-between; }
.xp-ans { break-before:page; page-break-before:always; margin-top:14mm; }
.xp-ans table { width:100%; border-collapse:collapse; font-size:12px; }
.xp-ans td, .xp-ans th { border:1px solid #999; padding:4px 6px; text-align:left; vertical-align:top; }
.xp-ans th { background:#eee; }
@media print {
  @page { size:A4; margin:10mm; }
  body.xp-printing * { visibility:hidden !important; }
  body.xp-printing .xp-paper, body.xp-printing .xp-paper * { visibility:visible !important; }
  body.xp-printing .xp-paper { position:absolute; left:0; top:0; width:100%; box-shadow:none; padding:0; }
  body.xp-printing .xp-code { top:-4mm; right:0; }
}
`;

export default function ExamPaper({ code, toast }) {
  const [st, setSt] = useState({ loading: true });
  const [opt, setOpt] = useState({ cols: 2, answers: true, meta: false, space: 18, name: "" });
  useEffect(() => {
    let alive = true;
    getExamSet(code).then((set) => { if (alive) setSt(set ? { set } : { err: `${fmtCode(code)} — 앱 시험에 없는 코드예요` }); })
      .catch((e) => { if (alive) setSt({ err: e.message || "불러오지 못했어요" }); });
    document.body.classList.add("xp-printing");
    return () => { alive = false; document.body.classList.remove("xp-printing"); };
  }, [code]);
  const items = useMemo(() => (st.set ? st.set.items || [] : []), [st.set]);
  if (st.loading && !st.set && !st.err) return <div className="card"><span className="busy"></span>시험지를 그리는 중…</div>;
  if (st.err) return <div className="card"><h2>시험지를 그리지 못했어요</h2><p className="sub">{st.err}</p><a className="btn ghost" href="#/tt/maker">시험 만들기로</a></div>;
  const set = st.set;
  const min = Number(set.settings?.minutes) || 0;
  const today = new Date().toLocaleDateString("ko-KR");
  return (
    <>
      <style>{CSS}</style>
      <div className="card xp-bar">
        <b>시험지 인쇄</b>
        <span className="code">{fmtCode(set.code)}</span>
        <label><input type="radio" checked={opt.cols === 2} onChange={() => setOpt({ ...opt, cols: 2 })} />2단</label>
        <label><input type="radio" checked={opt.cols === 1} onChange={() => setOpt({ ...opt, cols: 1 })} />1단</label>
        <label>풀이 칸 <input type="range" min="0" max="60" step="6" value={opt.space} onChange={(e) => setOpt({ ...opt, space: +e.target.value })} /></label>
        <label><input type="checkbox" checked={opt.answers} onChange={(e) => setOpt({ ...opt, answers: e.target.checked })} />정답지 붙이기</label>
        <label><input type="checkbox" checked={opt.meta} onChange={(e) => setOpt({ ...opt, meta: e.target.checked })} />난이도 표시(강사용)</label>
        <label>이름 <input className="tin" style={{ width: 90 }} value={opt.name} onChange={(e) => setOpt({ ...opt, name: e.target.value })} placeholder="(빈칸)" /></label>
        <button className="btn" onClick={() => window.print()}>🖨 인쇄</button>
        <a className="btn ghost small" href={`#/tt/grade/${set.code}`}>채점 열기</a>
      </div>
      <div className="xp-paper" style={{ "--xp-space": `${opt.space}mm` }}>
        <div className="xp-code">코드 {fmtCode(set.code)}</div>
        <div className="xp-head">
          <h1>{set.title || "시험"}</h1>
          <span className="nm">이름 {opt.name ? <b>{opt.name}</b> : "________"}</span>
        </div>
        <div className="xp-meta">{items.length}문항{min ? ` · ${min}분` : ""} · {today}</div>
        <div className={"xp-cols" + (opt.cols === 1 ? " one" : "")}>
          {items.map((it, i) => (
            <div className="xp-item" key={it.id}>
              <ItemQuestion item={it} index={i} print compact figWidth={opt.cols === 1 ? 360 : 280} />
              {opt.meta && <div className="xp-tag">난이도 {LEVEL_NAME[it.difficulty] || it.difficulty}</div>}
              {it.qtype !== "choice" && opt.space > 0 && <div className="xp-space" />}
            </div>
          ))}
        </div>
        <div className="xp-foot"><span>@ashrain.out</span><span>코드 {fmtCode(set.code)}</span></div>
        {opt.answers && (
          <div className="xp-ans">
            <div className="xp-head"><h1>{set.title || "시험"} — 정답</h1><span className="nm">코드 {fmtCode(set.code)}</span></div>
            <table><thead><tr><th style={{ width: 40 }}>번호</th><th>정답</th><th style={{ width: 70 }}>난이도</th></tr></thead>
              <tbody>{items.map((it, i) => <tr key={it.id}><td>{i + 1}</td><td>{correctAnswerText(it)}</td><td>{LEVEL_NAME[it.difficulty] || ""}</td></tr>)}</tbody></table>
            <div className="xp-foot"><span>@ashrain.out</span><span>코드 {fmtCode(set.code)}</span></div>
          </div>
        )}
      </div>
    </>
  );
}
