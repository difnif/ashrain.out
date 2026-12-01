/* 강사도구 「테스트」 탭 — 월별 대표 테스트 점수 · 석차 (2026-12-01)
   #/tt/tests[/YYYY-MM]   그달 테스트(이름을 직접 적음) · 점수 넣기 · 최근 6개월 추이
   「월말평가」라는 구분은 없다. 달마다 대표 테스트 이름과 만점을 적고 학생 점수를 넣는다.
   석차는 비우면 그 테스트 안에서 자동, 직접 넣을 수도 있다. 석차 숨김: 테스트 전체 · 학생 하나 · 보고서 하나(보고서 화면). */
import { T, all, must } from "./sb";
import { nowIso, todayStr } from "./logic";
import { autoRanks, rankOf, monthsBack, monthKey, studentTrend } from "./testcore";

export const TEST_SQL = "월별 테스트 표가 DB에 아직 없어요 — supabase/2026-12_tt_month_tests.sql 을 넣어야 적을 수 있어요";
let ok = true;
const missing = (e) => { const s = String((e && e.message) || e || ""); return /tt_tests|tt_test_scores/.test(s) && /does not exist|schema cache|Could not find/i.test(s); };
async function q(build) {
  if (!ok) throw new Error(TEST_SQL);
  try { return must(await build()); } catch (e) { if (missing(e)) { ok = false; throw new Error(TEST_SQL); } throw e; }
}
const m1 = (m) => `${m}-01`;
const ko = (m) => `${m.slice(0, 4)}년 ${+m.slice(5, 7)}월`;
const shiftM = (m, k) => { const [y, mm] = m.split("-").map(Number); return new Date(Date.UTC(y, mm - 1 + k, 1)).toISOString().slice(0, 7); };

// ───────────────────────────── 자료
export async function testsBetween(fromM, toM) {
  const tests = await q(() => T("tt_tests").select("*").gte("month", m1(fromM)).lte("month", m1(toM)).order("month").order("id"));
  const ids = tests.map((t) => t.id);
  const scores = ids.length ? await all(() => T("tt_test_scores").select("*").in("test_id", ids).order("id")) : [];
  return { tests, scores };
}
// 보고서용 — 한 학생의 최근 n개월(끝 달 포함). 표가 없으면 null
export async function trendFor(sid, endMonth, n = 6) {
  try {
    const { tests, scores } = await testsBetween(monthsBack(endMonth, n)[0], endMonth);
    return studentTrend(tests, scores, sid, endMonth, n);
  } catch (e) { if (e.message === TEST_SQL) return null; throw e; }
}
async function testSave(t) {
  const row = { month: t.month, name: t.name.trim(), max_score: Number(t.max_score) || 100, day: t.day || null, hide_rank: !!t.hide_rank, note: t.note || "", updated_at: nowIso() };
  if (t.id) return q(() => T("tt_tests").update(row).eq("id", t.id).select("*").single());
  return q(() => T("tt_tests").insert(row).select("*").single());
}
async function scoresSave(testId, rows, removed) {
  if (removed.length) await q(() => T("tt_test_scores").delete().in("id", removed));
  if (!rows.length) return [];
  const up = rows.map((r) => ({ test_id: testId, student_id: r.student_id, score: r.absent || r.score === "" || r.score == null ? null : Number(r.score), absent: !!r.absent,
    rank: r.rank === "" || r.rank == null ? null : Number(r.rank), total: r.total === "" || r.total == null ? null : Number(r.total), hide_rank: !!r.hide_rank, note: r.note || "", updated_at: nowIso() }));
  return q(() => T("tt_test_scores").upsert(up, { onConflict: "test_id,student_id" }).select("*"));
}

// ───────────────────────────── 화면
export async function testsView(ctx, month) {
  const { view, $, $$, esc, toast, modal } = ctx;
  const M = /^\d{4}-\d{2}$/.test(month || "") ? month : todayStr().slice(0, 7);
  const students = must(await T("tt_students").select("id,name,grade,active").order("name"));
  const sname = new Map(students.map((s) => [s.id, s]));
  let data;
  try { data = await testsBetween(monthsBack(M, 6)[0], M); }
  catch (e) {
    if (e.message !== TEST_SQL) throw e;
    view.innerHTML = `<div class="card"><h2 style="margin-top:0">월별 테스트</h2><p class="small" style="color:var(--warn)">${esc(TEST_SQL)}</p></div>`;
    return;
  }
  const monthTests = () => data.tests.filter((t) => monthKey(t.month) === M);
  const scoresOf = (tid) => data.scores.filter((s) => s.test_id === tid);
  // 테스트마다 고치는 중인 줄(저장 전)
  const draft = new Map();
  const rowsOf = (t) => {
    if (!draft.has(t.id)) draft.set(t.id, { rows: scoresOf(t.id).map((s) => ({ ...s })), removed: [], dirty: false });
    return draft.get(t.id);
  };

  function draw() {
    const tests = monthTests();
    view.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between">
        <h2 style="margin:0">월별 테스트</h2>
        <div class="row"><a class="btn ghost small" href="#/tt/tests/${shiftM(M, -1)}">◀</a><b style="min-width:96px;text-align:center">${ko(M)}</b><a class="btn ghost small" href="#/tt/tests/${shiftM(M, 1)}">▶</a>
          <button class="btn" id="tsAdd">+ 테스트 추가</button></div></div>
      <p class="small sub" style="margin:6px 0 0">달마다 대표 테스트 이름을 적고 점수를 넣어요. 석차는 비우면 이 테스트를 본 학생끼리 자동으로 매겨요(같은 점수는 같은 등수). 석차 숨김은 보고서에만 적용돼요.</p></div>
      ${tests.length ? tests.map(testCard).join("") : `<div class="card"><div class="empty">${ko(M)} 테스트가 아직 없어요</div></div>`}
      <div class="card" id="tsTrend"></div>`;
    $("#tsAdd").onclick = addTest;
    for (const t of tests) wire(t);
    drawTrend();
  }
  function testCard(t) {
    const d = rowsOf(t);
    const autos = autoRanks(d.rows);
    const ids = new Set(d.rows.map((r) => r.student_id));
    const rest = students.filter((s) => s.active && !ids.has(s.id));
    return `<div class="card ts-card" data-t="${t.id}">
      <div class="row ts-head">
        <input class="tin" data-f="name" value="${esc(t.name)}" style="font-weight:700;width:220px" maxlength="80">
        <label class="small">만점 <input type="number" data-f="max_score" value="${t.max_score}" min="1" max="1000" style="width:70px"></label>
        <label class="small">본 날 <input type="date" data-f="day" value="${t.day || ""}"></label>
        <label class="small"><input type="checkbox" data-f="hide_rank" ${t.hide_rank ? "checked" : ""}> 이 테스트 석차 숨김</label>
        <span style="margin-left:auto"></span>
        <button class="btn ghost small" data-act="del">테스트 지우기</button></div>
      <table class="rp-tbl ts-tbl"><tr class="small sub"><td>학생</td><td>점수</td><td>결시</td><td>석차 / 응시</td><td>석차 숨김</td><td>메모</td><td></td></tr>
      ${d.rows.map((r, i) => {
        const a = autos.get(r.student_id) || {};
        const s = sname.get(r.student_id);
        return `<tr data-i="${i}"><td><b>${esc(s ? s.name : "?")}</b> <span class="small sub">${esc(s?.grade || "")}</span></td>
          <td><input type="number" data-r="score" value="${r.score ?? ""}" min="0" max="${t.max_score}" step="0.5" style="width:72px" ${r.absent ? "disabled" : ""}> <span class="small sub">/ ${t.max_score}</span></td>
          <td><input type="checkbox" data-r="absent" ${r.absent ? "checked" : ""}></td>
          <td class="nowrap"><input type="number" data-r="rank" value="${r.rank ?? ""}" placeholder="${a.rank ?? "–"}" min="1" style="width:52px"> / <input type="number" data-r="total" value="${r.total ?? ""}" placeholder="${a.total ?? "–"}" min="1" style="width:52px"></td>
          <td><input type="checkbox" data-r="hide_rank" ${r.hide_rank ? "checked" : ""}></td>
          <td><input data-r="note" value="${esc(r.note || "")}" maxlength="300" style="width:140px"></td>
          <td><button class="btn ghost small" data-act="rm">빼기</button></td></tr>`;
      }).join("")}</table>
      <div class="row" style="margin-top:8px">
        ${rest.length ? `<select data-act="addsel"><option value="">+ 학생 더하기</option>${rest.map((s) => `<option value="${s.id}">${esc(s.name)}${s.grade ? " · " + esc(s.grade) : ""}</option>`).join("")}</select>` : ""}
        <span class="small sub">빈 석차 칸의 흐린 숫자가 자동 석차예요. 다른 반 학생과 함께 본 시험이면 석차 · 응시 인원을 직접 넣으세요.</span>
        <button class="btn" data-act="save" style="margin-left:auto">${d.dirty ? "저장 *" : "저장"}</button></div></div>`;
  }
  function wire(t) {
    const card = view.querySelector(`.ts-card[data-t="${t.id}"]`);
    const d = rowsOf(t);
    const touch = () => { d.dirty = true; card.querySelector('[data-act="save"]').textContent = "저장 *"; };
    $$("[data-f]", card).forEach((inp) => (inp.onchange = () => {
      const f = inp.dataset.f;
      t[f] = inp.type === "checkbox" ? inp.checked : inp.value;
      touch();
    }));
    $$("tr[data-i]", card).forEach((tr) => {
      const r = d.rows[Number(tr.dataset.i)];
      $$("[data-r]", tr).forEach((inp) => (inp.oninput = inp.onchange = () => {
        const f = inp.dataset.r;
        r[f] = inp.type === "checkbox" ? inp.checked : inp.value;
        touch();
        if (f === "score" || f === "absent") {               // 자동 석차 다시
          if (f === "absent") tr.querySelector('[data-r="score"]').disabled = inp.checked;
          const autos = autoRanks(d.rows);
          $$("tr[data-i]", card).forEach((tr2) => {
            const a = autos.get(d.rows[Number(tr2.dataset.i)].student_id) || {};
            tr2.querySelector('[data-r="rank"]').placeholder = a.rank ?? "–";
            tr2.querySelector('[data-r="total"]').placeholder = a.total ?? "–";
          });
        }
      }));
      tr.querySelector('[data-act="rm"]').onclick = () => { if (r.id) d.removed.push(r.id); d.rows.splice(d.rows.indexOf(r), 1); d.dirty = true; draw(); };
    });
    const sel = card.querySelector('[data-act="addsel"]');
    if (sel) sel.onchange = () => { if (!sel.value) return; d.rows.push({ student_id: Number(sel.value), score: "", absent: false, rank: null, total: null, hide_rank: false, note: "" }); d.dirty = true; draw(); };
    card.querySelector('[data-act="save"]').onclick = async () => {
      if (!String(t.name || "").trim()) return toast("테스트 이름을 적어 주세요");
      const bad = d.rows.find((r) => !r.absent && r.score !== "" && r.score != null && (Number(r.score) < 0 || Number(r.score) > Number(t.max_score)));
      if (bad) return toast(`${sname.get(bad.student_id)?.name || ""} 점수가 만점(${t.max_score})을 넘어요`);
      try {
        const saved = await testSave(t);
        Object.assign(t, saved);
        const sc = await scoresSave(t.id, d.rows, d.removed);
        data.scores = data.scores.filter((s) => s.test_id !== t.id).concat(sc);
        draft.delete(t.id);
        toast("저장했어요"); draw();
      } catch (e) { toast(e.message, 5000); }
    };
    card.querySelector('[data-act="del"]').onclick = async () => {
      if (!(await modal(`<h2>${esc(t.name)} 지우기</h2><p>이 테스트와 학생 점수 ${scoresOf(t.id).length}개가 모두 지워져요. 되돌릴 수 없어요.</p>`, [{ label: "그만두기", value: false, cls: "ghost" }, { label: "지우기", value: true, cls: "warn" }]))) return;
      try { await q(() => T("tt_tests").delete().eq("id", t.id)); data.tests = data.tests.filter((x) => x.id !== t.id); data.scores = data.scores.filter((s) => s.test_id !== t.id); draft.delete(t.id); draw(); }
      catch (e) { toast(e.message, 5000); }
    };
  }
  async function addTest() {
    // 지난달 테스트를 본 학생을 미리 골라 둠(없으면 다니는 학생 모두)
    const prev = data.tests.filter((t) => monthKey(t.month) === shiftM(M, -1)).map((t) => t.id);
    const prevSids = new Set(data.scores.filter((s) => prev.includes(s.test_id)).map((s) => s.student_id));
    const act = students.filter((s) => s.active);
    const pre = (s) => (prevSids.size ? prevSids.has(s.id) : true);
    const v = await modal(`<h2>${ko(M)} 테스트 추가</h2>
      <div class="rp-form"><label>이름 <input name="name" maxlength="80" placeholder="예: ${+M.slice(5, 7)}월 현행평가" style="max-width:none;width:220px"></label>
        <label>만점 <input name="max" type="number" value="100" min="1" max="1000"></label><label>본 날 <input name="day" type="date"></label></div>
      <p class="small sub" style="margin:10px 0 4px">본 학생 <button class="btn ghost small" data-all="1">모두</button> <button class="btn ghost small" data-all="0">모두 빼기</button></p>
      <div class="chips">${act.map((s) => `<label class="rp-rd ${pre(s) ? "on" : ""}"><input type="checkbox" name="sid" value="${s.id}" ${pre(s) ? "checked" : ""}>${esc(s.name)}${s.grade ? ` <span class="small sub">${esc(s.grade)}</span>` : ""}</label>`).join("")}</div>
      <div class="modal-actions"><button class="btn ghost" data-x="0">그만두기</button><button class="btn" data-x="1">만들기</button></div>`, [], {
      cls: "wide",
      onOpen: (box, done) => {
        box.querySelectorAll("[data-all]").forEach((b) => (b.onclick = () => box.querySelectorAll('[name="sid"]').forEach((c) => { c.checked = b.dataset.all === "1"; c.closest("label").classList.toggle("on", c.checked); })));
        box.querySelectorAll('[name="sid"]').forEach((c) => (c.onchange = () => c.closest("label").classList.toggle("on", c.checked)));
        box.querySelector('[data-x="0"]').onclick = () => done(null);
        box.querySelector('[data-x="1"]').onclick = () => {
          const name = box.querySelector('[name="name"]').value.trim();
          if (!name) return box.querySelector('[name="name"]').focus();
          done({ name, max: box.querySelector('[name="max"]').value, day: box.querySelector('[name="day"]').value, sids: [...box.querySelectorAll('[name="sid"]:checked')].map((c) => Number(c.value)) });
        };
      },
    });
    if (!v) return;
    try {
      const t = await testSave({ month: m1(M), name: v.name, max_score: v.max, day: v.day });
      data.tests.push(t);
      draft.set(t.id, { rows: v.sids.map((sid) => ({ student_id: sid, score: "", absent: false, rank: null, total: null, hide_rank: false, note: "" })), removed: [], dirty: true });
      draw();
    } catch (e) { toast(e.message, 5000); }
  }
  // 최근 6개월 — 학생마다 한 줄
  function drawTrend() {
    const el = $("#tsTrend");
    const months = monthsBack(M, 6);
    const sids = [...new Set(data.scores.map((s) => s.student_id))].filter((id) => sname.has(id)).sort((a, b) => sname.get(a).name.localeCompare(sname.get(b).name, "ko"));
    const cell = (it) => it.absent ? `<span class="small sub">결시</span>`
      : `<b>${it.score ?? "–"}</b><span class="small sub">/${it.max}</span>${it.rank ? `<br><span class="small ${it.hideRank ? "sub" : ""}">${it.rank}/${it.total}등${it.hideRank ? " · 숨김" : ""}</span>` : ""}`;
    el.innerHTML = `<h3 style="margin-top:0">최근 6개월 추이 <span class="small sub">${ko(months[0])} ~ ${ko(M)}</span></h3>
      ${sids.length ? `<div style="overflow-x:auto"><table class="rp-tbl ts-trend"><tr class="small sub"><td></td>${months.map((m) => `<td><a href="#/tt/tests/${m}">${+m.slice(5, 7)}월</a></td>`).join("")}</tr>
      ${sids.map((sid) => {
        const tr = studentTrend(data.tests, data.scores, sid, M, 6);
        return `<tr><td><b>${esc(sname.get(sid).name)}</b></td>${tr.map((m) => `<td>${m.items.map(cell).join("<hr>") || `<span class="small sub">·</span>`}</td>`).join("")}</tr>`;
      }).join("")}</table></div>` : `<div class="empty">아직 적은 점수가 없어요</div>`}
      <p class="small sub">학생 보고서에는 이 추이가 「최근 6개월 테스트」로 실려요. 석차는 테스트 · 학생 · 보고서마다 숨길 수 있어요.</p>`;
  }
  draw();
}

// 보고서 쪽에서 쓰는 이름 정리
export { rankOf };
