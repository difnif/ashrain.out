// src/shared/qa/format.js — 정반합 콘텐츠 팩 형식: 읽기 · 검증 · 색인 (브라우저 · node 공용, 의존성 없음)
// 팩 = 단원 여러 개를 담은 글 파일(<과목>/packs/*.txt). 한 단원은 이렇게 쓴다.
//
//   === 단원id | 제목
//   분야: sci.phys.mech, sci.astro.solar     ← 첫 항목이 대표 가지(<과목>/fields.js)
//   수준: 고                                   ← 초 · 중 · 고 · 교양 · 전공 · 연구
//   개념: … / 탐구: … / 인물: … / 단체: … / 학파: … / 국가: … / 시대: … / 사건: … / 연도: …   (없으면 줄을 빼거나 -)
//   ---
//   제시문 문단(빈 줄로 문단 나눔)
//   [표] 제목            다음 줄부터 | 칸 | 칸 |  (첫 줄이 머리)
//   [그래프:선] 제목 | x축 | y축      다음 줄에 x:y, x:y, …   ([그래프:막대]도 같음)
//   [흐름] 제목          다음 줄에 A -> B -> C
//   --- 인지             ? 물음 / * 정답 / - 오답 / = 해설
//   --- 이해             (같음)
//   --- 질문             정+ 좋은 질문 -> 이어지는 단원id   · 반- 아쉬운 질문   (정 · 반 · 합, + 좋음 · - 아쉬움)
//                        = 까닭 / # 열쇠말, 열쇠말 / ~ 같은 뜻의 다른 표현
//   // 로 시작하는 줄은 주석
//
// 질문 id는 유형별 순서(j1 · b1 · h1 …)로 붙는다 — 응답 기록이 이 id를 쓰므로 질문은 "뒤에 덧붙이기만" 한다(순서 바꾸기 · 지우기 금지).

export const TYPES = ["정", "반", "합"];
export const LEVELS = ["초", "중", "고", "교양", "전공", "연구"];
export const AXES = [
  ["field", "분야"], ["level", "수준"], ["concept", "개념"], ["method", "탐구"], ["people", "인물"],
  ["orgs", "단체"], ["schools", "학파"], ["countries", "국가"], ["eras", "시대"], ["events", "사건"], ["years", "연도"],
];
const AX_BY_KO = Object.fromEntries(AXES.map(([k, ko]) => [ko, k]));
const TYPE_PREFIX = { 정: "j", 반: "b", 합: "h" };
const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter((x) => x && x !== "-");

export function parsePack(text, pack = "") {
  const units = [], errors = [];
  const lines = String(text).replace(/\r/g, "").split("\n");
  let u = null, sec = "", cur = null, para = [], vis = null, cnt = null;
  const bad = (i, m) => errors.push(`${pack}:${i + 1} ${m}`);
  const endPara = () => { if (u && para.length) u.passage.push({ t: "p", text: para.join(" ") }); para = []; };
  const endVis = () => { if (u && vis) u.passage.push(vis); vis = null; };

  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (s.startsWith("//")) continue;

    if (s.startsWith("===")) {
      endPara(); endVis();
      const m = s.match(/^===\s*([a-z][a-z0-9-]*)\s*\|\s*(.+)$/);
      if (!m) { bad(i, "단원 머리 형식: === id | 제목"); u = null; continue; }
      u = { id: m[1], title: m[2].trim(), pack, labels: Object.fromEntries(AXES.map(([k]) => [k, []])),
        passage: [], checks: { cog: [], comp: [] }, qs: [] };
      units.push(u); sec = "labels"; cur = null; cnt = { 정: 0, 반: 0, 합: 0 };
      continue;
    }
    if (!u) { if (s) bad(i, "단원 머리(===) 앞에 글이 있어요"); continue; }

    if (s.startsWith("---")) {
      endPara(); endVis(); cur = null;
      const name = s.replace(/^-+\s*/, "");
      sec = name === "" ? "passage" : name === "인지" ? "cog" : name === "이해" ? "comp" : name === "질문" ? "qs" : "?";
      if (sec === "?") bad(i, `모르는 구역: ${name}`);
      continue;
    }

    if (sec === "labels") {
      if (!s) continue;
      const m = s.match(/^(\S+?)\s*:\s*(.*)$/);
      const k = m && AX_BY_KO[m[1]];
      if (!k) { bad(i, `모르는 라벨 줄: ${s.slice(0, 24)}`); continue; }
      const vals = list(m[2]);
      u.labels[k].push(...(k === "years" ? vals.map(Number) : vals));
      continue;
    }

    if (sec === "passage") {
      if (!s) { endPara(); endVis(); continue; }
      let m;
      if ((m = s.match(/^\[표\]\s*(.*)$/))) { endPara(); endVis(); vis = { t: "table", cap: m[1], rows: [] }; continue; }
      if ((m = s.match(/^\[그래프:(선|막대)\]\s*(.*)$/))) {
        endPara(); endVis();
        const [cap, x = "", y = ""] = m[2].split("|").map((v) => v.trim());
        vis = { t: "chart", kind: m[1] === "선" ? "line" : "bar", cap, x, y, pts: [] };
        continue;
      }
      if ((m = s.match(/^\[흐름\]\s*(.*)$/))) { endPara(); endVis(); vis = { t: "flow", cap: m[1], steps: [] }; continue; }
      if (vis?.t === "table" && s.startsWith("|")) {
        vis.rows.push(s.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        continue;
      }
      if (vis?.t === "chart" && !vis.pts.length) {
        vis.pts = s.split(",").map((p) => { const k = p.lastIndexOf(":"); return [p.slice(0, k).trim(), Number(p.slice(k + 1))]; });
        if (vis.pts.some((p) => !p[0] || !Number.isFinite(p[1]))) bad(i, "그래프 점 형식: x:y, x:y");
        continue;
      }
      if (vis?.t === "flow" && !vis.steps.length) { vis.steps = s.split("->").map((v) => v.trim()).filter(Boolean); continue; }
      endVis(); para.push(s);
      continue;
    }

    if (sec === "cog" || sec === "comp") {
      if (!s) continue;
      const tag = s[0], body = s.slice(1).trim();
      if (tag === "?") { cur = { q: body, opts: [], a: -1, why: "" }; u.checks[sec].push(cur); }
      else if (!cur) bad(i, "? 물음이 먼저 와야 해요");
      else if (tag === "*") { if (cur.a >= 0) bad(i, "정답(*)이 둘 이상이에요"); cur.a = cur.opts.length; cur.opts.push(body); }
      else if (tag === "-") cur.opts.push(body);
      else if (tag === "=") cur.why = body;
      else bad(i, `모르는 줄(인지 · 이해): ${s.slice(0, 24)}`);
      continue;
    }

    if (sec === "qs") {
      if (!s) continue;
      const m = s.match(/^([정반합])([+-])\s*(.+)$/);
      if (m) {
        const [qtext, to = ""] = m[3].split(/\s*->\s*/);
        cnt[m[1]]++;
        cur = { id: TYPE_PREFIX[m[1]] + cnt[m[1]], type: m[1], fit: m[2] === "+" ? 1 : 0, q: qtext.trim(), why: "", keys: [], vars: [], to: list(to) };
        u.qs.push(cur);
        continue;
      }
      const tag = s[0], body = s.slice(1).trim();
      if (!cur) bad(i, "질문 줄(정+ · 반- …)이 먼저 와야 해요");
      else if (tag === "=") cur.why = body;
      else if (tag === "#") cur.keys.push(...list(body));
      else if (tag === "~") cur.vars.push(body);
      else bad(i, `모르는 줄(질문): ${s.slice(0, 24)}`);
      continue;
    }
    if (s) bad(i, "구역 밖의 글");
  }
  endPara(); endVis();
  return { units, errors };
}

// reg = { field, people, orgs, schools, countries, eras, events, concept, method: Set,
//         backlog: Set(아직 안 쓴 단원 id — backlog.js + 시드), root: "sci.basic", edges: { id: [id] }(시드의 갈래 — 닿음 계산에 더한다) }
export function validate(units, reg = {}) {
  const errors = [], warns = [];
  const ids = new Set();
  const E = (u, m) => errors.push(`${u.pack}/${u.id}: ${m}`);
  for (const u of units) {
    if (ids.has(u.id)) E(u, "단원 id 중복");
    ids.add(u.id);
  }
  const level = new Set(LEVELS);
  for (const u of units) {
    const L = u.labels;
    if (!L.field.length) E(u, "분야 없음");
    if (!L.level.length) E(u, "수준 없음");
    for (const [k, ko] of AXES) {
      if (k === "years") { for (const y of L.years) if (!Number.isInteger(y)) E(u, `연도 형식: ${y}`); continue; }
      const set = k === "level" ? level : reg[k];
      if (!set) continue;
      for (const v of L[k]) if (!set.has(v)) E(u, `${ko} 사전에 없음: ${v}`);
      if (new Set(L[k]).size !== L[k].length) E(u, `${ko} 라벨 중복`);
    }
    const plen = u.passage.filter((b) => b.t === "p").reduce((n, b) => n + b.text.length, 0);
    if (plen < 120) E(u, `제시문이 너무 짧아요(${plen}자)`);
    if (plen > 900) warns.push(`${u.id}: 제시문이 길어요(${plen}자)`);
    for (const b of u.passage) {
      if (b.t === "table" && (b.rows.length < 2 || new Set(b.rows.map((r) => r.length)).size !== 1)) E(u, "표: 줄 2개 이상 · 칸 수가 같아야 해요");
      if (b.t === "chart" && b.pts.length < 2) E(u, "그래프: 점 2개 이상");
      if (b.t === "flow" && b.steps.length < 2) E(u, "흐름: 단계 2개 이상");
    }
    for (const [sec, ko] of [["cog", "인지"], ["comp", "이해"]]) {
      const cs = u.checks[sec];
      if (cs.length < 3) E(u, `${ko} 문항 3개 이상 필요(${cs.length})`);
      cs.forEach((c, i) => {
        if (c.a < 0) E(u, `${ko} ${i + 1}: 정답(*) 없음`);
        if (c.opts.length < 3) E(u, `${ko} ${i + 1}: 보기 3개 이상`);
        if (new Set(c.opts).size !== c.opts.length) E(u, `${ko} ${i + 1}: 같은 보기`);
        if (!c.why) E(u, `${ko} ${i + 1}: 해설(=) 없음`);
      });
    }
    for (const t of TYPES) {
      const g = u.qs.filter((q) => q.type === t && q.fit).length, p = u.qs.filter((q) => q.type === t && !q.fit).length;
      if (g < 2) E(u, `${t} 좋은 질문 2개 이상 필요(${g})`);
      if (p < 1) E(u, `${t} 아쉬운 질문 1개 이상 필요(${p})`);
    }
    const seen = new Set();
    for (const q of u.qs) {
      if (!q.why) E(u, `${q.id}: 까닭(=) 없음`);
      if (seen.has(q.q)) E(u, `${q.id}: 같은 질문이 또 있어요`);
      seen.add(q.q);
      if (q.fit && !q.keys.length) warns.push(`${u.id}/${q.id}: 열쇠말(#) 없음`);
      for (const to of q.to) {
        if (to === u.id) E(u, `${q.id}: 자기 자신으로 이어져요`);
        else if (!ids.has(to) && !reg.backlog?.has(to)) E(u, `${q.id}: 이어지는 단원이 없어요 → ${to}`);
      }
    }
    if (new Set(u.qs.flatMap((q) => q.to)).size < 2) E(u, "이어지는 갈래가 2개 이상이어야 해요");
  }
  // 뿌리(기초 가지)에서 질문을 따라 닿지 못하는 단원
  if (reg.root) {
    const by = Object.fromEntries(units.map((u) => [u.id, u]));
    const seen = new Set(units.filter((u) => (u.labels.field[0] || "").startsWith(reg.root)).map((u) => u.id));
    // 질문의 이어짐 + 시드의 갈래(아직 안 쓴 단원을 거쳐 가는 길도 센다)
    const next = (id) => [...(by[id]?.qs.flatMap((q) => q.to) || []), ...(reg.edges?.[id] || [])];
    const todo2 = [...seen];
    while (todo2.length) for (const to of next(todo2.pop())) if (!seen.has(to)) { seen.add(to); todo2.push(to); }
    for (const u of units) if (!seen.has(u.id)) E(u, "기초 단원에서 질문을 따라 닿을 수 없어요");
  }
  return { errors, warns };
}

// 색인 — 단원 본문 없이 지도 · 라벨 찾기에 쓰는 정보만
// pending = { id: [제목, 분야] } — 아직 안 쓴 단원(backlog + 시드). 이미 쓴 것은 뺀다
export function buildIndex(units, pending = {}) {
  const done = new Set(units.map((u) => u.id));
  return {
    v: 1,
    pending: Object.fromEntries(Object.entries(pending).filter(([k]) => !done.has(k)).sort((a, b) => a[0].localeCompare(b[0]))),
    units: units.map((u) => ({
      id: u.id, title: u.title, pack: u.pack, labels: u.labels,
      to: [...new Set(u.qs.flatMap((q) => q.to))],
      n: [u.checks.cog.length, u.checks.comp.length, u.qs.length],
    })),
  };
}
export const indexText = (idx) =>
  `{"v":${idx.v},"pending":${JSON.stringify(idx.pending || {})},"units":[\n${idx.units.map((u) => JSON.stringify(u)).join(",\n")}\n]}\n`;

// 단원 → 팩 글 (parsePack으로 다시 읽으면 같은 단원이 된다). 받아들이기에서 라벨을 시드 것으로 바꿔 쓸 때 쓴다.
export function serializeUnit(u) {
  const L = [`=== ${u.id} | ${u.title}`];
  for (const [k, ko] of AXES) if (u.labels[k]?.length) L.push(`${ko}: ${u.labels[k].join(", ")}`);
  L.push("---");
  u.passage.forEach((b, i) => {
    if (i) L.push("");
    if (b.t === "p") L.push(b.text);
    else if (b.t === "table") { L.push(`[표] ${b.cap}`); for (const r of b.rows) L.push(`| ${r.join(" | ")} |`); }
    else if (b.t === "chart") { L.push(`[그래프:${b.kind === "bar" ? "막대" : "선"}] ${[b.cap, b.x, b.y].join(" | ")}`); L.push(b.pts.map((p) => `${p[0]}:${p[1]}`).join(", ")); }
    else if (b.t === "flow") { L.push(`[흐름] ${b.cap}`); L.push(b.steps.join(" -> ")); }
  });
  for (const [sec, ko] of [["cog", "인지"], ["comp", "이해"]]) {
    L.push(`--- ${ko}`);
    for (const c of u.checks[sec]) {
      L.push(`? ${c.q}`);
      c.opts.forEach((o, k) => L.push(`${k === c.a ? "*" : "-"} ${o}`));
      if (c.why) L.push(`= ${c.why}`);
    }
  }
  L.push("--- 질문");
  for (const q of u.qs) {
    L.push(`${q.type}${q.fit ? "+" : "-"} ${q.q}${q.to.length ? " -> " + q.to.join(", ") : ""}`);
    if (q.why) L.push(`= ${q.why}`);
    if (q.keys.length) L.push(`# ${q.keys.join(", ")}`);
    for (const v of q.vars) L.push(`~ ${v}`);
  }
  return L.join("\n") + "\n";
}
