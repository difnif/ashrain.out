// ashrain.out — 선생님께 채점 요청 (#/solve/photo/ask[/<코드>], 2026-12-09)
// 흐름(Park): 이름 입력 → 프린트 코드 입력(없으면 프린트 이름 — 모의고사 · 매쓰플랫 변환 프린트) → 확인
//   → 사진 여러 장 올리기 — 쪽 칸 없이 · 아무 순서(문제지 · 서답형 답안지까지): 📸 사진 찍기(휴대폰 기본 카메라) · 🖼 앨범 · 파일 여러 장(사진 · PDF — vFlat 스캔본도).
//      사진은 찍은 그대로 올린다(긴 변만 줄임) — 앱 안 자동 스캔(종이 테두리 찾아 펴기 · 하얗게)은 인식이 부정확해 뺌(Park 2026-12-24). 안내는 「밝은 곳에서」 정도만.
//      올리는 동안 서버가 이름(이름 칸이 찍힌 사진) · 코드 · 제목을 미리 맞대 봄 → 확인
//   → 자동 채점 · 강사도구 반영 → 결과(맞음 · 틀림 · 안 풂 · 선생님 확인).
// 이름 2중 대조(입력한 이름 = 종이 1쪽 이름 = 강사도구 학생)가 맞으면 바로 등록, 아니면 보류(선생님이 확인하고 넣음 — 결과는 그대로 보여 줌).
// 정답 · 정답의 단서는 보여 주지 않는다(틀린 문항은 다시 풀어 다음 차로).
// 서버: api/_lib/gradereq.js (task gradereq) · 순수 부분: lib/gradereq.js · 강사도구 쪽: 채점 요청 탭(#/tt/requests)
import { useEffect, useRef, useState } from "react";
import { toBlob, dropRed, smallGray, tooDark } from "../../lib/docscan";
import SolveShell, { useToast } from "../solve/SolveShell";
import { supabase } from "../../supabaseClient";
import { fileToCanvas } from "../../lib/camera";
import { normCode, fmtCode } from "../../lib/testmaker";
import { RESULT_KO, studentWhy } from "../../lib/gradereq";
import CodeBoxes from "../../components/CodeBoxes";
import { deskCall } from "../../lib/hwapi";      // 여러 차 채점 숙제(#/hw/check/<코드> — pages/hw/HwDesk.jsx)에서 열었을 때
import { guestToken, GUEST_UNTIL_KO } from "../../lib/guest";      // 로그인 없이(서술형 대비, 12월 16일까지) — 로그인 표 대신 이 기기의 손님 표

const MAX_B64 = 3_800_000;
const NAME_KEY = "ash.gradereq.name";
const CSS = `
.ag-f { display:flex; flex-direction:column; gap:10px; }
.ag-f label { display:flex; flex-direction:column; gap:5px; font-size:12.5px; font-weight:800; color:var(--muted); }
.ag-f input { font-size:17px; font-weight:800; padding:11px 12px; border-radius:12px; border:1.5px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; min-width:0; }
.ag-f input::placeholder { letter-spacing:0; font-size:13.5px; font-weight:600; color:var(--muted); }
.ag-sw { align-self:flex-start; background:none; border:none; padding:2px 0; color:var(--accent); font-weight:800; font-size:12.5px; font-family:inherit; cursor:pointer; }
.ag-pick { display:flex; flex-direction:column; gap:6px; margin-top:8px; }
.ag-pick button { text-align:left; padding:10px 12px; border-radius:11px; border:1px solid var(--border); background:var(--surface2); color:var(--text); font-family:inherit; cursor:pointer; }
.ag-pick button b { display:block; font-size:13.5px; }
.ag-pick button small { color:var(--muted); font-size:11.5px; }
.ag-note { border:1.5px solid var(--accent); border-radius:14px; padding:12px 14px; margin:0 0 12px; background:var(--surface2); font-size:13.5px; line-height:1.65; }
.ag-note ul { margin:6px 0 10px; padding-left:18px; }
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
.ag-add > .wide { grid-column:1 / -1; flex-direction:row; gap:8px; padding:11px 8px; }
.ag-add > [aria-disabled="true"] { opacity:.5; }
.ag-tip { margin:0 0 10px; font-size:12.5px; line-height:1.6; color:var(--muted); word-break:keep-all; }
.ag-pg .tp { color:#B45309; font-weight:700; }
.rx-dark .ag-pg .tp { color:#FBBF24; }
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

let GUEST = false;
let HW = false;      // 방학 숙제 검사(#/hw/check) — 손님 표 + hw 프린트만(서버가 프린트로 가림)
let DESK = false;    // 여러 차 채점 숙제 — 로그인했으면 계정으로, 아니면 손님 표로(lib/hwapi.js)
async function call(op, body = {}) {
  if (DESK) return deskCall(op, body);
  let headers = { "content-type": "application/json" }, extra = {};
  if (GUEST) extra = { guest: guestToken() };
  else {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess?.session?.access_token;
    if (!token) throw Object.assign(new Error("세션이 만료됐어요 — 다시 로그인해 주세요"), { extra: {} });
    headers.authorization = `Bearer ${token}`;
  }
  let r;
  try {
    r = await fetch("/api/photo", { method: "POST", headers, body: JSON.stringify({ task: "gradereq", op, ...extra, ...body }) });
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
/** 사진 한 장 → 찍은 그대로(긴 변만 2600 으로 줄임). 종이를 찾아 펴거나 하얗게 하지 않는다(자동 스캔은 뺌 — Park 2026-12-24).
 *  red 를 켰으면 빨간 색연필만 지운다(원본도 함께 — 「원본으로」). kind "pdf"(스캔 앱 결과)는 그대로, red 면 빨간색만. dark: 어두운 사진(알림만) */
async function plainFile(file, { red = false, kind = "photo" } = {}) {
  if (kind === "pdf" && !red) return { blob: file, orig: file, dark: false };
  const cv = await fileToCanvas(file, 2600);
  await new Promise((ok) => setTimeout(ok, 0));
  const orig = kind === "pdf" ? file : await toBlob(cv, 0.85);
  const dark = kind !== "pdf" && tooDark(smallGray(cv, 240).gray);
  if (!red) return { blob: orig, orig, dark };
  const ctx = cv.getContext("2d", { willReadFrequently: true }), I = ctx.getImageData(0, 0, cv.width, cv.height);
  dropRed(I.data, cv.width, cv.height);
  ctx.putImageData(I, 0, 0);
  return { blob: await toBlob(cv, 0.85), orig, dark };
}
const DARK_TIP = "어둡게 찍혔어요 — 더 밝은 곳에서 다시 찍으면 더 잘 읽어요";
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
const noText = (l) => (/^\d+$/.test(l) ? `${l}번` : l);

// desk: 여러 차 채점 숙제에서 열 때 { code, name, onExit(), note(요청) → 안내, result(결과) → 결과 화면 } — 이름 · 코드 칸 없이 바로 시작
// auto: 이름 · 코드를 이미 확인하고 온 방학 숙제 검사 { code, name } — 바로 시작(막히면 이름 · 코드 칸이 보임)
export default function AskGrade({ initial = "", guest = false, hw = false, desk = null, auto = null }) {
  GUEST = guest || hw; HW = hw; DESK = !!desk;
  const home = desk ? `#/hw/check/${normCode(desk.code)}` : hw ? "#/hw" : guest ? "#/guest" : "#/";
  const [toast, setToast] = useToast();
  const [mine, setMine] = useState(null);
  const [name, setName] = useState(() => desk?.name || auto?.name || ls.get(NAME_KEY));
  const [code, setCode] = useState(normCode(desk?.code || auto?.code || initial));
  const [byTitle, setByTitle] = useState(false);       // 코드가 없어요 → 프린트 이름으로
  const [title, setTitle] = useState("");
  const [pick, setPick] = useState(null);               // 이름으로 찾은 후보
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [req, setReq] = useState(null);
  const [agree, setAgree] = useState(false);              // 숙제 검사 — 올리기 전 안내(이름 · 다른 프린트)를 읽고 확인
  const [shots, setShots] = useState([]);               // 올릴 사진 [{ k(사진 번호), blob, orig, alt(원본으로), url, st: wait|up|ok|bad|err, msg }] — 쪽 칸 없이
  const [cover, setCover] = useState(null);             // { found, total } — 올린 사진에서 찾은 문항 수
  const [adding, setAdding] = useState("");             // 앨범 · PDF 를 펴는 중
  const [who, setWho] = useState(null);                 // 이름 칸 대조 { written, match, ok, why }
  const [red, setRed] = useState(() => ls.get(RED_KEY) === "1");   // 빨간 색연필 지우기
  const shotsRef = useRef([]);
  shotsRef.current = shots;
  const flying = useRef(new Set());                     // 올리는 중인 사진 번호
  const [down, setDown] = useState("");                 // 선생님 쪽 AI 읽기가 멈춤(크레딧 · 키) — 남은 사진은 올리지 않고 기다린다(다시 시도를 눌러야 이어 올림)
  const reqRef = useRef(null);
  reqRef.current = req;
  const [res, setRes] = useState(null);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  const loadMine = () => (desk ? null : call("mine").then((j) => live.current && setMine(j)).catch(() => live.current && setMine({ requests: [] })));
  const begun = useRef(false);
  useEffect(() => { live.current = true; if (!desk) loadMine(); if ((desk || auto) && !begun.current) { begun.current = true; start(); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const nameOk = name.trim().length >= 2;
  const canGo = nameOk && (byTitle ? title.trim().length >= 2 : normCode(code).length === 6);
  async function start(extra = {}) {
    if (busy) return;
    setBusy(true); setErr("");
    ls.set(NAME_KEY, name.trim());
    try {
      const j = await call("start", { name: name.trim(), ...(byTitle ? { title: title.trim() } : { code: normCode(code) }), ...extra });
      if (j.pick) { setPick(j.pick); return; }
      setPick(null); setReq(j); setAgree(false); setShots([]); setCover(null); setWho(null); setRes(null); setDown("");
    } catch (e) {
      if (e.extra?.desk && e.extra?.code) { location.hash = `#/hw/check/${e.extra.code}`; return; }      // 여러 차 채점 숙제 — 그 화면으로
      setErr(e.message);
      if (e.extra?.no_code) setByTitle(true);
    } finally { setBusy(false); }
  }
  const MAX = () => reqRef.current?.plan?.max || 30;
  const gate1 = useRef(false);
  const patch = (k, o) => setShots((xs) => xs.map((x) => (x.k === k ? { ...x, ...o } : x)));
  /** 사진 하나 더하기 — 비어 있는 가장 작은 번호(1~30) */
  function addShot(blob, { orig = null, tip = "", note = "", kind = "photo" } = {}) {
    const used = new Set(shotsRef.current.map((x) => x.k));
    let k = 1; while (used.has(k)) k++;
    if (k > MAX()) return false;
    if (gate1.current) return false;                        // 안내 확인 전
    const item = { k, kind, blob, orig, alt: false, url: URL.createObjectURL(blob), st: "wait", tip, msg: note || "올릴 차례" };
    shotsRef.current = shotsRef.current.concat(item);       // 그리기 전에 또 더해도 번호가 겹치지 않게
    setShots((xs) => xs.concat(item));
    return true;
  }
  // 올리기 — 한꺼번에 둘씩(서버가 사진 목록을 안전하게 합침)
  useEffect(() => {
    if (!req || down) return;
    const up = shots.filter((x) => x.st === "up").length;
    const next = shots.filter((x) => x.st === "wait" && !flying.current.has(x.k)).slice(0, Math.max(0, 2 - up));
    for (const x of next) upload(x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots, req, down]);
  async function upload(x) {
    const r0 = reqRef.current;
    flying.current.add(x.k);
    patch(x.k, { st: "up", msg: "올려서 읽는 중…" });
    try {
      const b64 = await blobToB64(x.alt && x.orig ? x.orig : x.blob);
      const j = await call("page", { id: r0.id, shot: x.k, image: b64 });
      if (!live.current || reqRef.current?.id !== r0.id) return;
      if (j.queued) { patch(x.k, { st: "ok", msg: "올렸어요" }); return; }      // 로그인 없이 — 사진만 받아 둠(선생님이 채점)
      if (j.name) setWho(j.name);
      setCover({ found: j.found, total: j.total });
      patch(x.k, j.other ? { st: "bad", msg: "다른 프린트 같아요 — 지우고 이 프린트를 찍어 주세요" }
        : { st: "ok", msg: (j.read ? `${j.read}문항 읽음` : "이번 문항이 안 보여요 — 밝은 곳에서 종이가 다 나오게 다시 찍어 보세요") + (j.title_off ? " · 제목이 달라 보여요" : "") });
    } catch (e) {
      if (!live.current) return;
      patch(x.k, { st: "err", msg: e.message });
      if (e.extra?.ai_down || e.extra?.need_credit) setDown(e.message);      // 한 장이 막히면 나머지도 같은 까닭 — 줄줄이 보내지 않는다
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
    setShots((xs) => xs.map((y) => (y.k === x.k ? { ...y, alt, url: (URL.revokeObjectURL(y.url), URL.createObjectURL(alt ? y.orig : y.blob)), st: "wait", msg: alt ? "원본으로 다시 올림" : "빨간색 지운 사진으로 다시 올림" } : y)));
  }
  /** 빨간 색연필 지우기 켜고 끄기 — 이미 넣은 사진도 원본에서 다시 만들어 다시 올림(끄면 원본 그대로) */
  async function toggleRed() {
    const on = !red;
    setRed(on); ls.set(RED_KEY, on ? "1" : "");
    const redo = shotsRef.current.filter((x) => x.orig && !x.alt && x.st !== "up");
    if (!on) {                                              // 「원본으로」 골라 둔 사진은 이미 원본이 올라가 있다 — 다시 올리지 않고 단추만 치움
      shotsRef.current = shotsRef.current.map((y) => (y.alt && y.orig ? { ...y, blob: y.orig, alt: false } : y));
      setShots((xs) => xs.map((y) => (y.alt && y.orig ? { ...y, blob: y.orig, alt: false } : y)));
    }
    if (!redo.length) return;
    setAdding(on ? "빨간색을 지우는 중…" : "빨간색을 되살리는 중…");
    try {
      for (const x of redo) {
        const blob = on ? (await plainFile(x.orig, { red: true, kind: x.kind })).blob : x.orig;      // 끄면 원본 그대로
        setShots((xs) => xs.map((y) => (y.k === x.k ? { ...y, blob, url: (URL.revokeObjectURL(y.url), URL.createObjectURL(blob)), st: "wait", msg: on ? "빨간색 지움 · 올릴 차례" : "원본으로 · 올릴 차례" } : y)));
      }
    } catch (e) { setToast(e.message || "사진을 다시 만들지 못했어요"); }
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
          setAdding(`PDF 쪽을 꺼내는 중… (${f.name || "PDF"})`);
          const total = await pdfPages(f, room, async (page) => {
            const r = await plainFile(page, { red, kind: "pdf" });
            if (addShot(r.blob, { orig: page, kind: "pdf", note: "PDF 쪽 · 올릴 차례" })) n++;
          });
          if (total > room) skipped += total - room;
        } else if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name || "")) {
          setAdding(`사진을 넣는 중… ${n + 1}/${list.length}`);
          const r = await plainFile(f, { red });
          if (addShot(r.blob, { orig: r.orig, tip: r.dark ? DARK_TIP : "" })) n++;
        } else skipped++;
      }
    } catch (e) { setToast(e.message || "파일을 열지 못했어요"); }
    finally { setAdding(""); }
    if (skipped) setToast(`${skipped}장은 넣지 못했어요 (한 번에 ${MAX()}장까지 · 사진 · PDF 만)`);
  }
  /** 선생님 쪽이 고쳐진 뒤 — 못 올린 사진을 다시 줄 세워 이어서 올린다 */
  function retryAll() {
    setShots((xs) => xs.map((y) => (y.st === "err" ? { ...y, st: "wait", msg: "다시 올림" } : y)));
    setDown("");
  }
  async function finish() {
    setBusy(true);
    try { const j = await call("finish", { id: req.id }); setRes(j); loadMine(); }
    catch (e) { setToast(e.message); }
    finally { setBusy(false); }
  }
  async function cancel() {
    if (req) { try { await call("cancel", { id: req.id }); } catch { /* 무시 */ } }
    if (desk) { desk.onExit(); return; }
    setReq(null); setShots([]); setCover(null); setRes(null); setWho(null); loadMine();
  }
  const again = () => { setReq(null); setRes(null); setShots([]); setCover(null); setWho(null); setCode(""); setTitle(""); setPick(null); };

  const nOk = shots.filter((x) => x.st === "ok").length;
  const anyUp = shots.some((x) => x.st === "up" || (x.st === "wait" && !down)) || !!adding;
  const nErr = shots.filter((x) => x.st === "err").length;
  const full = req && shots.length >= (req.plan.max || 30);
const hold1 = !!req?.notice && !agree;                 // 안내를 확인하기 전에는 올리기 단추를 잠금
  gate1.current = hold1;
  let body;
  if (desk && res) body = desk.result(res);
  else if (desk && !req) {
    body = (
      <div className="sv-card">
        {err ? <p style={{ margin: "0 0 12px", fontSize: 14.5, lineHeight: 1.7 }}>{err}</p> : <p className="sv-small" style={{ margin: 0 }}>채점을 준비하는 중…</p>}
        {err && <button className="sv-btn pri" onClick={desk.onExit}>숙제 첫 화면으로</button>}
      </div>
    );
  } else if (res && res.status === "queued") {
    body = (
      <div className="sv-card">
        <div className="ag-who ok" style={{ marginTop: 0 }}>✓ 선생님께 보냈어요</div>
        <p className="sv-small" style={{ marginTop: 10 }}>선생님이 채점하면 이 화면 「최근에 보낸 것」에서 결과를 볼 수 있어요.</p>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 8 }}>
          <button className="sv-btn pri" onClick={again}>다른 시험 보내기</button>
          <button className="sv-btn ghost" onClick={() => (location.hash = home)}>처음으로</button>
        </div>
      </div>
    );
  } else if (res) {
    const s = res.summary || {};
    const done = res.status === "done";
    body = (
      <div className="sv-card">
        <div className="sv-sec" style={{ marginTop: 0 }}>{res.round > 1 ? `${res.round}차 ` : ""}채점 결과</div>
        <div className={`ag-who ${done || !res.hold_why ? "ok" : "warn"}`}>
          {done || !res.hold_why ? "✓ 선생님께 보냈어요" : <>⏸ 선생님이 확인할게요 — {res.hold_why}</>}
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
          {(s.X + s.U) > 0 && "틀린 문항은 다시 풀어서 또 보내 보세요."}
        </p>
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 8 }}>
          <button className="sv-btn pri" onClick={again}>다른 프린트 보내기</button>
          {hw && (s.X + s.U) > 0 && <button className="sv-btn ghost" onClick={() => (location.hash = `#/hw/ask/${res.code}`)}>{req?.sol ? "📖 해설 확인하기" : "❓ 질문하기"}</button>}
          <button className="sv-btn ghost" onClick={() => (location.hash = home)}>처음으로</button>
        </div>
      </div>
    );
  } else if (req) {
    body = (
      <div className="sv-card">
        <div className="sv-sec" style={{ marginTop: 0 }}>{req.title || fmtCode(req.code)}</div>
        <div className="sv-small">{fmtCode(req.code)} · {req.plan.n}문항{req.plan.kind === "retry" ? ` · ${req.plan.round}차(다시 푼 문항)` : ""}</div>
        {who && !who.ok && <div className="ag-who warn">⚠ {who.why}</div>}
        {!who && !req.name_found && (
          <div className="ag-who warn">⚠ 선생님 명단에 「{req.name}」 학생이 없어요. <button className="ag-sw" onClick={cancel}>이름 고치기</button></div>
        )}
        {desk ? <div style={{ margin: "8px 0 12px" }}>{desk.css && <style>{desk.css}</style>}{desk.note(req)}</div> : <p className="sv-small" style={{ margin: "10px 0 10px" }}>푼 종이를 모두 찍어 올려요 — 순서는 상관없어요.</p>}
        {hold1 && (
          <div className="ag-note" role="note">
            <b>올리기 전에 확인해 주세요</b>
            <ul><li>프린트 <b>첫 장에 이름을 정확하게</b> 적어야 채점이 돼요.</li><li>사진을 올리는 <b>순서는 상관없어요.</b></li><li><b>다른 프린트</b>를 찍은 사진이 섞이면 채점이 되지 않아요.</li></ul>
            <button type="button" className="sv-btn pri" onClick={() => setAgree(true)}>확인</button>
          </div>
        )}
        <div className="ag-add">
          <label className="main" aria-disabled={full || !!adding || hold1}>📸 {shots.length ? "한 장 더 찍기" : "사진 찍기"}<small>휴대폰 카메라가 열려요</small>
            <input type="file" accept="image/*" capture="environment" disabled={full || !!adding || hold1} onChange={(e) => { const fs = e.target.files; addFiles(fs ? [...fs] : []); e.target.value = ""; }} /></label>
          <label className="wide" aria-disabled={full || !!adding || hold1}>🖼 앨범 · 파일<small>찍어 둔 사진 · PDF 여러 장</small>
            <input type="file" accept="image/*,application/pdf,.pdf" multiple disabled={full || !!adding || hold1} onChange={(e) => { const fs = e.target.files; addFiles(fs ? [...fs] : []); e.target.value = ""; }} /></label>
        </div>
        <p className="ag-tip">💡 밝은 곳에서, 종이 한 장이 화면에 다 들어오게 찍어 주세요.</p>
        <div className="ag-opt">
          <button type="button" className={red ? "on" : ""} aria-pressed={red} disabled={!!adding} onClick={toggleRed}>🖍 빨간색 지우기 {red ? "켬" : "끔"}</button>
        </div>
        {adding && <p className="sv-small" style={{ margin: "0 0 8px" }}>{adding}</p>}
        {cover && cover.total > 0 && (
          <div className="ag-cov" style={{ color: cover.found >= cover.total ? "var(--good)" : "var(--muted)" }}>
            {cover.found >= cover.total ? `✓ ${cover.total}문항 다 찾았어요` : `${cover.total}문항 중 ${cover.found}문항 찾았어요${anyUp ? "" : " — 빠진 장을 더 올려 주세요"}`}
          </div>
        )}
        {shots.length > 0 && (
          <div className="ag-pages">
            {shots.map((x) => (
              <div key={x.k} className={`ag-pg ${x.st === "ok" ? "ok" : x.st === "bad" || x.st === "err" ? "bad" : ""}`}>
                <img src={x.url} alt={`${x.k}번째 사진`} />
                <span className="k">{x.k}</span>
                <button type="button" className="x" aria-label={`${x.k}번째 사진 지우기`} disabled={x.st === "up"} onClick={() => drop(x)}>✕</button>
                <small>{x.st === "up" ? "⏳ " : x.st === "ok" ? "✓ " : ""}{down && x.st === "wait" ? "기다리는 중" : x.msg}</small>
                {x.tip && <small className="tp">💡 {x.tip}</small>}
                {x.st === "err" && <button type="button" className="sw" onClick={() => { setDown(""); patch(x.k, { st: "wait", msg: "다시 올림" }); }}>다시 올리기</button>}
                {x.orig && x.orig !== x.blob && x.st !== "up" && <button type="button" className="sw" onClick={() => swapOrig(x)}>{x.alt ? "빨간색 지운 사진으로" : "원본으로"}</button>}
              </div>
            ))}
          </div>
        )}
        {down && (
          <div className="ag-who warn" role="alert" style={{ marginTop: 10 }}>
            ⚠ {down}
            <div style={{ marginTop: 4 }}>사진은 그대로 두었어요. 선생님이 고친 뒤 「다시 시도」를 누르면 이어서 올려요.</div>
            <button type="button" className="sv-btn ghost" style={{ marginTop: 8 }} onClick={retryAll}>다시 시도</button>
          </div>
        )}
        {!down && nErr > 0 && !anyUp && <p className="sv-small" style={{ marginTop: 8, color: "var(--bad)" }}>못 올린 사진 {nErr}장 — 다시 올리거나 지워 주세요.</p>}
        <div className="sv-row wrap" style={{ gap: 8, marginTop: 12 }}>
          <button className="sv-btn pri" onClick={finish} disabled={!nOk || busy || anyUp}>{busy ? "채점하는 중…" : "채점받기"}</button>
          <button className="sv-btn ghost" onClick={cancel} disabled={busy}>그만두기</button>
        </div>
      </div>
    );
  } else {
    body = (
      <>
        <div className="sv-card">
          <form className="ag-f" onSubmit={(e) => { e.preventDefault(); if (canGo) start(); }}>
            <label>내 이름<input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="선생님이 아는 이름 그대로 (예: 홍길동)" autoComplete="name" maxLength={30} /></label>
            {!byTitle ? (
              <label>프린트 코드 — 종이 오른쪽 위 여섯 글자<CodeBoxes value={code} onChange={(c) => { setCode(c); setErr(""); setPick(null); }} /></label>
            ) : (
              <label>프린트 이름<input value={title} onChange={(e) => { setTitle(e.target.value); setErr(""); setPick(null); }} placeholder="종이 맨 위 제목 (예: 2학기 기말 대비 1회)" maxLength={80} /></label>
            )}
            {!hw && <button type="button" className="ag-sw" onClick={() => { setByTitle(!byTitle); setPick(null); setErr(""); }}>{byTitle ? "← 코드로 넣기" : "코드가 없어요 (모의고사 · 다른 프린트) →"}</button>}
            {guest && !hw && <p className="sv-small" style={{ margin: 0 }}>로그인 없이는 서술형 대비 시험만 보낼 수 있어요({GUEST_UNTIL_KO}까지).</p>}
            {hw && <p className="sv-small" style={{ margin: 0 }}>이름은 선생님이 부르는 이름 그대로(성까지) — 종이에 쓴 이름과 같아야 선생님께 바로 들어가요.</p>}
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
        </div>
        {mine?.requests?.length > 0 && (
          <div className="sv-card">
            <div className="sv-sec" style={{ marginTop: 0 }}>최근에 보낸 것</div>
            <div className="ag-hist">
              {mine.requests.map((r) => (
                <button key={r.id} type="button" disabled={!r.summary} onClick={() => r.summary && setRes({ ...r, registered: r.status === "done" })}>
                  <span className="t">{r.title || fmtCode(r.code)} <small>· {r.round}차</small></span>
                  <small>{r.status === "done" || (r.status === "hold" && !r.hold_why) ? `맞음 ${r.summary?.O ?? 0}/${r.summary?.n ?? 0}` : r.status === "hold" || r.status === "queued" ? "채점 기다림" : r.status === "open" ? "보내다 멈춤" : "못 보냄"} · {fmtWhen(r.done_at || r.created_at)}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  }
  return (
    <SolveShell title={desk ? "숙제 채점" : hw ? "방학 숙제 검사" : "선생님께 채점 요청"} back={home} toast={toast} sub={req || res || desk ? "" : hw ? "다 푼 숙제 쪽을 찍어 올리면 바로 채점돼요." : "푼 종이를 찍어 보내면 바로 채점돼요."}>
      <style>{CSS}</style>
      {body}
    </SolveShell>
  );
}
