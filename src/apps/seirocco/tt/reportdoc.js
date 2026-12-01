// 강사도구 학부모 보고서 — 인쇄용 HTML 문서 짜기(순수 함수: 글 · 숫자 → HTML 글자). 브라우저 「인쇄 → PDF로 저장」으로 내보낸다.
// 쪽: ① 한눈에(학습량 · 오답 분포 · 유형별 출제 비중 ↔ 오답률 · 난이도) ② 집중 학습 + 주요 출제 프린트(수업 방식) ③④ 풀이 발췌 10 ⑤ 선생님 코멘트 · 연구자료
//     ⑥⑦ 자가진단 용지 앞(학생) · 뒤(학부모) — 양면 인쇄 때 한 장이 되도록 앞면을 홀수 쪽에 둔다.
// 「성적표」가 아니다: 수업 중 연습 기록이라는 말을 문서에 늘 적는다.
// 원천(매쓰플랫 · 강사도구 · 교재)은 강사만 고르고 보며, 문서에는 어디서 온 숫자인지 적지 않는다.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c || "");
const md = (d) => (d ? `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : "");
const pct = (v) => (v == null ? "–" : `${v}%`);
const C = { ext: "#94a3b8", prints: "#0f766e", books: "#d97706", wrong: "#e76f51", soft: "#f1f5f9", ink: "#1f2937", mute: "#64748b", line: "#e2e8f0" };
const DIFF_C = { 하: "#99f6e4", 중: "#2dd4bf", 상: "#0f766e", 모름: "#e2e8f0" };
export const REASON_C = { fixed: "#16a34a", still: "#d97706", repeat: "#dc2626", taught: "#2563eb", praise: "#0f766e" };

// ───────────────────────────── 그림(SVG)
export function monthChart(months, w = 330, h = 150) {
  const max = Math.max(1, ...months.map((m) => m.ext + m.prints + m.books));
  const bw = Math.min(38, (w - 30) / months.length - 10), gap = (w - 30 - bw * months.length) / Math.max(1, months.length);
  const H = h - 34;
  let x = 24 + gap / 2, out = "";
  for (const m of months) {
    let y = H + 6;
    const tot = m.ext + m.prints + m.books;
    if (tot) { const bh = (tot / max) * (H - 14); y -= bh; out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${C.prints}" rx="2"/>`; }
    if (tot) out += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 3).toFixed(1)}" font-size="9" text-anchor="middle" fill="${C.ink}">${tot}</text>`;
    out += `<text x="${(x + bw / 2).toFixed(1)}" y="${H + 19}" font-size="10" text-anchor="middle" fill="${C.mute}">${+m.month.slice(5, 7)}월</text>`;
    x += bw + gap;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="달마다 푼 문항 수"><line x1="20" x2="${w}" y1="${H + 6}" y2="${H + 6}" stroke="${C.line}"/>${out}</svg>`;
}
// 가로 막대 한 줄
const hbar = (v, max, color, w = 110) => {
  const bw = max ? Math.max(v ? 2 : 0, (v / max) * w) : 0;
  return `<svg viewBox="0 0 ${w} 10" width="${w}" height="10"><rect x="0" y="0" width="${w}" height="10" fill="${C.soft}" rx="3"/><rect x="0" y="0" width="${bw.toFixed(1)}" height="10" fill="${color}" rx="3"/></svg>`;
};
// 유형마다 난이도 띠
const diffBar = (d, w = 150) => {
  const tot = Object.values(d).reduce((a, b) => a + b, 0) || 1;
  let x = 0, out = "";
  for (const k of ["하", "중", "상", "모름"]) {
    const ww = (d[k] / tot) * w; if (!ww) continue;
    out += `<rect x="${x.toFixed(1)}" y="0" width="${ww.toFixed(1)}" height="10" fill="${DIFF_C[k]}"/>`;
    x += ww;
  }
  return `<svg viewBox="0 0 ${w} 10" width="${w}" height="10">${out}</svg>`;
};

// ───────────────────────────── 쪽마다
const head = (d, small = false) => `<div class="hd"><div><div class="ttl${small ? " s" : ""}">${esc(d.title)}</div>
  <div class="sub">${esc(d.student.name)}${d.student.grade ? ` · ${esc(d.student.grade)}` : ""} · ${md(d.period.start)} ~ ${md(d.period.end)}</div></div>
  <div class="code">${esc(fmtCode(d.code))}</div></div>`;
const foot = (n) => `<div class="ft"><span>수업 중 연습 기록으로 만든 보고서예요 · 성적표가 아닙니다</span><span>@ashrain.out · ${n}</span></div>`;

function typeTable(s) {
  const T = s.types.slice(0, 9);
  const nTot = s.types.reduce((a, t) => a + t.n, 0) || 1;
  const shareMax = Math.max(1, ...T.map((t) => t.n / nTot)), rateMax = 100;
  // 난이도를 아는 문항이 40% 넘을 때만 난이도 칸을 보인다
  const known = s.types.reduce((a, t) => a + t.n - (t.diff?.모름 || 0), 0);
  const showDiff = known / nTot >= 0.4;
  return `<div class="box"><h3>단원 · 유형별 출제 비중과 오답률</h3>
    <table class="cmp"><tr><th>단원 · 유형</th><th>낸 비중</th><th></th><th>처음 풀 때 오답률</th><th></th>${showDiff ? "<th>난이도(하 · 중 · 상)</th>" : ""}</tr>
    ${T.map((t) => `<tr><td class="nm">${esc(t.name)}</td><td>${hbar(t.n / nTot, shareMax, C.prints, 90)}</td><td class="nv">${Math.round((100 * t.n) / nTot)}%<small> ${t.n}</small></td>
      <td>${hbar(t.rate, rateMax, C.wrong, 90)}</td><td class="nv">${t.rate}%</td>${showDiff ? `<td>${diffBar(t.diff, 120)}</td>` : ""}</tr>`).join("")}</table>
    ${showDiff ? `<div class="lg">${Object.keys(DIFF_C).map((k) => `<span><i style="background:${DIFF_C[k]}"></i>${k}</span>`).join("")}</div>` : ""}
    <p class="note">많이 낸 단원인데 오답률이 높으면 아직 다지는 중, 많이 냈는데 오답률이 낮으면 익숙해진 단원이에요.${showDiff ? " 난이도는 문항마다 다른 학생들이 맞힌 비율로 나눴어요." : ""}</p></div>`;
}

function pageOverview(d, n) {
  const s = d.summary, v = s.vol, r = s.rates;
  const kpi = (big, lab, sub = "") => `<div class="kpi"><b>${big}</b><span>${lab}</span>${sub ? `<i>${sub}</i>` : ""}</div>`;
  const wrongTypes = s.types.filter((t) => t.wrong).sort((a, b) => b.wrong - a.wrong);
  const wTot = wrongTypes.reduce((a, t) => a + t.wrong, 0);
  const top = wrongTypes.slice(0, 6), rest = wrongTypes.slice(6).reduce((a, t) => a + t.wrong, 0);
  const wMax = Math.max(1, ...top.map((t) => t.wrong), rest);
  return `<section class="page">${head(d)}
  <div class="kpis">
    ${kpi(v.total.toLocaleString("ko-KR"), "이번 기간 푼 문항", (s.sheets?.n ? `프린트 · 테스트 ${s.sheets.n}장 포함` : ""))}
    ${kpi(pct(r.all ?? r.first), "처음 풀 때 맞힌 비율", "채점한 문항 전체")}
    ${kpi(pct(r.fixed), "틀린 뒤 다시 풀어 고친 비율", r.wrong1 ? `틀린 ${r.wrong1}문항 중 ${r.fixedN}문항` : "")}
    ${kpi(r.taught || 0, "선생님과 함께 푼 문항", "방법을 함께 익힌 문제")}
  </div>
  <div class="two">
    <div class="box"><h3>달마다 푼 문항</h3>${monthChart(d.months)}
      <p class="note">숙제를 늦게 채점해도 푼 달에 들어가도록 맞췄어요.</p></div>
    <div class="box"><h3>오답이 어디에 모였나</h3>
      ${top.length ? `<table class="bars">${top.map((t) => `<tr><td class="nm">${esc(t.name)}</td><td>${hbar(t.wrong, wMax, C.wrong)}</td><td class="nv">${t.wrong}</td></tr>`).join("")}
        ${rest ? `<tr><td class="nm">그 밖</td><td>${hbar(rest, wMax, "#fbbf9f")}</td><td class="nv">${rest}</td></tr>` : ""}</table>
        <p class="note">처음 풀 때 틀린 문항 ${wTot}개가 어느 유형에 있었는지예요. 많이 낸 유형일수록 오답 수도 많아질 수 있어요 — 아래 출제 비중과 함께 보세요.</p>`
        : `<p class="note">이번 기간 오답 기록이 없어요.</p>`}</div>
  </div>
  ${typeTable(s)}
  ${foot(n)}</section>`;
}

// 최근 6개월 테스트 — 달마다 대표 테스트(그달 첫 테스트) 점수를 백분율로 잇고, 아래에 이름 · 점수 · 석차(숨김이 아니면)
export function testChart(trend, hideRank = false, w = 640, h = 150) {
  const pts = trend.map((m, i) => ({ i, m, it: m.items[0] || null }));
  const X = (i) => 30 + (i + 0.5) * ((w - 40) / trend.length), Y = (p) => 18 + (1 - p / 100) * (h - 48);
  let g = "";
  for (const p of [0, 50, 100]) g += `<line x1="26" x2="${w - 6}" y1="${Y(p)}" y2="${Y(p)}" stroke="${C.line}" ${p === 50 ? 'stroke-dasharray="3 3"' : ""}/><text x="22" y="${Y(p) + 3}" font-size="8" text-anchor="end" fill="${C.mute}">${p}</text>`;
  const ok = pts.filter((p) => p.it && p.it.pct != null);
  if (ok.length > 1) g += `<polyline points="${ok.map((p) => `${X(p.i).toFixed(1)},${Y(p.it.pct).toFixed(1)}`).join(" ")}" fill="none" stroke="${C.prints}" stroke-width="2"/>`;
  for (const p of pts) {
    const x = X(p.i);
    g += `<text x="${x}" y="${h - 14}" font-size="9.5" text-anchor="middle" fill="${C.ink}">${+p.m.month.slice(5, 7)}월</text>`;
    if (!p.it) { g += `<text x="${x}" y="${h - 3}" font-size="7.5" text-anchor="middle" fill="${C.mute}">테스트 없음</text>`; continue; }
    if (p.it.absent) { g += `<text x="${x}" y="${Y(50)}" font-size="8.5" text-anchor="middle" fill="${C.mute}">결시</text>`; continue; }
    if (p.it.pct == null) continue;
    g += `<circle cx="${x}" cy="${Y(p.it.pct)}" r="3.6" fill="#fff" stroke="${C.prints}" stroke-width="2"/>`;
    g += `<text x="${x}" y="${Y(p.it.pct) - 7}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${C.ink}">${p.it.score}${p.it.max !== 100 ? `/${p.it.max}` : "점"}</text>`;
    const r = !hideRank && !p.it.hideRank && p.it.rank ? `${p.it.rank}/${p.it.total}등` : "";
    if (r) g += `<text x="${x}" y="${h - 3}" font-size="8" text-anchor="middle" fill="${C.mute}">${r}</text>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="최근 6개월 테스트 점수">${g}</svg>`;
}
function testBox(d) {
  const tr = d.tests;
  if (!tr || !tr.some((m) => m.items.length)) return "";
  const names = tr.flatMap((m) => m.items.map((it) => ({ m: m.month, it })));
  return `<div class="box"><h3>최근 6개월 테스트</h3>${testChart(tr, d.hideRank)}
    <p class="note">${names.map(({ m, it }) => (it.name.includes(`${+m.slice(5, 7)}월`) ? esc(it.name) : `${+m.slice(5, 7)}월 ${esc(it.name)}`)).join(" · ")}. 점수 높이는 만점에 대한 비율로 맞췄어요.</p></div>`;
}

// 수업 흐름: 풀기 → 채점 · 다시 풀기 → 고침 → 오답 모아 다시 내기
function flowBox(s) {
  const sh = s.sheets || { n: 0, wrong: 0, retried: 0 }, r = s.rates;
  const step = (n, big, lab) => `<div class="st"><span class="sn">${n}</span><b>${big}</b><span>${lab}</span></div>`;
  return `<div class="box"><h3>이번 기간 수업 흐름</h3><div class="flow">
    ${step(1, `${sh.n}장`, "프린트를 풀었어요")}<i>→</i>
    ${step(2, `${r.wrong1}문항`, "처음에 틀려 다시 풀었어요")}<i>→</i>
    ${step(3, `${r.fixedN}문항`, "다시 풀어 스스로 고쳤어요")}<i>→</i>
    ${step(4, `${sh.wrong}장`, "남은 문제는 오답 프린트로")}</div>
    <p class="note">틀린 문제는 바로 답을 알려 주지 않고 다음 시간에 다시 풀게 해요. 선생님과 함께 푼 ${r.taught || 0}문항은 방법을 익힌 뒤 다음 프린트에 다시 섞어 냅니다.</p></div>`;
}
function pageClass(d, n) {
  const s = d.summary;
  const mp = d.mainPrints || [];
  return `<section class="page${testBox(d) ? " tight" : ""}">${head(d, true)}
  ${testBox(d)}
  <div class="box"><h3>집중 학습</h3><div class="focus">
    ${s.focus.length ? s.focus.map((f) => `<div class="fc"><b>${esc(f.name)}</b><span>${f.n}문항 연습</span>
      <div class="arrow"><em>${pct(f.first)}</em><small>처음</small>${f.final != null ? `<span>→</span><em class="up">${pct(f.final)}</em><small>마지막</small>` : ""}</div></div>`).join("")
      : `<p class="note">고른 기록이 없어요.</p>`}</div>
    <p class="note">이번 기간 가장 많이 낸 두 유형이에요. 「처음」은 처음 풀 때 맞힌 비율, 「마지막」은 다시 풀기까지 마친 뒤 맞힌 비율이에요.</p></div>
  ${flowBox(s)}
  <div class="box"><h3>주요 출제 프린트 — 이렇게 수업했어요</h3>
    <div class="mps">${mp.length ? mp.map((p) => `<div class="mp">${p.thumb ? `<img src="${p.thumb}" alt="">` : `<div class="noth">${esc(p.kind === "wrong" ? "오답 프린트" : "프린트")}</div>`}
      <b>${esc(p.title)}</b><span>${p.n}문항${p.day ? ` · ${md(p.day)}` : ""}</span>
      <span>처음 ${pct(p.first)}${p.final != null && p.final !== p.first ? ` → 마지막 ${pct(p.final)}` : ""}</span></div>`).join("") : `<p class="note">고른 프린트 채점이 없어요.</p>`}</div>
    <p class="note">${esc(d.method || "새 단원 문제와 지난 오답을 섞어 내고, 틀린 문제는 다음 시간에 다시 풀게 해요. 다시 틀리면 따로 모아 오답 프린트로 냅니다.")}</p></div>
  ${foot(n)}</section>`;
}

function pageExcerpts(d, list, from, n) {
  return `<section class="page">${head(d, true)}
  ${from === 0 ? `<p class="lead">아이가 직접 쓴 풀이에서 골라 왔어요. 맞힌 답보다 <b>어떻게 생각했는지</b>를 봐 주세요.</p>` : ""}
  <div class="exs">${list.map((e, i) => `<figure class="ex">
    <figcaption><span class="no">${from + i + 1}</span><span class="rs" style="background:${REASON_C[e.reason] || C.mute}">${esc(e.reason_ko || "")}</span>
      <span class="src">${esc(e.title)} ${esc(e.label)}번</span></figcaption>
    <div class="im"><img src="${e.img}" alt=""></div>
    <p>${esc(e.cap)}</p></figure>`).join("")}</div>
  ${foot(n)}</section>`;
}

function pageComment(d, n) {
  const R = d.research || [];
  return `<section class="page">${head(d, true)}
  <div class="box cm"><h3>선생님 코멘트</h3><div class="ctext">${esc(d.comment || "").replace(/\n/g, "<br>") || "<span class='note'>(코멘트 없음)</span>"}</div></div>
  ${R.length ? `<div class="box"><h3>함께 읽어 볼 연구</h3>${R.map((r) => `<div class="rs1"><b>${esc(r.title)}</b><p>${esc(r.gist)}</p><p class="ap">수업에서는 — ${esc(r.apply)}</p>
    <p class="ct">${esc(r.cite)}${r.doi ? ` https://doi.org/${esc(r.doi)}` : ""}</p></div>`).join("")}
    <p class="note">연구 결과는 평균의 이야기라 모든 아이에게 똑같이 들어맞지는 않아요. 요약은 선생님이 우리말로 줄인 것이에요.</p></div>` : ""}
  ${foot(n)}</section>`;
}

// 자가진단 용지 — 앞뒤 1장. 앞: 학생 간단 설문(극히 일부만 점검) · 뒤: 학부모 교육관 설문 + 상담 가능 시간. 학원에 다시 낸다.
const box = (t) => `<span class="cb"><i></i>${esc(t)}</span>`;
const q = (no, text, opts, wide = false) => `<div class="sq"><p>${no ? `<b>${no}.</b> ` : ""}${esc(text)}</p><div class="ops${wide ? " w" : ""}">${opts.map(box).join("")}</div></div>`;
function pageSelfStudent(d, n) {
  return `<section class="page sc">${head(d, true)}
  <h2>이번 달 돌아보기 · 학생용 <small>앞면</small></h2>
  <p class="lead">정답은 없어요. 내 모습에 가장 가까운 것 하나에 ✓ 해 주세요.</p>
  <div class="box">
    ${q(1, "이번 달 수학 공부는 어땠나요?", ["재미있었다", "보통이었다", "힘들었다"])}
    ${q(2, "모르는 문제가 나오면 나는 먼저…", ["혼자 더 생각해 본다", "선생님께 바로 묻는다", "넘어가고 나중에 본다"])}
    ${q(3, "틀린 문제를 다시 풀 때 나는…", ["왜 틀렸는지 먼저 찾는다", "처음부터 다시 푼다", "답을 보고 고친다"])}
    ${q(4, "숙제는 어떻게 했나요?", ["나눠서 했다", "하루에 몰아서 했다", "다 못 했다"])}
  </div>
  <div class="box"><h3>어떤 질문이 더 좋을까?</h3>
    <p>문제를 풀다 막혔어요. 선생님께 한 가지만 물어볼 수 있다면 어떤 질문을 할까요? 하나에 ✓ 해 주세요.</p>
    <div class="ops col">${["답이 뭐예요?", "이 공식 쓰면 돼요?", "여기까지 이렇게 했는데, 다음에 무엇을 구해야 할지 모르겠어요."].map(box).join("")}</div></div>
  <div class="box"><h3>한 줄 쓰기</h3>
    <p class="mini">이번 달 가장 자신 있어진 것</p><div class="line"></div>
    <p class="mini">아직 어려운 것 · 선생님께 하고 싶은 말</p><div class="line"></div><div class="line"></div></div>
  ${foot(n)}</section>`;
}
function pageSelfParent(d, n) {
  const sv = d.survey || {};
  return `<section class="page sc">${head(d, true)}
  <h2>학부모님께 여쭙니다 <small>뒷면</small></h2>
  <p class="lead">수업 방향을 맞추는 데 씁니다. 가까운 것에 ✓ 해 주시고, 이 장을 다음 수업 때 학원에 보내 주세요.</p>
  <div class="box">
    ${q(1, "수학 공부에서 더 중요하게 보시는 것은?", ["빠른 진도", "깊은 이해", "둘 다 비슷하게"])}
    ${q(2, "아이가 문제를 틀렸을 때 바라시는 방식은?", ["바로 풀이를 알려 주기", "스스로 다시 생각해 보게 하기"])}
    ${q(3, "선행과 현행 심화 중에서는?", ["선행 위주", "현행 심화 위주", "아이에게 맞게"])}
    ${q(4, "숙제 양은?", ["지금보다 많이", "지금 정도", "지금보다 적게"])}
    ${q(5, "보고서에서 더 보고 싶은 것은?", ["점수 · 결과", "풀이 과정 · 공부 태도", "둘 다"])}
  </div>
  ${sv.counsel === false ? "" : `<div class="box"><h3>상담</h3>
    ${q("", "상담을 원하시나요?", ["원해요", "지금은 괜찮아요"])}
    ${q("", "가능한 요일", ["월~금", "토요일", "일요일"])}
    ${q("", "가능한 시간대", ["오전", "오후(12~18시)", "저녁(18시 이후)"])}
    ${q("", "편한 방법", ["전화", "학원 방문", "문자"])}
    <p class="mini">따로 편한 날짜 · 시간이 있으면 적어 주세요.</p><div class="line"></div></div>`}
  <div class="box"><h3>선생님께 하고 싶은 말</h3><div class="line"></div><div class="line"></div><div class="line"></div></div>
  <p class="ret">오른쪽 위 코드 <b>${esc(fmtCode(d.code))}</b>로 이번 보고서와 묶어 둡니다.</p>
  ${foot(n)}</section>`;
}
const blankPage = (d, n) => `<section class="page">${head(d, true)}<div class="blank">메모 — 다음 장(자가진단 용지)이 앞뒤 한 장이 되도록 비워 둔 쪽이에요.</div>${foot(n)}</section>`;

// d = {title, code, student:{name, grade}, period:{start, end}, summary, months, mainPrints, excerpts:[{img, title, label, reason, reason_ko, cap}],
//      comment, research:[…], selfcheck, method, tests(최근 6개월, testcore.studentTrend), hideRank}
export function reportPages(d) {
  const pages = [];
  const add = (fn) => pages.push(fn(pages.length + 1));
  add((n) => pageOverview(d, n));
  add((n) => pageClass(d, n));
  const ex = d.excerpts || [];
  for (let i = 0; i < ex.length; i += 6) { const j = i; add((n) => pageExcerpts(d, ex.slice(j, j + 6), j, n)); }
  if ((d.comment || "").trim() || (d.research || []).length) add((n) => pageComment(d, n));
  if (d.selfcheck) {
    if (pages.length % 2 === 1) add((n) => blankPage(d, n));          // 학생용이 홀수 쪽(앞면)에 오게
    add((n) => pageSelfStudent(d, n));
    add((n) => pageSelfParent(d, n));
  }
  return pages;
}

export function reportHtml(d) {
  const pages = reportPages(d);
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(d.student.name)} ${esc(d.title)}</title>
<style>${CSS}</style></head><body>
<div class="bar noprint"><b>${esc(d.student.name)} · ${esc(d.title)}</b> <span>${pages.length}쪽${d.selfcheck ? " · 양면으로 찍으면 자가진단 용지가 한 장(앞 학생용 · 뒤 학부모용)" : ""}</span><button onclick="print()">인쇄 · PDF로 저장</button></div>
${pages.join("\n")}</body></html>`;
}

const CSS = `
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;background:#e5e7eb;font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:${C.ink};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{position:sticky;top:0;z-index:2;display:flex;gap:12px;align-items:center;padding:10px 16px;background:#0f172a;color:#fff;font-size:14px}
.bar span{opacity:.75}.bar button{margin-left:auto;padding:7px 14px;border:0;border-radius:8px;background:#14b8a6;color:#fff;font-weight:700;cursor:pointer}
.page{position:relative;width:210mm;height:297mm;margin:10mm auto;padding:13mm 13mm 16mm;background:#fff;overflow:hidden;page-break-after:always;break-after:page;font-size:9.6pt;line-height:1.45}
@media print{body{background:#fff}.noprint{display:none}.page{margin:0;box-shadow:none}}
.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${C.ink};padding-bottom:6px;margin-bottom:10px}
.ttl{font-size:17pt;font-weight:800;letter-spacing:-.02em}.ttl.s{font-size:12pt}
.sub{color:${C.mute};font-size:9pt;margin-top:2px}
.code{font-family:ui-monospace,Menlo,monospace;font-weight:700;font-size:10pt;border:1.5px solid ${C.ink};border-radius:6px;padding:2px 7px}
.ft{position:absolute;left:13mm;right:13mm;bottom:8mm;display:flex;justify-content:space-between;font-size:7.5pt;color:${C.mute};border-top:1px solid ${C.line};padding-top:4px}
h2{font-size:14pt;margin:4px 0 6px}h2 small{font-size:9pt;color:${C.mute};font-weight:600;margin-left:6px}
h3{font-size:10.5pt;margin:0 0 6px}
.box{border:1px solid ${C.line};border-radius:10px;padding:9px 11px;margin-bottom:9px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9px}.two .box{margin-bottom:9px}
.note{color:${C.mute};font-size:8pt;margin:5px 0 0}
.lead{margin:0 0 8px;font-size:10pt}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
.kpi{background:${C.soft};border-radius:10px;padding:9px 10px;display:flex;flex-direction:column}
.kpi b{font-size:19pt;font-weight:800;color:#0f766e;line-height:1.1}.kpi span{font-size:8.5pt;font-weight:700;margin-top:3px}.kpi i{font-style:normal;font-size:7.5pt;color:${C.mute};margin-top:2px}
.lg{display:flex;gap:10px;font-size:7.5pt;color:${C.mute};margin-top:3px}.lg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:3px;vertical-align:-1px}
table{border-collapse:collapse}
.bars{width:100%}.bars td{padding:2px 3px;font-size:8.5pt}.bars .nm{max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nv{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.flow{display:flex;align-items:center;gap:6px}.flow i{font-style:normal;color:${C.mute};font-size:14pt}
.st{flex:1;background:${C.soft};border-radius:9px;padding:8px 10px;display:flex;flex-direction:column}.st .sn{font-size:7.5pt;font-weight:800;color:#0f766e}.st b{font-size:15pt;font-weight:800}.st span:last-child{font-size:8pt;color:${C.mute}}
.focus{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.fc{background:${C.soft};border-radius:9px;padding:8px 10px}.fc b{display:block;font-size:10pt}.fc>span{font-size:8pt;color:${C.mute}}
.arrow{display:flex;align-items:baseline;gap:5px;margin-top:4px}.arrow em{font-style:normal;font-size:15pt;font-weight:800}.arrow em.up{color:#16a34a}.arrow small{font-size:7.5pt;color:${C.mute}}
.cmp{width:100%}.cmp th{font-size:7.5pt;color:${C.mute};text-align:left;font-weight:600;padding:0 3px 3px}.cmp td{padding:3px;font-size:8.5pt;border-top:1px solid ${C.soft}}
.cmp .nm{max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cmp small{color:${C.mute};font-size:7pt}
.mps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.mp{display:flex;flex-direction:column;gap:2px;font-size:8pt}.mp img,.mp .noth{width:100%;height:64mm;object-fit:cover;object-position:top;border:1px solid ${C.line};border-radius:6px;background:${C.soft}}
.tight .mp img,.tight .mp .noth{height:50mm}
.mp .noth{display:flex;align-items:center;justify-content:center;color:${C.mute}}.mp b{font-size:8.5pt;line-height:1.3}.mp span{color:${C.mute}}
.exs{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:79mm;gap:7px}
.ex{margin:0;border:1px solid ${C.line};border-radius:9px;padding:6px 8px;display:flex;flex-direction:column;overflow:hidden}
.ex figcaption{display:flex;gap:5px;align-items:center;font-size:8pt}.ex .no{font-weight:800}.ex .rs{color:#fff;border-radius:999px;padding:0 7px;font-size:7.5pt;font-weight:700}.ex .src{color:${C.mute};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .im{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;margin:4px 0;background:#fafafa;border-radius:5px}
.ex img{max-width:100%;max-height:100%;object-fit:contain}
.ex p{margin:0;font-size:8.3pt;line-height:1.35}
.cm .ctext{font-size:10pt;line-height:1.7;white-space:normal}
.rs1{border-top:1px solid ${C.soft};padding:6px 0}.rs1:first-of-type{border-top:0}.rs1 b{font-size:9.5pt}.rs1 p{margin:2px 0}.rs1 .ap{color:#0f766e}.rs1 .ct{font-size:7.5pt;color:${C.mute}}
.blank{height:230mm;border:1px dashed ${C.line};border-radius:10px;margin-top:6mm;padding:8px;color:${C.mute}}
.scale{width:100%;margin-bottom:9px}.scale th{font-size:7.5pt;color:${C.mute};font-weight:600;padding:3px;width:15%}.scale th:first-child{width:auto}
.scale td{border-top:1px solid ${C.line};padding:10px 4px;font-size:10pt}.scale .ck{text-align:center}.scale .ck i{display:inline-block;width:12px;height:12px;border:1.5px solid ${C.ink};border-radius:3px}
.qq{margin:4px 0 6px 18px;padding:0}.qq li{margin:4px 0}
.mini{font-size:8pt;color:${C.mute};margin:6px 0 2px}
.line{border-bottom:1px solid #94a3b8;height:11mm}
.sq{padding:5px 0;border-top:1px solid ${C.soft}}.sq:first-child{border-top:0}.sq p{margin:0 0 4px;font-size:10pt}
.ops{display:flex;flex-wrap:wrap;gap:6px 18px}.ops.col{flex-direction:column;gap:7px;margin-top:4px}
.cb{display:inline-flex;align-items:center;gap:6px;font-size:10pt}.cb i{display:inline-block;width:12px;height:12px;border:1.5px solid ${C.ink};border-radius:3px}
.opts{display:flex;flex-wrap:wrap;gap:16px;margin:4px 0}
.ret{font-size:9pt;margin-top:8px}
`;
