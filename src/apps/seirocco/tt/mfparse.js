// 매쓰플랫 보고서 PDF 글자 → 숫자 (순수 함수). 글자는 engine.pdfText 의 「줄 = 같은 높이 글자 · 칸 = 탭」 모양.
// 두 양식을 읽는다 (2026-12, 공유 폴더 report_mathflat 의 실제 보고서로 맞춤)
//   구양식: 「study report」 · OVERVIEW 종합 · ACHIEVEMENT 학습내역(학습지명 · 날짜 · 문항 수 · 정답률) · RESULT 진단결과(단원마다 전체 정답률 · 풀어본 총 문항 수 · 유형별 진단)
//   신양식: 「학습내역 반영 기간」 · 월간분석(정답률 · N문항 채점 · 난이도) · 학습내역(교재 · 학습지 표) · 학습성과(개정 · 단원명 · 문항수 · 정답률) · 진단결과
// 월별 막대(채점한 날로 잘린 것)는 읽지 않는다. 보고서 하나 = 한 달 몫(귀속 월)으로 넣는다.

const DAY = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const num = (s) => Number(String(s).replace(/,/g, ""));
const flat = (r) => String(r || "").replace(/\t/g, " ").replace(/\s+/g, " ").trim();
const DATE = /(20\d{2})[.\-](\d{2})[.\-](\d{2})/;

export const isMathflat = (text) => /study report|Monthly Report|Study Report|학습내역 반영 기간|RESULT 진단결과|월간분석/.test(String(text || ""));

// 보고서 하나를 어느 달 몫으로 넣을지 — 제목에 한 달만 있으면 그 달, 아니면 기간 중 날이 가장 많은 달(같으면 늦은 달)
export function ownMonth(start, end, title = "") {
  const t = /(?:(20)?(\d{2}))\s*년\s*(\d{1,2})\s*월/.exec(title);
  if (t && !/\d\s*[-~]\s*\d{1,2}\s*월/.test(title)) {
    const k = `20${t[2]}-${String(+t[3]).padStart(2, "0")}`;
    if (!start || !end || (k >= start.slice(0, 7) && k <= end.slice(0, 7))) return k;      // 제목 오타(「20205년」)면 기간으로
  }
  if (!start || !end) return start ? start.slice(0, 7) : null;
  const cnt = new Map();
  const d = new Date(start + "T00:00:00Z"), e = new Date(end + "T00:00:00Z");
  for (let i = 0; d <= e && i < 400; i++) { const k = d.toISOString().slice(0, 7); cnt.set(k, (cnt.get(k) || 0) + 1); d.setUTCDate(d.getUTCDate() + 1); }
  let best = null;
  for (const [k, v] of cnt) if (!best || v >= best[1]) best = [k, v];
  return best ? best[0] : null;
}

export function parseMathflat(text, fileName = "") {
  const raw = String(text || "");
  const rows = raw.split("\n").map((r) => r.replace(/\r/g, ""));
  const F = rows.map(flat);
  const isNew = /학습내역 반영 기간|Monthly Report|Study Report|월간분석/.test(raw);
  const notes = [];
  // 기간 — 첫 줄 근처 「2026.10.01 - 2026.10.31」 · 「2025-10-01 ~ 2025-11-03」 · 「2026.07.01 2026.09.01」(물결이 빠진 것)
  let period_start = null, period_end = null;
  for (const r of F.slice(0, 40)) {
    const m = /(20\d{2})[.\-](\d{2})[.\-](\d{2})\s*[~∼\-–—]?\s*(20\d{2})[.\-](\d{2})[.\-](\d{2})/.exec(r);
    if (m) { period_start = DAY(+m[1], +m[2], +m[3]); period_end = DAY(+m[4], +m[5], +m[6]); break; }
  }
  if (!period_start) notes.push("기간을 찾지 못했어요");
  // 이름 · 학년 · 제목
  let name = "", grade = "", title = "";
  for (let i = 0; i < Math.min(F.length, 40); i++) {
    const r = F[i];
    if (!title && /보고서|Report/.test(r) && /\d/.test(r) && !/반영 기간/.test(r)) title = r.replace(/_.*$/, "").trim();
    let m = /(초등학교|중학교|고등학교)\s*(\d)\s*학년\s+([가-힣]{2,4})\s*학생/.exec(r);
    if (m) { grade = `${m[1].slice(0, 1)}${m[2]}`; name = m[3]; break; }
    m = /^(초등학교|중학교|고등학교)\s*(\d)\s*학년$/.exec(r);
    if (m) { grade = `${m[1].slice(0, 1)}${m[2]}`; const p = F.slice(Math.max(0, i - 3), i).reverse().find((x) => /^[가-힣]{2,4}$/.test(x)); if (p) name = p; break; }
  }
  if (!name) { const nm = /_\s*([가-힣]{2,4})(?:_|\.pdf|\s*$)/.exec(String(fileName).replace(/\.pdf$/i, "") + "_"); if (nm) name = nm[1]; }
  if (!title) title = String(fileName).replace(/\.pdf$/i, "").replace(/_.*$/, "");

  // 합계
  const totals = {};
  const find = (re) => { for (const r of F) { const m = re.exec(r); if (m) return m; } return null; };
  if (isNew) {
    let m = find(/([\d,]+)\s*문항\s*채점/) || find(/총\s*([\d,]+)\s*문항을\s*풀었/);
    if (m) totals.n_items = num(m[1]);
    m = find(/정답률\s*(\d{1,3})\s*%/); if (m) totals.accuracy = +m[1];
    m = find(/(?:^|\s)난이도\s*(\d(?:\.\d{1,2})?)(?:\s|$)/); if (m) totals.difficulty = +m[1];
    m = find(/^(\d)\s*등급/); if (m) totals.grade = +m[1];
    const i = F.findIndex((r) => /교재에서/.test(r) && /학습지에서/.test(r));
    if (i >= 0) {
      const xs = [...F.slice(i + 1, i + 4).join(" ").matchAll(/([\d,]+)\s*문항\s*정답률\s*(\d{1,3})\s*%/g)];
      if (xs.length === 2) totals.split = { books: { n: num(xs[0][1]), rate: +xs[0][2] }, sheets: { n: num(xs[1][1]), rate: +xs[1][2] } };
    }
  } else {
    const i = F.findIndex((r) => /^정답률 등급$/.test(r));
    if (i >= 0) { const m = /^(\d{1,3})\s*%\s+(\d)$/.exec(F[i + 1] || ""); if (m) { totals.accuracy = +m[1]; totals.grade = +m[2]; } }
    const j = F.findIndex((r) => /^전체 문제 수/.test(r));
    if (j >= 0) {
      const split = {};
      for (const r of F.slice(j, j + 8)) {
        const m = /(교재|학습지)\s+([\d,]+)\s+(\d{1,3})%$/.exec(r);
        if (m) split[m[1] === "교재" ? "books" : "sheets"] = { n: num(m[2]), rate: +m[3] };
        else if (/^[\d,]+$/.test(r) && totals.n_items == null) totals.n_items = num(r);
      }
      if (Object.keys(split).length) totals.split = split;
      if (totals.n_items == null && Object.keys(split).length) totals.n_items = Object.values(split).reduce((a, x) => a + x.n, 0);
    }
  }
  if (totals.n_items != null && totals.accuracy != null) {
    totals.n_wrong = Math.round(totals.n_items * (1 - totals.accuracy / 100));
    totals.n_correct = totals.n_items - totals.n_wrong;
  }
  if (totals.n_items == null) notes.push("푼 문항 수를 찾지 못했어요");

  // 표 — 줄마다 칸(탭)으로
  const sheets = [], books = [], unitsNew = [], unitsOld = [], detail = {};
  let sec = "", unit = null;
  const cellsOf = (r) => r.split("\t").map((c) => c.trim()).filter(Boolean);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], f = F[i];
    if (!f) continue;
    if (/^(학습지명|태그)\b/.test(f) || (/^학습지명/.test(cellsOf(r)[0] || ""))) { sec = "sheets"; continue; }
    if (/^(종류 )?교재명/.test(f)) { sec = "books"; continue; }
    if (/^개정 단원명/.test(f)) { sec = "units"; continue; }
    if (/^COMMENTS|^선생님 의견$|^ACHIEVEMENT 학습성과|^주간분석/.test(f)) { sec = ""; continue; }
    // 진단결과 — 단원 머리
    if (/^RESULT 진단결과/.test(f)) {
      const prev = F.slice(Math.max(0, i - 3), i).reverse().find((x) => x && !/^study report$|^\d{4}-\d{2}-\d{2}/.test(x));
      unit = { name: (prev || "").trim(), rate: null, n: null }; unitsOld.push(unit); sec = "diag"; continue;
    }
    if (/^진단결과/.test(f) && isNew) { sec = "diagHead"; continue; }
    if (sec === "diagHead") {
      const c0 = cellsOf(r)[0] || "";
      const nm = c0.replace(/\s*\d{2}개정$/, "").trim();
      const rev = (/(\d{2})개정$/.exec(c0) || [])[1] || "";
      if (!unit || unit.name !== nm || unit.rev !== rev) { unit = { name: nm, rev, rate: null, n: null, isNewDiag: true }; }
      sec = "diag"; continue;
    }
    if (sec === "diag") {
      if (/^전체 정답률/.test(f)) {
        const m = /^(\d{1,3})\s*%\s+([\d,]+)$/.exec(F[i + 1] || "");
        if (m) { unit.rate = +m[1]; unit.n = num(m[2]); }
        continue;
      }
      const m = /^(?:우수유형|취약유형)?\s*(\d{1,3})\s+(.+?)\s+(\d{1,3})%$/.exec(f);
      if (m && unit && !/평균|학생$/.test(m[2])) {
        const cs = cellsOf(r);
        const nameCells = cs.filter((c) => !/^(우수유형|취약유형)$/.test(c) && !/^\d{1,3}%$/.test(c));
        // 자간 때문에 칸이 갈라진 「색 ⇥ 칠한」은 붙이고, 그 밖의 칸은 띄어서
        let nm = (nameCells[0] === m[1] ? nameCells.slice(1) : nameCells).reduce((t, c, k, arr) => t + (k && !/^[가-힣]$/.test(arr[k - 1]) ? " " : "") + c, "");
        nm = nm.replace(new RegExp(`^${m[1]}\\s+`), "");
        const key = unit.name + (unit.rev ? ` (${unit.rev}개정)` : "");
        (detail[key] = detail[key] || []).push({ no: +m[1], name: nm.trim(), rate: +m[3] });
      }
      continue;
    }
    // 학습지 줄 — 날짜 · 문항 수 · 정답률
    const ds = DATE.exec(f);
    if (ds) {
      const m = /^(.*?)\s*(20\d{2}[.\-]\d{2}[.\-]\d{2})\s+([\d,]+)\s*(?:문항)?\s+(\d{1,3})%$/.exec(f);
      if (m && m[1]) {
        const di = r.indexOf(m[2].slice(0, 4));
        const pre = cellsOf(r.slice(0, di >= 0 ? di : r.length));
        let tag = "", nm = m[1].trim();
        if (isNew && pre.length >= 2) { nm = pre[pre.length - 1]; tag = pre.slice(0, -1).reduce((t, c) => (t && c.length === 1 ? t + c : t ? t + " " + c : c), ""); }   // 자간으로 갈라진 「10월현행 평 가」
        const d = DATE.exec(m[2]);
        sheets.push({ tag, name: nm, day: DAY(+d[1], +d[2], +d[3]), n: num(m[3]), rate: +m[4] });
        continue;
      }
    }
    // 교재 줄
    let m = /^(?:(시중교재|자체교재|교재)\s+)?(.+?)\s+(\d+)p\s*-\s*(\d+)p\s+([\d,]+)\s*문항\s+(\d{1,3})%$/.exec(f);
    if (m) { books.push({ kind: m[1] || "", name: m[2], pages: `${m[3]}~${m[4]}`, n: num(m[5]), rate: +m[6] }); continue; }
    if (sec === "books") {
      m = /^(.+?)\s+(\d+)\s*~\s*(\d+)\s+([\d,]+)\s+(\d{1,3})%$/.exec(f);
      if (m) { books.push({ kind: "", name: m[1], pages: `${m[2]}~${m[3]}`, n: num(m[4]), rate: +m[5] }); continue; }
    }
    // 학습성과 줄(신양식)
    m = /^(\d{2})개정\s+(.+?)\s+([\d,]+)\s*문항\s+(\d{1,3})%$/.exec(f);
    if (m) { unitsNew.push({ name: m[2], rev: m[1], n: num(m[3]), rate: +m[4] }); continue; }
  }
  // 단원 — 신양식은 학습성과 표, 구양식은 진단결과 머리. 같은 이름(15 · 22개정)은 합친다
  const U = new Map();
  for (const u of (unitsNew.length ? unitsNew : unitsOld)) {
    if (!u.name || u.n == null || u.rate == null) continue;
    const o = U.get(u.name) || { name: u.name, n: 0, wrong: 0 };
    o.n += u.n; o.wrong += Math.round(u.n * (1 - u.rate / 100));
    U.set(u.name, o);
  }
  const types = [...U.values()].map((u) => ({ ...u, rate: u.n ? Math.round((100 * (u.n - u.wrong)) / u.n) : 0 }));
  if (!types.length) notes.push("단원별 문항 수를 읽지 못했어요 — 직접 넣어 주세요");
  const sumSheets = sheets.reduce((a, s) => a + s.n, 0) + books.reduce((a, b) => a + b.n, 0);
  if (totals.n_items && sumSheets && Math.abs(sumSheets - totals.n_items) > Math.max(3, totals.n_items * 0.02)) notes.push(`학습지 · 교재 합(${sumSheets})이 전체(${totals.n_items})와 달라요`);
  // 선생님 의견 — 참고용(줄 그대로)
  let comment = "";
  const ci = F.findIndex((r) => /^(COMMENTS 담당 선생님 의견|선생님 의견)$/.test(r));
  if (ci >= 0) {
    const out = [];
    for (let k = ci + 1; k < rows.length; k++) {
      const r = F[k];
      if (/^\f/.test(rows[k]) || /^(학습내역|주간분석|study report|ACHIEVEMENT)/.test(r) || /^\d{4}-\d{2}-\d{2} ~/.test(r)) break;
      out.push(r === "_" ? "" : r);
    }
    comment = out.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 4000);
  }
  return {
    source: "mathflat", template: isNew ? "new" : "old", name, grade, title, period_start, period_end,
    month: ownMonth(period_start, period_end, title), totals, types, sheets, books, detail, comment, notes,
  };
}
