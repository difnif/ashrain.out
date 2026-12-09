// ashrain.out — 선생님께 채점 요청 (#/solve/photo/ask[/<코드>], 2026-12-09)
// 흐름(Park): 이름 입력 → 프린트 코드 입력(없으면 프린트 이름 — 모의고사 · 매쓰플랫 변환 프린트) → 확인
//   → 사진 여러 장 올리기 — 쪽 칸 없이 · 아무 순서(문제지 · 서답형 답안지까지): 📷 연속 스캔(앱 안 — 종이 테두리를 찾아 펴고 하얗게, 자동 찍기)
//      · 🖼 앨범 · 파일 여러 장(사진 · PDF — vFlat 스캔본도) · 기본 카메라 한 장. 올리는 동안 서버가 이름(이름 칸이 찍힌 사진) · 코드 · 제목을 미리 맞대 봄 → 확인
//   → 자동 채점 · 강사도구 반영 → 결과(맞음 · 틀림 · 안 풂 · 선생님 확인).
// 이름 2중 대조(입력한 이름 = 종이 1쪽 이름 = 강사도구 학생)가 맞으면 바로 등록, 아니면 보류(선생님이 확인하고 넣음 — 결과는 그대로 보여 줌).
// 정답 · 정답의 단서는 보여 주지 않는다(틀린 문항은 다시 풀어 다음 차로).
// 서버: api/_lib/gradereq.js (task gradereq) · 순수 부분: lib/gradereq.js · 강사도구 쪽: 채점 요청 탭(#/tt/requests)
import { useEffect, useRef, useState } from "react";
import DocScanner from "../../components/DocScanner";
import { scanCanvas, toBlob } from "../../lib/docscan";
import SolveShell, { useToast } from "../solve/SolveShell";
import { supabase } from "../../supabaseClient";
import { fileToCanvas } from "../../lib/camera";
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
.ag-pages { display:grid; grid-template-columns:repeat(auto-fill, minmax(104px, 1fr)); gap:8px; }
.ag-pg { position:relative; border:1.5px solid var(--border); border-radius:14px; background:var(--surface2); min-height:150px; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:5px; padding:6px; text-align:center; overflow:hidden; color:var(--text); font-family:inherit; }
.ag-pg.ok { border-color: color-mix(in srgb, var(--good) 60%, var(--border)); }
.ag-pg.bad { border-color: color-mix(in srgb, var(--bad) 60%, var(--border)); }
.ag-pg img { width:100%; height:120px; object-fit:cover; object-position:top; border-radius:9px; background:#fff; }
.ag-pg b { font-size:14px; }
.ag-pg small { font-size:11.5px; color:var(--muted); line-height:1.4; }
.ag-pg .ic { font-size:28px; }
.ag-pg input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.ag-add { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:4px 0 10px; }
.ag-add > * { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; padding:14px 8px; border-radius:14px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; font-weight:800; font-size:14px; cursor:pointer; text-align:center; overflow:hidden; }
.ag-add > .main { grid-column:1 / -1; border-color: color-mix(in srgb, var(--accent) 55%, var(--border)); background: color-mix(in srgb, var(--accent) 9%, var(--surface2)); font-size:15.5px; }
.ag-add small { font-size:11.5px; color:var(--muted); font-weight:600; }
.ag-add input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.ag-pg .x { position:absolute; top:5px; right:5px; width:26px; height:26px; border-radius:13px; border:none; background:rgba(0,0,0,.55); color:#fff; font-size:14px; line-height:1; cursor:pointer; }
.ag-pg .sw { background:none; border:none; padding:0; color:var(--accent); font-weight:800; font-size:11.5px; font-family:inherit; cursor:pointer; }
.ag-pg .k { position:absolute; top:5px; left:5px; min-width:24px; height:24px; padding:0 6px; border-radius:12px; background:rgba(0,0,0,.55); color:#fff; font-size:12px; font-weight:800; display:flex; align-items:center; justify-content:center; }
.ag-opt { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; margin:0 0 10px; }
.ag-opt button { padding:7px 12px; border-radius:999px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-weight:800; font-size:12.5px; font-family:inherit; cursor:pointer; }
.ag-opt button.on { border-color:#ef4444; background: color-mix(in srgb, #ef4444 12%, var(--surface2)); }
.ag-opt small { font-size:11.5px; color:var(--muted); }
.ag-cov { font-size:12.5px; font-weight:800; margin:2px 0 8px; }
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

/** Blob → base64(data: 빼고) — 크면 줄여서 다시 */
async function blobToB64(blob) {
  const read = (bb) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => no(new Error("사진을 읽지 못했어요")); r.readAsDataURL(bb); });
  let b = await read(blob);
  if (b.length <= MAX_B64) return b;
  const cv = await fileToCanvas(blob, 2000);
  for (let q = 0.8; q > 0.4; q -= 0.1) { b = cv.toDataURL("image/jpeg", q).split(",")[1]; if (b.length <= MAX_B64) break; }
  return b;
}
/** 사진 한 장 → 종이를 찾아 펴고 하얗게 · 손가락 · 자국 지우기(못 찾으면 펴기만 빼고) · 원본도. kind "pdf" 는 이미 스캔본 — 빨간색 지우기만 */
async function scanFile(file, { red = false, kind = "photo" } = {}) {
  const cv = await fileToCanvas(file, 2600);
  await new Promise((ok) => setTimeout(ok, 0));
  const r = kind === "pdf" ? scanCanvas(cv, { flatten: false, enhance: false, clean: false, red }) : scanCanvas(cv, { red });
  return { blob: await toBlob(r.canvas), orig: kind === "pdf" ? file : await toBlob(cv, 0.85), found: kind === "pdf" || r.found };
}
const RED_KEY = "ash.gradereq.red";
/** PDF(vFlat 등 스캔 앱으로 만든 것) → 쪽마다 JPEG — 이미 스캔본이라 그대로 */
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = PDFJS;
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS.replace("pdf.min.js", "pdf.worker.min.js"); ok(window.pdfjsLib); };
    sc.onerror = () => no(new Error("PDF 를 여는 도구를 불러오지 못했어요 — 인터넷을 확인해 주세요"));
    document.head.appendChild(sc);
  });
}
async function pdfPages(file, max, onPage) {
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const n = Math.min(doc.numPages, max);
  for (let i = 1; i <= n; i++) {
    const pg = await doc.getPage(i);
    const v0 = pg.getViewport({ scale: 1 });
    const vp = pg.getViewport({ scale: Math.min(4, 2000 / Math.max(v0.width, v0.height)) });
    const cv = document.createElement("canvas");
    cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    await onPage(await toBlob(cv, 0.86));
  }
  return doc.numPages;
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
  const [shots, setShots] = useState([]);               // 올릴 사진 [{ k(사진 번호), blob, orig, alt(원본으로), url, st: wait|up|ok|bad|err, msg }] — 쪽 칸 없이
  const [cover, setCover] = useState(null);             // { found, total } — 올린 사진에서 찾은 문항 수
  const [scan, setScan] = useState(false);              // 연속 스캔 화면
  const [adding, setAdding] = useState("");             // 앨범 · PDF 를 펴는 중
  const [who, setWho] = useState(null);                 // 이름 칸 대조 { written, match, ok, why }
  const [red, setRed] = useState(() => ls.get(RED_KEY) === "1");   // 빨간 색연필 지우기
  const shotsRef = useRef([]);
  shotsRef.current = shots;
  const flying = useRef(new Set());                     // 올리는 중인 사진 번호
  const reqRef = useRef(null);
  reqRef.current = req;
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
      setPick(null); setReq(j); setShots([]); setCover(null); setWho(null); setRes(null);
    } catch (e) {
      setErr(e.message);
      if (e.extra?.no_code) setByTitle(true);
    } finally { setBusy(false); }
  }
  const MAX = () => reqRef.current?.plan?.max || 30;
  const patch = (k, o) => setShots((xs) => xs.map((x) => (x.k === k ? { ...x, ...o } : x)));
  /** 사진 하나 더하기 — 비어 있는 가장 작은 번호(1~30) */
  function addShot(blob, { orig = null, found = true, note = "", kind = "photo" } = {}) {
    const used = new Set(shotsRef.current.map((x) => x.k));
    let k = 1; while (used.has(k)) k++;
    if (k > MAX()) return false;
    const item = { k, kind, blob, orig, alt: false, url: URL.createObjectURL(blob), st: "wait", msg: found ? note || "올릴 차례" : "종이 테두리를 못 찾아 그대로 · 올릴 차례" };
    shotsRef.current = shotsRef.current.concat(item);       // 그리기 전에 또 더해도 번호가 겹치지 않게
    setShots((xs) => xs.concat(item));
    return true;
  }
  // 올리기 — 한꺼번에 둘씩(서버가 사진 목록을 안전하게 합침)
  useEffect(() => {
    if (!req) return;
    const up = shots.filter((x) => x.st === "up").length;
    const next = shots.filter((x) => x.st === "wait" && !flying.current.has(x.k)).slice(0, Math.max(0, 2 - up));
    for (const x of next) upload(x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots, req]);
  async function upload(x) {
    const r0 = reqRef.current;
    flying.current.add(x.k);
    patch(x.k, { st: "up", msg: "올려서 읽는 중…" });
    try {
      const b64 = await blobToB64(x.alt && x.orig ? x.orig : x.blob);
      const j = await call("page", { id: r0.id, shot: x.k, image: b64 });
      if (!live.current || reqRef.current?.id !== r0.id) return;
      if (j.name) setWho(j.name);
      setCover({ found: j.found, total: j.total });
      patch(x.k, j.other ? { st: "bad", msg: "다른 프린트 같아요 — 지우고 이 프린트를 찍어 주세요" }
        : { st: "ok", msg: (j.read ? `${j.read}문항 읽음` : "이번 문항이 안 보여요") + (j.title_off ? " · 제목이 달라 보여요" : "") });
    } catch (e) {
      if (!live.current) return;
      patch(x.k, { st: "err", msg: e.message });
    } finally { flying.current.delete(x.k); }
  }
  async function drop(x) {
    shotsRef.current = shotsRef.current.filter((y) => y.k !== x.k);
    setShots((xs) => xs.filter((y) => y.k !== x.k));
    try { URL.revokeObjectURL(x.url); } catch { /* */ }
    if (["ok", "bad"].includes(x.st) && req) {
      try { const j = await call("drop", { id: req.id, shot: x.k }); setWho(j.name || null); setCover({ found: j.found, total: j.total }); } catch (e) { setToast(e.message); }
    }
  }
  function swapOrig(x) {
    const alt = !x.alt;
    setShots((xs) => xs.map((y) => (y.k === x.k ? { ...y, alt, url: (URL.revokeObjectURL(y.url), URL.createObjectURL(alt ? y.orig : y.blob)), st: "wait", msg: alt ? "원본으로 다시 올림" : "보정본으로 다시 올림" } : y)));
  }
  /** 빨간 색연필 지우기 켜고 끄기 — 이미 넣은 사진도 원본에서 다시 보정해 다시 올림 */
  async function toggleRed() {
    const on = !red;
    setRed(on); ls.set(RED_KEY, on ? "1" : "");
    const redo = shotsRef.current.filter((x) => x.orig && !x.alt && x.st !== "up");
    if (!redo.length) return;
    setAdding(on ? "빨간색을 지우는 중…" : "빨간색을 되살리는 중…");
    try {
      for (const x of redo) {
        const r = await scanFile(x.orig, { red: on, kind: x.kind });
        setShots((xs) => xs.map((y) => (y.k === x.k ? { ...y, blob: r.blob, url: (URL.revokeObjectURL(y.url), URL.createObjectURL(r.blob)), st: "wait", msg: "다시 보정 · 올릴 차례" } : y)));
      }
    } catch (e) { setToast(e.message || "다시 보정하지 못했어요"); }
    finally { setAdding(""); }
  }
  async function addFiles(files) {
    const list = [...(files || [])];
    if (!list.length) return;
    let n = 0, skipped = 0;
    try {
      for (const f of list) {
        const room = MAX() - shotsRef.current.length;
        if (room <= 0) { skipped++; continue; }
        if (f.type === "application/pdf" || /\.pdf$/i.test(f.name || "")) {
          setAdding(`PDF 쪽을 펴는 중… (${f.name || "PDF"})`);
          const total = await pdfPages(f, room, async (page) => {
            const r = red ? await scanFile(page, { red, kind: "pdf" }) : { blob: page, orig: page };
            if (addShot(r.blob, { orig: page, kind: "pdf", note: "PDF 쪽 · 올릴 차례" })) n++;
          });
          if (total > room) skipped += total - room;
        } else if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name || "")) {
          setAdding(`사진을 펴는 중… ${n + 1}/${list.length}`);
          const r = await scanFile(f, { red });
          if (addShot(r.blob, { orig: r.orig, found: r.found })) n++;
        } else skipped++;
      }
    } catch (e) { setToast(e.message || "파일을 열지 못했어요"); }
    finally { setAdding(""); }
    if (skipped) setToast(`${skipped}장은 넣지 못했어요 (한 번에 ${MAX()}장까지 · 사진 · PDF 만)`);
  }
  async function finish() {
    setBusy(true);
    try { const j = await call("finish", { id: req.id }); setRes(j); loadMine(); }
    catch (e) { setToast(e.message); }
    finally { setBusy(false); }
  }
  async function cancel() {
    if (req) { try { await call("cancel", { id: req.id }); } catch { /* 무시 */ } }
    setReq(null); setShots([]); setCover(null); setRes(null); setWho(null); loadMine();
  }
  const again = () => { setReq(null); setRes(null); setShots([]); setCover(null); setWho(null); setCode(""); setTitle(""); setPick(null); };

  const nOk = shots.filter((x) => x.st === "ok").length;
  const anyUp = shots.some((x) => x.st === "up" || x.st === "wait") || !!adding;
  const nErr = shots.filter((x) => x.st === "err").length;
  const full = req && shots.length >= (req.plan.max || 30);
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
          {who ? (who.ok ? <>✓ 이름 확인 — 입력한 이름 「{req.name}」 · 종이에 적은 이름 「{who.written}」 · 선생님 명단에 있어요</> : <>⚠ {who.why}. 그대로 보내면 선생님이 확인한 뒤 등록돼요.</>)
            : req.name_found ? <>이름 「{req.name}」 — 선생님 명단에 있어요. 이름 칸이 찍힌 장을 올리면 종이에 적힌 이름과 한 번 더 맞대 봐요.</>
              : <>⚠ 선생님 강사도구에 「{req.name}」 학생이 없어요. 이름이 맞는지 확인해 주세요 — 그대로 보내면 선생님이 확인한 뒤 등록돼요.{" "}
                <button className="ag-sw" onClick={cancel}>이름 고치기</button></>}
        </div>
        <p className="sv-small" style={{ margin: "8px 0 10px", lineHeight: 1.6 }}>
          문제지{req.plan.pages.length ? ` ${req.plan.pages[req.plan.pages.length - 1]}쪽 남짓` : ""}을 <b>순서 상관없이 몇 장이든</b> 올려요. 서답형 답안지 · 따로 낸 답지에 답을 썼다면 그것도 같이요. 이름 칸이 있는 장(보통 1쪽)은 꼭 넣어 주세요.
        </p>
        <div className="ag-add">
          <button type="button" className="main" disabled={full || !!adding} onClick={() => setScan(true)}>📷 연속 스캔<small>카메라를 띄운 채 연달아 — 종이를 찾아 반듯하게 펴고 하얗게</small></button>
          <label aria-disabled={full || !!adding}>🖼 앨범 · 파일<small>여러 장 한 번에 · PDF(vFlat 스캔본)</small>
            <input type="file" accept="image/*,application/pdf,.pdf" multiple disabled={full || !!adding} onChange={(e) => { const fs = e.target.files; addFiles(fs ? [...fs] : []); e.target.value = ""; }} /></label>
          <label aria-disabled={full || !!adding}>📸 기본 카메라<small>한 장씩 (앱 안 카메라가 안 될 때)</small>
            <input type="file" accept="image/*" capture="environment" disabled={full || !!adding} onChange={(e) => { const fs = e.target.files; addFiles(fs ? [...fs] : []); e.target.value = ""; }} /></label>
        </div>
        <div className="ag-opt">
          <button type="button" className={red ? "on" : ""} aria-pressed={red} disabled={!!adding} onClick={toggleRed}>🖍 빨간 색연필 지우기 {red ? "켬" : "끔"}</button>
          <small>자동: 그림자 · 누런 조명 걷기 · 손가락 · 스테이플러 자국 지우기</small>
        </div>
        {adding && <p className="sv-small" style={{ margin: "0 0 8px" }}>{adding}</p>}
        {cover && cover.total > 0 && (
          <div className="ag-cov" style={{ color: cover.found >= cover.total ? "var(--good)" : "var(--muted)" }}>
            {cover.found >= cover.total ? `✓ ${cover.total}문항을 다 찾았어요` : `${cover.total}문항 가운데 ${cover.found}문항을 찾았어요${anyUp ? "" : " — 빠진 장이 있으면 더 올려 주세요"}`}
          </div>
        )}
        {shots.length > 0 && (
          <div className="ag-pages">
            {shots.map((x) => (
              <div key={x.k} className={`ag-pg ${x.st === "ok" ? "ok" : x.st === "bad" || x.st === "err" ? "bad" : ""}`}>
                <img src={x.url} alt={`${x.k}번째 사진`} />
                <span className="k">{x.k}</span>
                <button type="button" className="x" aria-label={`${x.k}번째 사진 지우기`} disabled={x.st === "up"} onClick={() => drop(x)}>✕</button>
                <small>{x.st === "up" ? "⏳ " : x.st === "ok" ? "✓ " : ""}{x.msg}</small>
                {x.st === "err" && <button type="button" className="sw" onClick={() => patch(x.k, { st: "wait", msg: "다시 올림" })}>다시 올리기</button>}
                {x.orig && x.orig !== x.blob && x.st !== "up" && <button type="button" className="sw" onClick={() => swapOrig(x)}>{x.alt ? "보정본으로" : "원본으로"}</button>}
              </div>
            ))}
          </div>
        )}
        {nErr > 0 && !anyUp && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)" }}>올리지 못한 사진 {nErr}장은 다시 올리거나 지워 주세요 — 그대로 확인하면 빠져요.</p>}
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 12 }}>
          <button className="sv-btn pri" onClick={finish} disabled={!nOk || busy || anyUp}>{busy ? "채점하는 중…" : "확인 — 채점받기"}</button>
          <button className="sv-btn ghost" onClick={cancel} disabled={busy}>그만두기</button>
        </div>
        <p className="sv-small" style={{ marginTop: 8 }}>찍은 사진은 선생님 강사도구에 스캔본으로 남아요.</p>
        {scan && <DocScanner count={shots.length} max={req.plan.max || 30} title={req.title || fmtCode(req.code)}
          red={red} onShot={(blob, m) => addShot(blob, { orig: m.orig, found: m.found })}
          onClose={(o) => { setScan(false); if (o?.error) setToast(o.error); }} />}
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
            푼 프린트를 찍어(연속 스캔 · 앨범 · PDF 여러 장) 보내면 선생님 강사도구에 바로 채점돼서 돌아와요. 종이 맨 위에 적은 이름과 여기 넣은 이름을 같이 확인해요.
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
    <SolveShell title="선생님께 채점 요청" back="#/" toast={toast} sub={req || res ? "" : "이름 → 프린트 코드 → 사진 여러 장(연속 스캔 · 앨범 · PDF) → 확인하면 바로 채점돼요."}>
      <style>{CSS}</style>
      {body}
    </SolveShell>
  );
}
