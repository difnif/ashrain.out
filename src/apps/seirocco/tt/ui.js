/* 애쉬레인 강사도구 PC — 화면 (2026-11-10)
   라우트: #/tt/convert[/for/학생id] · #/tt/register[/lib/코드[/학생id] | /for/학생id] · #/tt/grade[/코드[/학생id]] · #/tt/class · #/tt/students[/id] · #/tt/prints · #/tt/print/코드 · #/tt/log
   학생 화면 맨 위 「프린트 내기 · 채점」: 코드 하나로 프린트함에 넣고(보관함 · 지운 프린트도) 그 학생에게 출제 → 바로 채점 (2026-11-30)
   맨 위 칸은 프린트 코드면 채점, 학생 이름이면 그 학생 화면 */
import * as B from "./backend";
import { importView, pcAutoSync } from "./importer";
import { factoryView } from "./factory";            // 공장(템플릿 옷장 · 문제 공장 …)
import { reportView } from "./report";
import { animalView, animalSetOf, loadSet as loadAnimalSet, variantItems, M as avM, modeName } from "./animalprint";     // 동물 버전 출력 · 채점 화면의 동물 버전 글
import { animalById } from "../../../lib/animals";
import * as R from "./reportdata";
import { testsView } from "./tests";
import { surveyView } from "./survey";              // 설문 프린트 — O/X 대신 고른 기호 · 쓴 글 · 까닭 적기 (2026-12-07)
import { autoJudge, judge, TEMPLATES, parseProgress, parsePages, todayStr, monthStart, addMonths, monthLabel, parseFee, fmtWon, fmtMan,
  gradeKey, feeFor, planStart, parseGrades, fmtGrades, perWeekOpts, suggestFee, ymOf, validYm, ymLabel as ymText, monthChoices, resCode, baseRes } from "./logic";
import * as S from "./share";
import { GRADES as TERMS, unitName, placeRow } from "./curriculum";       // 프린트 학년 · 학기 · 단원
import { levelHint } from "./logic";
import { splitLabel, partLabel } from "./parts";
import { pointsMap, partPointsOf, itemsScore, itemScore, canPoint, fmtPts, num } from "./score";
import { GRADES, normGrade } from "./logic";          // 학생 학년 고르기
import { hangulToKeys } from "./logic";               // 코드 칸에 한글로 쳐도 그 자리 알파벳으로

const PH = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function mountTeacherTool(root) {
const $ = (s, el = root) => el.querySelector(s);
const $$ = (s, el = root) => [...el.querySelectorAll(s)];
const view = $("#tt-view");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CODE_ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const normCode = (s) => String(s || "").toUpperCase().split("").filter((c) => CODE_ALPHA.includes(c)).join("");
/* 프린트 코드 칸 — 글자 칸 6개(3 - 3)로 보인다. 실제로는 입력란 하나를 칸들 위에 투명하게 겹쳐 두고, 친 글자를 바꿔 칸에 그린다:
   한글 자판으로 쳐도 같은 자리 알파벳(ㅅ→T, 「사」→T K), 코드에 없는 글자 · 기호는 칸에 안 나옴.
   한글 조합 중에는 입력란 글자를 절대 고치지 않는다(고치면 조합이 꼬여 끝 글자가 바뀌던 문제) — 조합이 끝난 뒤에만 정리.
   el.value 는 늘 정리된 「ABC-DEF」 꼴을 돌려주고, el.value = … 로 넣어도 칸에 보인다 */
function codeInput(el) {
  if (!el || el.dataset.boxed) return;
  el.dataset.boxed = "1";
  const wrap = document.createElement("span");
  wrap.className = "cboxes";
  wrap.innerHTML = [0, 1, 2, 3, 4, 5].map((i) => `${i === 3 ? `<span class="cdash">-</span>` : ""}<span class="cbox" data-i="${i}"></span>`).join("");
  el.replaceWith(wrap);
  wrap.appendChild(el);
  el.classList.add("cinput");
  el.removeAttribute("maxlength"); el.removeAttribute("style"); el.removeAttribute("placeholder");
  el.setAttribute("autocomplete", "off"); el.setAttribute("autocapitalize", "characters"); el.setAttribute("autocorrect", "off");
  el.spellcheck = false; el.lang = "en";
  if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", "프린트 코드 6글자");
  const boxes = [...wrap.querySelectorAll(".cbox")];
  const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  const raw = () => desc.get.call(el);
  const conv = () => normCode(hangulToKeys(raw())).slice(0, 6);
  let composing = false;
  const paint = () => {
    const c = conv(), on = document.activeElement === el;
    boxes.forEach((b, i) => { b.textContent = c[i] || ""; b.classList.toggle("cur", on && i === Math.min(c.length, 5)); });
    wrap.classList.toggle("full", c.length === 6);
    wrap.classList.toggle("on", on);
  };
  const tidy = () => { if (composing) return; const c = conv(); if (raw() !== c) desc.set.call(el, c); paint(); };      // 조합이 아닐 때만 입력란을 정리
  Object.defineProperty(el, "value", { configurable: true, get: () => { const c = conv(); return c.length > 3 ? c.slice(0, 3) + "-" + c.slice(3) : c; },
    set: (v) => { desc.set.call(el, normCode(hangulToKeys(v)).slice(0, 6)); paint(); } });
  el.addEventListener("compositionstart", () => { composing = true; });
  el.addEventListener("compositionend", () => { composing = false; setTimeout(tidy, 0); });
  el.addEventListener("input", (e) => { if (e.isComposing) composing = true; paint(); if (!e.isComposing) tidy(); });
  el.addEventListener("focus", paint);
  el.addEventListener("blur", () => { composing = false; tidy(); });
  // 커서는 늘 끝에(칸 가운데를 눌러도) — 지우기는 끝 글자부터
  const toEnd = () => { if (composing) return; const n = raw().length; try { el.setSelectionRange(n, n); } catch { /* */ } };
  el.addEventListener("click", toEnd);
  el.addEventListener("keyup", (e) => { if (e.key && e.key.startsWith("Arrow")) toEnd(); });
  paint();
}
const fmtCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c || "");
// 저장 공간 파일은 비공개라 서명 주소가 필요 — 일단 빈 그림 + #tt=경로 로 두고 아래 풀이기가 바꾼다
const urlCache = new Map();          // rel → {u, t} — 다시 그릴 때 깜빡이지 않게 (서명 주소는 1시간이라 45분만 씀)
const fileUrl = (rel) => {
  const c = urlCache.get(String(rel));
  return c && (c.u.startsWith("blob:") || Date.now() - c.t < 45 * 60 * 1000) ? c.u : PH + "#tt=" + encodeURIComponent(String(rel));
};
const splitNames = (s) => String(s || "").split(/[\n,，、;·\t]+|\s{2,}/).map((x) => x.trim()).filter(Boolean)
  .flatMap((x) => (/^[가-힣]{2,4}( [가-힣]{2,4})+$/.test(x) ? x.split(" ") : [x]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("tt:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("tt:" + k, JSON.stringify(v)); } catch { /* 저장 안 돼도 됨 */ } },
};
// 화면을 그리는 중에 다른 화면으로 옮기면(또는 다시 그리면), 앞 화면이 늦게 받은 읽기(GET) 결과는 버린다 — 늦게 끝난 앞 화면이 새 화면을 덮지 않게.
// 보내기(POST)는 늘 끝까지 간다.
let routeSeq = 0;
const api = (path, body) => {
  if (body !== undefined) return B.api(path, body);
  const seq = routeSeq;
  return B.api(path).then((r) => (seq === routeSeq ? r : new Promise(() => {})), (e) => (seq === routeSeq ? Promise.reject(e) : new Promise(() => {})));
};
const upload = (file) => B.upload(file);
const uploadScan = (gid, file, round = null) => B.uploadScan(gid, file, round);

// PC가 내려 주던 /dl · /out · /scan 주소와 저장 공간 파일 열기·받기
async function openLink(href, download = false) {
  const w = download ? null : window.open("", "_blank");
  try {
    const r = href.startsWith("@file:") ? { url: (await B.resolve([href.slice(6)]))[href.slice(6)], name: href.slice(6).split("/").pop() } : await B.link(href);
    let url = r.url, name = r.name || "파일";
    if (r.json) url = URL.createObjectURL(new Blob([JSON.stringify(r.json, null, 1)], { type: "application/json" }));
    if (r.pdf) url = URL.createObjectURL(new Blob([r.pdf], { type: "application/pdf" }));
    if (r.blob) url = URL.createObjectURL(r.blob);
    if (!url) throw new Error("파일을 찾지 못했어요");
    if (w && !r.json && (r.view !== false)) { w.location.href = url; return; }
    if (w) w.close();
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => a.remove(), 1000);
  } catch (e) {
    if (w) w.close();
    toast(e.message, 4000);
  }
}
root.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || !root.contains(a)) return;
  const h = a.getAttribute("href");
  if (/^\/(dl|out|scan)\//.test(h)) { e.preventDefault(); openLink(h, a.hasAttribute("download") || /[?&]dl=1/.test(h)); }
  else if (h.includes("#tt=")) { e.preventDefault(); openLink("@file:" + decodeURIComponent(h.split("#tt=")[1]), a.hasAttribute("download")); }
}, true);
// 그림 주소 풀이기 (서명 주소·쪽 그림)
let resolving = false;
async function resolveFiles() {
  if (resolving) return;
  resolving = true;
  try {
    for (let pass = 0; pass < 3; pass++) {
      const els = $$('[src*="#tt="]').concat($$('a[href*="#tt="]').filter((a) => a.dataset.keep !== "1"));
      if (!els.length) break;
      const rels = [...new Set(els.map((el) => decodeURIComponent((el.getAttribute("src") || el.getAttribute("href")).split("#tt=")[1])))];
      let map = {};
      try { map = await B.resolve(rels); } catch (err) { console.warn(err); break; }
      for (const el of els) {
        const at = el.hasAttribute("src") ? "src" : "href";
        const rel = decodeURIComponent(el.getAttribute(at).split("#tt=")[1]);
        if (map[rel]) { el.setAttribute(at, map[rel]); urlCache.set(rel, { u: map[rel], t: Date.now() }); }
        else if (at === "src") el.setAttribute(at, PH);
      }
    }
  } finally { resolving = false; }
}
const mo = new MutationObserver(() => { clearTimeout(mo.t); mo.t = setTimeout(resolveFiles, 30); });
mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "href"] });

/* 스캔본 칸: 채점 하나의 학생 풀이 스캔본 올리기·보기·내려받기·지우기
   + 언제 스캔한 것인지(1차 채점 때 · 2차 채점 때 · 확실하지 않음) — 안 고르고 파일을 놓으면 잡아 두었다가 고르면 올림.
   opts.rounds = 그 채점의 차 수(3차까지 했으면 3차도 고를 수 있게) · opts.meta = {title, student}(vFlat 공유로 받을 때 파일 이름)
   안드로이드: 「vFlat으로 스캔」 → vFlat에서 「공유 → 강사도구」(앱으로 설치했을 때) → 이 채점 · 고른 차수로 저절로 올라감(#/tt/inbox) */
const whenText = (r) => (r ? `${r}차 채점 때` : "확실하지 않음");
const BOOK_R = 3;           // 교재 스캔본은 1 · 2 · 3차 채점 때 / 확실하지 않음 중에서 고름
function scanPanel(el, gid, scans, onChange = () => {}, opts = {}) {
  let pick = "";                 // "1" · "2" · … · "u"(확실하지 않음)
  let pending = [], busy = false, vwant = false;
  const android = S.isAndroid() && B.scanRoundOk();
  const nR = () => Math.max(2, opts.rounds || 1, ...scans.map((x) => x.round || 0));
  const choices = () => [...Array.from({ length: nR() }, (_, i) => [String(i + 1), whenText(i + 1)]), ["u", "확실하지 않음"]];
  const roundOf = (v) => (v && v !== "u" ? Number(v) : null);
  const counts = () => {
    const c = new Map();
    for (const x of scans) c.set(x.round || 0, (c.get(x.round || 0) || 0) + 1);
    return [...c.entries()].sort((a, b) => (a[0] || 99) - (b[0] || 99)).map(([r, n]) => `${r ? r + "차" : "확실하지 않음"} ${n}`).join(" · ");
  };
  const add = async (files) => {
    if (!files.length) return;
    if (busy) return toast("올리는 중이에요. 끝난 뒤에 다시 놓아 주세요");
    const ok = B.scanRoundOk();
    if (ok && !pick) { pending = files; draw(); return; }         // 언제 스캔한 것인지부터
    busy = true; pending = []; draw();
    const rd = ok ? roundOf(pick) : null;
    let n = 0;
    for (const f of files) {
      try { const r = await uploadScan(gid, f, rd); scans = r.scans; n++; } catch (e) { toast(f.name + ": " + e.message, 4000); }
    }
    busy = false;
    if (n) toast(`${n === 1 ? files[0].name : `스캔본 ${n}개`} 올렸어요${ok ? ` · ${whenText(rd)}` : ""}`);
    if (el.isConnected) draw();
    onChange(scans);
  };
  const draw = () => {
    const ok = B.scanRoundOk(), wait = (pending.length || vwant) && !pick;
    const sw = S.getScanWait(), waiting = sw && sw.gid === gid;
    el.innerHTML = `${ok ? `<div class="scanwhen${wait ? " need" : ""}"><b>언제 스캔한 것인가요?</b><span data-sseg></span>
        ${pending.length && !pick ? `<span class="small"><b>파일 ${pending.length}개를 골랐어요.</b> 언제 스캔한 것인지 고르면 바로 올라가요.</span><button class="btn ghost small" data-scancel>그만두기</button>`
          : vwant && !pick ? `<span class="small"><b>먼저 언제 스캔한 것인지 골라 주세요.</b> 그다음 「vFlat으로 스캔」</span>`
          : `<span class="sub small">${pick ? `지금 올리는 것: <b>${esc(whenText(roundOf(pick)))}</b>` : "먼저 고른 뒤 파일을 놓아도, 파일을 놓은 뒤 골라도 돼요"}</span>`}</div>`
        : `<p class="sub small" style="margin:0 0 8px">1차·2차 표시는 DB에 칸을 하나 더하면 켜져요 (supabase/2026-11_tt_scans_round.sql)</p>`}
      ${android ? `<div class="vflat"><a class="btn" data-vflat href="${esc(S.vflatHref())}">📷 vFlat으로 스캔</a>
        ${waiting ? `<span class="small"><b>vFlat에서 「공유 → 강사도구」를 기다리는 중</b> · ${esc(whenText(sw.round))} <button class="btn ghost small" data-vstop>그만두기</button></span>`
          : `<span class="sub small">스캔한 뒤 vFlat에서 「공유 → 강사도구」를 누르면 이 채점에 프린트 이름으로 올라와요</span>`}
        ${S.isStandalone() ? "" : S.canPromptInstall() ? `<button class="btn ghost small" data-install>강사도구를 이 기기에 앱으로 설치</button>`
          : `<span class="sub small">처음 한 번: Chrome 메뉴 ⋮ → 「앱 설치」(또는 「홈 화면에 추가」)를 해야 공유 목록에 「강사도구」가 생겨요</span>`}</div>` : ""}
      <div class="drop small-drop" data-sdrop>${busy ? `<b><span class="busy"></span>올리는 중…</b>` : `<b>스캔본(PDF·사진)을 끌어다 놓거나 눌러서 고르기</b><span class="sub small">여러 개 가능 · 나중에 분석용 내보내기에 같이 들어가요</span>`}
        <input type="file" accept=".pdf,image/*" multiple hidden></div>
      ${scans.length ? `<div class="scanlist">${scans.map((x) => `<div class="file">${x.kind === "pdf" ? "📄" : "🖼"} <a href="/scan/${x.id}" target="_blank">${esc(x.name)}</a>
        <span class="muted small">${x.pages}쪽 · ${(x.size / 1048576).toFixed(1)}MB · ${shortWhen(x.created_at)}</span>
        ${ok ? `<select class="tin sround${x.round ? "" : " unk"}" data-sround="${x.id}" title="언제 스캔한 것인지">${choices().map(([v, t]) => `<option value="${v}"${String(x.round || "u") === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>` : ""}
        <a class="btn ghost small"${ok ? "" : ` style="margin-left:auto"`} href="/scan/${x.id}?dl=1">받기</a><button class="x" data-sdel="${x.id}" title="지우기">×</button></div>`).join("")}</div>
        <div class="row" style="margin-top:8px">${ok ? `<span class="sub small">${esc(counts())}</span>` : ""}<a class="btn ghost small" href="/scan/all/${gid}.pdf" target="_blank" title="1차 → 2차 → 확실하지 않음 차례">한 PDF로 보기</a><a class="btn ghost small" href="/scan/all/${gid}.pdf?dl=1">한 PDF로 받기</a></div>` : ""}`;
    if (ok) seg($("[data-sseg]", el), choices(), pick, (v) => { pick = v; vwant = false; if (pending.length) add(pending); else draw(); });
    if ($("[data-scancel]", el)) $("[data-scancel]", el).onclick = () => { pending = []; draw(); };
    if ($("[data-vflat]", el)) $("[data-vflat]", el).onclick = (e) => {
      if (!pick) { e.preventDefault(); vwant = true; draw(); return; }          // 언제 스캔한 것인지부터
      S.setScanWait({ gid, round: roundOf(pick), title: (opts.meta || {}).title || "", student: (opts.meta || {}).student || "" });
      setTimeout(() => { if (el.isConnected) draw(); }, 300);                   // 기다리는 중 표시 (vFlat이 열리는 동안)
    };
    if ($("[data-vstop]", el)) $("[data-vstop]", el).onclick = () => { S.clearScanWait(); draw(); };
    if ($("[data-install]", el)) $("[data-install]", el).onclick = async () => { const okI = await S.promptInstall(); toast(okI ? "앱으로 설치했어요. 이제 vFlat 공유 목록에 「강사도구」가 보여요" : "설치하지 않았어요"); draw(); };
    const dz = $("[data-sdrop]", el), fin = $("input", dz);
    dz.onclick = () => { if (!busy) fin.click(); };
    fin.onchange = () => { add([...fin.files]); fin.value = ""; };
    ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
    dz.addEventListener("drop", (e) => add([...e.dataTransfer.files]));
    $$("[data-sround]", el).forEach((s) => (s.onchange = async () => {
      try { const r = await api("scans/" + s.dataset.sround, { round: roundOf(s.value) }); scans = r.scans; toast(`${whenText(roundOf(s.value))}(으)로 바꿨어요`); }
      catch (e) { toast(e.message, 5000); }
      draw(); onChange(scans);
    }));
    $$("[data-sdel]", el).forEach((b) => (b.onclick = async () => {
      const x = scans.find((s) => String(s.id) === b.dataset.sdel);
      if (!confirmInline(b)) return;
      try { const r = await api("scans/" + b.dataset.sdel, { delete: true }); scans = r.scans; toast(`${x ? x.name : "스캔본"} 지웠어요`); } catch (e) { toast(e.message); }
      draw(); onChange(scans);
    }));
  };
  draw();
}
// 창 안에서는 창을 하나 더 띄울 수 없어서(창이 하나뿐) 지우기 확인은 그 자리에서: 한 번 누르면 「지울까요?」, 3초 안에 한 번 더 누르면 지움
function confirmInline(b, ask = "지울까요?") {
  if (b.dataset.armed === "1") return true;
  b.dataset.armed = "1"; const t = b.textContent; b.textContent = ask; b.classList.add("armed");
  setTimeout(() => { if (b.isConnected) { b.dataset.armed = ""; b.textContent = t; b.classList.remove("armed"); } }, 3000);
  return false;
}
const scanLabel = (scans) => (scans && scans.length ? `스캔본 ${scans.length}` : "스캔본 올리기");
// [data-scan=채점id] 단추 (data-r = 차 수, data-t = 프린트 제목, data-n = 학생 이름) → 스캔본 창, 닫으면 단추 글자를 개수로
// afterClose(단추, 스캔본 목록) — 창을 닫은 뒤 화면을 다시 그릴 때(교재 화면: 스캔본이 생기면 「빼기」를 감춤)
function bindScanButtons(el, nameOf = (b) => b.dataset.n || "", afterClose = null) {
  $$("[data-scan]", el).forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    const sc = await scanModal(+b.dataset.scan, `${esc(nameOf(b))} · ${esc(b.dataset.t || "")} · 스캔본`, { rounds: +b.dataset.r || 1, meta: { title: b.dataset.t || "", student: nameOf(b) },
      onChange: (x) => { b.textContent = scanLabel(x); } });
    if (afterClose && sc) afterClose(b, sc);
  }));
}
// 스캔본 창 — 채점 화면·학생 기록·프린트 채점 기록에서 같이 씀
async function scanModal(gid, titleHtml, { rounds = 1, scans = null, meta = null, onChange = () => {} } = {}) {
  if (!scans) { try { scans = await api(`gradings/${gid}/scans`); } catch (e) { toast(e.message); return null; } }
  await modal(`<h2>${titleHtml}</h2><div id="scanBox"></div>`, [{ label: "닫기", value: null, cls: "ghost" }],
    { cls: "scanmodal", onOpen: (box) => scanPanel($("#scanBox", box), gid, scans, (sc) => { scans = sc; onChange(sc); }, { rounds, meta }) });
  return scans;
}

let toastT = 0;
// action = { label, fn } — 알림 안에 단추(예: 「되돌리기」)를 붙이고 조금 더 오래 보여 준다
function toast(msg, ms = 2600, action = null) {
  const t = $("#tt-toast");
  if (action) {
    t.innerHTML = `<span>${esc(msg)}</span><button type="button" class="tbtn">${esc(action.label)}</button>`;
    $("button", t).onclick = async () => { t.hidden = true; try { await action.fn(); } catch (e) { toast(e.message, 5000); } };
    ms = Math.max(ms, 8000);
  } else t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), ms);
}
// 입력을 마친 뒤 알림 + 「되돌리기」(업무 기록에 남긴 것을 되돌림)
function undoToast(msg, events) {
  if (!events || !events.length) return toast(msg);
  toast(msg, 8000, { label: "되돌리기", fn: async () => { const r = await api("undo", { events }); toast(r.n > 1 ? `${r.n}개 되돌렸어요` : "되돌렸어요"); route(); } });
}

/* 모달: actions = [{label, value, cls}] → 고른 value (바깥 클릭·Esc = null) */
function modal(html, actions = [{ label: "닫기", value: null, cls: "ghost" }], opts = {}) {
  return new Promise((resolve) => {
    const m = $("#tt-modal"), box = $("#tt-modalBox");
    box.className = "modal-box" + (opts.cls ? " " + opts.cls : "");
    box.innerHTML = html + (actions.length ? `<div class="modal-actions">${actions.map((a, i) =>
      `<button class="btn ${a.cls || ""}" data-i="${i}">${esc(a.label)}</button>`).join("")}</div>` : "");
    m.hidden = false;
    const done = (v) => { m.hidden = true; box.innerHTML = ""; document.removeEventListener("keydown", onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(null); } };
    document.addEventListener("keydown", onKey, true);
    m.onclick = (e) => { if (e.target === m) done(null); };
    $$(".modal-actions button", box).forEach((b) => (b.onclick = () => done(actions[+b.dataset.i].value)));
    if (opts.onOpen) opts.onOpen(box, done);
  });
}
const zoom = (src) => modal(`<img src="${esc(src)}" alt="">`, [], { cls: "zoom" });
// 그리기 정답(문제 그림 + 빨간 정답 선)을 크게 — 다 그린 모습으로
const zoomDraw = (box) => {
  const img = box.querySelector("img"), svg = box.querySelector("svg");
  const sv = svg ? svg.outerHTML.replace(/ style="stroke-dash[^"]*"| style="opacity[^"]*"/g, "") : "";
  return modal(`<div class="drawq big"><img src="${esc(img ? img.src : "")}" alt="">${sv}</div>`, [], { cls: "zoom" });
};
// 몇 월 데이터로 넣을지 고르기(채점 완료 때 · 결과 화면) — 지난달 · 이번 달 + 채점한 달 · 정한 달, 다른 달은 칸에.
// 돌려주는 것: "YYYY-MM" · "later"(나중에 정함) · ""(정한 달 지우기) · null(그만두기)
function pickMonth({ head, sub = "", current = null, guess = null, later = true, clear = false }) {
  const opts = monthChoices(today, guess, current);
  const sug = current || guess || ymOf(today);
  return modal(`<h2>${head}</h2>${sub ? `<p class="small" style="margin:0 0 6px"><b>${sub}</b></p>` : ""}
    <p class="sub small" style="margin-top:0">보고서에 이 달의 학습으로 들어가요. 채점한 날과 달라도 돼요 — 지난달에 푼 것을 이번 달에 채점했다면 지난달로.</p>
    <div class="mchips">${opts.map((m) => `<button type="button" class="btn ${m === sug ? "" : "ghost"}" data-m="${m}">${esc(ymText(m, today))} 데이터${m === current ? " (지금)" : ""}</button>`).join("")}</div>
    <div class="row" style="margin-top:10px"><span class="sub small">다른 달</span><input type="month" class="tin" id="pmOther" value="${sug}" style="min-width:0;width:170px"><button type="button" class="btn ghost small" id="pmGo">이 달로</button></div>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, ...(clear && current ? [{ label: "정한 달 지우기", value: "", cls: "ghost" }] : []),
      ...(later ? [{ label: "나중에 정하기", value: "later", cls: "ghost" }] : [])],
    { cls: "pmodal", onOpen: (box, done) => {
      $$("[data-m]", box).forEach((b) => (b.onclick = () => done(b.dataset.m)));
      const go = () => { const v = $("#pmOther", box).value; if (!validYm(v)) return toast("달을 골라 주세요"); done(v); };
      $("#pmGo", box).onclick = go;
      $("#pmOther", box).onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } };
      const first = $(`[data-m="${sug}"]`, box);
      if (first) first.focus();
    } });
}

const STATUS = {
  open: ["채점 중", "open"], done: ["채점 완료", "done"],
  paused_unsolved: ["덜 풂 · 이어서 채점", "pause"], paused_ungraded: ["채점 덜 함", "pause"],
};
const statusTag = (s) => { const [t, c] = STATUS[s] || [s, ""]; return `<span class="tag ${c}">${esc(t)}</span>`; };
const sumText = (s) => !s ? "" : `<span class="tag o">O ${s.O}</span> <span class="tag x">X ${s.X}</span>` +
  (s.T ? ` <span class="tag taught" title="O 가운데 선생님이 풀어 준 문제(번호에 박스)">풀어 줌 ${s.T}</span>` : "") +
  (s.S ? ` <span class="tag star" title="X 가운데 학생이 몰라서 스스로 별표 친 문제">★ 별표 ${s.S}</span>` : "") +
  (s.U ? ` <span class="tag u">안 풂 ${s.U}</span>` : "") + (s.P ? ` <span class="tag pass" title="푼 데까지만 채점하고 다음 번에 풀 문제로 넘긴 문항(다음 차에 들어감)">넘어감 ${s.P}</span>` : "") + (s.none ? ` <span class="tag">남음 ${s.none}</span>` : "");
// 배점 점수(모의고사 · 시험) 딱지 — 1차 점수, 다시 풀어 달라졌으면 「1차 → 지금」
const scoreTag = (g) => {
  if (!g || !g.score) return "";
  const s = g.score, s1 = g.score1 || s;
  const t = s1.got !== s.got ? `${fmtPts(s1.got)} → ${fmtPts(s.got)}` : fmtPts(s1.got);
  const tip = `배점으로 환산한 점수${s1.got !== s.got ? " (1차 → 다시 풀어 지금)" : ""}${s1.left ? ` · 아직 안 매긴 ${s1.left}문항 빼고` : ""}${s.est ? " · 하위 문제 배점 어림 포함" : ""}`;
  return ` <span class="tag score" title="${tip}">${t}<small> / ${fmtPts(s.max)}점</small></span>`;
};
const PTS_NOTE = "부분점수 · 감점은 DB에 supabase/2026-12_tt_mark_points.sql 을 넣어야 적을 수 있어요(관리자). 그 전에는 맞음 · 틀림으로만 점수를 셈해요.";
// 풀어 줌 · 별표 칸이 DB에 아직 없을 때 그 단추가 하는 말
const COL_NOTE = { T: "「풀어 줌」은 DB에 supabase/2026-11_tt_taught.sql 을 넣어야 써요(관리자)", TX: "「풀어 줌 — 틀림」은 DB에 supabase/2026-12_tt_taught_wrong_comment.sql 을 넣어야 써요(관리자)", S: "「별표」는 DB에 supabase/2026-12_tt_star.sql 을 넣어야 써요(관리자)" };
const CIRC = { 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤" };
// 목록용: 2차 이상이면 "1차 O 13 · X 8 → 최종" 한 줄을 덧붙임
const roundNote = (g) => !g || !g.n_rounds || g.n_rounds < 2 || !g.summary1 ? "" :
  `<div class="small muted">1차 O ${g.summary1.O} · X ${g.summary1.X}${g.summary1.U ? " · 안 풂 " + g.summary1.U : ""} → ${g.n_rounds}차까지 다시 풀어 최종</div>`;
const KIND_KO = { registered: "등록", wrong: "오답 모음" };
const nolab = (it) => it.label || String(it.seq);            // 등록 프린트는 "서답형 1" 같은 원래 번호
const nob = (it) => (/^\d+$/.test(nolab(it)) ? nolab(it) + "번" : nolab(it));
const groupBy = (arr, key) => { const m = new Map(); for (const x of arr) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
const day = (s) => (s || "").slice(0, 10);
const hm = (s) => (s || "").slice(11, 16);
const shortWhen = (s) => { if (!s) return ""; const d = day(s); return (d === today ? "오늘 " : d.slice(5).replace("-", "/") + " ") + hm(s); };
let today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/* ───────────────────────── 라우터 (채점 중 이탈 확인 포함) */
let stuQ = "";              // 학생 목록 찾기 (맨 위 칸에서 이름으로 찾았을 때도 여기에)
// 학년 고르는 칸 — 초1 ~ 고3(「학년 모름」 = 비움). 지금 값이 그 밖(예비중1 …)이면 그대로 하나 더 둔다
const gradeSel = (id, cur, attrs = "") => {
  const k = normGrade(cur);
  const opts = ["", ...GRADES, ...(k && !GRADES.includes(k) ? [k] : [])];
  return `<select class="tin gsel"${id ? ` id="${id}"` : ""} ${attrs}>${opts.map((g) => `<option value="${esc(g)}"${g === k ? " selected" : ""}>${g ? esc(g) : "학년 모름"}</option>`).join("")}</select>`;
};
let focusAdd = false;       // 맨 위 칸에서 학생을 찾아 열면 그 학생 화면 「프린트 추가」 칸에 커서
let lastAdded = null;       // 학생 화면에서 방금 낸 프린트 { sid, code, how, title, book }
let pendingDraft = null;    // 학생 화면에서 넣은 보관함 코드가 문항 확인이 필요할 때의 초안 { code, sid, d } — 등록 화면이 다시 받지 않게
let leaveGuard = null;      // () => Promise<boolean>
let curHash = location.hash;
let busyNav = false;
const onHash = async () => {
  if (busyNav) return;
  if (!location.hash.startsWith("#/tt")) return;      // 시록고의 다른 탭으로 — 뒷정리는 unmount 에서
  if (leaveGuard) {
    const target = location.hash;
    history.replaceState(null, "", curHash || "#/tt/convert");
    busyNav = true;
    let ok = false;
    try { ok = await leaveGuard(); } finally { busyNav = false; }
    if (!ok) return;
    leaveGuard = null;
    if (location.hash === target) route(); else location.hash = target;
    return;
  }
  route();
};
window.addEventListener("hashchange", onHash);
const onUnload = (e) => { if (leaveGuard && leaveGuard.dirty && leaveGuard.dirty()) { e.preventDefault(); e.returnValue = ""; } };
window.addEventListener("beforeunload", onUnload);

// React 화면(시험 만들기 · 시험지 인쇄)을 #tt-view 안에 — 다른 탭으로 가면 내린다
let reactRoot = null;
function unmountReact() {
  if (!reactRoot) return;
  const r = reactRoot; reactRoot = null;
  setTimeout(() => { try { r.unmount(); } catch { /* */ } }, 0);
}
async function mountReact(loader, props) {
  const seq = routeSeq;
  const [{ createRoot }, { createElement }, mod] = await Promise.all([import("react-dom/client"), import("react"), loader()]);
  if (seq !== routeSeq) return;
  unmountReact();
  view.innerHTML = "";
  const host = document.createElement("div");
  view.appendChild(host);
  reactRoot = createRoot(host);
  reactRoot.render(createElement(mod.default, props));
}

function route() {
  routeSeq++;
  curHash = location.hash;
  const parts = (location.hash.replace(/^#\/?(tt\/?)?/, "") || "today").split("/").map(decodeURIComponent);      // 처음 열면 「오늘」
  const tab = { print: "prints", wrong: "students", parts: "prints", bookcopy: "books", ask: "today", gradedata: "grade", animal: "prints", paper: "maker", survey: "grade", requests: "requests", alerts: "alerts" }[parts[0]] || parts[0];
  unmountReact();
  $$("#tt-tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
  window.scrollTo(0, 0);
  document.onkeydown = null;
  if (!location.hash.startsWith("#/tt")) return;
  const R = { convert: viewConvert, register: viewRegister, class: viewClass, students: viewStudents, prints: viewPrints, print: viewPrint, log: viewLog,
    grade: gradeRoute,
    export: viewExport, account: viewAccount, wrong: viewWrong, inbox: viewInbox, parts: viewParts, books: viewBooks, today: viewToday,
    bookcopy: viewBookCopy, ask: viewAsk, gradedata: viewGradeData, requests: viewRequests, alerts: viewAlerts,
    report: (...a) => reportView({ view, $, $$, esc, toast, modal }, ...a),
    tests: (...a) => testsView({ view, $, $$, esc, toast, modal }, ...a),
    import: (...a) => importView({ view, $, $$, esc, toast, modal, api, fmtCode }, ...a),
    factory: (...a) => factoryView({ view, $, $$, esc, toast, modal, api, fmtCode, fileUrl, upload }, ...a),
    animal: (...a) => animalView({ view, $, $$, esc, toast, modal, api }, ...a),
    survey: (...a) => surveyView({ view, $, $$, esc, toast, modal, api, fmtCode, normCode, fileUrl, zoom, shortWhen }, ...a),      // 설문 응답 적기 · 모아 보기
    maker: () => mountReact(() => import("./TestMaker.jsx"), { api: B.api, toast }),                     // 시험 만들기 (2026-12-07)
    paper: (c) => mountReact(() => import("./ExamPaper.jsx"), { code: normCode(c || ""), toast }) }[parts[0]];
  view.innerHTML = `<div class="card"><span class="busy"></span>불러오는 중…</div>`;
  refreshInboxTab();
  refreshReqTab();
  refreshAlertTab();
  (R || viewConvert)(...parts.slice(1)).catch((e) => { view.innerHTML = `<div class="card"><h2>문제가 생겼어요</h2><p class="sub">${esc(e.message)}</p></div>`; });
}

// 맨 위 칸: 프린트 코드면 채점, 학생 이름이면 그 학생 화면(「프린트 추가」에 커서) — 여럿이면 학생 목록을 그 이름으로 찾아 둠
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
$("#tt-codeForm").onsubmit = (e) => {
  e.preventDefault();
  const raw = $("#tt-codeInput").value.trim();
  if (HANGUL.test(raw)) { $("#tt-codeInput").value = ""; openStudentByName(raw); return; }
  const c = normCode(raw);
  if (c.length !== 6) return toast("프린트 코드 6글자(예: 7KQ-3MP)나 학생 이름을 넣어 주세요");
  $("#tt-codeInput").value = "";
  location.hash = "#/tt/grade/" + c;
};
$("#tt-codeInput").addEventListener("input", (e) => {
  if (e.isComposing || HANGUL.test(e.target.value)) return;          // 학생 이름은 그대로 (한글 조합 중에 글자를 지우지 않게)
  const c = normCode(e.target.value);
  e.target.value = c.length > 3 ? c.slice(0, 3) + "-" + c.slice(3, 6) : c;
});
// 이름으로 학생 찾기: 이름이 똑같은 학생 → 그 학생, 아니면 이름에 들어간 학생이 하나뿐이면 그 학생
function findStudents(list, q) {
  const t = String(q || "").replace(/\s+/g, "");
  if (!t) return list;
  const same = list.filter((s) => s.name.replace(/\s+/g, "") === t);
  if (same.length) return same;
  return list.filter((s) => s.name.replace(/\s+/g, "").includes(t) || (s.grade && s.grade.replace(/\s+/g, "") === t));
}
async function openStudentByName(q) {
  let list;
  try { list = await B.api("students"); } catch (e) { return toast(e.message, 4000); }
  const hits = findStudents(list, q);
  if (hits.length === 1) {
    focusAdd = true;
    const h = "#/tt/students/" + hits[0].id;
    if (location.hash === h) route(); else location.hash = h;
    return;
  }
  if (!hits.length) toast(`「${q}」 학생을 찾지 못했어요`, 3000);
  stuQ = q;
  if (location.hash === "#/tt/students") route(); else location.hash = "#/tt/students";
}

/* 학생 이름 칩 입력: 쉼표·줄바꿈·Enter로 나눔 + 기존 학생 고르기 */
function nameChips(el, students, initial = [], onChange = () => {}) {
  let names = [...new Set(initial)];
  const draw = () => {
    const active = students.filter((s) => s.active && !names.includes(s.name));
    el.innerHTML = `<div class="chips">${names.map((n, i) => `<span class="chip sel">${esc(n)}<button data-i="${i}" title="빼기">×</button></span>`).join("")}
      <input class="tin" placeholder="${names.length ? "더 넣기" : "이름 입력 (쉼표·Enter로 여러 명)"}"></div>
      ${active.length ? `<div class="chips" style="margin-top:6px">${active.slice(0, 40).map((s) => `<span class="chip pick" data-n="${esc(s.name)}">+ ${esc(s.name)}</span>`).join("")}</div>` : ""}`;
    const inp = $("input", el);
    const add = () => { const v = splitNames(inp.value); if (v.length) { names = [...new Set([...names, ...v])]; draw(); onChange(names); $("input", el).focus(); } };
    inp.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
      if (e.key === "Backspace" && !inp.value && names.length) { names.pop(); draw(); onChange(names); $("input", el).focus(); }
    };
    inp.onblur = add;
    inp.onpaste = () => setTimeout(add, 0);
    $$(".chip.sel button", el).forEach((b) => (b.onclick = () => { names.splice(+b.dataset.i, 1); draw(); onChange(names); }));
    $$(".chip.pick", el).forEach((c) => (c.onclick = () => { names.push(c.dataset.n); draw(); onChange(names); }));
  };
  draw();
  return { get: () => { const inp = $("input", el); if (inp && inp.value.trim()) { names = [...new Set([...names, ...splitNames(inp.value)])]; } return names; } };
}

function seg(el, options, value, onChange) {
  el.classList.add("seg");
  el.innerHTML = options.map(([v, t]) => `<button type="button" data-v="${esc(v)}" class="${v === value ? "on" : ""}">${esc(t)}</button>`).join("");
  $$("button", el).forEach((b) => (b.onclick = () => { $$("button", el).forEach((x) => x.classList.toggle("on", x === b)); onChange(b.dataset.v); }));
}

/* ───────────────────────── 1. 변환 */
// #/tt/convert · 학생 화면에서: #/tt/convert/for/<학생id> (출제 대상에 그 학생을 넣어 둠)
// 주관식 표시 기본값 — 어지간한 건 단답형, 제목에 「모의고사」가 있으면 서답형(손으로 고르면 그대로)
const labelFor = (title) => (/모의\s*고사/.test(title || "") ? "서답형" : "단답형");

/* 매쓰플랫 변환 — 넣은 PDF마다(하나로 합치기면 하나) 「제목 · 윗줄 + 변환 설정」 칸이 생긴다.
   제목 · 부제는 파일 이름이 아니라 첫 장 첫머리 글자로 미리 채워 보여 주고, 여러 개면 옆으로 넘기며(끌어서) 살핀다 */
async function viewConvert(sub, a) {
  const [settings, students] = await Promise.all([api("settings"), api("students")]);
  today = settings.today || today;
  const forS = sub === "for" ? students.find((x) => x.id === Number(a)) || null : null;
  const d = settings.defaults || {};
  // 새 칸이 처음 갖는 값(PDF를 넣기 전 칸에서 바꾸면 여기에)
  const def = { template: d.template || "문정중", upper: d.upper || "", footer: d.footer || "", answer_design: d.answer_design !== false, targets: forS ? [forS.name] : [] };
  const st = { items: [], answers: [], mode: d.mode === "merge" ? "merge" : "each" };
  const bstate = new Map();          // 칸 열쇠 → { title, sub, upper, footer, template, label, labelTouched, titleTouched, subTouched, targets, answer_design }
  let seq = 0;
  view.innerHTML = `
    <h1>매쓰플랫 프린트 → 시험지 변환${forS ? ` <span class="sub">· ${esc(forS.name)}에게 내기</span>` : ""}</h1>
    ${forS ? `<div class="card forbar"><span>변환하면 프린트함에 들어가고 <b>${esc(forS.name)}</b>에게 바로 출제돼요 (출제 대상에 넣어 두었어요).</span>
      <a class="btn ghost small" href="#/tt/students/${forS.id}">← ${esc(forS.name)} 화면</a></div>` : ""}
    <div class="drop" id="drop"><b>PDF를 여기에 끌어다 놓으세요</b><span class="sub">또는 눌러서 고르기 · 여러 개 가능 · 빠른정답 PDF를 같이 놓으면 정답이 채워져요</span>
      <input type="file" id="fileIn" accept=".pdf,application/pdf" multiple hidden></div>
    <div class="row cvbar" id="cvbar"></div>
    <div class="cvstrip" id="blocks"></div>
    <div class="row" style="margin-top:12px"><button class="btn big" id="go" disabled>변환하기</button><span class="sub small" id="goHint">PDF를 먼저 넣어 주세요</span></div>
    <p class="sub small" style="margin:8px 0 0">PDF에 학생 이름이 적혀 있어도 지운 <b>이름 없는 판</b>으로 저장해요. 이름은 출력할 때 넣어요. 제목 · 부제는 첫 장 첫머리 글자로 채워요(비우면 그것으로).</p>
    <div id="out"></div>`;
  const fileIn = $("#fileIn"), drop = $("#drop");
  const newState = (key) => {
    if (!bstate.has(key)) bstate.set(key, { title: "", sub: "", upper: def.upper, footer: def.footer, template: def.template, label: "단답형", labelTouched: false,
      titleTouched: false, subTouched: false, targets: [...def.targets], answer_design: def.answer_design });
    return bstate.get(key);
  };
  // 칸 목록 — 파일마다(each) · 하나로(merge). 아직 파일이 없으면 기본값 칸 하나
  const blocks = () => {
    const sheets = st.items.filter((x) => !x.answer);
    if (!sheets.length) return [{ key: "def", items: [] }];
    if (st.mode === "merge" && sheets.length > 1) return [{ key: "merge", items: sheets }];
    return sheets.map((x) => ({ key: x.key, items: [x] }));
  };
  // 미리 읽은 제목 · 부제를 칸에(손으로 고친 칸은 그대로)
  const fillFromPeek = (b) => {
    const bs = newState(b.key), pk = b.items.length ? b.items[0].peek : null;
    if (!pk) return;
    if (!bs.titleTouched) bs.title = pk.title || "";
    if (!bs.subTouched) bs.sub = b.items.length > 1 ? [...new Set(b.items.map((x) => x.peek && x.peek.sub).filter(Boolean))].slice(0, 2).join(" · ") : pk.sub || "";
    if (!bs.labelTouched) bs.label = labelFor(bs.title);
  };
  const add = async (list) => {
    const fresh = [];
    for (const f of list) {
      if (!/\.pdf$/i.test(f.name)) { toast(f.name + ": PDF만 넣을 수 있어요"); continue; }
      if (st.items.some((x) => x.file.name === f.name && x.file.size === f.size)) continue;
      const it = { key: "f" + ++seq, file: f, up: null, peek: null, answer: false };
      st.items.push(it); fresh.push(it);
    }
    if (st.mode === "merge") fresh.forEach((it) => newState(it.key));
    draw();
    for (const it of fresh) {
      try {
        it.up = await upload(it.file);
        it.peek = await api("convert/peek", { upload: it.up.id });
        it.answer = !!it.peek.answer;
      } catch (e) { it.peek = { title: "", sub: "", from: "", error: e.message }; }
      if (!st.items.includes(it)) continue;
      for (const b of blocks()) if (b.items.includes(it)) fillFromPeek(b);
      draw();
    }
  };
  const remove = (key) => { st.items = st.items.filter((x) => x.key !== key); bstate.delete(key); draw(); };
  const fileChip = (x) => `<span class="cvfile">📄 ${esc(x.file.name)} <span class="muted small">${(x.file.size / 1048576).toFixed(1)}MB</span><button type="button" class="x" data-rm="${x.key}" title="빼기">×</button></span>`;
  const blockHtml = (b, i, n) => {
    const bs = newState(b.key), none = !b.items.length;
    const busy = b.items.some((x) => !x.peek);
    const pk = b.items[0] && b.items[0].peek;
    const how = none ? "PDF를 넣으면 첫 장 첫머리 글자로 제목 · 부제를 채워요" : busy ? `<span class="busy"></span>첫 장 읽는 중…`
      : pk && pk.title ? (pk.from === "mathflat" ? "첫 장 머리글(매쓰플랫 제목)에서 읽었어요" : "첫 장 첫머리 글자에서 읽었어요") : "첫 장에서 제목을 못 찾았어요 — 적어 주세요(비우면 파일 이름)";
    return `<div class="card cvb" data-k="${b.key}">
      <div class="cvb-h">${n > 1 ? `<b class="cvn">${i + 1} / ${n}</b>` : ""}${b.items.map(fileChip).join("") || `<span class="sub small">기본값 — PDF를 넣으면 프린트마다 칸이 생겨요</span>`}</div>
      <div class="cvsec">제목 · 윗줄 <span class="sub small">${how}</span></div>
      <div class="opt">
        <label class="k">제목</label><input class="tin" data-f="title" value="${esc(bs.title)}" placeholder="${none ? "PDF를 넣으면 채워요" : "비우면 첫 장 머리글 · 파일 이름에서"}"${none ? " disabled" : ""}>
        <label class="k">부제</label><input class="tin" data-f="sub" value="${esc(bs.sub)}" placeholder="(선택)"${none ? " disabled" : ""}>
        <label class="k">윗줄</label><input class="tin" data-f="upper" value="${esc(bs.upper)}" placeholder="예: 2026학년도 2학기">
        <label class="k">바닥글</label><input class="tin" data-f="footer" value="${esc(bs.footer)}">
      </div>
      <div class="cvsec">변환 설정</div>
      <div class="opt">
        <label class="k">양식</label><div class="row" style="gap:6px;align-items:flex-start"><div data-seg="template"></div><a class="btn ghost small" href="#/tt/factory/closet" title="템플릿 옷장 — 변환기에 걸 양식을 정해요">옷장</a></div>
        <label class="k">주관식 표시</label><div><div data-seg="label"></div><div class="sub small" style="margin-top:4px">${bs.labelTouched ? "손으로 골랐어요" : "제목에 「모의고사」가 있으면 서답형, 아니면 단답형"}</div></div>
        <label class="k">출제 대상</label><div data-chips></div>
        <label class="k">정답·해설</label><label class="small"><input type="checkbox" data-f="answer_design" ${bs.answer_design ? "checked" : ""}> 빠른 정답·해설지도 같은 양식으로 다시 짜기</label>
      </div></div>`;
  };
  function draw() {
    const bl = blocks(), sheets = st.items.filter((x) => !x.answer), ans = st.items.filter((x) => x.answer);
    const many = sheets.length > 1;
    $("#cvbar").innerHTML = `${many ? `<b class="small">여러 파일</b><div id="oMode"></div>` : ""}
      ${ans.length ? `<span class="small"><b>빠른정답</b> ${ans.map(fileChip).join(" ")}</span>` : ""}
      ${bl.length > 1 ? `<span class="sub small" style="margin-left:auto">옆으로 넘기거나 끌어서 프린트마다 살펴보세요</span><button type="button" class="btn ghost small" data-nav="-1" aria-label="앞 칸">‹</button><button type="button" class="btn ghost small" data-nav="1" aria-label="다음 칸">›</button>` : ""}`;
    if (many) seg($("#oMode"), [["each", "파일마다 따로 (일괄)"], ["merge", "하나로 합치기"]], st.mode, (v) => { st.mode = v; for (const b of blocks()) fillFromPeek(b); draw(); });
    const box = $("#blocks");
    box.classList.toggle("one", bl.length === 1);
    box.innerHTML = bl.map((b, i) => blockHtml(b, i, bl.length)).join("");
    for (const b of bl) {
      const el = $(`.cvb[data-k="${b.key}"]`, box), bs = newState(b.key), tgt = b.key === "def" ? def : bs;
      $$("input[data-f]", el).forEach((inp) => {
        const f = inp.dataset.f;
        inp.oninput = inp.onchange = () => {
          const v = inp.type === "checkbox" ? inp.checked : inp.value;
          if (b.key === "def") { if (f in def) def[f] = v; }
          bs[f] = v;
          if (f === "title") { bs.titleTouched = true; if (!bs.labelTouched && bs.label !== labelFor(v)) { bs.label = labelFor(v); drawLabel(); } }
          if (f === "sub") bs.subTouched = true;
        };
      });
      seg($('[data-seg="template"]', el), TEMPLATES, tgt.template, (v) => { tgt.template = v; bs.template = v; });
      const drawLabel = () => seg($('[data-seg="label"]', el), [["단답형", "단답형"], ["서답형", "서답형"]], bs.label, (v) => {
        bs.label = v; bs.labelTouched = true; el.querySelector('[data-seg="label"]').nextElementSibling.textContent = "손으로 골랐어요"; });
      drawLabel();
      nameChips($("[data-chips]", el), students, tgt.targets, (names) => { tgt.targets = [...names]; bs.targets = [...names]; });
    }
    $$("[data-rm]").forEach((x) => (x.onclick = (e) => { e.stopPropagation(); remove(x.dataset.rm); }));
    $$("[data-nav]").forEach((x) => (x.onclick = () => { const w = ($(".cvb", box) || {}).offsetWidth || 400; box.scrollBy({ left: Number(x.dataset.nav) * (w + 14), behavior: "smooth" }); }));
    const busy = st.items.some((x) => !x.peek);
    $("#go").disabled = !sheets.length || busy;
    $("#goHint").textContent = !st.items.length ? "PDF를 먼저 넣어 주세요" : busy ? "PDF를 읽는 중이에요…" : !sheets.length ? "시험지 PDF가 없어요 (빠른정답만 있어요)"
      : `시험지 ${bl.length}개 · 코드 ${bl.length}개`;
  }
  // 칸 줄 — 마우스로 끌어 옆으로 넘기기(터치는 손가락으로 그냥 밀면 됨). 입력 칸 · 단추 위에서는 끌지 않음
  {
    const box = $("#blocks");
    let drag = null;
    box.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || box.scrollWidth <= box.clientWidth + 2) return;
      if (e.target.closest("input,button,select,textarea,label,a,.chip,.seg")) return;
      drag = { x: e.clientX, left: box.scrollLeft, moved: false };
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 3) { drag.moved = true; box.classList.add("dragging"); }
      box.scrollLeft = drag.left - dx;
    });
    const end = () => { if (drag) { drag = null; box.classList.remove("dragging"); } };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  }
  drop.onclick = () => fileIn.click();
  fileIn.onchange = () => { add([...fileIn.files]); fileIn.value = ""; };
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => add([...e.dataTransfer.files]));
  draw();
  $("#go").onclick = async () => {
    const btn = $("#go");
    btn.disabled = true;
    const out = $("#out");
    try {
      for (const x of st.items) if (!x.up) x.up = await upload(x.file);
      const bl = blocks();
      out.innerHTML = `<div class="card"><span class="busy"></span>변환하는 중… 파일당 몇 초 걸려요</div>`;
      const r = await api("convert", {
        mode: st.mode,
        groups: bl.map((b) => { const bs = newState(b.key); return { uploads: b.items.map((x) => ({ id: x.up.id, name: x.file.name })), merge: true,
          options: { template: bs.template, label: bs.label, mode: st.mode, targets: bs.targets, title: bs.title, sub: bs.sub, upper: bs.upper, footer: bs.footer, answer_design: bs.answer_design } }; }),
        answers: st.items.filter((x) => x.answer).map((x) => ({ id: x.up.id, name: x.file.name })),
      });
      const anonN = r.made.reduce((a, p) => a + (p.anon_removed || 0), 0);
      out.innerHTML = `<h2 style="margin-top:18px">만든 시험지</h2>` + (anonN ? `<div class="card" style="background:#f0fdf4;border-color:#bbf7d0">PDF에 적힌 학생 이름을 지우고 이름 없는 판으로 저장했어요. 이름은 「이름 넣어 출력」에서 넣어요.</div>` : "") +
        r.made.map((p) => printCard(p) + `<div class="assign" data-acode="${p.code}"></div>`).join("") +
        r.errors.map((e) => `<div class="card" style="border-color:#fca5a5"><b>변환 못 함</b> · ${esc(e.files.join(", "))}<div class="sub small">${esc(e.error)}</div></div>`).join("");
      bindPrintCards(out);
      r.made.forEach((p) => assignRow($(`[data-acode="${p.code}"]`, out), p, students, forS));
      st.items = []; bstate.clear(); draw();
      toast(`${r.made.length}개 만들었어요` + (r.errors.length ? ` · ${r.errors.length}개 실패` : ""));
    } catch (e) {
      out.innerHTML = `<div class="card" style="border-color:#fca5a5"><b>변환 못 함</b><div class="sub">${esc(e.message)}</div></div>`;
    } finally { $("#go").disabled = !st.items.some((x) => !x.answer) || st.items.some((x) => !x.peek); }
  };
}

// ── 프린트 학년 · 학기(· 단원) 고르기 — 보고서의 학년 · 학기 찾기가 가장 먼저 본다(정하지 않으면 제목 · 부제로 짐작)
const LV_OF = { 초: "초등", 중: "중등", 고: "고등" };
const unitsOf = (g) => { const out = []; for (let no = 1; no <= 20; no++) { const n = unitName(g, no); if (n) out.push([no, n]); } return out; };
// 지금 짐작 — 보고서와 같은 방법(제목 · 부제 · 초등/중등 · 보관함 학년)
function guessCur(p) {
  const lib = p.options && p.options.library && p.options.library.grade;
  const gs = placeRow({ name: p.title || "", title: p.title || "", sub: p.sub || "", lv: p.level === "중등" ? "중" : p.level === "초등" ? "초" : "",
    gr: /^(초|중)[1-6]$/.test(lib || "") ? lib : "" }, -1);
  return gs.g ? `${gs.g}${gs.no != null ? ` ${gs.no}. ${gs.unit}` : gs.span ? ` ${gs.span[0]}~${gs.span[1]}단원` : ""}` : "";
}
// cur = {g, no} | null · guess = 지금 짐작 글 · onPick(g, no) — g "" = 정하지 않음
function curPick(el, cur, guess, onPick) {
  if (!el) return;
  const g0 = cur && cur.g ? cur.g : "", units = g0 ? unitsOf(g0) : [];
  el.innerHTML = `<b>학년 · 학기</b>
    <select class="tin" data-k="term" style="width:auto;min-width:0"><option value="">정하지 않음 — 제목 · 부제로 짐작</option>${TERMS.map((g) => `<option value="${g}"${g === g0 ? " selected" : ""}>${g}</option>`).join("")}</select>
    ${units.length ? `<select class="tin" data-k="unit" style="width:auto;min-width:0"><option value="">단원은 정하지 않음(여러 단원 · 문항 유형으로)</option>${units.map(([no, n]) => `<option value="${no}"${cur.no === no ? " selected" : ""}>${no}. ${esc(n)}</option>`).join("")}</select>` : ""}
    <span class="sub small">${g0 ? "보고서의 학년 · 학기 · 단원 찾기가 이것을 가장 먼저 봐요" : guess ? `보고서가 지금 이렇게 짐작해요: <b>${esc(guess)}</b> — 틀리면 골라 주세요` : "보고서가 제목 · 부제로 짐작해요 — 지금은 못 찾았어요"}</span>`;
  $('[data-k="term"]', el).onchange = (ev) => onPick(ev.target.value, null);
  const u = $('[data-k="unit"]', el);
  if (u) u.onchange = (ev) => onPick(g0, ev.target.value === "" ? null : +ev.target.value);
}

function printCard(p) {
  return `<div class="card"><div class="result">
    <span class="codebig">${esc(p.code_fmt)}</span>
    <div style="flex:1;min-width:200px"><b style="font-size:17px">${esc(p.title)}</b>
      <div class="sub small">${p.kind === "registered" ? "등록한 프린트" : p.kind === "wrong" ? "오답 모음 · " + esc(p.template) + " 양식" : esc(p.template) + " 양식"} · ${p.n_items}문항 (객관식 ${p.n_choice}) · ${p.pages}쪽 · 대상 ${p.targets.length ? p.targets.map((t) => esc(t.name)).join(", ") : "<span class='muted'>미지정</span>"}</div></div>
    <div class="row">
      <a class="btn ghost" href="/out/${p.code}/sheet.pdf" target="_blank" title="저장된 이름 없는 판">시험지 PDF</a>
      <button class="btn ghost" data-out="${p.code}" title="고른 학생 이름을 넣은 사본을 한 파일로">이름 넣어 출력</button>
      ${p.answer_pdf ? `<a class="btn ghost" href="${fileUrl(p.answer_pdf)}" target="_blank">정답해설 PDF</a>` : ""}
      <a class="btn ghost" href="#/tt/print/${p.code}" title="${p.n_answer_imgs ? `빠른정답 그림 ${p.n_answer_imgs}문항 · 글자 정답 ${p.n_answers}문항(자동 채점 가능)` : ""}">정답 ${p.n_answer_imgs ? `✓ ${p.n_answer_imgs}/${p.n_items}` : p.n_answers ? `(${p.n_answers}/${p.n_items})` : "입력"}</a>
      <a class="btn" href="#/tt/grade/${p.code}">채점</a>
    </div></div></div>`;
}
function bindPrintCards(el) {
  $$("[data-out]", el).forEach((b) => (b.onclick = () => printOut(b.dataset.out)));
}
// 등록 · 변환 결과 아래 「출제 · 채점」 줄 — 낸 학생을 누르면 그 학생 채점, 학생을 고르면 바로 출제 (프린트함에 들르지 않고)
async function assignRow(el, p, students, forS = null) {
  if (!el) return;
  try { p = await B.api("prints/" + p.code); } catch { /* 채점 기록 없이 그대로 */ }      // 채점을 끝낸 학생은 「채점 보기」로 (다시 열면 고치기가 되므로)
  const draw = () => {
    const tset = new Set(p.targets.map((t) => t.id));
    const rest = students.filter((x) => x.active && !tset.has(x.id));
    const gOf = (sid) => (p.gradings || []).find((g) => g.student_id === sid);
    if (!el.isConnected) return;
    el.innerHTML = `<div class="assignrow"><b class="small">출제 · 채점</b>
      ${p.targets.map((t) => `<a class="chip pick" style="text-decoration:none" href="${gradeHref(p.code, t.id, gOf(t.id))}" title="${esc(t.name)} ${gradeWord(gOf(t.id))}">${esc(t.name)} ${gradeWord(gOf(t.id))} →</a>`).join("") || `<span class="sub small">아직 낸 학생이 없어요</span>`}
      ${rest.length ? `<select class="tin" data-aadd style="min-width:0;width:auto"><option value="">+ 출제할 학생…</option>${rest.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>` : ""}
      ${forS ? `<a class="btn ghost small" href="#/tt/students/${forS.id}" style="margin-left:auto">← ${esc(forS.name)} 화면</a>` : ""}</div>`;
    const sel = $("[data-aadd]", el);
    if (sel) sel.onchange = async () => {
      const sid = Number(sel.value);
      if (!sid) return;
      sel.disabled = true;
      try {
        await api(`students/${sid}/prints`, { code: p.code });
        p = await B.api("prints/" + p.code);
        toast(`${(students.find((x) => x.id === sid) || {}).name || "학생"}에게 냈어요 — 이름을 누르면 채점`);
      } catch (e) { toast(e.message, 4000); }
      if (el.isConnected) draw();
    };
  };
  draw();
}

/* 이름 넣어 출력: 고른 학생마다 이름을 찍은 사본을 한 파일로 (저장본은 이름 없는 판 그대로) */
async function printOut(code, onlySid) {
  const openPdf = (sids, blank) => openLink(`/out/${code}/sheet.pdf?sid=${sids.join(",")}${blank ? "&blank=1" : ""}`);
  if (onlySid) return openPdf([onlySid], false);
  const [p, students] = await Promise.all([api("prints/" + code), api("students")]);
  const tset = new Set(p.targets.map((t) => t.id));
  const list = [...p.targets.map((t) => ({ id: t.id, name: t.name })), ...students.filter((s) => s.active && !tset.has(s.id)).map((s) => ({ id: s.id, name: s.name }))];
  const sel = new Set(p.targets.map((t) => t.id));
  let blank = false, rec = true;
  const v = await modal(`<h2>이름 넣어 출력 <span class="code sub">${esc(p.code_fmt)}</span></h2>
    <p class="sub small">고른 학생마다 이름을 넣은 사본을 <b>한 파일</b>로 이어 붙여요. 강사도구에 저장된 프린트는 이름 없는 판 그대로예요.
    ${p.has_name_box ? "" : "<br>이 프린트는 이름 칸을 못 찾아서 첫 쪽 왼쪽 위에 작게 넣어요."}</p>
    <div class="chips" id="oSel">${list.map((s) => `<span class="chip ${sel.has(s.id) ? "sel" : "pick"}" data-id="${s.id}">${esc(s.name)}${tset.has(s.id) ? ` <span class="small" style="opacity:.6">대상</span>` : ""}</span>`).join("") || `<span class="empty">학생이 없어요</span>`}</div>
    <div class="row" style="margin-top:10px"><label class="small"><input type="checkbox" id="oBlank"> 이름 없는 1부도 같이</label>
      <label class="small"><input type="checkbox" id="oRec" checked> 고른 학생을 출제 대상으로 기록</label></div>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, { label: "PDF 만들기", value: "go" }],
    { onOpen: (box) => {
      $$("#oSel .chip", box).forEach((c) => (c.onclick = () => { const id = +c.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); c.classList.toggle("sel", sel.has(id)); c.classList.toggle("pick", !sel.has(id)); }));
      $("#oBlank", box).onchange = (e) => (blank = e.target.checked);
      $("#oRec", box).onchange = (e) => (rec = e.target.checked);
    } });
  if (!v) return;
  const ids = list.filter((s) => sel.has(s.id)).map((s) => s.id);
  if (!ids.length && !blank) return openPdf([], true);
  if (rec) { const nw = list.filter((s) => sel.has(s.id) && !tset.has(s.id)).map((s) => s.name); if (nw.length) await api("prints/" + code, { targets: nw }).catch(() => {}); }
  openPdf(ids, blank);
}

/* ───────────────────────── 1-2. 프린트 등록 (내가 만든 프린트·애쉬레인 앱에서 출력한 문제) */
// #/tt/register · #/tt/register/lib/<코드> · 학생 화면에서: #/tt/register/for/<학생id> · #/tt/register/lib/<코드>/<학생id> (등록하면 그 학생에게 바로 출제)
async function viewRegister(sub, a, b) {
  const students = await api("students");
  const libCode = sub === "lib" ? a : "";
  const forSid = sub === "for" ? Number(a) : sub === "lib" && b ? Number(b) : 0;
  const forS = forSid ? students.find((x) => x.id === forSid) || null : null;
  const st = { sheet: null, answer: null, manifest: null };
  view.innerHTML = `
    <h1>프린트 등록${forS ? ` <span class="sub">· ${esc(forS.name)}에게 내기</span>` : ""}</h1>
    ${forS ? `<div class="card forbar"><span><b>${esc(forS.name)}</b>에게 낼 프린트를 등록해요 — 등록하면 프린트함에 들어가고 <b>${esc(forS.name)}</b>에게 바로 출제돼요.</span>
      <a class="btn ghost small" href="#/tt/students/${forS.id}">← ${esc(forS.name)} 화면</a></div>` : ""}
    <div class="card" id="libCard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">보관함에서 코드로 등록</h2>
      <span class="sub small">Claude와 만든 프린트 원본이 모여 있는 곳 — 쓸 것만 코드로 등록하면 프린트함에 보이고 채점할 수 있어요</span></div>
      <form class="row" id="libForm" autocomplete="off" style="margin-top:10px"><input class="tin codein" id="libCode" placeholder="프린트 코드 (예: 7KQ-3MP)" maxlength="9" style="font-size:18px;font-weight:800;letter-spacing:2px;width:230px;text-transform:uppercase">
        <button class="btn">보관함에서 받아 등록</button><button type="button" class="btn ghost" id="libList">보관함 목록</button></form>
      <div id="libOut"></div></div>
    <h2 style="margin-top:22px">PDF를 올려 등록</h2>
    <p class="sub" style="margin-top:-6px">Claude와 만든 프린트, 애쉬레인 앱에서 출력한 문제처럼 <b>매쓰플랫이 아닌 PDF</b>를 올려 코드를 붙이고 채점·기록에 씁니다.</p>
    <div class="drop" id="rdrop"><b>시험지 PDF를 끌어다 놓으세요</b><span class="sub">정답지 PDF(빠른 정답지·해설지)나 등록 정보(.json)도 같이 놓으면 정답이 미리 채워져요</span>
      <input type="file" id="rfile" accept=".pdf,.json,application/pdf,application/json" multiple hidden></div>
    <div class="slots" id="slots"></div>
    <div class="row" style="margin-top:12px"><button class="btn big" id="ranalyze" disabled>문항 나누기</button><span class="sub small" id="rhint">시험지 PDF를 먼저 넣어 주세요</span></div>
    <div id="rout"></div>`;
  const isAns = (n) => /정답|답지|해설|answer|key/i.test(n);
  const drawSlots = () => {
    const slot = (k, t, sub) => `<div class="slot ${st[k] ? "" : "empty"}"><b>${t}</b><div class="fn">${st[k] ? "📄 " + esc(st[k].name) : esc(sub)}</div>
      ${st[k] ? `<button class="btn ghost small" data-clear="${k}" style="margin-top:6px">빼기</button>${k !== "manifest" ? ` <button class="btn ghost small" data-swap="1" style="margin-top:6px">⇄ 시험지·정답지 바꾸기</button>` : ""}` : ""}</div>`;
    $("#slots").innerHTML = slot("sheet", "시험지 (필수)", "아직 없음") + slot("answer", "정답지 (선택)", "빠른 정답지·해설지 — 정답 칸 미리 채우기") +
      slot("manifest", "등록 정보 (선택)", "Claude가 함께 준 .json — 없으면 PDF 안에서 찾아요");
    $$("[data-clear]").forEach((b) => (b.onclick = () => { st[b.dataset.clear] = null; drawSlots(); }));
    $$("[data-swap]").forEach((b) => (b.onclick = () => { [st.sheet, st.answer] = [st.answer, st.sheet]; drawSlots(); }));
    $("#ranalyze").disabled = !st.sheet;
    $("#rhint").textContent = st.sheet ? "문항 번호를 찾아 문항마다 잘라 볼게요. 다음 화면에서 고칠 수 있어요." : "시험지 PDF를 먼저 넣어 주세요";
  };
  const add = (files) => {
    for (const f of files) {
      if (/\.json$/i.test(f.name)) st.manifest = f;
      else if (/\.pdf$/i.test(f.name)) {
        if (isAns(f.name) && !st.answer) st.answer = f;
        else if (!st.sheet) st.sheet = f;
        else if (!st.answer) st.answer = f;
        else toast("시험지 하나, 정답지 하나씩 등록해요");
      } else toast(f.name + ": PDF나 .json만 넣을 수 있어요");
    }
    if (!st.sheet && st.answer) { st.sheet = st.answer; st.answer = null; }
    drawSlots();
  };
  const drop = $("#rdrop"), fin = $("#rfile");
  drop.onclick = () => fin.click();
  fin.onchange = () => { add(fin.files); fin.value = ""; };
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => add(e.dataTransfer.files));
  drawSlots();

  // 보관함
  const libReg = async (code, restore = false) => {
    const out = $("#rout");
    out.innerHTML = `<div class="card" style="margin-top:16px"><span class="busy"></span>보관함에서 <span class="code">${esc(fmtCode(code))}</span>를 받아 문항을 나누는 중…</div>`;
    out.scrollIntoView({ block: "start", behavior: "smooth" });
    if (forS) {           // 학생을 정해 두었으면: 보관함 · 프린트함 · 지운 프린트 어디에 있든 넣고 그 학생에게 출제
      try {
        const r = await api(`students/${forS.id}/prints`, { code, restore });
        if (r.deleted) {
          out.innerHTML = `<div class="card" style="border-color:#fca5a5;margin-top:16px"><b>프린트함에서 지운 프린트예요</b> · <span class="code">${esc(r.code_fmt)}</span> ${esc(r.title)}
            <div class="row" style="margin-top:8px"><button class="btn small" id="rRestore">되살려서 ${esc(forS.name)}에게 출제</button></div></div>`;
          $("#rRestore").onclick = () => libReg(code, true);
          return;
        }
        if (r.draft) return regReview(r.draft, students, forS);
        if (r.book) { out.innerHTML = `<div class="card" style="margin-top:16px"><b>교재 「${esc(r.title)}」</b> — ${esc(HOW_KO[r.how] || HOW_KO.book)} <a class="btn ghost small" href="#/tt/books/${r.code}">교재 화면</a></div>`; return; }
        out.innerHTML = `<h2 style="margin-top:18px">${esc(HOW_KO[r.how] || HOW_KO.assigned)}</h2>${printCard(r.print)}<div class="assign"></div>`;
        bindPrintCards(out);
        assignRow($(".assign", out), r.print, students, forS);
        toast(`${fmtCode(code)} — ${forS.name}에게 ${r.how === "already" ? "이미 냈어요" : "냈어요"}`);
      } catch (e) {
        out.innerHTML = `<div class="card" style="border-color:#fca5a5;margin-top:16px"><b>보관함에서 등록하지 못했어요</b><div class="sub">${esc(e.message)}</div></div>`;
      }
      return;
    }
    try {
      const d = await api("library/register", { code });
      if (d.done) {    // 문항을 이미 나눠 둔 것이거나, 등록 정보로 바로 등록한 것
        out.innerHTML = `<h2 style="margin-top:18px">${d.auto ? "보관함에서 바로 등록했어요" : "보관함에서 꺼냈어요"}</h2>`
          + (d.auto ? `<p class="sub small">문항 ${d.n_items}개 · 정답 ${d.n_answers}개${d.n_sols ? ` · 해설 그림 ${d.n_sols}개` : ""}${(d.targets || []).length ? ` · 대상 ${d.targets.map(esc).join(", ")}` : ""} — 학생 이름은 지운 판으로 넣었어요.</p>` : "")
          + printCard(d.print) + `<div class="assign"></div>`;
        bindPrintCards(out);
        assignRow($(".assign", out), d.print, students);
        toast(fmtCode(code) + " 등록했어요");
        return;
      }
      regReview(d, students);
    }
    catch (e) {
      out.innerHTML = `<div class="card" style="border-color:#fca5a5;margin-top:16px"><b>보관함에서 등록하지 못했어요</b><div class="sub">${esc(e.message)}</div>
        ${/이미 등록/.test(e.message) ? `<a class="btn ghost small" href="#/tt/print/${code}" style="margin-top:8px">그 프린트 열기</a>` : ""}${/지운 프린트/.test(e.message) ? `<a class="btn ghost small" href="#/tt/prints" style="margin-top:8px">프린트함</a>` : ""}</div>`;
    }
  };
  const showLib = async () => {
    const out = $("#libOut");
    out.innerHTML = `<div style="margin-top:10px"><span class="busy"></span>보관함을 읽는 중…</div>`;
    let idx;
    try { idx = await api("library"); } catch (e) { out.innerHTML = `<div class="sub" style="margin-top:10px">${esc(e.message)}</div>`; return; }
    const list = idx.prints || [];
    if (!list.length) { out.innerHTML = `<div class="empty" style="margin-top:10px">보관함이 비어 있어요. 프린트 저장소(GitHub)에 올려 병합하면 몇 분 뒤 여기에 보여요.</div>`; return; }
    out.innerHTML = `<div class="row" style="margin-top:10px"><input class="tin" id="libQ" placeholder="제목·코드·학년·대상 학생으로 찾기" style="flex:1">
      <label class="small"><input type="checkbox" id="libHide" ${store.get("libHide", false) ? "checked" : ""}> 등록한 것 숨기기</label>
      <span class="sub small">${list.length}개${idx.updated ? " · " + esc(day(idx.updated)) + " 갱신" : ""}</span></div><div id="libRows"></div>`;
    const draw = () => {
      const q = $("#libQ").value.trim().toLowerCase(), hide = $("#libHide").checked;
      store.set("libHide", hide);
      const rows = list.filter((e) => (!hide || !e.registered) && (!q || [e.code, e.code_fmt, e.title, e.sub, e.grade, e.level, e.topic, (e.for || []).join(" ")].join(" ").toLowerCase().includes(q)));
      $("#libRows").innerHTML = rows.length ? `<table class="t" style="margin-top:8px"><tr><th>코드</th><th>제목</th><th>학년</th><th>만든 날</th><th>파일</th><th></th></tr>
        ${rows.slice(0, 300).map((e) => `<tr><td class="code">${esc(e.code_fmt)}</td><td><b>${esc(e.title)}</b>${e.sub ? `<div class="small muted">${esc(e.sub)}</div>` : ""}${(e.for || []).length ? `<div class="small muted">대상: ${e.for.map(esc).join(", ")}</div>` : ""}</td>
          <td class="small">${esc(e.grade || e.level || "")}</td><td class="sub small">${esc(e.made || "")}</td><td class="small">${(e.roles || []).map(esc).join(" · ")}</td>
          <td>${forS ? `<button class="btn small${e.registered ? " ghost" : ""}" data-lib="${e.code}" title="${e.registered ? "프린트함에 있는 프린트 — " : e.deleted ? "지운 프린트 — 되살려서 " : "등록하고 "}${esc(forS.name)}에게 출제">${e.registered ? "출제" : e.deleted ? "되살려 출제" : "등록 · 출제"}</button>`
            : e.registered ? `<a class="btn small ghost" href="#/tt/print/${e.code}">등록됨</a>` : e.deleted ? `<span class="tag" title="프린트함 「지운 프린트」에서 되살리세요">지운 프린트</span>` : `<button class="btn small" data-lib="${e.code}">등록</button>`}</td></tr>`).join("")}</table>
        ${rows.length > 300 ? `<p class="sub small">처음 300개만 보여요 — 찾기를 쓰세요</p>` : ""}` : `<div class="empty" style="margin-top:8px">찾는 것이 없어요</div>`;
      $$("[data-lib]").forEach((b) => (b.onclick = () => libReg(b.dataset.lib)));
    };
    $("#libQ").oninput = draw; $("#libHide").onchange = draw; draw();
  };
  codeInput($("#libCode"));
  $("#libForm").onsubmit = (e) => { e.preventDefault(); const c = normCode($("#libCode").value); if (c.length !== 6) return toast("코드 6글자를 넣어 주세요 (예: 7KQ-3MP)"); libReg(c); };
  $("#libList").onclick = showLib;
  if (sub === "lib") {
    const c = normCode(libCode);
    const pd = pendingDraft && pendingDraft.code === c && pendingDraft.sid === forSid ? pendingDraft : null;
    pendingDraft = null;
    if (c.length === 6) {
      $("#libCode").value = fmtCode(c);
      if (pd) { regReview(pd.d, students, forS); $("#rout").scrollIntoView({ block: "start" }); } else libReg(c);
    } else showLib();
  }

  $("#ranalyze").onclick = async () => {
    const btn = $("#ranalyze"); btn.disabled = true;
    const out = $("#rout");
    out.innerHTML = `<div class="card"><span class="busy"></span>올리고 문항을 찾는 중…</div>`;
    try {
      const body = {};
      for (const k of ["sheet", "answer", "manifest"]) if (st[k]) { const u = await upload(st[k]); body[k] = { id: u.id, name: u.name }; }
      const d = await api("register/analyze", body);
      regReview(d, students, forS);
    } catch (e) {
      out.innerHTML = `<div class="card" style="border-color:#fca5a5"><b>문항을 나누지 못했어요</b><div class="sub">${esc(e.message)}</div></div>`;
      btn.disabled = false;
    }
  };
}

function regReview(d, students, forS = null) {
  const out = $("#rout");
  const base = d.base;
  const items = d.items.map((it) => ({ ...it, keep: true }));
  let mode = d.method === "pages" ? "pages" : "items";
  let label = d.label || labelFor(d.title), labelTouched = !!d.label;          // 등록 정보에 적힌 것 > 제목에 「모의고사」면 서답형 · 아니면 단답형
  const msg = { manifest: `등록 정보로 문항 ${items.length}개를 읽었어요.`, auto: `문항 번호를 찾아 ${items.length}개로 나눴어요. 그림이 문항과 맞는지 훑어봐 주세요.`,
    pages: "문항 번호를 찾지 못했어요. 문항 수를 넣으면 그림 없이(쪽 단위로) 채점할 수 있어요." }[d.method];
  const guessed = items.filter((it) => it.answer_guess).length;
  out.innerHTML = `
    <div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between"><div><b>${esc(msg)}</b>
      ${guessed ? `<div class="sub small">정답지에서 정답 ${guessed}개를 읽어 노란 칸에 넣었어요. 맞는지 확인해 주세요.</div>` : ""}
      ${d.code ? `<div class="sub small">${d.library ? "보관함 코드" : "시험지에 찍힌 코드"} <b class="code">${esc(fmtCode(d.code))}</b>로 등록돼요.</div>` : ""}
      ${d.library ? `<div class="sub small">보관함 원본: ${(d.library.files || []).map((f) => esc(f.role || "기타")).join(" · ")}${d.library.made ? " · " + esc(d.library.made) + " 만듦" : ""}${(d.extras || []).length ? ` — 같이 받은 파일(${d.extras.map((x) => esc(x.name)).join(", ")})은 프린트 화면 「받기」에 붙어요` : ""}</div>` : ""}
      ${d.anon && d.anon.length ? `<div class="sub small" style="color:#15803d">학생 이름을 지운 이름 없는 판으로 저장해요: ${[...new Set(d.anon.map((x) => x.text))].map(esc).join(", ")} (${[...new Set(d.anon.map((x) => x.page))].join(", ")}쪽)</div>` : ""}
      <div class="sub small">${d.name_boxes && d.name_boxes.length ? "이름 칸을 찾았어요 — 출력할 때 그 자리에 학생 이름을 넣어요." : "이름 칸을 못 찾았어요 — 출력할 때 첫 쪽 왼쪽 위에 작게 넣어요."}</div></div>
      <button class="btn ghost small" id="rpages">시험지 쪽 보기</button></div>
      <div class="opt" style="margin-top:12px">
        <label class="k">제목</label><input class="tin" id="rtitle" value="${esc(d.title)}">
        <label class="k">부제</label><input class="tin" id="rsub" value="${esc(d.sub || "")}" placeholder="(선택)">
        <label class="k">주관식 표시</label><div id="rlabel"></div>
        <label class="k">학교급</label><div id="rlevel"></div>
        <label class="k">학년 · 학기</label><div class="row pcur" id="rcur"></div>
        <label class="k">출제 대상</label><div id="rtargets"></div>
        <label class="k">나누기</label><div class="row"><div id="rmode"></div><span id="rcountBox" class="row"><input type="number" class="tin" id="rcount" min="1" max="200" style="min-width:0;width:90px" value="${items.length || 10}"><span class="sub small">문항</span></span></div>
      </div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">문항 · 정답 <span class="sub small" id="rcnt"></span></h2>
      <details style="margin:0"><summary style="margin:0">정답 한꺼번에 붙여넣기</summary><textarea class="tin" id="rbulk" placeholder="1) ③ 2) 5 … 또는 순서대로 3 5 12 …" style="width:min(420px,80vw)"></textarea>
        <div><button class="btn small ghost" id="rfill">칸에 채우기</button></div></details></div>
      <div class="regitems" id="ritems" style="margin-top:10px"></div></div>
    <div class="row" style="justify-content:flex-end"><button class="btn big" id="rcommit">등록하고 코드 받기</button></div>`;
  const drawRLabel = () => seg($("#rlabel"), [["단답형", "단답형"], ["서답형", "서답형"]], label, (v) => { label = v; labelTouched = true; });
  drawRLabel();
  $("#rtitle").addEventListener("input", () => { if (!labelTouched && label !== labelFor($("#rtitle").value)) { label = labelFor($("#rtitle").value); drawRLabel(); } });
  let level = (d.library && ["초등", "중등", "고등"].includes(d.library.level) && d.library.level) || store.get("regLevel", "중등");
  seg($("#rlevel"), [["초등", "초등"], ["중등", "중등"], ["고등", "고등"]], level, (v) => { level = v; store.set("regLevel", v); drawRC(); });
  // 학년 · 학기(· 단원) — 고르면 등록 뒤 프린트에 적고, 학교급도 맞춘다
  let rcur = null;
  const regGuess = () => guessCur({ title: $("#rtitle").value, sub: $("#rsub").value, level, options: d.library ? { library: d.library } : {} });
  function drawRC() {
    curPick($("#rcur"), rcur, regGuess(), (g, no) => {
      rcur = g ? { g, no } : null;
      if (g && LV_OF[g[0]] && level !== LV_OF[g[0]]) {
        level = LV_OF[g[0]];
        seg($("#rlevel"), [["초등", "초등"], ["중등", "중등"], ["고등", "고등"]], level, (v) => { level = v; store.set("regLevel", v); drawRC(); });
      }
      drawRC();
    });
  }
  drawRC();
  ["rtitle", "rsub"].forEach((k) => { const x = $("#" + k); if (x) x.addEventListener("input", () => { if (!rcur) drawRC(); }); });
  const known = new Set(students.map((x) => x.name));
  const targets = nameChips($("#rtargets"), students, [...((d.library && d.library.for) || []).filter((n) => known.has(n)), ...(forS ? [forS.name] : [])]);
  const modes = [["items", "문항별로 자르기"], ["pages", "쪽 단위 (그림 없이)"]];
  seg($("#rmode"), d.method === "pages" ? [modes[1]] : modes, mode, (v) => { mode = v; draw(); });
  $("#rpages").onclick = () => modal(`<h2>시험지</h2><div class="ansimgs">${d.pages.map((s) => `<img src="${fileUrl(base + "/" + s)}" alt="">`).join("")}</div>`);
  const pageItems = () => {
    const n = Math.max(1, Math.min(200, +$("#rcount").value || 1));
    return Array.from({ length: n }, (_, i) => items[i] && mode === "pages" ? items[i] : (items[i] || { seq: i + 1, label: String(i + 1), answer: "", choice: false, keep: true, png: null }));
  };
  const cur = () => (mode === "pages" ? pageItems() : items);
  function draw() {
    $("#rcountBox").style.display = mode === "pages" ? "" : "none";
    const list = cur();
    $("#rcnt").textContent = `${list.filter((it) => it.keep).length}문항 · 정답 ${list.filter((it) => it.keep && it.answer).length}`;
    $("#ritems").innerHTML = list.map((it, i) => `<div class="regitem ${it.keep ? "" : "off"}" data-i="${i}">
      ${mode === "items" ? (it.png ? `<img src="${fileUrl(base + "/" + it.png)}" alt="">` : `<div class="noimg">위치를 못 찾음</div>`) : ""}
      <div class="row"><input class="tin lab" value="${esc(it.label)}" title="번호(시험지에 적힌 대로)">
        <label class="small"><input type="checkbox" class="ch" ${it.choice ? "checked" : ""}> 객관식</label>
        ${mode === "items" ? `<button class="btn ghost small tg" style="margin-left:auto">${it.keep ? "빼기" : "넣기"}</button>` : ""}</div>
      <div class="row">${it.choice ? `<span class="cbtns">${[1, 2, 3, 4, 5].map((n) => `<button data-c="${n}" style="${it.answer === String(n) ? "background:var(--acc);color:#fff" : ""}">${CIRC[n]}</button>`).join("")}</span>` : ""}
        <input class="tin ans ${it.answer_guess ? "guess" : ""}" value="${esc(it.answer)}" placeholder="정답"></div></div>`).join("");
    $$("#ritems .regitem").forEach((el) => {
      const it = cur()[+el.dataset.i];
      if (mode === "pages" && !items[+el.dataset.i]) items[+el.dataset.i] = it;
      const img = $("img", el); if (img) img.onclick = () => zoom(img.src);
      $(".lab", el).oninput = (e) => (it.label = e.target.value.trim());
      $(".ans", el).oninput = (e) => { it.answer = e.target.value.trim(); it.answer_guess = false; e.target.classList.remove("guess"); };
      $(".ch", el).onchange = (e) => { it.choice = e.target.checked; draw(); };
      const tg = $(".tg", el); if (tg) tg.onclick = () => { it.keep = !it.keep; draw(); };
      $$("[data-c]", el).forEach((b) => (b.onclick = () => { it.answer = b.dataset.c; it.answer_guess = false; draw(); }));
    });
  }
  $("#rcount").oninput = draw;
  $("#rfill").onclick = () => {
    const list = cur().filter((it) => it.keep);
    const r = parseKeyText($("#rbulk").value, list.length);
    Object.entries(r).forEach(([k, v]) => { const it = list[+k - 1]; if (it) { it.answer = norm1(v); it.answer_guess = false; } });
    draw(); toast(`${Object.keys(r).length}칸 채웠어요`);
  };
  $("#rcommit").onclick = async () => {
    const btn = $("#rcommit"); btn.disabled = true;
    try {
      const list = cur();
      let p = await api("register/commit", { draft: d.draft, title: $("#rtitle").value, sub: $("#rsub").value, label, level, targets: targets.get(), mode,
        count: list.length, items: list.map((it, i) => ({ seq: mode === "pages" ? i + 1 : it.seq, label: it.label, answer: it.answer, choice: it.choice, keep: it.keep })) });
      if (rcur) {                                   // 고른 학년 · 학기(· 단원)를 프린트에
        try { await api("prints/" + p.code, { curriculum: rcur }); p = { ...p, options: { ...(p.options || {}), curriculum: { ...rcur, unit: rcur.no != null ? unitName(rcur.g, rcur.no) : "" } } }; }
        catch (e) { toast("학년 · 학기는 못 적었어요 — 프린트 화면에서 다시 골라 주세요: " + e.message, 5000); }
      }
      out.innerHTML = `<h2 style="margin-top:18px">등록했어요</h2>${printCard(p)}<div class="assign"></div><p class="sub small">위 「시험지 PDF」는 오른쪽 위에 코드를 찍은 인쇄용이에요. 이미 뽑아 둔 종이라면 코드를 손으로 적거나 프린트함에서 제목으로 찾으면 돼요.</p>`;
      bindPrintCards(out);
      assignRow($(".assign", out), p, students, forS);
      toast(`코드 ${p.code_fmt} — 등록 완료`);
    } catch (e) { toast(e.message); btn.disabled = false; }
  };
  draw();
}
const norm1 = (v) => { const t = String(v).trim(); const k = Object.keys(CIRC).find((n) => CIRC[n] === t); return k || t; };

/* ───────────────────────── 2. 채점 */
// 프린트 이름 → 프린트 화면 (학생 이름 → 학생 화면과 같은 점선 밑줄)
const prtLink = (code, title) => `<a class="stulink" href="#/tt/print/${code}" title="${esc(title)} 프린트 화면으로">${esc(title)}</a>`;
// 재응시 — 한 프린트를 다시 풀면 2차 응시 · 3차 응시 …(응시마다 1차 채점부터 따로). 주소: 마지막 응시는 #/tt/grade/코드/학생[/done|/fixN],
// 앞 응시는 #/tt/grade/코드/학생/a1[/done|/fixN]. gAtt = 지금 주소가 고른 응시(null = 마지막 응시)
let gAtt = null;
const attSeg = (a = gAtt) => (a ? "/a" + a : "");
const attOf = (g) => (g && g.attempt && g.latest === false ? "/a" + g.attempt : "");        // 목록 줄 → 그 응시로 가는 주소 조각
const attTag = (a, n) => ((a || 1) > 1 || (n || 1) > 1 ? `<span class="tag att" title="같은 프린트를 다시 푼 차례 — 응시마다 1차 채점부터 따로">${a || 1}차 응시</span>` : "");
function gradeRoute(code, sid, x, y) {
  const m = /^a(\d+)$/.exec(x || "");
  gAtt = m ? +m[1] : null;
  return viewGrade(code, sid, m ? y : x);
}
async function viewGrade(code, sid, extra) {
  if (!code) return gradeHome();
  code = normCode(code);
  let p;
  try { p = await api("prints/" + code); } catch (e) {
    if (!/없어요/.test(e.message) || code.length !== 6) throw e;
    // 앱 시험(학생앱 응시 · 시험 만들기) 코드면 채점 프린트로 바로 등록 (2026-12-07)
    let app = null;
    try { app = await api("appset/register", { code }); } catch { app = null; }
    if (app && app.ok) {
      toast(`${fmtCode(code)} 앱 시험을 채점 프린트로 등록했어요 (문항 ${app.n_items || ""}개)`);
      p = await api("prints/" + code);
      if (!sid || sid === "pick") return gradePick(p, sid === "pick");
      return gradeRun(p, +sid, extra);
    }
    // 보관함에 있는 코드면 그 자리에서 바로 등록하고 채점으로 (등록 정보가 모자라면 확인 화면으로 보냄)
    view.innerHTML = `<div class="card"><span class="busy"></span>보관함에서 <span class="code">${esc(fmtCode(code))}</span>를 찾아 등록하는 중…</div>`;
    let lib = null, why = "";
    try { lib = await api("library/register", { code }); } catch (e2) { why = e2.message; }
    if (lib && lib.done) {
      toast(`${fmtCode(code)} 보관함에서 등록했어요${lib.auto ? ` (문항 ${lib.n_items}개)` : ""}`);
      p = await api("prints/" + code);
    } else if (lib) {
      location.hash = "#/tt/register/lib/" + code;     // 문항 확인이 필요한 보관함 프린트
      return;
    } else {
      const inLib = !/보관함에 .* 코드가 없어요/.test(why);
      view.innerHTML = `<div class="card"><h2><span class="code">${esc(fmtCode(code))}</span> — ${inLib ? "보관함에서 등록하지 못했어요" : "아직 등록하지 않은 코드예요"}</h2>
        <p class="sub">${inLib ? esc(why) : "보관함에도 없는 코드예요. 시험지에 적힌 코드를 다시 확인하거나, 프린트 등록에서 PDF를 올려 주세요."}</p>
        <div class="row"><a class="btn" href="#/tt/register/lib">보관함 보기</a><a class="btn ghost" href="#/tt/prints">프린트함에서 찾기</a><a class="btn ghost" href="#/tt/grade">돌아가기</a></div></div>`;
      return;
    }
  }
  const bw = bookWhere(p);
  if (bw) { location.replace(bw); return; }          // 교재는 채점 화면 대신 교재 탭에서(스캔본)
  // 정답 없는 설문 프린트는 O/X 채점 대신 응답 적기(고른 기호 · 쓴 글 · 까닭) — 학생 고르기만 여기서
  if (p.survey && sid !== "pick") { location.replace("#/tt/survey/" + p.code + (sid ? "/" + sid : "")); return; }
  if (!sid || sid === "pick") return gradePick(p, sid === "pick");
  if (extra === "new") return gradeEntry(p, +sid);
  return gradeRun(p, +sid, extra);
}

async function gradeHome() {
  const [unf, prints] = await Promise.all([api("gradings?status=unfinished"), api("prints")]);
  view.innerHTML = `<h1>채점</h1>
    <div class="card"><form class="row" id="gForm" autocomplete="off"><input class="tin" id="gCode" placeholder="프린트 코드 (예: 7KQ-3MP)" style="font-size:20px;font-weight:800;letter-spacing:2px;width:260px;text-transform:uppercase">
      <button class="btn big">채점 열기</button><span class="sub small">시험지 오른쪽 위·아래에 적힌 6글자</span></form>
      <div class="row" style="margin-top:10px"><a class="btn ghost small" href="#/tt/gradedata">채점 데이터 정리</a><span class="sub small">채점 기록을 차마다 몇 월 데이터로 넣을지 최신순 · 검색으로 골라 한 번에 정해요</span></div></div>
    <div class="card"><h2>이어서 채점할 것</h2>${unf.length ? `<table class="t"><tr><th>학생</th><th>프린트</th><th>코드</th><th>상태</th><th>지금까지</th><th>마지막</th><th></th></tr>
      ${unf.map((g) => `<tr class="click" data-href="#/tt/grade/${g.code}/${g.student_id}${attOf(g)}"><td><a class="stulink" href="#/tt/students/${g.student_id}" title="${esc(g.name)} 학생 화면으로"><b>${esc(g.name)}</b></a></td><td>${prtLink(g.code, g.title)}</td><td class="code">${esc(g.code_fmt)}</td>
        <td>${statusTag(g.status)} ${attTag(g.attempt, g.n_attempts)}${g.n_rounds > 1 ? ` <span class="tag ses">${g.n_rounds}차</span>` : ""}</td><td>${sumText(g.summary)}${scoreTag(g)}</td><td class="sub small">${shortWhen(g.updated_at)}</td>
        <td><button class="btn ghost small warn-t" data-cancel="${g.id}" title="마지막으로 연 채점을 없던 일로 — 처음 연 채점이면 이 목록에서 빠져요">채점 취소</button></td></tr>`).join("")}</table>` : `<div class="empty">없어요. 다 끝냈어요 👏</div>`}</div>
    <div class="card"><h2>최근 만든 프린트</h2>${prints.length ? `<table class="t"><tr><th>코드</th><th>제목</th><th>대상</th><th>정답</th><th>만든 때</th></tr>
      ${prints.slice(0, 15).map((p) => `<tr class="click" data-href="#/tt/grade/${p.code}"><td class="code">${esc(p.code_fmt)}</td><td>${prtLink(p.code, p.title)}</td>
        <td>${p.targets.map((t) => esc(t.name)).join(", ") || "<span class='muted'>-</span>"}</td><td class="small">${p.n_answers}/${p.n_items}</td><td class="sub small">${shortWhen(p.created_at)}</td></tr>`).join("")}</table>` : `<div class="empty">아직 없어요. 변환 탭에서 만들어 주세요.</div>`}</div>`;
  codeInput($("#gCode"));
  $("#gForm").onsubmit = (e) => { e.preventDefault(); const c = normCode($("#gCode").value); if (c.length !== 6) return toast("코드 6글자를 넣어 주세요"); location.hash = "#/tt/grade/" + c; };
  $("#gCode").focus();
  bindRows(view);
  $$("[data-cancel]", view).forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    if (await cancelGrading(Number(b.dataset.cancel), true)) gradeHome();
  }));
}
function bindRows(el) { $$("tr[data-href]", el).forEach((tr) => (tr.onclick = (e) => { if (!e.target.closest("a,button")) location.hash = tr.dataset.href; })); }

async function gradePick(p, manual) {
  const students = await api("students");
  const byStu = Object.fromEntries(p.gradings.map((g) => [g.student_id, g]).reverse());
  if (!manual && p.targets.length === 1 && !p.gradings.some((g) => g.student_id !== p.targets[0].id)) {
    location.replace("#/tt/grade/" + p.code + "/" + p.targets[0].id + (byStu[p.targets[0].id] ? "/new" : ""));
    return;
  }
  view.innerHTML = `<h1>누구 것을 채점할까요?</h1>
    <div class="card"><div class="result"><span class="codebig">${esc(p.code_fmt)}</span><div><b>${prtLink(p.code, p.title)}</b><div class="sub small">${p.survey ? `${p.n_items}문항 · 설문 — 학생이 고른 기호 · 쓴 글을 적어요` : `${p.n_items}문항 · 정답 ${p.n_answers}/${p.n_items} 입력됨`}</div></div></div></div>
    <div class="card"><h2>이 프린트를 받은 학생</h2><div class="chips" id="tg">${p.targets.length ? p.targets.map((t) => {
      const g = byStu[t.id];
      return `<a class="chip ${g ? "" : "pick"}" style="font-size:16px;padding:8px 14px;text-decoration:none" href="#/tt/grade/${p.code}/${t.id}${g ? "/new" : ""}"${g ? ` title="채점한 기록이 있어요 — 재응시인지 다음 차 채점인지 골라요"` : ""}>${esc(t.name)} ${g ? statusTag(g.status) : ""}</a>`;
    }).join("") : `<span class="empty">대상을 정하지 않은 프린트예요. 아래에서 학생을 골라 주세요.</span>`}</div></div>
    <div class="card"><h2>다른 학생</h2><div class="row"><input class="tin" id="newName" placeholder="이름으로 찾기 — 한 명이면 Enter" autocomplete="off"><button class="btn" id="newGo">이 학생으로 채점</button></div>
      <div class="chips" id="others" style="margin-top:8px"></div></div>`;
  const others = students.filter((s) => s.active && !p.targets.some((t) => t.id === s.id));
  const drawO = () => {
    const q = $("#newName").value.trim(), list = q ? findStudents(others, q) : others;
    $("#others").innerHTML = list.map((s) => `<a class="chip pick" style="text-decoration:none" href="#/tt/grade/${p.code}/${s.id}${byStu[s.id] ? "/new" : ""}">${esc(s.name)}</a>`).join("")
      || (q ? `<span class="sub small">「${esc(q)}」 학생이 없어요 — 「이 학생으로 채점」을 누르면 새 학생으로 넣어요</span>` : "");
  };
  // 이름이 같은(또는 이름에 들어간) 학생이 하나면 그 학생, 없으면 새 학생으로 넣을지 묻고 — 오타로 학생이 새로 생기지 않게
  const go = async () => {
    const n = $("#newName").value.trim();
    if (!n) return;
    const hit = findStudents(students, n);
    if (hit.length > 1) return toast(`${hit.length}명이에요 — 아래에서 골라 주세요`);
    if (!hit.length) {
      const v = await modal(`<h2>새 학생으로 넣을까요?</h2><p>「${esc(n)}」 학생이 없어요. 새 학생으로 넣고 이 프린트를 채점해요.</p>`,
        [{ label: "그만두기", value: null, cls: "ghost" }, { label: "넣고 채점", value: 1 }]);
      if (!v) return;
    }
    const r = !hit.length || !hit[0].active ? await api("students", { names: [hit.length ? hit[0].name : n] }) : { ids: [hit[0].id] };     // 쉬는 학생이면 다시 다니는 것으로
    location.hash = "#/tt/grade/" + p.code + "/" + r.ids[0] + (byStu[r.ids[0]] ? "/new" : "");
  };
  $("#newGo").onclick = go;
  $("#newName").oninput = drawO;
  $("#newName").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) go(); };
  drawO();
}

/* 또 채점하러 들어올 때(#/tt/grade/코드/학생/new — 학생 고르기 · 프린트 내기에서): 이 학생 · 프린트에 채점 기록이 있으면
   무엇을 매길지 묻는다 — 재응시(처음부터 다시 푼 것 → 다음 응시) · 다음 차 채점(틀리거나 안 푼 · 넘어간 문항만 다시 푼 것) · 이어서 채점 / 채점 수정.
   기록이 없으면(출제만 했으면) 묻지 않고 1차 응시 1차 채점으로. 고른 뒤에는 /new 를 뺀 주소로 바꿔 뒤로 가기가 이 창으로 돌아오지 않게 (2026-12-09) */
async function gradeEntry(p, sid) {
  const plain = "#/tt/grade/" + p.code + "/" + sid;
  let g = null;
  try { g = await api(`gradings/find?code=${encodeURIComponent(p.code)}&student=${encodeURIComponent(sid)}`); } catch { g = null; }
  if (!g) { location.replace(plain); return; }
  if (g.book) { location.replace("#/tt/books/" + g.book); return; }
  const d = await api("gradings/" + g.id);
  const ch = await entryChoice(d);
  if (!ch) { if (history.length > 1) history.back(); else location.replace("#/tt/grade/" + p.code + "/pick"); return; }
  if (ch === "retry" || ch === "reattempt") {
    try { await api("gradings", { code: p.code, student_id: sid, purpose: ch }); }
    catch (e) { toast(e.message, 5000); location.replace(plain + "/done"); return; }
    toast(ch === "retry" ? "다음 차 채점을 시작했어요 — 다시 풀 문항만 보여요" : "재응시 — 새 응시를 1차 채점부터 매겨요");
  }
  location.replace(plain);
}
// 또 채점할 때 고르는 창 — 돌려주는 것: "reattempt" · "retry" · "same" · null(그만두기)
function entryChoice(d) {
  const A = d.attempts || [], aMax = Math.max(1, ...A.map((x) => x.attempt || 1));
  const R = d.rounds || [], last = R[R.length - 1] || { round: 1 };
  const done = d.grading.status === "done", nextN = (d.retry_candidates || []).length;
  const s = d.summary || {};
  const now = `${A.length > 1 ? `<b>${d.grading.attempt || 1}차 응시</b> · ` : ""}${last.round > 1 ? `${last.round}차까지 · ` : ""}O ${s.O || 0} · X ${s.X || 0}${s.U ? ` · 안 풂 ${s.U}` : ""}${s.P ? ` · 넘어감 ${s.P}` : ""}${s.none ? ` · 남음 ${s.none}` : ""}`;
  const opt = (v, head, sub, on = true, main = false) => `<button type="button" class="btn ${main ? "" : "ghost"} entopt" data-ch="${v}"${on ? "" : " disabled"}><b>${head}</b><span class="small">${sub}</span></button>`;
  return modal(`<h2>${esc(d.student.name)} · ${esc(d.print.title)} — 무엇을 매길까요?</h2>
    <p class="small" style="margin:0 0 8px">이미 매긴 기록이 있어요: ${now} ${statusTag(d.grading.status)}${A.length > 1 ? ` <span class="sub">(응시 ${A.length}번)</span>` : ""}</p>
    <div class="entopts">
      ${opt("reattempt", `재응시 — ${aMax + 1}차 응시`, `처음부터 다시 풀었어요 · 모든 문항을 1차 채점부터 새로 매겨요 (지금 기록은 ${aMax}차 응시로 그대로)`, true, done && !nextN)}
      ${opt("retry", `${last.round + 1}차 채점${nextN ? ` — ${s.P ? "넘어간·" : ""}틀린·안 푼 ${nextN}문항` : ""}`, nextN ? `틀리거나 안 푼 · 넘어간 문항만 다시 풀었어요 · 그 문항만 매겨요${done ? "" : ` (${last.round}차는 지금 매긴 데까지로 닫혀요)`}` : "다시 풀 문항(틀림 · 안 풂 · 넘어감)이 없어요", nextN > 0, done && nextN > 0)}
      ${opt("same", done ? `${last.round}차 채점 수정` : `${last.round > 1 ? last.round + "차 " : ""}이어서 채점`, done ? "새로 푼 것이 아니에요 · 매긴 결과만 고쳐요" : "지난번에 다 매기지 못한 것을 이어서 매겨요", true, !done)}
    </div>
    <p class="sub small" style="margin:8px 0 0">재응시로 만든 응시의 차례(어느 것이 1차 응시인지)는 결과 화면의 「응시 차례 바꾸기」에서 나중에 고칠 수 있어요.</p>`,
  [{ label: "그만두기", value: null, cls: "ghost" }], { cls: "entmodal", onOpen: (box, fin) => {
    $$("[data-ch]", box).forEach((b) => (b.onclick = () => fin(b.dataset.ch)));
    const main = $(".entopt:not(.ghost)", box) || $(".entopt:not([disabled])", box);
    if (main) main.focus();
  } });
}

// 머리 오른쪽 전체화면 단추 그림 — 펼치기 · 접기(네 귀퉁이)
const ICO_EXPAND = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const ICO_SHRINK = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`;
// 채점 화면 오른쪽 띠의 단추 그림 — 채점 저장(디스켓) · 채점 완료(동그라미 안 체크)
const ICO_SAVE = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3"/><rect x="7" y="13" width="10" height="8" rx="1"/></svg>`;
// 오른쪽 떠 있는 띠의 아래 칸 — 되돌리기 · 맨 위 · 마지막 채점 위치 · 맨 아래
const svgI = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO_UNDO = svgI(`<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>`);
const ICO_TOP = svgI(`<path d="M5 4h14"/><path d="M12 20V9"/><path d="M7 13l5-5 5 5"/>`);
const ICO_LAST = svgI(`<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>`);
const ICO_BOTTOM = svgI(`<path d="M5 20h14"/><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/>`);
const ICO_DONE = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.3l3 3 6-6.3"/></svg>`;
async function gradeRun(p, sid, extra) {
  let mode = store.get("gradeMode", "ox");
  const att = gAtt, aseg = attSeg(att);              // 앞 응시를 고치는 중이면 그 응시(주소 /aN)
  let d = await api("gradings", { code: p.code, student_id: sid, ...(att ? { purpose: "a" + att } : {}) });
  let focus = -1;
  const gid = d.grading.id;
  const cur = d.cur || { round: 1, kind: "solve", targets: null, no: 1 };
  const sessNo = cur.no || (d.sessions.length ? d.sessions[d.sessions.length - 1].no : 1);
  const retry = cur.kind === "retry";                  // 2차·3차: 틀리거나 안 푼 문항만 다시 매김
  // 동물 버전으로 찍어 준 학생이면 문항 그림 대신 그 버전 글(키위새판 코드 — animalprint.js)
  const AS = animalSetOf(p.code);
  let vmap = null, showV = true;
  if (AS && d.variant) {
    try {
      const a = animalById(d.variant.animal);
      if (a) { const v = await variantItems(AS, a, d.variant.mode); vmap = new Map(v.items.map((x) => [x.no, x])); vmap.label = `${a.name} · ${modeName(v.mode)}`; }
    } catch { vmap = null; }
  }
  let tset = new Set(retry ? cur.targets || [] : []);
  // 배점 점수(문항 배점이 있는 시험) — 배점 지도. ptsOk = 부분점수 · 감점을 적을 수 있음(DB 칸이 있음)
  let PM = null;
  const syncPM = () => { PM = d.scoring ? pointsMap(d.items, partPointsOf(d.print && d.print.options)) : null; };
  syncPM();
  const ptsOk = () => !!(PM && d.scoring && d.scoring.ok);
  const syncT = () => { tset = new Set(retry ? (d.cur && d.cur.targets) || [] : []); syncPM(); };      // 앞 차를 고치면 이번 차 다시 풀 문항이 바뀔 수 있음
  const sameRound = d.sessions.filter((s) => (s.round || 1) === cur.round);
  const prevSess = sameRound.length > 1 ? sameRound[sameRound.length - 2] : null;     // 같은 차의 지난 회차(이어서 채점)
  const REASON = { done: "다 채점함", unsolved: "아이가 덜 풂", ungraded: "채점을 덜 함" };
  let showAll = false;
  // 앞 차 고치기 — 2차(다시 풀기)를 시작한 뒤에도 1차 … 결과를 바꾼다. edRound < cur.round 이면 그 차를 보여 주고 그 차에 매긴다.
  const fixAsk = /^fix(\d+)$/.exec(extra || "");
  let edRound = fixAsk && +fixAsk[1] >= 1 && +fixAsk[1] < cur.round ? +fixAsk[1] : cur.round;
  const past = () => edRound < cur.round;
  const edInfo = () => (d.rounds || []).find((x) => x.round === edRound) || null;
  const edSet = () => { const ri = edInfo(); return ri && ri.kind === "retry" && ri.targets ? new Set(ri.targets) : null; };   // null = 모든 문항(1차)

  const roundMark = (it, r = cur.round) => (it.rounds || []).find((x) => x.round === r);
  const rk = resCode;                    // 풀어 줌 = 맞음 + taught → "T", 별표 = 틀림 + starred → "S"
  const resCur = (it) => (retry ? rk(roundMark(it)) : rk(it.mark));      // 이번 차 결과
  const res = (it) => (past() ? rk(roundMark(it, edRound)) : resCur(it));                 // 보고 있는 차 결과
  const isTarget = (it) => (past() ? !edSet() || edSet().has(it.seq) : !retry || tset.has(it.seq));
  // 다 끝난 채점을 다시 연 회차(고치기) — 지난 회차의 '안 풂'은 할 일로 치지 않는다
  const reopened = !!(prevSess && prevSess.end_reason === "done");
  // 할 일 = 아직 안 매긴 문항 + 지난 회차에 '안 풂'으로 남은 문항 (다시 풀기 차에서는 이번 차에 아직 안 매긴 다시 풀 문항) — 늘 이번 차 기준
  const isTodo = (it) => (retry ? tset.has(it.seq) && !resCur(it)
    : !it.mark || !it.mark.result || (!reopened && it.mark.result === "U" && it.mark.session_no < sessNo));
  // 앞 차들에 아직 안 매긴 문항(앞 차를 고쳐 새로 들어간 것) — [{round, none}]
  const pastLeft = () => (d.rounds || []).filter((r) => r.round < cur.round && r.summary && r.summary.none > 0);
  const roundLeft = (r) => (r === cur.round ? blanks() : ((d.rounds || []).find((x) => x.round === r)?.summary?.none || 0));
  const blanks = () => d.items.filter(isTodo).length;
  // 다 끝난 차를 다시 연 것(남은 문항 없음)이면 「N차 채점 수정」, 앞 차를 고쳐 남은 문항이 생겨 이어서 매기는 것이면 「N차 채점」
  const fixingLast = reopened && blanks() === 0;
  const marked = () => d.items.filter((it) => it.mark && it.mark.result && it.mark.session_no === sessNo).length;
  // 다시 풀기 차: 지난 차에 넘어간 문항(이번에 처음 푸는 문항)을 앞에 — 넘어간 문제부터 매기고 틀린 문제를 고친 것은 그다음
  const passedBefore = (it) => { const pr = (it.rounds || []).filter((x) => x.round < cur.round); return pr.length > 0 && pr[pr.length - 1].result === "P"; };
  const visible = () => {
    const v = d.items.map((it, i) => i).filter((i) => isTarget(d.items[i]) || showAll);
    return retry && !past() ? [...v.filter((i) => tset.has(d.items[i].seq) && passedBefore(d.items[i])), ...v.filter((i) => !(tset.has(d.items[i].seq) && passedBefore(d.items[i])))] : v;
  };
  const firstTodo = () => { const k = visible().find((i) => isTodo(d.items[i])); return k === undefined ? -1 : k; };      // 보이는 차례로 처음 할 일

  view.innerHTML = `
    <div class="stickybar"><div class="card" style="margin:0">
      <div class="row" style="justify-content:space-between">
        <div><a class="stulink" href="#/tt/students/${d.student.id}" title="${esc(d.student.name)} 학생 화면으로"><b style="font-size:19px">${esc(d.student.name)}</b></a> <span class="sub">· ${prtLink(p.code, p.title)}</span> <span class="code sub">${esc(p.code_fmt)}</span>
          ${attTag(d.grading.attempt, (d.attempts || []).length)} ${cur.round > 1 ? `<span class="tag ses">${cur.round}차</span>` : ""} ${reqTag(d.requests)} <span id="stTag"></span></div>
        <div class="row"><div id="modeSeg"></div>
          ${p.sheet_pages && p.sheet_pages.length ? `<button class="btn ghost small" id="showSheet">시험지 보기</button>` : ""}
          ${p.answer_pages.length ? `<button class="btn ghost small" id="showAns">정답해설 보기</button>` : ""}
          ${vmap ? `<button class="btn ghost small" id="avTog" title="이 학생에게 찍어 준 동물 버전 글로 보기 · 끄면 키위새판 문항 그림">🐾 ${esc(vmap.label)}</button>` : ""}
          ${p.options && p.options.app_set ? `<a class="btn ghost small" href="#/tt/paper/${p.code}">시험지 보기</a>` : ""}
          <a class="btn ghost small" href="#/tt/print/${p.code}">정답 입력</a>
          <button class="btn ghost small" id="scanBtn" title="학생이 푼 종이 스캔본 올리기 · 1차·2차 표시">${scanLabel(d.scans)}</button>
          <a class="btn ghost small" href="#/tt/grade/${p.code}/pick">다른 학생</a>
          ${d.latest !== false && (d.sessions.length > 1 || d.items.some((it) => it.mark && it.mark.result)) ? `<button class="btn ghost small" id="reattG" title="같은 프린트를 처음부터 다시 푼 것을 새 응시로 — 이 응시는 지금 상태 그대로 남아요(채점 완료로 만들지 않음)">재응시</button>` : ""}
          <button class="btn ghost small warn-t" id="cancelG" title="이번에 연 채점을 없던 일로 — 이어서 채점할 것에 남지 않아요">채점 취소</button>
          <button class="btn ghost" id="passG" hidden title="아이가 푼 데까지만 매기고 이번 차를 끝내요 — 남은 문항은 다음 차에 풀 문제로 넘겨요(틀림으로 세지 않음)">푼 데까지만 채점 완료</button>
          <button class="btn" id="finish">채점 완료</button></div>
      </div>
      ${retry ? `<div class="row rbtns" id="roundBtns"></div>` : ""}
      <div class="gsum" style="margin-top:8px" id="gsum"></div>
    </div></div>
    <div class="gfloat" id="gfloat" hidden>
      <div class="gf-main">
        <div class="gsum" id="gfSum"></div>
        <div class="gf-act">
          <button type="button" class="gf-ico" id="gfSave" title="채점 저장 — 지금까지 매긴 것을 서버에 다 보내요(매긴 것은 늘 저절로 저장돼요)" aria-label="채점 저장">${ICO_SAVE}</button>
          <button type="button" class="gf-ico" id="gfFinish" title="채점 완료" aria-label="채점 완료">${ICO_DONE}</button>
        </div>
      </div>
      <div class="gf-nav">
        <button type="button" class="gf-ico off" id="gfUndo" aria-label="되돌리기">${ICO_UNDO}</button>
        <button type="button" class="gf-ico" id="gfTop" title="맨 위로" aria-label="맨 위로">${ICO_TOP}</button>
        <button type="button" class="gf-ico" id="gfLast" title="마지막 채점 위치로 — 마지막으로 매긴 문항 다음(이어서 매길 곳)" aria-label="마지막 채점 위치로">${ICO_LAST}</button>
        <button type="button" class="gf-ico" id="gfBottom" title="맨 아래로" aria-label="맨 아래로">${ICO_BOTTOM}</button>
      </div>
    </div>
    ${retry ? `<div class="card roundbar" id="roundbar"></div>` : ""}
    ${prevSess && prevSess.end_reason !== "done" ? `<div class="card" style="background:#eef2ff;border-color:#c7d2fe"><b>${cur.round > 1 ? cur.round + "차 " : ""}이어서 채점 (${sameRound.length}회차)</b> · 지난번(${shortWhen(prevSess.ended_at || prevSess.started_at)}): ${esc(REASON[prevSess.end_reason] || "닫지 않음")}.
      <span class="sub small">지난번에 매긴 기록은 그대로 남고, 이번에 매기는 것은 따로 저장돼요.</span></div>` : ""}
    ${!p.n_answers ? `<div class="card" style="background:#fffbeb;border-color:#fde68a">정답이 아직 없어요. O/X로 바로 매기거나, <a href="#/tt/print/${p.code}">정답 입력</a>에서 빠른정답을 넣으면 답 입력 자동 채점을 쓸 수 있어요.</div>` : ""}
    <div id="omr" hidden></div>
    <div class="items" id="items"></div>
    <div class="card gend" id="gEnd"><div class="row" style="justify-content:space-between;gap:10px">
      <span class="sub" id="gEndNote"></span><button class="btn big" id="finish2" type="button">채점 완료</button></div></div>
    <p class="sub small" style="margin-top:14px">단축키: ↑↓ 문항 이동 · <b>O</b> 맞음 · <b>X</b> 틀림 · <b>U</b> 안 풂(깜빡하고 안 푼 것) · <b>S</b> ★ 별표(몰라서 스스로 별표 친 것 — 틀림으로 셈) · <b>B</b> 풀어 줌(번호에 박스 — 맞음으로 셈) (한글 입력 상태여도 됨) · 켜진 버튼을 한 번 더 누르면 이번에 매긴 것이 지워져요</p>`;

  seg($("#modeSeg"), [["ox", "O/X로 매기기"], ["input", "OMR 카드 → 자동 채점"]], mode, (v) => { mode = v; store.set("gradeMode", v); drawBar(); drawOmr(true); drawItems(); });

  // 2차부터: 맨 위 띠의 차 단추로 매길 차를 고른다 — 「1차 채점 수정」 … 「2차 채점」(이번 차)
  function drawRoundBtns() {
    const btns = $("#roundBtns");
    if (!btns) return;
    const rs = [];
    for (let r = 1; r <= cur.round; r++) rs.push(r);
    btns.innerHTML = rs.map((r) => {
      const n = roundLeft(r);
      const lab = r < cur.round ? `${r}차 채점 수정` : `${r}차 채점${fixingLast ? " 수정" : ""}`;
      return `<button type="button" class="btn small ${r === edRound ? "" : "ghost"}" data-rd="${r}" aria-pressed="${r === edRound}">${lab}${n ? ` <span class="left">남음 ${n}</span>` : ""}</button>`;
    }).join("");
    $$("[data-rd]", btns).forEach((b) => (b.onclick = () => setRound(+b.dataset.rd)));
  }
  function drawBar() {
    drawRoundBtns();
    const bar = $("#roundbar");
    if (!bar) return;
    const ri = edInfo();
    const nx = edRound + 1;
    const warn = pastLeft().filter((r) => r.round !== edRound);
    bar.classList.toggle("fixing", past());
    bar.innerHTML = `<div class="rbtext">${past()
      ? `<b>${edRound}차 채점 수정</b> — ${edRound}차에 매긴 결과를 O · X · 안 풂으로 바꿔요${ri && ri.kind === "retry" ? ` (${edRound}차에 다시 푼 ${(ri.targets || []).length}문항)` : ""}.
        <span class="sub small">바꾸면 ${nx}차가 따라 바뀌어요: 틀림 · 안 풂으로 바꾼 문항은 ${nx}차 다시 풀 문항에 들어가 아직 안 매긴 문항이 되고(${nx}차 미완성),
        맞음으로 바꾼 문항은 ${nx}차에서 빠져요.${mode === "input" ? " OMR 카드는 이번 차에서만 써요." : ""}</span>`
      : `<b>${cur.round}차 채점 · 다시 풀기</b> — 지난번에 틀리거나 안 푼 <b>${tset.size}문항</b>만 매겨요.
        여기서 매긴 결과가 최종이 되고, 앞 차 결과는 그대로 남아요. 앞 차를 고치려면 위 「${cur.round - 1}차 채점 수정」.`}
      ${warn.length ? `<div class="small" style="margin-top:4px;color:#b91c1c">${warn.map((r) => `${r.round}차에 아직 안 매긴 문항 ${r.summary.none}개`).join(" · ")} — 앞 차를 고쳐 새로 들어간 문항이에요. 위 「${warn[0].round}차 채점 수정」에서 매겨 주세요.</div>` : ""}
      ${!past() || (ri && ri.kind === "retry") ? `<label class="small" style="margin-left:6px;white-space:nowrap"><input type="checkbox" id="showAll"${showAll ? " checked" : ""}> 다른 문항도 보기</label>` : ""}</div>`;
    if ($("#showAll")) $("#showAll").onchange = (e) => { showAll = e.target.checked; e.target.blur(); drawItems(); setFocus(focus, false); };
  }
  function setRound(r) {
    if (r === edRound) return;
    edRound = r;
    drawBar();
    drawItems();
    const todo = firstTodo();
    setFocus(!past() && todo >= 0 ? todo : Math.max(0, d.items.findIndex(isTarget)));
  }

  // 합계 줄의 「풀어 줌」(O 가운데) · 「★ 별표」(X 가운데)
  const chipT = (n) => (n ? jchip("T", "t", "풀어 줌", n, "O 가운데 선생님이 풀어 준 문제") : "");
  const chipS = (n) => (n ? jchip("S", "st", "★ 별표", n, "X 가운데 학생이 몰라서 스스로 별표 친 문제") : "");
  const chipTX = (n) => (n ? jchip("TX", "tx", "풀어 줌·X", n, "X 가운데 선생님이 풀어 줬는데도 틀린 문제") : "");
  // 합계 칸을 누르면 그 결과인 문항으로 차례로 간다(찾기 · 다음 찾기처럼 — 처음 누르면 맨 앞 문항, 또 누르면 다음, 끝에서 처음으로)
  const JL = { O: "O", X: "X", U: "안 풂", P: "넘어감", T: "풀어 줌", TX: "풀어 줌·X", S: "★ 별표", N: "안 매긴" };
  const inScope = (it) => (past() || retry ? isTarget(it) : true);
  const jmatch = (k, it) => { const r = res(it); return k === "N" ? !r : k === "O" || k === "X" ? baseRes(r) === k : r === k; };
  const jlist = (k) => d.items.map((it, i) => i).filter((i) => inScope(d.items[i]) && jmatch(k, d.items[i]));
  let jk = null, ji = -1;                        // 마지막으로 찾아간 칸 · 문항
  function jchip(k, cls, label, n, title = "") {
    let pos = "";
    if (k === jk) { const at = jlist(k).indexOf(ji); if (at >= 0) pos = `<small class="pos">${at + 1}/${jlist(k).length}</small>`; }
    return `<span class="n ${cls}${k === jk ? " on" : ""}" data-k="${k}" role="button" tabindex="0" title="${title ? esc(title) + " — " : ""}누르면 이 문항으로 차례로 가요"><span class="jl">${label}</span> <span class="jn">${n}</span>${pos}</span>`;
  }
  function jump(k) {
    const idx = jlist(k);
    if (!idx.length) { jk = null; drawSum(); toast(`${JL[k]} 문항이 없어요`); return; }
    let nxt = idx[0];
    if (k === jk) { const after = idx.find((i) => i > ji); if (after != null) nxt = after; else if (idx.length > 1 || idx[0] !== ji) toast(`맨 끝까지 찾았어요 — 처음 ${JL[k]} 문항으로 돌아가요`, 1800); }
    jk = k; ji = nxt;
    if (showAll === false && !visible().includes(nxt)) { showAll = true; drawBar(); drawItems(); }
    setFocus(nxt);
    drawSum();
  }
  function drawSum() {
    const s = d.summary;
    let html, fl;
    if (past()) {
      const tg = d.items.filter(isTarget);
      const c = (r) => tg.filter((it) => baseRes(res(it)) === r).length, cx = (r) => tg.filter((it) => res(it) === r).length;
      const none = tg.filter((it) => !res(it)).length;
      fl = `${jchip("O", "o", "O", c("O"))}${chipT(cx("T"))}${jchip("X", "x", "X", c("X"))}${chipTX(cx("TX"))}${chipS(cx("S"))}${jchip("U", "u", "안 풂", c("U"))}${none ? jchip("N", "", "안 매김", none) : ""}`;
      html = `<span class="sub small" style="font-weight:700">${edRound}차 고치는 중</span>${scoreHtml()}${fl}
        <span class="sub small">/ ${edRound}차 ${tg.length}문항 · 최종 O ${s.O} · X ${s.X}${s.U ? " · 안 풂 " + s.U : ""} (전체 ${s.total}문항) · ${cur.round}차 다시 풀 ${tset.size}문항</span>`;
    } else if (retry) {
      const tg = d.items.filter(isTarget);
      const c = (r) => tg.filter((it) => baseRes(res(it)) === r).length, cx = (r) => tg.filter((it) => res(it) === r).length;
      const left = tg.filter((it) => !res(it)).length;
      fl = `${jchip("O", "o", "O", c("O"))}${chipT(cx("T"))}${jchip("X", "x", "X", c("X"))}${chipTX(cx("TX"))}${chipS(cx("S"))}${jchip("U", "u", "안 풂", c("U"))}${jchip("N", "", "남음", left, "이번 차에 아직 안 매긴 문제")}`;
      html = `<span class="sub small" style="font-weight:700">${cur.round}차</span>${scoreHtml()}${fl}
        <span class="sub small">/ 다시 풀 ${tg.length}문항 · 최종 O ${s.O} · X ${s.X}${s.U ? " · 안 풂 " + s.U : ""} (전체 ${s.total}문항)</span>`;
    } else {
      fl = `${jchip("O", "o", "O", s.O)}${chipT(s.T)}${jchip("X", "x", "X", s.X)}${chipTX(s.TX)}${chipS(s.S)}${jchip("U", "u", "안 풂", s.U)}${s.P ? jchip("P", "p", "넘어감", s.P) : ""}${jchip("N", "", "남음", s.none, "아직 안 매긴 문제")}`;
      html = `${scoreHtml()}${fl}
        <span class="sub small">/ ${s.total}문항 · ${s.O + s.X + (s.U || 0) ? Math.round((100 * s.O) / (s.O + s.X + (s.U || 0))) + `% 정답${s.U ? " (안 풂은 틀림으로)" : ""}` : ""}</span>
        ${d.items.some((it) => it.repeat) ? `<span class="tag rep">반복 오답 ${d.items.filter((it) => it.repeat).length}</span>` : ""}`;
    }
    $("#gsum").innerHTML = html;
    // PC 오른쪽 여백에 뜨는 가는 띠 — 같은 칸을 세로 한 줄로
    if ($("#gfSum")) $("#gfSum").innerHTML = fl;
    // ✔ 채점 완료 — 다 매기기 전에는 💾처럼 흰 단추, 다 매기면 채운 단추
    if ($("#gfFinish")) {
      const all = past() ? d.items.filter(isTarget).every((it) => res(it)) : blanks() === 0;
      $("#gfFinish").classList.toggle("ok", all);
      $("#gfFinish").title = all ? "채점 완료 — 다 매겼어요" : `채점 완료 — 아직 안 매긴 문항이 있어요`;
    }
    $("#stTag").innerHTML = statusTag(d.grading.status);
    if ($("#passG")) $("#passG").hidden = past() || blanks() === 0 || d.grading.status === "done";
    // 맨 아래 「채점 완료」 옆 한 줄
    if ($("#gEndNote")) {
      const left = leftText(), sc = PM ? itemsScore(PM, d.items) : null;
      $("#gEndNote").innerHTML = `${left ? `아직 안 매긴 문항 <b>${left}</b>` : "다 매겼어요 — 「채점 완료」를 눌러 마쳐요"}${sc ? ` · 점수 <b>${fmtPts(sc.got)}</b> / ${fmtPts(PM.max)}점` : ""}`;
    }
  }
  // 배점 점수 — 위 합계 줄의 점수(지금 · 1차 · 고치는 차까지)
  function scoreHtml() {
    if (!PM) return "";
    const now = itemsScore(PM, d.items);
    let body, ref = now;
    if (past()) { ref = itemsScore(PM, d.items, edRound); body = `${edRound}차까지 <b>${fmtPts(ref.got)}</b> · 지금 <b>${fmtPts(now.got)}</b>`; }
    else if (cur.round > 1) body = `1차 <b>${fmtPts(itemsScore(PM, d.items, 1).got)}</b> → 지금 <b>${fmtPts(now.got)}</b>`;
    else body = `<b>${fmtPts(now.got)}</b>`;
    const notes = [ref.left ? `안 매긴 ${ref.left}문항 빼고` : "", ref.partial ? `부분점수 ${ref.partial}문항` : "", ref.deduct ? `감점 −${fmtPts(ref.deduct)}` : "",
      ref.est ? "하위 문제 배점 어림 포함" : ""].filter(Boolean);
    return `<span class="n s" title="문항 배점으로 환산한 점수 — 맞음 = 배점, 틀림 · 안 풂 = 0, 부분점수 · 감점 반영">점수 ${body}<small> / ${fmtPts(PM.max)}점</small></span>`
      + (notes.length ? `<span class="sub small">${notes.join(" · ")}</span>` : "")
      + (!ptsOk() ? ` <span class="sub small" title="${esc(PTS_NOTE)}">· 부분점수 · 감점 입력은 DB 준비 뒤에</span>` : "");
  }
  const RK = { O: "O", X: "X", U: "안 풂", P: "넘어감", T: "풀어 줌", TX: "X·풀어 줌", S: "별표" };
  // 풀어 줌 · 별표 칸이 DB에 있는지(없으면 그 단추는 흐리게 — 누르면 무엇을 넣어야 하는지 알려 줌)
  const colOk = (r) => !(d.mark_cols && d.mark_cols[r === "T" || r === "TX" ? "taught" : "starred"] === false);
  function itemHtml(it, i, cont = false) {
    const r = res(it);
    const lastSess = it.mark && it.mark.session_no;
    const hist = (it.rounds || []).filter((x) => (past() ? x.round !== edRound : x.round < cur.round)).map((x) => `<span class="tag ${x.result === "O" ? (x.taught ? "taught" : "o") : x.result === "X" ? (x.starred ? "star" : "x") : x.result === "P" ? "pass" : "u"}">${x.round}차 ${RK[rk(x)] || x.result}</span>`).join("");
    // 앞 차를 고칠 때: 다음 차 다시 풀 문항인데 그 차에 아직 안 매겼으면 「2차 남음」
    const nxt = past() ? (d.rounds || []).find((x) => x.round === edRound + 1) : null;
    const nextLeft = nxt && nxt.targets && nxt.targets.includes(it.seq) && !roundMark(it, nxt.round) ? `<span class="tag left">${nxt.round}차 남음</span>` : "";
    const ip = PM && PM.items.get(it.seq);
    const badges = [
      ip ? `<span class="tag pts" title="${ip.est ? "배점 — 하위 문제 배점을 몰라 문제 배점을 고르게 나눈 어림" : "배점"}">${fmtPts(ip.pts)}점${ip.est ? "≈" : ""}</span>` : "",
      it.choice ? `<span class="tag">객관식</span>` : `<span class="tag">${esc(p.label || "서답형")}</span>`,
      it.repeat ? `<span class="tag rep">반복 오답</span>` : it.wrong_before ? `<span class="tag prev">전에 ${it.wrong_before}번 틀림</span>` : "",
      hist, nextLeft,
      retry && !past() && tset.has(it.seq) && passedBefore(it) ? `<span class="tag first" title="지난번에 넘어간 문항 — 이번에 처음 풀어요">처음 풂</span>` : "",
      !retry && !reopened && prevSess && lastSess && lastSess < sessNo && r === "U" ? `<span class="tag u">지난번 안 풂</span>` : "",
      !retry && prevSess && lastSess === sessNo ? `<span class="tag ses">이번 회차</span>` : "",
      r === "P" ? `<span class="tag pass" title="푼 데까지만 채점하고 다음 번에 풀 문제로 넘긴 문항 — 다음 차에 들어가요(여기서 O · X로 매겨도 돼요)">넘어감</span>` : "",
    ].join("");
    const sl = splitLabel(it.label);
    const dw = !cont && drawOf(it);
    const img = cont ? `<div class="pcont">${esc(sl.base)}번 문제의 하위 문제 ${esc(partLabel(sl.part))} — 문제 그림은 위에</div>`
      : dw ? drawHtml(dw, it)
      : vmap && showV && vmap.get(it.seq) ? `<div class="avq">${avM(vmap.get(it.seq).q)}</div>`
      : it.png ? `<img loading="lazy" src="${fileUrl(p.code + "/" + it.png)}" alt="${esc(nob(it))}">` : `<div class="noimg">${esc(nob(it))} — 그림 없이 등록 (위 '시험지 보기')</div>`;
    const key = `<div class="key">${it.answer ? `정답 <b>${esc(CIRC[it.answer] && (it.choice || it.answer_png) ? CIRC[it.answer] : it.answer)}</b>` : it.answer_png ? (cont ? `<span class="muted">정답은 위 그림</span>` : "정답") : `<span class="muted">정답 미입력</span>`}
          ${it.answer_png && !cont ? `<img class="ansimg" src="${fileUrl(p.code + "/" + it.answer_png)}" alt="정답">` : ""}</div>`;
    const f = rk(it.mark);
    if (!isTarget(it)) {
      return `<div class="item off${cont ? " cont" : ""}" data-i="${i}"><div class="no ${/^\d+$/.test(nolab(it)) ? "" : "lab"}">${esc(nolab(it))}</div><div>${img}</div>
        <div class="side">${key}<div class="badges">${badges}</div><div class="small sub">${past() ? `${edRound}차에 다시 푼 문항이 아니에요` : "이번 차에 다시 풀 문항이 아니에요"} · 최종 <b>${RK[f] || "안 매김"}</b></div></div></div>`;
    }
    const rm = past() ? roundMark(it, edRound) : retry ? roundMark(it) : it.mark;
    const given = rm && rm.answer ? `<div class="small sub">적은 답: <b>${esc(rm.answer)}</b></div>` : "";
    const inputUi = "";              // 답 입력은 위 OMR 카드에서
    const ptsUi = ip ? ptsRow(it, rm, ip) : "";
    // 학교별 모의고사(융합형 · 기본형 — 제목에 「모의고사」)의 서답형 — 답만 보지 말고 해설지를 펴 보며 부분점수를 매기게.
    // 문항 해설 그림이 있으면 그 문항 아래에 펼치고, 없으면 해설지 전체(정답 PDF). KUT 기출 · 연습 테스트 등은 해당 없음
    const solOk = mockExam && !it.choice && (it.sol_png || p.answer_pages.length);
    const solShow = solOk && it.sol_png && solOpen.has(it.seq);
    const solBtn = solOk ? `<button type="button" class="btn ghost small solbtn${solShow ? " on" : ""}" data-sol title="${it.sol_png ? "이 문항 해설을 아래에 펼쳐요 — 보면서 부분점수를 매겨요" : "해설지(정답 PDF)를 열어요"}">${solShow ? "해설지 닫기" : "해설지 보기"}</button>` : "";
    const solBox = solShow ? `<div class="solbox"><div class="sub small">${esc(nolab(it))} 해설</div><img class="solimg" loading="lazy" src="${fileUrl(p.code + "/" + it.sol_png)}" alt="${esc(nob(it))} 해설"></div>` : "";
    // 앞 차를 고칠 때: 최종 결과가 어느 차 것인지
    const fin = past() ? `<div class="small sub">최종 <b>${RK[f] || "안 매김"}</b>${it.mark && it.mark.round && it.mark.round !== edRound ? ` · ${it.mark.round}차 결과` : ""}</div>` : "";
    return `<div class="item ${r} ${i === focus ? "focus" : ""}${cont ? " cont" : ""}" data-i="${i}">
      <div class="no ${/^\d+$/.test(nolab(it)) ? "" : "lab"}">${esc(nolab(it))}</div>
      <div>${img}</div>
      <div class="side">${key}${solBtn}
        <div class="badges">${badges}</div>
        ${r === "P" ? `<button type="button" class="btn ghost small unpassb" data-unpass title="잘못 넘겼으면 — 넘어감을 풀고 다시 매길 문항(안 매김)으로 돌려요">넘어감 풀기</button>` : ""}
        ${inputUi}${given}${fin}
        <div class="marks"><button class="mo ${r === "O" ? "on" : ""}" data-r="O">O</button><button class="mx ${r === "X" ? "on" : ""}" data-r="X">X</button><button class="mu ${r === "U" ? "on" : ""}" data-r="U" title="깜빡하고 안 푼 문제 · 단축키 U">안 풂</button><button class="ms ${r === "S" ? "on" : ""}${colOk("S") ? "" : " off"}" data-r="S" title="${colOk("S") ? "학생이 몰라서 스스로 별표 친 문제 — 틀림으로 세고(점수 0 · 다시 풀기 · 오답) 따로도 셈 · 단축키 S" : esc(COL_NOTE.S)}">★ 별표</button><button class="mt ${r === "T" ? "on" : ""}${colOk("T") ? "" : " off"}" data-r="T" title="${colOk("T") ? "선생님이 풀어 준 문제(번호에 박스) — 맞음으로 세고 따로도 셈 · 단축키 B" : esc(COL_NOTE.T)}">풀어 줌</button><button class="mtx ${r === "TX" ? "on" : ""}${colOk("TX") ? "" : " off"}" data-r="TX" title="${colOk("TX") ? "선생님이 풀어 줬는데도 틀린 문제(번호에 박스) — 틀림으로 세고(점수 0 · 다시 풀기 · 오답) 풀어 줌도 따로 셈 · 단축키 Shift+B" : esc(COL_NOTE.TX)}">풀어 줌 X</button></div>
        ${ptsUi}
      </div>${solBox}</div>`;
  }
  // 배점 점수 줄 — 받은 점수 + 부분점수 · 감점 칸(맞음 · 틀림으로 매긴 문항). 객관식은 「부분 · 감점」을 눌러 열고, 서답형은 늘 보임
  const ptsOpen = new Set();
  const solOpen = new Set();            // 해설지를 펼친 문항(seq) — 다시 그려도 그대로
  // 그리기 정답 — 같이 만든 프린트의 「직접 그려서 나타내는」 문항: 문제 그림 위에 정답을 빨간 선으로(보관함 등록 정보 items[].draw).
  // 지금 매길 문항(포커스 · 아직 안 매김)만 그리는 모습을 되풀이하고, 매기면 멈춰 다 그린 그림으로 둔다.
  const DRAWS = new Map((((p.options || {}).library || {}).manifest || {}).items?.filter((x) => x && x.draw && x.draw.img).map((x) => [String(x.no), x.draw]) || []);
  const drawOf = (it) => (DRAWS.size ? DRAWS.get(String(it.src_no || "")) || DRAWS.get(String(splitLabel(it.label).base)) : null) || null;
  const drawHtml = (dw, it) => {
    const sw = dw.sw || 3.2;
    const paths = (dw.s || []).map((pl) => `<path d="M${pl.slice(0, 2).join(" ")}${pl.length > 2 ? "L" + pl.slice(2).join(" ") : "l0.01 0"}"/>`).join("");
    const dots = (dw.pt || []).map(([x, y, r]) => `<circle class="pt" cx="${x}" cy="${y}" r="${r || sw * 1.4}"/>`).join("");
    const rings = (dw.c || []).map(([x, y, r]) => `<circle class="ring" cx="${x}" cy="${y}" r="${r}"/>`).join("");
    return `<div class="drawq" title="빨간 선 = 정답 — 누르면 크게" style="width:min(100%, ${dw.w}px)"><img loading="lazy" width="${dw.w}" height="${dw.h}" src="${fileUrl(p.code + "/" + dw.img)}" alt="${esc(nob(it))}">
      <svg viewBox="0 0 ${dw.w} ${dw.h}" preserveAspectRatio="xMidYMid meet" style="--sw:${sw}">${paths}${rings}${dots}</svg><span class="drawtag">정답 그리기</span></div>`;
  };
  let drawAnim = null;              // { el, raf } — 지금 되풀이하는 문항
  const drawStop = () => {
    if (!drawAnim) return;
    cancelAnimationFrame(drawAnim.raf);
    for (const x of drawAnim.parts) { x.el.style.strokeDashoffset = "0"; x.el.style.opacity = ""; }
    drawAnim.box.classList.remove("play");
    drawAnim = null;
  };
  const drawPlay = (box) => {
    if (drawAnim && drawAnim.box === box) return;
    drawStop();
    const svg = $("svg", box);
    if (!svg) return;
    const parts = [...svg.querySelectorAll("path, circle")].map((el) => {
      let len = 0;
      try { len = el.getTotalLength(); } catch { len = 0; }
      const dot = el.classList.contains("pt");
      if (!dot) { el.style.strokeDasharray = `${len + 1} ${len + 1}`; el.style.strokeDashoffset = `${len + 1}`; }
      return { el, len, dot, ms: dot ? 260 : Math.max(260, Math.min(1400, len * 2.2)) };
    });
    const total = parts.reduce((a, x) => a + x.ms + 120, 0), hold = 1300, cyc = total + hold;
    box.classList.add("play");
    const t0 = performance.now();
    const step = (now) => {
      let t = (now - t0) % cyc;
      for (const x of parts) {
        const f = Math.max(0, Math.min(1, t / x.ms));
        if (x.dot) x.el.style.opacity = f >= 1 ? "1" : String(f);
        else x.el.style.strokeDashoffset = String((x.len + 1) * (1 - f));
        t -= x.ms + 120;
      }
      drawAnim.raf = requestAnimationFrame(step);
    };
    drawAnim = { box, parts, raf: requestAnimationFrame(step) };
  };
  // 포커스 문항이 그리기 정답 문항이고 아직 안 매겼으면 되풀이, 아니면 멈춤
  const drawSync = () => {
    if (!DRAWS.size) return;
    const it = d.items[focus];
    const box = it && !rk(it.mark) ? $(`#items .item[data-i="${focus}"] .drawq`) : null;
    if (box) drawPlay(box); else drawStop();
  };
  const mockExam = /모의\s*고사/.test(p.title || "");      // 해설지 보기는 학교별 모의고사만
  const showAnsPages = () => modal(`<h2>정답해설</h2><div class="ansimgs">${p.answer_pages.map((s) => `<img src="${fileUrl(s)}" alt="">`).join("")}</div>`);
  let redrawing = false;
  function ptsRow(it, rm, ip) {
    const v = itemScore(ip, rm);
    if (v === null) return "";
    const of = `${fmtPts(ip.pts)}${ip.est ? "≈" : ""}`;
    if (!canPoint(rm)) return `<div class="ptsrow"><span class="ptsgot">점수 <b>0</b> / ${of}</span></div>`;
    const hasS = num(rm.score) !== null, hasD = (num(rm.deduct) || 0) > 0;
    const open = !it.choice || hasS || hasD || ptsOpen.has(it.seq);
    const inputs = !ptsOk() ? "" : open
      ? `<label title="부분점수 — 비우면 맞음 = 배점, 틀림 = 0 · Enter로 적기">부분 <input class="pin" data-k="score" inputmode="decimal" autocomplete="off" spellcheck="false" value="${hasS ? fmtPts(rm.score) : ""}" placeholder="${rm.result === "O" ? fmtPts(ip.pts) : "0"}"></label>`
        + `<label title="감점 — 받은 점수에서 빼요 · Enter로 적기">감점 <input class="pin" data-k="deduct" inputmode="decimal" autocomplete="off" spellcheck="false" value="${hasD ? fmtPts(rm.deduct) : ""}" placeholder="0"></label>`
      : `<button type="button" class="linkbtn" data-ptsopen title="객관식도 부분점수 · 감점을 적을 수 있어요">부분 · 감점</button>`;
    return `<div class="ptsrow${hasS || hasD ? " set" : ""}"><span class="ptsgot">점수 <b>${fmtPts(v)}</b> / ${of}</span>${inputs}</div>`;
  }
  // 부분점수 · 감점 적기 — 보고 있는 차(이번 차 · 고치는 앞 차)의 그 문항 기록에. 빈칸 = 지우기
  function setPts(i, key, raw) {
    const it = d.items[i], ip = PM && PM.items.get(it.seq);
    const r0 = past() ? edRound : cur.round;
    const rm = past() ? roundMark(it, edRound) : retry ? roundMark(it) : it.mark;
    if (!ip || !canPoint(rm) || !ptsOk()) return;
    const t = String(raw ?? "").trim().replace(",", ".");
    const v = t === "" ? null : Number(t);
    const cap = ip.est ? ip.cap : ip.pts;
    if (v !== null && (!Number.isFinite(v) || v < 0 || v > cap)) { toast(`${key === "score" ? "부분점수" : "감점"}는 0 ~ ${fmtPts(cap)}점 사이로 적어 주세요`); drawItems(); return; }
    const score = key === "score" ? v : num(rm.score), deduct = key === "deduct" ? v || null : num(rm.deduct) || null;
    if (score === num(rm.score) && deduct === (num(rm.deduct) || null)) return;
    const apply = (x) => { if (x) { x.score = score; x.deduct = deduct; } };
    apply(rm);
    for (const x of it.rounds || []) if (x.round === r0) apply(x);
    if (it.mark && (it.mark.round || 1) === r0) apply(it.mark);
    queue.push({ pts: r0, seq: it.seq, score, deduct });
    drawItems();
    flushMarks();
  }
  // 같은 결과로 다시 매기면(새 기록) 적어 둔 부분점수 · 감점을 이어서 — 결과가 바뀌면 비움
  const keepPts = (rm, result) => (ptsOk() && rm && canPoint(rm) && rk(rm) === result && (num(rm.score) !== null || (num(rm.deduct) || 0) > 0)
    ? { score: num(rm.score), deduct: num(rm.deduct) || null } : null);
  function drawItems() {
    // 부분점수 · 감점 칸에 쓰는 중이면 다시 그린 뒤에도 그 칸 · 쓰던 글자 그대로
    const ae = document.activeElement;
    const keepIn = ae && ae.classList && ae.classList.contains("pin") && ae.closest("#items .item")
      ? { i: ae.closest(".item").dataset.i, k: ae.dataset.k, v: ae.value, at: ae.selectionStart } : null;
    redrawing = true;              // 칸을 갈아 끼우는 동안 옛 칸이 내는 change(포커스 잃음)는 적지 않음
    const vis = visible();
    // 하위 문제(「3 (2)」)는 바로 위가 같은 문제면 그림을 다시 싣지 않음
    const cont = (k) => { if (k <= 0) return false; const a = d.items[vis[k - 1]], b = d.items[vis[k]], sa = splitLabel(a.label), sb = splitLabel(b.label);
      return sb.part > 1 && sa.part > 0 && sa.base === sb.base && (a.png || null) === (b.png || null); };
    try { $("#items").innerHTML = vis.map((i, k) => itemHtml(d.items[i], i, cont(k))).join("") || `<div class="empty">매길 문항이 없어요</div>`; }
    finally { redrawing = false; }
    drawSum();
    drawRoundBtns();
    drawOmr();
    $$("#items .item").forEach((el) => {
      const i = +el.dataset.i, it = d.items[i];
      el.onclick = (e) => { if (!e.target.closest("button,input,img")) setFocus(i, false); };
      if ($("img", el) && !$("img", el).closest(".drawq")) $("img", el).onclick = (e) => zoom(e.target.src);
      const dq = $(".drawq", el);
      if (dq) dq.onclick = (e) => { e.stopPropagation(); zoomDraw(dq); };
      $$(".marks button", el).forEach((b) => (b.onclick = () => mark(i, res(it) === b.dataset.r ? "" : b.dataset.r)));
      $$("[data-ans]", el).forEach((b) => (b.onclick = () => mark(i, "auto", b.dataset.ans)));
      const f = $("form.ansin", el);
      if (f) f.onsubmit = (e) => { e.preventDefault(); const v = $("input", f).value.trim(); if (v) mark(i, "auto", v); };
      $$(".pin", el).forEach((inp) => {
        inp.onkeydown = (e) => {
          if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); inp.blur(); }
          else if (e.key === "Escape") { inp.value = inp.defaultValue; inp.blur(); }
        };
        inp.onchange = () => { if (!redrawing && inp.isConnected) setPts(i, inp.dataset.k, inp.value); };
      });
      const po = $("[data-ptsopen]", el);
      if (po) po.onclick = () => { ptsOpen.add(it.seq); drawItems(); const x = $(`#items .item[data-i="${i}"] .pin`); if (x) x.focus(); };
      const ub = $("[data-unpass]", el);
      if (ub) ub.onclick = () => unpassGo([it.seq]);
      const sb = $("[data-sol]", el);
      if (sb) sb.onclick = () => {
        if (!it.sol_png) return showAnsPages();
        if (solOpen.has(it.seq)) solOpen.delete(it.seq); else solOpen.add(it.seq);
        drawItems();
      };
      const si = $("img.solimg", el);
      if (si) si.onclick = (e) => zoom(e.target.src);
    });
    if (keepIn) {
      const x = $(`#items .item[data-i="${keepIn.i}"] .pin[data-k="${keepIn.k}"]`);
      if (x) { x.value = keepIn.v; x.focus({ preventScroll: true }); try { x.setSelectionRange(keepIn.at, keepIn.at); } catch { /* */ } }
    }
    if (drawAnim && !document.contains(drawAnim.box)) { cancelAnimationFrame(drawAnim.raf); drawAnim = null; }
    drawSync();
  }
  function setFocus(i, scroll = true) {
    const vis = visible().filter((k) => isTarget(d.items[k]));
    if (!vis.length) return;
    focus = vis.includes(i) ? i : vis.reduce((a, k) => (Math.abs(k - i) < Math.abs(a - i) ? k : a), vis[0]);
    $$("#items .item").forEach((el) => el.classList.toggle("focus", +el.dataset.i === focus));
    const el = $(`#items .item[data-i="${focus}"]`);
    if (scroll && el) el.scrollIntoView({ block: "center", behavior: "smooth" });
    const inp = el && $("input:not(.pin)", el);
    if (inp && mode === "input") inp.focus({ preventScroll: true });
    drawSync();
  }
  function move(step) {
    const vis = visible().filter((k) => isTarget(d.items[k]));
    const at = vis.indexOf(focus);
    setFocus(vis[Math.max(0, Math.min(vis.length - 1, (at < 0 ? 0 : at) + step))]);
  }
  // 웹판: 누르면 화면에 바로 적고 다음 문항으로 — 서버에는 차례로 보낸다(다 보낸 뒤 서버 기록으로 맞춤)
  const queue = [];
  let flushing = null, flushErr = false;
  // ── OMR 카드 (OMR 카드 → 자동 채점): 선생님이 아이가 적은 답을 칸에 넣고 「채점하기」.
  //    객관식은 ①~⑤를 칠하고 단답은 칸에 적는다. 단위만 다른 답은 맞다 · 틀리다 정하지 않고 묻는다(정답 인정 / 오답 처리).
  const omrKey = `omr:${gid}:${cur.round}`;
  const omr = store.get(omrKey, {}) || {};                 // seq → 적은 답 (이 기기에 잠깐 둠 — 새로고침해도 남게)
  const omrIdx = () => d.items.map((it, k) => k).filter((k) => isTarget(d.items[k]));
  const omrSave = () => store.set(omrKey, omr);
  const curMark = (it) => (retry ? roundMark(it) : it.mark);
  function omrRow(it, i) {
    const cm = curMark(it);
    const v = omr[it.seq] ?? (cm && cm.answer) ?? "";
    const r = res(it);
    return `<div class="orow ${r}" data-i="${i}" data-seq="${it.seq}"><span class="ono" title="${it.png ? "문제 보기" : ""}">${esc(nolab(it))}</span>
      ${it.choice ? `<span class="obubs" tabindex="0">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="obub${String(v) === String(n) ? " on" : ""}" data-n="${n}" tabindex="-1">${CIRC[n]}</button>`).join("")}</span>`
        : `<input class="oin" value="${esc(v)}" placeholder="답" autocomplete="off" spellcheck="false">`}
      <span class="ores">${r ? esc(RK[r]) : ""}</span></div>`;
  }
  function drawOmr(full = false) {
    const box = $("#omr");
    if (!box) return;
    if (mode !== "input" || past()) { box.hidden = true; box.innerHTML = ""; return; }      // 앞 차를 고칠 때는 O/X로
    box.hidden = false;
    if (!full && $(".omr-grid", box)) {          // 결과만 고침(입력 중인 칸은 그대로)
      $$(".orow", box).forEach((row) => { const it = d.items[+row.dataset.i]; const r = res(it); row.className = `orow ${r}`; $(".ores", row).textContent = r ? RK[r] : ""; });
      return;
    }
    const idx = omrIdx();
    box.innerHTML = `<div class="card omr"><div class="row" style="justify-content:space-between">
        <h2 style="margin:0">OMR 카드 <span class="sub small">아이가 적은 답을 넣고 「채점하기」 · 객관식은 번호를 누르고 단답은 칸에 적어요 (Enter = 다음 칸)</span></h2>
        <div class="row"><button class="btn ghost small" id="omrClear" title="이 카드에 넣은 답 지우기(매긴 결과는 그대로)">비우기</button><button class="btn" id="omrGo">채점하기</button></div></div>
      <div class="omr-grid">${idx.map((k) => omrRow(d.items[k], k)).join("") || `<div class="empty">매길 문항이 없어요</div>`}</div>
      <p class="sub small" id="omrNote" style="margin:8px 0 0">빈칸은 매기지 않아요. 단위만 다른 답(「12」 ↔ 「12 cm」)은 정답으로 인정할지 물어요.</p></div>`;
    const rows = $$(".orow", box);
    const next = (row) => { const k = rows.indexOf(row); const nx = rows[k + 1]; if (nx) ($(".oin", nx) || $(".obubs", nx)).focus(); };
    for (const row of rows) {
      const it = d.items[+row.dataset.i];
      const inp = $(".oin", row), bubs = $(".obubs", row);
      $(".ono", row).onclick = () => { if (it.png) zoom(fileUrl(p.code + "/" + it.png)); };
      if (inp) {
        inp.oninput = () => { omr[it.seq] = inp.value; omrSave(); };
        inp.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); next(row); } };
      }
      if (bubs) {
        const pickN = (n) => { omr[it.seq] = String(omr[it.seq] ?? "") === String(n) ? "" : String(n); omrSave(); $$(".obub", bubs).forEach((b) => b.classList.toggle("on", b.dataset.n === omr[it.seq])); };
        $$(".obub", bubs).forEach((b) => (b.onclick = () => { pickN(b.dataset.n); if (omr[it.seq]) next(row); }));
        bubs.onkeydown = (e) => {
          if (/^[1-5]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); pickN(e.key); next(row); }
          else if (e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); next(row); }
          else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); e.stopPropagation(); omr[it.seq] = ""; omrSave(); $$(".obub", bubs).forEach((b) => b.classList.remove("on")); }
          else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); const pv = rows[rows.indexOf(row) - 1]; if (pv) ($(".oin", pv) || $(".obubs", pv)).focus(); }
          else if (e.key !== "Tab") e.stopPropagation();          // O · X · U 단축키가 아래 문항 카드로 가지 않게
        };
      }
    }
    $("#omrGo").onclick = () => omrGrade();
    $("#omrClear").onclick = () => { for (const k of Object.keys(omr)) delete omr[k]; omrSave(); drawOmr(true); };
  }
  // 단위만 다른 답: 문항마다 「정답 인정 / 오답 처리」 — 다 고르면 매김
  function unitAsk(list) {
    const pick = new Map();
    return modal(`<h2>단위가 달라요 — 정답으로 인정할까요?</h2>
      <p class="sub small" style="margin-top:0">숫자는 맞는데 단위가 빠졌거나 다르게 적은 답이에요. 문항마다 골라 주세요.</p>
      <div class="ulist">${list.map((u, k) => `<div class="urow"><b>${esc(nob(u.it))}</b><span>정답 <b>${esc(u.it.answer)}</b> · 적은 답 <b>${esc(u.v)}</b><br><span class="sub small">${esc(u.why || "")}</span></span><span data-useg="${k}"></span></div>`).join("")}</div>
      <div class="row" style="margin-top:10px"><button class="btn ghost small" id="uAllO">모두 정답 인정</button><button class="btn ghost small" id="uAllX">모두 오답 처리</button></div>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "고른 대로 매기기", value: 1 }],
      { cls: "umodal", onOpen: (box, done) => {
        const segAll = () => list.forEach((u, k) => seg($(`[data-useg="${k}"]`, box), [["O", "정답 인정"], ["X", "오답 처리"]], pick.get(k) || "", (v) => pick.set(k, v)));
        segAll();
        $("#uAllO", box).onclick = () => { list.forEach((u, k) => pick.set(k, "O")); segAll(); };
        $("#uAllX", box).onclick = () => { list.forEach((u, k) => pick.set(k, "X")); segAll(); };
        $('.modal-actions button[data-i="1"]', box).onclick = () => { if (pick.size < list.length) return toast(`${list.length - pick.size}문항을 더 골라 주세요`); done(1); };
      } }).then((v) => (v ? pick : null));
  }
  async function omrGrade() {
    const todo = [], unk = [], nokey = [];
    for (const k of omrIdx()) {
      const it = d.items[k];
      const v = String(omr[it.seq] ?? "").trim();
      if (!v) continue;
      const cm = curMark(it);
      if (cm && cm.result && cm.round === cur.round && String(cm.answer || "") === v) continue;     // 이미 같은 답으로 매김
      const j = judge(it.answer, v);
      if (!j.result) { nokey.push(it); continue; }
      if (j.result === "?") unk.push({ k, it, v, why: j.why });
      else todo.push({ i: k, result: j.result, answer: v });
    }
    if (unk.length) {
      const pick = await unitAsk(unk);
      if (!pick) return toast("매기지 않았어요");
      unk.forEach((u, n) => todo.push({ i: u.k, result: pick.get(n), answer: u.v }));
    }
    if (todo.length) markMany(todo);
    const msg = (todo.length ? `${todo.length}문항을 매겼어요 (O ${todo.filter((x) => x.result === "O").length} · X ${todo.filter((x) => x.result === "X").length})` : "새로 매길 답이 없어요")
      + (nokey.length ? ` · 정답이 없어 못 매긴 ${nokey.length}문항(${nokey.slice(0, 6).map((x) => nolab(x)).join(", ")}${nokey.length > 6 ? " …" : ""}) — 아래에서 O/X로 매겨 주세요` : "");
    if ($("#omrNote")) $("#omrNote").textContent = msg;
    toast(msg, 4000);
  }
  function markMany(list) {
    for (const { i, result, answer } of list) {
      const it = d.items[i];
      const keep = keepPts(retry ? roundMark(it) : it.mark, result), SD = keep || { score: null, deduct: null };
      it.mark = { ...(it.mark || {}), seq: it.seq, result, answer, taught: false, starred: false, session_no: sessNo, round: cur.round, ...SD };
      it.rounds = (it.rounds || []).filter((x) => x.round !== cur.round).concat([{ round: cur.round, result, answer, taught: false, starred: false, ...SD }]).sort((a, b) => a.round - b.round);
      queue.push({ seq: it.seq, result, answer, mode });
      if (keep) queue.push({ pts: cur.round, seq: it.seq, ...keep });
    }
    sumLocal();
    drawItems();
    flushMarks();
  }

  function sumLocal() {
    const s = { O: 0, X: 0, U: 0, P: 0, T: 0, S: 0, TX: 0, none: 0, total: d.items.length };
    for (const it of d.items) {
      const r = (it.mark && it.mark.result) || "";
      s[["O", "X", "U", "P"].includes(r) ? r : "none"]++;
      if (r === "O" && it.mark.taught) s.T++;
      if (r === "X" && it.mark.taught) s.TX++;
      if (r === "X" && it.mark.starred) s.S++;
    }
    d.summary = s;
  }
  let sentMode = null;
  const follow = { added: [], removed: [] };      // 앞 차를 고쳐 다음 차에 들어가거나 빠진 문항(다 보낸 뒤 알림) — [{seq, round(s)}]
  function flushMarks() {
    if (flushing) return flushing;
    flushing = (async () => {
      try {
        for (;;) {
          while (queue.length) {
            const job = { ...queue[0], light: true };
            if (job.mode === sentMode) delete job.mode;
            try {
              if (job.fix) {           // 앞 차 고치기 — 다음 차가 따라 바뀜
                const r = await api(`gradings/${gid}/fix`, { round: job.fix, seq: job.seq, result: job.result, light: true });
                if (r && r.added_round) follow.added.push({ seq: job.seq, round: r.added_round });
                if (r && r.removed_rounds && r.removed_rounds.length) follow.removed.push({ seq: job.seq, rounds: r.removed_rounds });
              } else if (job.pts) await api(`gradings/${gid}/points`, { round: job.pts, seq: job.seq, score: job.score, deduct: job.deduct, light: true });
              else await api(`gradings/${gid}/mark`, job);
            } catch (e) {
              queue.length = 0;
              flushErr = true;
              toast(e.message, 4000);
              try { d = await api("gradings/" + gid); syncT(); } catch { /* 다음에 */ }
              drawBar(); drawItems(); setFocus(focus, false);
              return;
            }
            if (job.mode) sentMode = job.mode;
            queue.shift();
          }
          const r = await api("gradings/" + gid);
          if (!queue.length) {
            d = r; syncT(); drawBar(); drawItems(); setFocus(focus, false);
            const lab = (s) => nob(d.items.find((x) => x.seq === s) || { seq: s });
            const msg = [];
            // 같은 문항을 여러 번 바꿨으면 마지막 것만
            const lastOf = (arr) => [...new Map(arr.map((x) => [x.seq, x])).values()];
            const add = lastOf(follow.added.splice(0)), rem = lastOf(follow.removed.splice(0));
            for (const [rd, xs] of groupBy(add, (x) => x.round)) msg.push(`${rd}차 다시 풀 문항에 넣었어요 — ${xs.map((x) => lab(x.seq)).join(", ")} (${rd}차 남음)`);
            for (const [rds, xs] of groupBy(rem, (x) => x.rounds.join("·"))) msg.push(`${rds}차에서 뺐어요 — ${xs.map((x) => lab(x.seq)).join(", ")}`);
            if (msg.length) toast(msg.join(" · "), 5000);
            break;
          }
        }
      } catch (e) { flushErr = true; toast(e.message, 4000); } finally { flushing = null; }
    })();
    return flushing;
  }
  // 앞 차 고치기: 화면에 먼저 적고 차례로 보낸다(다 보낸 뒤 서버 기록으로 맞춤 — 이번 차 다시 풀 문항도)
  function fixMark(i, result, opt = {}) {
    const it = d.items[i];
    if (!["O", "X", "U", "T", "TX", "S"].includes(result)) return toast(`${edRound}차 결과는 지우지 않아요 — O · X · 안 풂 · 별표 · 풀어 줌 중에서 골라 바꿔 주세요`);
    if ((result === "T" || result === "TX" || result === "S") && !colOk(result)) return toast(COL_NOTE[result], 5000);
    if (!isTarget(it)) return;
    const vis = visible().filter((k) => isTarget(d.items[k]));
    const goNext = () => { const at = vis.indexOf(i); setFocus(at >= 0 && at + 1 < vis.length ? vis[at + 1] : i); };
    const pm = roundMark(it, edRound);
    if (pm && rk(pm) === result) return opt.stay ? setFocus(i, false) : goNext();
    const ans = (pm && pm.answer) || "";
    if (!opt.noUndo) undoPush({ kind: "fix", seq: it.seq, round: edRound, prev: rk(pm) || "", label: `${nob(it)} ${edRound}차 ${RK[result]}로 고친 것` });
    lastI = i;
    const R0 = baseRes(result), tg = result === "T" || result === "TX", sr = result === "S";          // 풀어 줌 = 맞음 + taught, 별표 = 틀림 + starred
    it.rounds = (it.rounds || []).filter((x) => x.round !== edRound).concat([{ round: edRound, result: R0, answer: ans, taught: tg, starred: sr, score: null, deduct: null }]).sort((a, b) => a.round - b.round);
    const top = it.rounds[it.rounds.length - 1];          // 최종 = 기록이 있는 가장 늦은 차의 결과
    if (top.round === edRound) it.mark = { ...(it.mark || {}), seq: it.seq, result: R0, answer: ans, taught: tg, starred: sr, round: edRound, session_no: null, score: null, deduct: null };
    sumLocal();
    drawItems();
    if (opt.stay) setFocus(i, false); else goNext();
    queue.push({ fix: edRound, seq: it.seq, result });
    flushMarks();
  }
  async function mark(i, result, answer, opt = {}) {
    if (past()) return fixMark(i, result, opt);
    const it = d.items[i];
    const rm = retry ? roundMark(it) : it.mark;
    const ans = answer ?? (rm ? rm.answer : "");
    if (result === "auto") {
      result = autoJudge(it.answer, answer);
      if (!result) { toast("정답이 없어서 자동으로 못 매겼어요. O/X를 눌러 주세요."); setFocus(i, false); return; }
    }
    const was = resCur(it) || "";
    if (!opt.noUndo && result !== was && !(result === "" && !was)) undoPush({ kind: "mark", seq: it.seq, prev: was, ans, label: result ? `${nob(it)} ${RK[result]} 매긴 것` : `${nob(it)} 매긴 것을 지운 것` });
    lastI = i;
    if (result === "") {           // 이번에 매긴 것 지우기 — 그 전 기록은 서버가 알려 준다
      queue.push({ seq: it.seq, result: "", answer: ans, mode });
      await flushMarks();
      return;
    }
    if ((result === "T" || result === "TX" || result === "S") && !colOk(result)) { toast(COL_NOTE[result], 5000); return; }
    const R0 = baseRes(result), tg = result === "T" || result === "TX", sr = result === "S";          // 풀어 줌 = 맞음 + taught, 별표 = 틀림 + starred
    const keep = keepPts(rm, result), SD = keep || { score: null, deduct: null };
    it.mark = { ...(it.mark || {}), seq: it.seq, result: R0, answer: ans, taught: tg, starred: sr, session_no: sessNo, round: cur.round, ...SD };
    it.rounds = (it.rounds || []).filter((x) => x.round !== cur.round).concat([{ round: cur.round, result: R0, answer: ans, taught: tg, starred: sr, ...SD }]).sort((a, b) => a.round - b.round);
    sumLocal();
    drawItems();
    const vo = visible(), at = vo.indexOf(i), nx = vo.slice(at + 1).find((k) => isTodo(d.items[k]));
    if (opt.stay) setFocus(i, false); else setFocus(nx ?? vo[at + 1] ?? i);
    queue.push({ seq: it.seq, result, answer: ans, mode });
    if (keep) queue.push({ pts: cur.round, seq: it.seq, ...keep });
    flushMarks();
  }
  // ↶ 되돌리기 — 이 화면에서 한 것(매기기 · 앞 차 고치기 · 넘어감 풀기)을 나중 것부터 하나씩. Ctrl+Z 도 같음
  const undos = [];
  let undoing = false;
  function undoPush(x) {
    undos.push(x);
    if (undos.length > 80) undos.shift();
    drawUndo();
  }
  function drawUndo() {
    const b = $("#gfUndo");
    if (!b) return;
    const u = undos[undos.length - 1];
    b.classList.toggle("off", !u);
    b.title = u ? `되돌리기 — ${u.label} (Ctrl+Z)` : "되돌리기 — 이 화면에서 매기거나 고친 것 · 넘어감 푼 것을 하나씩 되돌려요(아직 없음)";
  }
  const MARKABLE = ["O", "X", "U", "T", "TX", "S"];
  async function undoLast() {
    if (undoing) return;
    const u = undos[undos.length - 1];
    if (!u) return toast("되돌릴 것이 없어요 — 이 화면에서 매기거나 고친 것을 하나씩 되돌려요", 2600);
    undoing = true;
    const drop = () => { const k = undos.lastIndexOf(u); if (k >= 0) undos.splice(k, 1); };      // 되돌리는 동안 새로 매긴 것은 그대로 둠
    try {
      flushErr = false;
      await flushMarks();
      if (flushErr) return;
      const idx = () => d.items.findIndex((x) => x.seq === u.seq);
      if (u.kind === "unpass") {
        await api("undo", { events: [u.event] });
        d = await api("gradings/" + gid); syncT(); drawBar(); drawItems();
      } else if (u.kind === "fix") {
        if (!MARKABLE.includes(u.prev) || edRound !== u.round) {
          drop();
          return toast(`${u.label}은 되돌리기로 돌릴 수 없어요 — ${u.prev === "P" ? "넘어감" : "안 매김"}으로는 앞 차 고치기에서 돌아가지 않아요. O · X로 다시 고쳐 주세요`, 6000);
        }
        fixMark(idx(), u.prev, { noUndo: true, stay: true });
        await flushMarks();
      } else {
        // 이번에 매긴 것을 지우면 그 전 기록(지난 회차 · 넘어감)이 돌아온다 — 그래도 다르면 그 전 결과로 다시 매김
        await mark(idx(), "", undefined, { noUndo: true, stay: true });
        const it = d.items[idx()];
        if (it && (resCur(it) || "") !== u.prev && MARKABLE.includes(u.prev)) { await mark(idx(), u.prev, u.ans, { noUndo: true, stay: true }); await flushMarks(); }
      }
      if (flushErr) return;
      drop();
      const i = idx();
      if (i >= 0) { lastI = i; setFocus(i); }
      toast(`되돌렸어요 — ${u.label}`, 2200);
    } catch (e) { toast(e.message, 6000); } finally { undoing = false; drawUndo(); }
  }
  // 넘어감 풀기 — 잘못 넘긴 문항을 다시 매길 문항(안 매김)으로
  async function unpassGo(seqs) {
    flushErr = false;
    await flushMarks();
    if (flushErr) return;
    try {
      const r = await api(`gradings/${gid}/unpass`, { seqs });
      const up = r.unpass || {};
      delete r.unpass;
      d = r; syncT(); drawBar(); drawItems();
      const labs = (up.seqs || seqs).map((q) => nob(d.items.find((x) => x.seq === q) || { seq: q })).join(", ");
      if (up.event) undoPush({ kind: "unpass", event: up.event, seq: (up.seqs || seqs)[0], label: `${labs} 넘어감 푼 것` });
      const i = d.items.findIndex((x) => x.seq === (up.seqs || seqs)[0]);
      if (i >= 0) { lastI = i; setFocus(i, false); }
      toast(`${labs} — 넘어감을 풀었어요. 다시 매길 문항이에요`, 3000);
    } catch (e) { toast(e.message, 6000); }
  }
  // 마지막 채점 위치 — 이 화면에서 마지막으로 매긴 문항(없으면 기록상 가장 늦게 매긴 문항)의 다음 안 매긴 문항, 없으면 그 문항
  let lastI = -1;
  function goLast() {
    const vis = visible().filter((k) => isTarget(d.items[k]));
    if (!vis.length) return;
    let at = vis.includes(lastI) && res(d.items[lastI]) ? lastI : -1;
    if (at < 0) {
      let best = -1;
      for (const k of vis) { const it = d.items[k], m = past() ? roundMark(it, edRound) : retry ? roundMark(it) : it.mark;
        if (res(it) && m && (m.id || 0) >= best) { best = m.id || 0; at = k; } }
    }
    if (at < 0) { const f = vis.find((k) => !res(d.items[k])); toast("아직 매긴 문항이 없어요 — 처음 안 매긴 문항으로 가요", 2200); return setFocus(f ?? vis[0]); }
    const nxt = vis.find((k) => k > at && !res(d.items[k]));
    setFocus(nxt ?? at);
  }
  document.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === "KeyZ" && $("#tt-modal").hidden && !e.target.closest("input,textarea")) { e.preventDefault(); undoLast(); return; }
    if (!$("#tt-modal").hidden || e.target.closest("input:not([type=checkbox]),textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.code;
    if (k === "ArrowDown" || k === "KeyJ") { e.preventDefault(); move(1); }
    else if (k === "ArrowUp" || k === "KeyK") { e.preventDefault(); move(-1); }
    else if (focus >= 0 && ["KeyO", "KeyX", "KeyU"].includes(k)) { e.preventDefault(); mark(focus, k.slice(3)); }
    else if (focus >= 0 && k === "KeyB") { e.preventDefault(); mark(focus, e.shiftKey ? "TX" : "T"); }          // 풀어 줌(박스) · Shift+B = 풀어 줌인데 틀림
    else if (focus >= 0 && k === "KeyS") { e.preventDefault(); mark(focus, "S"); }          // ★ 별표(몰라서 별표 친 문제)
  };

  // 아직 안 매긴 문항(모든 차) 한 줄 — 「2차 1문항 · 3차 2문항」
  const leftText = () => (d.rounds || []).map((r) => [r.round, r.round === cur.round ? blanks() : (r.summary && r.summary.none) || 0])
    .filter(([, n]) => n > 0).map(([r, n]) => `${r}차 ${n}문항`).join(" · ");
  // 몇 월 데이터로 넣을지 — 「채점 완료」 · 「넘어가기」 단추로 이번 차를 마칠 때마다. "YYYY-MM" · "later"(나중에) · null(그대로 있기)
  async function askRoundMonth() {
    if (!d.months_ok) return "later";             // 표가 아직 없으면 묻지 않음
    const ri = (d.rounds || []).find((x) => x.round === cur.round) || {};
    return pickMonth({ head: `${cur.round > 1 ? `${cur.round}차를 ` : ""}몇 월 데이터로 넣을까요?`,
      sub: `${esc(d.student.name)} · ${esc(p.title)}${cur.round > 1 ? ` · ${cur.round}차(다시 풀기)` : ""}${ri.graded_first ? ` · 채점 ${dayRange(ri.graded_first, ri.graded_last)}` : ""}`,
      current: ri.month || null, guess: ymOf(ri.graded_first) || null });
  }
  async function saveRoundMonth(mo) {
    if (!mo || mo === "later") return "";
    try { await api(`gradings/${gid}/month`, { round: cur.round, month: mo }); return ` · ${ymText(mo, today)} 데이터`; }
    catch (e) { toast(e.message, 5000); return ""; }
  }
  // 닫을 때: 다 매겼으면 완료, 덜 매겼으면 이유를 묻는다. 돌려주는 것: false(그대로 있음) · true · "deleted"(처음 연 채점을 열어 보기만 함)
  // byButton = 「채점 완료」 단추로 마칠 때 — 몇 월 데이터인지 묻는다(다른 화면으로 나갈 때는 묻지 않음)
  async function askClose(byButton = false) {
    await flushMarks();
    const b = blanks();
    if (d.grading.status !== "open") return true;
    if (marked() === 0 && !(byButton && b > 0 && !past())) {     // 열어 보기만 했으면(앞 차만 고쳤어도) 원래 상태로 되돌려 닫음 — 빈 회차는 서버가 없앰
      // (남은 문항이 있는데 「채점 완료」를 눌렀으면 아래에서 어떻게 끝낼지 묻는다 — 안 푼 채로 채점 완료 등)
      const mo = byButton && b === 0 ? await askRoundMonth() : "later";
      if (mo === null) return false;
      const r = await api(`gradings/${gid}/close`, { reason: b === 0 ? "done" : (prevSess && prevSess.end_reason) || "ungraded", untouched: true });
      if (r && r.status === "deleted") { toast("열어 보기만 해서 채점 기록을 남기지 않았어요"); return "deleted"; }
      const ml = await saveRoundMonth(mo);
      if (r && r.status === "paused_ungraded" && leftText()) toast(`아직 안 매긴 문항(${leftText()})이 있어 '채점 덜 함'(미완성)으로 두었어요`, 5000);
      else if (ml) toast(`${d.student.name} · ${cur.round > 1 ? cur.round + "차 " : ""}채점 완료${ml}`);
      return true;
    }
    if (b === 0) {
      const pl = pastLeft();
      if (pl.length) {        // 앞 차를 고쳐 앞 차에 새로 들어간 문항이 아직 안 매겨짐
        const v = await modal(`<h2>${pl.map((r) => `${r.round}차에 아직 안 매긴 문항이 ${r.summary.none}개`).join(" · ")} 있어요</h2>
          <p>앞 차를 고쳐 새로 들어간 문항이에요. 지금 매기거나, 나중에 「${pl[0].round}차 채점 수정」에서 매겨도 돼요. 다 매기기 전까지는 '채점 덜 함'(미완성)으로 남아요.</p>`,
          [{ label: "그대로 있기", value: null, cls: "ghost" }, { label: `「${pl[0].round}차 채점 수정」으로`, value: "go", cls: "ghost" }, { label: "나중에 매길게요", value: "later" }]);
        if (v === "go") { setRound(pl[0].round); return false; }
        if (!v) return false;
      }
      const mo = byButton ? await askRoundMonth() : "later";
      if (mo === null) return false;
      const r = await api(`gradings/${gid}/close`, { reason: "done" });
      const ml = await saveRoundMonth(mo);
      if (r && r.status !== "done") toast(`아직 안 매긴 문항(${leftText()})이 있어 '채점 덜 함'(미완성)으로 두었어요`, 5000);
      else {
        const sc = PM ? ` · ${fmtPts(itemsScore(PM, d.items).got)} / ${fmtPts(PM.max)}점` : "";          // 배점 점수(지금)
        toast(retry ? `${d.student.name} · ${cur.round}차 채점 완료 (최종 O ${d.summary.O} / X ${d.summary.X}${sc})${ml}` : `${d.student.name} · 채점 완료 (O ${d.summary.O} / X ${d.summary.X}${sc})${ml}`);
      }
      return true;
    }
    const v = retry
      ? await modal(`<h2>${cur.round}차에서 아직 안 매긴 문항이 ${b}개 있어요</h2>
        <p>어떤 상황인가요?</p>
        <ul class="sub small"><li><b>푼 데까지만 채점 완료</b> → 아이가 여기까지만 풀었어요(문항이 많거나 수업 진행상). 남은 ${b}문항은 ${cur.round + 1}차에 풀 문제로 넘기고 ${cur.round}차를 끝내요 — 틀림으로 세지 않아요.</li>
        <li><b>안 푼 채로 채점 완료</b> → 아이가 실수로 안 풀고 넘어간 문항이에요. 남은 ${b}문항을 ${cur.round}차 '안 풂'(틀림으로 셈)으로 두고 ${cur.round}차를 끝내요.</li>
        <li><b>제가 채점을 덜 했어요</b> → 남은 문항은 비워 둔 채로 멈춰요. 다시 열면 ${cur.round}차를 이어서 매겨요.</li></ul>`,
        [{ label: "계속 채점하기", value: null, cls: "ghost" }, { label: "제가 채점을 덜 했어요", value: "ungraded", cls: "ghost" }, { label: "안 푼 채로 채점 완료", value: "u_done", cls: "warn" },
          { label: "푼 데까지만 채점 완료", value: "pass" }])
      : await modal(`<h2>아직 안 매긴 문항이 ${b}개 있어요</h2>${prevSess ? `<p class="small sub">지난번 '안 풂'으로 남았는데 이번에 아직 안 매긴 문항도 포함이에요.</p>` : ""}
        <p>어떤 상황인가요?</p>
        <ul class="sub small"><li><b>푼 데까지만 채점 완료</b> → 아이가 여기까지만 풀었어요(문항이 많거나 수업 진행상). 남은 ${b}문항은 2차에 풀 문제(넘어감)로 넘기고 1차를 끝내요 — 틀림으로 세지 않아요.
          2차 채점 때 넘어간 문항부터 보여 줘요.</li>
        <li><b>안 푼 채로 채점 완료</b> → 아이가 실수로 안 풀고 넘어간 문항이에요. 남은 ${b}문항을 '안 풂'(틀림으로 셈 — 다시 풀기 · 오답에 들어감)으로 두고 채점을 끝내요.</li>
        <li><b>제가 채점을 덜 했어요</b> → 남은 문항은 비워 둔 채로 멈춰요. 다시 열면 이어서 매겨요.</li></ul>`,
        [{ label: "계속 채점하기", value: null, cls: "ghost" }, { label: "제가 채점을 덜 했어요", value: "ungraded", cls: "ghost" }, { label: "안 푼 채로 채점 완료", value: "u_done", cls: "warn" },
          { label: "푼 데까지만 채점 완료", value: "pass" }]);
    if (!v) return false;
    if (v === "pass") return doPass(false, byButton);
    if (v === "u_done") return doUnsolvedDone(byButton);
    await api(`gradings/${gid}/close`, { reason: v, ...(marked() === 0 ? { untouched: true } : {}) });
    toast(v === "unsolved" ? (retry ? `멈춰 두었어요. 다음에 ${cur.round}차를 이어서 매기세요.` : `안 푼 ${b}문항을 기록했어요. 다음에 이어서 채점하세요.`) : "멈춰 두었어요. 이어서 채점할 수 있어요.");
    return true;
  }
  leaveGuard = askClose;
  leaveGuard.dirty = () => queue.length > 0 || (d.grading.status === "open" && marked() > 0 && blanks() > 0);
  // 시록고의 다른 탭으로 나갈 때: 보내지 못한 것을 보내고, 열어 보기만 했으면 빈 회차를 닫는다(덜 매긴 채점은 열린 채로 — 다시 열면 이어서)
  leaveGuard.silent = async () => {
    await flushMarks();
    if (d.grading.status === "open" && marked() === 0) await api(`gradings/${gid}/close`, { reason: blanks() === 0 ? "done" : (prevSess && prevSess.end_reason) || "ungraded", untouched: true });
  };
  // 푼 데까지만 채점 완료(넘어가기) — 1차: 남은 문항(안 매김 · 지난번 안 풂)을 넘어감으로(다음 차에 풀 문제), 2차부터: 남은 다시 풀 문항을 이번 차에서 뺌. 채점은 끝남
  // 안 푼 채로 채점 완료 — 아이가 실수로 안 풀고 넘어간 문항: 남은 문항을 이번 차 '안 풂'(틀림으로 셈)으로 매기고 「채점 완료」
  // (지난번 '안 풂'으로 남아 이번에 다시 매길 문항은 그 '안 풂' 그대로 — 매긴 것이 있으니 서버는 채점 완료로 본다)
  async function doUnsolvedDone(byButton = false) {
    await flushMarks();
    const todo = d.items.filter(isTodo);
    const mo = byButton ? await askRoundMonth() : "later";
    if (mo === null) return false;
    flushErr = false;
    for (const it of todo) if (retry || !it.mark || !it.mark.result) queue.push({ seq: it.seq, result: "U", answer: "", mode });
    await flushMarks();
    if (flushErr) return false;
    const r = await api(`gradings/${gid}/close`, { reason: "done" });
    const ml = await saveRoundMonth(mo);
    if (r && r.status !== "done") { toast(`아직 안 매긴 문항(${leftText()})이 있어 '채점 덜 함'(미완성)으로 두었어요`, 5000); return true; }
    toast(`${d.student.name} · ${retry ? cur.round + "차 " : ""}채점 완료 — 안 푼 ${todo.length}문항은 '안 풂'(틀림)으로${ml}`, 5000);
    return true;
  }
  async function doPass(ask, byButton = false) {
    await flushMarks();
    const todo = d.items.filter(isTodo);
    if (!todo.length) { toast("남은 문항이 없어요 — 「채점 완료」를 눌러 주세요"); return false; }
    const labs = todo.slice(0, 12).map((it) => esc(nolab(it))).join(", ") + (todo.length > 12 ? " …" : "");
    if (ask) {
      const none = !retry && !d.items.some((it) => it.mark && ["O", "X"].includes(it.mark.result));
      const v = await modal(retry
        ? `<h2>${cur.round}차를 푼 데까지만 매기고 끝낼까요?</h2>
          <p>${cur.round}차에 아직 안 매긴 <b>${todo.length}문항</b>(${labs})은 ${cur.round}차에서 빼고 ${cur.round + 1}차에 풀 문제로 넘겨요 — 지금은 ${cur.round - 1}차 결과 그대로예요.</p>
          <p class="sub small">잘못 눌렀으면 알림이나 업무 기록의 「되돌리기」로 되돌려요.</p>`
        : `<h2>푼 데까지만 채점을 완료할까요?</h2>
          <p>남은 <b>${todo.length}문항</b>(${labs})은 <b>넘어감</b> — 다음 번에 풀 문제로 넘기고 1차를 끝내요.</p>
          ${none ? `<p class="warn-t small"><b>아직 맞음 · 틀림으로 매긴 문항이 없어요</b> — 모두 넘어감이 돼요. 이번 채점을 없애려면 「채점 취소」를 쓰세요.</p>` : ""}
          <ul class="sub small"><li>넘어간 문항은 틀림으로 세지 않아요. 2차 채점에 틀린 문항과 함께 들어가고, 넘어간 문항부터 보여 줘요.</li>
          <li>2차를 다른 달 데이터로 넣으면 여기까지만 이번 달, 마저 푼 것은 다음 달로 나뉘어요.</li>
          <li>잘못 눌렀으면 알림이나 업무 기록의 「되돌리기」로 되돌려요.</li></ul>`,
        [{ label: "그대로 있기", value: null, cls: "ghost" }, { label: "푼 데까지만 채점 완료", value: 1 }]);
      if (!v) return false;
    }
    const mo = byButton ? await askRoundMonth() : "later";
    if (mo === null) return false;
    try {
      const r = await api(`gradings/${gid}/pass`, { seqs: todo.map((it) => it.seq) });
      const ml = await saveRoundMonth(mo);
      undoToast((retry ? `${cur.round}차를 끝냈어요 — 안 매긴 ${r.n}문항은 ${cur.round + 1}차에 풀 문제로` : `1차를 끝냈어요 — 남은 ${r.n}문항은 2차에 풀 문제(넘어감)로`) + ml, r.event ? [r.event] : []);
      return true;
    } catch (e) { toast(e.message, 6000); return false; }
  }
  $("#passG").onclick = async () => {
    const guard = leaveGuard;
    leaveGuard = null;
    let ok = false;
    try { ok = await doPass(true, true); } finally { if (!ok) leaveGuard = guard; }
    if (ok) location.hash = "#/tt/grade/" + p.code + "/" + sid + aseg + "/done";
  };
  // 「채점 완료」 — 맨 위 띠 · 맨 아래 같은 단추
  const finishGo = async () => {
    const guard = leaveGuard;
    leaveGuard = null;
    let ok = false;
    try { ok = await askClose(true); } finally { if (!ok) leaveGuard = guard; }
    if (ok === "deleted") location.hash = "#/tt/grade";
    else if (ok) location.hash = "#/tt/grade/" + p.code + "/" + sid + aseg + "/done";
  };
  $("#finish").onclick = finishGo;
  $("#finish2").onclick = finishGo;
  $("#gfFinish").onclick = finishGo;
  // 💾 채점 저장 — 매긴 것은 누를 때마다 차례로 보내지만, 아직 보내는 중인 것까지 다 보내고 알려 준다(채점은 이어서 해도 됨)
  $("#gfSave").onclick = async () => {
    const b = $("#gfSave");
    b.disabled = true;
    const had = queue.length;
    flushErr = false;
    try { await flushMarks(); } finally { b.disabled = false; }
    if (flushErr || queue.length) return;          // 못 보낸 것은 flushMarks 가 알려 줌
    const n = d.items.filter((it) => inScope(it) && res(it)).length, all = d.items.filter(inScope).length;
    toast(`${had ? "저장했어요" : "다 저장돼 있어요"} — 매긴 문항 ${n} / ${all}${n < all ? " · 이어서 매겨도 돼요" : " · 「채점 완료」를 누르면 끝나요"}`, 2600);
  };
  // PC — 오른쪽 여백이 넉넉하면 위 띠를 붙박지 않고, 아래로 내렸을 때 내용 오른쪽에 세로 띠를 띄운다
  {
    const fl = $("#gfloat"), sb = $(".stickybar", view);
    const place = () => {
      if (!fl.isConnected) { window.removeEventListener("scroll", place); window.removeEventListener("resize", place); return; }
      const root = view.closest(".tt-root") || view;
      const r = root.getBoundingClientRect(), room = window.innerWidth - r.right;
      const wide = window.innerWidth >= 1024 && room >= 100;
      sb.classList.toggle("flt", wide);
      // 아래 칸(되돌리기 · 맨 위 · 마지막 채점 위치 · 맨 아래)은 늘 — 위 띠가 보일 때는 그 칸만, 좁은 화면은 오른쪽 아래에 작게
      fl.hidden = false;
      fl.classList.toggle("mini", !wide);
      fl.classList.toggle("navonly", wide && sb.getBoundingClientRect().bottom >= 70);
      fl.style.left = wide ? Math.round(r.right + 14) + "px" : "";
    };
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    place();
    $("#gfUndo").onclick = undoLast;
    $("#gfTop").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
    $("#gfBottom").onclick = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
    $("#gfLast").onclick = goLast;
    drawUndo();
  }
  // 재응시 — 이 응시를 다 매기지 못했어도(프린트를 잃어버렸거나 안 가져온 날) 그대로 두고 다음 응시를 새로
  if ($("#reattG")) $("#reattG").onclick = async () => {
    const guard = leaveGuard;
    leaveGuard = null;
    try { await flushMarks(); } catch { /* flushMarks 가 알려 줌 */ }
    if (queue.length) { leaveGuard = guard; return toast("매긴 것을 아직 다 보내지 못했어요 — 잠시 뒤 다시 눌러 주세요", 5000); }
    if (!(await startReattempt(p.code, sid, d))) leaveGuard = guard;
  };
  // 채점 취소: 이번에 연 회차와 그 뒤 매긴 것을 되돌려 연 전 상태로(처음 연 채점이면 기록째 없앰) — 이어서 채점할 것에 남지 않음
  $("#cancelG").onclick = async () => {
    const guard = leaveGuard;
    leaveGuard = null;
    queue.length = 0;           // 보내지 못한 것은 버림(어차피 되돌림)
    if (flushing) { try { await flushing; } catch { /* */ } }
    const r = await cancelGrading(gid);
    if (!r) { leaveGuard = guard; return; }
    location.hash = r.result === "deleted" ? (att || (d.attempts || []).length > 1 ? "#/tt/grade/" + p.code + "/" + sid + "/done" : "#/tt/grade") : "#/tt/grade/" + p.code + "/" + sid + aseg + "/done";
  };
  if ($("#showAns")) $("#showAns").onclick = showAnsPages;
  $("#scanBtn").onclick = () => scanModal(gid, `${esc(d.student.name)} · 스캔본`, {
    rounds: Math.max(cur.round || 1, ...d.sessions.map((s) => s.round || 1)), scans: d.scans || [], meta: { title: p.title, student: d.student.name },
    onChange: (sc) => { d.scans = sc; if ($("#scanBtn")) $("#scanBtn").textContent = scanLabel(sc); } });
  if ($("#avTog")) $("#avTog").onclick = (e) => { showV = !showV; e.currentTarget.classList.toggle("on", showV); drawItems(); setFocus(focus, false); };
  if ($("#avTog")) $("#avTog").classList.add("on");
  if ($("#showSheet")) $("#showSheet").onclick = () => modal(`<h2>시험지</h2><div class="ansimgs">${p.sheet_pages.map((s) => `<img src="${fileUrl(s)}" alt="">`).join("")}</div>`);
  for (const box of [$("#gsum"), $("#gfSum")]) {
    box.onclick = (e) => { const c = e.target.closest("[data-k]"); if (c) jump(c.dataset.k); };
    box.onkeydown = (e) => { const c = e.target.closest("[data-k]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); jump(c.dataset.k); } };
  }
  drawBar();
  drawItems();
  const firstBlank = firstTodo();
  if (past()) setFocus(Math.max(0, d.items.findIndex(isTarget)), false);
  else setFocus(firstBlank >= 0 ? firstBlank : 0, firstBlank > 0);
}

/* 채점 취소: 이번에 연 채점을 없던 일로(처음 연 채점이면 기록째 없앰). 되돌릴 기록이 있을 때만 묻는다. 돌려주는 것: 서버 결과 | null */
async function cancelGrading(gid, fromList = false) {
  let info;
  try { info = await api(`gradings/${gid}/cancel`); } catch (e) { toast(e.message, 4500); return null; }
  const nm = info.marks || 0, ns = info.scans || 0;
  const back = (STATUS[{ done: "done", unsolved: "paused_unsolved" }[info.back] || "paused_ungraded"] || [""])[0];
  if (info.result === "deleted" ? nm + ns > 0 : nm > 0) {
    const v = await modal(info.result === "deleted"
      ? `<h2>채점을 취소할까요?</h2><p>이 채점 기록이 없어져요 — ${[nm ? `매긴 기록 <b>${nm}개</b>` : "", ns ? `올린 스캔본 <b>${ns}개</b>` : ""].filter(Boolean).join(" · ")}도 함께 지워져요.</p>
        <p class="sub small">「이어서 채점할 것」에서도 빠져요.</p>`
      : `<h2>채점을 취소할까요?</h2><p>${fromList ? `마지막으로 연 ${info.round || ""}차 회차에서` : "이번에 연 뒤"} 매긴 기록 <b>${nm}개</b>(앞 차를 고친 것 포함)를 되돌리고, 열기 전 상태(<b>${esc(back)}</b>)로 돌아가요.</p>
        <p class="sub small">올린 스캔본은 그대로 둬요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "채점 취소", value: 1, cls: "warn" }]);
    if (!v) return null;
  }
  try {
    const r = await api(`gradings/${gid}/cancel`, {});
    toast(r.result === "deleted" ? "채점을 취소했어요 — 채점 기록을 없앴어요" : `채점을 취소했어요 — ${(STATUS[r.status] || [r.status])[0]}(으)로 돌아갔어요`);
    return r;
  } catch (e) { toast(e.message, 4500); return null; }
}

/* 다음 차(2차·3차) 채점 시작: 틀리거나 안 푼 문항만 다시 매김 */
async function startRetry(code, sid, d, att = null) {
  const R = d.rounds || [];
  const nextR = (R.length ? R[R.length - 1].round : 1) + 1;
  const cand = d.items.filter((it) => d.retry_candidates.includes(it.seq));
  const v = await modal(`<h2>${nextR}차 채점을 시작할까요?</h2>
    <p>틀리거나 안 푼 · 넘어간 <b>${cand.length}문항</b>만 매겨요: <span class="small">${cand.map((it) => esc(nob(it))).join(", ")}</span></p>
    ${cand.some((it) => it.mark && it.mark.result === "P") ? `<p class="sub small">넘어간 ${cand.filter((it) => it.mark && it.mark.result === "P").length}문항은 이번에 처음 풀어요 — 앞에 모아 보여 줘요.</p>` : ""}
    <p class="sub small">${nextR - 1}차까지의 결과는 그대로 남고, ${nextR}차에 매긴 결과가 최종이 돼요. 아이에게 이 문항만 모은 종이를 주려면 「오답만 출제」를 쓰세요.</p>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, { label: `${nextR}차 채점 시작`, value: 1 }]);
  if (!v) return;
  try { await api("gradings", { code, student_id: sid, purpose: att ? `a${att}:retry` : "retry" }); } catch (e) { return toast(e.message); }
  location.hash = "#/tt/grade/" + code + "/" + sid + attSeg(att);
}

/* 재응시: 같은 프린트를 처음부터 다시 풀었을 때 — 다음 응시(2차 응시 · 3차 응시 …)를 새로 열고 1차 채점부터. 앞 응시 기록은 그대로 */
// 마지막 응시를 다 매기지 못했어도 된다(프린트를 잃어버렸거나 안 가져온 날) — 그 응시는 채점 완료로 만들지 않고 「채점을 덜 함」으로 남아 나중에 이어서 매긴다
async function startReattempt(code, sid, d) {
  const n = Math.max(1, ...(d.attempts || []).map((x) => x.attempt || 1)) + 1;
  const prevDone = d.grading.status === "done";
  const left = d.items.filter((it) => !it.mark || !it.mark.result).length;
  const v = await modal(`<h2>${n}차 응시를 시작할까요?</h2>
    <p>${esc(d.student.name)}이(가) <b>${esc(d.print.title)}</b>를 처음부터 다시 푼 것을 <b>${n}차 응시</b>로 새로 매겨요 — 모든 문항을 1차 채점부터, 스캔본도 따로.</p>
    ${prevDone ? "" : `<p style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 10px"><b>${n - 1}차 응시는 채점을 끝내지 않은 채 그대로 둬요</b>${left ? ` — 안 매긴 ${left}문항` : ""}.
      「이어서 채점할 것」에 남아 있어서, 프린트를 찾으면 그 응시를 이어서 매기면 돼요.</p>`}
    <p class="sub small">${n - 1}차 응시까지의 채점 기록 · 스캔본은 그대로 남고, 결과 화면에서 응시마다 따로 볼 수 있어요. 보고서에도 응시마다 따로 들어가요.</p>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, { label: `${n}차 응시 채점 시작`, value: 1 }]);
  if (!v) return false;
  try { await api("gradings", { code, student_id: sid, purpose: "reattempt" }); } catch (e) { toast(e.message, 5000); return false; }
  const to = "#/tt/grade/" + code + "/" + sid;
  if (location.hash === to) route(); else location.hash = to;
  return true;
}

// 채점한 날(매긴 날) — 프린트 차마다 「1차 11/20 · 2차 11/25~26」
const dayRange = (a, b) => (!a ? "" : !b || b === a ? md(a) : `${md(a)}~${a.slice(0, 7) === b.slice(0, 7) ? String(+b.slice(8, 10)) : md(b)}`);
const gdLine = (gd) => ((gd || []).length ? `<div class="sub small nowrap" title="채점한 날(매긴 날)">채점 ${gd.map((x) => `${(gd.length > 1 ? x.round + "차 " : "")}${dayRange(x.first, x.last)}`).join(" · ")}</div>` : "");
const RES_LINE = { O: "O", X: "X", U: "안 풂", P: "넘어감", T: "풀어 줌", S: "별표" };
const roundsLine = (it) => (it.rounds || []).map((x) => `${x.round}차 ${RES_LINE[resCode(x)] || x.result}`).join(" → ");

// 배점 점수 — 선택형 · 서답형 나눠 보기와 부분점수 · 감점 · 어림 한 줄
// 채점 코멘트 — 채점(프린트 한 장 · 학생 한 명)마다 한 칸. 강사가 읽는 원본 메모(보고서에는 손으로 다듬어 넣음)
// DB 칸(tt_gradings.comment)이 아직 없으면 안내만 (supabase/2026-12_tt_taught_wrong_comment.sql)
function cmtCard(gr) {
  const ok = gr && "comment" in gr;
  const when = ok && gr.comment_at ? ` <span class="sub small">${shortWhen(gr.comment_at)}${gr.comment_by === "claude" ? " · Claude" : ""}</span>` : "";
  return `<div class="card gcmt"><h2>채점 코멘트${when} <span class="sub small">형식 오류 · 풀이 습관 · 눈에 띈 점 — 선생님이 읽는 원본 메모</span></h2>
    ${ok ? `<textarea id="gCmt" maxlength="2000" placeholder="예: 약분을 자주 빠뜨림. 두 가지를 묻는 문제에 값만 적음.">${esc(gr.comment || "")}</textarea>
      <div class="row" style="margin-top:6px"><button class="btn small" id="gCmtSave">저장</button><span class="sub small" id="gCmtNote"></span></div>`
      : `<p class="sub small" style="margin:0">DB에 supabase/2026-12_tt_taught_wrong_comment.sql 을 넣으면 쓸 수 있어요(관리자)</p>`}</div>`;
}
function cmtWire(gid, gr) {
  const ta = $("#gCmt"), btn = $("#gCmtSave");
  if (!ta || !btn) return;
  let saved = (gr && gr.comment) || "";
  const note = (t) => { const n = $("#gCmtNote"); if (n) n.textContent = t; };
  ta.oninput = () => note(ta.value.trim() === saved.trim() ? "" : "저장하지 않은 글이 있어요");
  btn.onclick = async () => {
    try {
      const r = await api(`gradings/${gid}/comment`, { comment: ta.value, by: "teacher" });
      saved = r.comment || ""; note("저장했어요"); toast("코멘트를 저장했어요");
    } catch (e) { toast(e.message, 5000); }
  };
}
function scoreNote(PM, d, sNow) {
  const part = (pick) => {
    const its = d.items.filter(pick);
    let got = 0, max = 0;
    for (const it of its) { const ip = PM.items.get(it.seq); if (!ip) continue; max += ip.pts; const v = itemScore(ip, it.mark); if (v !== null) got += v; }
    return its.length ? `${fmtPts(got)} / ${fmtPts(max)}` : "";
  };
  const ch = part((it) => it.choice), sa = part((it) => !it.choice);
  const bits = [ch && sa ? `선택형 ${ch} · 서답형 ${sa}` : "", sNow.partial ? `부분점수 ${sNow.partial}문항` : "", sNow.deduct ? `감점 −${fmtPts(sNow.deduct)}` : "",
    sNow.left ? `안 매긴 ${sNow.left}문항은 빼고 셈` : "", PM.est ? "≈ = 하위 문제 배점을 몰라 문제 배점을 고르게 나눈 어림" : ""].filter(Boolean);
  return `<div class="sub small" style="margin-top:6px">${bits.join(" · ")}${bits.length ? " · " : ""}부분점수 · 감점은 「채점 수정」에서 적어요${!(d.scoring && d.scoring.ok) ? " (DB 준비 뒤)" : ""}</div>`;
}
// 문항별 점수 표(접어 둠) — 지금 결과 기준
function scoreTable(PM, d) {
  const rows = d.items.map((it) => {
    const ip = PM.items.get(it.seq), m = it.mark;
    const v = ip ? itemScore(ip, m) : null;
    const r = m && m.result ? RES_LINE[resCode(m)] || m.result : "-";
    return `<tr><td><b>${esc(nob(it))}</b></td><td>${ip ? fmtPts(ip.pts) + (ip.est ? "≈" : "") : "-"}</td><td>${esc(r)}</td>
      <td>${m && num(m.score) !== null ? fmtPts(m.score) : ""}</td><td>${m && num(m.deduct) ? "−" + fmtPts(m.deduct) : ""}</td><td><b>${v === null ? "" : fmtPts(v)}</b></td></tr>`;
  }).join("");
  return `<details style="margin-top:8px"><summary>문항별 점수</summary><table class="t" style="max-width:560px"><tr><th>번호</th><th>배점</th><th>결과</th><th>부분점수</th><th>감점</th><th>점수</th></tr>${rows}</table></details>`;
}

/* 채점 끝난 뒤 요약 (#/tt/grade/코드/학생/done) */
const _viewGrade = viewGrade;
viewGrade = async function (code, sid, extra) {
  if (extra !== "done") return _viewGrade(code, sid, extra);
  const att = gAtt;
  const g = await api(`gradings/find?code=${encodeURIComponent(normCode(code))}&student=${encodeURIComponent(sid)}${att ? "&attempt=" + att : ""}`);
  if (!g && att) { location.replace("#/tt/grade/" + normCode(code) + "/" + sid + "/done"); return; }   // 지운 응시면 마지막 응시로
  if (!g) return _viewGrade(code);          // 채점 기록이 없으면(취소했으면) 새로 열지 않고 학생 고르기로
  if (g.book) { location.replace("#/tt/books/" + g.book); return; }
  const d = await api("gradings/" + g.id);
  const A = d.attempts || [], aNo = d.grading.attempt || 1, aMax = Math.max(1, ...A.map((x) => x.attempt || 1));
  const aseg = aNo < aMax ? "/a" + aNo : "";        // 이 응시로 가는 주소 조각(마지막 응시면 없음)
  const R = d.rounds || [];
  const last = R[R.length - 1] || { round: 1, kind: "solve" };
  const wrong = d.items.filter((it) => it.mark && it.mark.result === "X");
  const uns = d.items.filter((it) => it.mark && it.mark.result === "U");
  const fixed = d.items.filter((it) => it.mark && it.mark.result === "O" && (it.rounds || []).some((x) => x.result !== "O"));
  const nextN = d.retry_candidates.length;
  const done = d.grading.status === "done";
  const hasP = d.summary.P > 0 || R.some((r) => r.summary && r.summary.P);
  const sm = (s) => `<td>${s.O}${s.T ? ` <span class="sub small">(풀어 줌 ${s.T})</span>` : ""}</td><td>${s.X}${s.TX ? ` <span class="sub small">(풀어 줌 ${s.TX})</span>` : ""}${s.S ? ` <span class="sub small">(별표 ${s.S})</span>` : ""}</td><td>${s.U}</td>${hasP ? `<td>${s.P || 0}</td>` : ""}<td>${s.none}</td>`;
  const pz = d.pass && !d.pass.undone ? d.pass : null;            // 마지막 넘어가기(아직 되돌릴 수 있으면)
  // 배점 점수(문항 배점이 있는 시험) — 1차 · 지금 · 차마다 · 문항별
  const PM = d.scoring ? pointsMap(d.items, partPointsOf(d.print.options)) : null;
  const sNow = PM ? itemsScore(PM, d.items) : null, s1 = PM ? itemsScore(PM, d.items, 1) : null;
  const scCell = (r) => (PM ? `<td><b>${fmtPts(itemsScore(PM, d.items, r).got)}</b></td>` : "");
  const scoreBig = !PM ? "" : `<span class="n s" title="문항 배점으로 환산한 점수 — 맞음 = 배점, 틀림 · 안 풂 = 0, 부분점수 · 감점 반영">${R.length > 1 && s1.got !== sNow.got
    ? `1차 <b>${fmtPts(s1.got)}</b> → 지금 <b>${fmtPts(sNow.got)}</b>` : `<b>${fmtPts(s1.got)}</b>`}<small> / ${fmtPts(PM.max)}점</small></span>`;
  view.innerHTML = `<h1><a class="stulink" href="#/tt/students/${d.student.id}" title="${esc(d.student.name)} 학생 화면으로">${esc(d.student.name)}</a> · ${prtLink(d.print.code, d.print.title)} <span class="code sub">${esc(d.print.code_fmt)}</span> ${attTag(aNo, A.length)} ${reqTag(d.requests)}</h1>
    ${A.length > 1 ? `<div class="row attnav">${A.map((x) => (x.attempt || 1) === aNo ? `<span class="chip on">${x.attempt || 1}차 응시</span>`
      : `<a class="chip" href="#/tt/grade/${d.print.code}/${sid}${(x.attempt || 1) < aMax ? "/a" + x.attempt : ""}/done" title="${shortWhen(x.created_at)}에 시작">${x.attempt || 1}차 응시 ${x.status === "done" ? "" : statusTag(x.status)}</a>`).join("")}
      <button class="btn ghost small" id="attOrder" title="어느 것이 1차 응시 · 2차 응시인지 고쳐요 — 나중에 푼 것을 먼저 매겼거나 차례를 잘못 골랐을 때">응시 차례 바꾸기</button></div>` : ""}
    <div class="card"><div class="gsum">${scoreBig}<span class="n o">O ${d.summary.O}</span>${d.summary.T ? `<span class="n t" title="O 가운데 선생님이 풀어 준 문제">풀어 줌 ${d.summary.T}</span>` : ""}<span class="n x">X ${d.summary.X}</span>${d.summary.TX ? `<span class="n tx" title="X 가운데 선생님이 풀어 줬는데도 틀린 문제">풀어 줌·X ${d.summary.TX}</span>` : ""}${d.summary.S ? `<span class="n st" title="X 가운데 학생이 몰라서 스스로 별표 친 문제">★ 별표 ${d.summary.S}</span>` : ""}<span class="n u">안 풂 ${d.summary.U}</span>${d.summary.P ? `<span class="n p">넘어감 ${d.summary.P}</span>` : ""}${d.summary.none ? `<span class="n">남음 ${d.summary.none}</span>` : ""} ${statusTag(d.grading.status)}
      ${R.length > 1 ? `<span class="tag ses">${last.round}차까지</span>` : ""}</div>
      ${d.summary.P ? `<p class="sub small" style="margin:6px 0 0">넘어감 ${d.summary.P}문항은 푼 데까지만 채점하고 다음 번에 풀 문제로 넘긴 문항이에요 — 틀림으로 세지 않고, 다음 차 채점에 들어가요(넘어간 문항부터).</p>` : ""}
      ${pz ? `<div class="row" style="margin-top:6px"><span class="sub small">${pz.kind === "retry" ? `${pz.round}차에서 ${pz.n}문항을 빼고 끝냈어요` : `${pz.n}문항을 넘어감으로 두고 끝냈어요`} (${shortWhen(pz.at)})</span>
        <button class="btn ghost small" id="unpassGo" title="넘어가기 전 상태로 되돌려요">넘어가기 되돌리기</button></div>`
        : d.summary.P ? `<div class="row" style="margin-top:6px"><button class="btn ghost small" id="unpassAll" title="잘못 넘겼으면 — 넘어감 ${d.summary.P}문항을 다시 매길 문항(안 매김)으로 돌려요. 문항 하나씩은 채점 화면의 「넘어감 풀기」로">넘어감 ${d.summary.P}문항 풀기</button></div>` : ""}
      ${PM ? scoreNote(PM, d, sNow) : ""}
      ${R.length === 1 && R[0].graded_first ? `<div class="sub small" style="margin-top:6px">채점한 날 ${dayRange(R[0].graded_first, R[0].graded_last)}</div>` : ""}
      ${R.length > 1 ? `<table class="t" style="margin-top:10px;max-width:${PM ? 720 : 640}px"><tr><th>차</th><th>무엇을</th><th>문항</th><th>O</th><th>X</th><th>안 풂</th>${hasP ? "<th>넘어감</th>" : ""}<th>남음</th>${PM ? `<th title="그 차까지 매긴 결과로 환산한 점수">점수</th>` : ""}<th>채점한 날</th></tr>
        ${R.map((r) => `<tr><td><b>${r.round}차</b></td><td class="small">${r.kind === "retry" ? "다시 풀기" : "처음 풀기"}${(d.requests || []).some((q) => q.round === r.round) ? " · 📮 채점 요청" : ""}</td><td>${r.summary.total}</td>${sm(r.summary)}${scCell(r.round)}<td class="sub small">${r.graded_first ? dayRange(r.graded_first, r.graded_last) : "-"}</td></tr>`).join("")}
        <tr style="font-weight:800"><td>최종</td><td></td><td>${d.summary.total}</td>${sm(d.summary)}${PM ? `<td>${fmtPts(sNow.got)}</td>` : ""}<td></td></tr></table>` : ""}
      ${PM ? scoreTable(PM, d) : ""}
      <div class="row gmonth" style="margin-top:8px"><span class="sub small" title="보고서에 이 달의 학습으로 들어가요(채점한 날과 따로)">넣은 달</span>
        ${(R.length ? R : [last]).map((r) => `<span class="tag ${r.month ? "mo" : ""}">${R.length > 1 ? r.round + "차 " : ""}${r.month ? esc(ymText(r.month, today)) + " 데이터" : "안 정함"}</span>
          ${d.months_ok ? `<button class="btn ghost small" data-setmo="${r.round}">${r.month ? "바꾸기" : "정하기"}</button>` : ""}`).join(" ")}
        ${d.months_ok ? `<a class="small" href="#/tt/gradedata">채점 데이터 정리</a>` : `<span class="sub small">(DB 준비 뒤에 정할 수 있어요)</span>`}</div>
      <div class="row" style="margin-top:12px">
        ${!done ? `<a class="btn" href="#/tt/grade/${d.print.code}/${sid}${aseg}">${last.round > 1 ? last.round + "차 " : ""}이어서 채점</a>` : ""}
        ${done && nextN ? `<button class="btn" id="retryGo" title="틀리거나 안 푼 문항 · 넘어간 문항만 풀게 한 뒤 매겨요">${last.round + 1}차 채점 시작 — ${d.summary.P ? "넘어간·" : ""}틀린·안 푼 ${nextN}문항</button>` : ""}
        ${(R.length ? R : [last]).filter((r) => done || r.round < last.round).map((r) => `<a class="btn ghost" data-fixr="${r.round}" href="#/tt/grade/${d.print.code}/${sid}${aseg}${r.round < last.round ? "/fix" + r.round : ""}"
          title="${r.round}차에 매긴 결과를 바꿔요${r.round < last.round ? ` — 바꾸면 ${r.round + 1}차가 따라 바뀌어요` : ""}">${r.round}차 채점 수정${r.summary && r.summary.none && r.round < last.round ? ` · 남음 ${r.summary.none}` : ""}</a>`).join("")}
        ${aNo === aMax ? `<button class="btn ghost" id="reattGo" title="같은 프린트를 처음부터 다시 풀게 한 뒤 매겨요 — 지금 기록은 ${aNo}차 응시로 그대로 남아요${done ? "" : "(채점 완료로 만들지 않음)"}">재응시 — ${aMax + 1}차 응시</button>` : ""}
        <a class="btn ghost" href="#/tt/students/${sid}">학생 기록</a><a class="btn ghost" href="#/tt/grade">다른 프린트 채점</a></div>
      <div class="row" style="margin-top:8px"><span class="sub small">받기</span>
        <a class="btn ghost small" href="/dl/grading/${g.id}.pdf?view=1" target="_blank">채점 결과 PDF</a>
        <a class="btn ghost small" href="/dl/grading/${g.id}.json" download>채점 결과 JSON</a>
        ${(d.scans || []).length ? `<a class="btn ghost small" href="/scan/all/${g.id}.pdf?dl=1">스캔본 PDF</a>` : ""}
        ${wrong.length + uns.length ? `<a class="btn ghost small" href="#/tt/wrong/sp/${sid}/${d.print.code}" title="이 프린트에서 틀린 문항만 모아 새 프린트로">오답만 출제</a>` : ""}
        <span style="flex:1"></span>
        ${R.length > 1 ? `<button class="btn ghost small" id="delRound" title="${last.round}차 기록만 지워요">${last.round}차 지우기</button>` : ""}
        <button class="btn ghost small warn-t" id="delAll">채점 기록 지우기</button></div></div>
    <div class="card"><h2>스캔본 <span class="sub small">학생이 푼 종이를 스캔해 올려 두면 언제든 받고, 분석용 내보내기에 같이 들어가요</span></h2><div id="scanBox"></div></div>
    ${cmtCard(d.grading)}
    ${wrong.length ? `<div class="card"><h2>틀린 문항 ${wrong.length}개${d.summary.S ? ` <span class="sub small">(★ 몰라서 별표 친 문항 ${d.summary.S}개 포함)</span>` : ""}</h2><div class="wrongs">${wrong.map((it, k) => `<div class="wrong"><b>${esc(nob(it))}</b> ${it.mark.starred ? `<span class="tag star" title="학생이 몰라서 스스로 별표 친 문제">★ 별표</span> ` : ""}${it.mark.taught ? `<span class="tag taught" title="선생님이 풀어 줬는데도 틀린 문제(번호에 박스)">풀어 줌</span> ` : ""}${it.repeat ? `<span class="tag rep">반복 오답</span>` : ""}${R.length > 1 ? ` <span class="small sub">${esc(roundsLine(it))}</span>` : ""}${it.mark.answer ? ` <span class="small sub">적은 답 ${esc(it.mark.answer)}</span>` : ""}
      ${it.png && !(k > 0 && wrong[k - 1].png === it.png) ? `<img src="${fileUrl(d.print.code + "/" + it.png)}" alt="">` : it.png ? `<div class="small sub">↑ 같은 문제</div>` : ""}</div>`).join("")}</div></div>` : ""}
    ${fixed.length ? `<div class="card"><h2>다시 풀어 고친 문항 ${fixed.length}개</h2>${fixed.map((it) => `<span class="tag o" title="${esc(roundsLine(it))}">${esc(nob(it))} · ${esc(roundsLine(it))}</span>`).join(" ")}</div>` : ""}
    ${uns.length ? `<div class="card"><h2>안 푼 문항</h2>${uns.map((it) => `<span class="tag u">${esc(nob(it))}</span>`).join(" ")}</div>` : ""}`;
  $$(".wrong img").forEach((im) => (im.onclick = () => zoom(im.src)));
  scanPanel($("#scanBox"), g.id, d.scans || [], (sc) => { d.scans = sc; }, { rounds: last.round || 1, meta: { title: d.print.title, student: d.student.name } });
  cmtWire(g.id, d.grading);
  if ($("#retryGo")) $("#retryGo").onclick = () => startRetry(d.print.code, sid, d, aNo < aMax ? aNo : null);
  if ($("#reattGo")) $("#reattGo").onclick = () => startReattempt(d.print.code, sid, d);
  if ($("#attOrder")) $("#attOrder").onclick = () => reorderAttempts(d, sid);
  $$("[data-setmo]").forEach((b) => (b.onclick = async () => {
    const rd = +b.dataset.setmo, ri = R.find((x) => x.round === rd) || {};
    const mo = await pickMonth({ head: `${R.length > 1 ? `${rd}차를 ` : ""}몇 월 데이터로 넣을까요?`, sub: `${esc(d.student.name)} · ${esc(d.print.title)}${ri.graded_first ? ` · 채점 ${dayRange(ri.graded_first, ri.graded_last)}` : ""}`,
      current: ri.month || null, guess: ymOf(ri.graded_first) || null, later: false, clear: true });
    if (mo === null) return;
    try {
      const r = await api(`gradings/${g.id}/month`, { round: rd, month: mo });
      undoToast(mo ? `${R.length > 1 ? rd + "차를 " : ""}${ymText(mo, today)} 데이터로 넣었어요` : "정한 달을 지웠어요", r.events || []);
      route();
    } catch (e) { toast(e.message, 5000); }
  }));
  if ($("#unpassGo")) $("#unpassGo").onclick = async () => {
    try { await api("undo", { events: [pz.id] }); toast("넘어가기를 되돌렸어요 — 넘기기 전 상태로"); route(); } catch (e) { toast(e.message, 6000); }
  };
  // 넘어감 풀기(통째) — 넘긴 뒤 다시 열어 「넘어가기 되돌리기」를 못 쓸 때. 1차뿐이면 바로 이어서 매기러, 다음 차가 있으면 1차 채점 수정으로
  if ($("#unpassAll")) $("#unpassAll").onclick = async () => {
    const ps = d.items.filter((it) => it.mark && it.mark.result === "P");
    const v = await modal(`<h2>넘어감 ${ps.length}문항을 풀까요?</h2><p>${ps.slice(0, 15).map((it) => esc(nob(it))).join(", ")}${ps.length > 15 ? " …" : ""}을 다시 <b>안 매김</b>으로 돌려요 — 이어서 매기면 돼요.</p>
      <p class="sub small">잘못 풀었으면 알림이나 업무 기록의 「되돌리기」로 다시 넘어감이 돼요(그 뒤에 매기지 않았을 때).</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "넘어감 풀기", value: 1 }]);
    if (!v) return;
    try {
      const r = await api(`gradings/${g.id}/unpass`, { seqs: ps.map((it) => it.seq) });
      const up = r.unpass || {};
      undoToast(`넘어감 ${(up.seqs || []).length}문항을 풀었어요 — 다시 매길 문항이에요`, up.event ? [up.event] : []);
      if (R.length > 1) route();
      else location.hash = `#/tt/grade/${d.print.code}/${sid}${aseg}`;
    } catch (e) { toast(e.message, 6000); }
  };
  if ($("#delRound")) $("#delRound").onclick = async () => {
    const v = await modal(`<h2>${last.round}차 기록을 지울까요?</h2><p>${last.round}차에 매긴 ${last.summary.total - last.summary.none}문항의 기록이 지워지고, ${last.round - 1}차까지의 결과가 최종이 돼요.</p><p class="sub small">되돌릴 수 없어요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: `${last.round}차 지우기`, value: 1, cls: "warn" }]);
    if (!v) return;
    try { await api(`gradings/${g.id}/delete`, { scope: "last_round" }); toast(`${last.round}차 기록을 지웠어요`); route(); } catch (e) { toast(e.message); }
  };
  $("#delAll").onclick = async () => {
    const v = await modal(`<h2>${esc(d.student.name)}의 이 프린트 ${A.length > 1 ? `<b>${aNo}차 응시</b> ` : ""}채점 기록을 지울까요?</h2>
      <p>${R.length > 1 ? `1~${last.round}차 ` : ""}매긴 기록 전부${(d.scans || []).length ? `와 스캔본 ${d.scans.length}개` : ""}가 지워져요. 프린트와 출제 대상은 그대로 남아요.</p><p class="sub small">되돌릴 수 없어요. 활동 로그에는 지운 사실만 남아요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "채점 기록 지우기", value: 1, cls: "warn" }]);
    if (!v) return;
    try {
      await api(`gradings/${g.id}/delete`, { scope: "all" });
      toast(A.length > 1 ? `${aNo}차 응시 채점 기록을 지웠어요` : "채점 기록을 지웠어요");
      const to = A.length > 1 ? "#/tt/grade/" + d.print.code + "/" + sid + "/done" : "#/tt/students/" + sid;
      if (location.hash === to) route(); else location.hash = to;
    } catch (e) { toast(e.message); }
  };
};

/* 응시 차례 바꾸기 — 재응시로 생긴 응시들의 번호(1차 응시 · 2차 응시 …)를 고친다. 채점 기록 · 차 · 스캔본 · 넣은 달은 응시를 따라가고
   번호만 바뀐다. 가장 큰 번호가 「지금 응시」(목록 · 재응시 · 보고서). DB 함수 supabase/2026-12_tt_attempt_order.sql (2026-12-09) */
async function reorderAttempts(d, sid) {
  const A = (d.attempts || []).slice().sort((a, b) => (a.attempt || 1) - (b.attempt || 1));
  const byId = new Map(A.map((a) => [a.id, a]));
  let order = A.map((a) => a.id);
  const info = (a) => [a.marked && a.marked.first ? `채점 ${dayRange(a.marked.first, a.marked.last)}` : `시작 ${shortWhen(a.created_at)}`,
    a.marked ? `O ${a.marked.O} · X ${a.marked.X} · 매긴 문항 ${a.marked.n}` : ""].filter(Boolean).join(" · ");
  const v = await modal(`<h2>응시 차례 바꾸기</h2>
    <p class="small" style="margin:0 0 4px">${esc(d.student.name)} · <b>${esc(d.print.title)}</b> — ▲ ▼로 차례를 바꾼 뒤 저장해요. 맨 위가 <b>1차 응시</b>(처음 푼 것)예요.</p>
    <p class="sub small" style="margin:0 0 6px">번호만 바뀌고, 응시마다 매긴 기록 · 차 · 스캔본 · 넣은 달은 그대로 따라가요. 맨 아래(가장 큰 번호)가 지금 응시가 돼요.</p>
    <div class="attord" id="aoList"></div>`,
  [{ label: "그만두기", value: null, cls: "ghost" }, { label: "이 차례로 저장", value: "save" }], { cls: "ordmodal", onOpen: (box) => {
    const draw = () => {
      $("#aoList", box).innerHTML = order.map((id, i) => {
        const a = byId.get(id), moved = (a.attempt || 1) !== i + 1;
        return `<div class="ao${moved ? " moved" : ""}"><span class="no">${i + 1}차 응시</span>
          <span class="tx small">${moved ? `<b>지금 ${a.attempt || 1}차</b> · ` : ""}${esc(info(a))} ${statusTag(a.status)}${a.id === d.grading.id ? ` <span class="tag att">보고 있는 응시</span>` : ""}</span>
          <button type="button" class="btn ghost small" data-up="${i}"${i ? "" : " disabled"} aria-label="위로" title="위로(앞 응시로)">▲</button>
          <button type="button" class="btn ghost small" data-dn="${i}"${i < order.length - 1 ? "" : " disabled"} aria-label="아래로" title="아래로(뒤 응시로)">▼</button></div>`;
      }).join("");
      const swap = (i, j) => { const o = order.slice(); [o[i], o[j]] = [o[j], o[i]]; order = o; draw(); };
      $$("[data-up]", box).forEach((b) => (b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1)));
      $$("[data-dn]", box).forEach((b) => (b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1)));
    };
    draw();
  } });
  if (v !== "save") return;
  if (order.every((id, i) => (byId.get(id).attempt || 1) === i + 1)) return toast("바뀐 차례가 없어요");
  try { await api("gradings/attempts", { code: d.print.code, student_id: sid, order }); } catch (e) { return toast(e.message, 6000); }
  const no = order.indexOf(d.grading.id) + 1;
  toast(`응시 차례를 바꿨어요 — 보고 있던 응시는 이제 ${no}차 응시예요`);
  const to = "#/tt/grade/" + d.print.code + "/" + sid + (no < order.length ? "/a" + no : "") + "/done";
  if (location.hash === to) route(); else location.hash = to;
}

/* 채점 데이터 정리 (#/tt/gradedata) — 프린트 채점의 차마다 몇 월 데이터로 넣을지. 최신순 · 프린트(제목 · 코드) · 학생 이름으로 찾고
   여럿 골라 한 번에. 한 프린트여도 1차 풀이는 11월, 2차 고친 것은 12월일 수 있어 차마다 정한다. 보고서는 이 달로 채점 기록을 고른다 */
const whenLocal = (iso) => {
  const t = iso ? new Date(iso) : null;
  if (!t || isNaN(t)) return "";
  return `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
};
async function viewGradeData() {
  const st = { q: store.get("gdQ", "") || "", unset: !!store.get("gdUnset", false), rows: [], total: 0, ok: true, sel: new Set(), last: -1 };
  view.innerHTML = `<h1>채점 데이터 정리</h1>
    <div class="card"><p class="sub" style="margin-top:0">프린트 채점을 <b>차마다</b> 몇 월 데이터로 넣을지 정해요. 한 프린트여도 1차 풀이는 11월, 2차 고친 것은 12월일 수 있어요.
      보고서는 이 달로 채점 기록을 고르고, 안 정한 것은 채점한 날로 봐요. 채점 완료 때마다 묻는 것도 여기서 한 번에 고칠 수 있어요.</p>
      <form class="row" id="gdForm" autocomplete="off"><input class="tin" id="gdQ" placeholder="프린트 제목 · 코드 · 학생 이름" value="${esc(st.q)}" style="min-width:240px">
        <button class="btn">찾기</button><label class="small"><input type="checkbox" id="gdUnset"${st.unset ? " checked" : ""}> 안 정한 것만</label></form>
      <div id="gdNote"></div></div>
    <div class="card"><div class="row gdbar" id="gdBar"></div><div id="gdList" style="margin-top:8px"><span class="busy"></span>불러오는 중…</div></div>`;
  const drawBar = () => {
    const n = st.sel.size, dis = !n || !st.ok ? " disabled" : "";
    $("#gdBar").innerHTML = `<span>고른 <b>${n}</b>개를</span>
      ${monthChoices(today).map((m) => `<button type="button" class="btn small" data-gm="${m}"${dis}>${esc(ymText(m, today))} 데이터로</button>`).join("")}
      <input type="month" class="tin" id="gdMonth" value="${ymOf(today)}" style="min-width:0;width:160px"${!st.ok ? " disabled" : ""}><button type="button" class="btn ghost small" id="gdApply"${dis}>이 달로</button>
      <button type="button" class="btn ghost small" id="gdClear"${dis}>정한 달 지우기</button>
      ${n ? `<button type="button" class="btn ghost small" id="gdNone">고른 것 풀기</button>` : ""}`;
    $$("[data-gm]", $("#gdBar")).forEach((b) => (b.onclick = () => apply(b.dataset.gm)));
    $("#gdApply").onclick = () => { const v = $("#gdMonth").value; if (!validYm(v)) return toast("달을 골라 주세요"); apply(v); };
    $("#gdClear").onclick = () => apply("");
    if ($("#gdNone")) $("#gdNone").onclick = () => { st.sel.clear(); drawList(); };
  };
  const rowHtml = (r, i) => `<tr class="click ${st.sel.has(r.key) ? "sel" : ""}" data-k="${esc(r.key)}" data-i="${i}">
      <td><input type="checkbox" data-k="${esc(r.key)}" ${st.sel.has(r.key) ? "checked" : ""} aria-label="고르기"></td>
      <td class="sub small nowrap">${whenLocal(r.at)}</td><td class="nowrap"><b>${esc(r.student.name)}</b></td>
      <td><a href="#/tt/grade/${r.code}/${r.student.id}${attOf(r)}/done" title="채점 결과 보기">${esc(r.title)}</a> <span class="code sub small">${esc(r.code_fmt)}</span> ${attTag(r.attempt, r.n_attempts)}</td>
      <td class="nowrap">${r.round}차${r.kind === "retry" ? ` <span class="sub small">다시 풀기</span>` : ""}</td>
      <td class="sub small nowrap">${r.first ? dayRange(r.first, r.last) : "-"}</td><td>${sumText(r.summary)}</td>
      <td class="nowrap">${r.month ? `<span class="tag mo">${esc(ymText(r.month, today))}</span>` : `<span class="muted small">안 정함</span>${r.guess ? ` <span class="sub small">(채점 ${esc(ymText(r.guess, today))})</span>` : ""}`}</td></tr>`;
  const drawList = () => {
    const box = $("#gdList");
    const all = st.rows.length > 0 && st.rows.every((r) => st.sel.has(r.key));
    box.innerHTML = st.rows.length ? `<table class="t gd"><tr><th><input type="checkbox" id="gdAll" ${all ? "checked" : ""} title="불러온 것 모두 고르기"></th><th>마지막</th><th>학생</th><th>프린트</th><th>차</th><th>채점한 날</th><th>결과</th><th>넣은 달</th></tr>
      ${st.rows.map(rowHtml).join("")}</table>
      <div class="row" style="margin-top:8px"><span class="sub small">${st.rows.length} / ${st.total}개 · 최신순 · Shift를 누른 채 고르면 사이를 한 번에</span>
        ${st.rows.length < st.total ? `<button type="button" class="btn ghost small" id="gdMore">더 보기</button>` : ""}</div>`
      : `<div class="empty">${st.q || st.unset ? "찾는 채점 데이터가 없어요" : "아직 채점 기록이 없어요"}</div>`;
    const pick = (k, on) => { if (on) st.sel.add(k); else st.sel.delete(k); };
    $$("tr[data-k]", box).forEach((tr) => (tr.onclick = (e) => {
      if (e.target.closest("a")) return;
      const k = tr.dataset.k, i = +tr.dataset.i, cb = $("input[type=checkbox]", tr);
      const on = e.target === cb ? cb.checked : !st.sel.has(k);
      if (e.shiftKey && st.last >= 0) { const [a, b] = [Math.min(st.last, i), Math.max(st.last, i)]; for (let j = a; j <= b; j++) pick(st.rows[j].key, on); }
      else pick(k, on);
      st.last = i;
      drawList();
    }));
    if ($("#gdAll")) $("#gdAll").onchange = (e) => { for (const r of st.rows) pick(r.key, e.target.checked); drawList(); };
    if ($("#gdMore")) $("#gdMore").onclick = () => load(st.rows.length);
    drawBar();
  };
  const load = async (offset = 0, keep = 0) => {
    const qs = new URLSearchParams({ q: st.q, unset: st.unset ? "1" : "", offset: String(offset), limit: String(Math.max(100, keep)) });
    let r;
    try { r = await api("gradedata?" + qs.toString()); } catch (e) { $("#gdList").innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    st.ok = r.ok; st.total = r.total;
    st.rows = offset ? st.rows.concat(r.rows) : r.rows;
    const have = new Set(st.rows.map((x) => x.key));
    for (const k of [...st.sel]) if (!have.has(k)) st.sel.delete(k);
    $("#gdNote").innerHTML = r.ok ? "" : `<p class="small" style="color:var(--warn);margin:8px 0 0">「몇 월 데이터」 표가 DB에 아직 없어 보기만 돼요 — supabase/2026-12_tt_round_months.sql 을 넣으면 정할 수 있어요.</p>`;
    drawList();
  };
  const apply = async (month) => {
    if (!st.sel.size) return toast("채점 데이터를 골라 주세요");
    const keys = [...st.sel];
    if (!month) {
      const v = await modal(`<h2>고른 ${keys.length}개의 정한 달을 지울까요?</h2><p class="sub small">지우면 보고서는 채점한 날로 봐요. 업무 기록에서 되돌릴 수 있어요.</p>`,
        [{ label: "그만두기", value: null, cls: "ghost" }, { label: "정한 달 지우기", value: 1, cls: "warn" }]);
      if (!v) return;
    }
    try {
      const r = await api("gradedata", { keys, month });
      undoToast(!r.n ? "바뀐 것이 없어요(이미 그 달이에요)" : month ? `${r.n}개를 ${ymText(month, today)} 데이터로 넣었어요` : `${r.n}개의 정한 달을 지웠어요`, r.events || []);
      st.sel.clear(); st.last = -1;
      await load(0, st.rows.length);
    } catch (e) { toast(e.message, 5000); }
  };
  $("#gdForm").onsubmit = (e) => { e.preventDefault(); st.q = $("#gdQ").value.trim(); store.set("gdQ", st.q); st.sel.clear(); st.last = -1; load(0); };
  $("#gdUnset").onchange = (e) => { st.unset = e.target.checked; store.set("gdUnset", st.unset); st.sel.clear(); st.last = -1; load(0); };
  await load(0);
}

/* ───────────────────────── 3. 수업 기록 */
async function viewClass() {
  const [students, settings] = await Promise.all([api("students"), api("settings")]);
  today = settings.today || today;
  // 오늘 이미 불러온 명단이 있으면 그대로, 없으면 오늘 프린트를 받은 학생으로 채워 둠
  const saved = store.get("classNames", null);
  const names0 = saved && saved.date === today ? saved.names : students.filter((s) => day(s.last_issued) === today).map((s) => s.name);
  const st = { date: today, days: store.get("classDays", 7), names: names0 };
  view.innerHTML = `<h1>수업 기록</h1>
    <div class="card"><div class="opt">
      <label class="k">날짜</label><div class="row"><input type="date" class="tin" id="cDate" value="${st.date}"><span class="sub small">최근</span><input type="number" class="tin" id="cDays" min="1" max="120" value="${st.days}" style="min-width:0;width:80px"><span class="sub small">일 동안 출제한 프린트를 같이 보여줘요</span></div>
      <label class="k">오늘 학생</label><div id="cNames"></div>
    </div><div class="row" style="margin-top:12px"><button class="btn big" id="cGo">불러오기</button><a class="btn ghost" href="#/tt/books/day" title="학생들이 교재를 몇 쪽까지 풀었는지 한 번에 적어요">교재 진도 적기</a></div></div>
    <div id="cOut"></div>`;
  const chips = nameChips($("#cNames"), students, st.names);
  const load = async () => {
    const names = chips.get();
    if (!names.length) return toast("학생 이름을 넣어 주세요");
    st.date = $("#cDate").value || today; st.days = Math.max(1, +$("#cDays").value || 7);
    store.set("classNames", { date: today, names }); store.set("classDays", st.days);
    const r = await api("students", { names });
    const data = await api(`class?date=${st.date}&days=${st.days}&students=${r.ids.join(",")}`);
    $("#cOut").innerHTML = data.map((s) => classCard(s, st)).join("") || `<div class="empty">학생이 없어요</div>`;
    data.forEach((s) => bindClassCard(s, st));
  };
  $("#cGo").onclick = () => load().catch((e) => toast(e.message));
  if (saved && saved.date === today && st.names.length) load().catch(() => {});
}

const KIND = {
  used: ["오늘 수업에 쓴 프린트", "오늘 출제한 것 중 수업에 쓴 것"],
  graded: ["채점한 프린트", "최근 출제한 것 중 채점한 것"],
  reviewed: ["오답 풀이한 프린트", "채점한 것 중 오답 풀이까지 한 것"],
  homework: ["숙제로 낸 프린트", "출제·채점한 것 중 숙제로 낸 것"],
};
function classLists(s, checkedGraded) {
  const appGraded = new Set(s.recent.filter((p) => p.grading && p.summary && p.summary.O + p.summary.X > 0).map((p) => p.id));
  const gradedSet = checkedGraded || new Set(s.saved.graded ? s.records.graded : [...appGraded]);
  return {
    used: s.today,
    graded: s.recent,
    reviewed: s.recent.filter((p) => gradedSet.has(p.id)),
    homework: s.recent,
    appGraded,
  };
}
function classCard(s, st) {
  const L = classLists(s);
  const pre = (k) => new Set(s.saved[k] ? s.records[k] : k === "graded" ? [...L.appGraded] : []);
  const li = (k, p) => `<label><input type="checkbox" data-k="${k}" value="${p.id}" ${pre(k).has(p.id) ? "checked" : ""}>
    <span><b>${esc(p.title)}</b> <span class="code small sub">${esc(p.code_fmt)}</span>${k !== "used" && p.issued !== st.date ? ` <span class="small muted">${p.issued.slice(5).replace("-", "/")}</span>` : ""}
    ${k === "graded" && p.summary ? ` <span class="small">${sumText(p.summary)}${scoreTag(p)}</span>` : ""}${k === "graded" && L.appGraded.has(p.id) && !s.saved.graded ? ` <span class="tag open">앱 채점</span>` : ""}</span></label>`;
  return `<div class="card" id="cc${s.student.id}"><div class="row" style="justify-content:space-between"><h2 style="margin:0"><a href="#/tt/students/${s.student.id}" style="color:inherit">${esc(s.student.name)}</a></h2>
    <div class="row"><span class="sub small">오늘 출제 ${s.today.length} · 최근 ${st.days}일 ${s.recent.length}</span><button class="btn small" data-all>4단계 모두 확인</button></div></div>
    <div class="steps" style="margin-top:10px">${Object.keys(KIND).map((k, i) => `<div class="step" data-step="${k}">
      <h3><span class="no">${i + 1}</span>${KIND[k][0]}</h3><div class="small muted">${KIND[k][1]}</div>
      <div class="list">${L[k].length ? L[k].map((p) => li(k, p)).join("") : `<div class="empty">${k === "used" ? "오늘 이 학생 앞으로 출제한 프린트가 없어요" : k === "reviewed" ? "2단계에서 채점한 프린트를 먼저 체크해 주세요" : "최근 출제한 프린트가 없어요"}</div>`}</div>
      <div class="row" style="justify-content:space-between;margin-top:auto"><span class="saved">${s.saved[k] ? "✓ 기록됨" : ""}</span><button class="btn small" data-save="${k}">확인</button></div></div>`).join("")}</div></div>`;
}
function bindClassCard(s, st) {
  const card = $("#cc" + s.student.id);
  const checked = (k) => $$(`input[data-k="${k}"]:checked`, card).map((x) => +x.value);
  const save = async (k) => {
    await api("class", { date: st.date, student_id: s.student.id, kind: k, print_ids: checked(k) });
    s.saved[k] = true; s.records[k] = checked(k);
    $(`[data-step="${k}"] .saved`, card).textContent = "✓ 기록됨 " + new Date().toTimeString().slice(0, 5);
  };
  // 2단계 체크가 바뀌면 3단계 후보를 다시 그림 (이미 체크한 것은 유지)
  const redrawReviewed = () => {
    const keep = new Set(checked("reviewed").concat(s.saved.reviewed ? s.records.reviewed : []));
    const g = new Set(checked("graded"));
    const list = s.recent.filter((p) => g.has(p.id));
    $(`[data-step="reviewed"] .list`, card).innerHTML = list.length ? list.map((p) => `<label><input type="checkbox" data-k="reviewed" value="${p.id}" ${keep.has(p.id) ? "checked" : ""}>
      <span><b>${esc(p.title)}</b> <span class="code small sub">${esc(p.code_fmt)}</span>${p.summary ? ` <span class="small">${sumText(p.summary)}${scoreTag(p)}</span>` : ""}</span></label>`).join("") : `<div class="empty">2단계에서 채점한 프린트를 먼저 체크해 주세요</div>`;
  };
  $$(`input[data-k="graded"]`, card).forEach((x) => (x.onchange = redrawReviewed));
  $$("[data-save]", card).forEach((b) => (b.onclick = () => save(b.dataset.save).then(() => toast(`${s.student.name} · ${KIND[b.dataset.save][0]} 기록했어요`)).catch((e) => toast(e.message))));
  $("[data-all]", card).onclick = async () => {
    try { for (const k of Object.keys(KIND)) await save(k); toast(`${s.student.name} · 오늘 수업 기록 완료`); } catch (e) { toast(e.message); }
  };
}

/* ───────────────────────── 4. 학생 */
async function viewStudents(id, arg) {
  if (id === "month") return monthView(arg);
  if (id) return studentDetail(+id);
  const list = await api("students");
  const curM = monthStart(todayStr());
  const need = list.filter((s) => s.month && s.month.flag);
  view.innerHTML = `<h1>학생</h1>
    ${list.length && list.every((s) => s.month === null) ? monthWarn : ""}
    <div class="card"><div class="row"><a class="btn big" href="#/tt/students/month">${monthLabel(curM)} 재원 · 원비</a>
      <span class="small">${need.length ? `<b class="warn-t">${monthLabel(curM)} 재원을 아직 안 적은 학생 ${need.length}명</b> <span class="sub">(노랑 · 빨강)</span>` : `${monthLabel(curM)} 재원을 다 적었어요`}</span></div></div>
    <div class="card"><div class="row"><input class="tin" id="sQ" placeholder="이름으로 찾기 — 한 명만 남으면 Enter로 열기" value="${esc(stuQ)}" autocomplete="off" style="flex:1;font-size:17px">
        <span class="sub small" id="sQn"></span><button class="btn ghost" id="sAddT">학생 추가</button></div>
      <div class="row" id="sAddBox" hidden style="margin-top:10px"><textarea class="tin" id="sNew" placeholder="이름을 쭉 적어 주세요 (줄바꿈·쉼표로 구분)" style="min-height:44px;flex:1"></textarea>
        <label class="small" title="적은 학생 모두에게 — 이미 있는 학생은 학년이 비어 있을 때만">학년 ${gradeSel("sNewGrade", "")}</label><button class="btn" id="sAdd">추가</button></div></div>
    ${gradeFillCard(list)}
    <div class="card" id="sList"></div>`;
  const shown = () => (stuQ.trim() ? findStudents(list, stuQ) : list);
  const openAdd = (pre) => { $("#sAddBox").hidden = false; if (pre != null) $("#sNew").value = pre; $("#sNew").focus(); };
  const drawList = () => {
    const rows = shown(), q = stuQ.trim();
    $("#sQn").textContent = q ? `${rows.length}명` : `${list.length}명`;
    $("#sList").innerHTML = rows.length ? `<table class="t"><tr><th>이름</th><th>학년</th><th>${monthLabel(curM)}</th><th>받은 프린트</th><th>마지막 출제</th><th>메모</th><th></th></tr>
      ${rows.map((s) => `<tr class="click${s.month && s.month.flag ? " mflag-" + s.month.flag : ""}" data-href="#/tt/students/${s.id}" style="${s.active ? "" : "opacity:.5"}"><td><b>${esc(s.name)}</b></td><td>${esc(s.grade)}</td><td>${monthTag(s.month, curM)}</td><td>${s.n_prints}${s.n_books ? ` <span class="small muted">· 교재 ${s.n_books}</span>` : ""}</td>
        <td class="sub small">${shortWhen(s.last_issued)}</td><td class="sub small">${esc(s.memo)}</td><td>${s.active ? "" : `<span class="tag">쉬는 중</span>`}</td></tr>`).join("")}</table>`
      : list.length ? `<div class="empty">「${esc(q)}」 학생이 없어요 <button class="btn ghost small" id="sAddQ">「${esc(q)}」 학생으로 추가</button></div>` : `<div class="empty">아직 학생이 없어요</div>`;
    bindRows($("#sList"));
    if ($("#sAddQ")) $("#sAddQ").onclick = () => openAdd(q);
  };
  $("#sAddT").onclick = () => ($("#sAddBox").hidden ? openAdd(null) : ($("#sAddBox").hidden = true));
  $("#sQ").oninput = (e) => { stuQ = e.target.value; drawList(); };
  $("#sQ").onkeydown = (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const rows = shown();
    if (rows.length === 1) { focusAdd = true; location.hash = "#/tt/students/" + rows[0].id; }
    else if (stuQ.trim()) toast(rows.length ? `${rows.length}명이에요 — 더 적거나 눌러서 고르세요` : "찾는 학생이 없어요");
  };
  drawList();
  if (list.length) { const q = $("#sQ"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } else openAdd(null);
  $("#sAdd").onclick = async () => {
    const names = splitNames($("#sNew").value);
    if (!names.length) return;
    const grade = $("#sNewGrade").value;
    await api("students", { names, grade });
    toast(`${names.length}명 넣었어요${grade ? ` (${grade})` : ""}`);
    route();
  };
  bindGradeFill(list);
}

// 학년이 빈 학생 한 번에 채우기 — 학년을 알아야 원비표 · 보고서(같은 이름 단원이 두 학기에 있을 때 가까운 쪽 고르기)가 맞게 돈다
const noGrade = (list) => list.filter((s) => !String(s.grade || "").trim()).sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, "ko"));
function gradeFillCard(list) {
  const rows = noGrade(list);
  if (!rows.length) return "";
  return `<div class="card gfill" id="gFill"><div class="row"><b>학년이 비어 있는 학생 ${rows.length}명</b>
      <span class="sub small">학년을 알아야 원비표와 보고서(학년 · 학기 찾기)가 맞게 돌아가요</span>
      <button class="btn ghost small" id="gFillGo" type="button">한 번에 채우기</button></div>
    <div id="gFillBox" hidden style="margin-top:10px"><table class="t"><tr><th>이름</th><th>학년</th></tr>
      ${rows.map((s) => `<tr${s.active ? "" : ` style="opacity:.55"`}><td><b>${esc(s.name)}</b>${s.active ? "" : ` <span class="tag">쉬는 중</span>`}</td><td>${gradeSel(null, "", `data-gsid="${s.id}"`)}</td></tr>`).join("")}</table>
      <div class="row" style="margin-top:8px"><button class="btn" id="gFillSave" type="button">고른 학년 저장</button><span class="sub small">고른 학생만 저장해요 · 「학년 모름」은 그대로 비워 둬요</span></div></div></div>`;
}
function bindGradeFill(list) {
  if (!$("#gFill")) return;
  $("#gFillGo").onclick = () => { const b = $("#gFillBox"); b.hidden = !b.hidden; if (!b.hidden) { const f = $("select", b); if (f) f.focus(); } };
  $("#gFillSave").onclick = async () => {
    const picks = $$("#gFillBox select[data-gsid]").map((x) => ({ id: +x.dataset.gsid, grade: x.value })).filter((x) => x.grade);
    if (!picks.length) return toast("학년을 고른 학생이 없어요");
    const btn = $("#gFillSave");
    btn.disabled = true;
    const done = [];
    try { for (const x of picks) { await api("students/" + x.id, { grade: x.grade }); done.push(x); } }
    catch (e) { toast(e.message, 4000); }
    const nm = (id) => (list.find((s) => s.id === id) || {}).name || "";
    if (done.length) toast(`${done.length}명 학년을 적었어요 — ${done.slice(0, 4).map((x) => `${nm(x.id)} ${x.grade}`).join(" · ")}${done.length > 4 ? " …" : ""}`, 5000,
      { label: "되돌리기", fn: async () => { for (const x of done) await api("students/" + x.id, { grade: "" }); toast("학년을 다시 비웠어요"); route(); } });
    route();
  };
}

/* 학생 화면 맨 위 「프린트 내기 · 채점」 — 코드(보관함 · 지운 프린트도) · 고르기 · PDF 등록 · 매쓰플랫 변환으로 이 학생에게 내고,
   아직 채점하지 않은 프린트를 바로 연다 (프린트함에 들렀다 학생을 고를 필요 없이) */
const HOW_KO = { assigned: "출제했어요", registered: "보관함에서 등록하고 출제했어요", restored: "지운 프린트를 되살려 출제했어요", already: "이미 낸 프린트예요", book: "교재를 붙였어요" };
const gradeHref = (code, sid, g) => `#/tt/grade/${code}/${sid}${g && g.status === "done" ? "/done" : ""}`;
const gradeWord = (g) => (!g ? "채점" : g.status === "done" ? "채점 보기" : "이어서 채점");
function addPrintCard(s, prints, just) {
  const jp = just && !just.book ? prints.find((p) => p.code === just.code) : null;
  const todo = prints.filter((p) => (!p.grading || p.grading.status !== "done") && (!just || p.code !== just.code));
  const MAX = 6;
  return `<div class="card addp"><div class="row" style="justify-content:space-between"><h2 style="margin:0">프린트 내기 · 채점</h2>
      <span class="sub small">코드를 넣으면 프린트함에 넣고(보관함 · 지운 프린트도) ${esc(s.name)}에게 바로 출제해요</span></div>
    <form class="row" id="apForm" autocomplete="off" style="margin-top:10px">
      <input class="tin codein" id="apCode" placeholder="프린트 코드 (예: 7KQ-3MP)" maxlength="9" style="font-size:18px;font-weight:800;letter-spacing:2px;width:230px;text-transform:uppercase">
      <button class="btn">출제</button><button type="button" class="btn ghost" id="apPick">프린트함 · 보관함에서 고르기</button>
      <a class="btn ghost" href="#/tt/register/for/${s.id}" title="Claude와 만든 프린트 · 앱에서 출력한 문제 PDF를 올려 등록하고 ${esc(s.name)}에게 출제">PDF 올려 등록</a>
      <a class="btn ghost" href="#/tt/convert/for/${s.id}" title="매쓰플랫 PDF를 시험지로 바꾸고 ${esc(s.name)}에게 출제">매쓰플랫 변환</a></form>
    <div id="apOut">${!just ? "" : just.book
      ? `<div class="apdone"><span class="tag done">${esc(HOW_KO[just.how] || HOW_KO.book)}</span> <b>${esc(just.title)}</b><a class="btn small ghost" style="margin-left:auto" href="#/tt/books/${just.code}">교재 화면</a></div>`
      : `<div class="apdone"><span class="tag ${just.how === "already" ? "pause" : "done"}">${esc(HOW_KO[just.how] || HOW_KO.assigned)}</span> <span class="code">${esc(fmtCode(just.code))}</span> <b>${esc(just.title)}</b>
        ${jp && jp.grading ? statusTag(jp.grading.status) : ""}<span class="row" style="gap:6px;margin-left:auto"><button class="btn small ghost" data-pout="${just.code}" title="${esc(s.name)} 이름을 넣은 시험지">이름 넣어 출력</button>
        ${just.how === "already" && jp && jp.grading
          ? `${jp.grading.status === "done" ? `<a class="btn small ghost" href="${gradeHref(just.code, s.id, jp.grading)}">채점 보기</a>` : ""}<a class="btn small" href="#/tt/grade/${just.code}/${s.id}/new" title="이미 채점한 기록이 있어요 — 재응시인지 다음 차 채점인지 골라요">또 채점</a>`
          : `<a class="btn small" href="${gradeHref(just.code, s.id, jp && jp.grading)}">${gradeWord(jp && jp.grading)}</a>`}</span></div>`}</div>
    ${todo.length ? `<div class="sub small" style="margin:12px 0 4px">아직 채점을 끝내지 않은 프린트 ${todo.length}</div><table class="t aptodo">
      ${todo.slice(0, MAX).map((p) => `<tr><td class="code">${esc(p.code_fmt)}</td><td><b>${prtLink(p.code, p.title)}</b> <span class="sub small">${shortWhen(p.issued_at)} 냄</span></td>
        <td>${p.grading ? statusTag(p.grading.status) : `<span class="muted small">채점 전</span>`}</td>
        <td><span class="row" style="gap:4px;justify-content:flex-end;flex-wrap:nowrap"><button class="btn small ghost" data-pout="${p.code}" title="${esc(s.name)} 이름을 넣은 시험지">출력</button>
          <a class="btn small" href="${gradeHref(p.code, s.id, p.grading)}">${gradeWord(p.grading)}</a></span></td></tr>`).join("")}</table>
      ${todo.length > MAX ? `<div class="sub small" style="margin-top:4px">${todo.length - MAX}개 더 — 아래 「받은 프린트」에 있어요</div>` : ""}` : ""}</div>`;
}
function bindAddPrint(s, here) {
  const inp = $("#apCode"), out = $("#apOut");
  if (!inp) return;
  codeInput(inp);
  const stillHere = () => location.hash === here && inp.isConnected;
  const lock = (on) => $$("#apForm button").forEach((b) => (b.disabled = on));
  const add = async (code, restore = false) => {
    const c = normCode(code);
    if (c.length !== 6) { toast("코드 6글자를 넣어 주세요 (예: 7KQ-3MP)"); inp.focus(); return; }
    lock(true);
    out.innerHTML = `<div class="apbusy"><span class="busy"></span><span class="code">${esc(fmtCode(c))}</span> 넣는 중… <span class="sub small">보관함 프린트면 문항을 나누느라 몇 초 걸려요</span></div>`;
    let r;
    try { r = await api(`students/${s.id}/prints`, { code: c, restore }); }
    catch (e) {
      if (!stillHere()) return toast(e.message, 5000);
      lock(false);
      out.innerHTML = `<div class="aperr"><b>넣지 못했어요</b> · ${esc(e.message)}${/없는 코드/.test(e.message) ? `<a class="btn ghost small" style="margin-left:auto" href="#/tt/register/for/${s.id}">PDF 올려 등록</a>` : ""}</div>`;
      inp.focus(); inp.select();
      return;
    }
    if (!stillHere()) { if (r.ok) toast(`${s.name} · ${r.book ? r.title : r.print.title}: ${HOW_KO[r.how] || HOW_KO.assigned}`, 4000); return; }
    lock(false);
    if (r.deleted) {
      out.innerHTML = `<div class="aperr"><b>프린트함에서 지운 프린트예요</b> · <span class="code">${esc(r.code_fmt)}</span> ${esc(r.title)}<button class="btn small" id="apRestore" style="margin-left:auto">되살려서 출제</button></div>`;
      $("#apRestore").onclick = () => add(c, true);
      return;
    }
    if (r.draft) {        // 문항 자리를 다 못 찾은 보관함 프린트 — 등록 확인 화면에서 (이 학생을 대상으로 넣어 둠)
      pendingDraft = { code: r.code, sid: s.id, d: r.draft };
      location.hash = `#/tt/register/lib/${r.code}/${s.id}`;
      return;
    }
    lastAdded = { sid: s.id, code: r.book ? r.code : r.print.code, title: r.book ? r.title : r.print.title, how: r.how, book: !!r.book };
    focusAdd = true;
    route();
  };
  $("#apForm").onsubmit = (e) => { e.preventDefault(); add(inp.value); };
  $("#apPick").onclick = async () => { const code = await pickPrint(s); if (code) add(code); };
  if (focusAdd) { focusAdd = false; inp.focus(); }
}
// 프린트함 · 보관함에서 고르기 (제목 · 코드로 찾기) → 고른 코드
function pickPrint(s) {
  return modal(`<h2>${esc(s.name)}에게 낼 프린트 고르기</h2>
    <div class="row"><input class="tin" id="ppQ" placeholder="제목 · 코드로 찾기" autocomplete="off" style="flex:1"><span class="sub small" id="ppN"></span></div>
    <div id="ppList" style="min-height:120px"><div class="sub small" style="margin-top:10px"><span class="busy"></span>불러오는 중…</div></div>`,
  [{ label: "닫기", value: null, cls: "ghost" }], { cls: "ppick", onOpen: (box, done) => {
    let seq = 0, t = 0;
    const row = (x) => `<tr><td class="code">${esc(x.code_fmt)}</td><td><b>${esc(x.title)}</b>${x.sub ? `<div class="small muted">${esc(x.sub)}</div>` : ""}${x.for.length ? `<div class="small muted">만들 때 대상: ${x.for.map(esc).join(", ")}</div>` : ""}</td>
      <td class="small nowrap">${x.n_items ? x.n_items + "문항" : ""}</td><td class="sub small nowrap">${esc(x.made)}</td>
      <td>${x.mine ? `<span class="tag done" title="${esc(s.name)}에게 이미 낸 프린트">냄</span>` : `<button class="btn small nowrap" data-pp="${x.code}">${x.shelf === "library" ? "등록 · 출제" : "출제"}</button>`}</td></tr>`;
    const load = async () => {
      const my = ++seq, q = $("#ppQ", box).value.trim();
      let list;
      try { list = await B.api(`students/${s.id}/prints` + (q ? "?q=" + encodeURIComponent(q) : "")); }
      catch (e) { if (my === seq && box.isConnected) $("#ppList", box).innerHTML = `<div class="sub" style="margin-top:10px">${esc(e.message)}</div>`; return; }
      if (my !== seq || !$("#ppList", box)) return;
      const act = list.filter((x) => x.shelf === "active"), lib = list.filter((x) => x.shelf === "library");
      $("#ppN", box).textContent = `프린트함 ${act.length} · 보관함 ${lib.length}${q ? "" : " · 최근 것"}`;
      $("#ppList", box).innerHTML = ((act.length ? `<div class="pph">프린트함</div><table class="t">${act.map(row).join("")}</table>` : "")
        + (lib.length ? `<div class="pph">보관함 <span class="sub small">아직 등록하지 않은 것 — 고르면 등록하고 출제해요</span></div><table class="t">${lib.map(row).join("")}</table>` : ""))
        || `<div class="empty" style="margin-top:10px">찾는 프린트가 없어요</div>`;
      $$("[data-pp]", box).forEach((b) => (b.onclick = () => done(b.dataset.pp)));
    };
    $("#ppQ", box).oninput = () => { clearTimeout(t); t = setTimeout(load, 250); };
    $("#ppQ", box).onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); clearTimeout(t); load(); } };
    $("#ppQ", box).focus();
    load();
  } });
}

// 학생 화면 「학부모 보고서」 — 그 학생의 보고서(등록 · 임시 저장) · 새 보고서 · 등록본 열기
async function drawStudentReports(s) {
  const box = $("#rpList");
  if (!box) return;
  let reps;
  try { reps = await R.reportList(s.id); } catch (e) { box.innerHTML = `<span class="small warn-t">${esc(e.message)}</span>`; return; }
  if (!$("#rpList")) return;                     // 그새 다른 화면으로
  if (reps === null) { box.innerHTML = `<span class="small" style="color:var(--warn)">${esc(R.REPORT_SQL)}</span>`; return; }
  box.innerHTML = reps.length ? `<table class="t"><tr><th>보고서</th><th>기간</th><th>상태</th><th></th></tr>
    ${reps.map((r) => `<tr class="click" data-href="#/tt/report/r/${r.id}"><td><b>${esc(r.title || "보고서")}</b></td><td class="sub small nowrap">${md(r.period_start)} ~ ${md(r.period_end)}</td>
      <td>${r.status === "done" ? `<span class="tag done">등록</span>${r.options && r.options.changed ? ` <span class="small sub">등록 뒤 고친 것 있음</span>` : ""}` : `<span class="tag">임시 저장</span>`}
        <div class="sub small">${r.status === "done" && r.done_at ? `등록 ${shortWhen(r.done_at)}` : `고친 때 ${shortWhen(r.updated_at)}`}</div></td>
      <td class="row" style="gap:4px;flex-wrap:nowrap">${r.status === "done" && r.options && r.options.snapshot ? `<button class="btn ghost small" data-snap="${esc(r.options.snapshot)}" type="button">등록본 열기</button>` : ""}
        <a class="btn ghost small" href="#/tt/report/r/${r.id}">${r.status === "done" ? "고치기" : "이어서"}</a></td></tr>`).join("")}</table>`
    : `<div class="empty">아직 없어요 — 「새 보고서」로 만들어요</div>`;
  bindRows(box);
  $$("[data-snap]", box).forEach((b) => (b.onclick = async (ev) => {
    ev.stopPropagation();
    const w = window.open("", "_blank");             // 창을 먼저 열어 둠(받는 동안 막히지 않게)
    try { const u = await R.snapshotOpen(b.dataset.snap); if (w) w.location.href = u; else window.open(u, "_blank"); }
    catch (e) { if (w) w.close(); toast(e.message, 5000); }
  }));
}

/* ── 채점 요청 (#/tt/requests) — 학생이 학생앱에서 찍어 보낸 프린트. 서버가 읽어 이미 매겼고, 「선생님 확인」 문항만 채점 화면에서 매긴다 ── */
const REQ_RES = { O: ["O", "o"], X: ["X", "x"], U: ["안 풂", "u"], "?": ["확인", "warn"] };
// 보관함(등록 전) 프린트로 들어온 요청 — 강사도구를 열면 저절로 등록 · 넣기(2분에 한 번까지, 뒤에서)
let autoLibAt = 0;
const autoLibTold = new Set();                // 확인이 필요한 프린트는 한 번만 알림
async function autoLibrary() {
  if (Date.now() - autoLibAt < 120000) return;
  autoLibAt = Date.now();
  try {
    const r = await B.requestsAutoLibrary();
    if (!r) return;
    r.left = r.left.filter((x) => !autoLibTold.has(x.code));
    r.left.forEach((x) => autoLibTold.add(x.code));
    if (!r.registered.length && !r.assigned && !r.left.length) return;
    const msg = [r.registered.length ? `보관함 프린트 ${r.registered.length}개 저절로 등록` : "", r.assigned ? `채점 요청 ${r.assigned}건 넣음` : "",
      r.left.length ? `확인이 필요한 프린트 ${r.left.length}개(${r.left.map((x) => fmtCode(x.code)).join(" · ")}) — 보관함에서 등록` : ""].filter(Boolean).join(" · ");
    toast(`📮 ${msg}`, 6000);
    if (location.hash.startsWith("#/tt/requests") && (r.registered.length || r.assigned)) viewRequests().catch(() => {});
  } catch (e) { console.warn("보관함 자동 등록", e); }
}
setInterval(() => { if (document.visibilityState === "visible") refreshReqTab(); }, 120000);
async function refreshReqTab() {
  const a = $("#tt-reqTab");
  if (!a) return;
  autoLibrary().then(() => B.requestsUnseen().catch(() => 0)).then((n) => { if (typeof n === "number") { a.textContent = n ? `채점 요청 ${n}` : "채점 요청"; a.classList.toggle("tt-inbox", !!n); } });
  const n = await B.requestsUnseen().catch(() => 0);
  a.textContent = n ? `채점 요청 ${n}` : "채점 요청";
  a.classList.toggle("tt-inbox", !!n);
}
// 「📮 채점 요청」 표시 — 채점 화면 · 결과 화면 · 학생 화면(이 채점이 학생앱 채점 요청으로 들어왔는지)
const reqTag = (rq) => (!rq || !rq.length ? "" : `<span class="tag req" title="학생이 학생앱 「선생님께 채점 요청」으로 찍어 보낸 것을 서버가 읽어 매긴 기록 — ${rq.map((x) => `${x.round}차 ${x.auto.length}문항 자동${x.check.length ? ` · 확인 ${x.check.length}` : ""}${x.at ? ` (${shortWhen(x.at)})` : ""}`).join(" / ")}">📮 채점 요청 ${[...new Set(rq.map((x) => x.round))].sort().map((r) => r + "차").join(" · ")}</span>`);
async function viewRequests() {
  const d = await api("requests");
  if (!d.ready) { view.innerHTML = `<h1>채점 요청</h1><div class="card"><p class="sub">${esc(d.msg || B.REQ_SQL)}</p></div>`; return; }
  const lb = (l) => esc(/^\d+$/.test(l) ? l + "번" : l);
  const exact = (x) => d.students.find((s) => s.name.replace(/\s/g, "") === String(x.written || x.typed).replace(/\s/g, "")) || d.students.find((s) => s.name.replace(/\s/g, "") === String(x.typed).replace(/\s/g, ""));
  const row = (x) => {
    const chk = x.results.filter((r) => r.result === "?");
    const cnt = (k) => x.results.filter((r) => r.result === k).length;
    const hold = x.status === "hold" || (x.status === "failed" && !x.grading_id);
    const names = `<span class="sub small">입력 「${esc(x.typed)}」 · 종이 「${esc(x.written || "못 읽음")}」</span>`;
    const pick = hold ? `<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><span class="small warn-t">⏸ 보류 — ${esc(x.why || x.error || "학생을 확인해 주세요")}</span>
        <select class="tin" data-stu="${x.id}" style="min-width:0">${(() => { const e = exact(x); return `<option value="">학생 고르기…</option>` + d.students.map((s) => `<option value="${s.id}"${e && e.id === s.id ? " selected" : ""}>${esc(s.name)}${s.active ? "" : " (쉬는 중)"}</option>`).join(""); })()}</select>
        <button class="btn small" data-assign="${x.id}">이 학생으로 넣기</button><button class="btn small ghost" data-drop="${x.id}">버리기</button>
        ${/등록하지 않은/.test(x.why) ? `<a class="btn small ghost" href="#/tt/register/lib/${x.code}" title="보관함에서 이 프린트를 등록한 뒤 「이 학생으로 넣기」">보관함에서 등록하기</a>` : ""}</div>` : "";
    return `<div class="card${(x.status === "done" || x.status === "hold") && !x.seen ? " req-new" : ""}" data-req="${x.id}">
      <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">
        <div><b>${x.sid ? `<a href="#/tt/students/${x.sid}">${esc(x.name)}</a>` : `<span class="warn-t">${esc(x.typed || "이름 없음")}</span>`}</b> · ${prtLink(x.code, x.title || x.code_fmt)} <span class="code small">${esc(x.code_fmt)}</span>
          <div class="sub small">${shortWhen(x.at)} · ${x.round}차${x.kind === "retry" ? " (다시 풀기)" : ""} · ${x.n}문항${x.pages.length ? ` · ${x.screen ? "화면으로 풀었음" : `사진 ${x.pages.length}장`}` : ""}${x.hw ? " · 방학 숙제" : ""}${x.guest ? " · 로그인 없이(서술형 대비)" : ""}${x.title_typed ? ` · 프린트 이름으로 찾음 「${esc(x.title_typed)}」` : ""}</div>
          <div>${names}</div></div>
        <div class="row" style="gap:4px;flex-wrap:wrap;justify-content:flex-end">
          ${x.status === "done" ? `${x.grading_id ? `<button class="btn small ghost" data-scan="${x.grading_id}" data-r="${x.round}" data-t="${esc(x.title)}" data-n="${esc(x.name)}">사진</button>` : ""}
            <a class="btn small ${chk.length ? "" : "ghost"}" href="#/tt/grade/${x.code}/${x.sid}">${chk.length ? `확인할 ${chk.length}문항 매기기` : "채점 기록"}</a>` : ""}
          ${x.status === "done" || x.status === "hold" ? `<button class="btn small ghost" data-seen="${x.id}" data-v="${x.seen ? 1 : 0}">${x.seen ? "확인함 ✓" : "확인함"}</button>` : ""}
          ${x.status === "failed" ? `<span class="tag warn">못 적음</span>` : x.status === "open" ? `<span class="tag">보내는 중</span>` : x.status === "hold" ? `<span class="tag warn">보류</span>` : ""}
        </div></div>
      ${x.results.length ? `<div class="small" style="margin-top:6px"><span class="tag o">O ${cnt("O")}</span> <span class="tag x">X ${cnt("X")}</span>${cnt("U") ? ` <span class="tag u">안 풂 ${cnt("U")}</span>` : ""}${chk.length ? ` <span class="tag warn">확인 ${chk.length}</span>` : ""}${hold ? ` <span class="sub small">(아직 채점 기록에 안 넣음)</span>` : ""}</div>
        <div class="small" style="margin-top:6px;line-height:1.8">${x.results.map((r) => { const [t, c] = REQ_RES[r.result] || [r.result, ""];
          return `<span class="tag ${c}" title="${esc(r.why || "")}${r.read ? ` · 읽은 답 ${esc(r.read)}` : ""}">${lb(r.label)} ${t}</span>`; }).join(" ")}</div>
        ${chk.length ? `<div class="sub small" style="margin-top:6px">${chk.map((r) => `${lb(r.label)} — ${esc(r.why || "")}${r.read ? ` (읽은 답 「${esc(r.read)}」)` : ""}`).join("<br>")}</div>` : ""}` : ""}
      ${x.status === "failed" && x.error ? `<div class="sub small warn-t" style="margin-top:6px">${esc(x.error)}</div>` : ""}
      ${pick}
    </div>`;
  };
  // 채점 요청함 — 로그인 없이(서술형 대비) 온 것: 학생 기록과 따로 · AI 없이 사진만 → 압축 파일로 받아 Claude 에게 → 결과 넣기
  const gRows = d.rows.filter((x) => x.guest), uRows = d.rows.filter((x) => !x.guest);
  const gRow = (x) => `<label class="card" data-greq="${x.id}" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer">
      <input type="checkbox" data-gpick="${x.id}" ${x.status === "hold" ? "checked" : ""} style="margin-top:4px">
      <div style="flex:1;min-width:0"><b>${esc(x.typed || "이름 없음")}</b> <span class="sub small">(확인 안 된 이름)</span> · ${esc(x.title || x.code_fmt)} <span class="code small">${esc(x.code_fmt)}</span>
        <div class="sub small">${shortWhen(x.at)} · 사진 ${x.pages.length}장 · ${x.status === "done" ? `채점함 — O ${x.results.filter((r) => r.result === "O").length}/${x.results.length}` : x.status === "hold" ? "채점 기다림" : x.status === "open" ? "보내는 중" : esc(x.status)}</div></div>
      ${x.status !== "open" ? `<button class="btn small ghost" data-drop="${x.id}" type="button">버리기</button>` : ""}
    </label>`;
  const box = gRows.length ? `<div class="card" style="border-left:4px solid var(--acc)"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
      <b>📥 채점 요청함 <span class="sub small">로그인 없이 보낸 서술형 대비 — 학생 기록과 따로, 직접 채점</span></b>
      <span class="row" style="gap:6px"><button class="btn small" id="gZip">📦 고른 것 압축 파일로 받기</button><button class="btn small ghost" id="gPaste">결과 넣기</button></span></div>
      <p class="sub small" style="margin:6px 0 0">압축 파일을 Claude 에게 보내 「채점해 줘」 하면 결과(JSON)를 돌려줘요 — 「결과 넣기」에 붙여 넣으면 학생 화면에 떠요.</p>
      <div id="gPasteBox" style="display:none;margin-top:8px"><textarea class="tin" id="gPasteText" rows="6" style="width:100%" placeholder='[{"id": 12, "results": [{"seq": 1, "label": "서답형 1", "read": "…", "result": "O", "score": 4, "why": ""}]}]'></textarea>
        <div class="row" style="gap:6px;margin-top:6px"><button class="btn small" id="gPasteGo">넣기</button></div></div></div>
    ${gRows.map(gRow).join("")}` : "";
  view.innerHTML = `<div class="row" style="justify-content:space-between"><h1 style="margin:0">채점 요청 <span class="sub small">학생이 학생앱에서 찍어 보낸 프린트</span></h1>
      ${d.unseen ? `<button class="btn ghost small" id="reqAllSeen">모두 확인함</button>` : ""}</div>
    <p class="sub small">서버가 답을 읽어 정답과 맞댄 뒤 채점 기록에 바로 매겼어요(맞음 · 틀림 · 안 풂). 학생이 입력한 이름 · 종이 1쪽에 적힌 이름 · 이 강사도구의 학생 이름이 모두 맞을 때만 바로 넣고,
      아니면 「보류」 — 학생을 골라 넣어 주세요. 글씨가 애매하거나 단위 · 서술형처럼 기계로 못 정한 문항은 「확인」으로 남아요(채점 화면에서 매겨요). 이렇게 들어온 채점은 채점 화면 · 학생 화면에 📮 가 붙어요.</p>
    ${uRows.length ? uRows.map(row).join("") : `<div class="card"><div class="empty">아직 받은 채점 요청이 없어요</div></div>`}
    ${box}`;
  if ($("#gZip")) $("#gZip").onclick = async () => {
    const ids = $$("[data-gpick]").filter((c) => c.checked).map((c) => Number(c.dataset.gpick));
    if (!ids.length) return toast("받을 요청을 골라 주세요");
    const b = $("#gZip"); b.disabled = true; b.textContent = "사진 모으는 중…";
    try {
      const r = await B.requestsZip(ids);
      const a = document.createElement("a"); a.href = URL.createObjectURL(r.blob); a.download = r.name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
      toast(`${ids.length}건 받았어요 — Claude 에게 보내 주세요`);
    } catch (e) { toast(e.message, 4500); }
    finally { b.disabled = false; b.textContent = "📦 고른 것 압축 파일로 받기"; }
  };
  if ($("#gPaste")) $("#gPaste").onclick = () => { const bx = $("#gPasteBox"); bx.style.display = bx.style.display === "none" ? "" : "none"; };
  if ($("#gPasteGo")) $("#gPasteGo").onclick = async () => {
    try { const r = await api("requests/guest/results", { text: $("#gPasteText").value }); toast(`${r.n}건 넣었어요${r.bad.length ? ` · 못 넣은 것: ${r.bad.join(", ")}` : ""}`, 4500); if (r.n) route(); }
    catch (e) { toast(e.message, 4500); }
  };
  bindScanButtons(view);
  $$("[data-seen]").forEach((b) => (b.onclick = async () => {
    try { await api(`requests/${b.dataset.seen}/seen`, { unseen: b.dataset.v === "1" }); route(); } catch (e) { toast(e.message); }
  }));
  $$("[data-assign]").forEach((b) => (b.onclick = async () => {
    const sid = Number($(`[data-stu="${b.dataset.assign}"]`).value);
    if (!sid) return toast("넣을 학생을 골라 주세요");
    b.disabled = true;
    try { const r = await api(`requests/${b.dataset.assign}/assign`, { student: sid }); toast(`넣었어요 — ${r.round || 1}차 ${r.marked || 0}문항${r.left ? ` · 남은 ${r.left}문항은 채점 화면에서` : ""}`); route(); }
    catch (e) { b.disabled = false; toast(e.message, 4500); }
  }));
  $$("[data-drop]").forEach((b) => (b.onclick = async () => {
    if (!confirmInline(b, "버릴까요?")) return;
    try { await api(`requests/${b.dataset.drop}/drop`, {}); toast("버렸어요"); route(); } catch (e) { toast(e.message); }
  }));
  if ($("#reqAllSeen")) $("#reqAllSeen").onclick = async () => { try { await api("requests/seen", {}); route(); } catch (e) { toast(e.message); } };
}

/* ── 알림 (#/tt/alerts) — 방학 숙제 채점이 들어올 때마다 서버가 쌓는다: 1차 · 2차 · 3차 결과 · 이름 확인 · 오답 풀이 끝 (Park 12-23 「전부 다 알림」)
   강사도구를 열어 두면 1분마다 새 알림을 보고 화면 아래에 띄운다. 「이 기기에서 알림 받기」를 켜면 다른 창을 보고 있어도 배너로(강사도구가 열려 있는 동안 — 닫아 두면 쌓이기만) ── */
// x.ai — AI 가 사진의 답을 읽지 못한 까닭(credit 크레딧 · 결제 / key 키 / model 모델 이름). 서버(api/_lib/gradereq.js aiNotice)가 같은 까닭은 30분에 한 번만 적는다
const AI_BILLING = "https://platform.claude.com/spending/billing";
const hwWhat = (x) => (x.ai ? "⚠️ AI 채점 읽기 멈춤" : x.done ? "🎉 오답 풀이 끝" : x.hold ? "✋ 이름 확인 필요" : `📝 ${x.round || 1}차 채점`);
const hwDetail = (x) => (x.ai ? `${esc(x.why || "AI 가 사진의 답을 읽지 못했어요")}${x.msg ? ` — 받은 오류: ${esc(x.msg)}` : ""}`
  : x.done ? `${x.round || 1}차까지 해서 모두 맞음`
  : x.hold ? esc(x.hold) : `맞음 ${x.O || 0} · 틀림 ${x.X || 0}${x.U ? ` · 안 풂 ${x.U}` : ""}${x.left ? ` · 남은 문항 ${x.left}` : ""}${x.unreg ? " · 등록 전 프린트" : ""}`);
let alertMax = null;                         // 이 화면에서 본 마지막 알림 번호 — 그 뒤 것만 새 알림
const bellOn = () => { try { return store.get("alertBell", false) && "Notification" in window && Notification.permission === "granted"; } catch { return false; } };
async function ringBell(title, body) {
  if (!bellOn()) return;
  const opt = { body, icon: "/tt-icons/tt-192.png", tag: "tt-hw", renotify: true, data: { url: "/seirocco#/tt/alerts" } };
  try {
    const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration("/seirocco") : null;
    if (reg) await reg.showNotification(title, opt); else new Notification(title, opt);
  } catch { /* 배너를 못 띄우는 기기 — 화면 안내로만 */ }
}
async function refreshAlertTab() {
  const a = $("#tt-alertTab");
  if (!a) return;
  let d;
  try { d = await api(`alerts?limit=20${alertMax != null ? `&after=${alertMax}` : ""}`); } catch { return; }
  a.textContent = d.unseen ? `알림 ${d.unseen}` : "알림";
  a.classList.toggle("tt-inbox", !!d.unseen);
  const fresh = alertMax == null ? [] : d.rows.filter((x) => !x.seen && x.by !== "teacher");
  alertMax = Math.max(alertMax || 0, ...d.rows.map((x) => x.id));
  if (!fresh.length) return;
  const x = fresh[0], line = `${x.name} · ${x.title}`, more = fresh.length > 1 ? ` 외 ${fresh.length - 1}건` : "";
  toast(`${hwWhat(x)} — ${line}${more}`, 6000);
  ringBell(`${hwWhat(x)} ${x.name}${more}`, `${x.title}\n${hwDetail(x).replace(/&[a-z]+;/g, " ")}`);
  if (location.hash.startsWith("#/tt/alerts")) viewAlerts().catch(() => {});
}
setInterval(() => { if (!document.hidden || bellOn()) refreshAlertTab(); }, 60000);       // 배너를 켠 기기는 다른 창을 보고 있어도
const alertRow = (x) => `<div class="card${x.seen ? "" : " req-new"}" data-alert="${x.id}"${x.seen ? ` style="opacity:.72"` : ""}>
    <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">
      <div><b>${hwWhat(x)}</b> · ${x.sid ? `<a href="#/tt/students/${x.sid}">${esc(x.name)}</a>` : esc(x.name)} · ${prtLink(x.code, x.title || x.code_fmt)} <span class="code small" style="white-space:nowrap">${esc(x.code_fmt)}</span>
        <div class="sub small">${shortWhen(x.at)} · ${hwDetail(x)}${x.screen ? " · 화면으로 풀었음" : ""}</div></div>
      <div class="row" style="gap:4px;flex-wrap:wrap;justify-content:flex-end">
        ${x.ai ? (x.ai === "credit" ? `<a class="btn small" href="${AI_BILLING}" target="_blank" rel="noopener">결제 화면 열기</a>` : "") : x.hold || x.unreg ? `<a class="btn small" href="#/tt/requests">채점 요청에서 확인하기</a>` : x.sid ? `<a class="btn small ghost" href="#/tt/grade/${x.code}/${x.sid}">채점 기록</a>` : ""}
        <button class="btn small ghost" data-aseen="${x.id}" data-v="${x.seen ? 1 : 0}">${x.seen ? "확인함 ✓" : "확인"}</button></div></div></div>`;
function bindAlertRows(root, after) {
  $$("[data-aseen]", root).forEach((b) => (b.onclick = async () => { try { await api(`alerts/${b.dataset.aseen}/seen`, { unseen: b.dataset.v === "1" }); after(); } catch (e) { toast(e.message); } }));
}
async function viewAlerts() {
  const d = await api("alerts");
  let f = store.get("alertFilter", "all");
  const can = "Notification" in window;
  view.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><h1 style="margin:0">알림</h1>
      ${d.unseen ? `<button class="btn ghost small" id="alAll">모두 확인함 (${d.unseen})</button>` : ""}</div>
    <div class="card"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><div id="alF"></div>
      ${can ? `<button class="btn small ${bellOn() ? "" : "ghost"}" id="alBell" aria-pressed="${bellOn()}">${bellOn() ? "🔔 이 기기에서 알림 받는 중" : "🔕 이 기기에서 알림 받기"}</button>` : ""}</div>
      <p class="sub small" style="margin:8px 0 0">학생이 1차 · 2차 · 3차 채점을 받을 때, 이름 확인이 필요할 때, 오답 풀이를 모두 끝냈을 때 와요. AI 가 사진의 답을 읽지 못할 때(크레딧 · 키 문제)도 까닭과 함께 와요. 강사도구를 열어 두면 1분 안에 떠요${can ? " — 「이 기기에서 알림 받기」를 켜면 다른 창을 보고 있어도 배너로 떠요" : ""}. 강사도구를 닫아 둔 동안 온 것은 여기에 쌓여 있어요.</p></div>
    <div id="alL"></div>`;
  const draw = () => {
    const rows = d.rows.filter((x) => f === "all" || (f === "done" ? x.done : f === "hold" ? x.hold || x.unreg : !x.seen));
    $("#alL").innerHTML = rows.length ? rows.map(alertRow).join("") : `<div class="card"><div class="empty">${f === "all" ? "아직 온 알림이 없어요" : "없어요"}</div></div>`;
    bindAlertRows($("#alL"), () => route());
  };
  seg($("#alF"), [["all", "전체"], ["new", `안 본 것${d.unseen ? ` ${d.unseen}` : ""}`], ["done", "오답 풀이 끝"], ["hold", "이름 확인"]], f, (v) => { f = v; store.set("alertFilter", v); draw(); });
  draw();
  if ($("#alAll")) $("#alAll").onclick = async () => { try { await api("alerts/seen", {}); route(); } catch (e) { toast(e.message); } };
  if ($("#alBell")) $("#alBell").onclick = async () => {
    if (bellOn()) { store.set("alertBell", false); toast("이 기기에서는 배너를 끄고 여기에만 쌓을게요"); return route(); }
    let p = Notification.permission;
    if (p === "default") { try { p = await Notification.requestPermission(); } catch { p = "denied"; } }
    if (p !== "granted") return toast("브라우저가 알림을 막아 두었어요 — 주소창 왼쪽 자물쇠 › 권한 › 알림을 「허용」으로 바꿔 주세요", 7000);
    store.set("alertBell", true); ringBell("알림을 켰어요", "숙제 채점이 들어오면 이렇게 떠요"); route();
  };
}

async function studentDetail(id) {
  const [d, allBooks] = await Promise.all([api("students/" + id), api("books").catch(() => [])]);
  const s = d.student;
  const myBooks = d.books || [];
  const freeBooks = allBooks.filter((b) => !b.students.some((x) => x.sid === s.id));
  const nWrongNow = d.prints.reduce((a, p) => a + ((p.summary && p.summary.X) || 0), 0);
  const recByDate = {};
  d.records.forEach((r) => ((recByDate[r.date] ||= {})[r.kind] ||= []).push(r));
  const here = location.hash;
  const just = lastAdded && lastAdded.sid === s.id ? lastAdded : null;
  lastAdded = null;
  view.innerHTML = `<h1>${esc(s.name)} ${s.active ? "" : `<span class="tag">쉬는 중</span>`}</h1>
    ${addPrintCard(s, d.prints, just)}
    <div class="card"><div class="opt">
      <label class="k">이름</label><input class="tin" id="eName" value="${esc(s.name)}">
      <label class="k">학년</label>${gradeSel("eGrade", s.grade)}
      <label class="k">메모</label><input class="tin" id="eMemo" value="${esc(s.memo)}">
    </div><div class="row" style="margin-top:10px"><button class="btn" id="eSave">저장</button><span class="sub small">다니는지는 아래 「재원 · 원비」에서 달마다 적어요</span></div></div>
    ${monthCard(d)}
    ${attCard(d)}
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">오답 · 기록 받기</h2>
      <a class="btn" href="#/tt/wrong/s/${s.id}">오답 모아 출제${nWrongNow ? ` <span class="small" style="opacity:.8">(지금 틀린 ${nWrongNow}문항)</span>` : ""}</a></div>
      <div class="row" style="margin-top:10px"><span class="sub small">기간</span><input type="date" class="tin" id="dFrom" style="min-width:0"> ~ <input type="date" class="tin" id="dTo" style="min-width:0">
        <span class="sub small">(비우면 전체)</span>
        <button class="btn ghost small" id="dPdf">학습 기록 PDF</button><button class="btn ghost small" id="dJson">학습 기록 JSON</button></div>
      <p class="sub small" style="margin:6px 0 0">JSON에는 프린트별·문항별 결과(1차·2차·3차), 틀린 적 있는 문항의 정답·유형·정답률·전사본(있으면)이 들어가요 — 유사 문항을 만들 때 Claude에게 같이 주세요.</p></div>
    <div class="card" id="rpCard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">학부모 보고서</h2>
      <a class="btn" href="#/tt/report/s/${s.id}">새 보고서</a></div><div id="rpList" style="margin-top:8px"><span class="sub small">불러오는 중…</span></div></div>
    <div class="card"><h2>반복 오답 <span class="sub small">같은 문항을 두 번 이상 틀린 것</span></h2>${d.repeat_wrong.length ? `<div class="wrongs">${d.repeat_wrong.map((w) => `<div class="wrong">
      <span class="tag rep">${w.count}번 틀림</span> <span class="small sub">${w.where.map((x) => `${esc(x.title)} ${esc(x.label && !/^\d+$/.test(x.label) ? x.label : (x.label || x.seq) + "번")}`).join(" · ")}</span>
      ${w.png ? `<img src="${fileUrl(w.png)}" alt="">` : ""}</div>`).join("")}</div>` : `<div class="empty">아직 없어요</div>`}</div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">교재 <span class="sub small">스캔본은 교재마다 모아요</span></h2>
        ${freeBooks.length ? `<select class="tin" id="bkAdd" style="min-width:0"><option value="">교재 붙이기…</option>${freeBooks.map((b) => `<option value="${b.code}">${esc(b.title)}${b.publisher ? ` (${esc(b.publisher)})` : ""}</option>`).join("")}</select>`
          : `<a class="btn ghost small" href="#/tt/books">${allBooks.length ? "교재 탭" : "교재 등록하러 가기"}</a>`}</div>
      ${myBooks.length ? `<table class="t" style="margin-top:8px"><tr><th>교재</th><th>진도</th><th>마지막 채점</th><th>해설지</th><th></th></tr>
        ${myBooks.map((b) => `<tr><td><a href="#/tt/books/${b.master_code}"><b>${esc(b.title)}</b></a><div class="sub small">${bookSub(b)}${bookSub(b) ? " · " : ""}붙인 날 ${md(b.since)}</div></td>
          <td>${progText(b)}${b.unchecked && b.unchecked.known && b.unchecked.text ? `<div class="small warn-t" title="적은 진도와 채점한 쪽으로 어림했어요">채점 기록 없는 쪽 ${esc(b.unchecked.text)}</div>` : ""}</td>
          <td>${gradedText(b)}</td><td>${solText(b)}</td>
          <td>${b.grading ? bookScanBtn({ gid: b.grading.id, n_scans: b.n_scans }, b.title, s.name) : ""}</td></tr>`).join("")}</table>`
        : `<div class="empty">아직 붙인 교재가 없어요</div>`}</div>
    <div class="card"><h2>받은 프린트</h2>${d.prints.length ? `<table class="t"><tr><th>출제일</th><th>코드</th><th>제목</th><th>채점</th><th>결과</th><th></th></tr>
      ${d.prints.map((p) => `<tr><td class="sub small">${shortWhen(p.issued_at)}</td><td class="code">${esc(p.code_fmt)}</td><td>${prtLink(p.code, p.title)}${(p.open_attempts || []).map((x) => ` <a class="tag att" href="#/tt/grade/${p.code}/${s.id}/a${x.attempt}" title="${x.attempt}차 응시를 아직 다 매기지 못했어요 — 눌러서 이어서 채점">${x.attempt}차 응시 이어서</a>`).join("")}</td>
        <td>${p.survey ? `<span class="tag sv" title="정답 없는 설문 — 고른 기호 · 쓴 글을 적어요">설문</span> <span class="small">${p.survey.n}/${p.n_items} 적음</span>` : p.grading ? statusTag(p.grading.status) + " " + attTag(p.grading.attempt, p.grading.n_attempts) : `<span class="muted small">안 함</span>`}${p.n_rounds > 1 ? ` <span class="tag ses">${p.n_rounds}차</span>` : ""}${p.req ? ` <span class="tag req" title="학생이 학생앱 「선생님께 채점 요청」으로 보낸 것을 서버가 매긴 채점(${p.req}번)">📮 채점 요청</span>` : ""}${gdLine(p.graded_days)}</td><td>${sumText(p.summary)}${scoreTag(p)}${roundNote(p)}</td>
        <td class="row" style="gap:4px;flex-wrap:wrap"><button class="btn small ghost" data-pout="${p.code}" title="${esc(s.name)} 이름을 넣은 시험지">출력</button>
          ${p.grading ? `<button class="btn small ghost" data-scan="${p.grading.id}" data-r="${p.n_rounds || 1}" data-t="${esc(p.title)}" title="학생이 푼 종이 스캔본 올리기 · 1차·2차 표시">${scanLabel({ length: p.n_scans || 0 })}</button>` : ""}
          ${p.grading ? Array.from({ length: p.n_rounds || 1 }, (_, k) => k + 1).filter((r) => p.grading.status === "done" || r < (p.n_rounds || 1))
            .map((r) => `<a class="btn small ghost" href="#/tt/grade/${p.code}/${s.id}${r < (p.n_rounds || 1) ? "/fix" + r : ""}" title="${r}차에 매긴 결과를 바꿔요">${r}차 수정</a>`).join("") : ""}
          ${p.grading ? "" : `<button class="btn small ghost warn-t" data-unassign="${p.code}" title="잘못 냈으면 빼요 — 채점하기 전에만 (프린트는 프린트함에 그대로)">빼기</button>`}
          ${p.survey ? `<a class="btn small ${p.survey.n ? "ghost" : ""}" href="#/tt/survey/${p.code}/${s.id}">${!p.survey.n ? "응답 적기" : p.survey.n < p.n_items ? "이어서 적기" : "보기 · 고치기"}</a>`
            : `<a class="btn small ${p.grading && p.grading.status === "done" ? "ghost" : ""}" href="#/tt/grade/${p.code}/${s.id}${p.grading && p.grading.status === "done" ? "/done" : ""}">${p.grading ? (p.grading.status === "done" ? "보기" : "이어서") : "채점"}</a>`}</td></tr>`).join("")}</table>
      <p class="sub small" style="margin:6px 0 0">스캔본은 채점을 시작한 프린트에 올려요. 아직 채점하지 않았으면 「채점」을 먼저 눌러 주세요.</p>` : `<div class="empty">아직 없어요</div>`}</div>
    <div class="card"><h2>수업 기록</h2>${Object.keys(recByDate).length ? `<table class="t"><tr><th>날짜</th>${Object.keys(KIND).map((k) => `<th>${KIND[k][0].replace(" 프린트", "").replace("오늘 ", "")}</th>`).join("")}</tr>
      ${Object.entries(recByDate).map(([dte, r]) => `<tr><td><b>${dte}</b></td>${Object.keys(KIND).map((k) => `<td class="small">${(r[k] || []).map((x) => esc(x.title)).join("<br>") || "<span class='muted'>-</span>"}</td>`).join("")}</tr>`).join("")}</table>
      <p class="sub small">고치려면 수업 기록 탭에서 그 날짜와 이 학생을 불러와 다시 확인하세요.</p>` : `<div class="empty">아직 없어요</div>`}</div>`;
  bindMonthCard(d);
  bindAttCard(d);
  bindAddPrint(s, here);
  drawStudentReports(s);
  $$("[data-unassign]").forEach((b) => (b.onclick = async () => {
    if (!confirmInline(b, "뺄까요?")) return;
    const code = b.dataset.unassign, p = d.prints.find((x) => x.code === code);
    try { await api("prints/" + code, { remove_target: s.id }); } catch (e) { return toast(e.message, 4000); }
    toast(`「${p ? p.title : fmtCode(code)}」를 ${s.name}에게서 뺐어요`, 2600, { label: "되돌리기", fn: async () => { await api(`students/${s.id}/prints`, { code }); toast("다시 냈어요"); if (location.hash === here) route(); } });
    if (location.hash === here) route();
  }));
  $("#eSave").onclick = async () => {
    try { await api("students/" + id, { name: $("#eName").value, grade: $("#eGrade").value, memo: $("#eMemo").value }); toast("저장했어요"); route(); }
    catch (e) { toast(e.message.includes("UNIQUE") ? "같은 이름의 학생이 이미 있어요" : e.message); }
  };
  $$(".wrong img").forEach((im) => (im.onclick = () => zoom(im.src)));
  $$("[data-pout]").forEach((b) => (b.onclick = () => printOut(b.dataset.pout, id)));
  bindScanButtons(view, () => s.name);
  if ($("#bkAdd")) $("#bkAdd").onchange = async (e) => {
    const code = e.target.value;
    if (!code) return;
    e.target.disabled = true;
    try { await api("books/" + code, { assign: s.id }); toast(`「${allBooks.find((b) => b.code === code)?.title || "교재"}」를 붙였어요`); route(); }
    catch (err) { toast(err.message, 4000); e.target.disabled = false; e.target.value = ""; }
  };
  const per = () => { const q = new URLSearchParams(); if ($("#dFrom").value) q.set("from", $("#dFrom").value); if ($("#dTo").value) q.set("to", $("#dTo").value); return q.toString(); };
  $("#dPdf").onclick = () => openLink(`/dl/student/${id}.pdf?view=1&${per()}`);
  $("#dJson").onclick = () => openLink(`/dl/student/${id}.json?${per()}`, true);
}

/* ───────────────────────── 교재 분석 · 포스트잇 (#/tt/bookcopy/<학생 교재 코드>) · 물어볼 것 (#/tt/ask)
   분석은 채팅에서 Claude가 한다: 「분석 맡기기」 묶음 → 결과 JSON → 「분석 결과 넣기」(미리 보기 → 넣기, 업무 기록 · 되돌리기 한 번에).
   포스트잇 = 지금 틀림인 문항(안 풀었지만 오답 포함). 색은 틀린 차: 1차 노랑 · 2차 주황 · 3차부터 빨강. 체크(넘어감)는 포스트잇이 아니다. */
const PCOL = { 1: "y", 2: "o", 3: "r" };
const RES_KO = { O: "O", X: "X", U: "안 풂", P: "넘어감", T: "풀어 줌" };
const roundChips = (it) => it.rounds.map((r) => { const tg = r.result === "O" && r.mark === "box";      // 번호에 박스 = 풀어 줌(맞음)
  return `<span class="tag ${tg ? "taught" : r.result === "O" ? "o" : r.result === "X" ? "x" : "u"}" title="${md(r.day)} · ${r.graded_by === "claude" ? "Claude 채점" : "선생님 채점"}${r.mark ? " · 표시 " + esc(r.mark) : ""}${r.answer ? " · 학생 답 " + esc(r.answer) : ""}">${r.round}차 ${r.unsolved ? "안 풀고 X" : tg ? "풀어 줌" : RES_KO[r.result]}${r.graded_by === "claude" ? "·C" : ""}</span>`; }).join(" ");
// 문항 그림 자리 보기 — 스캔본 그 쪽을 그려 box 만큼 잘라 보여 줌(box 가 없으면 쪽 전체)
async function showCrop(crop, title) {
  if (!crop || !crop.scan_id) return toast("그림 자리가 없어요");
  await modal(`<h2>${esc(title)}</h2><div id="cropBox" class="cropbox"><span class="busy"></span> 그리는 중…</div>`, [{ label: "닫기", value: null, cls: "ghost" }], {
    onOpen: async (box) => {
      try {
        const blob = await B.scanImage(crop.scan_id, crop.page_index || 0);
        const bmp = await createImageBitmap(blob);
        const [x, y, w, h] = crop.box && crop.box.length === 4 ? crop.box : [0, 0, 1, 1];
        const sx = Math.round(x * bmp.width), sy = Math.round(y * bmp.height), sw = Math.max(1, Math.round(w * bmp.width)), sh = Math.max(1, Math.round(h * bmp.height));
        const cv = document.createElement("canvas");
        cv.width = sw; cv.height = sh;
        cv.getContext("2d").drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
        const el = $("#cropBox", box);
        if (el) { el.innerHTML = ""; cv.style.maxWidth = "100%"; el.appendChild(cv); }
      } catch (e) { const el = $("#cropBox", box); if (el) el.textContent = "그림을 그리지 못했어요: " + e.message; }
    },
  });
}
// 분석 결과 넣기 — 파일을 고르면 미리 보기, 「넣기」로 넣음
function pickResultFile(after = () => route()) {
  const old = document.getElementById("ttResultPick");
  if (old) old.remove();
  const inp = document.createElement("input");             // 화면에 붙여 두어야 어느 브라우저에서나 고른 뒤 change 가 온다
  inp.type = "file"; inp.accept = ".json,application/json,text/plain"; inp.id = "ttResultPick"; inp.hidden = true;
  document.body.appendChild(inp);
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    inp.remove();
    if (!f) return;
    const text = await f.text();
    let pv;
    try { pv = await api("books/import", { text, dry: true }); } catch (e) { return toast(e.message, 6000); }
    const s = pv.summary;
    const v = await modal(`<h2>분석 결과 넣기 — ${esc(pv.student)} · ${esc(pv.title)}</h2>
      <table class="t small"><tr><td>새 문항</td><td><b>${s.items_new}</b></td></tr><tr><td>정답 · 단원을 채운 문항</td><td>${s.items_changed}</td></tr>
        <tr><td>새 채점 결과</td><td><b>${s.marks_new}</b></td></tr><tr><td>바뀌는 채점 결과</td><td>${s.marks_changed}</td></tr><tr><td>이미 같은 결과</td><td>${s.marks_same}</td></tr>
        <tr><td>확인할 것(물어볼 것)</td><td><b>${s.checks}</b></td></tr><tr><td>분석함으로 표시할 스캔본</td><td>${s.scans}</td></tr><tr><td>채점한 날 기록</td><td>${s.graded_days}</td></tr></table>
      ${s.skipped.length ? `<p class="small warn-t">읽지 못해 건너뛸 줄 ${s.skipped.length}개: ${esc(s.skipped.slice(0, 8).join(" · "))}${s.skipped.length > 8 ? " …" : ""}</p>` : ""}
      <p class="sub small">넣은 뒤에도 업무 기록에서 한 번에 되돌릴 수 있어요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "넣기", value: 1 }]);
    if (!v) return;
    try {
      const r = await api("books/import", { text });
      undoToast(`넣었어요 — 결과 ${r.summary.marks_new + r.summary.marks_changed}개 · 확인할 것 ${r.summary.checks}개`, r.events);
      after(r);
    } catch (e) { toast(e.message, 6000); }
  };
  inp.click();
}
// 분석 맡기기 — 학생 교재 하나의 묶음(zip) 받기
async function downloadPack(copy, all = false) {
  toast("묶음을 만드는 중…", 8000);
  try {
    const r = await api(`bookcopy/${copy}/pack`, { all });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r.blob); a.download = r.zip_name; document.body.appendChild(a); a.click();
    setTimeout(() => a.remove(), 1000);
    toast(`받았어요 — 스캔본 ${r.n_scans}개. 채팅에서 Claude에게 zip을 주고 「분석해 줘」라고 하면 돼요`, 6000);
  } catch (e) { toast(e.message, 6000); }
}
async function viewBookCopy(code) {
  const d = await api("bookcopy/" + normCode(code));
  let mode = store.get("bcMode", "postit");
  if (!d.n_postits && mode === "postit") mode = "all";
  const nUn = d.scans.filter((x) => !x.analyzed_at).length;
  const draw = () => {
    const q = ($("#bcQ") && $("#bcQ").value.trim()) || "";
    const list = d.items.filter((it) => (mode === "all" || it.postit) && (!q || String(it.page) === q || `${it.page}쪽 ${it.label}`.includes(q)));
    const pages = [...new Set(list.map((it) => it.page))];
    $("#bcList").innerHTML = list.length ? pages.map((pg) => `<div class="bcpage"><div class="bcpg">${pg}쪽</div>${list.filter((it) => it.page === pg).map((it) => {
      const nxt = it.cur ? it.cur.round + 1 : 1;
      return `<div class="bcitem${it.postit ? " postit p" + PCOL[it.postit] : ""}" data-it="${it.id}">
        <div class="bclabel"><b>${esc(it.label)}</b>${it.topic ? ` <span class="sub small">${esc(it.topic)}</span>` : ""}</div>
        <div class="bcans small">${it.answer ? `정답 <b>${esc(it.answer)}</b>${it.answer_src === "claude" ? ` <span class="sub" title="Claude가 푼 정답">C</span>` : ""}` : `<span class="muted">정답 모름</span>`}</div>
        <div class="bcrounds">${roundChips(it)}</div>
        <div class="bcact">${it.crop ? `<button class="btn ghost small" data-crop="${it.id}">그림</button>` : ""}
          ${it.postit ? `<button class="btn small" data-mk="O" data-rd="${nxt}" title="${nxt}차에 맞았어요 — 포스트잇을 떼요">${nxt}차 O</button><button class="btn ghost small" data-mk="T" data-rd="${nxt}" title="선생님이 풀어 줬어요(번호에 박스) — 맞음으로 세고 포스트잇을 떼요">풀어 줌</button><button class="btn ghost small" data-mk="X" data-rd="${nxt}" title="${nxt}차에도 틀렸어요">${nxt}차 X</button>` : ""}</div></div>`;
    }).join("")}</div>`).join("") : `<div class="empty">${mode === "postit" ? "포스트잇이 붙은 문항이 없어요 👏" : "아직 분석해 넣은 문항이 없어요 — 「분석 맡기기」로 시작해요"}</div>`;
    $$("[data-crop]", $("#bcList")).forEach((b) => (b.onclick = () => { const it = d.items.find((x) => x.id === +b.dataset.crop); showCrop(it.crop, `${it.page}쪽 ${it.label}`); }));
    $$("[data-mk]", $("#bcList")).forEach((b) => (b.onclick = async () => {
      const it = d.items.find((x) => x.id === +b.closest("[data-it]").dataset.it);
      try { const r = await api("bookmarks", { copy: d.copy, item_id: it.id, round: +b.dataset.rd, result: b.dataset.mk }); undoToast(`${it.page}쪽 ${it.label} · ${b.dataset.rd}차 ${b.dataset.mk === "T" ? "풀어 줌" : b.dataset.mk}`, r.events); route(); }
      catch (e) { toast(e.message, 5000); }
    }));
  };
  view.innerHTML = `<h1>${esc(d.student.name)} · ${esc(d.title)} <a class="btn ghost small" href="#/tt/books/${d.master}">교재 화면</a></h1>
    ${d.ok ? "" : `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>교재 분석 표가 DB에 아직 없어요.</b> <span class="small">supabase/2026-11_tt_book_analysis.sql 을 넣어야 해요.</span></div>`}
    <div class="card"><div class="row" style="justify-content:space-between"><div class="gsum"><span class="n">문항 ${d.items.length}</span><span class="n x">포스트잇 ${d.n_postits}</span>${d.n_taught ? `<span class="n t" title="선생님이 풀어 준 문제(번호에 박스) — 맞음으로 셈">풀어 줌 ${d.n_taught}</span>` : ""}
        ${d.questions.length ? `<a class="n" href="#/tt/ask" style="text-decoration:none">물어볼 것 ${d.questions.length}</a>` : ""}</div>
      <div class="row"><button class="btn" id="bcPack" title="아직 분석 안 한 스캔본 + 지금까지 기록 + 가이드">분석 맡기기${nUn ? ` (스캔본 ${nUn})` : ""}</button>
        <button class="btn ghost small" id="bcPackAll" title="분석한 것까지 모든 스캔본">모든 스캔본으로</button><button class="btn ghost" id="bcImport">분석 결과 넣기</button></div></div>
      <p class="sub small" style="margin:8px 0 0">「분석 맡기기」 zip을 채팅에서 Claude에게 주고 「분석해 줘」 → 받은 결과 JSON을 「분석 결과 넣기」로 올려요. 포스트잇은 지금 틀린 문항(1차 노랑 · 2차 주황 · 3차부터 빨강)이에요.</p></div>
    <div class="card"><div class="row" style="justify-content:space-between"><span id="bcSeg"></span><input class="tin" id="bcQ" placeholder="쪽으로 찾기 (예: 12)" autocomplete="off" style="min-width:0;width:170px"></div>
      <div id="bcList" style="margin-top:10px"></div></div>`;
  seg($("#bcSeg"), [["postit", `포스트잇만 (${d.n_postits})`], ["all", `모두 (${d.items.length})`]], mode, (v) => { mode = v; store.set("bcMode", v); draw(); });
  $("#bcQ").oninput = draw;
  $("#bcPack").onclick = () => downloadPack(d.copy, false);
  $("#bcPackAll").onclick = () => downloadPack(d.copy, true);
  $("#bcImport").onclick = () => pickResultFile();
  draw();
}
// 물어볼 것 — 확인할 것(선생님 ○인데 틀림 · 빨간 표시 + ○ · 애매한 표시 · 안 푼 문제 표시) · 이유 몰아 적기 · 모은 이유
async function viewAsk(tab) {
  const d = await api("questions");
  tab = tab || (d.open.length ? "open" : d.later.length ? "later" : "reasons");
  const qHead = (q) => `<div class="row" style="justify-content:space-between"><div><b>${esc(q.name)}</b> · ${esc(q.title)} ${q.item ? `· <b>${q.item.page}쪽 ${esc(q.item.label)}</b>` : ""}${q.detail.round ? ` · ${q.detail.round}차` : ""}
      <span class="tag ${q.kind === "o_but_wrong" || q.kind === "red_note_o" ? "x" : "u"}">${esc(q.kind_ko)}</span></div>
      <div class="row">${q.item && q.item.crop ? `<button class="btn ghost small" data-qcrop="${q.id}">그림</button>` : ""}${q.copy ? `<a class="btn ghost small" href="#/tt/bookcopy/${q.copy}">교재 문항</a>` : ""}</div></div>
    <div class="small" style="margin-top:4px">${q.detail.why ? esc(q.detail.why) : ""}${q.detail.student_answer ? ` · 학생 답 <b>${esc(q.detail.student_answer)}</b>` : ""}${q.detail.correct_answer ? ` · 정답 <b>${esc(q.detail.correct_answer)}</b>` : ""}${q.mark ? ` <span class="sub">(지금 기록: ${q.mark.round}차 ${q.mark.unsolved ? "안 풀고 X" : RES_KO[q.mark.result]})</span>` : ""}</div>`;
  const openCard = (q) => `<div class="card qcard" data-q="${q.id}">${qHead(q)}
    <div class="row" style="margin-top:8px">${q.kind === "o_but_wrong" || q.kind === "red_note_o"
      ? `<button class="btn ghost" data-qa="fix">내 실수 — 틀림으로 고치기</button><input class="tin" data-qr placeholder="맞다고 인정하는 이유 (예: 과정은 맞고 옮겨 쓰다 틀림)" style="flex:1;min-width:200px" autocomplete="off">
         <button class="btn" data-qa="accept">맞다고 인정</button><button class="btn ghost small" data-qa="later" title="인정하고 이유는 나중에 몰아서 적어요">이유는 나중에</button>`
      : q.kind === "unsolved_mark"
        ? `<button class="btn ghost" data-qs="U">넘어감(체크)</button><button class="btn ghost" data-qs="wrong_unsolved">안 풀었지만 오답(별표 · 빗금)</button>`
        : `${(q.detail.candidates && q.detail.candidates.length ? q.detail.candidates : ["O", "X", "U"]).filter((c) => RES_KO[c]).map((c) => `<button class="btn ghost" data-qs="${c}">${RES_KO[c]}</button>`).join("")}`}
      <button class="btn ghost small" data-qa="dismiss" title="묻지 않아도 되는 것">넘기기</button></div></div>`;
  const laterCard = (q) => `<div class="card qcard" data-q="${q.id}">${qHead(q)}<div class="row" style="margin-top:8px"><textarea class="tin" data-qr placeholder="맞다고 인정한 이유" style="flex:1;min-height:44px"></textarea></div></div>`;
  view.innerHTML = `<h1>물어볼 것</h1>
    ${d.ok ? "" : `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>교재 분석 표가 DB에 아직 없어요.</b> <span class="small">supabase/2026-11_tt_book_analysis.sql 을 넣어야 해요.</span></div>`}
    <div class="card"><span id="askSeg"></span><p class="sub small" style="margin:8px 0 0">분석에서 Claude가 선생님께 여쭙는 것이에요. 「맞다고 인정」한 이유는 모아 두었다가 받을 수 있어요(선생님의 교육관 자료).</p></div>
    <div id="askBody"></div>`;
  seg($("#askSeg"), [["open", `확인할 것 (${d.open.length})`], ["later", `이유 몰아 적기 (${d.later.length})`], ["reasons", `모은 이유 (${d.reasons.length})`]], tab, (v) => { location.hash = "#/tt/ask/" + v; });
  const body = $("#askBody");
  if (tab === "open") body.innerHTML = d.open.length ? d.open.map(openCard).join("") : `<div class="card"><div class="empty">확인할 것이 없어요 👏</div></div>`;
  else if (tab === "later") body.innerHTML = d.later.length ? d.later.map(laterCard).join("") + `<div class="card"><button class="btn big" id="askLaterSave">적은 이유 저장</button></div>` : `<div class="card"><div class="empty">나중에 적기로 한 이유가 없어요</div></div>`;
  else body.innerHTML = `<div class="card">${d.reasons.length ? `<div class="row" style="justify-content:flex-end"><button class="btn ghost small" id="askExport">이유 받기 (JSON)</button></div>
      <table class="t" style="margin-top:6px"><tr><th>날짜</th><th>학생 · 교재</th><th>문항</th><th>무엇</th><th>이유</th></tr>${d.reasons.map((q) => `<tr><td class="sub small nowrap">${shortWhen(q.answered_at)}</td><td>${esc(q.name)} · ${esc(q.title)}</td>
      <td class="nowrap">${q.item ? `${q.item.page}쪽 ${esc(q.item.label)}` : ""}</td><td class="small">${esc(q.kind_ko)}${q.detail.why ? ` — ${esc(q.detail.why)}` : ""}</td><td><b>${esc(q.reason)}</b></td></tr>`).join("")}</table>` : `<div class="empty">아직 모은 이유가 없어요</div>`}</div>`;
  const all = [...d.open, ...d.later, ...d.reasons];
  $$("[data-qcrop]", view).forEach((b) => (b.onclick = () => { const q = all.find((x) => x.id === +b.dataset.qcrop); showCrop(q.item.crop, `${q.item.page}쪽 ${q.item.label}`); }));
  const send = async (q, payload, msg) => {
    try { const r = await api("questions/" + q.id, payload); undoToast(msg, r.events); route(); } catch (e) { toast(e.message, 5000); }
  };
  $$(".qcard", body).forEach((card) => {
    const q = all.find((x) => x.id === +card.dataset.q);
    if (!q) return;
    $$("[data-qa]", card).forEach((b) => (b.onclick = () => {
      const a = b.dataset.qa, reason = $("[data-qr]", card) ? $("[data-qr]", card).value.trim() : "";
      if (a === "fix") return send(q, { action: "fix" }, "틀림으로 고쳤어요");
      if (a === "accept") { if (!reason) { toast("이유를 적거나 「이유는 나중에」를 눌러 주세요", 4000); return $("[data-qr]", card).focus(); } return send(q, { action: "accept", reason }, "맞다고 인정했어요 — 이유를 모아 두었어요"); }
      if (a === "later") return send(q, { action: "accept", reason: "" }, "맞다고 인정했어요 — 이유는 「이유 몰아 적기」에서");
      if (a === "dismiss") return send(q, { action: "dismiss" }, "넘겼어요");
    }));
    $$("[data-qs]", card).forEach((b) => (b.onclick = () => send(q, { action: "set", result: b.dataset.qs }, "골랐어요")));
  });
  if ($("#askLaterSave")) $("#askLaterSave").onclick = async () => {
    const filled = $$(".qcard", body).map((card) => ({ q: d.later.find((x) => x.id === +card.dataset.q), reason: $("[data-qr]", card).value.trim() })).filter((x) => x.q && x.reason);
    if (!filled.length) return toast("적은 이유가 없어요");
    const events = [];
    for (const x of filled) { try { events.push(...(await api("questions/" + x.q.id, { action: "reason", reason: x.reason })).events); } catch (e) { toast(e.message, 5000); } }
    undoToast(`이유 ${filled.length}개를 저장했어요`, events); route();
  };
  if ($("#askExport")) $("#askExport").onclick = () => {
    const out = { kind: "ashrain.teacher.reasons", made: new Date().toISOString(), note: "선생님이 「맞다고 인정」한 이유 — 학생을 어떻게 보고 가르치는지(교육관) 자료",
      reasons: d.reasons.map((q) => ({ day: (q.answered_at || "").slice(0, 10), student: q.name, book: q.title, page: q.item ? q.item.page : null, label: q.item ? q.item.label : null,
        kind: q.kind_ko, what: q.detail.why || "", student_answer: q.detail.student_answer || "", correct_answer: q.detail.correct_answer || "", reason: q.reason })) };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" })); a.download = `인정이유_${todayStr()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  };
}

/* ───────────────────────── 오늘 (#/tt/today[/날짜]) — 대시보드: 결석부(당일 확인) · 확인 안 한 지난 것 · 다가오는 7일 · 재원 안 적은 학생 · 오래 채점하지 않은 교재
   결석부는 학생 · 날마다 하나. 나중에 학부모 모드(종성)에서 학부모가 넣은 것도 여기로 들어온다(source = parent). */
const AK = { absent: ["결석", "x"], absent_maybe: ["결석 예정", "u"], late: ["지각", "u"], late_maybe: ["지각 예정", "u"], early_maybe: ["조퇴 예정", "u"], no_contact: ["연락 없음", "x"] };
const CHK = { came: "왔음", absent: "안 옴", late: "늦음" };
const DOW = "일월화수목금토";
const dayLabel = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일 (${DOW[new Date(d + "T00:00:00Z").getUTCDay()]})`;
const shiftDay = (d, k) => new Date(Date.parse(d + "T00:00:00Z") + k * 86400000).toISOString().slice(0, 10);
const attWarn = `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>결석부 표가 DB에 아직 없어요.</b> <span class="small">적으려면 supabase/2026-11_tt_attendance.sql 을 넣어야 해요.</span></div>`;
const akSeg = (v) => `<span class="seg akseg">${Object.entries(AK).map(([k, [t]]) => `<button type="button" data-v="${k}" class="${v === k ? "on" : ""}">${t}</button>`).join("")}</span>`;
function attRow(r, { withDay = false, withName = true } = {}) {
  return `<tr data-att="${r.id}">${withDay ? `<td class="nowrap"><b>${md(r.day)}</b> <span class="sub small">${DOW[new Date(r.day + "T00:00:00Z").getUTCDay()]}</span></td>` : ""}
    ${withName ? `<td class="nowrap"><a href="#/tt/students/${r.sid}"><b>${esc(r.name)}</b></a>${r.source === "parent" ? ` <span class="tag open" title="학부모가 넣음">학부모</span>` : ""}</td>` : ""}
    <td class="nowrap"><span class="tag ${AK[r.kind][1]}">${AK[r.kind][0]}</span></td><td class="small">${esc(r.reason || "")}</td>
    <td><span class="seg attchk" title="그날 확인 — 다시 누르면 지움">${Object.entries(CHK).map(([v, t]) => `<button type="button" data-chk="${v}" class="${r.checked === v ? "on" : ""}">${t}</button>`).join("")}</span></td>
    <td class="nowrap"><button class="btn ghost small" data-attedit>고치기</button><button class="x" data-attdel title="지우기">×</button></td></tr>`;
}
const attTable = (rows, opt) => `<table class="t attt">${rows.map((r) => attRow(r, opt)).join("")}</table>`;
// 결석부 줄의 단추들(당일 확인 · 고치기 · 지우기) — 저장하면 다시 그림(알림에 되돌리기)
function bindAttRows(el, rows) {
  $$("tr[data-att]", el).forEach((tr) => {
    const r = rows.find((x) => x.id === +tr.dataset.att);
    if (!r) return;
    $$("[data-chk]", tr).forEach((b) => (b.onclick = async () => {
      const v = b.classList.contains("on") ? null : b.dataset.chk;
      try { const x = await api("attendance/" + r.id, { check: v }); undoToast(v ? `${r.name} · ${CHK[v]}` : `${r.name} · 확인을 지웠어요`, x.events); route(); } catch (e) { toast(e.message, 5000); }
    }));
    $("[data-attdel]", tr).onclick = async (e) => {
      if (!confirmInline(e.currentTarget)) return;
      try { const x = await api("attendance/" + r.id, { delete: true }); undoToast("결석부 기록을 지웠어요", x.events); route(); } catch (err) { toast(err.message, 5000); }
    };
    $("[data-attedit]", tr).onclick = async () => {
      let kind = r.kind, reason = r.reason || "";          // 창을 닫으면 내용이 지워지므로 고를 때마다 잡아 둠
      const v = await modal(`<h2>${esc(r.name)} · ${dayLabel(r.day)}</h2><div id="aeSeg">${akSeg(r.kind)}</div>
        <input class="tin" id="aeReason" value="${esc(r.reason || "")}" placeholder="사유" style="width:100%;margin-top:10px" autocomplete="off">`,
        [{ label: "그만두기", value: null, cls: "ghost" }, { label: "저장", value: 1 }],
        { onOpen: (box) => {
          $$("#aeSeg button", box).forEach((b) => (b.onclick = () => { $$("#aeSeg button", box).forEach((x) => x.classList.toggle("on", x === b)); kind = b.dataset.v; }));
          $("#aeReason", box).oninput = (e) => { reason = e.target.value; };
        } });
      if (!v) return;
      try { const x = await api("attendance/" + r.id, { kind, reason }); undoToast("결석부를 고쳤어요", x.events); route(); } catch (e) { toast(e.message, 5000); }
    };
  });
}
// 결석부 적기 칸 — students: [{id, name, active}] · fixedSid 가 있으면 그 학생(학생 화면)
function attFormHtml(students, day, fixedSid = null) {
  return `<div class="attform">
    ${fixedSid ? "" : `<select class="tin" data-af="sid"><option value="">학생 고르기…</option>${students.filter((s) => s.active).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}
      ${students.some((s) => !s.active) ? `<optgroup label="쉬는 중">${students.filter((s) => !s.active).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</optgroup>` : ""}</select>`}
    <input type="date" class="tin" data-af="day" value="${day}">
    ${akSeg("")}
    <input class="tin" data-af="reason" placeholder="사유 (예: 감기, 학교 행사)" autocomplete="off">
    <button class="btn" data-af="go">적기</button></div>`;
}
function bindAttForm(el, fixedSid = null) {
  const f = $(".attform", el);
  if (!f) return;
  let kind = "";
  $$(".akseg button", f).forEach((b) => (b.onclick = () => { $$(".akseg button", f).forEach((x) => x.classList.toggle("on", x === b)); kind = b.dataset.v; }));
  $('[data-af="go"]', f).onclick = async () => {
    const sid = fixedSid || +$('[data-af="sid"]', f).value;
    if (!sid) return toast("학생을 골라 주세요");
    if (!kind) return toast("결석 · 지각 · 조퇴 중에서 골라 주세요");
    try {
      const x = await api("attendance", { sid, day: $('[data-af="day"]', f).value || todayStr(), kind, reason: $('[data-af="reason"]', f).value });
      undoToast(x.events && x.events.length ? "결석부에 적었어요" : "바뀐 것이 없어요", x.events); route();
    } catch (e) { toast(e.message, 5000); }
  };
}
async function viewToday(date) {
  const [d, al] = await Promise.all([api("today" + (date ? "?date=" + encodeURIComponent(date) : "")), date ? null : api("alerts?unseen=1&limit=6").catch(() => null)]);
  const isToday = d.date === d.today;
  const flagged = (d.need_month || []);
  const ask = d.ask || { open: 0, later: 0 };
  view.innerHTML = `<h1>${isToday ? "오늘" : "그날"} <span class="sub">${dayLabel(d.date)}</span></h1>
    ${d.ok ? "" : attWarn}
    ${al && al.unseen ? `<div id="tAlerts"><div class="row" style="justify-content:space-between;margin:0 2px 8px"><h2 style="margin:0">안 본 알림 ${al.unseen} <span class="sub small">방학 숙제</span></h2><a class="btn ghost small" href="#/tt/alerts">모두 보기</a></div>${al.rows.map(alertRow).join("")}</div>` : ""}
    ${ask.open || ask.later ? `<div class="card" style="border-color:#fca5a5"><div class="row" style="justify-content:space-between"><h2 style="margin:0">물어볼 것 <span class="sub small">스캔본 분석에서 Claude가 여쭙는 것</span></h2>
      <div class="row">${ask.open ? `<a class="btn" href="#/tt/ask/open">확인할 것 ${ask.open}</a>` : ""}${ask.later ? `<a class="btn ghost" href="#/tt/ask/later">이유 몰아 적기 ${ask.later}</a>` : ""}</div></div></div>` : ""}
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">결석부 <span class="sub small">${isToday ? "오늘" : md(d.date)} 결석 · 지각 · 조퇴 — 그날 「왔음 · 안 옴 · 늦음」으로 확인해요</span></h2>
        <div class="row"><a class="btn ghost small" href="#/tt/today/${shiftDay(d.date, -1)}">◀ ${md(shiftDay(d.date, -1))}</a>${isToday ? "" : `<a class="btn ghost small" href="#/tt/today">오늘</a>`}<a class="btn ghost small" href="#/tt/today/${shiftDay(d.date, 1)}">${md(shiftDay(d.date, 1))} ▶</a></div></div>
      ${d.day_rows.length ? `<div id="tDay" style="margin-top:8px">${attTable(d.day_rows)}</div>` : `<div class="empty">${isToday ? "오늘" : "이날"} 적힌 결석 · 지각이 없어요</div>`}
      <div id="tForm" style="margin-top:12px"><b class="small">결석부 적기</b>${attFormHtml(d.students, d.date)}</div></div>
    ${d.unchecked.length ? `<div class="card" style="border-color:#fcd34d"><h2>확인 안 한 지난 결석부 <span class="sub small">예정 · 연락 없음으로 적고 그날 확인하지 않은 것</span></h2><div id="tUn">${attTable(d.unchecked, { withDay: true })}</div></div>` : ""}
    ${d.upcoming.length ? `<div class="card"><h2>다가오는 7일</h2><div id="tUp">${attTable(d.upcoming, { withDay: true })}</div></div>` : ""}
    ${flagged.length ? `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">재원을 안 적은 학생 <span class="sub small">${monthLabel(d.this_month)}</span></h2><a class="btn small" href="#/tt/students/month">재원 · 원비 적기</a></div>
      <div class="chips" style="margin-top:8px">${flagged.map((s) => `<a class="chip" style="text-decoration:none" href="#/tt/students/${s.id}">${esc(s.name)} ${monthTag(s, d.this_month)}</a>`).join("")}</div></div>` : ""}
    ${d.stale_books.length ? `<div class="card"><h2>오래 채점하지 않은 교재 <span class="sub small">마지막 채점에서 ${IDLE_Y}일 넘게</span></h2><table class="t">
      ${d.stale_books.slice(0, 15).map((x) => `<tr class="click" data-href="#/tt/books/${x.code}"><td><b>${esc(x.name)}</b></td><td>${esc(x.book)}</td><td>${idleTag(x)}</td></tr>`).join("")}</table></div>` : ""}
    <div class="card"><details${store.get("todayRecent", false) ? " open" : ""} id="tRecentD"><summary><b>지난 30일 결석부</b> <span class="sub small">${d.recent.length}건</span></summary>
      ${d.recent.length ? `<div id="tRecent" style="margin-top:8px">${attTable(d.recent, { withDay: true })}</div>` : `<div class="empty">없어요</div>`}</details></div>`;
  bindRows(view);
  if ($("#tAlerts")) bindAlertRows($("#tAlerts"), () => route());
  for (const [id, rows] of [["#tDay", d.day_rows], ["#tUn", d.unchecked], ["#tUp", d.upcoming], ["#tRecent", d.recent]]) if ($(id)) bindAttRows($(id), rows);
  bindAttForm($("#tForm"));
  $("#tRecentD").addEventListener("toggle", (e) => store.set("todayRecent", e.target.open));
}
// 학생 화면의 결석부 카드
function attCard(d) {
  if (d.att_ok === false) return attWarn;
  const rows = d.attendance || [];
  return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">결석부 <span class="sub small">지난 120일 · 앞으로 60일</span></h2><a class="btn ghost small" href="#/tt/today">오늘 화면</a></div>
    ${rows.length ? `<div id="sAtt" style="margin-top:8px">${attTable(rows, { withDay: true, withName: false })}</div>` : `<div class="empty">적힌 결석 · 지각이 없어요</div>`}
    <div id="sAttForm" style="margin-top:10px">${attFormHtml([], todayStr(), d.student.id)}</div></div>`;
}
function bindAttCard(d) {
  if ($("#sAtt")) bindAttRows($("#sAtt"), (d.attendance || []).map((r) => ({ ...r, name: d.student.name })));
  if ($("#sAttForm")) bindAttForm($("#sAttForm"), d.student.id);
}

/* ───────────────────────── 재원 · 원비 (#/tt/students/month[/YYYY-MM]) — 학생 · 달마다 다님 · 휴원 · 그만둠 + 원비, 매출 = 다님 원비 합.
   선생님이 매월 직접 적는다. 이번 달을 안 적었으면 노랑, 지난달부터 비었으면 빨강. 적을 때마다 업무 기록(되돌리기). */
const MST = { attend: "다님", pause: "휴원", quit: "그만둠" };
const ymLabel = (m) => `${String(m).slice(0, 4)}년 ${+String(m).slice(5, 7)}월`;
const monthWarn = `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>재원 · 원비 표가 DB에 아직 없어요.</b> <span class="small">적으려면 supabase/2026-11_tt_student_months.sql 을 넣어야 해요.</span></div>`;
function monthTag(m, cur) {
  if (!m) return `<span class="muted small">-</span>`;
  if (m.status) return `<span class="tag ${m.status === "attend" ? "done" : m.status === "pause" ? "pause" : ""}">${MST[m.status]}</span>${m.status === "attend" && m.fee != null ? ` <span class="sub small">${fmtMan(m.fee)}</span>` : ""}`;
  if (m.quit) return `<span class="tag" title="${monthLabel(m.last_month)}에 그만둠">그만둠 · ${monthLabel(m.last_month)}</span>`;
  if (m.flag === "r") return `<span class="tag mflag r" title="이번 달과 지난달 재원을 안 적었어요">${m.last_month ? monthLabel(addMonths(m.last_month, 1)) + "부터 " : ""}안 적음</span>`;
  if (m.flag === "y") return `<span class="tag mflag y" title="이번 달 재원을 안 적었어요">${monthLabel(cur)} 안 적음</span>`;
  return `<span class="muted small">-</span>`;
}
const flagMsg = (m, cur) => (!m || !m.flag ? "" : m.flag === "r" ? `${m.last_month ? monthLabel(addMonths(m.last_month, 1)) + "부터 " : ""}재원을 안 적었어요 — ${monthLabel(cur)} 것을 적어 주세요` : `${monthLabel(cur)} 재원을 아직 안 적었어요`);
const msegHtml = (v) => `<span class="seg mseg">${Object.entries(MST).map(([k, t]) => `<button type="button" data-v="${k}" class="${v === k ? "on" : ""}">${t}</button>`).join("")}</span>`;
// 주당 횟수 고르기(주2 · 주3 …) — 그달 원비표에 있는 횟수
const pwHtml = (opts, v) => `<span class="seg mseg pwseg">${opts.map((n) => `<button type="button" data-v="${n}" class="${Number(v) === n ? "on" : ""}">주${n}</button>`).join("")}</span>`;
// 상태 고르기: 누르면 그것, 고른 것을 다시 누르면 비움(저장하면 그달 기록을 지움)
function bindMseg(el, onChange) {
  $$("button", el).forEach((b) => (b.onclick = () => {
    const on = b.classList.contains("on");
    $$("button", el).forEach((x) => x.classList.remove("on"));
    if (!on) b.classList.add("on");
    onChange(on ? "" : b.dataset.v);
  }));
}
const msegVal = (el) => ((el && $("button.on", el)) || { dataset: { v: "" } }).dataset.v;
const pwVal = (el) => { const v = msegVal(el); return v ? +v : null; };
const setSeg = (el, v) => { if (el) $$("button", el).forEach((b) => b.classList.toggle("on", v != null && v !== "" && b.dataset.v === String(v))); };
const stEl = (box) => $(".mseg:not(.pwseg)", box), pwEl = (box) => $(".pwseg", box);
// 원비 칸 밑 한 줄 — 원비표 값과 같은지(다님일 때만)
function feeHint(plans, month, grade, pw, feeText, status, prev) {
  if (status !== "attend" || !(plans || []).length) return "";
  const gk = gradeKey(grade);
  if (!gk) return `<span class="muted">학년(「${esc(grade || "없음")}」)을 못 읽어 원비표를 못 봐요</span>`;
  if (!pw) return `<span class="muted">주당 횟수를 고르면 원비표로 채워요</span>`;
  const p = feeFor(plans, month, gk, pw);
  if (!p) return `<span class="muted">${monthLabel(month)} 원비표에 ${gk} 주${pw}회가 없어요</span>`;
  const f = parseFee(feeText), diff = f != null && !Number.isNaN(f) && f !== p.fee;
  const asPrev = diff && prev && prev.fee === f ? " · 지난달 원비 그대로" : "";
  return `원비표 ${esc(p.level)} 주${pw} ${fmtMan(p.fee)}${diff ? ` · <b class="warn-t">다름</b>${asPrev}` : ""}`;
}
async function monthView(m) {
  const d = await api("months" + (m ? "?month=" + encodeURIComponent(m) : ""));
  const cur = d.month, prevM = addMonths(cur, -1), nextM = addMonths(cur, 1), t = d.totals;
  const pwOn = d.per_week_ok !== false;
  let showQuit = store.get("monthQuit", false);
  const hiddenQuit = (s) => !s.row && s.quit;
  const nNeed = d.students.filter((s) => s.flag).length;
  const prevTxt = (x) => `${MST[x.status]}${x.per_week ? ` 주${x.per_week}` : ""}${x.fee != null ? ` <span class="sub">${fmtMan(x.fee)}</span>` : ""}`;
  view.innerHTML = `<h1>재원 · 원비 <span class="sub">${ymLabel(cur)}</span></h1>
    ${d.ok ? "" : monthWarn}
    <div class="card"><div class="row" style="justify-content:space-between">
      <div class="row"><a class="btn ghost small" href="#/tt/students/month/${prevM.slice(0, 7)}">◀ ${monthLabel(prevM)}</a><b style="font-size:18px">${ymLabel(cur)}</b>
        <a class="btn ghost small" href="#/tt/students/month/${nextM.slice(0, 7)}">${monthLabel(nextM)} ▶</a>${cur !== d.this_month ? `<a class="btn ghost small" href="#/tt/students/month">이번 달로</a>` : ""}</div>
      <div class="gsum"><span class="n o">다님 ${t.attend}</span><span class="n">휴원 ${t.pause}</span><span class="n">그만둠 ${t.quit}</span>
        <span class="n">매출 ${fmtWon(t.revenue)}</span>${t.no_fee ? `<span class="n x" title="다님인데 원비를 안 적은 학생">원비 안 적음 ${t.no_fee}</span>` : ""}</div></div>
      ${nNeed ? `<p class="small warn-t" style="margin:8px 0 0"><b>${monthLabel(cur)} 재원을 아직 안 적은 학생 ${nNeed}명</b> — 노랑은 이번 달만, 빨강은 지난달부터 비었어요</p>` : ""}</div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">학생마다 <span class="sub small">다님 · 휴원 · 그만둠${pwOn ? ", 주당 횟수" : ""}과 그달 원비(30만 · 300000)</span></h2>
      <div class="row"><button class="btn ghost small" id="mCopy" title="이 달을 안 적은 학생을 지난달 상태 · 주당 횟수로 채워요. 원비는 원비표가 바뀐 달이면 새 원비표로(저장해야 들어가요)">안 적은 학생을 지난달과 같게</button>
        <label class="small nowrap"><input type="checkbox" id="mQuit"${showQuit ? " checked" : ""}> 그만둔 학생도 보기</label></div></div>
      <div class="tscroll"><table class="t mtab" style="margin-top:8px"><tr><th>학생</th><th>지난달</th><th>${monthLabel(cur)}</th>${pwOn ? "<th>주당</th>" : ""}<th>원비</th><th>메모</th></tr>
      ${d.students.map((s) => `<tr data-sid="${s.id}" data-q="${hiddenQuit(s) ? 1 : 0}" class="${s.flag ? "mflag-" + s.flag : ""}" data-is="${s.row ? s.row.status : ""}" data-if="${s.row && s.row.fee != null ? s.row.fee : ""}" data-ip="${s.row && s.row.per_week ? s.row.per_week : ""}" data-in="${esc(s.row ? s.row.note : "")}"${hiddenQuit(s) && !showQuit ? " hidden" : ""}>
        <td><a href="#/tt/students/${s.id}"><b>${esc(s.name)}</b></a>${s.grade ? ` <span class="sub small">${esc(s.grade)}</span>` : ""}${s.flag ? `<div>${monthTag(s, cur)}</div>` : ""}</td>
        <td class="small">${s.prev ? prevTxt(s.prev) : `<span class="muted">-</span>`}</td>
        <td>${msegHtml(s.row ? s.row.status : "")}</td>
        ${pwOn ? `<td>${pwHtml(perWeekOpts(d.plans, cur, [s.row && s.row.per_week, s.prev && s.prev.per_week]), s.row ? s.row.per_week : null)}</td>` : ""}
        <td><input class="tin fee" value="${s.row && s.row.fee != null ? s.row.fee.toLocaleString("ko-KR") : ""}" placeholder="${s.prev && s.prev.fee != null ? fmtMan(s.prev.fee) : "예: 30만"}" autocomplete="off"><div class="fhint small sub"></div></td>
        <td><input class="tin mnote" value="${esc(s.row ? s.row.note : "")}" placeholder="메모" autocomplete="off"></td></tr>`).join("")}</table></div>
      <div class="row" style="margin-top:12px"><button class="btn big" id="mSave">저장</button><span class="sub small" id="mNote"></span></div></div>
    <div class="card"><h2>달마다 <span class="sub small">매출 = 그달 「다님」 학생 원비의 합</span></h2><div class="tscroll"><table class="t mhist"><tr><th>달</th><th>다님</th><th>휴원</th><th>그만둠</th><th>매출</th><th>원비 안 적음</th></tr>
      ${d.history.map((h) => `<tr class="click${h.month === cur ? " sel" : ""}" data-href="#/tt/students/month/${h.month.slice(0, 7)}"><td><b>${ymLabel(h.month)}</b></td><td>${h.attend}</td><td>${h.pause}</td><td>${h.quit}</td>
        <td>${h.entered ? fmtWon(h.revenue) : `<span class="muted">-</span>`}</td><td>${h.no_fee || ""}</td></tr>`).join("")}</table></div></div>
    ${feeCard(d)}`;
  bindRows(view);
  bindFeeCard(d);
  const rows = () => $$("tr[data-sid]", view);
  const stu = (tr) => d.students.find((x) => x.id === +tr.dataset.sid);
  const feeOk = (inp) => { const f = parseFee(inp.value); const bad = Number.isNaN(f) || (f != null && f > 100000000); inp.classList.toggle("bad", bad); return !bad; };
  const pwOf = (tr) => (pwOn ? pwVal(pwEl(tr)) : null);
  const hint = (tr) => { const s = stu(tr); $(".fhint", tr).innerHTML = feeHint(d.plans, cur, s.grade, pwOf(tr), $("input.fee", tr).value, msegVal(stEl(tr)), s.prev); };
  // 원비 채우기: 칸이 비었거나 방금 자동으로 채운 값 그대로일 때만(손으로 적은 원비는 그대로)
  const fill = (tr) => {
    const s = stu(tr), fi = $("input.fee", tr), v = fi.value.trim(), auto = tr.dataset.auto;
    if (msegVal(stEl(tr)) === "attend" && (!v || (auto && parseFee(v) === +auto))) {
      const sg = suggestFee(d.plans, cur, gradeKey(s.grade), pwOf(tr), s.prev);
      if (sg) { fi.value = sg.fee.toLocaleString("ko-KR"); tr.dataset.auto = sg.fee; feeOk(fi); }
    }
    hint(tr);
  };
  const changed = () => rows().map((tr) => {
    const st = msegVal(stEl(tr)), fee = $("input.fee", tr).value.trim(), note = $("input.mnote", tr).value.trim();
    const f = parseFee(fee), f0 = tr.dataset.if === "" ? null : +tr.dataset.if;
    const pw = pwOf(tr), pw0 = tr.dataset.ip === "" ? null : +tr.dataset.ip;
    if (st === tr.dataset.is && (st === "" || (f === f0 && note === tr.dataset.in && (!pwOn || pw === pw0)))) return null;
    return { sid: +tr.dataset.sid, status: st, fee, note, ...(pwOn ? { per_week: pw } : {}) };
  }).filter(Boolean);
  const note = () => { const n = changed().length; $("#mNote").textContent = n ? `바꾼 학생 ${n}명` : ""; };
  rows().forEach((tr) => {
    const s = stu(tr);
    bindMseg(stEl(tr), (v) => {
      if (v === "attend" && pwOn && !pwOf(tr) && s.prev && s.prev.per_week) setSeg(pwEl(tr), s.prev.per_week);       // 다님을 고르면 지난달 주당 횟수 · 원비표(없으면 지난달) 원비
      fill(tr); note();
    });
    if (pwOn) bindMseg(pwEl(tr), () => { fill(tr); note(); });
    $("input.fee", tr).oninput = (e) => { delete tr.dataset.auto; feeOk(e.target); hint(tr); note(); };
    $("input.mnote", tr).oninput = note;
    hint(tr);
  });
  $("#mQuit").onchange = (e) => { showQuit = e.target.checked; store.set("monthQuit", showQuit); rows().forEach((tr) => { if (tr.dataset.q === "1") tr.hidden = !showQuit; }); };
  $("#mCopy").onclick = () => {
    let n = 0, nNew = 0;
    rows().forEach((tr) => {
      const s = stu(tr);
      if (tr.hidden || msegVal(stEl(tr)) || !s.prev) return;
      setSeg(stEl(tr), s.prev.status);
      if (pwOn && s.prev.per_week) setSeg(pwEl(tr), s.prev.per_week);
      const fi = $("input.fee", tr);
      if (!fi.value.trim()) {
        if (s.prev.status === "attend") {
          const sg = suggestFee(d.plans, cur, gradeKey(s.grade), pwOf(tr), s.prev);
          if (sg) { fi.value = sg.fee.toLocaleString("ko-KR"); tr.dataset.auto = sg.fee; if (s.prev.fee != null && sg.fee !== s.prev.fee) nNew++; }
        } else if (s.prev.fee != null) fi.value = s.prev.fee.toLocaleString("ko-KR");
      }
      hint(tr);
      n++;
    });
    note();
    toast(n ? `${n}명을 지난달과 같게 채웠어요${nNew ? ` (원비표가 바뀌어 ${nNew}명은 새 원비로)` : ""} — 「저장」을 눌러야 들어가요` : "지난달 기록이 있는 안 적은 학생이 없어요", 5000);
  };
  $("#mSave").onclick = async () => {
    const bad = $$("input.fee", view).filter((x) => !feeOk(x));
    if (bad.length) { bad[0].focus(); return toast("원비는 300000 · 30만 처럼 적어 주세요", 4000); }
    const list = changed();
    if (!list.length) return toast("바꾼 것이 없어요");
    $("#mSave").disabled = true;
    try { const r = await api("months", { month: cur, rows: list }); undoToast(`${r.n || list.length}명 저장했어요`, r.events); route(); }
    catch (e) { toast(e.message, 5000); $("#mSave").disabled = false; }
  };
}
// ── 원비표 카드 — 언제부터 · 대상 · 학년 · 수업 길이 · 주당 횟수마다 원비. 「고치기」 · 「새 원비표」(저장하면 업무 기록 · 되돌리기)
const fmtMin = (m) => (m % 60 === 0 ? `${m / 60}시간` : m > 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`);
function feeLevels(ps) {             // 대상마다 한 줄 {level, grades, minutes, fees: {주당: 원비}}
  const by = new Map();
  for (const p of ps) {
    if (!by.has(p.level)) by.set(p.level, { level: p.level, grades: p.grades || [], minutes: p.minutes ?? null, fees: {} });
    by.get(p.level).fees[p.per_week] = p.fee;
  }
  const ord = (g) => (g && g.length ? "초중고".indexOf(g[0][0]) * 10 + +g[0].slice(1) : 99);
  return [...by.values()].sort((a, b) => ord(a.grades) - ord(b.grades));
}
function feeCard(d) {
  if (d.fees_ok === false) return `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>원비표 표가 DB에 아직 없어요.</b> <span class="small">supabase/2026-11_tt_fee_plans.sql 을 넣으면 학년 · 주당 횟수로 원비를 채워요.</span></div>`;
  const plans = d.plans || [];
  const starts = [...new Set(plans.map((p) => p.start_month))].sort().reverse();
  const act = planStart(plans, d.month);
  const setHtml = (st) => {
    const ps = plans.filter((p) => p.start_month === st), pws = [...new Set(ps.map((p) => +p.per_week))].sort((a, b) => a - b);
    return `<div class="fpset" data-st="${st}"><div class="row" style="justify-content:space-between;margin-top:12px"><div><b>${ymLabel(st)}부터</b>${st === act ? ` <span class="tag done">${monthLabel(d.month)}에 씀</span>` : ""}</div>
      <button class="btn ghost small" data-fpedit="${st}">고치기</button></div>
      <table class="t" style="margin-top:6px"><tr><th>대상</th><th>학년</th><th>수업</th>${pws.map((n) => `<th>주${n}회</th>`).join("")}</tr>
      ${feeLevels(ps).map((l) => `<tr><td><b>${esc(l.level)}</b></td><td>${esc(fmtGrades(l.grades))}</td><td class="small">${l.minutes ? fmtMin(l.minutes) : `<span class="muted">-</span>`}</td>${pws.map((n) => `<td>${l.fees[n] != null ? fmtMan(l.fees[n]) : `<span class="muted">-</span>`}</td>`).join("")}</tr>`).join("")}</table></div>`;
  };
  return `<div class="card" id="feeCard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">원비표 <span class="sub small">다님을 고르면 학년 · 주당 횟수로 원비 칸을 채워요(고쳐 써도 돼요)</span></h2>
    <button class="btn ghost small" id="fpNew">새 원비표</button></div>
    <div id="fpEdit"></div>
    ${starts.length ? starts.map(setHtml).join("") : `<div class="empty" style="margin-top:8px">원비표가 없어요 — 「새 원비표」로 만들어요</div>`}</div>`;
}
function bindFeeCard(d) {
  if (!$("#feeCard")) return;
  const plans = d.plans || [];
  let state = null;
  const box = $("#fpEdit");
  const read = () => {
    if (!state) return;
    if (!$("#fpStart", box).disabled) state.start = $("#fpStart", box).value ? $("#fpStart", box).value + "-01" : "";
    state.rows = $$("tr[data-fpr]", box).map((tr) => ({ level: $('[data-k="level"]', tr).value, grades: $('[data-k="grades"]', tr).value, minutes: $('[data-k="minutes"]', tr).value,
      fees: Object.fromEntries($$("[data-pw]", tr).map((x) => [x.dataset.pw, x.value])) }));
  };
  const draw = () => {
    const S = state;
    box.innerHTML = `<div class="fpedit"><h2 style="margin:12px 0 6px">${S.edit ? `${ymLabel(S.edit)}부터 원비표 고치기` : "새 원비표"}</h2>
      <div class="row"><label class="small">언제부터 <input type="month" class="tin" id="fpStart" value="${S.start ? S.start.slice(0, 7) : ""}"${S.edit ? " disabled" : ""} style="min-width:0;width:160px"></label>
        ${S.edit ? "" : `<span class="sub small">그달부터 다음 원비표 전까지 써요${S.from ? ` · ${ymLabel(S.from)}부터 원비표를 본떠 채웠어요` : ""}</span>`}</div>
      <div class="tscroll"><table class="t" style="margin-top:8px"><tr><th>대상</th><th>학년 <span class="sub small">(초1-4 · 중등)</span></th><th>수업(분)</th>${S.pws.map((n) => `<th class="nowrap">주${n}회 <button type="button" class="x" data-fpdelpw="${n}" title="주${n}회 칸 빼기">×</button></th>`).join("")}<th></th></tr>
      ${S.rows.map((r, i) => `<tr data-fpr="${i}"><td><input class="tin" data-k="level" value="${esc(r.level)}" placeholder="예: 초5-6" style="min-width:0;width:110px"></td>
        <td><input class="tin" data-k="grades" value="${esc(r.grades)}" placeholder="초5-6" style="min-width:0;width:110px"></td>
        <td><input class="tin" data-k="minutes" value="${esc(String(r.minutes ?? ""))}" placeholder="180" inputmode="numeric" style="min-width:0;width:70px"></td>
        ${S.pws.map((n) => `<td><input class="tin" data-pw="${n}" value="${esc(r.fees[n] || "")}" placeholder="예: 30만" style="min-width:0;width:100px"></td>`).join("")}
        <td><button type="button" class="btn ghost small" data-fpdel="${i}">빼기</button></td></tr>`).join("")}</table></div>
      <div class="row" style="margin-top:8px"><button type="button" class="btn ghost small" id="fpAddRow">+ 대상</button>
        <span class="small nowrap">주 <input class="tin" id="fpPwN" inputmode="numeric" style="min-width:0;width:48px">회 <button type="button" class="btn ghost small" id="fpAddPw">+ 칸</button></span></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="fpSave">저장</button><button class="btn ghost" id="fpCancel">그만두기</button>
        ${S.edit ? `<button class="btn ghost small warn-t" id="fpDrop" title="이 원비표를 지워요(업무 기록에서 되돌릴 수 있어요)">이 원비표 지우기</button>` : ""}</div></div>`;
    $$('[data-k="grades"]', box).forEach((x) => (x.oninput = () => x.classList.toggle("bad", !!x.value.trim() && !parseGrades(x.value))));
    $$("[data-pw]", box).forEach((x) => (x.oninput = () => { const f = parseFee(x.value); x.classList.toggle("bad", Number.isNaN(f)); }));
    $$("[data-fpdel]", box).forEach((b) => (b.onclick = () => { read(); S.rows.splice(+b.dataset.fpdel, 1); if (!S.rows.length) S.rows.push(blankRow()); draw(); }));
    $$("[data-fpdelpw]", box).forEach((b) => (b.onclick = () => { read(); S.pws = S.pws.filter((n) => n !== +b.dataset.fpdelpw); draw(); }));
    $("#fpAddRow", box).onclick = () => { read(); S.rows.push(blankRow()); draw(); };
    $("#fpAddPw", box).onclick = () => {
      const n = +$("#fpPwN", box).value;
      if (!Number.isInteger(n) || n < 1 || n > 7) return toast("주당 횟수는 1 ~ 7");
      read(); if (!S.pws.includes(n)) S.pws = [...S.pws, n].sort((a, b) => a - b); draw();
    };
    $("#fpCancel", box).onclick = () => { state = null; box.innerHTML = ""; };
    $("#fpSave", box).onclick = () => save();
    if ($("#fpDrop", box)) $("#fpDrop", box).onclick = async () => {
      try { const r = await api("feeplans", { start_month: S.edit, rows: [] }); undoToast(`${ymLabel(S.edit)}부터 원비표를 지웠어요`, r.events); route(); }
      catch (e) { toast(e.message, 5000); }
    };
    box.scrollIntoView({ block: "nearest" });
  };
  const blankRow = () => ({ level: "", grades: "", minutes: "", fees: {} });
  const open = (edit) => {
    const from = edit || planStart(plans, "9999-12-01");
    const ps = from ? plans.filter((p) => p.start_month === from) : [];
    const pws = ps.length ? [...new Set(ps.map((p) => +p.per_week))].sort((a, b) => a - b) : [2, 3];
    const rows = feeLevels(ps).map((l) => ({ level: l.level, grades: fmtGrades(l.grades), minutes: l.minutes ?? "",
      fees: Object.fromEntries(pws.map((n) => [n, l.fees[n] != null ? l.fees[n].toLocaleString("ko-KR") : ""])) }));
    state = { edit: edit || null, from: edit ? null : from, start: edit || addMonths(d.this_month, 1), pws, rows: rows.length ? rows : [blankRow()] };
    draw();
  };
  const save = async () => {
    read();
    const S = state;
    if (!/^\d{4}-\d{2}-01$/.test(S.start || "")) return toast("언제부터인지 달을 골라 주세요");
    if (!S.edit && plans.some((p) => p.start_month === S.start)) return toast(`${ymLabel(S.start)}부터 원비표가 이미 있어요 — 그 원비표의 「고치기」로 고쳐 주세요`, 5000);
    const out = [];
    for (const r of S.rows) {
      const level = r.level.trim(), has = S.pws.some((n) => String(r.fees[n] || "").trim());
      if (!level && !r.grades.trim() && !has) continue;          // 빈 줄
      if (!level) return toast("대상 이름을 적어 주세요(예: 초5-6)");
      const gs = parseGrades(r.grades);
      if (!gs) return toast(`${level}: 학년을 「초1-4」 · 「중등」 · 「고1 고2」처럼 적어 주세요`, 5000);
      const min = String(r.minutes ?? "").trim();
      if (min && !(/^\d+$/.test(min) && +min >= 10 && +min <= 600)) return toast(`${level}: 수업 길이는 분으로(10 ~ 600)`);
      for (const n of S.pws) {
        const v = String(r.fees[n] || "").trim();
        if (!v) continue;
        const f = parseFee(v);
        if (f == null || Number.isNaN(f)) return toast(`${level} 주${n}회: 원비는 300000 · 30만 처럼 적어 주세요`, 5000);
        out.push({ level, grades: gs, per_week: n, minutes: min ? +min : null, fee: f });
      }
    }
    if (!out.length) return toast("원비를 하나 이상 적어 주세요");
    try {
      const r = await api("feeplans", { start_month: S.start, rows: out });
      undoToast(r.events.length ? `${ymLabel(S.start)}부터 원비표를 저장했어요` : "바뀐 것이 없어요", r.events);
      route();
    } catch (e) { toast(e.message, 5000); }
  };
  $("#fpNew").onclick = () => open(null);
  $$("[data-fpedit]", $("#feeCard")).forEach((b) => (b.onclick = () => open(b.dataset.fpedit)));
}
// 학생 화면의 재원 · 원비 카드 — 이번 달 상태 · 주당 횟수 · 원비를 바로 적고, 지난 달들을 보여 줌
function monthCard(d) {
  if (d.months_ok === false) return monthWarn;
  const m = d.month || {}, cur = d.this_month, now = (d.months || []).find((r) => r.month === cur) || null, prev = d.month_prev;
  const pwOn = d.per_week_ok !== false;
  const msg = flagMsg(m, cur);
  return `<div class="card mcard${m.flag ? " mflag-" + m.flag : ""}"><div class="row" style="justify-content:space-between"><h2 style="margin:0">재원 · 원비</h2><a class="btn ghost small" href="#/tt/students/month">달마다 보기 · 매출</a></div>
    ${msg ? `<p class="small" style="margin:6px 0 0"><b>${esc(msg)}</b></p>` : ""}
    <div class="row" style="margin-top:8px"><b>${monthLabel(cur)}</b><span id="smSeg">${msegHtml(now ? now.status : "")}</span>
      ${pwOn ? `<span id="smPw">${pwHtml(perWeekOpts(d.plans, cur, [now && now.per_week, prev && prev.per_week]), now ? now.per_week : null)}</span>` : ""}
      <input class="tin fee" id="smFee" value="${now && now.fee != null ? now.fee.toLocaleString("ko-KR") : ""}" placeholder="${prev && prev.fee != null ? "지난달 " + fmtMan(prev.fee) : "원비 (예: 30만)"}" autocomplete="off" style="width:150px;min-width:0">
      <input class="tin" id="smNote" value="${esc(now ? now.note : "")}" placeholder="메모" autocomplete="off" style="width:170px;min-width:0">
      <button class="btn" id="smSave">저장</button></div>
    <div class="small sub" id="smHint" style="margin-top:4px"></div>
    ${(d.months || []).length ? `<div class="chips" style="margin-top:8px">${d.months.slice(0, 12).map((r) => `<span class="chip mchip ${r.status}" title="${esc(r.note || "")}">${monthLabel(r.month)} ${MST[r.status]}${r.per_week ? " · 주" + r.per_week : ""}${r.fee != null ? " · " + fmtMan(r.fee) : ""}</span>`).join("")}</div>` : ""}</div>`;
}
function bindMonthCard(d) {
  if (!$("#smSave")) return;
  const s = d.student, prev = d.month_prev, cur = d.this_month;
  let auto = null;
  const st = () => msegVal($("#smSeg"));
  const pw = () => ($("#smPw") ? pwVal($("#smPw")) : null);
  const hint = () => { $("#smHint").innerHTML = feeHint(d.plans, cur, s.grade, pw(), $("#smFee").value, st(), prev); };
  const fill = () => {        // 원비 칸이 비었거나 방금 자동으로 채운 값이면 원비표(없으면 지난달)로
    const v = $("#smFee").value.trim();
    if (st() === "attend" && (!v || (auto != null && parseFee(v) === auto))) {
      const sg = suggestFee(d.plans, cur, gradeKey(s.grade), pw(), prev);
      if (sg) { $("#smFee").value = sg.fee.toLocaleString("ko-KR"); auto = sg.fee; $("#smFee").classList.remove("bad"); }
    }
    hint();
  };
  bindMseg($("#smSeg .mseg"), (v) => { if (v === "attend" && $("#smPw") && !pw() && prev && prev.per_week) setSeg($("#smPw .pwseg"), prev.per_week); fill(); });
  if ($("#smPw")) bindMseg($("#smPw .pwseg"), () => fill());
  $("#smFee").oninput = (e) => { auto = null; const f = parseFee(e.target.value); e.target.classList.toggle("bad", Number.isNaN(f)); hint(); };
  hint();
  $("#smSave").onclick = async () => {
    const f = parseFee($("#smFee").value);
    if (Number.isNaN(f)) return toast("원비는 300000 · 30만 처럼 적어 주세요", 4000);
    try {
      const r = await api("months", { month: d.this_month, rows: [{ sid: s.id, status: st(), fee: $("#smFee").value, note: $("#smNote").value, ...($("#smPw") ? { per_week: pw() } : {}) }] });
      undoToast(r.n ? `${monthLabel(d.this_month)} 재원을 적었어요` : "바뀐 것이 없어요", r.events); route();
    } catch (e) { toast(e.message, 5000); }
  };
}

/* ───────────────────────── 교재 (#/tt/books · #/tt/books/<교재 코드> · #/tt/books/day[/날짜])
   교재 하나를 학생마다 채점 기록 하나로 둔다(백엔드 options.textbook). 스캔본은 프린트와 같은 창(1 · 2 · 3차).
   교재 기록(tt_book_logs): 진도(그날 몇 쪽까지) · 채점한 날(몇 차 · 쪽) · 해설지 준 날 → 그대로 둔 날수 · 채점 기록이 없는 쪽(어림).
   분석(채점 표시 읽기 · 문항 · 정답 쌓기) · 포스트잇은 다음 단계에서 붙인다. */
const IDLE_Y = 14, IDLE_R = 30;          // 마지막 채점에서 14일 넘으면 노랑, 30일 넘으면 빨강
const md = (d) => (d ? String(d).slice(5).replace("-", "/") : "");
function bookWhere(p) {               // 교재(교재 자체나 학생 몫)면 그 교재 화면 주소, 아니면 null
  const b = p && p.options && p.options.textbook;
  return b ? "#/tt/books/" + (b.role === "master" ? p.code : b.master_code || "") : null;
}
function bookSub(b) { return [b.publisher, b.grade].filter(Boolean).map(esc).join(" · "); }
function bookScanBtn(x, title, name) {
  return x.gid ? `<button class="btn small ghost" data-scan="${x.gid}" data-r="${BOOK_R}" data-t="${esc(title)}" data-n="${esc(name)}" data-had="${x.n_scans || 0}" title="학생이 푼 교재 스캔본 올리기 · 받기 · 1·2·3차 표시">${scanLabel({ length: x.n_scans || 0 })}</button>` : "";
}
// 그대로 둔 날수 — 마지막 채점(채점 기록 · 스캔본 올린 날)부터, 채점이 없으면 붙인 날부터
function idleTag(x) {
  const n = x.idle_days ?? 0, cls = n >= IDLE_R ? " r" : n >= IDLE_Y ? " y" : "";
  if (x.never_graded) return `<span class="tag idle${cls}" title="붙인 날(${md(x.since)})부터 채점 기록이 없어요">채점 없음 · ${n}일</span>`;
  return `<span class="tag idle${cls}" title="마지막 채점 ${md(x.last_graded)}">${n ? `${n}일째 그대로` : "오늘 채점"}</span>`;
}
const progText = (x) => (x.last_solved ? `<b>${x.last_solved.page_to}쪽</b>까지 <span class="sub small">${md(x.last_solved.day)}</span>` : `<span class="muted small">없음</span>`);
const gradedText = (x) => (x.last_graded ? `${md(x.last_graded)} ${idleTag(x)}` : idleTag(x));
const solText = (x) => (x.solution ? `<span class="tag done" title="해설지를 준 날">해설지 ${md(x.solution.day)}</span>` : `<span class="muted small">안 줌</span>`);
const logsWarn = (ok) => (ok === false ? `<div class="card" style="background:#fffbeb;border-color:#fde68a"><b>교재 기록 표가 DB에 아직 없어요.</b> <span class="small">진도 · 채점한 날 · 해설지를 적으려면 supabase/2026-11_tt_book_logs.sql 을 넣어야 해요.</span></div>` : "");
function bookHowto() {
  return `<div class="card"><h2>스캔본 올리는 법 <span class="sub small">프린트와 같아요</span></h2><ol class="small" style="margin:0;padding-left:20px;line-height:1.8">
    <li>학생 이름 옆 「스캔본」을 눌러요.</li>
    <li>언제 스캔한 것인지(1차 · 2차 · 3차 채점 때 / 확실하지 않음)를 고르고, 파일(PDF · 사진)을 놓아요. 안드로이드에서는 「📷 vFlat으로 스캔」 → vFlat에서 「공유 → 강사도구」를 누르면 그 학생 교재로 저절로 올라와요.</li>
    <li>올린 스캔본은 받기 · 한 PDF로 보기 · 지우기 · 차수 바꾸기가 돼요.</li></ol>
    <p class="sub small" style="margin:8px 0 0">스캔본을 분석해 채점 · 정답을 쌓는 기능과 포스트잇은 다음에 붙여요.</p></div>`;
}
async function viewBooks(code, arg) {
  if (code === "day") return bookDayView(arg);
  if (code) return bookDetail(normCode(code));
  const [list, students] = await Promise.all([api("books"), api("students")]);
  const stale = list.flatMap((b) => b.students.filter((x) => x.active && (x.idle_days ?? 0) >= IDLE_Y).map((x) => ({ ...x, book: b })))
    .sort((a, b) => b.idle_days - a.idle_days);
  view.innerHTML = `<h1>교재</h1>
    ${logsWarn(list.length ? list[0].logs_ok : true)}
    <div class="card"><div class="row" style="justify-content:space-between"><div class="row"><a class="btn big" href="#/tt/books/day">수업 끝 진도 적기</a>
        <span class="sub small">학생들이 교재를 몇 쪽까지 풀었는지 한 번에 적어요</span></div>
      <div class="row"><span class="sub small">교재 기록 받기</span><a class="btn ghost small" href="/dl/books.json" download title="학생별 교재 · 진도 · 채점한 날 · 채점 기록이 없는 쪽 · 해설지 — 숙제 낼 때 Claude에게 주세요">JSON</a>
        <a class="btn ghost small" href="/dl/books.csv" download title="엑셀에서 여는 표">CSV</a></div></div></div>
    ${stale.length ? `<div class="card"><h2>오래 채점하지 않은 교재 <span class="sub small">마지막 채점에서 ${IDLE_Y}일 넘게 (다니는 학생만)</span></h2>
      <table class="t"><tr><th>학생</th><th>교재</th><th>마지막 채점</th><th>진도</th><th>해설지</th></tr>
      ${stale.map((x) => `<tr class="click" data-href="#/tt/books/${x.book.code}"><td><b>${esc(x.name)}</b></td><td>${esc(x.book.title)}</td><td>${gradedText(x)}</td><td>${progText(x)}</td><td>${solText(x)}</td></tr>`).join("")}</table></div>` : ""}
    <div class="card"><h2>교재 목록</h2>${list.length ? `<table class="t"><tr><th>교재</th><th>출판사 · 학년</th><th>학생 · 스캔본</th><th></th></tr>
      ${list.map((b) => `<tr class="click" data-href="#/tt/books/${b.code}"><td><b>${esc(b.title)}</b>${b.memo ? `<div class="small muted">${esc(b.memo)}</div>` : ""}</td><td class="small">${bookSub(b) || "-"}</td>
        <td><div class="chips">${b.students.map((x) => `<span class="bkst${x.active ? "" : " off"}">${esc(x.name)} ${idleTag(x)}${x.n_postits ? ` <a class="tag postit-t" href="#/tt/bookcopy/${x.code}" title="지금 틀린 문항">포스트잇 ${x.n_postits}</a>` : ""} ${bookScanBtn(x, b.title, x.name)}</span>`).join("") || `<span class="muted small">아직 없음</span>`}</div></td>
        <td><a class="btn small ghost nowrap" href="#/tt/books/${b.code}">학생 · 기록</a></td></tr>`).join("")}</table>` : `<div class="empty">아직 등록한 교재가 없어요</div>`}</div>
    <div class="card"><h2>교재 등록 <span class="sub small">학생마다 교재 하나에 스캔본 · 진도 · 채점 기록을 모아요</span></h2>
      <div class="opt">
        <label class="k">교재 이름</label><input class="tin" id="bTitle" placeholder="예: 개념원리 중2-1" autocomplete="off">
        <label class="k">출판사</label><input class="tin" id="bPub" placeholder="예: 개념원리" autocomplete="off">
        <label class="k">학년</label><input class="tin" id="bGrade" placeholder="예: 중2" autocomplete="off">
        <label class="k">메모</label><input class="tin" id="bMemo" placeholder="없어도 돼요" autocomplete="off">
        <label class="k">학생</label><div id="bStu"></div>
      </div>
      <div class="row" style="margin-top:10px"><button class="btn" id="bAdd">등록</button><span class="sub small">학생은 나중에 붙여도 돼요</span></div></div>
    ${bookHowto()}`;
  const chips = nameChips($("#bStu"), students);
  const btn = $("#bAdd");
  btn.onclick = async () => {
    const title = $("#bTitle").value.trim();
    if (!title) { toast("교재 이름을 넣어 주세요"); $("#bTitle").focus(); return; }
    btn.disabled = true;
    try {
      const r = await api("books", { title, publisher: $("#bPub").value, grade: $("#bGrade").value, memo: $("#bMemo").value, students: chips.get() });
      toast(`「${title}」 등록했어요${r.n_students ? ` · 학생 ${r.n_students}명` : ""}`);
      route();
    } catch (e) { toast(e.message, 4000); btn.disabled = false; }
  };
  bindRows(view);
  bindScanButtons(view);
}
const LOG_KIND = { solved: "진도", graded: "채점", solution: "해설지" };
function logLine(l) {
  const what = l.kind === "solved" ? `${l.pages ? esc(l.pages) + "쪽" : ""}${l.pages ? " · " : ""}<b>${l.page_to}쪽</b>까지`
    : l.kind === "graded" ? `${l.round ? l.round + "차 " : ""}${l.pages ? esc(l.pages) + "쪽" : "<span class='muted'>쪽 안 적음</span>"}` : "줌";
  return `<tr><td class="nowrap">${md(l.day)}</td><td><span class="tag ${l.kind === "graded" ? "open" : l.kind === "solution" ? "done" : "ses"}">${LOG_KIND[l.kind]}</span></td><td>${what}</td>
    <td class="sub small">${esc(l.note || "")}</td><td><button class="x" data-bldel="${l.id}" title="이 기록 지우기">×</button></td></tr>`;
}
async function bookDetail(code) {
  let b;
  try { b = await api("books/" + code); } catch (e) {
    let p = null;                      // 학생 몫 코드로 왔으면 그 교재로
    try { p = await api("prints/" + code); } catch { /* 없음 */ }
    const bw = bookWhere(p);
    if (bw && bw !== "#/tt/books/" + code) { location.replace(bw); return; }
    throw e;
  }
  const students = await api("students");
  const have = new Set(b.students.map((x) => x.sid));
  const free = students.filter((s) => s.active && !have.has(s.id));
  const today = todayStr();
  const openSid = store.get("bookOpen", null);
  view.innerHTML = `<h1>${esc(b.title)} ${bookSub(b) ? `<span class="sub small">${bookSub(b)}</span>` : ""}</h1>
    ${logsWarn(b.logs_ok)}
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">이 교재를 쓰는 학생</h2><div class="row"><button class="btn ghost small" id="bImport" title="채팅에서 Claude가 만든 결과 JSON 올리기">분석 결과 넣기</button><a class="btn ghost small" href="#/tt/books/day">수업 끝 진도 적기</a></div></div>
      ${b.students.length ? `<table class="t" style="margin-top:8px"><tr><th>학생</th><th>진도</th><th>마지막 채점</th><th>해설지</th><th>스캔본</th><th></th></tr>
      ${b.students.map((x) => `<tr${x.active ? "" : ` style="opacity:.55"`}><td><a href="#/tt/students/${x.sid}"><b>${esc(x.name)}</b></a><div class="sub small">붙인 날 ${md(x.since)}</div></td>
        <td>${progText(x)}${x.unchecked && x.unchecked.known && x.unchecked.text ? `<div class="small warn-t" title="적은 진도와 채점한 쪽으로 어림했어요">채점 기록 없는 쪽 ${esc(x.unchecked.text)}</div>` : ""}</td>
        <td>${gradedText(x)}</td>
        <td>${x.solution ? `${solText(x)} <button class="x" data-bldel="${x.solution.id}" title="해설지 기록 지우기">×</button>` : `<button class="btn small ghost" data-sol="${x.code}" title="오늘 해설지를 줬다고 적어요">해설지 줬어요</button>`}</td>
        <td><div class="row" style="gap:4px;flex-wrap:wrap">${bookScanBtn(x, b.title, x.name)}
          <a class="btn small ghost nowrap" href="#/tt/bookcopy/${x.code}" title="분석해 넣은 문항 · 지금 틀린 문항(포스트잇)">문항${x.n_postits ? ` · <span class="pdot"></span>포스트잇 ${x.n_postits}` : x.n_items ? ` ${x.n_items}` : ""}</a>
          ${x.n_scans ? `<button class="btn small ghost nowrap" data-pack="${x.code}" title="아직 분석 안 한 스캔본 + 지금까지 기록 + 가이드 (zip)">분석 맡기기${x.n_unanalyzed ? ` (${x.n_unanalyzed})` : ""}</button>` : ""}
          ${x.n_ask ? `<a class="btn small ghost warn-t nowrap" href="#/tt/ask">물어볼 것 ${x.n_ask}</a>` : ""}</div></td>
        <td>${x.n_scans || (x.logs || []).length || x.n_items ? "" : `<button class="btn small ghost warn-t" data-unas="${x.sid}" title="이 학생에게서 교재를 빼요 (스캔본 · 기록이 없을 때만)">빼기</button>`}</td></tr>
        <tr class="blogrow"><td colspan="6"><details data-sid="${x.sid}"${openSid === x.sid ? " open" : ""}><summary class="small">기록 ${(x.logs || []).length} · 적기</summary>
          <div class="row blogform" data-code="${x.code}">
            <select class="tin" data-f="kind"><option value="graded">채점한 날</option><option value="solved">진도(몇 쪽까지)</option></select>
            <input type="date" class="tin" data-f="day" value="${today}">
            <select class="tin" data-f="round"><option value="1">1차</option><option value="2">2차</option><option value="3">3차</option></select>
            <input class="tin" data-f="pages" placeholder="채점한 쪽 (예: 12-20, 25) · 비워도 돼요" autocomplete="off">
            <input class="tin" data-f="note" placeholder="메모" autocomplete="off">
            <button class="btn small" data-blsave>적기</button></div>
          ${(x.logs || []).length ? `<table class="t small" style="margin-top:6px">${x.logs.map(logLine).join("")}</table>` : `<div class="sub small" style="margin-top:6px">아직 기록이 없어요</div>`}
        </details></td></tr>`).join("")}</table>`
      : `<div class="empty">아직 붙인 학생이 없어요</div>`}
      <div style="margin-top:12px"><b class="small">학생 붙이기</b> <span class="sub small">눌러서 바로 붙여요</span><div class="chips" style="margin-top:6px">${free.map((s) => `<span class="chip pick" data-as="${s.id}">+ ${esc(s.name)}</span>`).join("") || `<span class="muted small">붙일 학생이 없어요</span>`}</div></div></div>
    <div class="card"><h2>교재 정보</h2><div class="opt">
        <label class="k">교재 이름</label><input class="tin" id="bTitle" value="${esc(b.title)}" autocomplete="off">
        <label class="k">출판사</label><input class="tin" id="bPub" value="${esc(b.publisher)}" autocomplete="off">
        <label class="k">학년</label><input class="tin" id="bGrade" value="${esc(b.grade)}" autocomplete="off">
        <label class="k">메모</label><input class="tin" id="bMemo" value="${esc(b.memo)}" autocomplete="off">
      </div><div class="row" style="margin-top:10px"><button class="btn" id="bSave">저장</button>
        ${b.students.length ? "" : `<button class="btn ghost warn-t" id="bDel">교재 지우기</button>`}<a class="btn ghost" href="#/tt/books">교재 목록</a></div></div>
    ${bookHowto()}`;
  bindScanButtons(view, undefined, (bt, sc) => { if (!sc.length !== !+bt.dataset.had) route(); });     // 스캔본이 생기거나 다 지우면 「빼기」를 다시 그림
  $$("[data-pack]", view).forEach((bt) => (bt.onclick = () => downloadPack(bt.dataset.pack, false)));
  if ($("#bImport")) $("#bImport").onclick = () => pickResultFile();
  $$("details[data-sid]", view).forEach((d) => d.addEventListener("toggle", () => { if (d.open) store.set("bookOpen", +d.dataset.sid); else if (store.get("bookOpen", null) === +d.dataset.sid) store.set("bookOpen", null); }));
  $$(".blogform", view).forEach((f) => {
    const kind = $('[data-f="kind"]', f), round = $('[data-f="round"]', f), pages = $('[data-f="pages"]', f);
    const sync = () => {
      const s = kind.value === "solved";
      round.hidden = s;
      pages.placeholder = s ? "몇 쪽까지 (예: 45 또는 30-45)" : "채점한 쪽 (예: 12-20, 25) · 비워도 돼요";
      pages.classList.remove("bad");
    };
    kind.onchange = sync;
    pages.oninput = () => pages.classList.toggle("bad", kind.value === "solved" ? !parseProgress(pages.value) || !!parseProgress(pages.value).empty : !parsePages(pages.value));
    $("[data-blsave]", f).onclick = async (e) => {
      const solved = kind.value === "solved";
      if (solved ? !parseProgress(pages.value) || parseProgress(pages.value).empty : !parsePages(pages.value)) {
        pages.classList.add("bad"); toast(solved ? "진도는 45 또는 30-45 처럼 적어 주세요" : "채점한 쪽은 12-20, 25 처럼 적어 주세요"); return;
      }
      const day = $('[data-f="day"]', f).value || todayStr(), note = $('[data-f="note"]', f).value;
      e.currentTarget.disabled = true;
      try {
        const r = await api("booklogs", solved ? { code: f.dataset.code, kind: "solved", day, progress: pages.value, note } : { code: f.dataset.code, kind: "graded", day, round: +round.value, pages: pages.value, note });
        undoToast(r.events && r.events.length ? (solved ? "진도를 적었어요" : "채점한 날을 적었어요") : "바뀐 것이 없어요", r.events); route();
      } catch (err) { toast(err.message, 5000); route(); }
    };
    sync();
  });
  $$("[data-bldel]", view).forEach((x) => (x.onclick = async () => {
    if (!confirmInline(x)) return;
    try { const r = await api("booklogs/" + x.dataset.bldel, { delete: true }); undoToast("기록을 지웠어요", r.events); route(); } catch (e) { toast(e.message, 5000); }
  }));
  $$("[data-sol]", view).forEach((x) => (x.onclick = async () => {
    try { const r = await api("booklogs", { code: x.dataset.sol, kind: "solution", day: todayStr() }); undoToast("해설지를 줬다고 적었어요", r.events); route(); } catch (e) { toast(e.message, 5000); }
  }));
  $$("[data-as]", view).forEach((c) => (c.onclick = async () => {
    if (c.dataset.busy) return;
    c.dataset.busy = "1";
    try { await api("books/" + b.code, { assign: +c.dataset.as }); toast(`${c.textContent.replace(/^\+\s*/, "")}에게 붙였어요`); route(); }
    catch (e) { toast(e.message, 4000); c.dataset.busy = ""; }
  }));
  $$("[data-unas]", view).forEach((x) => (x.onclick = async () => {
    if (!confirmInline(x)) return;
    try { await api("books/" + b.code, { unassign: +x.dataset.unas }); toast("뺐어요"); route(); } catch (e) { toast(e.message, 5000); }
  }));
  $("#bSave").onclick = async () => {
    try { await api("books/" + b.code, { title: $("#bTitle").value, publisher: $("#bPub").value, grade: $("#bGrade").value, memo: $("#bMemo").value }); toast("저장했어요"); route(); }
    catch (e) { toast(e.message, 4000); }
  };
  if ($("#bDel")) $("#bDel").onclick = async () => {
    const v = await modal(`<h2>「${esc(b.title)}」를 지울까요?</h2><p>붙인 학생이 없는 교재만 지울 수 있어요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "지우기", value: 1, cls: "warn" }]);
    if (!v) return;
    try { await api("books/" + b.code, { delete: true }); toast("지웠어요"); location.hash = "#/tt/books"; } catch (e) { toast(e.message, 4000); }
  };
}
// 수업 끝 진도 적기 — 다니는 학생 × 붙인 교재, 이날 몇 쪽까지(45 · 30-45) + 채점한 쪽(있으면). 바꾼 칸만 저장, 비우면 그날 기록을 지움
async function bookDayView(date) {
  const d = await api("books/day" + (date ? "?date=" + encodeURIComponent(date) : ""));
  const nBooks = d.students.reduce((a, s) => a + s.books.length, 0);
  const g0 = (b) => b.graded.find((x) => x.round === 1) || b.graded[0] || null;
  view.innerHTML = `<h1>수업 끝 진도 적기</h1>
    ${logsWarn(d.logs_ok)}
    <div class="card"><div class="row"><b>날짜</b><input type="date" class="tin" id="dDay" value="${d.date}" style="min-width:0">
      <input class="tin" id="dQ" placeholder="학생 이름으로 찾기" autocomplete="off" style="min-width:0;width:180px">
      <span class="sub small">진도는 「45」(45쪽까지) 또는 「30-45」 · 채점한 쪽은 「46-52, 55」처럼 · 비운 칸은 저장하지 않아요</span></div></div>
    <div class="card">${nBooks ? `<table class="t dayt"><tr><th>학생</th><th>교재</th><th>지난 진도</th><th>이날 몇 쪽까지</th><th>채점한 쪽 <span class="sub small">(있으면)</span></th></tr>
      ${d.students.map((s) => s.books.map((b, i) => `<tr data-sname="${esc(s.name)}" data-code="${b.code}">
        ${i === 0 ? `<td rowspan="${s.books.length}"><b>${esc(s.name)}</b>${s.grade ? `<div class="sub small">${esc(s.grade)}</div>` : ""}</td>` : ""}
        <td>${esc(b.title)}${b.publisher ? `<div class="sub small">${esc(b.publisher)}</div>` : ""}</td>
        <td class="small">${b.prev ? `${b.prev.page_to}쪽 <span class="sub">${md(b.prev.day)}</span>` : `<span class="muted">-</span>`}</td>
        <td><input class="tin pin" data-p data-init="${esc(b.today ? b.today.pages || String(b.today.page_to) : "")}" value="${esc(b.today ? b.today.pages || String(b.today.page_to) : "")}" placeholder="${b.prev ? `예: ${b.prev.page_to + 6}` : "예: 45"}" inputmode="numeric" autocomplete="off"></td>
        <td><div class="row" style="gap:4px;flex-wrap:nowrap"><select class="tin" data-r data-init="${g0(b) ? g0(b).round || 1 : 1}" style="min-width:0">${[1, 2, 3].map((r) => `<option value="${r}"${(g0(b) ? g0(b).round || 1 : 1) === r ? " selected" : ""}>${r}차</option>`).join("")}</select>
          <input class="tin pin" data-g data-init="${esc(g0(b) ? g0(b).pages : "")}" value="${esc(g0(b) ? g0(b).pages : "")}" placeholder="예: 46-52" autocomplete="off">
          ${b.graded.filter((x) => x !== g0(b)).map((x) => `<span class="sub small nowrap">${x.round || ""}차 ${esc(x.pages)}</span>`).join(" ")}</div></td></tr>`).join("")).join("")}</table>
      <div class="row" style="margin-top:12px"><button class="btn big" id="dSave">저장</button><span class="sub small" id="dNote"></span></div>`
      : `<div class="empty">교재를 붙인 학생이 없어요. 교재 탭에서 교재를 등록하고 학생을 붙여 주세요.</div>`}</div>`;
  $("#dDay").onchange = () => { location.hash = "#/tt/books/day/" + ($("#dDay").value || ""); };
  $("#dQ").oninput = () => {
    const q = $("#dQ").value.trim();
    $$("tr[data-sname]", view).forEach((tr) => (tr.hidden = !!q && !tr.dataset.sname.includes(q)));
  };
  const check = (inp) => {
    const bad = inp.hasAttribute("data-p") ? !parseProgress(inp.value) : !parsePages(inp.value);
    inp.classList.toggle("bad", bad);
    return !bad;
  };
  const changed = () => $$("tr[data-code]", view).map((tr) => {
    const p = $("[data-p]", tr), g = $("[data-g]", tr), r = $("[data-r]", tr);
    const row = { code: tr.dataset.code };
    if (p.value.trim() !== p.dataset.init) row.progress = p.value.trim();
    if (g.value.trim() !== g.dataset.init || (g.value.trim() && r.value !== r.dataset.init)) { row.graded = g.value.trim(); row.round = +r.value; }
    return Object.keys(row).length > 1 ? row : null;
  }).filter(Boolean);
  const note = () => { if ($("#dNote")) { const n = changed().length; $("#dNote").textContent = n ? `바꾼 줄 ${n}개` : ""; } };
  $$("input.pin", view).forEach((inp) => (inp.oninput = () => { check(inp); note(); }));
  $$("select[data-r]", view).forEach((s) => (s.onchange = note));
  if ($("#dSave")) $("#dSave").onclick = async () => {
    const bad = $$("input.pin", view).filter((inp) => !check(inp));
    if (bad.length) { bad[0].focus(); return toast(`알아볼 수 없는 칸이 ${bad.length}개 있어요 — 진도는 45 또는 30-45, 채점한 쪽은 46-52, 55 처럼`, 5000); }
    const rows = changed();
    if (!rows.length) return toast("바꾼 칸이 없어요");
    $("#dSave").disabled = true;
    try { const r = await api("books/day", { date: d.date, rows }); undoToast(`${rows.length}줄 저장했어요`, r.events); route(); }
    catch (e) { toast(e.message, 5000); $("#dSave").disabled = false; }
  };
}

/* ───────────────────────── 오답 모아 출제 (#/tt/wrong/s/<학생> · #/tt/wrong/p/<코드> · #/tt/wrong/sp/<학생>/<코드>) */
async function viewWrong(kind, a, b) {
  const students = await api("students");
  const st = { sids: new Set(), codes: [], which: store.get("wrongWhich", "final"), withU: store.get("wrongU", false), tpl: store.get("wrongTpl", "문정중"),
    items: [], sel: new Set(), filter: null };
  if ((kind === "s" || kind === "sp") && a) st.sids.add(+a);
  if (kind === "sp" && b) st.codes = [normCode(b)];
  if (kind === "p" && a) {
    st.codes = [normCode(a)];
    const p = await api("prints/" + normCode(a));
    p.gradings.forEach((g) => st.sids.add(g.student_id));
  }
  const RK = { O: "O", X: "X", U: "안 풂", P: "넘어감", S: "별표" };
  view.innerHTML = `<h1>오답 모아 출제</h1>
    <p class="sub" style="margin-top:-6px">채점 기록에서 틀린 문항을 골라 <b>새 프린트</b>로 짜요. 새 프린트에도 코드가 붙어 그대로 채점할 수 있고, 또 틀리면 반복 오답으로 잡혀요.</p>
    <div class="card"><div class="opt">
      <label class="k">학생</label><div class="chips" id="wStu"></div>
      <label class="k">범위</label><div class="row"><span id="wCodes"></span><span class="sub small">채점한 날</span><input type="date" class="tin" id="wFrom" style="min-width:0"> ~ <input type="date" class="tin" id="wTo" style="min-width:0"><span class="sub small">(비우면 전체)</span></div>
      <label class="k">어떤 문항</label><div class="row"><div id="wWhich"></div><label class="small"><input type="checkbox" id="wU" ${st.withU ? "checked" : ""}> 안 푼 문항도</label></div>
    </div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0" id="wHead">문항</h2>
      <div class="row"><button class="btn ghost small" id="wAll">모두 고르기</button><button class="btn ghost small" id="wNone">모두 빼기</button></div></div>
      <div class="wgrid" id="wList" style="margin-top:10px"></div></div>
    <div class="card"><h2>출제</h2><div class="opt">
      <label class="k">제목</label><input class="tin" id="wTitle" placeholder="오답 모음 ${today.slice(5).replace("-", "/")}">
      <label class="k">부제</label><input class="tin" id="wSub" placeholder="(비우면 원래 프린트 이름)">
      <label class="k">양식</label><div id="wTpl"></div>
      <label class="k">출제 대상</label><div class="sub" id="wTg"></div>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn big" id="wMake" disabled>PDF로 출제</button><button class="btn ghost" id="wJson" disabled>JSON 받기</button></div>
    <p class="sub small"><b>PDF</b>: 고른 문항으로 시험지·정답해설을 새로 짜고 코드를 붙여 프린트함에 넣어요(학생 이름은 출력할 때 넣어요).
      <b>JSON</b>: 고른 문항의 번호·정답·유형·정답률·학생별 결과(1차·2차…)·전사본(있으면) — 유사 문항을 만들 때 시험지 PDF와 함께 Claude에게 주세요.</p>
    <div id="wOut"></div></div>`;
  seg($("#wWhich"), [["final", "지금도 틀린 문항"], ["ever", "한 번이라도 틀린 문항"], ["repeat", "두 번 넘게 틀린 문항"]], st.which, (v) => { st.which = v; store.set("wrongWhich", v); load(); });
  seg($("#wTpl"), TEMPLATES, st.tpl, (v) => { st.tpl = v; store.set("wrongTpl", v); });
  $("#wU").onchange = (e) => { st.withU = e.target.checked; store.set("wrongU", st.withU); load(); };
  ["wFrom", "wTo"].forEach((k) => ($("#" + k).onchange = () => load()));
  const drawStu = () => {
    const list = students.filter((s) => s.active || st.sids.has(s.id));
    $("#wStu").innerHTML = list.map((s) => `<span class="chip ${st.sids.has(s.id) ? "sel" : "pick"}" data-id="${s.id}">${esc(s.name)}</span>`).join("") || `<span class="empty">학생이 없어요</span>`;
    $$("#wStu .chip").forEach((c) => (c.onclick = () => { const id = +c.dataset.id; st.sids.has(id) ? st.sids.delete(id) : st.sids.add(id); drawStu(); load(); }));
    $("#wTg").textContent = st.sids.size ? students.filter((s) => st.sids.has(s.id)).map((s) => s.name).join(", ") + " (프린트에 이름은 출력할 때 넣어요)" : "(없음)";
    $("#wCodes").innerHTML = st.codes.map((c) => `<span class="chip">프린트 ${esc(fmtCode(c))}<button data-rmc="${c}" title="빼고 기간으로">×</button></span>`).join(" ");
    $$("[data-rmc]").forEach((x) => (x.onclick = () => { st.codes = st.codes.filter((c) => c !== x.dataset.rmc); drawStu(); load(); }));
  };
  const card = (x) => `<div class="wcard ${st.sel.has(x.key) ? "on" : ""} ${x.png ? "" : "nopng"}" data-key="${esc(x.key)}">
      <div class="row" style="gap:6px;flex-wrap:nowrap"><input type="checkbox" ${st.sel.has(x.key) ? "checked" : ""} ${x.png ? "" : "disabled"}>
        <span class="small" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(/^\d+$/.test(x.label) ? x.label + "번" : x.label)}</b> · ${esc(x.title)} <span class="code">${esc(x.code_fmt)}</span></span></div>
      ${x.png ? `<img loading="lazy" src="${fileUrl(x.png)}" alt="">` : `<div class="noimg">그림 없이 등록한 문항이라 출제에 못 넣어요</div>`}
      <div class="small sub">${x.answer ? `정답 <b>${esc(x.choice && CIRC[x.answer] ? CIRC[x.answer] : x.answer)}</b>` : x.answer_png ? "정답(그림)" : "정답 없음"}${x.tag ? ` · ${esc(x.tag)}` : ""}${x.rate ? ` · 정답률 ${esc(String(x.rate).replace("%", ""))}%` : ""}${x.question ? ` · <span title="전사본 있음">전사본 ✓</span>` : ""}</div>
      <div class="small" style="margin-top:4px">${x.students.map((s) => `<span class="tag ${s.final === "O" ? "o" : s.final === "X" ? "x" : "u"}" title="${esc(s.when)}">${esc(s.name)} ${esc(s.rounds.map((r) => r.round + "차 " + (RK[r.starred ? "S" : r.result] || r.result)).join(" → "))}</span>`).join(" ")}</div></div>`;
  const draw = () => {
    const n = st.items.filter((x) => st.sel.has(x.key)).length;
    $("#wHead").innerHTML = `문항 ${st.items.length}개 <span class="sub small">고른 ${n}개</span>`;
    $("#wList").innerHTML = st.items.map(card).join("") || `<div class="empty">${st.sids.size || st.codes.length ? "조건에 맞는 틀린 문항이 없어요" : "학생을 골라 주세요"}</div>`;
    $("#wMake").disabled = !n; $("#wJson").disabled = !n;
    $("#wMake").textContent = n ? `PDF로 출제 (${n}문항)` : "PDF로 출제";
    $$("#wList .wcard").forEach((el) => {
      const x = st.items.find((i) => i.key === el.dataset.key);
      el.onclick = (e) => {
        if (e.target.tagName === "IMG") return zoom(e.target.src);
        if (!x.png) return;
        st.sel.has(x.key) ? st.sel.delete(x.key) : st.sel.add(x.key);
        draw();
      };
    });
  };
  const load = async () => {
    if (!st.sids.size && !st.codes.length) { st.items = []; return draw(); }
    $("#wList").innerHTML = `<span class="busy"></span>찾는 중…`;
    try {
      const r = await api("wrongset/preview", { students: [...st.sids], codes: st.codes, from: $("#wFrom").value, to: $("#wTo").value, which: st.which, include_u: st.withU });
      st.items = r.items; st.filter = r.filter;
      st.sel = new Set(r.items.filter((x) => x.png).map((x) => x.key));
    } catch (e) { st.items = []; toast(e.message); }
    draw();
  };
  $("#wAll").onclick = () => { st.sel = new Set(st.items.filter((x) => x.png).map((x) => x.key)); draw(); };
  $("#wNone").onclick = () => { st.sel = new Set(); draw(); };
  $("#wMake").onclick = async () => {
    const items = st.items.filter((x) => st.sel.has(x.key) && x.png).map((x) => ({ code: x.code, seq: x.seq }));
    if (!items.length) return;
    const btn = $("#wMake"); btn.disabled = true;
    $("#wOut").innerHTML = `<div class="card" style="margin-top:12px"><span class="busy"></span>새 프린트를 짜는 중… (${items.length}문항)</div>`;
    try {
      const p = await api("wrongset/make", { items, title: $("#wTitle").value, sub: $("#wSub").value, template: st.tpl, targets: [...st.sids], which: st.which });
      $("#wOut").innerHTML = `<h2 style="margin-top:14px">만들었어요</h2>${printCard(p)}${p.skipped ? `<p class="sub small">그림이 없는 ${p.skipped}문항은 뺐어요.</p>` : ""}`;
      bindPrintCards($("#wOut"));
      toast(`오답 프린트 ${p.code_fmt} — ${p.n_items}문항`);
    } catch (e) { $("#wOut").innerHTML = ""; toast(e.message, 4000); }
    btn.disabled = false;
  };
  $("#wJson").onclick = () => {
    const sel = st.items.filter((x) => st.sel.has(x.key));
    const names = students.filter((s) => st.sids.has(s.id)).map((s) => s.name);
    const obj = { kind: "ashrain.wrongset", version: 1, made: new Date().toISOString(), students: names,
      filter: { ...(st.filter || {}), students: names, which: { final: "지금도 틀린 문항", ever: "한 번이라도 틀린 문항", repeat: "두 번 넘게 틀린 문항" }[st.which] },
      note: "문항 그림은 강사도구 프린트(code)의 같은 번호(no)에 있다. question/solution은 강사도구에 전사본이 있을 때만(mathir). rounds: 1차=처음 풀기, 2차·3차=다시 풀기.",
      items: sel.map((x) => ({ code: x.code_fmt, title: x.title, no: x.seq, label: x.label, choice: x.choice, answer: x.answer, answer_image: !!x.answer_png,
        points: x.points, topic: x.topic, tag: x.tag, rate: x.rate, key: x.key, question: x.question || null, solution: x.solution || null, n_wrong: x.n_wrong,
        students: x.students.map((s) => ({ name: s.name, final: s.final, rounds: s.rounds, answer: s.answer, when: s.when })) })) };
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" });
    const el = document.createElement("a");
    el.href = URL.createObjectURL(blob);
    el.download = `오답_${names.join("·") || "학생"}_${today}.json`;
    document.body.appendChild(el); el.click();
    setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 1500);
  };
  drawStu();
  await load();
}

/* ───────────────────────── 5. 프린트함 */
/* 프린트 이름 고치기 · 지우기 — 프린트함 줄과 프린트 화면에서 같이 쓴다(잘못 등록했을 때)
   p: { code, code_fmt, title, sub } · 돌려주는 것: 고쳤으면 true */
async function renamePrint(p) {
  let t = p.title || "", sb = p.sub || "";
  const v = await modal(`<h2>프린트 이름 고치기 <span class="code sub">${esc(p.code_fmt || fmtCode(p.code))}</span></h2>
    <div class="col" style="gap:8px"><label class="small"><b>이름</b><input class="tin" id="rnT" maxlength="120" value="${esc(t)}" style="width:100%;margin-top:4px"></label>
    <label class="small"><b>부제</b> <span class="sub">없으면 비워 둬요</span><input class="tin" id="rnS" maxlength="200" value="${esc(sb)}" style="width:100%;margin-top:4px"></label></div>
    <p class="sub small" style="margin-bottom:0">강사도구 안의 이름만 바뀌어요 — 이미 뽑은 종이 · PDF에 찍힌 제목은 그대로예요.</p>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, { label: "저장", value: "save" }],
    { onOpen: (box, done) => {
      const ti = $("#rnT", box), si = $("#rnS", box);
      ti.oninput = () => { t = ti.value; }; si.oninput = () => { sb = si.value; };
      [ti, si].forEach((i) => (i.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done("save"); } }));
      setTimeout(() => { ti.focus(); ti.select(); }, 30);
    } });
  if (v !== "save") return false;
  t = t.replace(/\s+/g, " ").trim(); sb = sb.replace(/\s+/g, " ").trim();
  if (!t) { toast("프린트 이름을 적어 주세요"); return false; }
  if (t === (p.title || "") && sb === (p.sub || "")) return false;
  try { await api("prints/" + p.code, { title: t, sub: sb }); } catch (e) { toast(e.message, 4000); return false; }
  toast(`이름을 「${t}」(으)로 고쳤어요`);
  return true;
}
// 지우기 — 프린트만(되살리기 됨) · 기록까지 모두(되돌릴 수 없음). 채점 기록이 있으면 누구 것인지 한 번 더 보여 준다. 돌려주는 것: 지웠으면 true
async function deletePrint(code) {
  let p;
  try { p = await api("prints/" + normCode(code)); } catch (e) { toast(e.message); return false; }
  const ng = p.gradings.length;
  const v = await modal(`<h2>이 프린트를 지울까요? <span class="code sub">${esc(p.code_fmt)}</span></h2><p class="small" style="margin-top:0"><b>${esc(p.title)}</b></p>
    <p><b>프린트만 지우기</b> — 목록에서만 빠져요. 채점·수업 기록과 파일은 남고, 프린트함 「지운 프린트」에서 되살릴 수 있어요.</p>
    <p><b>기록까지 모두 지우기</b> — ${ng ? `채점 기록 ${ng}건(모든 차·스캔본), ` : ""}수업 기록, 파일이 모두 지워지고 코드도 비워져요(보관함에서 같은 코드로 다시 등록할 수 있어요). <b>되돌릴 수 없어요.</b></p>`,
    [{ label: "그만두기", value: null, cls: "ghost" }, { label: "프린트만 지우기", value: "soft", cls: "ghost" }, { label: "기록까지 모두 지우기", value: "purge", cls: "warn" }]);
  if (!v) return false;
  if (v === "purge" && ng) {
    const v2 = await modal(`<h2>정말 모두 지울까요?</h2><p>${p.gradings.map((g) => esc(g.name)).join(", ")}의 채점 기록이 함께 지워져요.</p>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "모두 지우기", value: 1, cls: "warn" }]);
    if (!v2) return false;
  }
  try { await api("prints/" + p.code, { delete: true, purge: v === "purge" }); } catch (e) { toast(e.message); return false; }
  toast(v === "purge" ? "프린트와 기록을 모두 지웠어요" : "지웠어요 (프린트함 「지운 프린트」에서 되살릴 수 있어요)", 3500);
  return true;
}
const ICO_PEN = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;
const ICO_BIN = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;

async function viewPrints() {
  const q = store.get("printQ", "");
  let trash = false;
  view.innerHTML = `<h1>프린트함</h1><div class="card"><div class="row"><input class="tin" id="pq" placeholder="제목·코드·파일 이름으로 찾기" value="${esc(q)}" style="flex:1">
    <a class="btn ghost" href="#/tt/register/lib">보관함</a><button class="btn ghost" id="pTrash">지운 프린트</button></div></div><div id="pFix"></div><div id="pl"></div>`;
  drawFixCard($("#pFix"));
  const loadTrash = async () => {
    const list = await api("prints?deleted=1");
    $("#pl").innerHTML = `<div class="card"><h2>지운 프린트 <span class="sub small">되살리면 프린트함에 다시 보여요. 완전히 지우면 채점 기록까지 모두 지워지고 코드가 비워져요.</span></h2>
      ${list.length ? `<table class="t"><tr><th>코드</th><th>제목</th><th>문항</th><th>대상</th><th>만든 때</th><th></th></tr>
      ${list.map((p) => `<tr><td class="code">${esc(p.code_fmt)}</td><td><b>${esc(p.title)}</b></td><td>${p.n_items}</td><td class="small">${p.targets.map((t) => esc(t.name)).join(", ") || "-"}</td>
        <td class="sub small">${shortWhen(p.created_at)}</td><td class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn small" data-restore="${p.code}">되살리기</button><button class="btn small ghost warn-t" data-purge="${p.code}">완전히 지우기</button></td></tr>`).join("")}</table>`
      : `<div class="empty">지운 프린트가 없어요</div>`}</div>`;
    $$("[data-restore]").forEach((b) => (b.onclick = async () => { await api(`prints/${b.dataset.restore}/restore`, {}); toast("되살렸어요"); loadTrash(); }));
    $$("[data-purge]").forEach((b) => (b.onclick = async () => {
      const v = await modal(`<h2>완전히 지울까요? <span class="code sub">${esc(fmtCode(b.dataset.purge))}</span></h2><p>이 프린트의 채점 기록(모든 차·스캔본)·수업 기록·파일이 모두 지워지고 코드가 비워져요. <b>되돌릴 수 없어요.</b></p>`,
        [{ label: "그만두기", value: null, cls: "ghost" }, { label: "완전히 지우기", value: 1, cls: "warn" }]);
      if (!v) return;
      await api(`prints/${b.dataset.purge}/purge`, {}); toast("완전히 지웠어요"); loadTrash();
    }));
  };
  const load = async () => {
    if (trash) return loadTrash();
    const v = $("#pq").value.trim();
    store.set("printQ", v);
    const list = await api("prints" + (v ? "?q=" + encodeURIComponent(v) : ""));
    $("#pl").innerHTML = `<div class="card">${list.length ? `<table class="t"><tr><th>코드</th><th>제목</th><th>양식</th><th>문항</th><th>대상</th><th>정답</th><th>만든 때</th><th></th></tr>
      ${list.map((p) => `<tr class="click" data-href="#/tt/print/${p.code}"><td class="code">${esc(p.code_fmt)}</td><td><b>${esc(p.title)}</b>${p.sub ? ` <span class="small sub">${esc(p.sub)}</span>` : ""}<div class="small muted">${esc(p.sources.join(", "))}</div></td>
        <td class="small">${KIND_KO[p.kind] || esc(p.template)}·${esc(p.label)}</td><td>${p.n_items} <span class="small muted">(${p.pages}쪽)</span></td><td class="small">${p.targets.map((t) => esc(t.name)).join(", ") || "-"}</td>
        <td class="small">${p.n_answers ? `${p.n_answers}/${p.n_items}` : `<span class="muted">없음</span>`}</td><td class="sub small">${shortWhen(p.created_at)}</td>
        <td class="pact"><button type="button" class="icob" data-prn="${p.code}" title="이름 고치기" aria-label="이름 고치기">${ICO_PEN}</button><button type="button" class="icob del" data-pdel="${p.code}" title="지우기" aria-label="지우기">${ICO_BIN}</button></td></tr>`).join("")}</table>` : `<div class="empty">없어요</div>`}</div>`;
    bindRows($("#pl"));
    const byCode = new Map(list.map((p) => [p.code, p]));
    $$("#pl [data-prn]").forEach((b) => (b.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); if (await renamePrint(byCode.get(b.dataset.prn))) load(); }));
    $$("#pl [data-pdel]").forEach((b) => (b.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); if (await deletePrint(b.dataset.pdel)) load(); }));
  };
  let t = 0;
  $("#pq").oninput = () => { trash = false; $("#pTrash").classList.remove("on"); clearTimeout(t); t = setTimeout(load, 250); };
  $("#pTrash").onclick = () => { trash = !trash; $("#pTrash").classList.toggle("on", trash); $("#pTrash").textContent = trash ? "← 프린트함" : "지운 프린트"; load(); };
  await load();
}

/* 예전 프린트 채우기(보고서 인계 ② · ⑤) — 문항 자리(시험지에서 찾기) · 유형 이름(매쓰플랫 원본 PDF에서 읽기).
   PC에서 옮겨 온 변환 프린트처럼 비어 있는 것을 채운다. 보고서가 풀이 발췌(스캔본 자르기)와 단원 나누기에 쓴다 */
async function drawFixCard(box) {
  if (!box) return;
  let d;
  try { d = await api("prints/fix"); } catch { box.innerHTML = ""; return; }
  if (!box.isConnected) return;
  if (!d.boxes.length && !d.tags.length) { box.innerHTML = ""; return; }
  const sum = (xs) => xs.reduce((a, x) => a + x.missing, 0);
  box.innerHTML = `<div class="card fixcard"><h2 style="margin-top:0">예전 프린트 채우기 <span class="sub small">보고서의 풀이 발췌와 단원 나누기에 써요</span></h2>
    ${d.boxes.length ? `<div class="row"><b>문항 자리</b><span class="small">자리가 빈 프린트 <b>${d.boxes.length}개</b>(문항 ${sum(d.boxes)}개) — 시험지 PDF에서 번호와 칸을 찾아 채워요</span>
      <button class="btn small" id="fxBoxes" type="button">한 번에 찾기</button></div><div class="small sub" id="fxBoxOut"></div>` : ""}
    ${d.tags.length ? `<div class="row" style="margin-top:8px"><b>유형 이름</b><span class="small">유형 이름이 빈 매쓰플랫 변환 프린트 <b>${d.tags.length}개</b>(문항 ${sum(d.tags)}개) —
      매쓰플랫에서 받은 <b>원본 문제지 PDF</b>를 여러 개 한꺼번에 놓으면, 문항 그림이 같은 프린트를 찾아 채워요</span>
      <label class="btn small ghost" style="cursor:pointer">원본 PDF 고르기<input type="file" accept=".pdf" multiple id="fxTagIn" hidden></label></div>
      <div class="drop small" id="fxDrop" style="margin-top:6px;padding:10px">여기에 매쓰플랫 원본 PDF를 끌어다 놓아도 돼요 (파일은 저장하지 않고 유형 이름만 읽어요)</div>
      <div class="small" id="fxTagOut"></div>` : ""}</div>`;
  if ($("#fxBoxes", box)) $("#fxBoxes", box).onclick = async (ev) => {
    const btn = ev.currentTarget; btn.disabled = true;
    const out = $("#fxBoxOut", box); let filled = 0; const bad = [];
    for (let i = 0; i < d.boxes.length; i++) {
      const x = d.boxes[i];
      out.textContent = `${i + 1}/${d.boxes.length} · ${x.title} 찾는 중…`;
      try { const r = await api(`prints/${x.code}/boxes`, {}); filled += r.filled; if (!r.ok || r.missing.length) bad.push(`${x.code_fmt} ${r.ok ? `못 찾은 ${r.missing.length}문항` : "번호를 다 못 찾음"}`); }
      catch (err) { bad.push(`${x.code_fmt} ${err.message}`); }
    }
    out.innerHTML = `${d.boxes.length}개 프린트에서 문항 ${filled}개의 자리를 채웠어요.${bad.length ? ` <span class="warn-t">못 채운 것: ${bad.map(esc).join(" · ")}</span> — 보고서 화면 「자리 정하기」로 손수 정할 수 있어요` : ""}`;
    toast(`문항 자리 ${filled}개를 채웠어요`);
  };
  const doTags = async (files) => {
    const out = $("#fxTagOut", box);
    const pdfs = [...files].filter((f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf");
    if (!pdfs.length) return toast("PDF를 골라 주세요");
    const lines = [];
    for (let i = 0; i < pdfs.length; i++) {
      out.textContent = `${i + 1}/${pdfs.length} · ${pdfs[i].name} 읽는 중…`;
      try {
        const u = await upload(pdfs[i]);
        const r = await api("prints/tags", { upload: u.id });
        lines.push(r.ok ? `✓ ${esc(r.file)} → <b>${esc(r.title || "")}</b> <span class="code">${esc(fmtCode(r.code))}</span> 유형 이름 ${r.filled}문항 (문항 그림 ${r.same}/${r.cmp} 같음)`
          : `✗ ${esc(r.file)} — ${esc(r.why || "맞는 프린트가 없어요")}${r.code ? ` (가장 비슷한 것 ${esc(fmtCode(r.code))})` : ""}`);
      } catch (err) { lines.push(`✗ ${esc(pdfs[i].name)} — ${esc(err.message)}`); }
    }
    out.innerHTML = lines.join("<br>");
    toast("유형 이름 읽기를 마쳤어요");
  };
  if ($("#fxTagIn", box)) $("#fxTagIn", box).onchange = (ev) => doTags(ev.target.files);
  const drop = $("#fxDrop", box);
  if (drop) {
    drop.ondragover = (ev) => { ev.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (ev) => { ev.preventDefault(); drop.classList.remove("over"); doTags(ev.dataTransfer.files); };
  }
}

// 프린트 화면 — 이 프린트의 문항 자리 · 유형 이름이 비었으면 채우기
function printFixRow(p) {
  const nobox = p.items.filter((it) => !it.bbox).length, notag = p.items.filter((it) => !String(it.tag || "").trim()).length;
  const tagOk = p.kind === "mathflat" && notag > 0, boxOk = !!p.pdf && nobox > 0;
  if (!tagOk && !boxOk) return "";
  return `<div class="card" id="pFixRow"><div class="row"><b>비어 있는 것</b>
    ${boxOk ? `<span class="small">문항 자리 ${nobox}/${p.items.length}</span><button class="btn ghost small" id="pFixBox" type="button" title="시험지 PDF에서 번호와 칸을 찾아 채워요 — 보고서 풀이 발췌가 스캔본을 자를 자리">시험지에서 찾기</button>` : ""}
    ${tagOk ? `<span class="small">유형 이름 ${notag}/${p.items.length}</span><label class="btn ghost small" style="cursor:pointer" title="매쓰플랫에서 받은 원본 문제지 PDF — 문항 그림이 같은지 보고 유형 이름 · 정답률을 채워요(파일은 저장하지 않음)">매쓰플랫 원본으로 채우기<input type="file" accept=".pdf" id="pFixTag" hidden></label>` : ""}
    <span class="sub small">보고서의 풀이 발췌(문항 자리)와 단원 나누기(유형 이름)에 써요</span></div></div>`;
}
function bindPrintFix(p) {
  if ($("#pFixBox")) $("#pFixBox").onclick = async (ev) => {
    ev.currentTarget.disabled = true;
    try { const r = await api(`prints/${p.code}/boxes`, {}); toast(r.ok ? `문항 자리 ${r.filled}개를 채웠어요${r.missing.length ? ` · 못 찾은 ${r.missing.length}문항(${r.missing.slice(0, 5).join(", ")})` : ""}` : "시험지에서 번호를 다 못 찾아 채우지 않았어요 — 보고서 화면 「자리 정하기」로 손수 정해 주세요", 5000); route(); }
    catch (e) { toast(e.message, 5000); ev.currentTarget.disabled = false; }
  };
  if ($("#pFixTag")) $("#pFixTag").onchange = async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try { const u = await upload(f); const r = await api(`prints/${p.code}/tags`, { upload: u.id }); toast(`유형 이름 ${r.filled}문항을 채웠어요 (문항 그림 ${r.same}/${r.cmp} 같음)`, 5000); route(); }
    catch (e) { toast(e.message, 6000); }
  };
}

/* 정답 줄 붙여넣기: "1) ③ 2) 4 3) 12cm" 또는 "3 4 12 ..." → 순서대로 */
function parseKeyText(txt, n) {
  const t = String(txt || "").replace(/\r/g, "");
  const tagged = [...t.matchAll(/(?:^|\s)(\d{1,3})\s*[).:번]\s*([^\n]*?)(?=\s+\d{1,3}\s*[).:번]|\n|$)/g)];
  if (tagged.length >= Math.min(3, n)) {
    const out = {};
    tagged.forEach((m) => { const k = +m[1]; if (k >= 1 && k <= n && m[2].trim()) out[k] = m[2].trim(); });
    return out;
  }
  const toks = t.split(/[\n,\t]+|\s+/).map((x) => x.trim()).filter(Boolean);
  const out = {};
  toks.slice(0, n).forEach((v, i) => (out[i + 1] = v));
  return out;
}

async function viewPrint(code) {
  const p = await api("prints/" + normCode(code));
  const bw = bookWhere(p);
  if (bw) { location.replace(bw); return; }
  const students = await api("students");
  const ans = Object.fromEntries(p.items.map((it) => [it.seq, it.answer || ""]));
  const PPM = p.scoring ? pointsMap(p.items, partPointsOf(p.options)) : null;          // 배점 점수(문항 배점이 있는 시험)
  view.innerHTML = `<div class="row ptitle"><h1 style="margin-right:auto">${esc(p.title)}${p.sub ? ` <span class="sub small">${esc(p.sub)}</span>` : ""}</h1>
      ${p.options && p.options.app_set ? `<a class="btn small" href="#/tt/paper/${p.code}" title="앱 문항 그대로 시험지 · 정답지를 그려 그 자리에서 인쇄">🖨 시험지 인쇄</a>` : ""}
      ${animalSetOf(p.code) ? `<a class="btn small" href="#/tt/animal/${p.code}" title="키위새 대신 다른 동물(강아지 · 고양이 · 앵무새 … 102종)로 — 레이아웃만 또는 문제 표현까지 바꿔 그 자리에서 인쇄">🐾 동물 버전 출력</a>` : ""}
      <button type="button" class="btn ghost small" id="pRen">${ICO_PEN} 이름 고치기</button><button type="button" class="btn ghost small warn-t" id="pDel">${ICO_BIN} 프린트 지우기</button></div>
    ${printCard(p)}
    <div class="card"><div class="row"><b>학교급</b><div id="pLevel"></div><span class="sub small">전사용 내보내기에서 가이드를 고를 때 써요</span><span id="pLvHint"></span>
      ${p.n_sols ? `<span class="tag" style="margin-left:auto">해설 그림 ${p.n_sols}문항</span>` : ""}</div>
      <div class="row pcur" style="margin-top:10px" id="pCur"></div>
      <div class="row" style="margin-top:10px"><b>난이도</b><div id="pDiff"></div><span class="sub small">보고서의 난이도(하 · 중 · 상) — 매쓰플랫 정답률이 없는 문항을 이 값으로 세요</span></div>
      <div class="row" style="margin-top:10px"><b>받기</b><a class="btn ghost small" href="/dl/print/${p.code}.json" download title="번호·정답·유형·정답률·전사본(있으면)·학생들 결과 개수">문항 JSON</a>
        ${(p.extras || []).map((x) => `<a class="btn ghost small" href="${fileUrl(x.file)}" target="_blank" title="${esc(x.role)} · 보관함에서 같이 받은 파일">📎 ${esc(x.name)}</a>`).join("")}
        <span class="sub small">시험지·정답해설 PDF는 위 단추로 · JSON은 유사 문항을 만들 때 Claude에게 같이 주세요</span></div></div>
    <div class="grid2">
      <div class="card" style="margin:0"><h2>출제 대상 <span class="sub small">이름을 누르면 그 학생 채점</span></h2><div class="chips" id="tgs">${p.targets.map((t) => { const g = p.gradings.find((x) => x.student_id === t.id);
        return `<a class="chip tgo" href="${gradeHref(p.code, t.id, g)}" title="${esc(t.name)} ${gradeWord(g)}">${esc(t.name)} <span class="small" style="opacity:.6">${day(t.issued_at).slice(5)}</span><button data-rm="${t.id}" title="출제 대상에서 빼기">×</button></a>`; }).join("") || `<span class="empty">없음</span>`}</div>
        <div id="addT" style="margin-top:8px"></div><button class="btn small" id="addTGo" style="margin-top:6px">대상 추가</button></div>
      <div class="card" style="margin:0"><div class="row" style="justify-content:space-between"><h2 style="margin:0">채점 기록</h2>
          ${p.gradings.some((g) => g.summary && (g.summary.X || g.summary.U)) ? `<a class="btn ghost small" href="#/tt/wrong/p/${p.code}" title="이 프린트를 푼 학생들의 틀린 문항을 모아 새 프린트로">오답 출제</a>` : ""}</div>
        ${p.gradings.length ? `<table class="t" style="margin-top:8px">${p.gradings.map((g) => `<tr class="click" data-href="#/tt/grade/${p.code}/${g.student_id}${attOf(g)}${g.status === "done" ? "/done" : ""}"><td style="white-space:nowrap"><b>${esc(g.name)}</b></td>
          <td>${statusTag(g.status)} ${attTag(g.attempt, g.n_attempts)}${g.n_rounds > 1 ? ` <span class="tag ses">${g.n_rounds}차</span>` : ""}${gdLine(g.graded_days)}</td><td>${sumText(g.summary)}${scoreTag(g)}${roundNote(g)}</td><td class="sub small">${shortWhen(g.updated_at)}</td>
          <td><button class="btn small ghost" style="white-space:nowrap" data-scan="${g.id}" data-r="${g.n_rounds || 1}" data-t="${esc(p.title)}" data-n="${esc(g.name)}" title="학생이 푼 종이 스캔본 올리기 · 1차·2차 표시">${scanLabel({ length: g.n_scans || 0 })}</button></td></tr>`).join("")}</table>` : `<div class="empty">아직 없어요</div>`}</div>
    </div>
    ${printFixRow(p)}
    <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">정답 (빠른정답) <span class="sub small" id="nAns"></span></h2>
      <div class="row"><label class="btn ghost small" style="cursor:pointer">정답 PDF 첨부<input type="file" accept=".pdf" id="ansPdf" hidden></label>${p.answer_pages.length ? `<button class="btn ghost small" id="ansView">정답해설 보기</button>` : ""}<button class="btn" id="ansSave">정답 저장</button></div></div>
      <details ${p.n_answers ? "" : "open"}><summary>한꺼번에 붙여넣기</summary>
        <textarea class="tin" id="ansBulk" placeholder="예) 1) ③  2) 5  3) 12cm …  또는 그냥 순서대로: 3 5 12 …"></textarea>
        <div class="row" style="margin-top:6px"><button class="btn small ghost" id="ansFill">칸에 채우기</button><span class="sub small">채운 뒤 '정답 저장'을 눌러야 저장돼요</span></div></details>
      <div class="keygrid" id="kg" style="margin-top:10px"></div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">문항 ${p.items.some((it) => splitLabel(it.label).part) ? `<span class="sub small">하위 문제로 나눈 문제 ${new Set(p.items.filter((it) => splitLabel(it.label).part).map((it) => splitLabel(it.label).base)).size}개 · 채점 칸 ${p.items.length}개</span>` : ""}${PPM ? ` <span class="sub small" title="채점 화면 · 결과 · 목록에서 이 배점으로 점수를 환산해요">· 배점 합 ${fmtPts(PPM.max)}점${PPM.est ? " (≈ 하위 문제 배점 어림)" : ""}</span>` : ""}</h2>
      <div class="row"><a class="btn small ghost" href="#/tt/parts/${p.code}" title="(1)·(2)·(3) 하위 문제가 있는 문제를 하위 문제마다 따로 채점">하위 문제 나누기</a></div></div>
      <div class="wrongs" style="margin-top:10px">${p.items.map((it) => `<div class="wrong" style="border-color:var(--line)"><b>${esc(nob(it))}</b> ${PPM && PPM.items.get(it.seq) ? `<span class="tag pts">${fmtPts(PPM.items.get(it.seq).pts)}점${PPM.items.get(it.seq).est ? "≈" : ""}</span> ` : ""}<span class="small muted">${p.kind === "registered" ? "" : p.kind === "wrong" ? `← ${esc(it.src)} ${esc(/^\d+$/.test(String(it.src_no)) ? it.src_no + "번" : it.src_no)}` : `${esc(it.src)} ${esc(it.src_no)}번`}${it.choice ? " · 객관식" : ""}</span>${it.png ? `<img src="${fileUrl(p.code + "/" + it.png)}" alt="">` : ""}</div>`).join("")}</div></div>`;
  bindPrintCards(view);
  bindRows(view);
  bindScanButtons(view);
  seg($("#pLevel"), [["초등", "초등"], ["중등", "중등"], ["고등", "고등"]], p.level || "중등", async (v) => { await api("prints/" + p.code, { level: v }); p.level = v; toast("학교급: " + v); drawLvHint(); });
  // 학년 · 학기(· 단원) — 보고서가 가장 먼저 본다. 안 정하면 제목 · 부제로 짐작(지금 짐작도 보여 줌)
  const drawCur = () => curPick($("#pCur"), p.options && p.options.curriculum, guessCur(p), saveCur);
  async function saveCur(g, no) {
    try {
      await api("prints/" + p.code, { curriculum: { g, no } });
      const unit = g && no != null ? unitName(g, no) : "";
      p.options = { ...(p.options || {}) };
      if (g) p.options.curriculum = { g, no, unit }; else delete p.options.curriculum;
      toast(g ? `학년 · 학기: ${g}${unit ? ` ${no}. ${unit}` : ""}` : "학년 · 학기를 지웠어요 — 제목 · 부제로 짐작해요");
      if (g && LV_OF[g[0]] && p.level !== LV_OF[g[0]]) { route(); return; }          // 학교급도 맞췄으면 화면을 새로
      drawCur(); drawLvHint();
    } catch (e) { toast(e.message, 4000); drawCur(); }
  }
  // 학교급이 내용과 다르면 바꾸기를 권함(예: 초등 양식으로 만든 중1 프린트)
  function drawLvHint() {
    const cur = p.options && p.options.curriculum;
    const want = cur ? LV_OF[cur.g[0]] : levelHint(p.title, p.sub || "", p.items.map((it) => it.tag));
    const el = $("#pLvHint");
    if (!el) return;
    el.innerHTML = want && want !== (p.level || "중등") ? ` <span class="tag warn" title="${cur ? "정한 학년 · 학기" : "제목 · 부제 · 문항 유형의 단원 이름"}로 보면">내용으로 보면 ${want}이에요</span> <button class="btn ghost small" id="pLvFix" type="button">${want}으로 바꾸기</button>` : "";
    if ($("#pLvFix")) $("#pLvFix").onclick = async () => { await api("prints/" + p.code, { level: want }); toast("학교급: " + want); route(); };
  }
  drawCur();
  drawLvHint();
  // 난이도 — 보고서가 정답률(매쓰플랫)이 없는 문항을 이 값으로 센다. 「모름」 = 정하지 않음
  const diffNow = () => (p.options && p.options.difficulty) || "";
  const drawDiff = () => seg($("#pDiff"), [["", "모름"], ["하", "하"], ["중", "중"], ["상", "상"]], diffNow(), async (v) => {
    try {
      await api("prints/" + p.code, { difficulty: v });
      p.options = { ...(p.options || {}) };
      if (v) p.options.difficulty = v; else delete p.options.difficulty;
      toast(v ? "난이도: " + v : "난이도를 지웠어요 — 보고서에서 「모름」");
    } catch (e) { toast(e.message, 4000); drawDiff(); }
  });
  drawDiff();
  const drawKeys = () => {
    $("#kg").innerHTML = p.items.map((it) => `<div class="keycell ${it.choice ? "ch" : ""}"><b title="${esc(nob(it))}">${esc(nolab(it).replace(/^(서답형|서술형|주관식|단답형)\s*/, "서"))}</b><input data-seq="${it.seq}" value="${esc(ans[it.seq])}" placeholder="${it.choice ? "1~5" : "답"}">${it.answer_png ? `<img class="kimg" src="${fileUrl(p.code + "/" + it.answer_png)}" alt="" title="빠른정답 그림">` : ""}
      ${it.choice ? `<span class="cbtns">${[1, 2, 3, 4, 5].map((n) => `<button data-c="${n}" data-seq="${it.seq}" style="${ans[it.seq] === String(n) ? "background:var(--acc);color:#fff" : ""}">${n}</button>`).join("")}</span>` : ""}</div>`).join("");
    $("#nAns").textContent = `${Object.values(ans).filter(Boolean).length}/${p.items.length} 입력`;
    $$("#kg input").forEach((i) => (i.oninput = () => { ans[i.dataset.seq] = i.value.trim(); $("#nAns").textContent = `${Object.values(ans).filter(Boolean).length}/${p.items.length} 입력`; }));
    $$("#kg [data-c]").forEach((b) => (b.onclick = () => { ans[b.dataset.seq] = b.dataset.c; drawKeys(); const nx = $(`#kg input[data-seq="${+b.dataset.seq + 1}"]`); if (nx) nx.focus(); }));
    $$("#kg input").forEach((i) => (i.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { const nx = $(`#kg input[data-seq="${+i.dataset.seq + 1}"]`); if (nx) nx.focus(); } }));
  };
  drawKeys();
  bindPrintFix(p);
  $("#ansFill").onclick = () => { const r = parseKeyText($("#ansBulk").value, p.items.length); Object.assign(ans, r); drawKeys(); toast(`${Object.keys(r).length}칸 채웠어요`); };
  $("#ansSave").onclick = async () => { await api("prints/" + p.code, { answers: ans }); toast("정답을 저장했어요"); };
  $("#ansPdf").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { const u = await upload(f); const r = await api("prints/" + p.code, { answer_upload: u.id }); toast(r.quick ? `빠른정답에서 ${r.quick}문항의 정답을 채웠어요` : "정답 PDF를 붙였어요"); route(); } catch (err) { toast(err.message); }
  };
  if ($("#ansView")) $("#ansView").onclick = () => modal(`<h2>정답해설</h2><div class="ansimgs">${p.answer_pages.map((s) => `<img src="${fileUrl(s)}" alt="">`).join("")}</div>`);
  const addT = nameChips($("#addT"), students.filter((s) => !p.targets.some((t) => t.id === s.id)), []);
  $("#addTGo").onclick = async () => { const n = addT.get(); if (!n.length) return; await api("prints/" + p.code, { targets: n }); toast("대상을 넣었어요"); route(); };
  $$("[data-rm]").forEach((b) => (b.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); await api("prints/" + p.code, { remove_target: +b.dataset.rm }); route(); }));
  $$(".wrong img").forEach((im) => (im.onclick = () => zoom(im.src)));
  $("#pRen").onclick = async () => { if (await renamePrint(p)) route(); };
  $("#pDel").onclick = async () => { if (await deletePrint(p.code)) location.hash = "#/tt/prints"; };
}


/* ───────────────────────── 하위 문제 나누기 (#/tt/parts/코드) — (1)·(2)·(3) 하위 문제를 따로 채점 */
async function viewParts(code) {
  const d = await api(`prints/${normCode(code)}/parts`);
  const p = d.print;
  const G = d.groups;
  const NS = [["0", "나누지 않음"], ["2", "2개"], ["3", "3개"], ["4", "4개"], ["5", "5개"], ["6", "6개"]];
  const cur = new Map(G.map((g) => [g.seq, g.parts ? g.parts.length : 0]));
  const want = new Map(cur);
  const ans = new Map(G.map((g) => [g.seq, g.parts ? g.parts.map((x) => x.answer) : g.found_answers.slice()]));
  const ans0 = new Map([...ans].map(([k, v]) => [k, v.join("\u0001")]));
  const nFound = G.filter((g) => g.found && !g.parts).length;
  view.innerHTML = `<h1>하위 문제 나누기 <span class="code sub">${esc(p.code_fmt)}</span> <span class="sub small">${esc(p.title)}</span></h1>
    <div class="card"><p style="margin:0 0 6px">하위 문제 <b>(1) · (2) · (3)</b> 가 있는 문제는 하위 문제마다 따로 O · X를 매겨요. 시험지와 정답지는 그대로이고 채점 칸만 나눠요.</p>
      ${d.n_gradings ? `<p class="small" style="margin:0 0 6px;color:var(--warn)">이 프린트의 채점 기록 ${d.n_gradings}건: 나누는 문제에 이미 매긴 결과는 하위 문제마다 같은 결과로 옮겨 둬요. 틀린 문제는 채점 화면(다시 열기)에서 하위 문제별로 고쳐 주세요.</p>` : ""}
      <div class="row">${nFound ? `<button class="btn" id="pAuto">찾은 대로 고르기 — ${nFound}문제</button><span class="sub small">정답 「(1) … (2) …」 · 문제지 줄머리 (1) (2) 로 찾았어요</span>` : `<span class="sub small">저절로 찾은 하위 문제가 없어요 — 문제 그림을 보고 골라 주세요.</span>`}</div></div>
    <div class="card"><div class="plist" id="pList"></div></div>
    <div class="stickybar bottom"><div class="card row" style="margin:0;justify-content:space-between"><span id="pNote" class="sub"></span>
      <div class="row"><a class="btn ghost" href="#/tt/print/${p.code}">돌아가기</a><button class="btn" id="pSave">저장</button></div></div></div>`;
  const changed = () => G.filter((g) => want.get(g.seq) !== cur.get(g.seq) || (want.get(g.seq) >= 2 && ans.get(g.seq).slice(0, want.get(g.seq)).join("\u0001") !== (ans0.get(g.seq) || "")));
  const note = () => {
    const n = G.reduce((a, g) => a + Math.max(1, want.get(g.seq) || 0), 0);
    const c = changed().length;
    $("#pNote").textContent = `문제 ${G.length}개 → 채점 칸 ${n}개${c ? ` · 바꾼 문제 ${c}개` : ""}`;
    $("#pSave").disabled = !c;
  };
  const drawOne = (g) => {
    const box = $(`.pg[data-s="${g.seq}"]`);
    const n = want.get(g.seq) || 0;
    const a = ans.get(g.seq);
    $(".pans", box).innerHTML = n >= 2 ? Array.from({ length: n }, (_, k) => `<label class="small">${partLabel(k + 1)} <input class="tin" data-k="${k}" value="${esc(a[k] || "")}" placeholder="정답(없으면 비워 둠)"></label>`).join("") : "";
    $$(".pans input", box).forEach((inp) => (inp.oninput = () => { a[+inp.dataset.k] = inp.value; note(); }));
    box.classList.toggle("on", n >= 2);
  };
  $("#pList").innerHTML = G.map((g) => `<div class="pg" data-s="${g.seq}">
      <div class="pimg">${g.png ? `<img src="${fileUrl(p.code + "/" + g.png)}" alt="">` : `<div class="noimg">그림 없음</div>`}</div>
      <div class="pbody"><div class="row"><b>${esc(/^\d+$/.test(g.base) ? g.base + "번" : g.base)}</b>
        ${g.choice ? `<span class="tag">객관식 — 나누지 않음</span>` : ""}${g.parts ? `<span class="tag ses">지금 ${g.parts.length}개로 나뉨</span>` : ""}${g.found && !g.parts ? `<span class="tag u">찾음 ${g.found}개</span>` : ""}
        ${g.answer && !g.parts ? `<span class="small sub">정답 ${esc(g.answer)}</span>` : ""}</div>
        ${g.choice ? "" : `<div data-seg="${g.seq}" style="margin-top:6px"></div>`}<div class="pans"></div></div></div>`).join("");
  for (const g of G) {
    if (!g.choice) seg($(`[data-seg="${g.seq}"]`), NS, String(want.get(g.seq) || 0), (v) => { want.set(g.seq, Number(v)); drawOne(g); note(); });
    drawOne(g);
  }
  $$("#pList img").forEach((im) => (im.onclick = () => zoom(im.src)));
  if ($("#pAuto")) $("#pAuto").onclick = () => {
    for (const g of G) if (g.found && !g.parts) { want.set(g.seq, g.found); if (!ans.get(g.seq).length) ans.set(g.seq, g.found_answers.slice()); }
    for (const g of G) { if (!g.choice) seg($(`[data-seg="${g.seq}"]`), NS, String(want.get(g.seq) || 0), (v) => { want.set(g.seq, Number(v)); drawOne(g); note(); }); drawOne(g); }
    note();
    toast(`${nFound}문제를 찾은 대로 골랐어요 — 확인한 뒤 「저장」`);
  };
  $("#pSave").onclick = async () => {
    const ch = changed();
    if (!ch.length) return;
    const b = $("#pSave"); b.disabled = true;
    try {
      const r = await api(`prints/${p.code}/parts`, { plan: ch.map((g) => [g.seq, want.get(g.seq) >= 2 ? Array.from({ length: want.get(g.seq) }, (_, k) => ({ answer: ans.get(g.seq)[k] || "" })) : null]) });
      toast(`저장했어요 — 채점 칸 ${r.items}개${r.marks ? ` · 채점 기록 ${r.marks}개 옮김` : ""}`, 4000);
      location.hash = "#/tt/print/" + p.code;
    } catch (e) { toast(e.message, 6000); b.disabled = false; }
  };
  note();
}

/* ───────────────────────── 7. 내보내기 (전사용 Gemini · 분석용 Claude) */
async function viewExport() {
  const students = await api("students");
  const d30 = new Date(Date.now() - 30 * 864e5 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const st = { from: store.get("expFrom", d30), to: store.get("expTo", today), level: store.get("expLevel", ""), sel: new Set(), list: [] };
  view.innerHTML = `<h1>내보내기</h1>
    <div class="card"><div class="opt">
      <label class="k">기간</label><div class="row"><input type="date" class="tin" id="eFrom" value="${st.from}"><span>~</span><input type="date" class="tin" id="eTo" value="${st.to}"><span class="sub small">이 기간에 만든 프린트 (분석용은 이 기간에 채점한 기록)</span></div>
      <label class="k">학교급</label><div id="eLevel"></div>
    </div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">프린트 <span class="sub small" id="eCnt"></span></h2>
      <div class="row"><button class="btn ghost small" id="eAll">모두 고르기</button><button class="btn ghost small" id="eNone">모두 빼기</button></div></div>
      <p class="sub small" style="margin:4px 0 8px">고르지 않으면 위 기간·학교급의 프린트 전체를 내보내요. 전사 상태: <span class="taskc all">문항+해설</span><span class="taskc sol">해설만</span><span class="taskc done">끝남</span></p>
      <div id="eList"></div></div>
    <div class="grid2">
      <div class="card" style="margin:0"><h2>전사용 <span class="sub small">Gemini</span></h2>
        <p class="sub small">문항 그림을 문항마다 한 쪽씩 모은 PDF와 <b>전사 가이드</b>를 한 묶음으로 만들어요. DB에 대조본이 없는 문항은 '문항+해설', DB에 문항이 있는데 해설이 없는 문항은 '해설만'으로 나눠 적어요.
        초등 문항은 대부분 '문항+해설'이에요. 매쓰플랫 해설 쪽이 있던 프린트는 그 해설 그림도 같이 넣어 옮겨 적게 해요.</p>
        <label class="small"><input type="checkbox" id="eDb" checked> DB와 대조하기 (로그인했을 때 · 매쓰플랫 유형명·정답률로 찾아요)</label><br>
        <label class="small"><input type="checkbox" id="eDone"> 이미 전사가 끝난 문항도 넣기</label>
        <div class="row" style="margin-top:10px"><button class="btn" id="eTr">전사용 내보내기</button></div>
        <div id="eTrOut"></div>
        <hr style="border:none;border-top:1px solid var(--line);margin:16px 0">
        <h3 style="margin:0 0 6px;font-size:15px">전사 결과 가져오기</h3>
        <p class="sub small" style="margin:0 0 8px">Gemini가 돌려준 <b>결과_…json</b>을 넣으면 수식 문법(mathir)을 검사해 통과한 것만 쌓고, 걸린 문항은 사유를 보여 줘요.</p>
        <label class="btn ghost" style="cursor:pointer">결과 JSON 고르기<input type="file" id="eImp" accept=".json,.txt,application/json" multiple hidden></label>
        <div id="eImpOut"></div></div>
      <div class="card" style="margin:0"><h2>분석용 <span class="sub small">Claude</span></h2>
        <p class="sub small">고른 프린트(없으면 위 기간에 채점한 것)의 <b>채점 결과·문항 그림·정답·학생 스캔본</b>과 분석 요청 가이드를 한 묶음으로 만들어요. 묶음을 Claude에게 올리면 풀이 과정과 오답까지 검토해 보고서를 만들어요.</p>
        <label class="k small">학생 (비우면 모두)</label><div id="eStu"></div>
        <div class="row" style="margin-top:10px"><button class="btn" id="eAn">분석용 내보내기</button></div>
        <div id="eAnOut"></div></div>
    </div>
    <p class="sub small" style="margin-top:14px">묶음(zip)은 이 브라우저에서 만들어 바로 받아요.</p>`;
  seg($("#eLevel"), [["", "전체"], ["초등", "초등"], ["중등", "중등"], ["고등", "고등"]], st.level, (v) => { st.level = v; store.set("expLevel", v); load(); });
  const stu = nameChips($("#eStu"), students, []);
  const draw = () => {
    $("#eCnt").textContent = `${st.list.length}개${st.sel.size ? ` · ${st.sel.size}개 고름` : ""}`;
    const tk = (t) => (t.all ? `<span class="taskc all">${t.all}</span>` : "") + (t.solution ? `<span class="taskc sol">${t.solution}</span>` : "") + (t.done ? `<span class="taskc done">${t.done}</span>` : "") + (t.db_item ? `<span class="taskc" title="애쉬레인 문항 key가 있는 프린트">DB ${t.db_item}</span>` : "");
    $("#eList").innerHTML = st.list.length ? `<table class="t exptbl"><tr><th></th><th>코드</th><th>제목</th><th>학교급</th><th>문항</th><th>전사 상태</th><th>채점</th><th>만든 때</th></tr>
      ${st.list.map((p) => `<tr class="click" data-c="${p.code}"><td><input type="checkbox" ${st.sel.has(p.code) ? "checked" : ""}></td><td class="code">${esc(p.code_fmt)}</td><td>${esc(p.title)}</td>
        <td class="small">${esc(p.level)}</td><td>${p.n_items}</td><td>${tk(p.tasks)}</td><td class="small">${p.n_gradings || "-"}${p.n_scans ? ` · 스캔 ${p.n_scans}` : ""}</td><td class="sub small">${shortWhen(p.created_at)}</td></tr>`).join("")}</table>` : `<div class="empty">이 기간에 만든 프린트가 없어요</div>`;
    $$("#eList tr[data-c]").forEach((tr) => (tr.onclick = (e) => { const c = tr.dataset.c; if (e.target.tagName !== "INPUT") $("input", tr).checked = !$("input", tr).checked; $("input", tr).checked ? st.sel.add(c) : st.sel.delete(c); $("#eCnt").textContent = `${st.list.length}개${st.sel.size ? ` · ${st.sel.size}개 고름` : ""}`; }));
  };
  const load = async () => {
    st.from = $("#eFrom").value; st.to = $("#eTo").value; store.set("expFrom", st.from); store.set("expTo", st.to);
    $("#eList").innerHTML = `<span class="busy"></span>불러오는 중…`;
    st.list = await api(`export/prints?from=${st.from}&to=${st.to}&level=${encodeURIComponent(st.level)}`);
    const have = new Set(st.list.map((p) => p.code));
    st.sel = new Set([...st.sel].filter((c) => have.has(c)));
    draw();
  };
  $("#eFrom").onchange = load; $("#eTo").onchange = load;
  $("#eAll").onclick = () => { st.list.forEach((p) => st.sel.add(p.code)); draw(); };
  $("#eNone").onclick = () => { st.sel.clear(); draw(); };
  const body = () => ({ codes: [...st.sel], from: st.from, to: st.to, level: st.level });
  const zips = new Map();
  const done = (r, extra) => { zips.set(r.zip_name, r.blob); return `<div class="card" style="margin:10px 0 0;background:#f0fdf4;border-color:#bbf7d0"><b>만들었어요</b> ${extra}
    <div class="sub small" style="word-break:break-all">${esc(r.zip_name)} · ${(r.blob.size / 1048576).toFixed(1)}MB</div>
    <div class="row" style="margin-top:6px"><button class="btn small" data-zip="${esc(r.zip_name)}">zip으로 받기</button></div></div>`; };
  const bindZip = (el) => $$("[data-zip]", el).forEach((b) => (b.onclick = () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(zips.get(b.dataset.zip)); a.download = b.dataset.zip; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  }));
  $("#eTr").onclick = async () => {
    const b = $("#eTr"); b.disabled = true; $("#eTrOut").innerHTML = `<p><span class="busy"></span>문항을 모으는 중…</p>`;
    try {
      const r = await api("export/transcribe", { ...body(), use_db: $("#eDb").checked, include_done: $("#eDone").checked });
      $("#eTrOut").innerHTML = done(r, `· ${r.n}문항 (문항+해설 ${r.n_all} · 해설만 ${r.n_sol}) · 묶음 ${esc(r.batch)}`) + (r.note ? `<p class="sub small">${esc(r.note)}</p>` : "") +
        `<p class="sub small">Gemini에 <b>00_먼저_읽기_전사가이드.md</b>와 <b>문항.pdf</b>(필요하면 목록.json·결과_양식.json·mathir.py)를 올리고 "가이드대로 해 줘"라고 하면 돼요.</p>`;
      bindZip($("#eTrOut"));
      load();
    } catch (e) { $("#eTrOut").innerHTML = `<p style="color:var(--x)">${esc(e.message)}</p>`; }
    b.disabled = false;
  };
  $("#eAn").onclick = async () => {
    const b = $("#eAn"); b.disabled = true; $("#eAnOut").innerHTML = `<p><span class="busy"></span>채점 기록과 스캔본을 모으는 중…</p>`;
    try {
      const names = stu.get();
      const ids = students.filter((x) => names.includes(x.name)).map((x) => x.id);
      const r = await api("export/analysis", { ...body(), student_ids: ids });
      $("#eAnOut").innerHTML = done(r, `· 채점 ${r.n_gradings}건 · 학생 ${r.n_students}명 · 프린트 ${r.n_prints}개 · 스캔본 ${r.n_scans}개`) +
        `<p class="sub small">Claude에게 zip(또는 폴더 안 파일들)을 올리고 "00_분석요청_가이드대로 분석해 줘"라고 하면 돼요.</p>`;
      bindZip($("#eAnOut"));
    } catch (e) { $("#eAnOut").innerHTML = `<p style="color:var(--x)">${esc(e.message)}</p>`; }
    b.disabled = false;
  };
  $("#eImp").onchange = async (e) => {
    const out = $("#eImpOut"); out.innerHTML = "";
    for (const f of e.target.files) {
      try {
        const d = await api("export/import", { name: f.name, text: await f.text() });
        out.innerHTML += `<div class="card" style="margin:10px 0 0"><b>${esc(f.name)}</b> · 통과 ${d.ok} · review ${d.review} · 걸림 ${d.bad.length}
          ${d.bad.length ? `<table class="t" style="margin-top:6px">${d.bad.slice(0, 40).map((x) => `<tr><td class="code">${esc(x.id)}</td><td class="small">${esc(x.why)}</td></tr>`).join("")}</table>` : ""}</div>`;
      } catch (err) { out.innerHTML += `<p style="color:var(--x)">${esc(f.name)}: ${esc(err.message)}</p>`; }
    }
    e.target.value = "";
    load();
  };
  await load();
}

async function viewAccount() { location.hash = "#/tt/grade"; }

/* ───────────────────────── 공유받은 스캔본 (#/tt/inbox) — vFlat 등에서 「공유 → 강사도구」 (안드로이드에서 앱으로 설치했을 때) */
async function refreshInboxTab() {
  const a = $("#tt-inboxTab");
  if (!a) return;
  const n = await S.inboxCount();
  a.hidden = !n;
  a.textContent = `받은 스캔본 ${n}`;
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
const shareHowto = () => `<div class="card"><h2>vFlat에서 바로 올리기 <span class="sub small">갤럭시탭 · 안드로이드</span></h2>
  <ol class="small" style="margin:0;padding-left:20px;line-height:1.9">
    <li>Chrome에서 강사도구를 연 채로 메뉴 ⋮ → <b>「앱 설치」</b>(또는 「홈 화면에 추가」) — 처음 한 번만${S.isStandalone() ? ` <span class="tag done">이 창은 앱</span>` : S.canPromptInstall() ? ` <button class="btn ghost small" id="ibInstall">지금 설치</button>` : ""}</li>
    <li>학생 기록 · 프린트 채점 기록 · 채점 결과에서 <b>스캔본 올리기</b> → 언제 스캔한 것인지 고르고 → <b>「vFlat으로 스캔」</b></li>
    <li>vFlat에서 스캔한 뒤 <b>공유 → 강사도구</b> → 그 채점에 「프린트 제목_학생_1차.pdf」로 저절로 올라가요</li>
  </ol>
  <p class="sub small" style="margin:8px 0 0">「vFlat으로 스캔」을 누르지 않고 vFlat에서 바로 공유해도 돼요 — 여기서 어느 채점인지 골라 올려요.</p></div>`;
const bindInstall = () => { if ($("#ibInstall")) $("#ibInstall").onclick = async () => { toast((await S.promptInstall()) ? "앱으로 설치했어요" : "설치하지 않았어요"); route(); }; };
async function viewInbox() {
  const files = await S.inboxList();
  if (!files.length) {
    view.innerHTML = `<h1>공유받은 스캔본</h1><div class="card"><div class="empty">받은 파일이 없어요</div></div>${shareHowto()}`;
    bindInstall();
    return;
  }
  const wait = S.getScanWait();
  return wait ? inboxUpload(files, wait) : inboxPick(files);
}
// 받은 파일을 채점 하나에 올림 — 이름은 「프린트 제목_학생_1차.pdf」, 올린 것은 받은 목록에서 지움
async function inboxUpload(files, target) {
  S.clearScanWait();          // 한 번 쓰면 지움 — 다음 공유는 다시 묻는다(다른 학생 것이 잘못 들어가지 않게)
  let d;
  try { d = await api("gradings/" + target.gid); } catch (e) { toast(e.message, 5000); return inboxPick(files); }
  const rd = target.round ?? null;
  const bw = bookWhere(d.print);
  const head = `${esc(d.student.name)} · ${esc(d.print.title)} ${bw ? `<span class="tag">교재</span>` : `<span class="code sub">${esc(d.print.code_fmt)}</span>`} · ${esc(whenText(rd))}`;
  const taken = new Set((d.scans || []).map((x) => x.name));
  const done = [], fail = [];
  for (let i = 0; i < files.length; i++) {
    view.innerHTML = `<h1>공유받은 스캔본</h1><div class="card"><span class="busy"></span>${head}에 올리는 중… (${i + 1}/${files.length})</div>`;
    const f = files[i];
    const name = S.sharedName({ title: d.print.title, student: d.student.name, round: rd }, f, taken);
    try {
      await uploadScan(target.gid, new File([f.blob], name, { type: f.type || f.blob.type || "" }), rd);
      await S.inboxDelete([f.id]);
      done.push(name);
    } catch (e) { fail.push(`${f.name}: ${e.message}`); }
  }
  store.set("shareLast", { gid: target.gid, round: rd });
  refreshInboxTab();
  view.innerHTML = `<h1>공유받은 스캔본</h1>
    <div class="card" style="${done.length ? "background:#f0fdf4;border-color:#bbf7d0" : ""}"><h2>${done.length ? `올렸어요 — ${head}` : "올리지 못했어요"}</h2>
      ${done.length ? `<div class="files">${done.map((n) => `<div class="file">${/\.pdf$/i.test(n) ? "📄" : "🖼"} ${esc(n)}</div>`).join("")}</div>` : ""}
      ${fail.length ? `<p class="small" style="color:var(--x)">${fail.map(esc).join("<br>")}</p>` : ""}
      <div class="row" style="margin-top:10px">${bw ? `<a class="btn" href="${bw}">이 교재의 스캔본 보기</a>` : `<a class="btn" href="#/tt/grade/${d.print.code}/${d.student.id}${d.latest === false ? "/a" + d.grading.attempt : ""}/done">이 채점의 스캔본 보기</a>`}
        ${fail.length ? `<button class="btn ghost" id="ibAgain">남은 것 다시</button>` : ""}${bw ? `<a class="btn ghost" href="#/tt/books">교재로</a>` : `<a class="btn ghost" href="#/tt/grade">채점으로</a>`}</div></div>`;
  if ($("#ibAgain")) $("#ibAgain").onclick = () => route();
}
// 기다리는 채점이 없을 때: 어느 채점 · 몇 차인지 골라 올림
async function inboxPick(files) {
  const gs = await api("gradings");
  const last = store.get("shareLast", null);
  let sel = last && gs.some((g) => g.id === last.gid) ? last.gid : null, pick = "";
  const total = files.reduce((a, f) => a + (f.size || 0), 0);
  view.innerHTML = `<h1>공유받은 스캔본</h1>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">받은 파일 ${files.length}개 <span class="sub small">${(total / 1048576).toFixed(1)}MB</span></h2>
        <button class="btn ghost small warn-t" id="ibDrop" title="올리지 않고 버리기">버리기</button></div>
      <div class="files">${files.map((f) => `<div class="file">${/pdf/.test(f.type) || /\.pdf$/i.test(f.name) ? "📄" : "🖼"} ${esc(f.name)} <span class="muted small">${(f.size / 1048576).toFixed(1)}MB · ${ago(f.at)}</span></div>`).join("")}</div></div>
    <div class="card"><h2>어느 채점에 올릴까요? <span class="sub small">이름은 「프린트 제목_학생_1차.pdf」처럼 붙여요</span></h2>
      <input class="tin" id="ibQ" placeholder="학생 이름 · 프린트 제목 · 코드로 찾기" style="width:100%;max-width:420px" autocomplete="off">
      <div id="ibList" style="margin-top:8px;max-height:46vh;overflow:auto"></div>
      <div class="scanwhen" style="margin-top:12px"><b>언제 스캔한 것인가요?</b><span id="ibSeg"></span></div>
      <div class="row"><button class="btn" id="ibGo" disabled>올리기</button><span class="sub small" id="ibNote"></span></div></div>`;
  const upd = () => {
    $("#ibGo").disabled = !(sel && pick);
    $("#ibNote").textContent = !sel ? "채점을 골라 주세요" : !pick ? "언제 스캔한 것인지 골라 주세요" : "";
  };
  const drawSeg = () => {
    const g = gs.find((x) => x.id === sel);
    const n = g && g.book ? BOOK_R : Math.max(2, (g && g.n_rounds) || 1);
    seg($("#ibSeg"), [...Array.from({ length: n }, (_, i) => [String(i + 1), whenText(i + 1)]), ["u", "확실하지 않음"]], pick, (v) => { pick = v; upd(); });
    upd();
  };
  const drawList = () => {
    const q = $("#ibQ").value.trim().toLowerCase().replace(/-/g, "");
    const rows = gs.filter((g) => !q || `${g.name} ${g.title} ${g.code}`.toLowerCase().replace(/-/g, "").includes(q));
    $("#ibList").innerHTML = rows.length ? `<table class="t">${rows.slice(0, 60).map((g) => `<tr class="click${g.id === sel ? " sel" : ""}" data-g="${g.id}">
      <td style="width:28px"><input type="radio" name="ibg" ${g.id === sel ? "checked" : ""}></td><td><b>${esc(g.name)}</b></td><td>${esc(g.title)} ${g.book ? "" : attTag(g.attempt, g.n_attempts)}</td><td class="code">${g.book ? "" : esc(g.code_fmt)}</td>
      <td>${g.book ? `<span class="tag">교재</span>` : `${statusTag(g.status)}${g.n_rounds > 1 ? ` <span class="tag ses">${g.n_rounds}차</span>` : ""}`}</td><td class="sub small">${shortWhen(g.updated_at)}</td></tr>`).join("")}</table>`
      : `<div class="empty">맞는 채점이 없어요</div>`;
    $$("#ibList tr[data-g]").forEach((tr) => (tr.onclick = () => { sel = +tr.dataset.g; drawList(); drawSeg(); }));
  };
  $("#ibQ").oninput = drawList;
  $("#ibGo").onclick = () => inboxUpload(files, { gid: sel, round: pick === "u" ? null : Number(pick) });
  $("#ibDrop").onclick = async (e) => {
    if (!confirmInline(e.currentTarget)) return;
    await S.inboxDelete(files.map((f) => f.id));
    toast("받은 파일을 버렸어요");
    route();
  };
  drawList(); drawSeg();
}

const EV = {
  convert: "변환", register: "프린트 등록", student_add: "학생 추가", student_edit: "학생 수정", grading_start: "채점 시작", grading_resume: "채점 이어서",
  grading_close: "채점 닫음", answers_edit: "정답 입력", answer_attach: "정답 PDF 첨부", targets_add: "대상 추가", print_delete: "프린트 지움", print_rename: "프린트 이름 고침",
  class_used: "수업 사용", class_graded: "채점 기록", class_reviewed: "오답 풀이", class_homework: "숙제",
  print_out: "출력", scan_add: "스캔본 올림", scan_upload: "스캔본 올림", scan_round: "스캔본 차수 바꿈", scan_delete: "스캔본 지움", export_transcribe: "전사용 내보내기", export_analysis: "분석용 내보내기",
  import_transcripts: "전사 결과 가져옴", anon_backfill: "예전 프린트 이름 지움", cloud_conflict: "기록 충돌 보관",
  grading_reopen: "채점 다시 엶", retry_start: "다음 차 채점 시작", reattempt_start: "재응시 시작", attempt_reorder: "응시 차례 바꿈", round_delete: "마지막 차 지움", grading_delete: "채점 기록 지움",
  print_purge: "프린트 완전히 지움", print_restore: "프린트 되살림", hw_notice: "숙제 알림", wrongset_make: "오답 프린트 만듦", library_register: "보관함에서 등록",
  library_import: "보관함에 옮겨 옴", pc_import: "PC 자료 옮겨 옴",
  grading_pass: "푼 데까지만 채점 완료", grading_unpass: "넘어가기 되돌림", item_unpass: "넘어감 풀기", print_variant: "동물 버전 출력", round_month: "채점 데이터 달", print_curriculum: "프린트 학년 · 학기", print_difficulty: "프린트 난이도",
  book_add: "교재 등록", book_edit: "교재 고침", book_assign: "교재 붙임", book_unassign: "교재 뺌", book_delete: "교재 지움", book_log: "교재 기록", student_month: "재원 · 원비", fee_plan: "원비표", attendance: "결석부", book_import: "교재 분석 넣음", book_mark: "교재 채점", question: "물어볼 것", export_book: "교재 분석 맡기기",
};
function evDetail(e) {
  const d = e.detail || {};
  switch (e.kind) {
    case "register": return `${d.items}문항 · ${{ manifest: "등록 정보", auto: "자동 분할", pages: "쪽 단위" }[d.mode === "pages" ? "pages" : d.method] || ""} · 정답 ${d.answers}${d.targets && d.targets.length ? " · 대상 " + d.targets.map(esc).join(", ") : ""}`;
    case "hw_notice": return `${hwWhat(d)} · ${hwDetail(d)}`;
    case "convert": return `${d.items}문항 · ${d.pages}쪽 · ${esc(d.template)}${d.targets && d.targets.length ? " · 대상 " + d.targets.map(esc).join(", ") : ""}`;
    case "grading_close": return `${{ done: "다 채점", unsolved: "아이가 덜 풂", ungraded: "채점 덜 함" }[d.reason] || ""} · ${d.session}회차 · O ${d.O} / X ${d.X} / 안 풂 ${d.U}${d.none ? " / 남음 " + d.none : ""}`;
    case "grading_resume": return `이전 상태: ${(STATUS[d.was] || [d.was])[0]}`;
    case "grading_pass": return `${d.kind === "retry" ? `${d.round}차에서 안 매긴 ${d.n}문항 뺌` : `남은 ${d.n}문항 넘어감`} · ${(STATUS[d.status] || [d.status || ""])[0]}${d.undone_by ? " · 되돌림" : ""}`;
    case "grading_unpass": return `${d.n || 0}문항 되돌림 · 넘기기 전 상태로`;
    case "print_variant": { const a = animalById(d.animal); return `${esc(fmtCode(d.code || ""))} · ${esc(a ? a.name : d.animal || "")} · ${esc(modeName(d.mode || ""))}`; }
    case "item_unpass": return d.undo_of ? `<b>되돌림</b> · ${(d.seqs || []).length || d.n || 0}문항 다시 넘어감` : `${(d.seqs || []).length || d.n || 0}문항 넘어감 → 안 매김${d.undone_by ? " · 되돌림" : ""}`;
    case "round_month": {
      const what = d.table === "multi" ? `채점 데이터 ${(d.rows || []).length}개` : `${esc(d.name || "")} · ${esc(d.title || "")} ${d.round || ""}차`;
      return d.undo_of ? `<b>되돌림</b> · ${what} — 전 달로` : `${what} → ${d.month ? esc(ymText(d.month, today)) + " 데이터" : "정한 달 지움"}`;
    }
    case "answers_edit": return `${d.n}칸`;
    case "print_rename": { const one = (x) => esc((x && x.title) || "") + (x && x.sub ? ` <span class="sub">${esc(x.sub)}</span>` : ""); return `${esc(fmtCode(d.code || ""))} · ${one(d.before)} → ${one(d.after)}`; }
    case "print_curriculum": { const one = (x) => (!x || !x.g ? "정하지 않음" : `${x.g}${x.unit ? ` ${x.no}. ${x.unit}` : ""}`); return `${esc(fmtCode(d.code || ""))} · ${esc(one(d.before))} → ${esc(one(d))}`; }
    case "print_difficulty": return `${esc(fmtCode(d.code || ""))} · ${esc(d.before || "모름")} → ${esc(d.difficulty || "모름")}`;
    case "scan_upload": case "scan_round": case "scan_delete":
      return [esc(d.name || ""), "round" in d ? esc(whenText(d.round)) : "", d.pages ? `${d.pages}쪽` : ""].filter(Boolean).join(" · ");
    case "grading_start": case "student_add": return "";
    case "book_add": case "book_edit": case "book_assign": case "book_unassign": case "book_delete": return esc(d.title || "");
    case "book_import": { const s0 = d.summary || {}; return `${d.undo_of ? "<b>되돌림</b> · " : ""}${esc(d.title || "")}${d.undo_of ? "" : ` · 새 결과 ${s0.marks_new || 0} · 바뀐 결과 ${s0.marks_changed || 0} · 확인할 것 ${s0.checks || 0}`}`; }
    case "book_mark": {
      const one = (x) => (!x ? "없음" : `${x.round}차 ${x.unsolved ? "안 풀고 X" : x.result === "O" && x.mark === "box" ? "풀어 줌" : RES_KO[x.result] || x.result}`);
      return `${d.undo_of ? "<b>되돌림</b> · " : ""}${esc(d.title || "")} · ${d.page ?? ""}쪽 ${esc(d.label || "")} · ${esc(!d.before ? "적음: " + one(d.after) : !d.after ? "지움: " + one(d.before) : one(d.before) + " → " + one(d.after))}`;
    }
    case "question": { const s0 = d.summary || {}; return `${d.undo_of ? "<b>되돌림</b> · " : ""}${esc(d.title || "")}${s0.page != null ? ` · ${s0.page}쪽 ${esc(s0.label || "")}` : ""} · ${esc({ fix: "내 실수 — 틀림으로", accept: "맞다고 인정", reason: "이유 적음", set: "골랐음", dismiss: "넘김" }[s0.action] || "")}`; }
    case "export_book": return `${esc(d.title || "")} · 스캔본 ${d.scans || 0}개`;
    case "attendance": {
      const one = (x) => (!x ? "없음" : `${(AK[x.kind] || [x.kind])[0]}${x.reason ? ` (${x.reason})` : ""}${x.checked ? ` · 확인 ${CHK[x.checked]}` : ""}`);
      const what = !d.before ? `적음: ${one(d.after)}` : !d.after ? `지움: ${one(d.before)}` : `${one(d.before)} → ${one(d.after)}`;
      return `${d.undo_of ? "<b>되돌림</b> · " : ""}${d.day ? md(d.day) + " · " : ""}${esc(what)}`;
    }
    case "student_month": {
      const one = (x) => (!x ? "없음" : `${MST[x.status] || x.status}${x.per_week ? " 주" + x.per_week : ""}${x.fee != null ? " " + fmtMan(x.fee) : ""}${x.note ? ` (${x.note})` : ""}`);
      const what = !d.before ? `적음: ${one(d.after)}` : !d.after ? `지움: ${one(d.before)}` : `${one(d.before)} → ${one(d.after)}`;
      return `${d.undo_of ? "<b>되돌림</b> · " : ""}${d.month ? monthLabel(d.month) + " · " : ""}${esc(what)}`;
    }
    case "fee_plan": {
      const rows = d.rows || [], one = (x) => `${x.level} 주${x.per_week} ${fmtMan(x.fee)}`;
      const parts = rows.slice(0, 4).map((r) => (!r.before ? `+ ${one(r.after)}` : !r.after ? `− ${one(r.before)}` : `${one(r.before)}${r.before.fee !== r.after.fee ? " → " + fmtMan(r.after.fee) : " 고침"}`));
      return `${d.undo_of ? "<b>되돌림</b> · " : ""}${d.month ? ymLabel(d.month) + "부터 · " : ""}${esc(parts.join(" · "))}${rows.length > 4 ? ` 외 ${rows.length - 4}칸` : ""}`;
    }
    case "book_log": {
      const one = (x) => (!x ? "없음" : x.kind === "solved" ? `${x.pages ? x.pages + "쪽 · " : ""}${x.page_to}쪽까지` : x.kind === "graded" ? `${x.round ? x.round + "차 " : ""}${x.pages ? x.pages + "쪽" : "쪽 안 적음"}` : `${md(x.day)} 줌`);
      const k = { solved: "진도", graded: "채점한 날", solution: "해설지" }[d.kind] || d.kind;
      const day0 = (d.after || d.before || {}).day;
      const what = !d.before ? `적음: ${one(d.after)}` : !d.after ? `지움: ${one(d.before)}` : `${one(d.before)} → ${one(d.after)}`;
      return `${d.undo_of ? "<b>되돌림</b> · " : ""}${esc(d.title || "")} · ${esc(k)}${d.kind !== "solution" && day0 ? " " + md(day0) : ""} · ${esc(what)}${d.note ? "" : ""}`;
    }
    default:
      if (e.kind.startsWith("class_")) return `${d.date} · ${d.prints ? d.prints.length : 0}개${d.edited ? " (수정)" : ""}`;
      return Object.entries(d).map(([k, v]) => `${esc(k)}: ${esc(typeof v === "object" ? JSON.stringify(v) : v)}`).join(" · ");
  }
}
async function viewLog() {
  const ev = await api("events?limit=1000");
  let f = store.get("logFilter", "all");
  const groups = { all: "전체", convert: "변환·등록", grading: "채점", class: "수업 기록", book: "교재", student: "학생 · 재원", att: "결석부", etc: "기타" };
  const grp = (k) => (k === "convert" || k === "register" ? "convert" : k.startsWith("grading") || k === "round_month" ? "grading" : k.startsWith("class") ? "class" : k.startsWith("book") || k === "question" || k === "export_book" ? "book" : k.startsWith("student") || k === "fee_plan" ? "student" : k === "attendance" ? "att" : "etc");
  const week = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const recent = ev.filter((e) => day(e.at) >= week);
  const cnt = (pred) => recent.filter(pred).length;
  view.innerHTML = `<h1>업무 기록</h1>
    <div class="card"><h2>최근 7일</h2><div class="gsum">
      <span class="n">변환 ${cnt((e) => e.kind === "convert")}</span>
      <span class="n">등록 ${cnt((e) => e.kind === "register")}</span>
      <span class="n">채점 완료 ${cnt((e) => e.kind === "grading_close" && e.detail.reason === "done")}</span>
      <span class="n">덜 풂 ${cnt((e) => e.kind === "grading_close" && e.detail.reason === "unsolved")}</span>
      <span class="n">수업 기록 ${new Set(recent.filter((e) => e.kind.startsWith("class_")).map((e) => e.student_id + ":" + e.detail.date)).size}</span>
      <span class="n">학생 ${new Set(recent.filter((e) => e.student_id).map((e) => e.student_id)).size}명</span></div>
      <p class="sub small" style="margin-bottom:0">입력 · 활동이 모두 여기에 남아요. 잘못 넣은 교재 기록 · 재원 · 원비 · 결석부는 줄 끝 「되돌리기」로 되돌려요(그 뒤에 또 바뀌었으면 그 화면에서 고쳐 주세요).</p></div>
    <div class="card"><div id="lf"></div><div id="lt" style="margin-top:10px"></div></div>`;
  const draw = () => {
    const list = ev.filter((e) => f === "all" || grp(e.kind) === f).slice(0, 400);
    $("#lt").innerHTML = list.length ? `<table class="t"><tr><th>때</th><th>무엇</th><th>학생</th><th>프린트</th><th>내용</th><th></th></tr>${list.map((e) => `<tr${e.detail && e.detail.undone_by ? ` style="opacity:.55"` : ""}>
      <td class="sub small" style="white-space:nowrap">${shortWhen(e.at)}</td><td><b>${esc(EV[e.kind] || e.kind)}</b></td><td>${esc(e.student || "")}</td>
      <td class="small">${e.code ? `<a href="#/tt/print/${e.code}">${esc(e.title || "")}</a>` : ""}</td><td class="small sub">${evDetail(e)}</td>
      <td>${e.detail && (e.detail.table || e.kind === "grading_pass" || (e.kind === "item_unpass" && !e.detail.undo_of)) ? (e.detail.undone_by ? `<span class="tag">되돌림</span>` : `<button class="btn ghost small nowrap" data-undo="${e.id}" title="이 입력 전으로 되돌려요">되돌리기</button>`) : ""}</td></tr>`).join("")}</table>` : `<div class="empty">없어요</div>`;
    $$("[data-undo]", $("#lt")).forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try { await api("undo", { events: [+b.dataset.undo] }); toast("되돌렸어요"); route(); } catch (e) { toast(e.message, 6000); b.disabled = false; }
    }));
  };
  seg($("#lf"), Object.entries(groups), f, (v) => { f = v; store.set("logFilter", v); draw(); });
  draw();
}

route();
// 언제든 맨 위로 — 아래로 내려가면 오른쪽 아래에 떠 있는 단추
const topBtn = $("#tt-top");
const onScrollTop = () => { if (topBtn) topBtn.hidden = window.scrollY < 400; };
if (topBtn) topBtn.onclick = () => { window.scrollTo({ top: 0, behavior: "smooth" }); topBtn.blur(); };
window.addEventListener("scroll", onScrollTop, { passive: true });
onScrollTop();
// 전체화면 — 태블릿에서 강사도구만 화면 가득: 시록고 머리 · 메뉴를 숨기고, 브라우저가 되면 전체화면까지(안 되면 숨기기만)
//   브라우저 전체화면을 끝내면(Esc · 뒤로 몸짓) 강사도구 전체화면도 함께 끝난다
const fullBtn = $("#tt-full"), DE = document.documentElement;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
let wasFs = false;
const setFull = (on) => {
  DE.classList.toggle("tt-full", on);
  if (fullBtn) {
    fullBtn.innerHTML = on ? ICO_SHRINK : ICO_EXPAND;
    fullBtn.classList.toggle("on", on);
    fullBtn.title = on ? "전체화면 끝내기" : "전체화면 — 강사도구만 화면 가득(태블릿)";
    fullBtn.setAttribute("aria-label", on ? "전체화면 끝내기" : "전체화면");
  }
};
const fsOn = async () => {
  try { if (!fsEl()) await (DE.requestFullscreen ? DE.requestFullscreen({ navigationUI: "hide" }) : DE.webkitRequestFullscreen && DE.webkitRequestFullscreen()); } catch { /* 못 하면 숨기기만 */ }
};
const fsOff = async () => {
  try { if (fsEl()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen()); } catch { /* */ }
};
const onFs = () => { const now = !!fsEl(); if (wasFs && !now) setFull(false); wasFs = now; };
if (fullBtn) fullBtn.onclick = () => { const on = !DE.classList.contains("tt-full"); setFull(on); (on ? fsOn : fsOff)(); fullBtn.blur(); };
document.addEventListener("fullscreenchange", onFs);
document.addEventListener("webkitfullscreenchange", onFs);
setFull(DE.classList.contains("tt-full"));
// PC 강사도구 자료 폴더를 기억해 두었으면(옮겨 오기), 열 때 · 창으로 돌아올 때 PC에서 새로 등록한 것을 더한다
const pcAuto = () => { pcAutoSync({ view, toast, esc }).catch(() => {}); };
const onVis = () => { if (document.visibilityState === "visible") pcAuto(); };
pcAuto();
document.addEventListener("visibilitychange", onVis);
S.registerShareWorker();
const onVisInbox = () => { if (document.visibilityState === "visible") refreshInboxTab(); };
document.addEventListener("visibilitychange", onVisInbox);
return () => {
  unmountReact();
  document.removeEventListener("fullscreenchange", onFs);
  document.removeEventListener("webkitfullscreenchange", onFs);
  DE.classList.remove("tt-full");                  // 강사도구를 떠나면 전체화면도 끝
  fsOff();
  window.removeEventListener("scroll", onScrollTop);
  document.removeEventListener("visibilitychange", onVis);
  document.removeEventListener("visibilitychange", onVisInbox);
  window.removeEventListener("hashchange", onHash);
  window.removeEventListener("beforeunload", onUnload);
  document.onkeydown = null;
  mo.disconnect();
  if (leaveGuard && leaveGuard.silent) leaveGuard.silent().catch(() => {});
};
}
