/* 강사도구 「보고서」 탭 — 학부모 학습 보고서 만들기 (2026-12-01)
   #/tt/report            학생 고르기 · 지난 보고서
   #/tt/report/s/<학생id>   새 보고서      #/tt/report/r/<보고서id>  저장한 보고서 이어서
   흐름: 기간 → ① 외부 보고서(매쓰플랫 PDF 등록 · 고르기) → ② 원천 고르기(프린트 · 교재 채점을 넣은 달 · 채점 일자로) → ③ 스캔본 넣기/빼기
        → ④ 발췌 후보 → 보낼 것 → ⑤ 테스트 → ⑥ 학년 · 학기 확인 → ⑦ 1차 생성(미리 보기에서 섹션 빼고 더하기 · 차례; 코멘트가 비었으면 초안을 넣어 둠)
        → ⑧ 강사 코멘트(1차 생성본을 보고 고침) → ⑨ 연구자료 → 최종 생성 = 학생 보고서로 등록(그 전까지는 임시 저장).
        등록한 보고서도 같은 화면에서 고치고 다시 최종 생성하면 등록본이 바뀐다. */
import * as B from "./backend";
import * as D from "./reportdata";
import { REASONS, matchResearch, parseTypeTable, EXCERPT_PLANS, planOf, autoChoose, sameSheet, ownMonth } from "./reportcore";
import { draftComment, findAvoid, mergeRules, PART_LABELS, scopeSentence, putScope } from "./commentgen";
import { RESEARCH, researchById } from "./research";
import { reportHtml, REASON_C, sectionOrder, emptySections } from "./reportdoc";
import { gyeokeonOf } from "./reportgy";
import { loadGyeokeon } from "../gyeokeon/data";
import { GRADES, gradeWords, studentAnchor } from "./curriculum";
import { todayStr, ymLabel, localDay } from "./logic";
import { bundleList, checkBundle, pubUrl, PUB_CARD_HTML, pubRowsHtml } from "./reportpub";
import { qrSvg } from "../../../lib/qrmatrix";
import { trendFor, TEST_SQL } from "./tests";

const md = (d) => (d ? `${+d.slice(5, 7)}/${+d.slice(8, 10)}` : "");
const fmtCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c || "");
const lsKey = (sid) => `tt:report:draft:${sid}`;
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 안 돼도 됨 */ } };

// 기본 기간: 이달 7일까지는 「지난달 1일 ~ 오늘」(늦게 채점한 것까지), 그 뒤는 「이달 1일 ~ 오늘」
export function defaultPeriod(today = todayStr()) {
  const [y, m, d] = today.split("-").map(Number);
  if (d <= 7) { const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; return { start: `${py}-${String(pm).padStart(2, "0")}-01`, end: today }; }
  return { start: `${y}-${String(m).padStart(2, "0")}-01`, end: today };
}
// 제목: 기간 가운데 날의 달 — 「11월 학습 보고서」
export function defaultTitle(p) {
  const a = Date.parse(p.start + "T00:00:00Z"), b = Date.parse(p.end + "T00:00:00Z");
  const mid = new Date((a + b) / 2);
  return `${mid.getUTCMonth() + 1}월 학습 보고서`;
}
// 외부 보고서는 한 달 몫(month) — 보고서 기간의 몫 달과 같으면 미리 고른다
const reportMonth = (p) => ownMonth(p.start, p.end, "");
const extMonth = (e) => e.month || ownMonth(e.period_start, e.period_end, "");
const monthKo = (m) => (m ? `${+m.slice(5, 7)}월` : "");
const monthsAgo = (m, k) => { const [y, mm] = m.split("-").map(Number); return new Date(Date.UTC(y, mm - 1 - k, 1)).toISOString().slice(0, 7); };
const overlaps = (e, p) => extMonth(e) === reportMonth(p);

// 스캔 쪽 그림에서 자리(0~1)를 잘라 data URL로
async function cropData(scanId, page, box, maxW = 1000) {
  const blob = await B.scanImage(scanId, Math.max(0, (page || 1) - 1));
  const img = await createImageBitmap(blob);
  const [x0, y0, x1, y1] = box || [0, 0, 1, 1];
  const sx = Math.round(x0 * img.width), sy = Math.round(y0 * img.height);
  const sw = Math.max(4, Math.round((x1 - x0) * img.width)), sh = Math.max(4, Math.round((y1 - y0) * img.height));
  const k = Math.min(1, maxW / sw);
  const c = document.createElement("canvas");
  c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.86);
}
async function urlToData(url) {
  const b = await (await fetch(url)).blob();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
}

export async function reportView(ctx, ...parts) {
  const { view, esc } = ctx;
  if (parts[0] === "s" && parts[1]) return editor(ctx, { sid: Number(parts[1]) });
  if (parts[0] === "r" && parts[1]) return editor(ctx, { id: Number(parts[1]) });
  // 첫 화면
  const [sts, reps] = await Promise.all([D.students(), D.reportList()]);
  const name = new Map(sts.map((s) => [s.id, s.name]));
  view.innerHTML = `<div class="card"><h2 style="margin-top:0">학부모 학습 보고서</h2>
    <p class="sub">매쓰플랫 보고서(기간을 넉넉히 잡아 받은 PDF)와 강사도구 채점 기록을 골라 합치고, 풀이 스캔본에서 발췌를 골라 보냅니다. 보고서는 성적표가 아니에요 — 결과는 일제고사로.</p>
    <div class="chips">${sts.filter((s) => s.active).map((s) => `<a class="chip pick" style="text-decoration:none" href="#/tt/report/s/${s.id}">+ ${esc(s.name)}</a>`).join("")}</div></div>
    <div class="card"><h3 style="margin-top:0">지난 보고서</h3>
    ${reps === null ? `<p class="small" style="color:var(--warn)">${esc(D.REPORT_SQL)}</p>`
      : reps.length ? `<table class="rp-tbl">${reps.map((r) => `<tr class="click" data-href="#/tt/report/r/${r.id}"><td><b>${esc(name.get(r.student_id) || "?")}</b></td><td>${esc(r.title)}</td>
        <td class="small sub">${md(r.period_start)} ~ ${md(r.period_end)}</td>
        <td>${r.status === "done" ? `<span class="tag done">등록</span>${r.options?.changed ? ` <span class="small sub">고치는 중</span>` : ""}` : `<span class="tag">임시 저장</span>`}</td>
        <td class="nowrap">${r.status === "done" && r.options?.snapshot ? `<button class="btn ghost small" data-snap="${esc(r.options.snapshot)}">등록본 열기</button>` : ""}</td></tr>`).join("")}</table>
        <p class="small sub" style="margin:8px 0 0">줄을 누르면 같은 화면에서 고칠 수 있어요. 「등록」은 최종 생성한 보고서, 「임시 저장」은 아직 만드는 중인 보고서예요.</p>`
      : `<div class="empty">아직 없어요</div>`}</div>
    ${PUB_CARD_HTML}`;
  // ── 상세 보고서(웹) 게시 목록 · 묶음 올리기
  const pubRows = () => {
    const el = view.querySelector("#rpPubList"), rs = (reps || []).filter((r) => r.options?.share?.token);
    if (!el) return;
    el.innerHTML = pubRowsHtml(rs.map((r) => ({ id: r.id, name: name.get(r.student_id) || "?", title: r.title, options: r.options })), { origin: location.origin, day: (iso) => md(localDay(iso)) });
    el.querySelectorAll("[data-pq]").forEach((b) => (b.onclick = () => { const r = rs.find((x) => x.id === Number(b.dataset.pq)), u = pubUrl(r.options.share.token);
      ctx.modal(`<h2>${esc(name.get(r.student_id) || "")} · 상세 보고서 주소</h2><div style="width:200px;margin:0 auto">${qrSvg(u, { level: "M" })}</div>
        <p class="small" style="word-break:break-all;text-align:center;margin:8px 0 0"><code>${esc(u)}</code></p><p class="small sub" style="text-align:center">이 주소를 아는 사람은 로그인 없이 볼 수 있어요 — 그 가정에만 전해 주세요.</p>`,
        [{ label: "주소 복사", value: "copy" }, { label: "닫기", value: null, cls: "ghost" }]).then((v) => { if (v === "copy") navigator.clipboard?.writeText(u).then(() => ctx.toast("주소를 복사했어요"), () => ctx.toast("복사하지 못했어요 — 주소를 길게 눌러 복사해 주세요", 4000)); }); }));
    el.querySelectorAll("[data-poff]").forEach((b) => (b.onclick = async () => { const r = rs.find((x) => x.id === Number(b.dataset.poff));
      if (!(await ctx.modal(`<h2>주소를 닫을까요?</h2><p><b>${esc(name.get(r.student_id) || "")}</b> · ${esc(r.title)} — QR을 비춰도 상세 보고서가 열리지 않게 돼요. 같은 묶음 파일을 다시 올리면 인쇄한 QR 그대로 다시 열려요.</p>`, [{ label: "그만두기", value: false, cls: "ghost" }, { label: "닫기", value: true, cls: "warn" }]))) return;
      try { const share = await D.pubOff(r.id); if (share) r.options = { ...r.options, share }; ctx.toast("주소를 닫았어요"); pubRows(); } catch (e) { ctx.toast(e.message, 5000); } }));
  };
  pubRows();
  const pf = view.querySelector("#rpPubFile"), pm = view.querySelector("#rpPubMsg");
  if (pf) pf.onchange = async () => {
    const files = [...pf.files]; pf.value = "";
    if (!files.length || reps === null) return;
    let ok = 0; const bad = [];
    for (const f of files) {
      let list = [];
      try { list = bundleList(JSON.parse(await f.text())); } catch { list = []; }
      if (!list.length) { bad.push(`${f.name}: 상세 보고서 묶음 파일이 아니에요`); continue; }
      for (const b of list) {
        const who = b?.doc?.student?.name || "?", errs = checkBundle(b), rep = (reps || []).find((r) => r.id === b.reportId);
        if (errs.length) { bad.push(`${who}: ${errs[0]}`); continue; }
        try {
          pm.textContent = `${who} 올리는 중…`;
          const res = await D.pubSave(b, (sid) => name.get(sid) || null, (k, n) => { pm.textContent = `${who} 올리는 중… ${k}/${n}`; });
          if (rep) rep.options = { ...(rep.options || {}), share: res.share };
          ok++;
        } catch (e) { bad.push(`${who}: ${e.message}`); }
      }
    }
    pm.textContent = "";
    pubRows();
    if (bad.length) ctx.modal(`<h2>상세 보고서 게시</h2><p>${ok}개 게시했어요.</p><p style="color:var(--warn)">올리지 못한 것:</p><ul>${bad.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
    else ctx.toast(`상세 보고서 ${ok}개를 게시했어요 — QR로 열려요`, 5000);
  };
  view.querySelectorAll("tr[data-href]").forEach((tr) => (tr.onclick = () => (location.hash = tr.dataset.href)));
  view.querySelectorAll("[data-snap]").forEach((b) => (b.onclick = async (ev) => {
    ev.stopPropagation();
    const w = window.open("", "_blank");                               // 창을 먼저 열어 둠(받는 동안 막히지 않게)
    try { const u = await D.snapshotOpen(b.dataset.snap); if (w) w.location.href = u; else window.open(u, "_blank"); } catch (e) { if (w) w.close(); ctx.toast(e.message, 5000); }
  }));
}

/* ───────────────────────── 보고서 만들기 */
async function editor(ctx, { sid, id }) {
  const { view, $, $$, esc, toast } = ctx;
  let st;
  if (id) {
    const r = await D.reportGet(id);
    if (!r) throw new Error("보고서를 찾지 못했어요");
    st = r;
  } else {
    const p = defaultPeriod();
    st = lsGet(lsKey(sid)) || { student_id: sid, title: defaultTitle(p), period_start: p.start, period_end: p.end,
      picks: { ext: [], rounds: [], books: [] }, scans: { off: [], cands: [], chosen: [], edits: {} }, comment: "", research: [], options: { selfcheck: true }, status: "draft" };
    st.fresh = !st.id && !(st.picks.rounds || []).length;
  }
  st.picks = { ext: [], rounds: [], books: [], ...(st.picks || {}) };
  st.scans = { off: [], cands: [], chosen: [], edits: {}, ...(st.scans || {}) };
  st.options = { ...(st.options || {}) };
  // 섹션 차례 · 넣기(예전 저장본의 자가진단 · 테스트 끄기도 옮겨 옴)
  if (!Array.isArray(st.options.sections)) {
    st.options.sections = sectionOrder(null).map((x) => ({ id: x.id, on: x.id === "selfcheck" ? st.options.selfcheck !== false : x.id === "tests" ? st.options.tests !== false : x.on }));
  }
  const stu = (await D.students()).find((s) => s.id === st.student_id);
  if (!stu) throw new Error("학생을 찾지 못했어요");
  let ext = null, src = null, scans = [], built = null, dirty = false, suggest = null;
  let rules = await D.rulesGet();
  let trend;                                                // 최근 6개월 테스트(undefined = 읽는 중, null = 표 없음)
  const P = () => ({ start: st.period_start, end: st.period_end });
  let prep = null, stale = false;                           // 1차 생성 자료(발췌 그림 · 프린트 그림까지) — 원천이 바뀌면 stale
  const mark = (data = true) => {
    dirty = true; if (data && prep) { stale = true; drawPreviewNote(); }
    if (st.status === "done" && !st.options.changed) { st.options.changed = true; drawState(); }     // 등록한 뒤 고친 것이 있음
    if (!st.id) lsSet(lsKey(st.student_id), { ...st, fresh: false });
  };
  const sumOpts = () => ({ anchor: studentAnchor(stu.grade), gradeMap: rules.gradeMap || null, reportId: st.id || null,
    dupIds: st.options.dupIds || [], history: st.options.history || null });
  const buildNow = () => D.build(st.student_id, P(), st.picks, st.scans.off, planOf(st.options.plan).pool, sumOpts());
  const monthOfTitle = () => { const mm = /(\d{1,2})\s*월/.exec(st.title || ""); return mm ? `${+mm[1]}월` : monthKo(reportMonth(P())); };
  const secOn = (id) => !!sectionOrder(st.options.sections).find((x) => x.id === id)?.on;
  const hasExcerpts = () => secOn("excerpts") && st.scans.chosen.length > 0;
  const draftNow = () => draftComment({ name: stu.name, grade: stu.grade || "", month: monthOfTitle(), summary: built.summary, extDetail: built.detail, excerpts: hasExcerpts() }, rules);

  view.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(stu.name)} · 학부모 보고서</h2>
      <a class="btn ghost small" href="#/tt/report">← 보고서 목록</a></div>
    <div class="row rp-period" style="margin-top:10px">
      <label>제목 <input id="rpTitle" class="tin" style="width:180px"></label>
      <label>기간 <input type="date" id="rpFrom"> ~ <input type="date" id="rpTo"></label>
      <button class="btn ghost small" id="rpReload">이 기간으로 다시 보기</button></div>
    <p class="small sub" style="margin:6px 0 0">채점한 날이 기간 안인 것을 미리 골라 둡니다. 늦게 채점한 지난달 숙제 · 미리 채점한 것은 아래에서 직접 넣고 빼세요.</p>
    <p class="small" id="rpOthers" style="margin:6px 0 0"></p></div>
    <div class="card" id="rpExt"></div>
    <div class="card" id="rpSrc"></div>
    <div class="card" id="rpScans"></div>
    <div class="card" id="rpCands"></div>
    <div class="card" id="rpTests"></div>
    <div class="card" id="rpGrades"></div>
    <div class="card" id="rpPreview"></div>
    <div class="card" id="rpComment"></div>
    <div class="card" id="rpResearch"></div>
    <div class="stickybar bottom"><div class="card row" style="margin:0">
      <span id="rpState" class="small"></span>
      <button class="btn ghost" id="rpSave">임시 저장</button>
      <button class="btn big" id="rpFinal">최종 생성 · 학생 보고서로 등록</button>
      <button class="btn ghost" id="rpSnap" hidden>등록본 열기</button>
      ${st.id ? `<button class="btn ghost small" id="rpDel" style="margin-left:auto">이 보고서 지우기</button>` : ""}</div></div>`;
  $("#rpTitle").value = st.title; $("#rpFrom").value = st.period_start; $("#rpTo").value = st.period_end;
  $("#rpTitle").oninput = (e) => { st.title = e.target.value; mark(false); rerender(); };
  $("#rpReload").onclick = async () => {
    const a = $("#rpFrom").value, b = $("#rpTo").value;
    if (!a || !b || a > b) return toast("기간을 바르게 넣어 주세요");
    st.period_start = a; st.period_end = b; st.fresh = true; mark();
    await loadAll();
  };

  // ── ② 외부 보고서
  function drawExt() {
    const el = $("#rpExt");
    if (ext === null) { el.innerHTML = `<h3 style="margin-top:0">① 외부 보고서</h3><p class="small" style="color:var(--warn)">${esc(D.REPORT_SQL)}</p>`; return; }
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">① 외부 보고서 <span class="small sub">매쓰플랫 등</span></h3>
      <label class="btn ghost small">매쓰플랫 보고서 PDF 등록<input type="file" accept=".pdf,application/pdf" id="rpExtFile" hidden></label></div>
      <p class="small sub">매쓰플랫 월별 막대는 채점한 날로 잘려서 쓰지 않아요. 기간을 넉넉히 잡아 받은 보고서 하나를 <b>한 달 몫</b>으로 넣고, 기간 합계 · 단원별 풀이 수 · 학습지 목록을 씁니다.</p>
      ${ext.length ? `<table class="rp-tbl">${ext.map((e) => `<tr><td><label><input type="checkbox" data-ext="${e.id}" ${st.picks.ext.includes(e.id) ? "checked" : ""}>
        <b>${monthKo(extMonth(e))} 몫</b> <span class="small sub">${md(e.period_start)} ~ ${md(e.period_end)}</span></label></td><td>${e.totals?.n_items ?? "?"}문항 · 정답률 ${e.totals?.accuracy ?? "?"}%${e.totals?.difficulty != null ? ` · 난이도 ${e.totals.difficulty}` : ""}</td>
        <td class="small sub">단원 ${(e.types || []).length} · 학습지 ${(e.sheets || []).length} · 교재 ${(e.books || []).length} · ${e.template === "new" ? "신양식" : e.template === "old" ? "구양식" : ""}</td>
        <td class="nowrap">${e.path ? `<a class="btn ghost small" href="${"#tt=" + encodeURIComponent(e.path)}" data-keep="1">원본</a>` : ""}
        <button class="btn ghost small" data-extedit="${e.id}">고치기</button><button class="btn ghost small" data-extdel="${e.id}">지우기</button></td></tr>`).join("")}</table>`
        : `<div class="empty">${esc(stu.name)} 학생의 외부 보고서가 아직 없어요</div>`}`;
    $$("[data-ext]", el).forEach((c) => (c.onchange = () => { const v = Number(c.dataset.ext); st.picks.ext = c.checked ? [...new Set([...st.picks.ext, v])] : st.picks.ext.filter((x) => x !== v); mark(); drawSrc(); drawComment(); }));
    $$("[data-extedit]", el).forEach((b) => (b.onclick = async () => { const e = ext.find((x) => x.id === Number(b.dataset.extedit)); await extForm({ ...e }, null); }));
    $$("[data-extdel]", el).forEach((b) => (b.onclick = async () => {
      if (!(await ctx.modal(`<h2>외부 보고서 지우기</h2><p>목록에서 뺍니다(원본 PDF는 남아 있어요).</p>`, [{ label: "그만두기", value: false, cls: "ghost" }, { label: "지우기", value: true, cls: "warn" }]))) return;
      try { await D.extDelete(Number(b.dataset.extdel)); st.picks.ext = st.picks.ext.filter((x) => x !== Number(b.dataset.extdel)); ext = await D.extList(stu.id); drawExt(); } catch (e) { toast(e.message, 4000); }
    }));
    $("#rpExtFile", el).onchange = async (ev) => {
      const f = ev.target.files[0]; ev.target.value = "";
      if (!f) return;
      toast("보고서 글자를 읽는 중…", 8000);
      let d;
      try { d = await D.extParse(f); } catch (e) { return toast("PDF를 읽지 못했어요: " + e.message, 5000); }
      await extForm({ ...d, student_id: stu.id }, f);
    };
  }
  // 읽은 내용 확인 · 고치기 → 저장
  async function extForm(d, file) {
    const typesTxt = (d.types || []).map((t) => `${t.name}\t${t.n}\t${t.wrong}`).join("\n");
    const month = d.month || ownMonth(d.period_start, d.period_end, d.title || "") || "";
    const T0 = d.totals || {};
    const warnName = d.name && d.name !== stu.name ? `<p class="small" style="color:var(--x)">파일 이름의 학생은 「${esc(d.name)}」이에요. ${esc(stu.name)} 학생 보고서가 맞는지 확인해 주세요.</p>` : "";
    const v = await ctx.modal(`<h2>외부 보고서 확인</h2>${warnName}
      ${(d.notes || []).length ? `<p class="small" style="color:var(--warn)">${d.notes.map(esc).join(" · ")}</p>` : ""}
      <div class="rp-form">
        <label>기간 <input type="date" name="a" value="${esc(d.period_start || "")}"> ~ <input type="date" name="b" value="${esc(d.period_end || "")}"></label>
        <label>넣을 달 <input type="month" name="mon" value="${esc(month)}"></label>
        <label>양식 <select name="tpl"><option value="old" ${d.template !== "new" ? "selected" : ""}>구양식</option><option value="new" ${d.template === "new" ? "selected" : ""}>신양식(평균 난이도 있음)</option></select></label>
        <label>푼 문항 <input name="n" type="number" min="0" value="${T0.n_items ?? ""}"></label>
        <label>오답 수 <input name="w" type="number" min="0" value="${T0.n_wrong ?? ""}"></label>
        <label>정답률(%) <input name="acc" type="number" min="0" max="100" step="0.1" value="${T0.accuracy ?? ""}"></label>
        <label>평균 난이도 <input name="dif" type="number" min="0" max="5" step="0.01" value="${T0.difficulty ?? ""}"></label>
      </div>
      <p class="small sub" style="margin:10px 0 4px">읽은 것: 학습지 ${(d.sheets || []).length}개 · 교재 ${(d.books || []).length}권 · 유형별 진단 ${Object.keys(d.detail || {}).length}단원${d.name ? ` · 이름 ${esc(d.name)}` : ""}${d.grade ? ` · ${esc(d.grade)}` : ""}</p>
      <p class="small sub" style="margin:4px 0 4px">단원별 — 한 줄에 「단원 이름 ⇥ 푼 문항 ⇥ 오답 수」 (표를 그대로 붙여 넣어도 돼요)</p>
      <textarea name="types" rows="9" style="width:100%;font-size:13px">${esc(typesTxt)}</textarea>
      <details><summary class="small sub">보고서에 적힌 코멘트(참고용)</summary><textarea name="cm" rows="4" style="width:100%">${esc(d.comment || "")}</textarea></details>
      <div class="modal-actions"><button class="btn ghost" data-x="0">그만두기</button><button class="btn" data-x="1">저장</button></div>`, [], {
      cls: "wide",
      onOpen: (box, done) => {
        box.querySelector('[data-x="0"]').onclick = () => done(null);
        box.querySelector('[data-x="1"]').onclick = () => {
          const g = (n) => box.querySelector(`[name="${n}"]`).value;
          const num = (n) => (g(n) === "" ? undefined : Number(g(n)));
          done({ a: g("a"), b: g("b"), mon: g("mon"), tpl: g("tpl"), n: num("n"), w: num("w"), acc: num("acc"), dif: num("dif"), types: g("types"), cm: g("cm") });
        };
      },
    });
    if (!v) return;
    const totals = {};
    if (v.n != null) totals.n_items = v.n;
    if (v.w != null) totals.n_wrong = v.w;
    if (v.acc != null) totals.accuracy = v.acc;
    if (v.dif != null) totals.difficulty = v.dif;
    if (totals.n_items != null && totals.n_wrong == null && totals.accuracy != null) totals.n_wrong = Math.round(totals.n_items * (1 - totals.accuracy / 100));
    if (totals.n_items != null && totals.n_wrong != null) totals.n_correct = totals.n_items - totals.n_wrong;
    try {
      const T1 = { ...(d.totals || {}), ...totals };
      const row = await D.extSave({ ...d, student_id: stu.id, period_start: v.a, period_end: v.b, month: v.mon || "", template: v.tpl, totals: T1, types: parseTypeTable(v.types), comment: v.cm }, file);
      ext = await D.extList(stu.id);
      if (overlaps(row, P())) st.picks.ext = [...new Set([...st.picks.ext, row.id])];
      mark(); drawExt(); toast("외부 보고서를 저장했어요");
    } catch (e) { toast(e.message, 5000); }
  }

  // ── ③ 원천: 프린트 채점 · 교재 채점 (채점 일자)
  function drawSrc() {
    const el = $("#rpSrc");
    if (!src) { el.innerHTML = `<span class="busy"></span>채점 기록을 읽는 중…`; return; }
    const byG = new Map();
    for (const r of src.rounds) { if (!byG.has(r.gid)) byG.set(r.gid, []); byG.get(r.gid).push(r); }
    const rows = [...byG.values()].sort((a, b) => a[a.length - 1].last.localeCompare(b[b.length - 1].last));
    const on = (k) => st.picks.rounds.includes(k);
    // 기간 밖 — 넣은 달(「몇 월 데이터」)을 정했으면 그 달로, 안 정했으면 마지막 채점일로
    const outR = (r) => (r.month ? !(r.month >= st.period_start.slice(0, 7) && r.month <= st.period_end.slice(0, 7)) : r.last < st.period_start || r.last > st.period_end);
    const nOn = src.rounds.filter((r) => on(r.key)).reduce((a, r) => a + r.n, 0);
    const extSheets = (ext || []).filter((e) => st.picks.ext.includes(e.id)).flatMap((e) => e.sheets || []);
    const dupOf = (t) => extSheets.some((x) => sameSheet(x.name, t));
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">② 채점 기록 고르기 <span class="small sub">넣은 달(안 정했으면 채점한 날)을 보고 · 이 칸들은 강사만 보고 문서에는 나오지 않아요</span></h3>
      <span class="small">프린트 ${nOn}문항 골랐어요 <button class="btn ghost small" id="rpInside">기간 안 것만</button></span></div>
      ${rows.length ? `<table class="rp-tbl rp-src">${rows.map((rs) => `<tr><td><b>${esc(rs[0].title)}</b> <span class="small sub code">${esc(fmtCode(rs[0].code))}</span>${rs[0].kind === "wrong" ? ` <span class="tag">오답</span>` : ""}${dupOf(rs[0].title) ? ` <span class="tag" title="고른 외부 보고서의 학습지 목록에 같은 이름이 있어요">매쓰플랫과 겹침 · 학습량에서 뺌</span>` : ""}</td>
        <td>${rs.map((r) => `<label class="rp-rd ${on(r.key) ? "on" : ""} ${outR(r) ? "out" : ""}" title="${r.first === r.last ? r.first : r.first + " ~ " + r.last}에 채점${r.month ? ` · ${ymLabel(r.month)} 데이터로 넣음` : " · 넣은 달 안 정함"}">
          <input type="checkbox" data-rd="${r.key}" ${on(r.key) ? "checked" : ""}>${r.round}차 ${md(r.first)}${r.last !== r.first ? "~" + md(r.last) : ""} · ${r.n}${r.month ? ` · <b>${ymLabel(r.month)}</b>` : ""}</label>`).join("")}</td></tr>`).join("")}</table>`
        : `<div class="empty">이 기간 앞뒤로 채점한 프린트가 없어요</div>`}
      <h4 style="margin:14px 0 6px">교재 채점</h4>
      ${src.books === null ? `<p class="small" style="color:var(--warn)">${esc(src.bookNote)}</p>`
        : src.books.length ? `<div class="chips">${src.books.map((b) => `<label class="rp-rd ${st.picks.books.includes(b.key) ? "on" : ""} ${b.day < st.period_start || b.day > st.period_end ? "out" : ""}">
          <input type="checkbox" data-bk="${esc(b.key)}" ${st.picks.books.includes(b.key) ? "checked" : ""}>${esc(b.title)} ${md(b.day)} ${b.round}차 · ${b.n}문항${b.x ? ` (틀림 ${b.x})` : ""}</label>`).join("")}</div>`
        : `<div class="empty">이 기간 앞뒤로 교재 채점 결과가 없어요</div>`}
      <p class="small sub">흐린 칸은 기간 밖의 채점 데이터예요 — 넣은 달을 정했으면 그 달로, 안 정했으면 채점한 날로 봐요.
        넣은 달은 채점 완료 때나 <a href="#/tt/gradedata">채점 데이터 정리</a>에서 정해요.</p>`;
    $$("[data-rd]", el).forEach((c) => (c.onchange = () => { toggle("rounds", c.dataset.rd, c.checked); drawSrc(); loadScans(); }));
    $$("[data-bk]", el).forEach((c) => (c.onchange = () => { toggle("books", c.dataset.bk, c.checked); drawSrc(); }));
    $("#rpInside", el).onclick = () => {
      st.picks.rounds = src.rounds.filter((r) => r.on).map((r) => r.key);
      st.picks.books = (src.books || []).filter((b) => b.on).map((b) => b.key);
      mark(); drawSrc(); loadScans();
    };
  }
  const toggle = (k, v, yes) => { st.picks[k] = yes ? [...new Set([...st.picks[k], v])] : st.picks[k].filter((x) => x !== v); mark(); };

  // ── ④ 스캔본 넣기 · 빼기
  async function loadScans() {
    const gids = [...new Set(st.picks.rounds.map((k) => Number(k.split(":")[0])))];
    $("#rpScans").innerHTML = `<span class="busy"></span>스캔본을 읽는 중…`;
    try { scans = await D.scansOf(gids); } catch (e) { scans = []; toast(e.message, 4000); }
    drawScans();
  }
  function drawScans() {
    const el = $("#rpScans");
    const titles = new Map((src?.rounds || []).map((r) => [r.gid, r.title]));
    const off = new Set(st.scans.off);
    el.innerHTML = `<h3 style="margin-top:0">③ 스캔본 넣기 · 빼기 <span class="small sub">발췌는 넣은 스캔본에서만 골라요</span></h3>
      ${scans.length ? `<table class="rp-tbl">${scans.map((s) => `<tr class="${off.has(s.id) ? "rp-off" : ""}"><td><label><input type="checkbox" data-sc="${s.id}" ${off.has(s.id) ? "" : "checked"}> ${esc(titles.get(s.grading_id) || "")}</label></td>
        <td class="small">${s.round ? s.round + "차 채점 때" : "확실하지 않음"} · ${s.pages}쪽</td><td class="small sub">${esc(s.name)}</td>
        <td><a class="btn ghost small" href="/scan/${s.id}">보기</a></td></tr>`).join("")}</table>`
        : `<div class="empty">고른 채점에 올린 스캔본이 없어요 — 채점 화면에서 스캔본을 올리면 발췌를 고를 수 있어요</div>`}`;
    $$("[data-sc]", el).forEach((c) => (c.onchange = () => {
      const v = Number(c.dataset.sc);
      st.scans.off = c.checked ? st.scans.off.filter((x) => x !== v) : [...new Set([...st.scans.off, v])];
      mark(); drawScans();
    }));
  }

  // ── ⑤ 발췌 후보 15 → 10
  function drawCands() {
    const el = $("#rpCands");
    const cs = st.scans.cands || [];
    const chosen = new Set(st.scans.chosen);
    const s = built?.summary;
    const plan = planOf(st.options.plan), SEND = plan.send;
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">④ 풀이 발췌 <span class="small sub">시스템이 후보 ${plan.pool}개를 뽑고, 그중 ${SEND}개를 학부모에게 보내요</span></h3>
      <button class="btn" id="rpBuild">${cs.length ? "다시 뽑기" : `자료 짜기 · 후보 ${plan.pool}개 뽑기`}</button></div>
      <div class="chips" style="margin:8px 0">${EXCERPT_PLANS.map((p) => `<label class="rp-rd ${p.id === plan.id ? "on" : ""}" title="${esc(p.why)}"><input type="radio" name="rpPlan" value="${p.id}" ${p.id === plan.id ? "checked" : ""}>${esc(p.label)}${p.id === "std" ? " (권장)" : ""}</label>`).join("")}</div>
      <p class="small sub" style="margin:0 0 6px">${esc(plan.why)}</p>
      ${s ? `<p class="small" style="margin:8px 0">이번 기간 <b>${s.vol.total}</b>문항(매쓰플랫 ${s.vol.ext} · 프린트 ${s.vol.prints} · 교재 ${s.vol.books}) · 처음 정답률 ${s.rates.all ?? "–"}% · 틀린 뒤 고친 비율 ${s.rates.fixed ?? "–"}% · 단원 · 유형 ${s.types.length}개${built.dup?.length ? ` · 매쓰플랫과 겹친 프린트 ${built.dup.length}장은 학습량에서 뺐어요` : ""}</p>` : ""}
      ${cs.length ? `<p class="small"><b id="rpNSel">${chosen.size}</b>/${SEND} 골랐어요 · 미리 고른 것은 고친 풀이 3 : 다지는 중 2 : 함께 푼 문제 1 : 처음부터 맞힘 1 비율로 섞었어요</p>
        <div class="rp-cands">${cs.map((c) => {
          const ed = st.scans.edits[c.key] || {};
          const box = ed.box || c.box;
          return `<div class="rp-cand ${chosen.has(c.key) ? "on" : ""}" data-k="${esc(c.key)}">
            <div class="rp-img">${box ? "" : `<div class="rp-nobox">문항 자리를 모르는 프린트예요<br>「자리 정하기」로 잘라 주세요</div>`}<img alt=""></div>
            <div class="row" style="gap:6px;margin-top:4px"><label><input type="checkbox" data-pick ${chosen.has(c.key) ? "checked" : ""}> 보내기</label>
              <span class="tag" style="background:${REASON_C[c.reason]};color:#fff">${esc(REASONS[c.reason][0])}</span>
              <button class="btn ghost small" data-crop style="margin-left:auto">${box ? "자리 고치기" : "자리 정하기"}</button></div>
            <div class="small sub">${esc(c.title)} · ${esc(c.label)}번 · 스캔 ${c.page}쪽</div>
            <textarea data-cap rows="2">${esc(ed.cap ?? REASONS[c.reason][1])}</textarea></div>`;
        }).join("")}</div>` : `<div class="empty">원천과 스캔본을 고른 뒤 뽑아 주세요</div>`}`;
    $("#rpBuild", el).onclick = () => doBuild(true);
    $$('[name="rpPlan"]', el).forEach((r) => (r.onchange = () => {
      st.options.plan = r.value; mark();
      const p2 = planOf(r.value);
      if (st.scans.cands.length < p2.pool && st.scans.cands.length) return doBuild(true);      // 후보가 모자라면 다시 뽑기
      st.scans.chosen = autoChoose(st.scans.cands, p2.send, (c) => !!((st.scans.edits[c.key] || {}).box || c.box));
      drawCands();
    }));
    $$(".rp-cand", el).forEach((card) => {
      const c = cs.find((x) => x.key === card.dataset.k);
      const ed = () => (st.scans.edits[c.key] = st.scans.edits[c.key] || {});
      const box = (st.scans.edits[c.key] || {}).box || c.box;
      const im = card.querySelector("img");
      if (box) cropData(c.scan_id, c.page, box, 600).then((u) => (im.src = u)).catch(() => (im.alt = "그림을 못 불러왔어요"));
      card.querySelector("[data-pick]").onchange = (e) => {
        let ch = st.scans.chosen.filter((k) => k !== c.key);
        if (e.target.checked) {
          if (ch.length >= SEND) { e.target.checked = false; return toast(`${SEND}개까지 보낼 수 있어요. 하나를 먼저 빼 주세요(분량은 위에서 바꿀 수 있어요)`); }
          if (!((st.scans.edits[c.key] || {}).box || c.box)) { e.target.checked = false; return toast("자리를 먼저 정해 주세요"); }
          ch.push(c.key);
        }
        st.scans.chosen = cs.map((x) => x.key).filter((k) => ch.includes(k));       // 후보 차례대로
        card.classList.toggle("on", e.target.checked);
        $("#rpNSel").textContent = st.scans.chosen.length;
        mark();
      };
      card.querySelector("[data-cap]").oninput = (e) => { ed().cap = e.target.value; mark(); };
      card.querySelector("[data-crop]").onclick = async () => {
        const nb = await cropModal(c, (st.scans.edits[c.key] || {}).box || c.box);
        if (!nb) return;
        ed().box = nb; mark(); drawCands();
      };
    });
  }
  // 스캔 쪽 위에 끌어서 자리 정하기
  async function cropModal(c, box) {
    let url;
    try { url = URL.createObjectURL(await B.scanImage(c.scan_id, c.page - 1)); } catch (e) { toast(e.message, 4000); return null; }
    let b = box ? [...box] : [0.05, 0.05, 0.95, 0.4];
    const v = await ctx.modal(`<h2>${esc(c.title)} ${esc(c.label)}번 — 자리 정하기</h2>
      <p class="small sub">그림 위를 끌어서 상자를 그리세요. 문제와 풀이가 함께 들어오게 넉넉히.</p>
      <div class="rp-crop"><img src="${url}" alt=""><div class="rp-sel"></div></div>
      <div class="modal-actions"><button class="btn ghost" data-x="0">그만두기</button><button class="btn" data-x="1">이 자리로</button></div>`, [], {
      cls: "wide",
      onOpen: (bx, done) => {
        const wrap = bx.querySelector(".rp-crop"), sel = bx.querySelector(".rp-sel");
        const show = () => Object.assign(sel.style, { left: b[0] * 100 + "%", top: b[1] * 100 + "%", width: (b[2] - b[0]) * 100 + "%", height: (b[3] - b[1]) * 100 + "%" });
        show();
        let p0 = null;
        const at = (e) => { const r = wrap.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
        wrap.onpointerdown = (e) => { e.preventDefault(); wrap.setPointerCapture(e.pointerId); p0 = at(e); };
        wrap.onpointermove = (e) => { if (!p0) return; const p = at(e); b = [Math.min(p0[0], p[0]), Math.min(p0[1], p[1]), Math.max(p0[0], p[0]), Math.max(p0[1], p[1])]; show(); };
        wrap.onpointerup = () => { p0 = null; };
        bx.querySelector('[data-x="0"]').onclick = () => done(null);
        bx.querySelector('[data-x="1"]').onclick = () => done(b[2] - b[0] > 0.03 && b[3] - b[1] > 0.02 ? b.map((x) => Math.round(x * 1000) / 1000) : null);
      },
    });
    URL.revokeObjectURL(url);
    return v;
  }
  async function doBuild(fresh) {
    const btn = $("#rpBuild");
    if (btn) { btn.disabled = true; btn.innerHTML = `<span class="busy"></span>짜는 중…`; }
    try {
      built = await buildNow(); drawGrades();
      if (fresh || !st.scans.cands.length) { adoptCands(built); mark(); }
    } catch (e) { toast(e.message, 5000); }
    drawCands();
  }
  // 뽑힌 후보를 받아 두고 보낼 것을 미리 고름 — 앞에서 고른 것은 남기고, 모자라면 이유가 섞이도록 채움
  function adoptCands(b) {
    const plan = planOf(st.options.plan);
    const keep = new Set(b.cands.map((c) => c.key));
    st.scans.cands = b.cands.map(({ key, scan_id, scan_round, page, box, gid, seq, label, title, code, reason, score }) => ({ key, scan_id, scan_round, page, box, gid, seq, label, title, code, reason, score }));
    const boxOf = (c) => !!((st.scans.edits[c.key] || {}).box || c.box);
    const keep2 = st.scans.chosen.filter((k) => keep.has(k)).slice(0, plan.send);
    const rest = autoChoose(st.scans.cands.filter((c) => !keep2.includes(c.key)), plan.send - keep2.length, boxOf);
    st.scans.chosen = st.scans.cands.map((c) => c.key).filter((k) => keep2.includes(k) || rest.includes(k));
  }

  // ── ⑧ 코멘트 — 1차 생성 때 비어 있으면 규칙대로 지은 초안(공부한 범위 「몇 단원부터 몇 단원까지」 포함)을 넣어 두고, 강사가 미리 보기를 보며 고친다
  function drawComment() {
    const el = $("#rpComment");
    const refs = (ext || []).filter((e) => st.picks.ext.includes(e.id) && (e.comment || "").trim());
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">⑧ 강사 코멘트 <span class="small sub">1차 생성본을 보고 고쳐요 · 고치면 미리 보기에 바로 반영돼요</span></h3>
      <span><button class="btn ghost" id="rpCmRules">코멘트 규칙</button> <button class="btn ghost" id="rpCmScope" title="「몇 단원부터 몇 단원까지 공부했는지」 한 문장만 넣거나 바꿔요">공부한 범위 넣기</button> <button class="btn" id="rpCmGen">규칙대로 초안 짓기</button></span></div>
      ${st.options.cmAuto && st.comment.trim() ? `<p class="small" id="rpCmAuto" style="color:var(--warn);margin:6px 0 0">자동으로 지은 초안이에요 — 읽어 보고 고쳐 주세요.</p>` : ""}
      <textarea id="rpCm" rows="12" style="width:100%;font-size:15px;line-height:1.6;margin-top:8px" placeholder="「1차 생성」을 하면 규칙대로 지은 초안이 들어와요. 직접 써도 돼요">${esc(st.comment)}</textarea>
      <p class="small" id="rpCmN"></p>
      ${refs.length ? `<details><summary class="small sub">매쓰플랫 보고서에 적었던 코멘트 보기(참고)</summary>${refs.map((e) => `<div class="small" style="white-space:pre-wrap;border-left:3px solid var(--line);padding:4px 10px;margin:6px 0">${esc(e.comment)}</div>`).join("")}</details>` : ""}`;
    const n = () => {
      const t = $("#rpCm").value, bad = findAvoid(t, rules.avoid);
      $("#rpCmN").innerHTML = `${t.length}자${bad.length ? ` · <b style="color:var(--x)">쓰지 않기로 한 말이 있어요: ${bad.map(esc).join(", ")}</b>` : ""}`;
    };
    n();
    $("#rpCm").oninput = (e) => { st.comment = e.target.value; st.options.cmAuto = false; $("#rpCmAuto")?.remove(); n(); mark(false); rerender(); };
    $("#rpCmRules").onclick = async () => { if (await rulesModal()) { drawComment(); rerender(); } };
    $("#rpCmScope").onclick = async () => {
      const b = $("#rpCmScope"); b.disabled = true;
      try {
        if (!built) { built = await buildNow(); drawGrades(); }
        const sc = scopeSentence({ month: monthOfTitle(), grade: stu.grade || "", summary: built.summary }, rules.tone === "soft" ? "soft" : "formal");
        if (!sc) toast("공부한 범위를 찾지 못했어요 — 원천을 고르고 「학년 · 학기 확인」에서 단원을 정해 주세요", 5000);
        else { st.comment = putScope(st.comment, sc); mark(false); drawComment(); rerender(); }
      } catch (e) { toast(e.message, 5000); }
      if ($("#rpCmScope")) $("#rpCmScope").disabled = false;
    };
    $("#rpCmGen").onclick = async () => {
      if (st.comment.trim() && !(await ctx.modal(`<h2>초안을 새로 지을까요?</h2><p>지금 적힌 코멘트를 새 초안으로 바꿔요.</p>`, [{ label: "그만두기", value: false, cls: "ghost" }, { label: "새로 짓기", value: true }]))) return;
      const b = $("#rpCmGen"); b.disabled = true; b.innerHTML = `<span class="busy"></span>숫자를 모으는 중…`;
      try {
        if (!built) { built = await buildNow(); drawGrades(); }
        st.comment = draftNow(); st.options.cmAuto = true;
        mark(false); drawComment(); rerender();
      } catch (e) { toast(e.message, 5000); b.disabled = false; b.textContent = "규칙대로 초안 짓기"; }
    };
  }
  // 코멘트 규칙 — 인사말 · 맺음말 · 어조 · 부르는 말 · 쓰지 않을 말 · 넣을 문단 · 설문 상담 칸
  async function rulesModal() {
    const r = mergeRules(rules);
    const v = await ctx.modal(`<h2>코멘트 규칙</h2>
      <p class="small sub">초안을 지을 때마다 이 규칙을 따라요. {학생} {이름} {달}을 쓰면 바꿔 넣어요(예: 「{달} {학생}의 공부를 정리했습니다」).</p>
      <div class="rp-rules">
        <label>인사말<textarea name="greeting" rows="2">${esc(r.greeting)}</textarea></label>
        <label>맺음말<textarea name="closing" rows="2">${esc(r.closing)}</textarea></label>
        <div class="row"><b class="small">어조</b><label><input type="radio" name="tone" value="formal" ${r.tone !== "soft" ? "checked" : ""}> ~습니다</label><label><input type="radio" name="tone" value="soft" ${r.tone === "soft" ? "checked" : ""}> ~해요</label>
          <b class="small" style="margin-left:18px">부르는 말</b><label><input type="radio" name="call" value="given" ${r.call !== "full" ? "checked" : ""}> 도원이</label><label><input type="radio" name="call" value="full" ${r.call === "full" ? "checked" : ""}> 김도원 학생</label></div>
        <label>쓰지 않을 말 <span class="small sub">쉼표로 나눠요. 이 말이 든 문장은 초안에서 빼고, 고칠 때도 알려 줘요</span><input name="avoid" value="${esc(r.avoid.join(", "))}"></label>
        <div><b class="small">넣을 문단</b><div class="row" style="flex-wrap:wrap;gap:4px 14px">${Object.keys(PART_LABELS).map((k) => `<label><input type="checkbox" name="part" value="${k}" ${r.parts[k] ? "checked" : ""}> ${PART_LABELS[k]}</label>`).join("")}</div></div>
        <label>다음 달 계획 문장 <span class="small sub">비우면 기본 문장</span><input name="next" value="${esc(r.next)}"></label>
        <label>가정에 드리는 부탁 <span class="small sub">비우면 기본 문장</span><input name="home" value="${esc(r.home)}"></label>
        <label><input type="checkbox" name="counsel" ${r.survey?.counsel === false ? "" : "checked"}> 학부모 설문에 상담 가능 요일 · 시간 칸 넣기</label>
      </div>
      <div class="modal-actions"><button class="btn ghost" data-x="0">그만두기</button><button class="btn" data-x="1">저장</button></div>`, [], {
      cls: "wide",
      onOpen: (box, done) => {
        const g = (n) => box.querySelector(`[name="${n}"]`);
        box.querySelector('[data-x="0"]').onclick = () => done(null);
        box.querySelector('[data-x="1"]').onclick = () => {
          const parts = {};
          box.querySelectorAll('[name="part"]').forEach((c) => (parts[c.value] = c.checked));
          done({ greeting: g("greeting").value, closing: g("closing").value, tone: box.querySelector('[name="tone"]:checked').value,
            call: box.querySelector('[name="call"]:checked').value, avoid: g("avoid").value.split(/[,，\n]/).map((x) => x.trim()).filter(Boolean),
            parts, next: g("next").value.trim(), home: g("home").value.trim(), survey: { counsel: g("counsel").checked } });
        };
      },
    });
    if (!v) return false;
    rules = mergeRules({ ...rules, ...v });                              // 정해 둔 학년 · 학기(gradeMap)는 그대로 둠
    try { await D.rulesSave(rules); toast("규칙을 저장했어요"); } catch (e) { toast(e.message + " (이 브라우저에는 적어 뒀어요)", 6000); }
    return true;
  }
  function drawResearch() {
    const el = $("#rpResearch");
    const on = new Set(st.research);
    const sug = suggest || [];
    const rest = RESEARCH.filter((r) => !sug.some((s) => s.id === r.id));
    const card = (r, hit) => `<label class="rp-rs ${on.has(r.id) ? "on" : ""}"><input type="checkbox" data-rs="${r.id}" ${on.has(r.id) ? "checked" : ""}>
      <div><b>${esc(r.title)}</b>${hit ? ` <span class="small sub">코멘트의 「${esc(hit.join(" · "))}」</span>` : ""}<div class="small">${esc(r.gist)}</div>
      <div class="small" style="color:var(--acc)">수업에서는 — ${esc(r.apply)}</div><div class="small sub">${esc(r.cite)}</div></div></label>`;
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">⑨ 연구자료 첨부 <span class="small sub">코멘트를 보고 제안 → 붙일지는 직접 정해요</span></h3>
      <button class="btn ghost" id="rpRsGo">코멘트로 검토</button></div>
      <p class="small">${on.size ? `<b>${on.size}개</b> 붙여요` : "지금은 붙이지 않아요"}</p>
      ${suggest === null ? "" : sug.length ? `<div class="rp-rss">${sug.map((r) => card(r, r.hit)).join("")}</div>` : `<p class="small sub">코멘트와 이어지는 자료를 찾지 못했어요. 붙이지 않아도 돼요.</p>`}
      <details ${suggest === null && on.size ? "open" : ""}><summary class="small sub">다른 자료 ${rest.length}개 보기</summary><div class="rp-rss">${rest.map((r) => card(r, null)).join("")}</div></details>`;
    $("#rpRsGo", el).onclick = () => { suggest = matchResearch(st.comment, RESEARCH, 4); drawResearch(); };
    $$("[data-rs]", el).forEach((c) => (c.onchange = () => { st.research = c.checked ? [...new Set([...st.research, c.dataset.rs])] : st.research.filter((x) => x !== c.dataset.rs); mark(false); drawResearch(); rerender(); }));
  }
  // ── 최근 6개월 테스트 — 넣기 · 이 보고서에서 석차 숨기기
  async function loadTrend() {
    try { trend = await trendFor(stu.id, reportMonth(P()), 6); } catch (e) { trend = []; toast(e.message, 4000); }
    drawTests();
  }
  function drawTests() {
    const el = $("#rpTests");
    if (trend === undefined) { el.innerHTML = `<span class="busy"></span>테스트 점수를 읽는 중…`; return; }
    const has = trend && trend.some((m) => m.items.length);
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">⑤ 최근 6개월 테스트 <span class="small sub">넣고 빼기는 ⑦ 미리 보기의 섹션에서</span></h3>
      <a class="btn ghost small" href="#/tt/tests/${reportMonth(P())}">테스트 점수 넣기</a></div>
      ${trend === null ? `<p class="small" style="color:var(--warn)">${esc(TEST_SQL)}</p>`
        : has ? `<table class="rp-tbl"><tr class="small sub">${trend.map((m) => `<td>${monthKo(m.month)}</td>`).join("")}</tr><tr>${trend.map((m) => `<td>${m.items.map((it) =>
            it.absent ? `<span class="small sub">${esc(it.name)} 결시</span>` : `<div class="small">${esc(it.name)}</div><b>${it.score ?? "–"}</b><span class="small sub">/${it.max}</span>${it.rank ? ` <span class="small ${it.hideRank || st.options.hideRank ? "sub" : ""}">${it.rank}/${it.total}등${it.hideRank || st.options.hideRank ? " 숨김" : ""}</span>` : ""}`).join("<hr>") || `<span class="small sub">·</span>`}</td>`).join("")}</tr></table>
          <div class="row" style="margin-top:6px"><label><input type="checkbox" id="rpTsHide" ${st.options.hideRank ? "checked" : ""}> 이 보고서에서 석차 숨기기</label></div>
          <p class="small sub">달마다 첫 테스트를 그래프로 이어요. 테스트 · 학생마다 숨긴 석차는 여기서 켜도 나오지 않아요.</p>`
        : `<div class="empty">${monthKo(monthsAgo(reportMonth(P()), 5))} ~ ${monthKo(reportMonth(P()))} 테스트 점수가 없어요 — 없으면 보고서에서 빠져요</div>`}`;
    const hide = $("#rpTsHide", el);
    if (hide) hide.onchange = () => { st.options.hideRank = hide.checked; mark(false); drawTests(); const h2 = $("#rpTsHide2"); if (h2) h2.checked = hide.checked; rerender(); };
  }
  // ── ⑥ 학년 · 학기 확인 — 단원표로 못 찾았거나 잘못 찾은 이름을 정해 두면(강사 규칙에 남음) 다음부터 그대로
  function drawGrades() {
    const el = $("#rpGrades");
    const g = built?.summary?.grades;
    if (!g) { el.innerHTML = `<h3 style="margin-top:0">⑥ 학년 · 학기 확인</h3><div class="empty">「자료 짜기」나 「1차 생성」을 하면 보여요</div>`; return; }
    const opt = (x) => {
      const cur = x.un && !x.set ? "" : x.g;                             // 일부만 찾은 프린트는 비워 둠(같은 학기를 골라도 정해지게)
      const extra = cur && !GRADES.includes(cur) ? `<option value="${esc(cur)}" selected>${esc(cur)} (학기 모름)</option>` : "";
      return `<select data-gm="${esc(x.who)}"><option value="">${x.set ? "정한 것 지우기" : x.un && x.g ? "일부 모름" : "모름"}</option>${extra}${GRADES.map((k) => `<option value="${k}" ${cur === k ? "selected" : ""}>${k}</option>`).join("")}</select>`;
    };
    const row = (x) => `<tr><td>${esc(x.name)}</td><td class="small sub nowrap">${x.n}문항${x.un && x.g ? ` 중 ${x.un}문항 못 찾음` : ""}</td><td class="small sub">${esc(x.where || "")}</td><td class="nowrap">${opt(x)}${x.set ? ` <span class="small sub">정해 둠</span>` : ""}</td></tr>`;
    const unk = g.names.filter((x) => x.un), known = g.names.filter((x) => !x.un);
    el.innerHTML = `<h3 style="margin-top:0">⑥ 학년 · 학기 확인 <span class="small sub">단원 이름 · 프린트 제목 · 부제를 교과서 단원표에 맞춰 나눠요 · 강사만 보는 칸</span></h3>
      <p class="small">${g.band.map((b) => `<b>${esc(b.g ? gradeWords(b.g) || b.g : "모름")}</b> ${b.pct}%`).join(" · ") || "–"}${stu.grade ? "" : ` <span style="color:var(--warn)">· 학생 학년이 비어 있어요 — 학생 화면에서 넣으면 더 잘 맞춰요</span>`}</p>
      ${unk.length ? `<p class="small" style="color:var(--warn);margin-bottom:4px">학년 · 학기를 못 찾은 이름 ${unk.length}개 — 정해 주면 다음 보고서부터 그대로 써요</p><table class="rp-tbl">${unk.slice(0, 40).map(row).join("")}</table>` : ""}
      <details><summary class="small sub">찾은 것 ${known.length}개 보기 · 고치기</summary><table class="rp-tbl">${known.map(row).join("")}</table></details>`;
    $$("[data-gm]", el).forEach((c) => (c.onchange = async () => {
      rules.gradeMap = { ...(rules.gradeMap || {}) };
      if (c.value) rules.gradeMap[c.dataset.gm] = c.value; else delete rules.gradeMap[c.dataset.gm];
      const open = !!$("details", el)?.open;
      built.summary = built.resum(sumOpts());                            // 다시 읽지 않고 합산만
      if (prep && prep.built !== built) prep.built.summary = prep.built.resum(sumOpts());
      drawGrades();
      if (open && $("details", el)) $("details", el).open = true;
      rerender();
      try { await D.rulesSave(rules); } catch (e) { toast(e.message + " (이 브라우저에는 적어 뒀어요)", 5000); }
    }));
  }

  // ── ⑦ 1차 생성 — 미리 보기 + 섹션 빼고 더하기 · 차례 바꾸기. 여기까지는 임시 저장이고, 맨 아래 「최종 생성」을 눌러야 등록된다
  function docData(p, preview = false) {
    return { title: st.title, code: st.code || "", student: { name: stu.name, grade: stu.grade || "" }, period: P(), summary: p.built.summary, months: p.built.months,
      mainPrints: p.mainPrints, excerpts: p.excerpts, comment: st.comment, research: st.research.map(researchById).filter(Boolean),
      survey: { counsel: rules.survey?.counsel !== false }, tests: p.built.tests, hideRank: !!st.options.hideRank, sections: st.options.sections, preview, teacherNote: st.options.teacherNote || "", mono: !!st.options.mono,
      gyeokeon: p.gy || null, maxPages: st.options.maxPages ?? 20 };
  }
  // 격언 그림 — ⑦의 PRZ-1 코드 줄(첫 달부터 한 줄에 한 달)로 격언 도우미와 같은 격언 · 그림을 고른다. 못 읽으면 알리고 섹션만 빠짐
  async function gyNow() {
    const codes = String(st.options.gyCodes || "").trim();
    if (!codes) return null;
    try { return gyeokeonOf(codes, (await loadGyeokeon()).entries); } catch (e) { toast(e.message, 5000); return null; }
  }
  async function prepare(autoComment = true) {
    if (!st.picks.ext.length && !st.picks.rounds.length && !st.picks.books.length) throw new Error("원천을 하나 이상 골라 주세요(① 외부 보고서 · ② 채점 기록)");
    if (!st.code) await save(true);                                      // 오른쪽 위 코드를 받으려고 먼저 임시 저장(표가 없으면 코드 없이)
    const b = await buildNow();
    built = b; drawGrades();
    if (!st.scans.cands.length && b.cands.length) { adoptCands(b); mark(false); drawCands(); }     // 발췌 후보를 아직 안 뽑았으면 여기서 뽑아 미리 골라 둠(④에서 바꿈)
    const chosen = st.scans.cands.filter((c) => st.scans.chosen.includes(c.key));
    const excerpts = [];
    for (const c of chosen) {
      const ed = st.scans.edits[c.key] || {};
      const gid = Number(String(c.key).split(":")[1]) || null;          // 프린트(채점)마다 적어 둔 분석 — options.exNotes[채점 id]
      try { excerpts.push({ img: await cropData(c.scan_id, c.page, ed.box || c.box), title: c.title, label: c.label, reason: c.reason, reason_ko: REASONS[c.reason][0], cap: ed.cap ?? REASONS[c.reason][1],
        note: (c.key.startsWith("s") && st.options.exNotes?.[gid]) || "" }); }
      catch { /* 그림을 못 읽은 발췌는 뺌 */ }
    }
    const mainPrints = [];
    for (const m of b.summary.mainPrints) {
      let thumb = null;
      if (m.sheet) { try { const k = `@page:${m.sheet}:1`; const u = (await B.resolve([k]))[k]; if (u) thumb = await urlToData(u); } catch { thumb = null; } }
      mainPrints.push({ ...m, thumb });
    }
    prep = { built: b, excerpts, mainPrints, gy: await gyNow() }; stale = false;
    if (autoComment && !st.comment.trim()) {                             // 코멘트가 비었으면 초안(공부한 범위 포함)을 넣어 둠
      st.comment = draftNow(); st.options.cmAuto = true; mark(false); drawComment();
      toast("코멘트 초안을 넣어 뒀어요 — 미리 보기를 본 뒤 ⑧에서 고쳐 주세요", 5000);
    }
  }
  function drawPreviewNote() {
    const n = $("#rpPrevNote");
    if (n) n.innerHTML = stale ? `<b style="color:var(--warn)">원천 · 발췌가 바뀌었어요 — 「1차 생성 다시」를 누르면 반영돼요(최종 생성 때도 다시 짜요)</b>` : "";
  }
  let keepY = 0;
  function setFrame() {
    const f = $("#rpFrame");
    if (!f || !prep) return;
    try { keepY = f.contentWindow?.scrollY || 0; } catch { keepY = 0; }
    f.srcdoc = reportHtml(docData(prep, true));
  }
  // 섹션 목록 — 넣기/빼기 · 차례. 이 자료로 내용이 없는 섹션은 「자료 없음」
  function drawSecs() {
    const el = $("#rpSecs");
    if (!el) return;
    const all = sectionOrder(st.options.sections);
    const mv = all.filter((x) => x.id !== "selfcheck"), sc = all.find((x) => x.id === "selfcheck");
    const empty = prep ? new Set(emptySections(docData(prep))) : new Set();
    const FROM = { picks: "이번 보고서", report: "등록한 보고서", data: "기록" };
    const ms = prep?.built?.months || [];
    el.innerHTML = `<b class="small">섹션 — 빼기 · 더하기 · 차례</b>
      ${mv.map((x, i) => `<div class="rp-sec ${x.on ? "on" : ""}"><label><input type="checkbox" data-sec="${x.id}" ${x.on ? "checked" : ""}> ${esc(x.label)}${empty.has(x.id) ? ` <span class="tag u" title="이 자료로는 내용이 없어 문서에서 빠져요">자료 없음</span>` : ""}</label>
        <span class="nowrap"><button class="btn ghost small" data-up="${i}" ${i ? "" : "disabled"} title="위로">▲</button><button class="btn ghost small" data-dn="${i}" ${i < mv.length - 1 ? "" : "disabled"} title="아래로">▼</button></span></div>`).join("")}
      <div class="rp-sec ${sc.on ? "on" : ""}"><label><input type="checkbox" data-sec="selfcheck" ${sc.on ? "checked" : ""}> ${esc(sc.label)}</label><span class="small sub nowrap">늘 맨 뒤</span></div>
      <div class="row" style="margin-top:8px;gap:10px"><button class="btn ghost small" id="rpSecReset">처음대로</button>
        <label class="small"><input type="checkbox" id="rpTsHide2" ${st.options.hideRank ? "checked" : ""}> 석차 숨기기</label></div>
      ${ms.length ? `<p class="small sub" style="margin:8px 0 0">달마다 푼 문항 — ${ms.map((m) => `${monthKo(m.month)} ${m.n}(${FROM[m.from] || ""})`).join(" · ")}. 지난달 숫자는 그달에 등록한 보고서에서, 없으면 그달 몫 외부 보고서와 채점 기록에서 가져와요.</p>` : ""}
      <p class="small sub" style="margin:6px 0 0">미리 보기 안의 「빼기 ✕」로도 뺄 수 있어요. 자가진단 용지의 상담 칸은 「코멘트 규칙」에서 끄고 켜요.</p>
      <div style="margin-top:10px"><b class="small">격언 그림 — PRZ-1 코드 줄</b> <span class="small sub">첫 달부터 한 줄에 한 달 · 프리즘 코드 계산에서 붙여 넣기 · 마지막 줄이 이번 기간</span>
        <textarea id="rpGy" rows="4" style="width:100%;font:11px/1.4 ui-monospace,monospace" placeholder="PRZ1 도예·초6 2609#05 │ …">${esc(st.options.gyCodes || "")}</textarea>
        ${prep?.gy ? `<p class="small sub" style="margin:2px 0 0">이번 격언 — ${esc(prep.gy.label)}(${esc(prep.gy.eum)}) · ${prep.gy.nMonths}겹</p>` : ""}</div>
      <div style="margin-top:10px"><b class="small">선생님의 고민 · 프린트를 내는 방식</b> <span class="small sub">빈 줄로 문단 · 「## 소제목」 줄로 소제목</span>
        <textarea id="rpTn" rows="5" style="width:100%">${esc(st.options.teacherNote || "")}</textarea></div>
      <label class="small" style="display:block;margin-top:6px"><input type="checkbox" id="rpMono" ${st.options.mono ? "checked" : ""}> 흑백 인쇄용 — 그래프를 회색 단계 · 무늬로 그리고, 읽는 법에 「다음 보고서부터는 컬러」 안내를 넣어요</label>
      <label class="small" style="display:block;margin-top:6px">최대 <input type="number" id="rpMax" min="6" max="40" value="${st.options.maxPages ?? 20}" style="width:52px">쪽 — 넘치면 연구 → 프린트 목록 → 그래프 순으로 덜어내고, 발췌는 맨 나중에 덜어내요</label>`;
    $("#rpGy", el).onchange = async (e) => { st.options.gyCodes = e.target.value; mark(false); if (prep) { prep.gy = await gyNow(); drawSecs(); setFrame(); } };
    $("#rpTn", el).onchange = (e) => { st.options.teacherNote = e.target.value; again(); };
    $("#rpMono", el).onchange = (e) => { st.options.mono = e.target.checked; again(); };
    $("#rpMax", el).onchange = (e) => { const v = Number(e.target.value); st.options.maxPages = v >= 6 ? v : 20; again(); };
    const again = () => { mark(false); drawSecs(); setFrame(); };
    const setOn = (id, on) => { st.options.sections = sectionOrder(st.options.sections).map((y) => ({ id: y.id, on: y.id === id ? on : y.on })); again(); };
    $$("[data-sec]", el).forEach((c) => (c.onchange = () => setOn(c.dataset.sec, c.checked)));
    const move = (i, k) => { const arr = mv.map((x) => ({ id: x.id, on: x.on })); const [x] = arr.splice(i, 1); arr.splice(i + k, 0, x); st.options.sections = [...arr, { id: "selfcheck", on: sc.on }]; again(); };
    $$("[data-up]", el).forEach((b) => (b.onclick = () => move(Number(b.dataset.up), -1)));
    $$("[data-dn]", el).forEach((b) => (b.onclick = () => move(Number(b.dataset.dn), 1)));
    $("#rpSecReset", el).onclick = () => { st.options.sections = sectionOrder(null).map((x) => ({ id: x.id, on: x.on })); again(); };
    $("#rpTsHide2", el).onchange = (e) => { st.options.hideRank = e.target.checked; drawTests(); again(); };
  }
  function drawPreview() {
    const el = $("#rpPreview");
    el.innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">⑦ 1차 생성 · 미리 보기 <span class="small sub">보고 나서 섹션을 빼거나 더하고, 코멘트를 고친 뒤 최종 생성해요</span></h3>
        <span><span class="small sub" id="rpPages"></span> <button class="btn" id="rpGen">${prep ? "1차 생성 다시" : "1차 생성"}</button></span></div>
      <p class="small" id="rpPrevNote" style="margin:4px 0"></p>
      <div class="rp-prev"><div class="rp-secs" id="rpSecs"></div>
        <div class="rp-frame">${prep ? `<iframe id="rpFrame" title="보고서 미리 보기"></iframe>`
          : `<div class="empty">「1차 생성」을 누르면 여기에 보고서가 나와요.<br>${st.status === "done" ? "등록한 보고서예요 — 등록본은 맨 아래 「등록본 열기」로 보고, 고치려면 「1차 생성」으로 지금 자료를 다시 짜요." : "최종 생성 전까지는 임시 저장이에요."}</div>`}</div></div>`;
    drawPreviewNote(); drawSecs();
    $("#rpGen", el).onclick = async () => {
      const b = $("#rpGen", el); b.disabled = true; b.innerHTML = `<span class="busy"></span>짜는 중…`;
      try { await prepare(); drawPreview(); } catch (e) { toast(e.message, 5000); b.disabled = false; b.textContent = prep ? "1차 생성 다시" : "1차 생성"; }
    };
    const f = $("#rpFrame", el);
    if (!f) return;
    // 미리 보기 문서가 알려 주는 것 — 「빼기 ✕」 · 쪽 수(쪽을 다 나눈 뒤)
    f.addEventListener("ttsec", (e) => {
      const x = sectionOrder(st.options.sections).find((y) => y.id === e.detail);
      if (!x) return;
      st.options.sections = sectionOrder(st.options.sections).map((y) => ({ id: y.id, on: y.id === x.id ? false : y.on }));
      mark(false); drawSecs(); setFrame();
      toast(`뺐어요: ${x.label} — 섹션 목록에서 다시 넣을 수 있어요`, 3500);
    });
    f.addEventListener("ttpages", (e) => {
      const pg = $("#rpPages"); if (pg) pg.textContent = `${e.detail}쪽`;
      try { if (keepY) f.contentWindow.scrollTo(0, keepY); } catch { /* */ }
    });
    keepY = 0; setFrame();
  }
  let rrT = 0;
  function rerender() { clearTimeout(rrT); rrT = setTimeout(() => { drawSecs(); setFrame(); }, 600); }

  // ── 임시 저장 · 최종 생성(등록)
  function drawState() {
    const el = $("#rpState");
    if (!el) return;
    el.innerHTML = st.status === "done"
      ? `<span class="tag done">등록됨</span> ${st.done_at ? md(localDay(st.done_at)) : ""}${st.options.changed ? ` · <b style="color:var(--warn)">등록 뒤 고친 것이 있어요 — 최종 생성을 다시 하면 등록본이 바뀌어요</b>` : ""}`
      : `<span class="tag">임시 저장</span> <span class="sub">최종 생성을 해야 학생 보고서로 등록돼요</span>`;
    const sn = $("#rpSnap"); if (sn) sn.hidden = !st.options.snapshot;
    const fb = $("#rpFinal"); if (fb && !fb.disabled) fb.textContent = st.status === "done" ? "다시 최종 생성 · 등록본 바꾸기" : "최종 생성 · 학생 보고서로 등록";
  }
  async function drawOthers() {
    const el = $("#rpOthers");
    if (!el) return;
    let reps = null;
    try { reps = await D.reportList(stu.id); } catch { reps = null; }
    const rs = (reps || []).filter((r) => r.id !== st.id);
    const same = rs.filter((r) => ownMonth(r.period_start, r.period_end, "") === reportMonth(P()));
    el.innerHTML = rs.length ? `${same.length ? `<b style="color:var(--warn)">${monthKo(reportMonth(P()))} 보고서가 이미 있어요.</b> ` : ""}이 학생의 다른 보고서: ${rs.slice(0, 8).map((r) =>
      `<a href="#/tt/report/r/${r.id}">${esc(r.title || "보고서")}</a> <span class="tag ${r.status === "done" ? "done" : ""}">${r.status === "done" ? "등록" : "임시 저장"}</span>`).join(" · ")}` : "";
  }
  async function save(silent = false) {
    try {
      const r = await D.reportSave(st);
      const first = !st.id;
      Object.assign(st, { id: r.id, code: r.code, done_at: r.done_at });
      dirty = false;
      if (first) { try { localStorage.removeItem(lsKey(st.student_id)); } catch { /* */ } history.replaceState(null, "", "#/tt/report/r/" + r.id); }
      if (!silent) toast(st.status === "done" ? "저장했어요(등록본은 최종 생성 때 바뀌어요)" : "임시 저장했어요");
      drawState();
      return true;
    } catch (e) {
      lsSet(lsKey(st.student_id), { ...st, fresh: false });
      if (!silent || e.message !== D.REPORT_SQL) toast(e.message + " (이 브라우저에만 임시로 적어 뒀어요)", 6000);
      return false;
    }
  }
  $("#rpSave").onclick = () => save();
  $("#rpSnap").onclick = async () => {
    const w = window.open("", "_blank");
    try { const u = await D.snapshotOpen(st.options.snapshot); if (w) w.location.href = u; else window.open(u, "_blank"); } catch (e) { if (w) w.close(); toast(e.message, 5000); }
  };
  if ($("#rpDel")) $("#rpDel").onclick = async () => {
    if (!(await ctx.modal(`<h2>보고서 지우기</h2><p>고른 것 · 코멘트${st.status === "done" ? " · 등록본" : ""}이 모두 지워져요. 채점 기록과 스캔본은 그대로예요.</p>`, [{ label: "그만두기", value: false, cls: "ghost" }, { label: "지우기", value: true, cls: "warn" }]))) return;
    try { await D.reportDelete(st.id); await D.snapshotDrop(st.options.snapshot); location.hash = "#/tt/report"; } catch (e) { toast(e.message, 4000); }
  };
  $("#rpFinal").onclick = async () => {
    const SEND = planOf(st.options.plan).send;
    const nEx = st.scans.chosen.length;
    const warn = [];
    if (!st.comment.trim()) warn.push("강사 코멘트가 비어 있어요 — 코멘트 없이 등록돼요");
    else if (st.options.cmAuto) warn.push("강사 코멘트가 자동 초안 그대로예요");
    const badW = findAvoid(st.comment, rules.avoid);
    if (badW.length) warn.push(`코멘트에 쓰지 않기로 한 말이 있어요: ${badW.join(", ")}`);
    if (secOn("excerpts") && nEx < SEND) warn.push(`풀이 발췌가 ${nEx}개예요(분량 ${SEND}개)`);
    if (!hasExcerpts() && /풀이 발췌/.test(st.comment)) warn.push("코멘트에 「풀이 발췌」 이야기가 있는데 보고서에는 발췌가 없어요");
    if (stale || !prep) warn.push(prep ? "1차 생성 뒤 바뀐 것이 있어 지금 다시 짜서 등록해요" : "1차 생성을 아직 안 봤어요 — 지금 짜서 바로 등록해요");
    if (!(await ctx.modal(`<h2>${st.status === "done" ? "등록본을 바꿀까요?" : "최종 생성할까요?"}</h2>
      <p>「${esc(st.title)}」 — <b>${esc(stu.name)}</b> 학생의 보고서로 등록해요.${st.status === "done" ? " 앞서 등록한 문서는 새 문서로 바뀌어요." : ""}</p>
      ${warn.length ? `<ul style="color:var(--warn)">${warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
      <p class="small sub">등록한 뒤에도 같은 화면에서 고쳐 다시 최종 생성할 수 있어요.</p>`,
      [{ label: "돌아가기", value: false, cls: "ghost" }, { label: st.status === "done" ? "다시 최종 생성" : "최종 생성", value: true }]))) return;
    const btn = $("#rpFinal"); btn.disabled = true; btn.innerHTML = `<span class="busy"></span>최종 생성 중…`;
    const w = window.open("", "_blank");
    if (w) w.document.write(`<p style="font-family:sans-serif;padding:20px">보고서를 짜는 중…</p>`);
    try {
      if (!prep || stale) await prepare(false);
      if ((!st.id || !st.code) && !(await save(true))) throw new Error(D.REPORT_SQL);
      const before = { status: st.status, done_at: st.done_at, options: { ...st.options } };
      st.options.month = reportMonth(P()); st.options.total = prep.built.summary.vol.total;       // 다음 달 보고서의 「달마다 푼 문항」이 읽음
      const html = reportHtml(docData(prep));
      const path = await D.snapshotSave(st.student_id, st.id, html);
      st.status = "done"; st.done_at = null; st.options.snapshot = path; st.options.changed = false;
      if (!(await save(true))) {                                          // 보고서에 못 적었으면 되돌림
        Object.assign(st, { status: before.status, done_at: before.done_at, options: before.options });
        await D.snapshotDrop(path);
        throw new Error("저장하지 못해 등록하지 못했어요 — 잠시 뒤 다시 해 주세요");
      }
      if (before.options.snapshot && before.options.snapshot !== path) D.snapshotDrop(before.options.snapshot);
      toast("최종 생성했어요 — 학생 보고서로 등록됐어요");
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      if (w) w.location.href = url; else window.open(url, "_blank");
      drawPreview(); drawOthers();
    } catch (e) { if (w) w.close(); toast(e.message, 6000); }
    btn.disabled = false;
    drawState();
  };

  async function loadAll() {
    drawSrc();
    ext = await D.extList(stu.id);
    if (st.fresh && ext) st.picks.ext = ext.filter((e) => overlaps(e, P())).map((e) => e.id);
    drawExt(); drawComment(); loadTrend();
    try { src = await D.sources(stu.id, st.period_start, st.period_end); } catch (e) { src = { rounds: [], books: [], bookNote: e.message }; toast(e.message, 4000); }
    if (st.fresh) {
      st.picks.rounds = src.rounds.filter((r) => r.on).map((r) => r.key);
      st.picks.books = (src.books || []).filter((b) => b.on).map((b) => b.key);
      st.fresh = false; mark();
    }
    drawSrc();
    await loadScans();
    drawCands();
  }
  drawComment(); drawResearch(); drawTests(); drawCands(); drawGrades(); drawPreview(); drawState(); drawOthers();
  await loadAll();
  void dirty;
}
