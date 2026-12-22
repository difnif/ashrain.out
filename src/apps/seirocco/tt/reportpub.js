// 강사도구 학부모 보고서 — 「상세 보고서」(웹) 게시의 약속(순수 함수: 화면 · 서버 · 시험이 같이 쓴다)
// 종이 보고서 3쪽의 QR → https://www.ashrainout.com/r#<표> → 로그인 없이 상세 보고서(src/pages/report/ReportView.jsx).
//   · 표(token): 보고서마다 하나, 추측할 수 없는 16자(80비트). 주소의 # 뒤에만 실려 서버 기록에 남지 않는다. 종이의 6자 코드와는 다른 것.
//   · 게시본: 저장 공간 teacher-tool/<강사 uid>/tt/reportpub/<보고서 id>/doc.json + <그림 이름>.jpg (비공개 버킷 — 서버가 표를 확인한 뒤에만 읽어 준다)
//   · 보고서 표의 options.share = { token, at, n, v } — 지우거나 off:true 면 주소가 닫힌다.
// 묶음 파일(bundle): 게시본을 한 파일로 — { kind, v, reportId, token, doc, images:{이름: data URL} }. 여러 명은 { kind: BUNDLES_KIND, items:[…] }.
//   doc 안의 그림은 "img:<이름>" 으로 적고, 올릴 때 그림만 따로 저장한다.

export const PUB_BASE = "https://www.ashrainout.com";
export const PUB_V = 1;
export const BUNDLE_KIND = "ashrain.report.bundle";
export const BUNDLES_KIND = "ashrain.report.bundles";
const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";       // 크록퍼드 32자 — 헷갈리는 I · L · O · U 없음
export const TOKEN_RE = /^[0-9A-HJKMNP-TV-Z]{16}$/;
export const IMG_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;
export const PUB_MAX_IMAGES = 80;
export const PUB_MAX_IMAGE_CHARS = 900_000;             // 그림 하나(data URL 글자 수) — 약 650KB
export const PUB_MAX_DOC_CHARS = 600_000;

/** 새 표 — 브라우저 · 노드의 암호용 난수(crypto.getRandomValues) */
export function newToken(rand = (a) => globalThis.crypto.getRandomValues(a)) {
  const b = rand(new Uint8Array(16));
  let s = "";
  for (let i = 0; i < 16; i++) s += ALPHA[b[i] & 31];
  return s;
}
/** 주소에서 읽은 글 → 표 모양으로(소문자 · 사이 글자 허용). 맞지 않으면 "" */
export function normToken(s) {
  const t = String(s || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  return TOKEN_RE.test(t) ? t : "";
}
export const pubUrl = (token, base = PUB_BASE) => `${String(base).replace(/\/+$/, "")}/r#${token}`;
/** 저장 공간의 게시본 폴더(<uid>/tt/ 아래 상대 경로) */
export const pubDir = (reportId) => `reportpub/${Number(reportId)}`;

/** doc 안에서 쓰는 그림 이름들("img:<이름>") — 차례대로, 겹치지 않게 */
export function imgRefs(doc) {
  const out = [], seen = new Set();
  const walk = (v) => {
    if (typeof v === "string") { if (v.startsWith("img:")) { const n = v.slice(4); if (IMG_NAME_RE.test(n) && !seen.has(n)) { seen.add(n); out.push(n); } } }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(doc);
  return out;
}

/** 파일에서 읽은 것 → 묶음 목록(한 명짜리 · 여러 명짜리 모두). 모양이 아니면 [] */
export function bundleList(json) {
  if (!json || typeof json !== "object") return [];
  if (json.kind === BUNDLES_KIND && Array.isArray(json.items)) return json.items.filter((x) => x && typeof x === "object");
  if (json.kind === BUNDLE_KIND) return [json];
  return [];
}

/** 묶음 하나 검사 → 못 올릴 까닭들(없으면 올려도 됨) */
export function checkBundle(b) {
  const err = [];
  if (!b || typeof b !== "object" || b.kind !== BUNDLE_KIND) return ["상세 보고서 묶음 파일이 아니에요"];
  if (b.v !== PUB_V) err.push(`묶음 판(v${b.v})을 이 화면이 읽지 못해요`);
  if (!Number.isInteger(b.reportId) || b.reportId <= 0) err.push("보고서 번호가 없어요");
  if (!TOKEN_RE.test(String(b.token || ""))) err.push("주소 표가 올바르지 않아요");
  const d = b.doc;
  if (!d || typeof d !== "object" || !d.student?.name || !d.period?.start || !d.period?.end || !d.summary) err.push("보고서 내용(doc)이 비었거나 모자라요");
  else {
    let len = 0;
    try { len = JSON.stringify(d).length; } catch { len = Infinity; }
    if (len > PUB_MAX_DOC_CHARS) err.push("보고서 내용이 너무 커요(그림은 images 로 따로 넣어야 해요)");
    if (/data:image\//.test(JSON.stringify(d).slice(0, PUB_MAX_DOC_CHARS + 1))) err.push("보고서 내용 안에 그림이 통째로 들어 있어요(img:이름 으로 적어야 해요)");
  }
  const im = b.images && typeof b.images === "object" ? b.images : {};
  const names = Object.keys(im);
  if (names.length > PUB_MAX_IMAGES) err.push(`그림이 너무 많아요(${names.length}개)`);
  for (const n of names) {
    if (!IMG_NAME_RE.test(n)) { err.push(`그림 이름이 올바르지 않아요: ${n}`); continue; }
    const v = im[n];
    if (typeof v !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)) err.push(`그림 ${n}: JPEG data URL 이 아니에요`);
    else if (v.length > PUB_MAX_IMAGE_CHARS) err.push(`그림 ${n}: 너무 커요`);
  }
  if (d && typeof d === "object") for (const n of imgRefs(d)) if (!(n in im)) err.push(`내용에서 쓰는 그림 ${n} 이(가) 묶음에 없어요`);
  return err;
}

/** data URL(JPEG) → 바이트 */
export function dataUrlBytes(u) {
  const b64 = String(u).split(",", 2)[1] || "";
  if (typeof atob === "function") { const s = atob(b64), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  return new Uint8Array(Buffer.from(b64, "base64"));
}

// ───────────── 게시 · 닫기의 차례(저장소 · 표를 만지는 일은 io 로 받는다 — 화면: reportdata.js, 시험: tests/reportpub.test.mjs)
// io = { get(id) → 보고서 줄({id, student_id, options}) | null, put(rel, bytes | 글, 종류), setOptions(id, options), removeDir(rel) }
/** 묶음 하나 게시 — 그림을 먼저, 내용(doc.json)을 맨 뒤에 올리고(읽는 쪽이 반쯤 올라간 것을 보지 않게), 끝으로 보고서 표에 적는다.
 *  이미 적힌 표(token)와 다르면 올리지 않는다: 인쇄해 나간 QR이 깨지지 않게. */
export async function publishBundle(bundle, io, { nameOf = null, onStep = null, now = () => new Date().toISOString() } = {}) {
  const errs = checkBundle(bundle);
  if (errs.length) throw new Error(errs[0]);
  const rep = await io.get(bundle.reportId);
  if (!rep) throw new Error(`보고서 ${bundle.reportId}번이 이 계정에 없어요`);
  const studentName = nameOf ? nameOf(rep.student_id) : null;            // nameOf(학생 id) → 이름: 다른 학생의 보고서에 올리지 않게
  if (nameOf && !studentName) throw new Error(`보고서 ${rep.id}번의 학생을 찾지 못했어요`);
  if (studentName && studentName !== bundle.doc.student.name) throw new Error(`묶음의 학생(${bundle.doc.student.name})이 이 보고서의 학생(${studentName})과 달라요`);
  const had = rep.options?.share;
  if (had?.token && had.token !== bundle.token) throw new Error("이 보고서에는 다른 주소가 이미 적혀 있어요 — 인쇄한 QR과 달라지므로 올리지 않았어요");
  const dir = pubDir(rep.id), names = Object.keys(bundle.images || {}), total = names.length + 1;
  let k = 0;
  for (const n of names) { await io.put(`${dir}/${n}.jpg`, dataUrlBytes(bundle.images[n]), "image/jpeg"); onStep?.(++k, total); }
  await io.put(`${dir}/doc.json`, JSON.stringify(bundle.doc), "application/json");
  onStep?.(total, total);
  const fresh = (await io.get(rep.id)) || rep;                          // 올리는 동안 다른 창에서 고친 것을 덮지 않게 다시 읽는다
  const share = { token: bundle.token, v: PUB_V, at: now(), n: names.length };
  await io.setOptions(rep.id, { ...(fresh.options || {}), share });
  return { id: rep.id, token: bundle.token, url: pubUrl(bundle.token), share };
}
/** 주소 닫기 — 닫힘을 먼저 적고(그 순간부터 안 열린다) 게시본을 지운다. 표는 남긴다: 같은 묶음을 다시 올리면 인쇄한 QR 그대로 다시 열린다. */
export async function closePub(reportId, io) {
  const rep = await io.get(reportId), sh = rep?.options?.share;
  if (!sh?.token) return null;
  const share = { token: sh.token, v: sh.v || PUB_V, off: true, at: null };
  await io.setOptions(rep.id, { ...(rep.options || {}), share });
  try { await io.removeDir(pubDir(rep.id)); } catch { /* 파일이 남아도 닫힘 표시가 먼저다 */ }
  return share;
}
/** 보고서 줄의 게시 상태 — "on"(열림) · "off"(닫음) · "wait"(주소만 있고 아직 안 올림) · null(주소 없음) */
export const pubState = (options) => { const sh = options?.share; return !sh?.token ? null : sh.off ? "off" : sh.at ? "on" : "wait"; };

// ───────────── 강사도구 › 보고서 첫 화면의 게시 카드(글만 만든다 — 붙이고 누르는 일은 report.js)
const escH = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const PUB_CARD_HTML = `<div class="card" id="rpPub"><h3 style="margin-top:0">상세 보고서(웹) — QR로 여는 화면</h3>
  <p class="sub small" style="margin:0 0 8px">종이 보고서 3쪽의 QR이 여는, <b>로그인 없이</b> 휴대폰으로 보는 상세 보고서예요(움직이는 격언 그림 해설 · 더 많은 풀이 발췌). 묶음 파일(.json)을 올리면 그 보고서의 주소가 열리고, 「닫기」를 누르면 더 열리지 않아요. 주소는 보고서마다 하나로 정해져 있어 다시 올려도 인쇄한 QR 그대로예요. 1월 보고서부터는 로그인한 뒤에 보게 바꿀 예정이에요.</p>
  <div class="row"><label class="btn small">묶음 파일 올리기<input type="file" id="rpPubFile" accept=".json,application/json" multiple hidden></label>
    <a class="btn ghost small" href="/r#demo" target="_blank" rel="noopener" style="text-decoration:none">본보기 화면 보기</a><span class="small sub" id="rpPubMsg"></span></div>
  <div id="rpPubList" style="margin-top:8px"></div></div>`;
/** 게시 목록 — rows: [{id, name, title, options}] (주소 표가 있는 보고서만 보인다). day(iso) → 보일 날짜 글 */
export function pubRowsHtml(rows, { origin = PUB_BASE, day = (iso) => String(iso || "").slice(5, 10).replace("-", "/") } = {}) {
  const rs = (rows || []).filter((r) => pubState(r.options));
  if (!rs.length) return `<p class="small sub" style="margin:0">아직 주소가 있는 보고서가 없어요.</p>`;
  return `<div class="rp-pub">${rs.map((r) => {
    const sh = r.options.share, st = pubState(r.options);
    const state = st === "on" ? `<span class="tag done">게시됨</span> <span class="small sub">${escH(day(sh.at))}</span>` : st === "off" ? `<span class="tag">닫힘</span> <span class="small sub">묶음을 다시 올리면 열려요</span>` : `<span class="tag">주소만 있음</span> <span class="small sub">묶음을 올리면 열려요</span>`;
    return `<div class="rp-pubrow"><div class="who"><b>${escH(r.name || "?")}</b> <span class="small sub">${escH(r.title)}</span></div><div class="st">${state}</div>
      <div class="act"><button class="btn ghost small" data-pq="${Number(r.id)}">QR · 주소</button>${st === "on" ? ` <a class="btn ghost small" href="${escH(pubUrl(sh.token, origin))}" target="_blank" rel="noopener" style="text-decoration:none">열기</a> <button class="btn ghost small" data-poff="${Number(r.id)}">닫기</button>` : ""}</div></div>`; }).join("")}</div>`;
}
