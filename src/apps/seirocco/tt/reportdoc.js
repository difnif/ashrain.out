// 강사도구 학부모 보고서 — 인쇄용 HTML 문서 짜기(순수 함수: 글 · 숫자 → HTML 글자). 브라우저 「인쇄 → PDF로 저장」으로 내보낸다.
// 쪽: ① 한눈에(학습량 · 오답 분포 · 유형별 출제 비중 ↔ 오답률 · 난이도) ② 집중 학습 + 주요 출제 프린트(수업 방식) ③④ 풀이 발췌 10 ⑤ 선생님 코멘트 · 연구자료
//     ⑥⑦ 자가진단 용지 앞(학생) · 뒤(학부모) — 양면 인쇄 때 한 장이 되도록 앞면을 홀수 쪽에 둔다.
// 「성적표」가 아니다: 수업 중 연습 기록이라는 말을 문서에 늘 적는다.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c || "");
const md = (d) => (d ? `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : "");
const pct = (v) => (v == null ? "–" : `${v}%`);
const C = { ext: "#94a3b8", prints: "#0f766e", books: "#d97706", wrong: "#e76f51", soft: "#f1f5f9", ink: "#1f2937", mute: "#64748b", line: "#e2e8f0" };
const DIFF_C = { 하: "#99f6e4", 중: "#2dd4bf", 상: "#0f766e", 모름: "#e2e8f0" };
const SRC_KO = { ext: "매쓰플랫", prints: "프린트", books: "교재" };
export const REASON_C = { fixed: "#16a34a", still: "#d97706", repeat: "#dc2626", taught: "#2563eb", praise: "#0f766e" };

// ───────────────────────────── 그림(SVG)
export function monthChart(months, w = 330, h = 150) {
  const max = Math.max(1, ...months.map((m) => m.ext + m.prints + m.books));
  const bw = Math.min(38, (w - 30) / months.length - 10), gap = (w - 30 - bw * months.length) / Math.max(1, months.length);
  const H = h - 34;
  let x = 24 + gap / 2, out = "";
  for (const m of months) {
    let y = H + 6;
    for (const k of ["ext", "books", "prints"]) {
      const v = m[k]; if (!v) continue;
      const bh = (v / max) * (H - 14);
      y -= bh;
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${C[k]}" rx="2"/>`;
    }
    const tot = m.ext + m.prints + m.books;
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
  return `<div class="box"><h3>유형별 출제 비중 · 오답률 나란히</h3>
    <table class="cmp"><tr><th>유형</th><th>낸 비중</th><th></th><th>처음 풀 때 오답률</th><th></th><th>난이도(하 · 중 · 상)</th></tr>
    ${T.map((t) => `<tr><td class="nm">${esc(t.name)}</td><td>${hbar(t.n / nTot, shareMax, C.prints, 90)}</td><td class="nv">${Math.round((100 * t.n) / nTot)}%<small> ${t.n}</small></td>
      <td>${hbar(t.rate, rateMax, C.wrong, 90)}</td><td class="nv">${t.rate}%</td><td>${diffBar(t.diff, 120)}</td></tr>`).join("")}</table>
    <div class="lg">${Object.keys(DIFF_C).map((k) => `<span><i style="background:${DIFF_C[k]}"></i>${k}</span>`).join("")}</div>
    <p class="note">많이 낸 유형인데 오답률이 높으면 아직 다지는 중, 많이 냈는데 오답률이 낮으면 익숙해진 유형이에요. 난이도는 매쓰플랫 문항 정답률(전체 학생)과 보고서 평균 난이도로 나눴고, 알 수 없는 문항은 「모름」이에요.</p></div>`;
}

function pageOverview(d, n) {
  const s = d.summary, v = s.vol, r = s.rates;
  const kpi = (big, lab, sub = "") => `<div class="kpi"><b>${big}</b><span>${lab}</span>${sub ? `<i>${sub}</i>` : ""}</div>`;
  const wrongTypes = s.types.filter((t) => t.wrong).sort((a, b) => b.wrong - a.wrong);
  const wTot = wrongTypes.reduce((a, t) => a + t.wrong, 0);
  const top = wrongTypes.slice(0, 6), rest = wrongTypes.slice(6).reduce((a, t) => a + t.wrong, 0);
  const wMax = Math.max(1, ...top.map((t) => t.wrong), rest);
  const srcs = [["ext", v.ext], ["prints", v.prints], ["books", v.books]].filter(([, x]) => x);
  return `<section class="page">${head(d)}
  <div class="kpis">
    ${kpi(v.total.toLocaleString("ko-KR"), "이번 기간 푼 문항", srcs.map(([k, x]) => `${SRC_KO[k]} ${x}`).join(" · "))}
    ${kpi(pct(r.first ?? r.ext), "처음 풀 때 맞힌 비율", r.first != null ? `강사도구 기록 ${r.first_n}문항` : r.ext != null ? "매쓰플랫 보고서 기준" : "")}
    ${kpi(pct(r.fixed), "틀린 뒤 다시 풀어 고친 비율", r.wrong1 ? `틀린 ${r.wrong1}문항 중 ${r.fixedN}문항` : "")}
    ${kpi(r.taught || 0, "선생님과 함께 푼 문항", "방법을 함께 익힌 문제")}
  </div>
  <div class="two">
    <div class="box"><h3>달마다 푼 문항</h3>${monthChart(d.months)}
      <div class="lg">${["prints", "books", "ext"].map((k) => `<span><i style="background:${C[k]}"></i>${SRC_KO[k]}</span>`).join("")}</div>
      <p class="note">매쓰플랫 문항은 보고서 기간 합계를 끝나는 달에 넣었어요(채점한 날로 잘리지 않게).</p></div>
    <div class="box"><h3>오답이 어디에 모였나</h3>
      ${top.length ? `<table class="bars">${top.map((t) => `<tr><td class="nm">${esc(t.name)}</td><td>${hbar(t.wrong, wMax, C.wrong)}</td><td class="nv">${t.wrong}</td></tr>`).join("")}
        ${rest ? `<tr><td class="nm">그 밖</td><td>${hbar(rest, wMax, "#fbbf9f")}</td><td class="nv">${rest}</td></tr>` : ""}</table>
        <p class="note">처음 풀 때 틀린 문항 ${wTot}개가 어느 유형에 있었는지예요. 많이 낸 유형일수록 오답 수도 많아질 수 있어요 — 아래 출제 비중과 함께 보세요.</p>`
        : `<p class="note">이번 기간 오답 기록이 없어요.</p>`}</div>
  </div>
  ${typeTable(s)}
  ${foot(n)}</section>`;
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
  return `<section class="page">${head(d, true)}
  <div class="box"><h3>집중 학습</h3><div class="focus">
    ${s.focus.length ? s.focus.map((f) => `<div class="fc"><b>${esc(f.name)}</b><span>${f.n}문항 연습</span>
      <div class="arrow"><em>${pct(f.first)}</em><small>처음</small>${f.final != null ? `<span>→</span><em class="up">${pct(f.final)}</em><small>마지막</small>` : ""}</div></div>`).join("")
      : `<p class="note">고른 기록이 없어요.</p>`}</div>
    <p class="note">이번 기간 가장 많이 낸 두 유형이에요. 「처음」은 처음 풀 때 맞힌 비율, 「마지막」은 다시 풀기까지 마친 뒤 맞힌 비율이에요.</p></div>
  ${flowBox(s)}
  <div class="box"><h3>주요 출제 프린트 — 이렇게 수업했어요</h3>
    <div class="mps">${mp.length ? mp.map((p) => `<div class="mp">${p.thumb ? `<img src="${p.thumb}" alt="">` : `<div class="noth">${esc(p.kind === "wrong" ? "오답 프린트" : "프린트")}</div>`}
      <b>${esc(p.title)}</b><span>${esc(fmtCode(p.code))} · ${p.n}문항${p.day ? ` · ${md(p.day)}` : ""}</span>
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

const SCALE = ["전혀 아니다", "아니다", "그렇다", "매우 그렇다"];
const scaleRow = (q) => `<tr><td class="q">${esc(q)}</td>${SCALE.map(() => `<td class="ck"><i></i></td>`).join("")}</tr>`;
const scaleHead = `<tr><th></th>${SCALE.map((s) => `<th>${s}</th>`).join("")}</tr>`;
function pageSelfStudent(d, n) {
  const redo = (d.redo || []).slice(0, 3);
  return `<section class="page sc">${head(d, true)}
  <h2>자가진단 · 학생용 <small>앞면</small></h2>
  <p class="lead">정답은 없어요. 이번 달 내 모습에 가장 가까운 칸에 ✓ 해 주세요.</p>
  <table class="scale">${scaleHead}${[
    "모르는 문제가 나오면 먼저 혼자 생각해 본다.",
    "틀린 문제를 다시 풀 때 왜 틀렸는지 찾아본다.",
    "선생님 설명을 듣고 내 말로 다시 설명할 수 있다.",
    "한 문제를 다른 방법으로도 풀어 본 적이 있다.",
    "숙제를 정해진 날에 나눠서 했다.",
    "수학 시간에 궁금한 것을 물어본 적이 있다.",
  ].map(scaleRow).join("")}</table>
  <div class="box"><h3>어떤 질문이 더 좋을까?</h3>
    <p>문제를 풀다 막혔어요. 선생님께 한 가지만 물어볼 수 있다면, 어떤 질문을 고를까요? 하나에 ○ 해 주세요.</p>
    <ol class="qq"><li>답이 뭐예요?</li><li>이 공식 쓰면 돼요?</li><li>제가 여기까지 이렇게 했는데, 다음에 무엇을 구해야 할지 모르겠어요.</li></ol>
    <p class="mini">고른 까닭을 한 줄로 써 보세요.</p><div class="line"></div></div>
  <div class="box"><h3>다시 풀어 보기</h3>
    ${redo.length ? `<p>보고서의 풀이 발췌 중 아래 문제를 풀이를 가리고 다시 풀어 보세요. 다 풀면 학부모님께 보여 드려요.</p>
      <ul class="redo">${redo.map((r) => `<li><b>${r.no}번 발췌</b> · ${esc(r.title)} ${esc(r.label)}번 <span class="ok">□ 혼자 풀었어요</span></li>`).join("")}</ul>`
      : `<p>이번 달 프린트에서 가장 어려웠던 문제 하나를 골라 다시 풀어 보세요.</p>`}
    <p class="mini">이번 달 가장 기억에 남는 질문이나 깨달은 것</p><div class="line"></div><div class="line"></div></div>
  ${foot(n)}</section>`;
}
function pageSelfParent(d, n) {
  return `<section class="page sc">${head(d, true)}
  <h2>자가진단 · 학부모용 <small>뒷면</small></h2>
  <p class="lead">아이를 지켜보신 대로 ✓ 해 주세요. 평가가 아니라 다음 달 수업을 맞추는 데 씁니다.</p>
  <table class="scale">${scaleHead}${[
    "아이가 집에서 수학 이야기를 꺼낸 적이 있다.",
    "숙제를 몰아서 하지 않고 나눠서 했다.",
    "막힌 문제를 바로 묻기보다 먼저 생각해 보았다.",
    "틀린 문제를 다시 풀 때 짜증보다 궁금함이 컸다.",
    "보고서의 풀이 발췌를 아이와 함께 보았다.",
  ].map(scaleRow).join("")}</table>
  <div class="box"><h3>다시 풀어 보기를 함께 하셨나요?</h3>
    <p class="opts"><span>□ 혼자 다 풀었다</span><span>□ 도움을 받아 풀었다</span><span>□ 못 풀었다</span><span>□ 해 보지 못했다</span></p></div>
  <div class="box"><h3>선생님께 하고 싶은 말</h3><p class="mini">요즘 아이의 공부 모습, 궁금하신 점, 바라시는 점을 자유롭게 적어 주세요.</p>
    <div class="line"></div><div class="line"></div><div class="line"></div><div class="line"></div><div class="line"></div><div class="line"></div></div>
  <p class="ret">이 장을 다음 수업 때 아이 편에 보내 주세요. 오른쪽 위 코드 <b>${esc(fmtCode(d.code))}</b>로 이번 보고서와 묶어 둡니다.</p>
  ${foot(n)}</section>`;
}
const blankPage = (d, n) => `<section class="page">${head(d, true)}<div class="blank">메모 — 다음 장(자가진단 용지)이 앞뒤 한 장이 되도록 비워 둔 쪽이에요.</div>${foot(n)}</section>`;

// d = {title, code, student:{name, grade}, period:{start, end}, summary, months, mainPrints, excerpts:[{img, title, label, reason, reason_ko, cap}],
//      comment, research:[…], selfcheck, method}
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
.redo{margin:4px 0;padding-left:18px}.redo li{margin:4px 0}.redo .ok{color:${C.mute};margin-left:8px}
.opts{display:flex;flex-wrap:wrap;gap:16px;margin:4px 0}
.ret{font-size:9pt;margin-top:8px}
`;
