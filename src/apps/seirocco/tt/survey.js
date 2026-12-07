/* 시록고 강사도구 — 설문 프린트 응답 기록 (2026-12-07)
   정답 없는 설문 프린트(등록 정보 survey: true — 「어떤 질문이 더 좋을까?」 JAY-D9B · 7FQ-8M7 …)는 O/X 채점을 열지 않고,
   학생 종이를 보며 문항마다 고른 기호 · 쓴 글 · 까닭을 옮겨 적는다(tt_responses). 적는 대로 저장.
   라우트: #/tt/survey/<코드>  모아 보기(학생별 기록 수 · 문항별 고른 것 · 쓴 글 · 표로 받기)
          #/tt/survey/<코드>/<학생id>  한 학생 응답 적기
   채점(#/tt/grade/<코드>[/<학생>])에서 설문 프린트면 이리로 온다. 서버 자리는 surveybe.js, 계산은 surveycore.js. */
import { surveySummary, tallyItems, checkPick, isRecorded, responsesCsv, PICK_MAX, TEXT_MAX, WHY_MAX } from "./surveycore.js";

const CIRC = { 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤", 6: "⑥", 7: "⑦", 8: "⑧", 9: "⑨" };
const RESP_SQL_NOTE = "설문 응답 표가 아직 없어요 — 관리자가 supabase/2026-12_tt_responses.sql 을 넣으면 적을 수 있어요.";

/** c = { view, $, $$, esc, toast, modal, api, fmtCode, normCode, fileUrl, zoom, shortWhen } */
export async function surveyView(c, code, sid) {
  const cd = c.normCode(code || "");
  if (cd.length !== 6) { location.replace("#/tt/grade"); return; }
  if (sid === "pick") { location.replace("#/tt/grade/" + cd + "/pick"); return; }
  if (!sid) return overview(c, cd);
  return sheet(c, cd, Number(sid));
}

// 고르기 단추 짜임 — 기호만(가 · ①) / 짧은 보기 글(① ㄱ · ① (가)) 두 칸 / 문장 보기 한 줄에 하나
const optCls = (it) => { const m = Math.max(0, ...it.optl.map((s) => String(s).length)); return m <= 2 ? "" : m <= 9 ? " wide" : " list"; };
const ansText = (it) => (it.rec === "pick" && CIRC[it.answer] ? CIRC[it.answer] : it.answer);

/* ───────── 한 학생 응답 적기 */
async function sheet(c, code, sid) {
  const { view, $, $$, esc, toast, api, fileUrl, zoom } = c;
  const d = await api(`survey/${code}/${sid}`);
  const items = d.items;
  const resp = new Map(d.resp.map((r) => [r.seq, { pick: r.pick || "", text: r.text || "", why: r.why || "", blank: !!r.blank }]));
  const state = new Map();                  // seq → "saving" | "saved" | "err"
  const firstTodo = () => { const k = items.findIndex((it) => !isRecorded(it, resp.get(it.seq))); return k < 0 ? 0 : k; };
  let focus = firstTodo();

  view.innerHTML = `
    <div class="stickybar"><div class="card" style="margin:0">
      <div class="row" style="justify-content:space-between">
        <div><a class="stulink" href="#/tt/students/${d.student.id}" title="${esc(d.student.name)} 학생 화면으로"><b style="font-size:19px">${esc(d.student.name)}</b></a>
          <span class="sub">· <a class="stulink" href="#/tt/print/${code}">${esc(d.print.title)}</a></span> <span class="code sub">${esc(d.print.code_fmt)}</span>
          <span class="tag sv" title="정답 없는 설문 — 맞음 · 틀림을 매기지 않고 고른 것 · 쓴 글을 적어요">설문 응답</span></div>
        <div class="row">
          <a class="btn ghost small" href="#/tt/survey/${code}">모아 보기</a>
          <a class="btn ghost small" href="#/tt/grade/${code}/pick">다른 학생</a>
          <button class="btn" id="svDone" type="button">다 적었어요</button></div>
      </div>
      <div class="gsum" style="margin-top:8px" id="svSum"></div>
    </div></div>
    ${d.table ? "" : `<div class="card" style="background:#fffbeb;border-color:#fde68a">${esc(RESP_SQL_NOTE)}</div>`}
    <div class="card" style="background:#f0fdfa;border-color:#99f6e4"><b>학생이 무엇을 골랐는지가 데이터예요.</b>
      <span class="sub">학생 종이를 보며 고른 기호 · 쓴 글 · 까닭을 그대로 옮겨 적어요. 적는 대로 저장돼요. 안 고르거나 안 쓴 문항은 「비움」.</span></div>
    <div class="items" id="svItems"></div>
    <p class="sub small" style="margin-top:14px">단축키: ↑↓ 문항 이동 · <b>1~5</b> 그 차례 기호 고르기(고르면 다음 문항) · <b>0</b> 비움 · <b>Enter</b> 까닭 칸으로(까닭 칸에서 Enter = 다음 문항) · <b>Esc</b> 칸에서 나오기</p>`;

  function drawSum() {
    const s = surveySummary(items, resp);
    $("#svSum").innerHTML = `<span class="n" title="고른 기호 · 쓴 글을 적은 문항(비움 포함)">적음 ${s.done}/${s.total}</span>
      ${s.blank ? `<span class="n" title="학생이 안 고르거나 안 쓴 문항">비움 ${s.blank}</span>` : ""}
      ${s.n_check ? `<span class="n ${s.chk ? "o" : ""}" title="정답이 있는 확인 문항(문해력 확인 · 함정) — 고른 것과 정답이 맞은 수 / 적은 수 (전체 ${s.n_check}문항)">확인 문항 ${s.ok}/${s.chk}</span>` : ""}
      <span class="sub small">${s.done >= s.total ? "다 적었어요" : `남은 문항 ${s.total - s.done}`}</span>`;
  }
  function itemHtml(it, i) {
    const r = resp.get(it.seq) || { pick: "", text: "", why: "", blank: false };
    const rec = isRecorded(it, r);
    const ck = checkPick(it, r.pick);
    const chkTag = !it.answer ? "" : it.rec === "pick"
      ? `<span class="tag ${ck === null ? "" : ck ? "o" : "x"}" title="정답이 있는 확인 문항 — 정답 ${esc(ansText(it))}">확인 문항${ck === null ? "" : ck ? " · 맞음" : " · 틀림"}</span>`
      : `<span class="tag" title="정답이 있는 확인 문항 — 쓴 글을 예상 답과 견줘 보세요">확인 문항 · 예상 답 ${esc(it.answer)}</span>`;
    const st = state.get(it.seq);
    const img = it.png ? `<img loading="lazy" src="${fileUrl(code + "/" + it.png)}" alt="${esc(it.label)}번">` : `<div class="noimg">${esc(it.label)}번 — 그림 없이 등록</div>`;
    return `<div class="item svitem${rec ? (r.blank ? " blank" : " rec") : ""}${i === focus ? " focus" : ""}" data-i="${i}">
      <div class="no">${esc(it.label)}</div>
      <div>${img}</div>
      <div class="side">
        ${it.rec === "pick"
          ? `<div class="svopts${optCls(it)}">${it.opts.map((o, j) => `<button type="button" data-o="${esc(o)}" class="${r.pick === o ? "on" : ""}" title="${j + 1}번 글쇠">${esc(it.optl[j] || o)}</button>`).join("")}</div>`
          : `<textarea class="tin svtxt" rows="3" maxlength="${TEXT_MAX}" placeholder="학생이 쓴 글 그대로">${esc(r.text)}</textarea>`}
        <input class="tin svwhy" maxlength="${WHY_MAX}" placeholder="까닭 — 쓴 것 그대로(없으면 비워 둬요)" value="${esc(r.why)}">
        <div class="row svfoot"><button type="button" class="btn ghost small svblank${r.blank ? " on" : ""}" title="학생이 고르지 않았거나 쓰지 않았어요 (0번 글쇠)">비움</button>
          ${chkTag}<span class="svsaved small ${st === "err" ? "err" : "sub"}">${st === "saving" ? "저장 중…" : st === "saved" ? "저장됨" : st === "err" ? "저장 못 함 — 다시 눌러 주세요" : ""}</span></div>
      </div></div>`;
  }
  const elOf = (i) => $(`#svItems .item[data-i="${i}"]`);
  function bindItem(el) {
    const i = +el.dataset.i, it = items[i];
    el.onclick = (e) => { if (!e.target.closest("button,input,textarea,img")) setFocus(i, false); };
    const im = $("img", el);
    if (im) im.onclick = (e) => zoom(e.target.src);
    $$(".svopts button", el).forEach((b) => (b.onclick = () => { setFocus(i, false); pick(i, b.dataset.o); }));
    $(".svblank", el).onclick = () => { setFocus(i, false); setBlank(i); };
    const why = $(".svwhy", el), txt = $(".svtxt", el);
    for (const [inp, key] of [[why, "why"], [txt, "text"]]) {
      if (!inp) continue;
      let t = 0;
      inp.onfocus = () => setFocus(i, false);
      inp.oninput = () => { clearTimeout(t); t = setTimeout(() => saveText(i, key, inp.value), 700); };
      inp.onchange = () => { clearTimeout(t); saveText(i, key, inp.value); };
    }
  }
  // 기호 · 비움을 바꿀 때 그 문항만 다시 그림(글 칸에 쓰는 중에는 다시 그리지 않고 paintItem 으로 테두리 · 비움 단추만)
  function drawItem(i) {
    const el = elOf(i);
    if (!el) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = itemHtml(items[i], i).trim();
    const nu = tmp.firstElementChild;
    el.replaceWith(nu);
    bindItem(nu);
  }
  function paintItem(i) {
    const el = elOf(i), it = items[i], r = resp.get(it.seq);
    if (!el) return;
    const rec = isRecorded(it, r);
    el.classList.toggle("rec", rec && !(r && r.blank));
    el.classList.toggle("blank", !!(rec && r && r.blank));
    const bb = $(".svblank", el);
    if (bb) bb.classList.toggle("on", !!(r && r.blank));
  }
  function drawItems() {
    $("#svItems").innerHTML = items.map((it, i) => itemHtml(it, i)).join("") || `<div class="empty">문항이 없어요</div>`;
    $$("#svItems .item").forEach(bindItem);
    drawSum();
  }
  function setFocus(i, scroll = true) {
    if (i < 0 || i >= items.length) return;
    const prev = focus;
    focus = i;
    if (prev !== i) { const p = elOf(prev); if (p) p.classList.remove("focus"); }
    const el = elOf(i);
    if (el) { el.classList.add("focus"); if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  let first = !resp.size;                   // 이 학생에게 처음 적는 것 — 서버가 받은 학생으로 넣고 기록을 남김
  const sending = new Map();                // seq → 이어서 보낼 것(앞 것이 끝난 뒤 마지막 값만)
  async function send(it) {
    const r = resp.get(it.seq) || { pick: "", text: "", why: "", blank: false };
    if (sending.has(it.seq)) { sending.set(it.seq, true); return; }
    sending.set(it.seq, false);
    state.set(it.seq, "saving");
    paintState(it);
    try {
      const out = await api("survey/answer", { code, student_id: sid, seq: it.seq, pick: r.pick, text: r.text, why: r.why, blank: r.blank, first });
      first = false;
      if (out.cleared) resp.delete(it.seq);
      state.set(it.seq, "saved");
    } catch (e) {
      state.set(it.seq, "err");
      toast(e.message, 6000);
    }
    const again = sending.get(it.seq);
    sending.delete(it.seq);
    paintState(it);
    if (again) send(it);
  }
  function paintState(it) {
    const el = elOf(items.indexOf(it));
    const sp = el && $(".svsaved", el);
    if (!sp) return;
    const st = state.get(it.seq);
    sp.className = "svsaved small " + (st === "err" ? "err" : "sub");
    sp.textContent = st === "saving" ? "저장 중…" : st === "saved" ? "저장됨" : st === "err" ? "저장 못 함 — 다시 눌러 주세요" : "";
  }
  function patch(i, p) {
    const it = items[i];
    const cur = { pick: "", text: "", why: "", blank: false, ...(resp.get(it.seq) || {}), ...p };
    cur.pick = String(cur.pick || "").slice(0, PICK_MAX);
    resp.set(it.seq, cur);
    return it;
  }
  function pick(i, o) {
    const it = items[i], cur = resp.get(it.seq);
    patch(i, { pick: cur && cur.pick === o ? "" : o, blank: false });       // 켜진 기호를 다시 누르면 지움
    drawItem(i); drawSum(); send(it);
  }
  function setBlank(i) {
    const it = items[i], cur = resp.get(it.seq);
    const on = !(cur && cur.blank);
    patch(i, on ? { blank: true, pick: "", text: "" } : { blank: false });
    drawItem(i); drawSum(); send(it);
  }
  function saveText(i, key, v) {
    const it = items[i], cur = resp.get(it.seq) || {};
    if ((cur[key] || "") === v) return;
    const was = isRecorded(it, cur);
    patch(i, key === "text" && v.trim() ? { text: v, blank: false } : { [key]: v });
    if (isRecorded(it, resp.get(it.seq)) !== was || (key === "text" && cur.blank)) { paintItem(i); drawSum(); }
    send(it);
  }

  drawItems();
  setTimeout(() => setFocus(focus, focus > 0), 60);

  // 단축키 — 글 칸 밖에서: ↑↓ · 1~9 기호 · 0 비움 · Enter 까닭 칸 / 글 칸 안에서: Esc 나오기 · (까닭 칸) Enter 다음 문항
  document.onkeydown = (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    const inField = t && (t.matches?.("input,textarea,select") || t.isContentEditable);
    if (inField) {
      if (e.key === "Escape") { t.blur(); return; }
      if (e.key === "Enter" && t.matches(".svwhy")) { e.preventDefault(); t.blur(); setFocus(Math.min(items.length - 1, focus + 1)); }
      return;
    }
    const md = $("#tt-modal");
    if (md && !md.hidden) return;                    // 문항 그림 크게 보기 중
    const it = items[focus];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setFocus(focus + (e.key === "ArrowDown" ? 1 : -1)); return; }
    if (!it) return;
    if (/^[1-9]$/.test(e.key) && it.rec === "pick") {
      const o = it.opts[Number(e.key) - 1];
      if (!o) return;
      e.preventDefault();
      pick(focus, o);
      if ((resp.get(it.seq) || {}).pick) setFocus(Math.min(items.length - 1, focus + 1));
      return;
    }
    if (e.key === "0" || e.key === "-") { e.preventDefault(); setBlank(focus); return; }
    if (e.key === "Enter") {
      e.preventDefault();
      const el = elOf(focus), f = el && ($(".svtxt", el) || $(".svwhy", el));
      if (f) f.focus();
    }
  };
  $("#svDone").onclick = () => {
    const s = surveySummary(items, resp);
    if ([...sending.keys()].length) return toast("저장하는 중이에요 — 잠깐 뒤에 눌러 주세요");
    toast(s.done >= s.total ? `${d.student.name} 응답을 다 적었어요` : `${d.student.name} — ${s.total - s.done}문항이 남았어요. 이어서 적을 수 있어요`, 3600);
    location.hash = "#/tt/survey/" + code;
  };
}

/* ───────── 모아 보기 */
async function overview(c, code) {
  const { view, $, $$, esc, toast, api, fileUrl, zoom } = c;
  const d = await api(`survey/${code}`);
  const names = new Map(d.students.map((s) => [s.id, s.name]));
  const hasCheck = d.items.some((it) => it.answer && it.rec === "pick");
  const byItem = new Map(d.items.map((it) => [it.seq, it]));
  const when = (s) => (c.shortWhen ? c.shortWhen(s) : String(s || "").slice(5, 16).replace("T", " "));
  const tally = d.tally.map((t) => {
    const it = byItem.get(t.seq);
    const counts = t.counts.map(([o, n]) => `<span class="chip ${n ? "" : "pick"}" title="${esc(it.optl[it.opts.indexOf(o)] || o)}">${esc(o)} ${n}</span>`).join(" ");
    return `<div class="svtally">
      <div class="svt-h"><b>${esc(t.label)}번</b>${t.rec === "free" ? ` <span class="tag">직접 쓰기</span>` : ""}
        ${it.answer ? `<span class="tag" title="정답이 있는 확인 문항">확인 문항 · ${t.rec === "pick" ? "정답 " : "예상 답 "}${esc(ansText(it))}</span>` : ""}
        <span class="svt-counts">${counts}${t.blank ? ` <span class="chip pick">비움 ${t.blank}</span>` : ""}</span>
        ${it.png ? `<button class="btn ghost small" type="button" data-img="${esc(it.png)}">문항 보기</button>` : ""}</div>
      ${t.notes.length ? `<ul class="svt-notes">${t.notes.map((n) => `<li><b>${esc(names.get(n.sid) || "?")}</b>${n.pick ? ` <span class="tag">${esc(n.pick)}</span>` : ""}
        ${n.text ? ` ${esc(n.text)}` : ""}${n.why ? ` <span class="sub">— 까닭: ${esc(n.why)}</span>` : ""}</li>`).join("")}</ul>` : ""}</div>`;
  }).join("");
  view.innerHTML = `
    <h1>${esc(d.print.title)} <span class="code sub">${esc(d.print.code_fmt)}</span> <span class="tag sv">설문 응답</span></h1>
    ${d.table ? "" : `<div class="card" style="background:#fffbeb;border-color:#fde68a">${esc(RESP_SQL_NOTE)}</div>`}
    <div class="card"><div class="row" style="justify-content:space-between;gap:10px"><h2 style="margin:0">학생별 기록</h2>
      <div class="row"><a class="btn" href="#/tt/grade/${code}/pick">학생 골라 적기</a>
        <a class="btn ghost" href="#/tt/print/${code}">프린트 화면</a>
        <button class="btn ghost" id="svCsv" type="button" ${d.rows.length ? "" : "disabled"} title="학생 · 문항마다 한 줄 — 엑셀에서 열려요">표로 받기(CSV)</button></div></div>
      <p class="sub small" style="margin:6px 0 10px">정답이 없는 설문이라 맞음 · 틀림을 매기지 않아요. 학생이 고른 기호 · 쓴 글 · 까닭을 문항마다 적어 모아요.${hasCheck ? " 「확인 문항」은 정답이 있는 문해력 확인 · 함정 문항이에요." : ""}</p>
      ${d.students.length ? `<table class="t"><tr><th>학생</th><th>적음</th><th>비움</th>${hasCheck ? `<th title="정답이 있는 확인 문항 — 맞은 수 / 적은 수">확인 문항</th>` : ""}<th>마지막 기록</th><th></th></tr>
        ${d.students.map((s) => `<tr class="click" data-href="#/tt/survey/${code}/${s.id}"><td><a class="stulink" href="#/tt/students/${s.id}"><b>${esc(s.name)}</b></a>${s.target ? "" : ` <span class="tag" title="받은 프린트로 넣지 않은 학생">출제 전</span>`}</td>
          <td>${s.done}/${s.total}</td><td>${s.blank || ""}</td>${hasCheck ? `<td>${s.chk ? `${s.ok}/${s.chk}` : "-"}</td>` : ""}
          <td class="sub small">${s.last ? esc(when(s.last)) : "아직 없음"}</td>
          <td><a class="btn small ${s.done ? "ghost" : ""}" href="#/tt/survey/${code}/${s.id}">${s.done ? (s.done >= s.total ? "보기 · 고치기" : "이어서 적기") : "적기"}</a></td></tr>`).join("")}</table>`
        : `<div class="empty">아직 적은 학생이 없어요 — 「학생 골라 적기」로 시작해요</div>`}</div>
    <div class="card"><h2>문항별로 보기</h2>${d.rows.length ? tally : `<div class="empty">적은 것이 쌓이면 문항마다 무엇을 골랐는지 · 쓴 글이 여기 모여요</div>`}</div>`;
  $$("tr[data-href]", view).forEach((tr) => (tr.onclick = (e) => { if (!e.target.closest("a,button")) location.hash = tr.dataset.href; }));
  $$("[data-img]", view).forEach((b) => (b.onclick = () => zoom(fileUrl(code + "/" + b.dataset.img))));
  const csv = $("#svCsv");
  if (csv) csv.onclick = () => {
    const blob = new Blob([responsesCsv(d.items, d.rows, names)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${d.print.title.replace(/[\\/:*?"<>|]+/g, " ").trim()}_${d.print.code_fmt}_응답.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("표를 받았어요");
  };
}
