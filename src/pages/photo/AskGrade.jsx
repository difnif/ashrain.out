// ashrain.out — 선생님께 채점 요청 (#/solve/photo/ask[/<코드>], 2026-12-09)
// 흐름(Park): 이름 입력 → 프린트 코드 입력(없으면 프린트 이름 — 모의고사 · 매쓰플랫 변환 프린트) → 확인
//   → 쪽마다 찍기 · 올리기(그동안 서버가 이름 · 코드 · 비슷한 프린트 이름을 강사도구와 미리 맞대 봄 — 1쪽 맨 위 이름도 읽음) → 확인
//   → 자동 채점 · 강사도구 반영 → 결과(맞음 · 틀림 · 안 풂 · 선생님 확인).
// 이름 2중 대조(입력한 이름 = 종이 1쪽 이름 = 강사도구 학생)가 맞으면 바로 등록, 아니면 보류(선생님이 확인하고 넣음 — 결과는 그대로 보여 줌).
// 정답 · 정답의 단서는 보여 주지 않는다(틀린 문항은 다시 풀어 다음 차로).
// 서버: api/_lib/gradereq.js (task gradereq) · 순수 부분: lib/gradereq.js · 강사도구 쪽: 채점 요청 탭(#/tt/requests)
import { useEffect, useRef, useState } from "react";
import SolveShell, { useToast } from "../solve/SolveShell";
import { supabase } from "../../supabaseClient";
import { fileToCanvas, canvasToBase64 } from "../../lib/camera";
import { normCode, fmtCode } from "../../lib/testmaker";
import { RESULT_KO, studentWhy } from "../../lib/gradereq";
import { shownInput } from "../../components/PrintFind";

const MAX_B64 = 3_800_000;
const NAME_KEY = "ash.gradereq.name";
const CSS = `
.ag-f { display:flex; flex-direction:column; gap:10px; }
.ag-f label { display:flex; flex-direction:column; gap:5px; font-size:12.5px; font-weight:800; color:var(--muted); }
.ag-f input { font-size:17px; font-weight:800; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; min-width:0; }
.ag-f input.code { letter-spacing:2px; }
.ag-f input::placeholder { letter-spacing:0; font-size:13.5px; font-weight:600; color:var(--muted); }
.ag-sw { align-self:flex-start; background:none; border:none; padding:2px 0; color:var(--accent); font-weight:800; font-size:12.5px; font-family:inherit; cursor:pointer; }
.ag-pick { display:flex; flex-direction:column; gap:6px; margin-top:8px; }
.ag-pick button { text-align:left; padding:10px 12px; border-radius:11px; border:1px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; cursor:pointer; }
.ag-pick button b { display:block; font-size:13.5px; }
.ag-pick button small { color:var(--muted); font-size:11.5px; }
.ag-who { padding:9px 11px; border-radius:11px; font-size:12.5px; line-height:1.6; margin:8px 0 2px; background:var(--surface2); border:1px solid var(--border); }
.ag-who.ok { border-color: color-mix(in srgb, var(--good) 55%, var(--border)); }
.ag-who.warn { border-color: color-mix(in srgb, #F59E0B 60%, var(--border)); }
.ag-pages { display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:10px; }
.ag-pg { position:relative; border:1.5px solid var(--border); border-radius:14px; background:var(--surface2); min-height:150px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:8px; text-align:center; cursor:pointer; overflow:hidden; color:var(--text); font-family:inherit; }
.ag-pg.ok { border-color: color-mix(in srgb, var(--good) 60%, var(--border)); }
.ag-pg.bad { border-color: color-mix(in srgb, var(--bad) 60%, var(--border)); }
.ag-pg img { width:100%; height:110px; object-fit:cover; border-radius:9px; }
.ag-pg b { font-size:14px; }
.ag-pg small { font-size:11.5px; color:var(--muted); line-height:1.4; }
.ag-pg .ic { font-size:28px; }
.ag-pg input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.ag-sum { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0 10px; }
.ag-sum span { padding:5px 10px; border-radius:999px; font-size:12.5px; font-weight:800; background:var(--surface2); border:1px solid var(--border); }
.ag-res { display:flex; flex-direction:column; gap:6px; }
.ag-row { display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:11px; background:var(--surface2); border:1px solid var(--border); }
.ag-row .no { min-width:52px; font-weight:800; font-size:13.5px; }
.ag-row .rd { flex:1; min-width:0; font-size:12px; color:var(--muted); overflow-wrap:anywhere; }
.ag-tag { flex:none; padding:3px 9px; border-radius:999px; font-size:12px; font-weight:800; border:1px solid transparent; }
.ag-tag.O { background: color-mix(in srgb, var(--good) 16%, transparent); color: var(--good); }
.ag-tag.X { background: color-mix(in srgb, var(--bad) 14%, transparent); color: var(--bad); }
.ag-tag.U { background: var(--surface3); color: var(--muted); }
.ag-tag.q { background: color-mix(in srgb, #F59E0B 18%, transparent); color: #B45309; }
.rx-dark .ag-tag.q { color: #FBBF24; }
.ag-hist { display:flex; flex-direction:column; gap:6px; }
.ag-hist button { display:flex; align-items:center; gap:8px; text-align:left; padding:9px 11px; border-radius:11px; border:1px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; cursor:pointer; }
.ag-hist button .t { flex:1; min-width:0; font-size:13px; font-weight:700; overflow-wrap:anywhere; }
.ag-hist button small { color:var(--muted); font-size:11.5px; font-weight:600; }
`;

async function call(op, body = {}) {
  const { data: sess } = await supabase.auth.getSession();
  const token = sess?.session?.access_token;
  if (!token) throw Object.assign(new Error("세션이 만료됐어요 — 다시 로그인해 주세요"), { extra: {} });
  let r;
  try {
    r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ task: "gradereq", op, ...body }) });
  } catch { throw Object.assign(new Error("인터넷 연결을 확인해 주세요"), { extra: {} }); }
  let j = null;
  try { j = await r.json(); } catch { /* 본문 없음 */ }
  if (!r.ok) { const { error, ...extra } = j || {}; throw Object.assign(new Error(error || `요청 실패 (${r.status})`), { extra, status: r.status }); }
  return j;
}

/** 사진 파일 → 긴 변 2000px JPEG base64 (크면 화질을 낮춘다) */
async function prep(file) {
  const cv = await fileToCanvas(file, 2000);
  let q = 0.85, b = canvasToBase64(cv, q);
  while (b.length > MAX_B64 && q > 0.45) { q -= 0.1; b = canvasToBase64(cv, q); }
  return { b64: b, url: cv.toDataURL("image/jpeg", 0.5) };
}
const ls = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* */ } } };
const fmtWhen = (iso) => { try { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours() < 12 ? "오전" : "오후"} ${((d.getHours() + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, "0")}`; } catch { return ""; } };
const roundText = (p) => (p.kind === "retry" ? `${p.round}차 — 틀리거나 안 푼 ${p.n}문항` : `${p.round}차 · ${p.n}문항`);
const noText = (l) => (/^\d+$/.test(l) ? `${l}번` : l);

export default function AskGrade({ initial = "" }) {
  const [toast, setToast] = useToast();
  const [mine, setMine] = useState(null);
  const [name, setName] = useState(() => ls.get(NAME_KEY));
  const [code, setCode] = useState(shownInput(initial));
  const [byTitle, setByTitle] = useState(false);       // 코드가 없어요 → 프린트 이름으로
  const [title, setTitle] = useState("");
  const [pick, setPick] = useState(null);               // 이름으로 찾은 후보
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [req, setReq] = useState(null);
  const [pages, setPages] = useState({});               // page → { st: up|ok|bad|err, url, msg }
  const [who, setWho] = useState(null);                 // 1쪽 이름 대조 { written, match, ok, why }
  const [res, setRes] = useState(null);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  const loadMine = () => call("mine").then((j) => live.current && setMine(j)).catch(() => live.current && setMine({ requests: [] }));
  useEffect(() => { loadMine(); }, []);

  const nameOk = name.trim().length >= 2;
  const canGo = nameOk && (byTitle ? title.trim().length >= 2 : normCode(code).length === 6);
  async function start(extra = {}) {
    if (busy) return;
    setBusy(true); setErr("");
    ls.set(NAME_KEY, name.trim());
    try {
      const j = await call("start", { name: name.trim(), ...(byTitle ? { title: title.trim() } : { code: normCode(code) }), ...extra });
      if (j.pick) { setPick(j.pick); return; }
      setPick(null); setReq(j); setPages({}); setWho(null); setRes(null);
    } catch (e) {
      setErr(e.message);
      if (e.extra?.no_code) setByTitle(true);
    } finally { setBusy(false); }
  }
  async function shoot(page, file) {
    if (!file || !req) return;
    setPages((o) => ({ ...o, [page]: { st: "up", msg: "사진 준비 중…" } }));
    try {
      const { b64, url } = await prep(file);
      setPages((o) => ({ ...o, [page]: { st: "up", url, msg: "올려서 읽는 중…" } }));
      const j = await call("page", { id: req.id, page, image: b64 });
      if (!live.current) return;
      if (j.name) setWho(j.name);
      setPages((o) => ({ ...o, [page]: j.other ? { st: "bad", url, msg: "다른 프린트 같아요 — 이 프린트의 그 쪽을 다시 찍어 주세요" }
        : { st: "ok", url, msg: (j.n ? `${j.read}/${j.n}문항 찾음` : page === 1 ? "이름 확인용" : "매길 문항 없음") + (j.title_off ? " · 제목이 달라 보여요" : "") } }));
    } catch (e) {
      if (!live.current) return;
      setPages((o) => ({ ...o, [page]: { st: "err", url: o[page]?.url, msg: e.message } }));
    }
  }
  async function finish() {
    setBusy(true);
    try { const j = await call("finish", { id: req.id }); setRes(j); loadMine(); }
    catch (e) { setToast(e.message); }
    finally { setBusy(false); }
  }
  async function cancel() {
    if (req) { try { await call("cancel", { id: req.id }); } catch { /* 무시 */ } }
    setReq(null); setPages({}); setRes(null); setWho(null); loadMine();
  }
  const again = () => { setReq(null); setRes(null); setPages({}); setWho(null); setCode(""); setTitle(""); setPick(null); };

  const allOk = req && req.plan.pages.every((p) => pages[p]?.st === "ok");
  const anyUp = req && req.plan.pages.some((p) => pages[p]?.st === "up");
  let body;
  if (res) {
    const s = res.summary || {};
    const done = res.status === "done";
    body = (
      <div className="sv-card">
        <div className="sv-sec" style={{ marginTop: 0 }}>{fmtCode(res.code)} · {res.round}차 결과</div>
        <div className={`ag-who ${done ? "ok" : "warn"}`}>
          {done ? "✓ 선생님 강사도구에 등록됐어요." : <>⏸ 선생님이 확인한 뒤 등록돼요 — {res.hold_why || "이름을 확인해야 해요"}</>}
        </div>
        <div className="ag-sum" style={{ marginTop: 10 }}>
          <span>맞음 {s.O}</span><span>틀림 {s.X}</span>{s.U > 0 && <span>안 풂 {s.U}</span>}{s.check > 0 && <span>선생님 확인 {s.check}</span>}
        </div>
        <div className="ag-res">
          {(res.results || []).map((r) => (
            <div key={r.seq} className="ag-row">
              <span className="no">{noText(r.label)}</span>
              <span className="rd">{r.result === "?" ? studentWhy(r.why) : r.read ? `내 답 ${r.read}` : ""}</span>
              <span className={`ag-tag ${r.result === "?" ? "q" : r.result}`}>{RESULT_KO[r.result]}</span>
            </div>
          ))}
        </div>
        <p className="sv-small" style={{ lineHeight: 1.7, marginTop: 10 }}>
          {s.check > 0 && "「선생님 확인」 문항은 선생님이 보고 매겨요. "}{(s.X + s.U) > 0 && "틀리거나 안 푼 문항은 다시 풀어서 같은 프린트로 또 보내면 다음 차로 매겨져요."}
        </p>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 8 }}>
          <button className="sv-btn pri" onClick={again}>다른 프린트 보내기</button>
          <button className="sv-btn ghost" onClick={() => (location.hash = "#/")}>처음으로</button>
        </div>
      </div>
    );
  } else if (req) {
    body = (
      <div className="sv-card">
        <div className="sv-sec" style={{ marginTop: 0 }}>{req.title || fmtCode(req.code)}</div>
        <div className="sv-small" style={{ lineHeight: 1.7 }}>
          {fmtCode(req.code)} · {req.teacher} 선생님께 · <b>{roundText(req.plan)}</b>
          {req.plan.kind === "retry" && <><br />이번에 매길 문항: {req.plan.labels.map(noText).join(" · ")}</>}
        </div>
        {req.unregistered && <div className="ag-who warn">선생님이 아직 강사도구에 등록하지 않은 프린트예요 — 채점 결과는 바로 보여 주고, 강사도구에는 선생님이 등록한 뒤 넣어요.</div>}
        <div className={`ag-who ${who ? (who.ok ? "ok" : "warn") : req.name_found ? "" : "warn"}`}>
          {who ? (who.ok ? <>✓ 이름 확인 — 입력한 이름 「{req.name}」 · 종이 1쪽 「{who.written}」 · 선생님 명단에 있어요</> : <>⚠ {who.why}. 그대로 보내면 선생님이 확인한 뒤 등록돼요.</>)
            : req.name_found ? <>이름 「{req.name}」 — 선생님 명단에 있어요. 1쪽을 찍으면 종이에 적힌 이름과 한 번 더 맞대 봐요.</>
              : <>⚠ 선생님 강사도구에 「{req.name}」 학생이 없어요. 이름이 맞는지 확인해 주세요 — 그대로 보내면 선생님이 확인한 뒤 등록돼요.{" "}
                <button className="ag-sw" onClick={cancel}>이름 고치기</button></>}
        </div>
        <p className="sv-small" style={{ margin: "8px 0 10px", lineHeight: 1.6 }}>
          {req.plan.pages.length > 1 ? `${req.plan.pages.join(" · ")}쪽을 한 장씩` : `${req.plan.pages[0]}쪽을`} 찍거나 스캔한 파일을 올려요 — 종이가 화면에 꽉 차게, 그림자 없이, 바로 위에서. 1쪽은 맨 위 이름 칸까지 보이게요.
        </p>
        <div className="ag-pages">
          {req.plan.pages.map((p) => {
            const s = pages[p] || {};
            return (
              <label key={p} className={`ag-pg ${s.st === "ok" ? "ok" : s.st === "bad" || s.st === "err" ? "bad" : ""}`}>
                {s.url ? <img src={s.url} alt="" /> : <span className="ic" aria-hidden="true">📷</span>}
                <b>{p}쪽 {s.st === "ok" ? "✓" : ""}</b>
                <small>{s.st ? s.msg : "눌러서 찍기 · 올리기"}{s.st && s.st !== "up" ? " · 다시 하려면 누르기" : ""}</small>
                <input type="file" accept="image/*" capture="environment" aria-label={`${p}쪽 찍기`} disabled={s.st === "up"}
                  onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; shoot(p, f); }} />
              </label>
            );
          })}
        </div>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 12 }}>
          <button className="sv-btn pri" onClick={finish} disabled={!allOk || busy || anyUp}>{busy ? "채점하는 중…" : "확인 — 채점받기"}</button>
          <button className="sv-btn ghost" onClick={cancel} disabled={busy}>그만두기</button>
        </div>
        <p className="sv-small" style={{ marginTop: 8 }}>찍은 사진은 선생님 강사도구에 스캔본으로 남아요.</p>
      </div>
    );
  } else {
    body = (
      <>
        <div className="sv-card">
          <form className="ag-f" onSubmit={(e) => { e.preventDefault(); if (canGo) start(); }}>
            <label>내 이름<input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="선생님이 아는 이름 그대로 (예: 홍길동)" autoComplete="name" maxLength={30} /></label>
            {!byTitle ? (
              <label>프린트 코드<input className="code" value={code} onChange={(e) => { setCode(shownInput(e.target.value)); setErr(""); setPick(null); }} placeholder="종이 오른쪽 위 코드 (예: X3K-56Q)"
                autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>
            ) : (
              <label>프린트 이름<input value={title} onChange={(e) => { setTitle(e.target.value); setErr(""); setPick(null); }} placeholder="종이 맨 위 제목 (예: 2학기 기말 대비 1회)" maxLength={80} /></label>
            )}
            <button type="button" className="ag-sw" onClick={() => { setByTitle(!byTitle); setPick(null); setErr(""); }}>{byTitle ? "← 코드로 넣기" : "코드가 없어요 (모의고사 · 다른 프린트) →"}</button>
            {!byTitle && /[01OIL]/i.test(code) && <p className="sv-small" style={{ margin: 0 }}>코드에는 0 · O · 1 · I · L 이 없어요.</p>}
            <button className="sv-btn pri" type="submit" disabled={!canGo || busy}>{busy ? "찾는 중…" : "확인"}</button>
          </form>
          {err && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)", lineHeight: 1.6 }}>{err}</p>}
          {pick && (
            <>
              <div className="sv-sec">이 가운데 어느 프린트예요?</div>
              <div className="ag-pick">
                {pick.map((p) => (
                  <button key={p.print_id} type="button" disabled={busy} onClick={() => start({ print_id: p.print_id })}>
                    <b>{p.title}</b><small>{fmtCode(p.code)}{p.sub ? ` · ${p.sub}` : ""}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="sv-small" style={{ marginTop: 10, lineHeight: 1.6 }}>
            푼 프린트를 쪽마다 찍어 보내면 선생님 강사도구에 바로 채점돼서 돌아와요. 1쪽 맨 위에 적은 이름과 여기 넣은 이름을 같이 확인해요.
          </p>
        </div>
        {mine?.requests?.length > 0 && (
          <div className="sv-card">
            <div className="sv-sec" style={{ marginTop: 0 }}>최근에 보낸 것</div>
            <div className="ag-hist">
              {mine.requests.map((r) => (
                <button key={r.id} type="button" disabled={!r.summary} onClick={() => r.summary && setRes({ ...r, registered: r.status === "done" })}>
                  <span className="t">{r.title || fmtCode(r.code)} <small>· {r.round}차</small></span>
                  <small>{r.status === "done" ? `맞음 ${r.summary?.O ?? 0}/${r.summary?.n ?? 0}` : r.status === "hold" ? "선생님 확인 기다림" : r.status === "open" ? "보내다 멈춤" : "못 보냄"} · {fmtWhen(r.done_at || r.created_at)}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  }
  return (
    <SolveShell title="선생님께 채점 요청" back="#/" toast={toast} sub={req || res ? "" : "이름 → 프린트 코드 → 쪽마다 찍기 → 확인하면 바로 채점돼요."}>
      <style>{CSS}</style>
      {body}
    </SolveShell>
  );
}
