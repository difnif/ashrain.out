// 강사도구 학부모 보고서 — 순수 계산(DB · 화면 없음). 시험: tests/ttreport.test.mjs
// ① 외부 보고서(매쓰플랫 PDF) 글자 읽기 ② 원천(외부 보고서 · 교재 채점 · 프린트 채점) 합산 ③ 스캔 발췌 후보 15개 ④ 연구자료 고르기
// 서비스 중에는 LLM을 쓰지 않는다 — 모두 정해진 규칙.

// ───────────────────────────── ① 외부 보고서 글자 읽기 (매쓰플랫 두 양식은 mfparse.js, 그 밖은 아래 느슨한 읽기)
import { isMathflat, parseMathflat, ownMonth } from "./mfparse.js";
import { gradeBand, studyRange } from "./curriculum.js";
export { ownMonth };
const DAY = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const num = (s) => Number(String(s).replace(/,/g, ""));
const HEAD_WORDS = /^(유형|단원|영역|문항|합계|전체|총계|구분|순위|번호|학습량|정답률|오답률|등급|난이도|기간|날짜|월|주|이름|학년|학습\s*기간)$/;

// 파일 이름: 「2025년 7-8월 보고서_김희윤_김희윤.pdf」 → 김희윤
export function nameFromFile(fileName) {
  const base = String(fileName || "").replace(/\.pdf$/i, "");
  const parts = base.split(/[_\s]+/).filter((p) => /^[가-힣]{2,4}$/.test(p) && !/보고서|학습|월간|주간|리포트/.test(p));
  return parts.length ? parts[parts.length - 1] : "";
}

export function parsePeriod(text) {
  const t = String(text || "");
  const re = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?\s*[~∼\-–—]\s*(?:(20\d{2})\s*[.\-/년]\s*)?(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/;
  const m = re.exec(t);
  if (!m) return null;
  const y1 = +m[1], y2 = m[4] ? +m[4] : (+m[5] < +m[2] ? y1 + 1 : y1);
  const a = DAY(y1, +m[2], +m[3]), b = DAY(y2, +m[5], +m[6]);
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

// 유형별 줄: 「유형 이름 … 수 … 수 … %」 → {name, n, wrong}
export function parseTypeLine(line) {
  const s = String(line || "").replace(/\s+/g, " ").trim();
  const m = /^(.*?[가-힣A-Za-z)\]].*?)\s+((?:[\d,]+\s*(?:문항|개|%)?\s*){2,5})$/.exec(s);
  if (!m) return null;
  const name = m[1].replace(/^[\d.\s·\-]+/, "").replace(/\s*[:：]\s*$/, "").trim();
  if (!/[가-힣]{2,}/.test(name) || name.length > 60 || HEAD_WORDS.test(name)) return null;
  const toks = [...m[2].matchAll(/([\d,]+)\s*(%)?/g)].map((x) => ({ v: num(x[1]), pct: !!x[2] }));
  const ints = toks.filter((x) => !x.pct).map((x) => x.v);
  const pct = toks.find((x) => x.pct);
  if (!ints.length) return null;
  const n = ints[0];
  if (!(n >= 1 && n <= 5000)) return null;
  let wrong = null;
  if (ints.length >= 2) {
    const b = ints[1];
    if (b > n) return null;
    if (pct && Math.abs(Math.round((100 * b) / n) - pct.v) <= 1) wrong = n - b;      // (풀이, 맞음, 정답률)
    else if (pct && Math.abs(Math.round((100 * (n - b)) / n) - pct.v) <= 1) wrong = b; // (풀이, 오답, 정답률)
    else if (ints.length >= 3 && ints[1] + ints[2] === n) wrong = ints[2];             // (풀이, 맞음, 오답)
    else if (!pct) wrong = b;                                                          // (풀이, 오답)
  } else if (pct) wrong = Math.round(n * (1 - pct.v / 100));                           // (풀이, 정답률)
  if (wrong == null || wrong < 0 || wrong > n) return null;
  return { name, n, wrong };
}

export function parseExtText(text, fileName = "") {
  if (isMathflat(text)) { const d = parseMathflat(text, fileName); return { ...d, name: d.name || nameFromFile(fileName) }; }
  const raw = String(text || "");
  const flat = raw.replace(/[ \t]+/g, " ");
  const one = flat.replace(/\s+/g, " ");
  const notes = [];
  const period = parsePeriod(one);
  if (!period) notes.push("기간을 찾지 못했어요");
  const pick = (re) => { const m = re.exec(one); return m ? m[1] : null; };
  const nItems = pick(/(?:학습량|학업량|총\s*문항\s*수?|푼\s*문항\s*수?|풀이\s*문항\s*수?|문항\s*수)\s*[:：]?\s*([\d,]{1,6})\s*(?:문항|개)?/);
  const acc = pick(/정답률\s*[:：]?\s*(\d{1,3}(?:\.\d+)?)\s*%/);
  const diff = pick(/(?:평균\s*)?난이도\s*[:：]?\s*([0-5](?:\.\d{1,2})?)(?!\s*%)/);
  const nWrong = pick(/(?:오답\s*수|틀린\s*문항\s*수?|오답\s*문항\s*수?)\s*[:：]?\s*([\d,]{1,6})/);
  const nCorrect = pick(/(?:정답\s*수|맞은\s*문항\s*수?|정답\s*문항\s*수?)\s*[:：]?\s*([\d,]{1,6})/);
  const totals = {};
  if (nItems) totals.n_items = num(nItems);
  if (acc) totals.accuracy = Math.min(100, Number(acc));
  if (diff) totals.difficulty = Number(diff);
  if (nWrong) totals.n_wrong = num(nWrong);
  if (nCorrect) totals.n_correct = num(nCorrect);
  if (totals.n_items && totals.n_wrong == null && totals.n_correct != null) totals.n_wrong = Math.max(0, totals.n_items - totals.n_correct);
  if (totals.n_items && totals.n_wrong == null && totals.accuracy != null) totals.n_wrong = Math.round(totals.n_items * (1 - totals.accuracy / 100));
  if (totals.n_items && totals.n_correct == null && totals.n_wrong != null) totals.n_correct = totals.n_items - totals.n_wrong;
  if (!totals.n_items) notes.push("푼 문항 수를 찾지 못했어요");
  // 유형별 — 줄마다
  const types = [];
  const seen = new Set();
  for (const ln of raw.split(/\n+/)) {
    const r = parseTypeLine(ln);
    if (!r || seen.has(r.name)) continue;
    if (totals.n_items && r.n === totals.n_items && /합계|전체|총/.test(r.name)) continue;
    seen.add(r.name);
    types.push(r);
    if (types.length >= 120) break;
  }
  if (!types.length) notes.push("유형별 표를 읽지 못했어요 — 직접 넣어 주세요");
  // 코멘트
  let comment = "";
  const cm = /(선생님\s*코멘트|선생님의?\s*(?:한마디|말씀)|코멘트|총평|종합\s*의견)\s*[:：]?/.exec(raw);
  if (cm) comment = raw.slice(cm.index + cm[0].length).replace(/\s+\n/g, "\n").trim().slice(0, 3000);
  return {
    name: nameFromFile(fileName), period_start: period?.start || null, period_end: period?.end || null,
    template: totals.difficulty != null ? "new" : "old", totals, types, comment, notes, source: "other",
    month: period ? ownMonth(period.start, period.end, "") : null, sheets: [], books: [], detail: {},
  };
}

// 붙여 넣은 유형 표(한 줄에 「이름 풀이수 오답수」 또는 탭 구분) → [{name, n, wrong}]
export function parseTypeTable(s) {
  const out = [];
  for (const ln of String(s || "").split(/\n+/)) {
    const cells = ln.split(/\t|\s{2,}|,|\|/).map((x) => x.trim()).filter(Boolean);
    if (cells.length >= 3 && /[가-힣A-Za-z]/.test(cells[0]) && /^\d+$/.test(cells[1].replace(/,/g, "")) && /^\d+$/.test(cells[2].replace(/,/g, ""))) {
      const n = num(cells[1]), w = num(cells[2]);
      if (n > 0 && w <= n) { out.push({ name: cells[0], n, wrong: w }); continue; }
    }
    const r = parseTypeLine(ln);
    if (r) out.push(r);
  }
  return out;
}

// ───────────────────────────── ② 원천 · 합산
export const RATE_BAND = (rate) => {            // 매쓰플랫 문항 정답률(「79%」) → 하 · 중 · 상
  const v = parseFloat(String(rate || "").replace(/[^\d.]/g, ""));
  if (!isFinite(v)) return "모름";
  return v >= 80 ? "하" : v >= 60 ? "중" : "상";
};
// 프린트 문항 난이도 — 매쓰플랫 정답률(rate)이 있으면 그것으로, 없으면 프린트에 정해 둔 난이도(tt_prints.options.difficulty)
export const PRINT_DIFFS = ["하", "중", "상"];
export const itemBand = (rate, printDiff = "") => {
  const b = RATE_BAND(rate);
  return b === "모름" && PRINT_DIFFS.includes(printDiff) ? printDiff : b;
};
const typeKey = (s) => String(s || "").replace(/\s+/g, " ").replace(/^[\d.\s·\-]+/, "").trim();

// 프린트 채점 한 건 → 문항마다 차별 결과
// g = {id, print:{title, code, kind, diff}, items:[{seq,label,tag,topic,rate,hash,png,page,bbox}], byRound: Map(round → Map(seq → {result, taught, starred, at}))}
// diff = 프린트에 정해 둔 난이도(하 · 중 · 상 · "") — 정답률이 없는 문항의 난이도
// taught = 풀어 줌(맞음으로 셈), starred = 별표(몰라서 스스로 별표 친 문제 — 틀림으로 셈). firstStarred = 처음 풀 때 별표
// 넘어감(푼 데까지만 채점하고 다음 번에 풀 문제로 넘김)은 결과가 아니라 빼고 본다 — 넘어갔다가 2차에 처음 풀어 맞히면 「처음에 맞힘」.
// 안 풂(실수로 안 풀고 넘어감)은 틀림으로 센다(first · final 을 "X"로, firstU · finalU 로 따로 앎). n_graded = 넘어감을 빼고 매긴 횟수
export function itemStates(g) {
  const rounds = [...g.byRound.keys()].sort((a, b) => a - b);
  const R = (m) => (m.result === "U" ? "X" : m.result);
  return g.items.map((it) => {
    const per = rounds.map((r) => ({ round: r, m: g.byRound.get(r)?.get(it.seq) || null })).filter((x) => x.m && x.m.result !== "P");
    const first = per.length ? per[0] : null;
    const last = per.length ? per[per.length - 1] : null;
    return { ...it, gid: g.id, first: first ? R(first.m) : null, firstRound: first ? first.round : null, firstU: !!(first && first.m.result === "U"),
      final: last ? R(last.m) : null, finalRound: last ? last.round : null, finalU: !!(last && last.m.result === "U"), n_graded: per.length, taught: per.some((x) => x.m.taught),
      starred: per.some((x) => x.m.starred), firstStarred: !!(first && first.m.starred),
      everX: per.some((x) => x.m.result === "X" || x.m.result === "U"), firstDay: first ? first.m.day || null : null };
  });
}

// picks.rounds 의 「채점id:차」 중 그 채점에서 고른 차의 기록만 남긴 byRound
export function keepRounds(byRound, gid, chosen) {
  const out = new Map();
  for (const [r, m] of byRound) if (chosen.has(`${gid}:${r}`)) out.set(r, m);
  return out;
}

// 합산: ext = [{totals, types, period_start, period_end}], prints = [g (byRound는 고른 차만)], books = [{title, items:[{id, topic, first, final}]}]
// g.dup = 외부 보고서에 이미 들어간 프린트(매쓰플랫에서도 채점) — 학습량 · 유형 비중에서는 빼고, 처음 정답률 · 고친 비율 · 발췌에는 쓴다
// opts = {anchor: 학생 학년 기준 번호(curriculum.studentAnchor), gradeMap: 강사가 정해 둔 단원 → 학년 · 학기}
export function summarize(ext, prints, books, opts = {}) {
  const P = prints.map((g) => ({ g, st: itemStates(g).filter((s) => s.first) }));
  const PV = P.filter((x) => !x.g.dup);
  const vol = {
    ext: ext.reduce((a, e) => a + (e.totals?.n_items || 0), 0),
    prints: PV.reduce((a, x) => a + x.st.length, 0),
    books: books.reduce((a, b) => a + b.items.filter((i) => i.first).length, 0),
  };
  vol.total = vol.ext + vol.prints + vol.books;
  // 첫 풀이 정답률(외부 보고서는 보고서 정답률 그대로, 강사도구 기록은 1차)
  let o1 = 0, n1 = 0, fixedN = 0, wrong1 = 0, taught = 0, finalX = 0, starred1 = 0;
  let o1v = 0, n1v = 0;                                     // 학습량에 넣는 것만(외부 보고서와 겹치는 프린트 빼고)
  for (const { g, st } of P) for (const s of st) {
    if (s.first === "U") continue;
    n1++; if (s.first === "O") o1++;
    if (!g.dup) { n1v++; if (s.first === "O") o1v++; }
    if (s.first === "X") { wrong1++; if (s.final === "O") fixedN++; else finalX++; }
    if (s.firstStarred) starred1++;                     // 처음 틀린 것 가운데 몰라서 별표 친 것
    if (s.taught) taught++;
  }
  for (const b of books) for (const s of b.items) {
    if (!s.first || s.first === "U") continue;
    n1++; if (s.first === "O") o1++; n1v++; if (s.first === "O") o1v++;
    if (s.first === "X") { wrong1++; if (s.final === "O") fixedN++; else finalX++; }
  }
  const extN = ext.reduce((a, e) => a + (e.totals?.n_items || 0), 0);
  const extW = ext.reduce((a, e) => a + (e.totals?.n_wrong ?? 0), 0);
  const rates = {
    first: n1 ? Math.round((100 * o1) / n1) : null, first_n: n1,
    ext: extN && ext.every((e) => e.totals?.n_wrong != null) ? Math.round((100 * (extN - extW)) / extN) : null, ext_n: extN,
    fixed: wrong1 ? Math.round((100 * fixedN) / wrong1) : null, wrong1, fixedN, finalX, taught, starred1,
  };
  // 전체 처음 정답률 — 외부 보고서 정답 + 강사도구 처음 맞힘(겹치는 것 빼고)
  const extOk = ext.every((e) => e.totals?.n_wrong != null);
  const allN = (extOk ? extN : 0) + n1v, allO = (extOk ? extN - extW : 0) + o1v;
  rates.all = allN ? Math.round((100 * allO) / allN) : null;
  // 유형 — 출제 수 · 첫 풀이 오답 · 난이도(하 · 중 · 상 · 모름)
  const T = new Map();
  const add = (name, src, n, wrong, band = null) => {
    const k = typeKey(name) || "(유형 없음)";
    if (!T.has(k)) T.set(k, { name: k, n: 0, wrong: 0, src: new Set(), diff: { 하: 0, 중: 0, 상: 0, 모름: 0 } });
    const t = T.get(k);
    t.n += n; t.wrong += wrong; t.src.add(src);
    t.diff[band || "모름"] += n;
  };
  for (const e of ext) for (const r of e.types || []) add(r.name, "ext", r.n || 0, r.wrong || 0, r.difficulty ? DIFF_BAND(r.difficulty) : null);
  for (const { g, st } of PV) for (const s of st) add(s.tag || s.topic || g.print.title, "print", 1, s.first === "X" ? 1 : 0, itemBand(s.rate, g.print.diff));
  for (const b of books) for (const s of b.items) if (s.first) add(s.topic || b.title, "book", 1, s.first === "X" ? 1 : 0, null);
  const types = [...T.values()].map((t) => ({ ...t, src: [...t.src], rate: t.n ? Math.round((100 * t.wrong) / t.n) : 0 }))
    .sort((a, b) => b.n - a.n || b.wrong - a.wrong);
  // 집중 학습 — 이번 기간에 가장 많이 낸 유형 2개(강사도구 기록이 있으면 첫 풀이 → 최종)
  const focus = types.slice(0, 2).map((t) => {
    let f = 0, fo = 0, l = 0, lo = 0;
    for (const { g, st } of P) for (const s of st) if (typeKey(s.tag || s.topic || g.print.title) === t.name && s.first !== "U") {
      f++; if (s.first === "O") fo++;
      if (s.final && s.final !== "U") { l++; if (s.final === "O") lo++; }
    }
    return { name: t.name, n: t.n, first: f ? Math.round((100 * fo) / f) : (t.n ? 100 - t.rate : null), final: l ? Math.round((100 * lo) / l) : null };
  });
  // 주요 출제 프린트 — 문항이 많은 차례로 4개(강사도구 프린트 + 외부 보고서 학습지 목록, 같은 이름은 하나로)
  const fromP = P.filter((x) => x.st.length).map(({ g, st }) => {
    const a = st.filter((s) => s.first !== "U");
    const days = st.map((s) => s.firstDay).filter(Boolean).sort();
    return { gid: g.id, title: g.print.title, code: g.print.code, kind: g.print.kind, n: st.length,
      first: a.length ? Math.round((100 * a.filter((s) => s.first === "O").length) / a.length) : null,
      final: a.length ? Math.round((100 * a.filter((s) => s.final === "O").length) / a.length) : null,
      day: days[0] || null, thumb: (g.items.find((i) => i.png) || {}).png ? `${g.print.code}/${g.items.find((i) => i.png).png}` : null };
  });
  const fromE = [];
  for (const e of ext) for (const x of e.sheets || []) fromE.push({ gid: null, title: x.name, code: "", kind: /오답/.test(x.tag + x.name) ? "wrong" : "", n: x.n, first: x.rate, final: null, day: x.day, thumb: null });
  const seenT = new Set(fromP.map((x) => titleKey(x.title)));
  const mainPrints = [...fromP, ...fromE.filter((x) => !seenT.has(titleKey(x.title)))].sort((a, b) => b.n - a.n || (b.thumb ? 1 : 0) - (a.thumb ? 1 : 0)).slice(0, 4);
  const used = PV.filter((x) => x.st.length);
  const eSheets = ext.flatMap((e) => e.sheets || []);
  const sheets = { n: used.length + eSheets.length, wrong: used.filter((x) => x.g.print.kind === "wrong").length + eSheets.filter((x) => /오답/.test(x.tag + x.name)).length,
    retried: used.filter((x) => x.st.some((st) => st.finalRound > st.firstRound)).length };
  // 학년 · 학기 비중 — 외부 보고서는 단원별 문항, 강사도구는 문항의 유형 이름(tag; 없으면 프린트 제목)과 프린트 표시(부제 · 초등/중등 · 보관함 학년), 교재는 문항 주제
  // (문항 topic은 「2단계」 같은 프린트 안 구분이라 학년 찾기에는 쓰지 않는다)
  const GR = new Map();
  const addG = (row) => { const k = `${row.name}\u0001${row.title || ""}\u0001${row.set || ""}\u0001${row.setNo ?? ""}`; const o = GR.get(k) || { ...row, n: 0, wrong: 0 }; o.n += row.n; o.wrong += row.wrong; GR.set(k, o); };
  for (const e of ext) {
    if ((e.types || []).length) for (const t of e.types) addG({ name: t.name, n: t.n || 0, wrong: t.wrong || 0 });
    else for (const x of e.sheets || []) addG({ name: x.name, title: x.name, n: x.n || 0, wrong: Math.round((x.n || 0) * (1 - (x.rate ?? 100) / 100)) });
  }
  for (const { g, st } of PV) for (const s of st) addG({ name: s.tag || g.print.title, title: g.print.title, sub: g.print.sub || "", lv: g.print.lv || "", gr: g.print.gr || "",
    set: g.print.set || "", setNo: g.print.setNo ?? null, n: 1, wrong: s.first === "X" ? 1 : 0 });             // set · setNo = 프린트 화면에서 정한 학년 · 학기 · 단원
  for (const b of books) for (const it of b.items) if (it.first) addG({ name: it.topic || b.title, title: b.title, gr: b.gr || "", n: 1, wrong: it.first === "X" ? 1 : 0 });
  const grades = gradeBand([...GR.values()], opts.anchor ?? -1, opts.gradeMap || null);
  const range = studyRange(grades.units);
  return { vol, rates, types, focus, mainPrints, sheets, grades, range };
}
// 프린트 이름 비교용(띄어쓰기 · 기호 빼고)
export const titleKey = (s) => String(s || "").replace(/[^0-9A-Za-z가-힣]/g, "").toLowerCase();
// 강사도구 프린트가 외부 보고서 학습지와 같은 것인지(같은 이름이거나 한쪽이 다른 쪽을 품음)
export function sameSheet(a, b) {
  const x = titleKey(a), y = titleKey(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) >= 6 && (x.includes(y) || y.includes(x)));
}
export const DIFF_BAND = (d) => { const v = Number(d); return !isFinite(v) ? null : v < 2.4 ? "하" : v < 2.8 ? "중" : "상"; };

// 「달마다 푼 문항」 여섯 달을 어떻게 채울지
// 한 달짜리 보고서(기간이 한 달이거나 앞뒤 달에 며칠 걸친 것 — 「지난달 1일 ~ 오늘」)는 고른 것 전부를 그 보고서의 달(ownMonth) 한 점으로:
//   위 숫자 칸의 「푼 문항」과 같은 숫자가 되고, 며칠 걸친 달이 0에 가까운 점으로 따로 찍히지 않는다. 여러 달짜리는 기간의 달마다 나눈다.
// → {oneMonth, own: 마지막 달, first: 이 보고서가 맡는 첫 달, months: 여섯 달, past: 그 앞의 달들(등록한 보고서 · 기록에서 읽을 달)}
export function monthPlan(period) {
  const ymA = period.start.slice(0, 7), ymZ = period.end.slice(0, 7);
  const nextYm = (m) => { const [y, k] = m.split("-").map(Number); return k === 12 ? `${y + 1}-01` : `${y}-${String(k + 1).padStart(2, "0")}`; };
  // 앞뒤 달에 며칠 걸친 한 달짜리(40일 이하)만 한 달로 본다 — 「11월 1일 ~ 12월 21일」 같은 두 달짜리는 달마다 나눔
  const span = (Date.parse(period.end + "T00:00:00Z") - Date.parse(period.start + "T00:00:00Z")) / 86400000;
  const oneMonth = ymA === ymZ || (nextYm(ymA) === ymZ && span <= 40);
  const own = oneMonth ? ownMonth(period.start, period.end, "") || ymZ : ymZ;
  const first = oneMonth ? own : ymA;
  const months = monthSeries([], own + "-15", 6).map((m) => m.month);
  return { oneMonth, own, first, months, past: months.filter((m) => m < first) };
}
// rows = [{day, src, n}] 고른 것 · vol = 합산의 학습량 · hist = Map(달 → {n, from: "report" | "data"}) 지난달들
// → [{month, ext, prints, books, n, cur: 이 보고서의 달, from: "picks" | "report" | "data"}] (앞쪽의 빈 달은 뺌)
export function monthLine(rows, period, vol, hist = new Map()) {
  const pl = monthPlan(period);
  const cur = monthSeries(pl.oneMonth ? [] : rows, pl.own + "-15", 6);
  if (pl.oneMonth) Object.assign(cur[cur.length - 1], { ext: vol.ext || 0, prints: vol.prints || 0, books: vol.books || 0 });
  const out = cur.map((m) => {
    const mine = m.ext + m.prints + m.books, inP = m.month >= pl.first, h = hist.get(m.month);
    return { ...m, n: inP || !h ? mine : h.n, cur: inP, from: inP ? "picks" : h ? h.from : "picks" };
  });
  const i0 = out.findIndex((m) => m.n > 0 || m.cur);
  return out.slice(Math.max(0, i0));
}

// 달마다 학습량(지난 6달): rows = [{day, src}] → [{month, ext, prints, books}]
export function monthSeries(rows, endDay, n = 6) {
  const end = String(endDay).slice(0, 7);
  const ms = [];
  let [y, m] = end.split("-").map(Number);
  for (let i = 0; i < n; i++) { ms.unshift(`${y}-${String(m).padStart(2, "0")}`); m--; if (m === 0) { m = 12; y--; } }
  const out = ms.map((k) => ({ month: k, ext: 0, prints: 0, books: 0 }));
  for (const r of rows) {
    const o = out.find((x) => x.month === String(r.day).slice(0, 7));
    if (o) o[r.src] += r.n || 1;
  }
  return out;
}

// ───────────────────────────── ③ 스캔 발췌 후보
// files = [{scan:{id, pages, round, name}, gid, comment, print:{title, code, pages}, states:[itemStates…], repeat: Map(hash → 다른 채점에서 틀린 횟수)}]
// bookFiles = [{scan:{id,…}, title, items:[{id, label, page_index, box:[x,y,w,h], first, final}]}]
// 반환: 점수 높은 차례 15개 — {key, scan_id, page, box:[x0,y0,x1,y1](0~1) | null, gid, seq, label, title, reason, score}
export const REASONS = {
  fixed: ["고친 풀이", "처음에는 틀렸지만 다시 풀어 스스로 고쳤어요."],
  still: ["다지는 중", "아직 다지는 중인 문제예요. 다음 달에 다시 확인할게요."],
  repeat: ["여러 번 틀림", "여러 번 틀린 문제예요. 따로 떼어 연습하고 있어요."],
  taught: ["함께 푼 문제", "선생님과 함께 풀며 방법을 익힌 문제예요."],
  praise: ["처음부터 맞힘", "처음부터 바르게 푼 풀이예요."],
};
const A4W = 595.28, A4H = 841.89;
export function normBox(bbox, pad = 0.012) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return null;
  const [x0, y0, x1, y1] = bbox.map(Number);
  if (![x0, y0, x1, y1].every(isFinite) || x1 <= x0 || y1 <= y0) return null;
  const c = (v) => Math.min(1, Math.max(0, v));
  return [c(x0 / A4W - pad), c(y0 / A4H - pad), c(x1 / A4W + pad), c(y1 / A4H + pad)];
}
function scoreState(s, repeatN) {
  if (s.first === "X" && s.final === "O") return { reason: "fixed", score: 6 };
  if (s.finalU) return null;                    // 안 푼 문항은 종이에 풀이가 없어 발췌하지 않음
  if (s.final === "X") return { reason: repeatN >= 1 ? "repeat" : "still", score: 5 + (repeatN >= 1 ? 2 : 0) };
  if (s.taught) return { reason: "taught", score: 2 };
  if (s.first === "O") return { reason: "praise", score: 1 };
  return null;
}
// 채점 코멘트의 「[발췌 제외: 26번]」 「[발췌 제외: 3, 11(2)]」 → 그 채점에서 발췌하지 않을 문항 번호(칸 없이 적은 꼴) 모음
export function noExcerptSet(comment) {
  const out = new Set();
  for (const m of String(comment || "").matchAll(/\[\s*발췌\s*제외\s*[:：]\s*([^\]]+)\]/g))
    for (const x of m[1].split(/[,，·、;]/)) { const k = labelKey(x); if (k) out.add(k); }
  return out;
}
const labelKey = (x) => String(x ?? "").replace(/\s+/g, "").replace(/번$/, "");
export function pickCandidates(files, bookFiles = [], limit = 15, perFile = null) {
  if (perFile == null) perFile = Math.max(4, Math.ceil(limit / Math.max(1, files.length + bookFiles.length)));
  const all = [];
  for (const f of files) {
    const P = Math.max(1, f.print.pages || 1);
    const scanPages = Math.max(1, f.scan.pages || 1);
    const skip = noExcerptSet(f.comment);         // 강사가 발췌하지 말라고 적어 둔 문항
    for (const s of f.states) {
      if (skip.size && skip.has(labelKey(s.label || s.seq))) continue;
      const sc = scoreState(s, (s.hash && f.repeat?.get(s.hash)) || 0);
      if (!sc) continue;
      const box = s.bbox ? normBox(s.bbox) : null;
      // 스캔 쪽 ↔ 프린트 쪽: 스캔이 프린트보다 쪽이 많으면(1차 · 2차를 한 파일에) 같은 쪽이 여러 번 — 뒤쪽(늦은 차)을 쓴다
      let page = null;
      if (s.page) {
        const reps = Math.floor((scanPages - 1) / P);
        page = Math.min(scanPages, (sc.reason === "fixed" ? reps : 0) * P + Number(s.page));
      }
      all.push({ key: `s${f.scan.id}:${f.gid}:${s.seq}`, scan_id: f.scan.id, scan_round: f.scan.round ?? null, page: page || 1, box: page ? box : null,
        gid: f.gid, seq: s.seq, label: s.label || String(s.seq), title: f.print.title, code: f.print.code, reason: sc.reason,
        score: sc.score + (box ? 0.5 : -1) + (sc.reason === "fixed" && (f.scan.round || 0) >= 2 ? 0.3 : 0), file: `s${f.scan.id}` });
    }
  }
  for (const b of bookFiles) for (const it of b.items) {
    const sc = scoreState(it, 0);
    if (!sc || !Array.isArray(it.box)) continue;
    const [x, y, w, h] = it.box.map(Number);
    all.push({ key: `b${b.scan.id}:${it.id}`, scan_id: b.scan.id, scan_round: b.scan.round ?? null, page: (it.page_index || 0) + 1,
      box: [x, y, x + w, y + h].map((v) => Math.min(1, Math.max(0, v))), gid: null, seq: null, label: it.label, title: b.title, reason: sc.reason, score: sc.score + 0.5, file: `b${b.scan.id}` });
  }
  // 같은 문항(채점 · 번호)은 한 번만 — 점수가 높고 늦은 차 스캔 쪽을 남김
  const best = new Map();
  for (const c of all) {
    const k = c.gid != null ? `${c.gid}:${c.seq}` : c.key;
    const o = best.get(k);
    if (!o || c.score > o.score || (c.score === o.score && (c.scan_round || 0) > (o.scan_round || 0))) best.set(k, c);
  }
  const sorted = [...best.values()].sort((a, b) => b.score - a.score || String(a.key).localeCompare(String(b.key)));
  // 칭찬 몫 2자리 남기기(있으면) · 파일마다 perFile 개까지
  const out = [], per = new Map();
  const take = (c) => { const n = per.get(c.file) || 0; if (n >= perFile || out.includes(c)) return false; per.set(c.file, n + 1); out.push(c); return true; };
  const nPraise = Math.min(Math.max(1, Math.round(limit * 0.13)), sorted.filter((c) => c.reason === "praise").length);   // 15 → 2, 24 → 3, 30 → 4
  for (const c of sorted) { if (out.length >= limit - nPraise) break; if (c.reason !== "praise") take(c); }
  let np = 0;
  for (const c of sorted) { if (np >= nPraise || out.length >= limit) break; if (c.reason === "praise" && take(c)) np++; }
  for (const c of sorted) { if (np >= nPraise || out.length >= limit) break; if (c.reason === "praise" && !out.includes(c)) { out.push(c); np++; } }   // 파일 몫이 차도 칭찬 몫은
  for (const c of sorted) { if (out.length >= limit) break; take(c); }          // 남으면 마저(파일 몫 안에서)
  for (const c of sorted) { if (out.length >= limit) break; if (!out.includes(c)) out.push(c); }   // 스캔본이 적으면 파일 몫 없이
  return out.slice(0, limit);
}

// 발췌 분량 — 후보(pool)에서 보낼 것(send)을 고른다. 문서는 한 쪽에 6개.
export const EXCERPT_PLANS = [
  { id: "std", pool: 24, send: 12, label: "기본 24 → 12", why: "보낼 수의 두 배를 보여 줘 이유별로 고를 여지가 있고, 12개는 2쪽을 꽉 채워요. 고르는 데 10분 안팎." },
  { id: "quick", pool: 15, send: 10, label: "빠르게 15 → 10", why: "시스템 차례를 거의 그대로 믿고 몇 개만 바꿀 때. 2쪽째가 4칸만 차요." },
  { id: "judge", pool: 30, send: 10, label: "골라내기 30 → 10", why: "강사 판단을 가장 많이 쓰는 판. 스캔본이 많은 달, 고를 시간이 있을 때." },
  { id: "thick", pool: 30, send: 18, label: "두툼하게 30 → 18", why: "첫 보고서 · 학기말처럼 분량으로 보여 줄 때. 3쪽을 꽉 채워요." },
];
export const planOf = (id) => EXCERPT_PLANS.find((p) => p.id === id) || EXCERPT_PLANS[0];
// 보낼 것 미리 고르기 — 이유가 섞이도록 정해진 돌림 차례로(한 바퀴 7자리: 고친 풀이 3 · 다지는 중/여러 번 틀림 2 · 함께 푼 문제 1 · 처음부터 맞힘 1)
// 모자란 이유의 자리는 다음 차례가 채운다. 자리 없는(box 없는) 후보는 빼고 고른다.
const CYCLE = ["fixed", "weak", "fixed", "taught", "fixed", "weak", "praise"];
export function autoChoose(cands, send, hasBox = (c) => !!c.box) {
  const q = { fixed: [], weak: [], taught: [], praise: [] };
  for (const c of cands) if (hasBox(c)) (q[c.reason === "repeat" || c.reason === "still" ? "weak" : c.reason] || []).push(c);
  const out = [];
  let i = 0, idle = 0;
  while (out.length < send && idle < CYCLE.length) {
    const c = q[CYCLE[i++ % CYCLE.length]].shift();
    if (c) { out.push(c.key); idle = 0; } else idle++;
  }
  return cands.map((c) => c.key).filter((k) => out.includes(k));
}

// ───────────────────────────── ④ 연구자료 고르기 — 코멘트 낱말로 점수
export function matchResearch(comment, list, max = 4) {
  const t = String(comment || "").replace(/\s+/g, "");
  if (!t) return [];
  return list.map((r) => {
    let s = 0; const hit = [];
    for (const [re, w] of r.cues) { const m = t.match(re); if (m) { s += w; hit.push(m[0]); } }
    return { ...r, score: s, hit };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, max);
}
