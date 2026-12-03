// 시록고 강사도구 — 「공장」: 어떤 프린트든 우리 양식으로. ① 양식 학습 ② 템플릿 생성 ③ 템플릿 옷장 ④ 문제 공장(시드 · 변주 가이드 · 압축 내보내기)
// 1차: 공장 틀 · 템플릿 옷장 · 문제 공장. 양식 학습 · 템플릿 생성 · 어떤 프린트든 변환은 다음 차에 연다.
// 매쓰플랫 변환은 그대로 따로 있다(공장은 매쓰플랫에 기대지 않는 열린 기능).

const SUBS = [
  ["learn", "양식 학습", "같은 양식의 프린트를 여러 부 올리면 강사도구가 양식을 배워 템플릿으로 만들어요.", "곧 열려요"],
  ["make", "템플릿 생성", "마음에 드는 프린트 한 장을 넣으면 그 레이아웃을 A · B안으로 뽑아 주고, 고른 것(여러 개 가능)을 템플릿으로 저장해 변환기에 바로 걸어요.", "곧 열려요"],
  ["closet", "템플릿 옷장", "만든 템플릿을 모아 두고, 변환기에 걸지 말지 정해요.", ""],
  ["seeds", "문제 공장", "시드 문항을 모으고, 골라서 압축 파일로 내보내 쓰고 있는 AI에 변주 가이드와 함께 맡겨요.", ""],
];
const BUILTIN = [["중등", "문정중 (중등)", "중등 시험지 양식 — 2단, 문항마다 풀이 칸"], ["초등", "초등 (귀여운)", "초등 양식 — 큰 글씨, 넉넉한 칸"], ["성탄", "초등 크리스마스", "초등 양식의 크리스마스판"]];

export async function factoryView(h, sub = "", ...rest) {
  const { view, $, esc } = h;
  const bar = (on) => `<div class="fxbar">${SUBS.map(([k, t, , soon]) => `<a href="#/tt/factory/${k}" class="${k === on ? "on" : ""}">${t}${soon ? ` <span class="tag">${soon}</span>` : ""}</a>`).join("")}</div>`;
  if (!sub) {
    view.innerHTML = `<h1>공장 <span class="sub small">어떤 프린트든 우리 양식으로</span></h1>${bar("")}
      <div class="fxgrid">${SUBS.map(([k, t, d, soon]) => `<a class="card fxcard" href="#/tt/factory/${k}"><h2>${t}${soon ? ` <span class="tag">${soon}</span>` : ""}</h2><p class="sub small">${d}</p></a>`).join("")}</div>
      <p class="sub small">매쓰플랫 프린트 변환은 「매쓰플랫 변환」 탭에 그대로 있어요. 공장은 어느 출판사 · 학원 프린트에도 기대지 않는 열린 변환기를 만드는 곳이에요.</p>`;
    return;
  }
  if (sub === "learn" || sub === "make") {
    const [, t, d] = SUBS.find((x) => x[0] === sub);
    view.innerHTML = `<h1>${t}</h1>${bar(sub)}<div class="card"><h2 style="margin-top:0">곧 열려요</h2><p>${d}</p>
      <p class="sub small">${sub === "make" ? "그림 · 글자 원문은 가져오지 않고 레이아웃 값(쪽 · 여백 · 단 · 머리 · 번호 · 글꼴 크기 · 간격)만 뽑아요. 로고 · 상표는 넣지 않아요." : "올린 프린트들에서 같은 자리에 되풀이되는 머리 · 번호 · 칸을 찾아 양식으로 삼아요."}</p>
      <p class="sub small">만든 템플릿은 <a href="#/tt/factory/closet">템플릿 옷장</a>에 모여요.</p></div>`;
    return;
  }
  if (sub === "closet") return closet(h, bar);
  if (sub === "seeds") return seeds(h, bar);
  view.innerHTML = `<h1>공장</h1>${bar("")}<div class="card">없는 곳이에요 — ${esc(sub)}</div>`;
}

// ── 템플릿 옷장
async function closet(h, bar) {
  const { view, $, $$, esc, toast, modal, api, fileUrl } = h;
  let list = [], tableErr = "";
  try { list = await api("factory/templates"); } catch (e) { tableErr = e.message; }
  const draw = () => {
    view.innerHTML = `<h1>템플릿 옷장 <span class="sub small">변환기에 걸 양식을 정해요</span></h1>${bar("closet")}
      ${tableErr ? `<div class="card warnbox">${esc(tableErr)}</div>` : ""}
      <div class="card"><h2 style="margin-top:0">기본 옷 <span class="sub small">늘 변환기에 걸려 있어요</span></h2>
        <div class="fxtpls">${BUILTIN.map(([k, t, d]) => `<div class="fxtpl"><div class="fxprev builtin">${esc(k)}</div><b>${esc(t)}</b><span class="sub small">${esc(d)}</span><span class="tag on">변환기에 걸림</span></div>`).join("")}</div></div>
      <div class="card"><h2 style="margin-top:0">내 템플릿 <span class="sub small">${list.length}벌</span></h2>
        ${list.length ? `<div class="fxtpls">${list.map((t) => `<div class="fxtpl" data-id="${t.id}">
          ${t.preview ? `<img class="fxprev" src="${fileUrl(t.preview)}" alt="">` : `<div class="fxprev">${esc((t.name || "?").slice(0, 2))}</div>`}
          <b>${esc(t.name || "이름 없음")}</b><span class="sub small">${t.kind === "learned" ? "양식 학습" : "템플릿 생성"}${t.source && t.source.variant ? ` · ${esc(t.source.variant)}안` : ""}</span>
          <label class="small"><input type="checkbox" data-conv ${t.in_converter ? "checked" : ""}> 변환기에 걸기</label>
          <div class="row" style="gap:4px"><button class="btn ghost small" data-ren>이름</button><button class="btn ghost small warn-t" data-del>빼기</button></div></div>`).join("")}</div>`
        : `<div class="empty">아직 없어요 — <a href="#/tt/factory/make">템플릿 생성</a> · <a href="#/tt/factory/learn">양식 학습</a>에서 만든 템플릿이 여기 모여요</div>`}</div>
      <p class="sub small">변환기의 「양식」에는 기본 옷이 늘 떠요. 내 템플릿은 「변환기에 걸기」를 켜 두면, 어떤 프린트든 변환하는 변환기(다음 차)가 열릴 때 그 「양식」에 함께 떠요. <a href="#/tt/convert">매쓰플랫 변환</a>에서도 「옷장」 단추로 들어와요.</p>`;
    $$(".fxtpl[data-id]").forEach((el) => {
      const id = el.dataset.id, t = list.find((x) => String(x.id) === id);
      $("[data-conv]", el).onchange = async (e) => { try { Object.assign(t, await api(`factory/templates/${id}`, { in_converter: e.target.checked })); toast(e.target.checked ? "변환기에 걸었어요" : "변환기에서 뺐어요"); } catch (err) { toast(err.message); e.target.checked = !e.target.checked; } };
      $("[data-ren]", el).onclick = async () => {
        let v = t.name;
        const ok = await modal(`<h2>템플릿 이름</h2><input class="tin" id="fxName" value="${esc(t.name)}" maxlength="80" style="width:100%">`, [{ label: "그만두기", value: null, cls: "ghost" }, { label: "저장", value: 1 }],
          { onOpen: (box, done) => { const i = $("#fxName", box); i.oninput = () => (v = i.value); i.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) done(1); }; setTimeout(() => i.select(), 30); } });
        if (!ok) return;
        try { Object.assign(t, await api(`factory/templates/${id}`, { name: v })); draw(); } catch (err) { toast(err.message); }
      };
      $("[data-del]", el).onclick = async () => {
        if (!(await modal(`<h2>「${esc(t.name)}」을 옷장에서 뺄까요?</h2><p class="small">변환기에서도 빠져요.</p>`, [{ label: "그만두기", value: null, cls: "ghost" }, { label: "빼기", value: 1, cls: "warn" }]))) return;
        try { await api(`factory/templates/${id}`, { delete: true }); list = list.filter((x) => x !== t); draw(); } catch (err) { toast(err.message); }
      };
    });
  };
  draw();
}

// ── 문제 공장 — 시드 모으기 · 고르기 · 압축 내보내기 · 변주 가이드
async function seeds(h, bar) {
  const { view, $, $$, esc, toast, modal, api, fileUrl, upload } = h;
  const sel = new Set();
  let list = [], guides = { std: null, mine: [] }, tableErr = "", q = "";
  const load = async () => {
    try { [list, guides] = await Promise.all([api("factory/seeds" + (q ? "?q=" + encodeURIComponent(q) : "")), api("factory/guides")]); tableErr = ""; }
    catch (e) { tableErr = e.message; }
    for (const id of [...sel]) if (!list.some((s) => s.id === id)) sel.delete(id);
  };
  await load();
  const thumb = (s) => { const f = (s.files || []).find((x) => x.role === "q"); return f ? `<img src="${fileUrl(f.path)}" alt="">` : `<div class="fxtext">${esc((s.body || s.title || "").slice(0, 140))}</div>`; };
  const KIND = { item: "프린트함", image: "그림 · PDF", text: "글", doc: "문서" };
  const guideOpts = () => [["std", guides.std ? guides.std.name : "표준 변주 가이드"], ...guides.mine.map((g) => [String(g.id), g.name])];
  view.innerHTML = `<h1>문제 공장 <span class="sub small">시드 문항을 모아 변주에 맡겨요</span></h1>${bar("seeds")}
    <div id="fxErr"></div>
    <div class="card"><h2 style="margin-top:0">시드 넣기</h2>
      <div class="drop" id="fxDrop"><b>그림 · PDF · 문서를 끌어다 놓으세요</b><span class="sub">또는 눌러서 고르기 · 그림은 하나에 시드 하나, PDF는 문항마다 잘라서, 문서(docx · pptx · hwp · hwpx · txt)는 번호로 나눠서</span>
        <input type="file" id="fxFile" multiple accept="image/*,.pdf,.docx,.pptx,.hwp,.hwpx,.txt,.md" hidden></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="fxFromPrint">프린트함에서 고르기</button><button class="btn ghost" id="fxWrite">글로 적어 넣기</button>
        <span class="sub small">본인이 만들었거나 쓸 권리가 있는 문항만 넣어 주세요. 매쓰플랫 변환 프린트의 문항은 가져오지 않아요.</span></div>
      <div id="fxBusy" class="small" style="margin-top:8px"></div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">시드 <span class="sub small" id="fxN"></span></h2>
        <input class="tin" id="fxQ" placeholder="제목 · 문제 글 · 메모로 찾기" style="max-width:260px"></div>
      <div class="row fxtools"><label class="small"><input type="checkbox" id="fxAll"> 모두 고르기</label><span class="small" id="fxSel"></span>
        <span style="margin-left:auto"></span>
        <select class="tin" id="fxGuide" style="width:auto;min-width:0" title="압축 파일에 같이 넣을 변주 가이드"></select>
        <button class="btn" id="fxExport" title="고른 시드 + 그림 + 변주 가이드를 압축 파일로 — 쓰고 있는 AI에 통째로 맡기세요">압축 내보내기</button>
        <button class="btn ghost" disabled title="곧 열려요 — 강사도구가 바로 변주해 줘요(API)">API 변주 <span class="tag">곧</span></button>
        <button class="btn ghost" disabled title="곧 열려요 — 그림 시드를 애쉬레인이 글 · 수식으로 전사해 드려요">전사 맡기기 <span class="tag">곧</span></button>
        <button class="btn ghost small warn-t" id="fxDel">고른 것 빼기</button></div>
      <div class="fxseeds" id="fxList"></div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">변주 가이드 <span class="sub small">압축 파일에 guide.md 로 들어가요</span></h2>
      <button class="btn ghost small" id="fxGNew">새 가이드</button></div><div id="fxGuides" style="margin-top:8px"></div></div>`;
  const drawErr = () => { $("#fxErr").innerHTML = tableErr ? `<div class="card warnbox">${esc(tableErr)}</div>` : ""; };
  const drawSel = () => {
    $("#fxSel").textContent = sel.size ? `${sel.size}개 골랐어요` : "";
    $("#fxAll").checked = list.length > 0 && list.every((s) => sel.has(s.id));
    $("#fxExport").disabled = !sel.size; $("#fxDel").disabled = !sel.size;
  };
  const drawList = () => {
    $("#fxN").textContent = `${list.length}개`;
    $("#fxList").innerHTML = list.length ? list.map((s) => `<div class="fxseed ${sel.has(s.id) ? "on" : ""}" data-id="${s.id}">
        <label class="fxchk"><input type="checkbox" ${sel.has(s.id) ? "checked" : ""}></label>
        <div class="fxthumb">${thumb(s)}</div>
        <div class="fxmeta"><b>${esc(s.title || "제목 없음")}</b><span class="sub small">${KIND[s.kind] || ""}${s.answer ? ` · 정답 ${esc(s.answer.slice(0, 20))}` : ""}</span>
          ${(s.tags || []).length ? `<span class="small">${s.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join(" ")}</span>` : ""}</div></div>`).join("")
      : `<div class="empty">${q ? "찾는 시드가 없어요" : "아직 없어요 — 위에서 시드를 넣어 주세요"}</div>`;
    $$("#fxList .fxseed").forEach((el) => {
      const id = Number(el.dataset.id);
      $("input", el).onchange = (e) => { e.target.checked ? sel.add(id) : sel.delete(id); el.classList.toggle("on", e.target.checked); drawSel(); };
      $(".fxchk", el).onclick = (e) => e.stopPropagation();
      el.onclick = () => editSeed(list.find((s) => s.id === id));
    });
    drawSel();
  };
  const drawGuides = () => {
    const g = guideOpts();
    const cur = $("#fxGuide").value || "std";
    $("#fxGuide").innerHTML = g.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>가이드: ${esc(n)}</option>`).join("");
    $("#fxGuides").innerHTML = `<div class="fxguide"><b>${esc(guides.std ? guides.std.name : "표준 변주 가이드")}</b> <span class="tag">기본</span><span class="sub small">정확성 · 저작권 · 개인정보만 담은 짧은 가이드 — 고칠 수 없어요, 복사해서 내 가이드로 고쳐 쓰세요</span>
        <button class="btn ghost small" data-gv="std">보기</button><button class="btn ghost small" data-gc="std">복사해서 새로</button></div>
      ${guides.mine.map((x) => `<div class="fxguide"><b>${esc(x.name)}</b><span class="sub small">${esc(String(x.updated_at || "").slice(0, 10))}</span>
        <button class="btn ghost small" data-ge="${x.id}">고치기</button><button class="btn ghost small" data-gc="${x.id}">복사</button><button class="btn ghost small warn-t" data-gd="${x.id}">지우기</button></div>`).join("")}`;
    const byId = (v) => (v === "std" ? guides.std : guides.mine.find((x) => String(x.id) === String(v)));
    $$("[data-gv]").forEach((b) => (b.onclick = () => modal(`<h2>${esc(guides.std.name)}</h2><pre class="fxpre">${esc(guides.std.body)}</pre>`)));
    $$("[data-gc]").forEach((b) => (b.onclick = () => { const g0 = byId(b.dataset.gc); editGuide({ name: `${g0.name} (내 판)`, body: g0.body }); }));
    $$("[data-ge]").forEach((b) => (b.onclick = () => editGuide(byId(b.dataset.ge))));
    $$("[data-gd]").forEach((b) => (b.onclick = async () => {
      const g0 = byId(b.dataset.gd);
      if (!(await modal(`<h2>「${esc(g0.name)}」 가이드를 지울까요?</h2><p class="small">되돌릴 수 없어요.</p>`, [{ label: "그만두기", value: null, cls: "ghost" }, { label: "지우기", value: 1, cls: "warn" }]))) return;
      try { await api("factory/guides", { id: g0.id, delete: true }); await load(); drawGuides(); toast("지웠어요"); } catch (e) { toast(e.message); }
    }));
  };
  async function editGuide(g) {
    let name = g.name || "", body = g.body || "";
    const v = await modal(`<h2>${g.id ? "가이드 고치기" : "새 변주 가이드"}</h2>
      <label class="small"><b>이름</b><input class="tin" id="gN" maxlength="80" value="${esc(name)}" style="width:100%;margin-top:4px"></label>
      <label class="small"><b>본문</b> <span class="sub">압축 파일에 guide.md 로 들어가요 — 영업 비밀이 될 노하우는 넣지 않는 것을 권해요</span><textarea class="tin" id="gB" style="width:100%;min-height:320px;margin-top:4px">${esc(body)}</textarea></label>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "저장", value: 1 }], { cls: "wide", onOpen: (box) => { $("#gN", box).oninput = (e) => (name = e.target.value); $("#gB", box).oninput = (e) => (body = e.target.value); } });
    if (!v) return;
    try { const r = await api("factory/guides", { id: g.id || null, name, body }); await load(); drawGuides(); $("#fxGuide").value = String(r.id); toast("가이드를 저장했어요"); } catch (e) { toast(e.message); }
  }
  async function editSeed(s) {
    if (!s) return;
    const st = { title: s.title, body: s.body, answer: s.answer, note: s.note, tags: (s.tags || []).join(", ") };
    const pics = (s.files || []).filter((f) => f.role === "q").map((f) => `<img src="${fileUrl(f.path)}" alt="" style="max-width:100%;border:1px solid var(--line);border-radius:8px">`).join("");
    const src = s.source || {};
    const v = await modal(`<h2>시드 #${s.id}</h2>${pics}
      <div class="col" style="gap:6px;margin-top:8px">
      <label class="small"><b>제목</b><input class="tin" data-k="title" value="${esc(st.title)}" style="width:100%"></label>
      <label class="small"><b>문제 글</b> <span class="sub">그림만 있으면 비워 둬도 돼요(전사하면 여기에)</span><textarea class="tin" data-k="body" style="width:100%;min-height:110px">${esc(st.body)}</textarea></label>
      <label class="small"><b>정답</b><input class="tin" data-k="answer" value="${esc(st.answer)}" style="width:100%"></label>
      <label class="small"><b>메모</b><input class="tin" data-k="note" value="${esc(st.note)}" style="width:100%"></label>
      <label class="small"><b>태그</b> <span class="sub">쉼표로</span><input class="tin" data-k="tags" value="${esc(st.tags)}" style="width:100%"></label></div>
      <p class="sub small">출처: ${src.print ? `프린트 ${esc(src.title || src.print)} ${esc(src.label || "")}번` : src.file ? `${esc(src.file)}${src.no ? ` ${esc(src.no)}번` : src.label ? ` ${esc(src.label)}번` : ""}` : "직접 적음"}</p>`,
      [{ label: "빼기", value: "del", cls: "ghost warn-t" }, { label: "그만두기", value: null, cls: "ghost" }, { label: "저장", value: "save" }],
      { cls: "wide", onOpen: (box) => $$("[data-k]", box).forEach((i) => (i.oninput = () => (st[i.dataset.k] = i.value))) });
    try {
      if (v === "save") { Object.assign(s, await api(`factory/seeds/${s.id}`, st)); drawList(); toast("저장했어요"); }
      if (v === "del") { await api(`factory/seeds/${s.id}`, { delete: true }); list = list.filter((x) => x !== s); sel.delete(s.id); drawList(); toast("뺐어요"); }
    } catch (e) { toast(e.message); }
  }
  const busy = (t) => ($("#fxBusy").innerHTML = t ? `<span class="busy"></span>${esc(t)}` : "");
  const added = async (made) => { await load(); drawList(); if (made && made.length) toast(`시드 ${made.length}개를 넣었어요`); };
  async function addFiles(files) {
    for (const f of files) {
      busy(`${f.name} 읽는 중…`);
      try {
        const u = await upload(f);
        const r = await api("factory/seeds", { upload: u.id });
        if (r.preview) { const pick = await pickParts(r.preview); if (pick && pick.length) { const r2 = await api("factory/seeds", { upload: u.id, pick }); await added(r2.made); } }
        else await added(r.made);
      } catch (e) { toast(`${f.name}: ${e.message}`, 5000); }
    }
    busy("");
  }
  // 문서에서 나눈 덩이 고르기
  async function pickParts(pv) {
    const on = new Set(pv.parts.map((_, i) => i));
    const v = await modal(`<h2>${esc(pv.file)} <span class="sub small">${pv.parts.length}덩이로 나눴어요 — 넣을 것만 고르세요</span></h2>
      <div class="fxparts">${pv.parts.map((p, i) => `<label class="fxpart"><input type="checkbox" data-i="${i}" checked><b>${esc(p.no)}</b><span>${esc(p.body.slice(0, 300))}</span></label>`).join("")}</div>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "고른 것 넣기", value: 1 }], { cls: "wide", onOpen: (box) => $$("[data-i]", box).forEach((c) => (c.onchange = () => (c.checked ? on.add(+c.dataset.i) : on.delete(+c.dataset.i)))) });
    return v ? [...on].sort((a, b) => a - b) : null;
  }
  // 프린트함에서 — 등록 프린트 → 문항 고르기
  async function fromPrint() {
    let prints = [], items = null, code = "", qq = "";
    const on = new Set();
    const v = await modal(`<h2>프린트함에서 시드 고르기 <span class="sub small">등록한 프린트만(매쓰플랫 변환 · 오답 모음 빼고)</span></h2>
      <input class="tin" id="pkQ" placeholder="제목 · 코드로 찾기" style="width:100%"><div id="pkBody" class="fxpick"></div>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "고른 문항 넣기", value: 1 }],
      { cls: "wide", onOpen: async (box) => {
        const body = $("#pkBody", box);
        const drawPrints = () => {
          body.innerHTML = prints.length ? prints.map((p) => `<button type="button" class="fxprow" data-c="${esc(p.code)}"><b>${esc(p.title)}</b> <span class="sub small">${esc(h.fmtCode(p.code))} · ${p.n_items}문항</span></button>`).join("") : `<div class="empty">없어요</div>`;
          $$("[data-c]", body).forEach((b) => (b.onclick = async () => { code = b.dataset.c; on.clear(); items = await api(`factory/pick/prints/${code}`); drawItems(); }));
        };
        const drawItems = () => {
          body.innerHTML = `<div class="row"><button type="button" class="btn ghost small" id="pkBack">← 프린트 목록</button><b>${esc(items.title)}</b><label class="small" style="margin-left:auto"><input type="checkbox" id="pkAll"> 모두</label></div>
            <div class="fxpitems">${items.items.map((it) => `<label class="fxpitem"><input type="checkbox" data-s="${it.seq}"><b>${esc(it.label || it.seq)}</b>${it.png ? `<img src="${fileUrl(it.png)}" alt="">` : `<span class="sub small">그림 없음</span>`}</label>`).join("")}</div>`;
          $("#pkBack", body).onclick = () => { items = null; drawPrints(); };
          $$("[data-s]", body).forEach((c) => (c.onchange = () => (c.checked ? on.add(+c.dataset.s) : on.delete(+c.dataset.s))));
          $("#pkAll", body).onchange = (e) => $$("[data-s]", body).forEach((c) => { c.checked = e.target.checked; c.onchange(); });
        };
        let t = 0;
        $("#pkQ", box).oninput = (e) => { qq = e.target.value; clearTimeout(t); t = setTimeout(async () => { prints = await api("factory/pick/prints?q=" + encodeURIComponent(qq)); items = null; drawPrints(); }, 250); };
        prints = await api("factory/pick/prints"); drawPrints();
      } });
    if (!v || !code || !on.size) return;
    busy("문항을 시드로 옮기는 중…");
    try { const r = await api("factory/seeds", { print: code, seqs: [...on] }); await added(r.made); } catch (e) { toast(e.message, 5000); }
    busy("");
  }
  async function write() {
    const st = { title: "", body: "", answer: "", tags: "" };
    const v = await modal(`<h2>글로 적어 넣기</h2><div class="col" style="gap:6px">
      <label class="small"><b>제목</b> <span class="sub">비우면 첫 줄</span><input class="tin" data-k="title" style="width:100%"></label>
      <label class="small"><b>문제 글</b> <span class="sub">수식은 그대로(예: x^2+3x=10) 적어도 돼요</span><textarea class="tin" data-k="body" style="width:100%;min-height:140px"></textarea></label>
      <label class="small"><b>정답</b><input class="tin" data-k="answer" style="width:100%"></label>
      <label class="small"><b>태그</b> <span class="sub">쉼표로</span><input class="tin" data-k="tags" style="width:100%"></label></div>`,
      [{ label: "그만두기", value: null, cls: "ghost" }, { label: "넣기", value: 1 }], { cls: "wide", onOpen: (box) => $$("[data-k]", box).forEach((i) => (i.oninput = () => (st[i.dataset.k] = i.value))) });
    if (!v) return;
    try { const r = await api("factory/seeds", st); await added(r.made); } catch (e) { toast(e.message); }
  }
  const drop = $("#fxDrop"), fin = $("#fxFile");
  drop.onclick = () => fin.click();
  fin.onchange = () => { addFiles([...fin.files]); fin.value = ""; };
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => addFiles([...e.dataTransfer.files]));
  $("#fxFromPrint").onclick = fromPrint;
  $("#fxWrite").onclick = write;
  $("#fxGNew").onclick = () => editGuide({ name: "", body: "" });
  let qt = 0;
  $("#fxQ").oninput = (e) => { q = e.target.value.trim(); clearTimeout(qt); qt = setTimeout(async () => { await load(); drawList(); }, 250); };
  $("#fxAll").onchange = (e) => { list.forEach((s) => (e.target.checked ? sel.add(s.id) : sel.delete(s.id))); drawList(); };
  $("#fxDel").onclick = async () => {
    if (!(await modal(`<h2>고른 시드 ${sel.size}개를 뺄까요?</h2><p class="small">시드와 그림이 지워져요. 프린트함의 원래 프린트는 그대로예요.</p>`, [{ label: "그만두기", value: null, cls: "ghost" }, { label: "빼기", value: 1, cls: "warn" }]))) return;
    for (const id of [...sel]) { try { await api(`factory/seeds/${id}`, { delete: true }); sel.delete(id); } catch (e) { toast(e.message); } }
    await load(); drawList(); toast("뺐어요");
  };
  $("#fxExport").onclick = async () => {
    const b = $("#fxExport"); b.disabled = true;
    try {
      const r = await api("factory/export", { ids: [...sel], guide: $("#fxGuide").value || "std" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(r.blob); a.download = r.name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      toast(`${r.name} 을 받았어요 — 쓰고 있는 AI에 통째로 맡기세요`, 4000);
    } catch (e) { toast(e.message, 5000); } finally { b.disabled = !sel.size; }
  };
  drawErr(); drawList(); drawGuides();
}
