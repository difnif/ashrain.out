// ashrain.out — 나의 방학숙제 진척도 (#/hw/progress, Park 2026-12-24)
// 이름만 넣으면: 나이테(프린트마다 테 하나 · 한가운데 푼 문항 %) · 고사성어 · 정답률 · 틀린 유형 · 방학이 몇 % 지났나 · 채점 기록 수직선(점을 누르면 말풍선).
import { useEffect, useMemo, useState } from "react";
import SolveShell from "../solve/SolveShell";
import { deskCall, ls, NAME_KEY } from "../../lib/hwapi";
import { fmtCode } from "../../lib/testmaker";
import { ringsOf } from "../../lib/hwprogress";

const CSS = `
.hp-f { display:flex; gap:8px; }
.hp-f input { flex:1; min-width:0; font-size:17px; font-weight:800; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; }
.hp-ring { display:block; width:min(280px, 78vw); height:auto; margin:4px auto 6px; }
.hp-id { text-align:center; padding:4px 0 2px; }
.hp-id .han { font-size:27px; font-weight:800; letter-spacing:3px; line-height:1.35; }
.hp-id .ko { font-size:14px; font-weight:800; color:var(--accent); margin-top:2px; }
.hp-id .mean { font-size:13px; color:var(--muted); margin-top:2px; }
.hp-id .say { font-size:14px; line-height:1.65; margin:10px 0 0; word-break:keep-all; }
.hp-st { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-top:12px; }
.hp-st div { padding:10px 6px; border-radius:12px; background:var(--surface2); border:1px solid var(--border); text-align:center; }
.hp-st b { display:block; font-size:18px; font-weight:800; }
.hp-st span { font-size:11.5px; color:var(--muted); }
.hp-h { font-size:14.5px; font-weight:800; margin:0 0 8px; }
.hp-bar { height:14px; border-radius:999px; background:var(--surface2); border:1px solid var(--border); overflow:hidden; }
.hp-bar i { display:block; height:100%; background:var(--accent); border-radius:999px; }
.hp-bar.wood i { background:#a9713c; }
.hp-m { font-size:12.5px; color:var(--muted); margin:6px 0 0; line-height:1.6; }
.hp-tl { position:relative; height:104px; margin:6px 10px 0; }
.hp-tl .ax { position:absolute; left:0; right:0; top:66px; height:3px; background:var(--border); border-radius:3px; }
.hp-tl .vac { position:absolute; top:60px; height:15px; background:color-mix(in srgb, var(--accent) 22%, transparent); border-radius:8px; }
.hp-tl .tk { position:absolute; top:82px; font-size:10.5px; color:var(--muted); transform:translateX(-50%); white-space:nowrap; }
.hp-tl .now { position:absolute; top:6px; width:2px; height:77px; opacity:.55; background:var(--bad); }
.hp-tl button { position:absolute; width:26px; height:26px; margin:-13px 0 0 -13px; border-radius:50%; border:none; background:none; padding:0; cursor:pointer; }
.hp-tl button i { display:block; width:14px; height:14px; margin:6px; border-radius:50%; background:var(--accent); border:2px solid var(--surface); box-shadow:0 0 0 1.5px var(--accent); }
.hp-tl button.r2 i { background:var(--surface); }
.hp-tl button.t i { background:var(--muted); box-shadow:0 0 0 1.5px var(--muted); }
.hp-tl button.on i { transform:scale(1.35); }
.hp-bub { position:relative; margin:8px 0 0; padding:10px 12px; border-radius:12px; background:var(--surface2); border:1.5px solid var(--accent); font-size:13px; line-height:1.6; word-break:keep-all; }
.hp-lg { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:11.5px; color:var(--muted); margin-top:6px; }
.hp-lg i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:4px; background:var(--accent); box-shadow:0 0 0 1.5px var(--accent); vertical-align:-1px; }
.hp-lg i.r2 { background:var(--surface); } .hp-lg i.t { background:var(--muted); box-shadow:0 0 0 1.5px var(--muted); }
.hp-p { padding:11px 0; border-top:1px solid var(--border); }
.hp-p:first-of-type { border-top:none; padding-top:2px; }
.hp-p h4 { margin:0 0 6px; font-size:14px; font-weight:800; display:flex; gap:8px; justify-content:space-between; align-items:baseline; }
.hp-p h4 small { font-size:11.5px; color:var(--muted); font-weight:500; white-space:nowrap; }
.hp-w { font-size:12.5px; line-height:1.7; margin:6px 0 0; overflow-wrap:anywhere; }
.hp-w b { color:var(--bad); } .hp-w.g b { color:var(--good); }
.hp-tp { display:flex; justify-content:space-between; gap:10px; font-size:13px; padding:7px 0; border-top:1px solid var(--border); }
.hp-tp:first-of-type { border-top:none; }
`;
const when = (iso) => { const d = new Date(Date.parse(iso) + 9 * 3600e3), h = d.getUTCHours(); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${d.getUTCMinutes() ? ` ${d.getUTCMinutes()}분` : ""}`; };
const mdOf = (t) => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const kst = (d, end) => Date.parse(`${d}T${end ? "23:59:59" : "00:00:00"}+09:00`);
const STAGE = { new: "아직 안 함", open: "하는 중", retry: "오답 풀이 남음", done: "끝!" };

function Rings({ prints, pct }) {
  const rings = useMemo(() => ringsOf(prints), [prints]);
  const C = 140;
  return (
    <svg className="hp-ring" viewBox="0 0 280 280" role="img" aria-label={`나이테 — 전체 문항의 ${pct}%를 풀었어요`}>
      <circle cx={C} cy={C} r="126" fill="none" stroke="#7a5230" strokeWidth="7" opacity=".85" />
      <circle cx={C} cy={C} r="121" fill="#f3e3c8" opacity=".5" />
      {rings.map((g) => {
        const L = 2 * Math.PI * g.r;
        return (
          <g key={g.code} transform={`translate(${C} ${C}) scale(${g.wobble} ${1 / g.wobble}) rotate(-90)`}>
            <circle r={g.r} fill="none" stroke="#b08a5a" strokeOpacity=".22" strokeWidth={g.w} />
            {g.done > 0 && <circle r={g.r} fill="none" stroke="#c99a62" strokeWidth={g.w} strokeDasharray={`${L * g.done} ${L}`} />}
            {g.ok > 0 && <circle r={g.r} fill="none" stroke="#8a5a2b" strokeWidth={Math.max(2, g.w * 0.55)} strokeDasharray={`${L * g.ok} ${L}`} />}
          </g>
        );
      })}
      <circle cx={C} cy={C} r="31" fill="#f7ecd9" stroke="#8a5a2b" strokeWidth="2" />
      <text x={C} y={C + 3} textAnchor="middle" fontSize="23" fontWeight="800" fill="#4a2f14">{pct}%</text>
      <text x={C} y={C + 18} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#7a5230">풀었어요</text>
    </svg>
  );
}

function Timeline({ events, vacation, now }) {
  const [on, setOn] = useState(-1);
  const a = Math.min(kst(vacation.from) - 86400e3, ...events.map((e) => Date.parse(e.at) - 6 * 3600e3)), b = Math.max(kst(vacation.to, true) + 86400e3, now, ...events.map((e) => Date.parse(e.at) + 6 * 3600e3));
  const xn = (t) => Math.max(0, Math.min(100, (100 * (t - a)) / (b - a))), x = (t) => `${xn(t)}%`;
  const lanes = [], lane = events.map((ev) => { const v = xn(Date.parse(ev.at)); let k = 0; while (k < 5 && lanes[k] != null && v - lanes[k] < 4.5) k++; lanes[k] = v; return k; });      // 가까운 점은 위로 쌓음
  const ticks = [kst(vacation.from), kst(vacation.to)];
  const e = events[on];
  return (
    <>
      <div className="hp-tl">
        <div className="vac" style={{ left: x(kst(vacation.from)), right: `calc(100% - ${x(kst(vacation.to, true))})` }} />
        <div className="ax" />
        {now > a && now < b && <div className="now" style={{ left: x(now) }} title="지금" />}
        {ticks.map((t) => <span key={t} className="tk" style={{ left: x(t) }}>{mdOf(t)}</span>)}
        {events.map((ev, k) => (
          <button key={k} type="button" className={`${ev.by === "teacher" ? "t" : ev.round > 1 ? "r2" : ""} ${k === on ? "on" : ""}`} style={{ left: x(Date.parse(ev.at)), top: 67 - lane[k] * 13 }}
            aria-label={`${when(ev.at)} ${ev.title} ${ev.round}차 채점`} aria-expanded={k === on} onClick={() => setOn(k === on ? -1 : k)}><i /></button>
        ))}
      </div>
      <div className="hp-lg"><span><i />1차 채점</span><span><i className="r2" />2차 · 3차 채점</span><span><i className="t" />선생님이 채점</span><span>색 띠 = 학원 방학 · 빨간 줄 = 지금</span></div>
      {e ? <div className="hp-bub" role="status"><b>{when(e.at)}</b><br />{e.title} ({fmtCode(e.code)}) · <b>{e.round}차 채점</b>{e.by === "teacher" ? " (선생님)" : ""}<br />{e.n}문항을 매겨 {e.ok}문항 맞았어요.</div>
        : <p className="hp-m">{events.length ? "점을 누르면 그때의 채점 내용이 보여요." : "아직 채점받은 기록이 없어요. 첫 채점을 받으면 여기에 점이 찍혀요."}</p>}
    </>
  );
}

export default function HwProgress() {
  const [name, setName] = useState(() => ls.get(NAME_KEY));
  const [d, setD] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function load(nm = name) {
    const v = String(nm || "").trim();
    if (v.length < 2 || busy) return;
    setBusy(true); setErr("");
    try { const j = await deskCall("progress", { name: v }); ls.set(NAME_KEY, v); setD(j); }
    catch (e) { setD(null); setErr(e.message); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (String(name || "").trim().length >= 2) load(name); /* 넣어 둔 이름이 있으면 바로 */ }, []);      // eslint-disable-line react-hooks/exhaustive-deps
  const t = d?.total;
  return (
    <SolveShell title="나의 방학숙제 진척도" back="#/hw" sub="">
      <style>{CSS}</style>
      {!d && (
        <div className="sv-card">
          <form className="hp-f" onSubmit={(e) => { e.preventDefault(); load(); }}>
            <input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="내 이름 (성까지)" autoComplete="name" maxLength={30} aria-label="내 이름" />
            <button className="sv-btn pri" type="submit" disabled={String(name || "").trim().length < 2 || busy}>{busy ? "보는 중…" : "보기"}</button>
          </form>
          {err && <p className="sv-small" role="alert" style={{ marginTop: 9, color: "var(--bad)", lineHeight: 1.6 }}>{err}</p>}
        </div>
      )}
      {d && !d.prints.length && <div className="sv-card"><p className="hp-m" style={{ margin: 0 }}>{d.name} 학생에게 나간 방학 숙제를 찾지 못했어요. 선생님께 알려 주세요.</p></div>}
      {d && d.prints.length > 0 && (
        <>
          <div className="sv-card">
            <p className="hp-m" style={{ margin: "0 0 2px", textAlign: "center" }}>{d.name} · 프린트 {d.prints.length}장 · {t.n}문항 <button type="button" style={{ background: "none", border: "none", padding: "0 0 0 4px", color: "var(--accent)", fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", cursor: "pointer" }} onClick={() => setD(null)}>이름 바꾸기</button></p>
            <Rings prints={d.prints} pct={t.solvedPct} />
            <p className="hp-m" style={{ margin: "0 0 8px", textAlign: "center" }}>테 하나가 프린트 한 장이에요. 푼 만큼 테가 돌고, 맞은 만큼 진해져요.</p>
            <div className="hp-id"><div className="han">{d.idiom.han}</div><div className="ko">{d.idiom.ko}</div><div className="mean">{d.idiom.mean}</div><p className="say">{d.idiom.say}</p></div>
            <div className="hp-st">
              <div><b>{t.solved}/{t.n}</b><span>푼 문항</span></div><div><b>{t.solved ? `${t.okRate}%` : "–"}</b><span>정답률(지금)</span></div><div><b>{t.solved ? `${t.wrongRate}%` : "–"}</b><span>오답률(지금)</span></div>
              <div><b>{t.firstN ? `${t.firstRate}%` : "–"}</b><span>처음 풀 때 정답률</span></div><div><b>{t.fixed}</b><span>다시 풀어 고친 문항</span></div><div><b>{t.wrong}</b><span>아직 틀린 문항</span></div>
            </div>
          </div>
          <div className="sv-card">
            <h3 className="hp-h">채점 기록</h3>
            <Timeline events={d.events} vacation={d.vacation} now={Date.now()} />
          </div>
          {d.topics.length > 0 && (
            <div className="sv-card">
              <h3 className="hp-h">많이 틀린 유형</h3>
              {d.topics.map((x) => <div key={x.topic} className="hp-tp"><span>{x.topic}</span><b style={{ whiteSpace: "nowrap" }}>{x.n}문항{x.left ? ` · ${x.left} 남음` : " · 다 고침"}</b></div>)}
            </div>
          )}
          <div className="sv-card">
            <h3 className="hp-h">프린트마다</h3>
            {d.prints.map((p) => (
              <div key={p.code} className="hp-p">
                <h4><span>{p.title}</span><small>{fmtCode(p.code)} · {STAGE[p.stage]}</small></h4>
                <div className="hp-bar wood" role="img" aria-label={`${p.n}문항 중 ${p.solved}문항 풂`}><i style={{ width: `${p.n ? (100 * p.solved) / p.n : 0}%` }} /></div>
                <p className="hp-m">{p.n}문항 중 {p.solved}문항 풀고 {p.ok}문항 맞음{p.rounds > 1 ? ` · ${p.rounds}차까지 채점` : ""}</p>
                {p.wrongs.length > 0 && <p className="hp-w"><b>아직 틀린 문항</b> {p.wrongs.map((w) => `${w.label}번${w.tries > 1 ? `(${w.tries}번 틀림)` : ""}${w.topic ? ` ${w.topic}` : ""}`).join(" · ")}</p>}
                {p.fixeds.length > 0 && <p className="hp-w g"><b>다시 풀어 고친 문항</b> {p.fixeds.map((l) => `${l}번`).join(", ")}</p>}
                {p.stage !== "done" && <a className="sv-btn ghost" style={{ display: "inline-block", marginTop: 8, textDecoration: "none" }} href={`#/hw/check/${p.code}`}>이 숙제 열기</a>}
              </div>
            ))}
          </div>
          <div className="sv-card">
            <h3 className="hp-h">학원 방학 {d.vacation.pct}% 지났어요</h3>
            <div className="hp-bar" role="img" aria-label={`방학이 ${d.vacation.pct}% 지났어요`}><i style={{ width: `${d.vacation.pct}%` }} /></div>
            <p className="hp-m">12월 25일 ~ 1월 1일 · 숙제는 {t.solvedPct}% 풀었어요.</p>
          </div>
        </>
      )}
    </SolveShell>
  );
}
