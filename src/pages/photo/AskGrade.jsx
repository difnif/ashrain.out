// ashrain.out — 선생님께 채점 요청 (#/solve/photo/ask[/<코드>], 2026-12-09)
// 푼 프린트를 쪽마다 찍어 보내면 → 서버가 답을 읽어 강사도구 채점 기록에 매기고 → 결과(맞음 · 틀림 · 안 풂 · 선생님 확인)가 돌아온다.
//   ① 코드 넣기 — 선생님과 아직 이어지지 않았으면 내 고유번호(마이페이지)를 보여 주고 선생님께 알리게 한다
//   ② 쪽마다 찍기 — 찍는 대로 바로 올라가 읽히고(쪽마다 ✓), 다 찍으면 「보내기」
//   ③ 결과 — 문항마다. 애매한 문항은 「선생님 확인」(강사도구에 안 매김 · 선생님이 매김). 정답은 보여 주지 않는다(틀린 문항은 다시 풀어 다음 차로).
// 서버: api/_lib/gradereq.js (task gradereq) · 순수 부분: lib/gradereq.js · 강사도구 쪽: 채점 요청 탭(#/tt/requests)
import { useEffect, useRef, useState } from "react";
import SolveShell, { useToast } from "../solve/SolveShell";
import { supabase } from "../../supabaseClient";
import { fileToCanvas, canvasToBase64 } from "../../lib/camera";
import { normCode, fmtCode } from "../../lib/testmaker";
import { RESULT_KO, studentWhy } from "../../lib/gradereq";
import { shownInput } from "../../components/PrintFind";

const MAX_B64 = 3_800_000;
const CSS = `
.ag-code { display:flex; gap:8px; }
.ag-code input { flex:1; min-width:0; font-size:18px; font-weight:800; letter-spacing:2px; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; }
.ag-code input::placeholder { letter-spacing:0; font-size:13.5px; font-weight:600; color:var(--muted); }
.ag-mine { display:inline-block; font-size:22px; font-weight:900; letter-spacing:3px; padding:8px 14px; border-radius:12px; background:var(--surface2); border:1px dashed var(--border); margin:6px 0; }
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
.sv-wrap .ag-tag.q { color: #D97706; }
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

const fmtWhen = (iso) => { try { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours() < 12 ? "오전" : "오후"} ${((d.getHours() + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, "0")}`; } catch { return ""; } };
const roundText = (p) => (p.kind === "retry" ? `${p.round}차 — 틀리거나 안 푼 ${p.n}문항` : `${p.round}차 · ${p.n}문항`);

export default function AskGrade({ initial = "" }) {
  const [toast, setToast] = useToast();
  const [mine, setMine] = useState(null);         // { member_code, teachers[], requests[] }
  const [code, setCode] = useState(shownInput(initial));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);           // { msg, extra }
  const [req, setReq] = useState(null);           // start 결과
  const [pages, setPages] = useState({});         // page → { st: up|ok|bad|err, url, msg, read, n }
  const [res, setRes] = useState(null);           // 결과
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  const loadMine = () => call("mine").then((j) => live.current && setMine(j)).catch(() => live.current && setMine({ requests: [], teachers: [], member_code: "" }));
  useEffect(() => { loadMine(); }, []);
  useEffect(() => { if (normCode(initial).length === 6) start(normCode(initial)); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  async function start(c = normCode(code)) {
    if (c.length !== 6 || busy) return;
    setBusy(true); setErr(null);
    try { const j = await call("start", { code: c }); setReq(j); setPages({}); setRes(null); }
    catch (e) { setErr({ msg: e.message, extra: e.extra || {} }); }
    finally { setBusy(false); }
  }
  async function shoot(page, file) {
    if (!file || !req) return;
    setPages((o) => ({ ...o, [page]: { st: "up", msg: "사진 준비 중…" } }));
    try {
      const { b64, url } = await prep(file);
      setPages((o) => ({ ...o, [page]: { st: "up", url, msg: "답을 읽는 중…" } }));
      const j = await call("page", { id: req.id, page, image: b64 });
      if (!live.current) return;
      setPages((o) => ({ ...o, [page]: j.other ? { st: "bad", url, msg: "다른 프린트 같아요 — 이 프린트의 그 쪽을 다시 찍어 주세요" }
        : { st: "ok", url, msg: j.n ? `${j.read}/${j.n}문항 찾음` : "이 쪽엔 매길 문항이 없어요", read: j.read, n: j.n } }));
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
    setReq(null); setPages({}); setRes(null); loadMine();
  }

  const allOk = req && req.plan.pages.every((p) => pages[p]?.st === "ok");
  const anyUp = req && req.plan.pages.some((p) => pages[p]?.st === "up");
  let body;
  if (res) {
    const s = res.summary || {};
    body = (
      <div className="sv-card">
        <div className="sv-sec" style={{ marginTop: 0 }}>{fmtCode(res.code)} · {res.round}차 결과</div>
        <div className="ag-sum">
          <span>맞음 {s.O}</span><span>틀림 {s.X}</span>{s.U > 0 && <span>안 풂 {s.U}</span>}{s.check > 0 && <span>선생님 확인 {s.check}</span>}
        </div>
        <div className="ag-res">
          {res.results.map((r) => (
            <div key={r.seq} className="ag-row">
              <span className="no">{/^\d+$/.test(r.label) ? `${r.label}번` : r.label}</span>
              <span className="rd">{r.result === "?" ? studentWhy(r.why) : r.read ? `내 답 ${r.read}` : ""}</span>
              <span className={`ag-tag ${r.result === "?" ? "q" : r.result}`}>{RESULT_KO[r.result]}</span>
            </div>
          ))}
        </div>
        <p className="sv-small" style={{ lineHeight: 1.7, marginTop: 10 }}>
          선생님 강사도구에 바로 매겨졌어요.{s.check > 0 && " 「선생님 확인」 문항은 선생님이 보고 매겨요."}{(s.X + s.U) > 0 && " 틀리거나 안 푼 문항은 다시 풀어서 같은 코드로 또 보내면 다음 차로 매겨져요."}
        </p>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 8 }}>
          <button className="sv-btn pri" onClick={() => { setReq(null); setRes(null); setPages({}); setCode(""); }}>다른 프린트 보내기</button>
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
          {req.plan.kind === "retry" && <><br />이번에 매길 문항: {req.plan.labels.join(" · ")}</>}
        </div>
        <p className="sv-small" style={{ margin: "8px 0 10px", lineHeight: 1.6 }}>
          {req.plan.pages.length > 1 ? `${req.plan.pages.join(" · ")}쪽을 한 장씩` : `${req.plan.pages[0]}쪽을`} 찍어요 — 종이가 화면에 꽉 차게, 그림자 없이, 바로 위에서. 답 칸 글씨가 잘 보여야 해요.
        </p>
        <div className="ag-pages">
          {req.plan.pages.map((p) => {
            const s = pages[p] || {};
            return (
              <label key={p} className={`ag-pg ${s.st === "ok" ? "ok" : s.st === "bad" || s.st === "err" ? "bad" : ""}`}>
                {s.url ? <img src={s.url} alt="" /> : <span className="ic" aria-hidden="true">📷</span>}
                <b>{p}쪽 {s.st === "ok" ? "✓" : ""}</b>
                <small>{s.st ? s.msg : "눌러서 찍기"}{s.st && s.st !== "up" ? " · 다시 찍으려면 누르기" : ""}</small>
                <input type="file" accept="image/*" capture="environment" aria-label={`${p}쪽 찍기`} disabled={s.st === "up"}
                  onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; shoot(p, f); }} />
              </label>
            );
          })}
        </div>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 12 }}>
          <button className="sv-btn pri" onClick={finish} disabled={!allOk || busy || anyUp}>{busy ? "매기는 중…" : "선생님께 보내기"}</button>
          <button className="sv-btn ghost" onClick={cancel} disabled={busy}>그만두기</button>
        </div>
        <p className="sv-small" style={{ marginTop: 8 }}>찍은 사진은 선생님 강사도구에 스캔본으로 남아요.</p>
      </div>
    );
  } else {
    const nl = err?.extra?.not_linked;
    body = (
      <>
        <div className="sv-card">
          <div className="sv-sec" style={{ marginTop: 0 }}>푼 프린트의 코드</div>
          <form className="ag-code" onSubmit={(e) => { e.preventDefault(); start(); }}>
            <input value={code} onChange={(e) => { setCode(shownInput(e.target.value)); setErr(null); }} placeholder="오른쪽 위 코드 (예: X3K-56Q)"
              aria-label="프린트 코드 6글자" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} />
            <button className="sv-btn pri" type="submit" disabled={normCode(code).length !== 6 || busy}>{busy ? "찾는 중" : "시작"}</button>
          </form>
          {/[01OIL]/i.test(code) && <p className="sv-small" style={{ marginTop: 6 }}>코드에는 0 · O · 1 · I · L 이 없어요.</p>}
          {err && !nl && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)", lineHeight: 1.6 }}>{err.msg}</p>}
          {nl && (
            <div style={{ marginTop: 10, lineHeight: 1.7 }} className="sv-small">
              아직 선생님과 이어지지 않았어요. 선생님께 내 <b>고유번호</b>를 알려 주세요 — 선생님이 강사도구에서 이어 주면 바로 보낼 수 있어요.<br />
              {err.extra.member_code ? <span className="ag-mine">{fmtCode(err.extra.member_code)}</span> : <>고유번호는 마이페이지에 있어요.</>}
            </div>
          )}
          <p className="sv-small" style={{ marginTop: 10, lineHeight: 1.6 }}>
            푼 프린트를 쪽마다 찍어 보내면 선생님 강사도구에 바로 채점돼서 돌아와요{mine?.teachers?.length ? ` (${mine.teachers.map((t) => t.name).join(" · ")} 선생님)` : ""}.
          </p>
        </div>
        {mine?.requests?.length > 0 && (
          <div className="sv-card">
            <div className="sv-sec" style={{ marginTop: 0 }}>최근에 보낸 것</div>
            <div className="ag-hist">
              {mine.requests.map((r) => (
                <button key={r.id} type="button" disabled={r.status !== "done"} onClick={() => r.status === "done" && setRes(r)}>
                  <span className="t">{r.title || fmtCode(r.code)} <small>· {r.round}차</small></span>
                  <small>{r.status === "done" ? `맞음 ${r.summary.O}/${r.summary.n}${r.summary.check ? ` · 확인 ${r.summary.check}` : ""}` : r.status === "open" ? "보내다 멈춤" : "못 보냄"} · {fmtWhen(r.done_at || r.created_at)}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  }
  return (
    <SolveShell title="선생님께 채점 요청" back="#/" toast={toast} sub={req || res ? "" : "푼 프린트를 찍어 보내면 바로 채점돼서 돌아와요."}>
      <style>{CSS}</style>
      {body}
    </SolveShell>
  );
}
