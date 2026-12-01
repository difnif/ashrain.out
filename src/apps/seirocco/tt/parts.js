// 시록고 강사도구 — 하위 문제 (1) · (2) · (3) 를 따로 채점하기 (순수 함수, node --test tests/ttparts.test.mjs)
// 채점 단위 = 문항 줄(tt_print_items 한 줄). 하위 문제가 있는 문제는 하위 문제마다 한 줄로 나눈다:
//   같은 문항 그림(png) · 정답 그림 · 해설 그림을 함께 쓰고, label 은 「3 (1)」 「3 (2)」, hash 는 「…#1」 「…#2」.
//   seq 는 채점 단위 차례(1, 2, 3, …)이고, 시험지에 찍힌 문제 번호는 label 의 앞부분이다.
//   나눈 프린트에서는 나누지 않은 문항도 label 에 문제 번호를 적는다(seq 와 문제 번호가 달라지므로).

const CIRC_PAREN = "⑴⑵⑶⑷⑸⑹⑺⑻⑼⑽⑾⑿⒀⒁⒂⒃⒄⒅⒆⒇";
const MARK_RE = /\((\d{1,2})\)|（(\d{1,2})）|([⑴-⒇])/g;
const markNo = (m) => (m[1] || m[2] ? Number(m[1] || m[2]) : CIRC_PAREN.indexOf(m[3]) + 1);
export const partLabel = (k) => `(${k})`;

// 정답 글자에서 하위 문제: "(1) 12 (2) 5" → [{label:"(1)", answer:"12"}, {label:"(2)", answer:"5"}]
// 표시가 (1)부터 차례로 둘 이상이고 글자 맨 앞에서 시작할 때만. "f(1)=3" 같은 식은 나누지 않는다.
export function partsFromAnswer(s) {
  const str = String(s || "").trim();
  if (!str) return null;
  const found = [];
  for (const m of str.matchAll(MARK_RE)) {
    const before = str.slice(0, m.index);
    if (before && !/[\s,，;；/·]$/.test(before)) continue;        // 앞에 글자가 붙은 괄호(f(1))는 표시가 아님
    found.push({ no: markNo(m), at: m.index, end: m.index + m[0].length });
  }
  if (found.length < 2 || found[0].at !== 0) return null;
  const run = [];
  for (const f of found) { if (f.no === run.length + 1) run.push(f); }
  if (run.length < 2 || run.length !== found.filter((f) => f.no <= run.length).length) return null;
  return run.map((f, i) => ({
    label: partLabel(f.no),
    answer: str.slice(f.end, i + 1 < run.length ? run[i + 1].at : str.length).trim().replace(/^[:：.)\s]+/, "").replace(/[\s,，;；/·]+$/, ""),
  }));
}

// 문항 자리 안 글줄에서 하위 문제 수: 줄 머리의 (1) (2) (3) … (1부터 차례로 둘 이상일 때)
export function partsFromLines(lines) {
  const nos = [];
  for (const l of lines || []) {
    const t = String(l || "").trim();
    const m = /^(?:\((\d{1,2})\)|（(\d{1,2})）|([⑴-⒇]))/.exec(t);
    if (m) nos.push(markNo(m));
  }
  let n = 0;
  for (const k of nos) if (k === n + 1) n = k;
  return n >= 2 ? n : 0;
}

// label 「3 (2)」 → {base:"3", part:2} · 「3」 → {base:"3", part:0}
export function splitLabel(label) {
  const s = String(label || "").trim();
  const m = /^(.*\S)\s*(?:\((\d{1,2})\)|（(\d{1,2})）|([⑴-⒇]))$/.exec(s);
  if (!m) return { base: s, part: 0 };
  return { base: m[1], part: m[2] || m[3] ? Number(m[2] || m[3]) : CIRC_PAREN.indexOf(m[4]) + 1 };
}
export const baseHash = (h) => (h ? String(h).replace(/#\d+$/, "") : h);

// 문항 줄(seq 차례) → 문제 묶음 [{base, rows:[…]}] — 같은 문제 번호 · 같은 그림의 하위 문제 줄을 하나로
export function groupProblems(rows) {
  const out = [];
  for (const r of [...rows].sort((a, b) => a.seq - b.seq)) {
    const { base, part } = splitLabel(r.label || String(r.seq));
    const last = out[out.length - 1];
    if (part && last && last.base === base && last.parts && (last.rows[0].png || null) === (r.png || null)) { last.rows.push(r); continue; }
    out.push({ base, parts: part > 0, rows: [r] });
  }
  return out;
}

// 하위 문제 배점 — 모든 하위 문제에 수로 있을 때만 [3, 4], 아니면 null
const partPts = (parts) => (parts.every((x) => x && x.points !== null && x.points !== undefined && x.points !== "" && Number.isFinite(Number(x.points)))
  ? parts.map((x) => Number(x.points)) : null);
// 배점 합(빈 배점은 빼고, 모두 비면 null)
const sumPts = (rows) => rows.reduce((a, r) => (r.points === null || r.points === undefined || r.points === "" ? a : (a ?? 0) + Number(r.points)), null);

// 문제 → 채점 단위 줄로 펼치기. problems: [{ row:{…문항 줄 필드}, no:"3", parts:null | [{label, answer, points?}] }]
// 하위 문제가 하나라도 있으면 모든 줄의 label 에 문제 번호를 적는다.
// 배점: 하위 문제마다 배점(points)이 있으면 그대로, 없으면 문제 배점을 첫 줄에(나머지 줄은 빈 배점 — 점수 셀 때 나눔)
export function expandParts(problems) {
  const any = problems.some((p) => p.parts && p.parts.length >= 2);
  const rows = [];
  for (const p of problems) {
    const base = p.row;
    if (!p.parts || p.parts.length < 2) {
      rows.push({ ...base, seq: rows.length + 1, label: any ? base.label || String(p.no) : base.label });
      continue;
    }
    const pp = partPts(p.parts);
    p.parts.forEach((pt, k) => {
      rows.push({ ...base, seq: rows.length + 1, label: `${base.label || p.no} ${pt.label || partLabel(k + 1)}`, answer: String(pt.answer || ""), choice: false,
        hash: base.hash ? `${baseHash(base.hash)}#${k + 1}` : base.hash, points: pp ? pp[k] : k === 0 ? base.points ?? null : null });
    });
  }
  return rows;
}

// 지금 문항 줄 + 고친 하위 문제 수 → 새 배치(tt_relayout_items 에 넘김)
// plan: Map(문제 첫 줄 seq → [{label, answer}] | null(나누지 않음)). 줄마다 from = 기록(채점 표시)을 물려받을 옛 seq.
// 배점: 하위 문제 수가 그대로면 줄마다 배점 그대로, 수가 바뀌면 문제 배점(줄 배점 합)을 첫 줄에, 하나로 묶으면 줄 배점 합
export function relayout(rows, plan) {
  const groups = groupProblems(rows);
  const any = groups.some((g) => { const p = plan.has(g.rows[0].seq) ? plan.get(g.rows[0].seq) : g.parts ? g.rows : null; return p && p.length >= 2; });
  const out = [];
  for (const g of groups) {
    const first = g.rows[0];
    const want = plan.has(first.seq) ? plan.get(first.seq) : g.parts ? g.rows.map((r) => ({ label: partLabel(splitLabel(r.label).part), answer: r.answer })) : null;
    const h = baseHash(first.hash);
    if (!want || want.length < 2) {
      // 하나로: 첫 줄의 기록을 물려받음. 정답은 나눠 적었던 것을 「(1) a (2) b」로 다시 모음, 배점은 하위 문제 배점 합
      const ans = g.parts ? g.rows.map((r) => `${partLabel(splitLabel(r.label).part)} ${r.answer || ""}`.trim()).join(" ") : first.answer || "";
      out.push({ from: first.seq, label: any ? g.base : g.parts ? g.base : first.label || "", answer: g.parts ? ans : first.answer || "", choice: g.parts ? false : !!first.choice, hash: h || null,
        ...(g.parts ? { points: sumPts(g.rows) } : {}) });
      continue;
    }
    const same = g.parts && g.rows.length === want.length;
    want.forEach((pt, k) => {
      const old = g.parts ? g.rows.find((r) => splitLabel(r.label).part === k + 1) : null;
      const pts = same ? (old ? old.points ?? null : null) : k === 0 ? (g.parts ? sumPts(g.rows) : first.points ?? null) : null;
      out.push({ from: (old || first).seq, label: `${g.base} ${pt.label || partLabel(k + 1)}`, answer: String(pt.answer ?? (old ? old.answer : "") ?? ""), choice: false,
        hash: h ? `${h}#${k + 1}` : null, points: pts });
    });
  }
  return out.map((r, i) => ({ seq: i + 1, ...r }));
}

// ── 예전 프린트 다시 읽기(보고서 인계 ② · ⑤) — PC에서 옮겨 온 변환 프린트처럼 문항 자리 · 유형 이름이 빈 것을 채운다
// 문항 자리: 시험지에서 찾은 번호와 칸(found: [{label, n, kind, page, bbox}]) → 줄마다 {seq, page, bbox}. 하위 문제 줄(「3 (1)」)은 문제 3의 자리.
// 시험지에서 찾은 번호가 그 프린트 문제 수의 80%가 안 되면(번호를 잘못 읽었을 수 있음) 아무것도 채우지 않는다(ok: false).
export function matchBoxes(rows, found) {
  const key = (s) => String(s || "").replace(/\s+/g, "");
  const byLab = new Map(), byNum = new Map();
  for (const f of found || []) {
    if (!byLab.has(key(f.label))) byLab.set(key(f.label), f);
    if (f.kind === "num" && f.n != null && !byNum.has(f.n)) byNum.set(f.n, f);
  }
  const hits = [], missing = [], bases = new Set();
  for (const r of rows || []) {
    const base = splitLabel(r.label || String(r.seq)).base;
    bases.add(key(base));
    const f = byLab.get(key(base)) || (/^\d+$/.test(base) ? byNum.get(Number(base)) : null);
    if (f) hits.push({ seq: r.seq, page: f.page, bbox: f.bbox });
    else missing.push(r.label || String(r.seq));
  }
  const hitBases = new Set((rows || []).filter((r) => hits.some((h) => h.seq === r.seq)).map((r) => key(splitLabel(r.label || String(r.seq)).base)));
  const ok = bases.size > 0 && hitBases.size >= Math.ceil(bases.size * 0.8);
  return ok ? { ok, hits, missing } : { ok, hits: [], missing: (rows || []).map((r) => r.label || String(r.seq)) };
}
// 유형 이름: 매쓰플랫 원본에서 읽은 문항(parsed: [{no, tag, rate, hash}]) → 유형 이름이 빈 줄마다 {seq, tag, rate}.
// 문항 그림 지문(hash)이 같은 것으로 맞추고, 원본 문항 수가 그 프린트의 원본 번호(src_no) 수와 같으면(원본이 하나인 프린트) 번호로도 맞춘다.
// 그 프린트의 원본인지: 지문이 반 넘게 같거나, 문항 수가 같고 지문이 4분의 1 넘게 같을 때(PC가 만든 지문은 그림을 읽는 방법이 달라 일부만 같을 수 있음).
// 지문이 없으면 문항 수가 같을 때만 — 다른 파일을 올리면 채우지 않는다.
export function matchTags(rows, parsed, { single = true } = {}) {
  const P = parsed || [], R = rows || [];
  const byHash = new Map(), byNo = new Map();
  for (const p of P) { if (p.hash && !byHash.has(p.hash)) byHash.set(p.hash, p); if (p.no != null && !byNo.has(Number(p.no))) byNo.set(Number(p.no), p); }
  const nos = new Set(R.map((r) => String(r.src_no ?? "").trim()).filter(Boolean));
  const countMatch = single && nos.size > 0 && nos.size === P.length;
  let same = 0, cmp = 0;
  const hasHash = P.some((p) => p.hash);
  for (const r of R) { const h = baseHash(r.hash); if (h && hasHash) { cmp++; if (byHash.has(h)) same++; } }
  const rate = cmp ? same / cmp : 0;
  const ok = cmp ? rate >= 0.5 || (rate >= 0.25 && countMatch) : countMatch;
  const hits = [];
  if (ok) for (const r of R) {
    const h = baseHash(r.hash);
    const p = (h && byHash.get(h)) || (countMatch && r.src_no != null && r.src_no !== "" ? byNo.get(Number(r.src_no)) : null);
    if (!p || !p.tag || String(r.tag || "").trim()) continue;
    hits.push({ seq: r.seq, tag: p.tag, rate: String(p.rate || "").replace("정답률", "").trim() });
  }
  return { ok, hits, same, cmp, countMatch };
}
