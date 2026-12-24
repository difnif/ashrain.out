// ashrain.out — 방학 숙제 첫 화면(#/hw) · 여러 차 채점 숙제 (#/hw/check/<코드>[/grade | /solve | /help | /ask]) (Park 2026-12-23 · /ask 12-24)
//   QR 은 모든 숙제가 하나(#/hw) — 어느 QR 로 들어와도 프린트 코드를 넣으면 그 숙제의 채점 · 개념 설명이 열린다. 코드가 든 주소(#/hw/check/<코드>)면 코드를 미리 넣어 둔다.
//   ① 이름 · 코드(로그인했고 코드가 든 주소면 이름만) → 확인: 선생님 명단에 없으면 「다시 입력」, 있으면 로그인할지 물어봄(안 해도 됨).
//      로그인한 계정의 가입 이름과 다르면 「한 번 더 확인」 안내만 띄우고 닫는다(막지 않음 — 다시 확인을 누르면 그대로 진행).
//   ② 푼 쪽을 찍어 1차 채점(AskGrade desk) → 맞음 · 틀림만(정답은 안 보여 줌) → 틀린 문항만 2차 · 3차 …(빈 종이에 번호와 답만 적어도 됨)
//   ③ 다 맞으면 오답 풀이 끝 — 선생님께 알림이 가고(서버가 강사도구 「알림」에 적음), 이어진 프린트가 열린다.
//      앱에서 여는 프린트(hw.sheet · hw.screen)는 문제지 내려받기 · 화면으로 풀기(HwSolve)까지.
//   여러 차가 아닌 숙제면 「숙제 검사」 · 「질문하기」 두 갈래로 보낸다.
//   문제마다 푸는 방법 대신 「개념 · 예제 보기」(HwHelp). 몇 차인지 · 잠금은 서버가 강사도구 채점 기록으로 정한다(api/_lib/gradereq.js op desk).
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import SolveShell, { useToast } from "../solve/SolveShell";
import HwHelp from "./HwHelp";
import HwAsk from "./HwAsk";
import HwSolve from "./HwSolve";
import { supabase } from "../../supabaseClient";
import CodeBoxes from "../../components/CodeBoxes";
import { normCode, fmtCode } from "../../lib/testmaker";
import { normName, studentWhy } from "../../lib/gradereq";
import { radHtml, RAD_CSS } from "../../lib/radical";
import { groupLabels, untilKo, daysLeft, setBack, clearBack, roundChips } from "../../lib/hwdesk";
import { deskCall, ls, NAME_KEY } from "../../lib/hwapi";

const AskGrade = lazy(() => import("../photo/AskGrade"));
const HwSolution = lazy(() => import("./HwSolution"));

const CSS = `
.hk-f { display:flex; flex-direction:column; gap:10px; }
.hk-f label { display:flex; flex-direction:column; gap:5px; font-size:12.5px; font-weight:800; color:var(--muted); }
.hk-f input { font-size:17px; font-weight:800; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; min-width:0; }
.hk-f input::placeholder { letter-spacing:0; font-size:13.5px; font-weight:600; color:var(--muted); }
.hk-t { font-size:17px; font-weight:800; line-height:1.45; margin:0 0 4px; word-break:keep-all; }
.hk-m { font-size:12.5px; color:var(--muted); line-height:1.6; }
.hk-due { margin-top:10px; padding:10px 12px; border-radius:12px; font-size:13.5px; line-height:1.65; background: color-mix(in srgb, #F59E0B 13%, var(--surface2)); border:1px solid color-mix(in srgb, #F59E0B 45%, var(--border)); word-break:keep-all; }
.hk-rd { display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 10px; }
.hk-rd span { flex:0 0 auto; min-width:76px; box-sizing:border-box; text-align:center; padding:8px 12px; border-radius:11px; font-size:13px; font-weight:800; border:1.5px solid var(--border); background:var(--surface2); color:var(--muted); }
.hk-rd span.on { border-color:var(--accent); color:var(--text); background: color-mix(in srgb, var(--accent) 12%, var(--surface2)); }
.hk-rd span.ok { border-color: color-mix(in srgb, var(--good) 55%, var(--border)); color:var(--good); background: color-mix(in srgb, var(--good) 10%, var(--surface2)); }
.hk-bar { height:9px; border-radius:5px; background:var(--surface3); overflow:hidden; margin:4px 0 8px; }
.hk-bar i { display:block; height:100%; background:var(--good); border-radius:5px; }
.hk-now { font-size:15px; font-weight:800; line-height:1.6; margin:0 0 4px; word-break:keep-all; }
.hk-nos { font-size:14px; line-height:1.75; margin:6px 0 0; padding:9px 11px; border-radius:11px; background:var(--surface2); border:1px solid var(--border); overflow-wrap:anywhere; }
.hk-tip { font-size:13px; line-height:1.7; color:var(--text); margin:9px 0 0; word-break:keep-all; }
.hk-go { display:flex; flex-direction:column; gap:8px; margin-top:12px; }
.hk-row { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:14px; border-radius:14px; border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; cursor:pointer; text-decoration:none; box-sizing:border-box; margin-bottom:10px; }
.hk-row:disabled { cursor:default; opacity:.75; }
.hk-row .ic { font-size:25px; flex:none; }
.hk-row span.x { flex:1; min-width:0; }
.hk-row b { display:block; font-size:15px; line-height:1.45; word-break:keep-all; }
.hk-row small { display:block; font-size:12.5px; color:var(--muted); line-height:1.55; margin-top:2px; word-break:keep-all; }
.hk-row .ar { color:var(--muted); font-size:18px; flex:none; }
.hk-two { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px; }
.hk-files { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:12px 14px; border-radius:14px; border:1.5px solid var(--border); background:var(--surface); margin-bottom:10px; font-size:13.5px; }
.hk-files b { width:100%; font-size:14px; }
.hk-files span { display:inline-flex; border:1.5px solid var(--border); border-radius:11px; overflow:hidden; }
.hk-files a { padding:9px 11px; color:var(--text); font-weight:800; text-decoration:none; background:var(--surface2); }
.hk-files a + a { border-left:1.5px solid var(--border); }
.hk-two a { display:flex; align-items:center; justify-content:center; gap:6px; padding:13px 8px; border-radius:13px; border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-size:14px; font-weight:800; text-decoration:none; }
.hk-or { text-align:center; font-size:12.5px; color:var(--muted); margin:4px 0 10px; }
.hk-dim { position:fixed; inset:0; background:rgba(0,0,0,.5); z-index:60; display:flex; align-items:center; justify-content:center; padding:20px; }
.hk-box { width:100%; max-width:360px; background:var(--surface); color:var(--text); border:1px solid var(--border); border-radius:18px; padding:20px 18px 16px; }
.hk-box h2 { margin:0 0 8px; font-size:17px; line-height:1.5; word-break:keep-all; }
.hk-box p { margin:0 0 14px; font-size:14px; line-height:1.7; word-break:keep-all; }
.hk-box .b { display:flex; flex-direction:column; gap:8px; }
.hk-li { margin:0 0 14px; padding:0 0 0 18px; font-size:14px; line-height:1.7; word-break:keep-all; }
.hk-li li + li { margin-top:4px; }
.hk-lk { align-self:center; background:none; border:none; padding:4px 6px; color:var(--muted); font-size:12.5px; font-weight:700; font-family:inherit; text-decoration:underline; cursor:pointer; }
.hk-res { display:flex; flex-direction:column; gap:6px; margin-top:8px; }
.hk-res div { display:flex; align-items:baseline; gap:8px; padding:8px 11px; border-radius:11px; background:var(--surface2); border:1px solid var(--border); font-size:13.5px; line-height:1.5; }
.hk-res b { flex:none; min-width:44px; }
.hk-res span { flex:1; min-width:0; color:var(--muted); overflow-wrap:anywhere; }
.hk-cnt { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 4px; }
.hk-cnt span { padding:5px 11px; border-radius:999px; font-size:13px; font-weight:800; background:var(--surface2); border:1px solid var(--border); }
${RAD_CSS}
`;
const BLANK = "빈 종이에 번호와 답만 적어서 찍어도 돼요.";
const MANY = (n) => (n > 40 ? " 답이 많으면 한 장에 40문항까지 쓰고 여러 장으로 나눠 찍어요." : "");      // 한 장에 너무 많으면 읽는 데 오래 걸린다(서버 60초)
const dday = (u) => { const d = daysLeft(u); return d == null ? "" : d > 0 ? `${d}일 남았어요` : d === 0 ? "오늘까지예요" : ""; };

/** 「방학 기간 안에 꼭」 — 마감이 있는 숙제만 날짜를 적는다 */
function Due({ until }) {
  return (
    <div className="hk-due">
      오답 풀이를 모두 끝내면 <b>선생님께 바로 알림</b>이 가요.
      {until ? <> <b>방학 기간 안에({untilKo(until)}까지)</b> 오답 풀이까지 꼭 끝내 주세요. {dday(until)}</> : " 틀린 문항이 없어질 때까지 풀어 보세요."}
    </div>
  );
}
/** 차수 — 끝낸 차와 지금 받을 차만 보인다. 다음 차는 이번 차를 끝내고 틀린 문항이 남으면 그때 생긴다(roundChips) */
function Rounds({ s }) {
  return <div className="hk-rd" aria-label="채점 차수">{roundChips(s).map((c) => <span key={c.r} className={c.st}>{c.st === "ok" ? "✓ " : ""}{c.r}차</span>)}</div>;
}
/** 지금 할 일 — 첫 화면과 채점 결과 뒤에 같이 쓴다 */
function Now({ s, hold, fresh = false, screen = false, sol = false }) {
  const nos = s.left.filter((l) => !s.ask.includes(l));
  if (hold && s.stage === "new") return <p className="hk-now">보낸 숙제를 선생님이 확인하고 있어요.{hold.why ? <small className="hk-m" style={{ display: "block", fontWeight: 600 }}>{hold.why}</small> : <small className="hk-m" style={{ display: "block", fontWeight: 600 }}>확인이 끝나면 다음 채점이 열려요.</small>}</p>;
  if (s.stage === "done") return <p className="hk-now">🎉 오답 풀이를 모두 끝냈어요!{fresh ? " 선생님께 알림을 보냈어요." : ""}</p>;
  if (s.stage === "teacher") return <p className="hk-now">선생님이 채점을 마무리하면 이어서 할 수 있어요.</p>;
  if (s.stage === "new") return <><p className="hk-now">{screen ? "화면으로 풀거나, 종이에 푼 것을 찍어 올리면" : "푼 쪽을 찍어 올리면"} 맞음 · 틀림을 알려 줘요.</p><p className="hk-tip" style={{ marginTop: 0 }}>{sol ? "" : "정답은 알려 주지 않아요. "}틀린 문항이 있으면 2차 채점이 열려요. 다 맞을 때까지 다음 차가 하나씩 열려요.</p></>;
  if (s.stage === "open") return (
    <>
      <p className="hk-now">{s.round}차 채점 중 · 아직 채점 안 된 문항 {s.left.length}개</p>
      {nos.length > 0 && <div className="hk-nos">더 찍을 문항: {groupLabels(nos)}</div>}
      {s.ask.length > 0 && <div className="hk-nos">선생님이 볼 문항: {groupLabels(s.ask)}</div>}
      {nos.length > 0 && <p className="hk-tip">{screen ? "화면으로 이어서 풀거나, " : "남은 쪽을 찍어 올려요. 글씨를 못 읽은 문항은 "}{BLANK}{MANY(nos.length)}</p>}
    </>
  );
  return (
    <>
      <p className="hk-now">다시 풀 문항 {s.left.length}개 · {s.round}차 채점을 받을 수 있어요</p>
      <div className="hk-nos">{groupLabels(s.left)}</div>
      <p className="hk-tip">{screen ? "화면으로 다시 풀거나, " : "다시 풀 때는 "}{BLANK}{MANY(nos.length)} 맨 위에 이름도 써 주세요.</p>
    </>
  );
}

/** 채점 결과 — 틀린 · 안 푼 · 다시 찍을 문항만(정답은 없음) */
function Result({ res, until, next, screen = false, sol = false, onHome, onHelp, onSol, onAgain }) {
  const s = res.summary || {}, st = res.state, rows = (res.results || []).filter((r) => r.result === "X" || r.result === "U");
  const miss = (res.results || []).filter((r) => r.result === "?" && !/찾지 못/.test(r.why || ""));
  const held = res.status !== "done";
  return (
    <div className="sv-card">
      <div className="sv-sec" style={{ marginTop: 0 }}>{res.round}차 채점 결과</div>
      <div className="hk-cnt"><span>맞음 {s.O || 0}</span><span>틀림 {s.X || 0}</span>{s.U > 0 && <span>안 풂 {s.U}</span>}{s.check > 0 && <span>아직 {s.check}</span>}</div>
      {held && <p className="hk-now">보낸 숙제를 선생님이 확인하고 있어요.{res.hold_why && <small className="hk-m" style={{ display: "block", fontWeight: 600 }}>{res.hold_why}</small>}</p>}
      {!held && st && <Now s={st} fresh screen={screen} />}
      {rows.length > 0 && (
        <>
          <div className="sv-sec">다시 풀 문항</div>
          <div className="hk-res">{rows.map((r) => <div key={r.seq}><b>{/^\d+$/.test(r.label) ? `${r.label}번` : r.label}</b><span>{r.result === "U" ? "답을 쓰지 않았어요" : r.read ? <>내 답 <span style={{ color: "var(--text)" }} dangerouslySetInnerHTML={{ __html: radHtml(r.read) }} /></> : "틀렸어요"}{r.note ? ` · ${r.note}` : ""}</span></div>)}</div>
        </>
      )}
      {miss.length > 0 && (
        <>
          <div className="sv-sec">다시 찍을 문항</div>
          <div className="hk-res">{miss.map((r) => <div key={r.seq}><b>{/^\d+$/.test(r.label) ? `${r.label}번` : r.label}</b><span>{studentWhy(r.why)}</span></div>)}</div>
        </>
      )}
      {rows.length > 0 && <p className="hk-tip">{sol ? "「해설 확인하기」에서 풀이를 본 뒤 다시 풀어 보세요." : "정답은 알려 주지 않아요. 「개념 · 예제 보기」를 보고 다시 풀어 보세요."}</p>}
      {!(st && st.stage === "done") && <Due until={until} />}
      <div className="hk-go">
        {!held && st && ["open", "retry"].includes(st.stage) && st.left.length > st.ask.length && <button className="sv-btn pri" onClick={onAgain}>{screen ? (st.stage === "open" ? "화면으로 이어서 풀기" : `화면으로 ${st.round}차 풀기`) : st.stage === "open" ? "이어서 찍기" : `${st.round}차 채점 받기`}</button>}
        {st?.stage === "done" && next && <button className="sv-btn pri" onClick={() => (location.hash = `#/hw/check/${next.code}`)}>🔓 {next.title} 열기</button>}
        {rows.length > 0 && (sol ? <button className="sv-btn ghost" onClick={onSol}>📖 해설 확인하기</button> : <button className="sv-btn ghost" onClick={onHelp}>개념 · 예제 보기</button>)}
        <button className="sv-btn ghost" onClick={onHome}>숙제 첫 화면으로</button>
      </div>
    </div>
  );
}

function SolRow({ onClick }) {
  return <button type="button" className="hk-row" onClick={onClick}><span className="ic" aria-hidden="true">📖</span><span className="x"><b>해설 확인하기</b><small>문항별로 보거나 전체를 한꺼번에 볼 수 있어요.</small></span><span className="ar" aria-hidden="true">›</span></button>;
}

function Modal({ title, children, onClose, buttons }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.querySelector("button")?.focus(); }, []);
  return (
    <div className="hk-dim" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }} onKeyDown={(e) => { if (e.key === "Escape") onClose?.(); }}>
      <div className="hk-box" role="dialog" aria-modal="true" aria-label={title} ref={ref}><h2>{title}</h2>{children}<div className="b">{buttons}</div></div>
    </div>
  );
}

const CODE_KEY = "ash.hw.code";      // 마지막에 연 숙제 코드 — 공용 QR 로 다시 들어왔을 때 미리 넣어 둠
export default function HwDesk({ code: raw = "", view = "", go = false }) {
  const code = normCode(raw), base = `#/hw/check/${code}`;
  const [toast] = useToast();
  const [session, setSession] = useState(undefined);
  const [head, setHead] = useState(null);                 // 이름을 넣기 전 — 제목 · 마감(코드가 든 주소일 때)
  const [info, setInfo] = useState(null);                 // 확인 뒤 — 지금 몇 차인지까지
  const [name, setName] = useState(() => ls.get(NAME_KEY));
  const [codeIn, setCodeIn] = useState(() => fmtCode(code || normCode(ls.get(CODE_KEY))));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pop, setPop] = useState(null);                   // { kind: "login", d } | { kind: "name", acc }
  const [run, setRun] = useState(0);                      // 채점 화면을 새로 여는 번호
  const [res, setRes] = useState(null);                   // 화면으로 푼 채점 결과
  const noLogin = useRef(false), warned = useRef(""), box = useRef(null), ran = useRef(false);
  const who = useRef("");                                 // 확인을 마친 이름 — 이어진 숙제로 넘어갈 때 다시 묻지 않는다

  useEffect(() => {
    clearBack();
    supabase.auth.getSession().then(({ data }) => setSession(data?.session ?? null)).catch(() => setSession(null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s ?? null));
    return () => sub?.subscription?.unsubscribe?.();
  }, []);
  useEffect(() => {
    if (code && info?.code === code) return undefined;     // 방금 확인하고 넘어온 것
    let live = true;
    setHead(null); setInfo(null); setRes(null); setErr(""); warned.current = ""; ran.current = false;
    if (code.length !== 6) return undefined;
    setCodeIn(fmtCode(code));
    deskCall("desk", { code, ...(who.current ? { name: who.current } : {}) }).then((d) => {
      if (!live) return;
      if (d.flow && d.name) { ls.set(CODE_KEY, d.code); setInfo(d); return; }
      if (!d.flow && !d.grade && d.help) location.replace(`#/hw/ask/${code}`);      // 개념만 있는 프린트
      else setHead(d);
    }).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [code]);   // eslint-disable-line react-hooks/exhaustive-deps

  /** 확인을 마친 숙제로 — 주소도 그 코드로(뒤로 · 새로 고침이 되게) */
  const open = (d) => {
    if (!d.flow && !d.grade && d.help) { location.hash = `#/hw/ask/${d.code}`; return; }
    ls.set(CODE_KEY, d.code); setInfo(d); if (d.flow) who.current = d.name;
    if (d.code !== code) location.hash = `#/hw/check/${d.code}`;
  };
  async function check() {
    if (busy) return;
    const c = normCode(codeIn), nm = name.trim();
    setBusy(true); setErr("");
    try {
      const d = await deskCall("desk", { code: c, name: nm });
      ls.set(NAME_KEY, nm);
      if (d.flow && !session && !noLogin.current) { setPop({ kind: "login", d }); return; }
      if (d.account && !d.account.same && warned.current !== normName(nm)) { warned.current = normName(nm); setPop({ kind: "name", acc: d.account.name }); return; }
      open(d);
    } catch (e) {
      setErr(e.message);
      if (e.extra?.no_name) { setInfo(null); setTimeout(() => { box.current?.focus(); box.current?.select?.(); }, 0); }
    } finally { setBusy(false); }
  }
  // 로그인하고 돌아왔으면 넣어 둔 이름으로 바로 확인
  useEffect(() => { if (go && session && head && !ran.current && name.trim().length >= 2) { ran.current = true; check(); } }, [go, session, head]);   // eslint-disable-line react-hooks/exhaustive-deps
  const refresh = () => deskCall("desk", { code, name: info?.name || name.trim() }).then((d) => d.flow && setInfo(d)).catch(() => { /* 다음에 */ });
  const toHome = () => { location.hash = base; };
  // 채점 · 개념 화면에서 첫 화면으로 돌아오면(뒤로 단추 포함) 몇 차인지 다시 읽는다
  const from = useRef(view);
  useEffect(() => { if (info?.flow && info.code === code && from.current && !view) { setRes(null); refresh(); } from.current = view; }, [view]);   // eslint-disable-line react-hooks/exhaustive-deps
  const login = (to = "#/login") => { setBack(`#/hw/check/${normCode(codeIn)}?go=1`); location.hash = to; };      // 로그인 · 회원가입을 마치면 이 숙제로 돌아온다(App.jsx backHash)
  const next = info?.next ? { code: info.next.code, title: info.next.title } : null;
  const toHelp = () => (location.hash = `${base}/help`);
  const toSol = () => (location.hash = `${base}/sol`);
  // 해설은 이름을 넣지 않아도 바로(주소로 들어오거나 새로 고쳐도 열림)
  if (view === "sol" && code.length === 6) return <SolveShell title="해설 확인하기" back={base} toast={toast}><Suspense fallback={null}><HwSolution code={code} /></Suspense></SolveShell>;

  if (info && !info.flow && view === "grade") return <Suspense fallback={null}><AskGrade hw auto={{ code, name: info.name }} /></Suspense>;
  if (info?.flow && view === "grade" && !info.lock) {
    return (
      <Suspense fallback={null}>
        <AskGrade key={run} desk={{ code, name: info.name, css: CSS, onExit: toHome,
          note: (rq) => (rq.plan.round > 1 || rq.plan.n < info.n
            ? <><div className="hk-nos">이번에 낼 문항: {groupLabels(rq.plan.labels)}</div><p className="hk-tip">{rq.plan.round > 1 ? <>다시 푼 답을 찍어요. <b>{BLANK}</b>{MANY(rq.plan.n)} 맨 위에 이름도 써 주세요.</> : <>남은 쪽을 찍어요. 글씨를 못 읽은 문항은 <b>{BLANK}</b></>}</p></>
            : <p className="hk-tip">푼 쪽을 <b>모두</b> 찍어 올려요. 순서는 상관없지만, 이름을 쓴 첫 쪽은 꼭 넣어요.</p>),
          result: (r) => <><style>{CSS}</style><Result res={r} until={info.until} next={next} sol={info.sol} onHome={toHome} onHelp={toHelp} onSol={toSol} onAgain={() => setRun((x) => x + 1)} /></> }} />
      </Suspense>
    );
  }
  if (info?.flow && view === "solve" && !info.lock && info.screen) {
    return (
      <SolveShell title="화면으로 풀기" back={base} toast={toast}>
        <style>{CSS}</style>
        <p className="sv-small" style={{ margin: "0 0 8px" }}>{info.title}</p>
        {res ? <Result res={res} screen until={info.until} next={next} sol={info.sol} onHome={toHome} onHelp={toHelp} onSol={toSol} onAgain={() => { setRes(null); setRun((x) => x + 1); }} />
          : <HwSolve key={run} code={code} name={info.name} onExit={toHome} onDone={(r) => { setRes(r); window.scrollTo(0, 0); }} />}
      </SolveShell>
    );
  }
  if (info?.flow && view === "help" && info.help) return <SolveShell title="개념 · 예제" back={base} toast={toast}><p className="sv-small" style={{ margin: "0 0 10px" }}>{info.title}</p><HwHelp help={info.help} /></SolveShell>;
  if (info?.flow && view === "ask" && info.hints) return <SolveShell title="질문하기" back={base} toast={toast}><p className="sv-small" style={{ margin: "0 0 10px" }}>{info.title}</p><HwAsk code={code} n={info.n} /></SolveShell>;

  let body;
  if (!info) {
    const okName = name.trim().length >= 2, okCode = normCode(codeIn).length === 6;
    const askCode = !code || session === null;            // 로그인했고 코드가 든 주소면 이름만
    body = (
      <>
        <div className="sv-card">
          {head?.title ? <><h2 className="hk-t">{head.title}</h2><p className="hk-m" style={{ margin: "0 0 12px" }}>{fmtCode(code)}{head.until ? ` · ${untilKo(head.until)}까지` : ""}</p></>
            : <><h2 className="hk-t">숙제 열기</h2><p className="hk-m" style={{ margin: "0 0 12px" }}>이름과 프린트 코드를 넣으면 그 숙제의 채점과 개념 설명이 열려요.</p></>}
          <form className="hk-f" onSubmit={(e) => { e.preventDefault(); if (okName && okCode) check(); }}>
            <label>내 이름<input ref={box} value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="선생님이 부르는 이름 그대로, 성까지" autoComplete="name" maxLength={30} /></label>
            {askCode && <label>프린트 코드 — 종이 오른쪽 위 여섯 글자<CodeBoxes value={codeIn} onChange={(c) => { setCodeIn(c); setErr(""); }} /></label>}
            <button className="sv-btn pri" type="submit" disabled={!okName || !okCode || busy || session === undefined}>{busy ? "찾는 중…" : "확인"}</button>
          </form>
          {err && <p className="sv-small" role="alert" style={{ marginTop: 9, color: "var(--bad)", lineHeight: 1.6 }}>{err}</p>}
          {!askCode && <button type="button" style={{ marginTop: 10, background: "none", border: "none", padding: 0, color: "var(--accent)", fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", cursor: "pointer" }} onClick={() => (location.hash = "#/hw")}>다른 프린트 코드 넣기</button>}
        </div>
        {!code && (
          <>
            <p className="hk-or">바로 가기</p>
            <button type="button" className="hk-row" onClick={() => (location.hash = "#/hw/check")}><span className="ic" aria-hidden="true">📷</span><span className="x"><b>숙제 검사</b><small>푼 쪽을 찍어 올려서 채점받아요.</small></span><span className="ar" aria-hidden="true">›</span></button>
            <button type="button" className="hk-row" onClick={() => (location.hash = "#/hw/ask")}><span className="ic" aria-hidden="true">❓</span><span className="x"><b>해설 확인하기 · 질문하기</b><small>프린트 코드를 넣으면 해설이나 푸는 방법을 볼 수 있어요.</small></span><span className="ar" aria-hidden="true">›</span></button>
            <button type="button" className="hk-row" onClick={() => (location.hash = "#/hw/progress")}><span className="ic" aria-hidden="true">🌳</span><span className="x"><b>나의 방학숙제 진척도</b><small>얼마나 풀었는지, 어디를 틀렸는지 나이테로 봐요.</small></span><span className="ar" aria-hidden="true">›</span></button>
            <button type="button" className="hk-row" onClick={() => (location.hash = "#/hw/guide")}><span className="ic" aria-hidden="true">📘</span><span className="x"><b>사용 방법</b><small>처음이라면 여기부터. 궁금한 것은 도우미에게 물어봐요.</small></span><span className="ar" aria-hidden="true">›</span></button>
          </>
        )}
      </>
    );
  } else if (!info.flow) {                                 // 여러 차가 아닌 방학 숙제 — 숙제 검사 · 질문하기
    body = (
      <>
        <div className="sv-card"><h2 className="hk-t">{info.title}</h2><p className="hk-m" style={{ margin: 0 }}>{info.name} · {fmtCode(info.code)}{info.until ? ` · ${untilKo(info.until)}까지` : ""}</p></div>
        {info.grade && <button type="button" className="hk-row" onClick={() => { setRun((x) => x + 1); location.hash = `${base}/grade`; }}><span className="ic" aria-hidden="true">📷</span><span className="x"><b>숙제 검사</b><small>푼 쪽을 찍어 올리면 바로 채점돼요.</small></span><span className="ar" aria-hidden="true">›</span></button>}
        {info.sol ? <SolRow onClick={toSol} /> : (info.hints || info.help) && <button type="button" className="hk-row" onClick={() => (location.hash = `#/hw/ask/${info.code}`)}><span className="ic" aria-hidden="true">{info.help ? "💡" : "❓"}</span><span className="x"><b>{info.help ? "개념 · 예제 보기" : "질문하기"}</b><small>{info.help ? "개념 설명과 단계별 예제를 봐요." : "문제 번호를 넣으면 푸는 방법을 보여 줘요. 답이 나오기 직전까지예요."}</small></span><span className="ar" aria-hidden="true">›</span></button>}
      </>
    );
  } else if (info.lock) {
    const k = info.lock;
    body = (
      <div className="sv-card">
        <h2 className="hk-t">🔒 {info.title}</h2>
        <p className="hk-now" style={{ marginTop: 10 }}>「{k.title}」 오답 풀이를 모두 끝내면 열려요.</p>
        <p className="hk-tip">{info.name} 학생은 아직 {k.left}문항이 남았어요.</p>
        <div className="hk-go"><button className="sv-btn pri" onClick={() => (location.hash = `#/hw/check/${k.code}`)}>먼저 할 숙제로 가기</button></div>
      </div>
    );
  } else {
    const s = info.state, can = s && ["new", "open", "retry"].includes(s.stage) && (s.stage !== "open" || s.left.length > s.ask.length);
    const nth = s ? (s.stage === "open" ? "이어서" : `${s.round}차`) : "";
    body = (
      <>
        <div className="sv-card">
          <h2 className="hk-t">{info.title}</h2>
          <p className="hk-m" style={{ margin: 0 }}>{info.name} · {fmtCode(code)} · {info.n}문항 <button type="button" style={{ background: "none", border: "none", padding: "0 0 0 4px", color: "var(--accent)", fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", cursor: "pointer" }} onClick={() => { who.current = ""; setInfo(null); setErr(""); }}>이름 바꾸기</button></p>
          {s && <><Rounds s={s} /><div className="hk-bar" role="img" aria-label={`${s.n}문항 중 ${s.ok}문항 맞음`}><i style={{ width: `${s.n ? (100 * s.ok) / s.n : 0}%` }} /></div>
            <p className="hk-m" style={{ margin: "0 0 10px" }}>{s.n}문항 중 {s.ok}문항 맞음</p><Now s={s} hold={info.hold} screen={info.screen} sol={info.sol} />{s.again > 1 && s.stage === "new" && <p className="hk-tip">예전에 풀었던 프린트예요. 이번에 다시 풀어서 내면 「{s.again}차 응시」로 따로 기록돼요.</p>}</>}
          {info.hold && s && s.stage !== "new" && s.stage !== "done" && info.hold.why && <p className="hk-tip">마지막에 보낸 것은 선생님이 확인하고 있어요. {info.hold.why}</p>}
          {s?.stage !== "done" && <Due until={info.until} />}
          {can && (
            <div className="hk-go">
              {info.screen && <button className="sv-btn pri" onClick={() => { setRes(null); setRun((x) => x + 1); location.hash = `${base}/solve`; }}>✏️ 화면으로 {s.stage === "new" ? "풀기" : s.stage === "open" ? "이어서 풀기" : `${s.round}차 풀기`}</button>}
              <button className={`sv-btn ${info.screen ? "ghost" : "pri"}`} onClick={() => { setRun((x) => x + 1); location.hash = `${base}/grade`; }}>{info.screen ? `📷 종이에 푼 것 찍어서 ${nth === "이어서" ? "이어서 채점받기" : `${nth} 채점받기`}` : nth === "이어서" ? "📷 이어서 찍기" : `📷 ${nth} 채점 받기`}</button>
            </div>
          )}
        </div>
        {info.sheet && <div className="hk-two"><a href={info.sheet.open} target="_blank" rel="noreferrer">📄 문제지 열기</a><a href={info.sheet.save} download>⬇ 내려받기</a></div>}
        {info.files && <div className="hk-files"><b>📁 파일 받기</b>{info.files.map((x) => <span key={x.role}><a href={x.open} target="_blank" rel="noreferrer">{x.role}</a><a href={x.save} download aria-label={`${x.role} 내려받기`}>⬇</a></span>)}</div>}
        {info.sol && <SolRow onClick={toSol} />}
        {info.help && <button type="button" className="hk-row" onClick={toHelp}><span className="ic" aria-hidden="true">💡</span><span className="x"><b>개념 · 예제 보기</b><small>막히는 단계가 있으면 개념 설명과 단계별 예제를 봐요.</small></span><span className="ar" aria-hidden="true">›</span></button>}
        {!info.help && info.hints && <button type="button" className="hk-row" onClick={() => (location.hash = `${base}/ask`)}><span className="ic" aria-hidden="true">❓</span><span className="x"><b>질문하기</b><small>막힌 문제 번호를 넣으면 푸는 방법을 보여 줘요. 답이 나오기 직전까지예요.</small></span><span className="ar" aria-hidden="true">›</span></button>}
        {info.next && (
          <button type="button" className="hk-row" disabled={info.next.locked} onClick={() => (location.hash = `#/hw/check/${info.next.code}`)}>
            <span className="ic" aria-hidden="true">{info.next.locked ? "🔒" : "🔓"}</span><span className="x"><b>{info.next.title}</b><small>{info.next.locked ? "오답 풀이를 모두 끝내면 링크가 열려요." : "열렸어요! 화면으로 풀거나 문제지를 내려받을 수 있어요."}</small></span>{!info.next.locked && <span className="ar" aria-hidden="true">›</span>}
          </button>
        )}
      </>
    );
  }
  return (
    <SolveShell title="방학 숙제" back={code ? "#/hw" : ""} toast={toast}>
      <style>{CSS}</style>
      {body}
      {pop?.kind === "login" && (
        <Modal title={`${pop.d.name} 학생, 선생님 명단에서 확인했어요`} onClose={() => setPop(null)}
          buttons={<>
            <button className="sv-btn pri" onClick={() => { noLogin.current = true; setPop(null); open(pop.d); }}>로그인 없이 계속하기</button>
            {pop.d.member ? <button className="sv-btn ghost" onClick={() => login()}>로그인하기</button> : <button className="sv-btn ghost" onClick={() => login("#/signup")}>회원가입</button>}
            {!pop.d.member && <button type="button" className="hk-lk" onClick={() => login()}>이미 가입했다면 로그인</button>}
          </>}>
          {pop.d.member ? (
            <ul className="hk-li">
              <li>이 이름으로 가입한 계정이 있어요. <b>지금은 로그인하지 않아도</b> 숙제 채점을 똑같이 받을 수 있어요.</li>
              <li>로그인하면 보낸 기록이 내 계정에 바로 남아요. 로그인 없이 풀어도, 나중에 로그인해서 <b>지금 푼 기록을 내 계정으로 옮길 수 있어요.</b></li>
            </ul>
          ) : (
            <ul className="hk-li">
              <li>아직 가입하지 않은 이름이에요. <b>지금은 가입하지 않아도</b> 숙제 채점을 똑같이 받을 수 있어요.</li>
              <li>나중에 가입해도 <b>지금 푼 기록을 가입한 계정으로 옮길 수 있어요.</b></li>
            </ul>
          )}
        </Modal>
      )}
      {pop?.kind === "name" && (
        <Modal title="이름을 한 번 더 확인해 주세요" onClose={() => setPop(null)} buttons={<button className="sv-btn pri" onClick={() => setPop(null)}>닫기</button>}>
          <p>지금 넣은 이름과 가입할 때 쓴 이름이 달라요.<br />넣은 이름: <b>{name.trim()}</b><br />가입 이름: <b>{pop.acc || "없음"}</b></p>
          <p>이름이 맞으면 닫은 뒤 「확인」을 한 번 더 눌러 주세요.</p>
        </Modal>
      )}
    </SolveShell>
  );
}
