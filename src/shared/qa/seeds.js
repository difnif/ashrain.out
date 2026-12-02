// src/shared/qa/seeds.js — 정반합 시드(단원 설계도): 읽기 · 검증 + 대량 생성 단원(제미나이 등)의 받아들이기 검사
// 시드는 Claude 세션이 쓰고(<과목>/seeds/*.txt), 바깥 모델이 시드 하나로 완성 단원 하나를 쓴다.
// 라벨은 시드가 정한다 — 들어온 단원의 라벨은 시드의 것으로 덮어쓴다(사전에 없는 인물 · 사건이 들어오지 않게).
//
//   @ 단원id | 제목
//   분야: … / 수준: … / 개념: … / 탐구: … / 인물: … / 단체: … / 학파: … / 국가: … / 시대: … / 사건: … / 연도: …   (format.js와 같은 라벨 줄)
//   사실: 제시문에 꼭 들어갈 사실 한 줄 (3~6줄, 연도 · 수치 · 인물을 담는다)
//   시각: 표 | 그래프:선 | 그래프:막대 | 흐름 — 무엇을 보여 줄지
//   갈래: 이 단원의 좋은 질문이 이어질 단원 id들 (단원 · 시드 · backlog)
//   // 주석

import { AXES, LEVELS, TYPES } from "./format.js";

const AX_BY_KO = Object.fromEntries(AXES.map(([k, ko]) => [ko, k]));
const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter((x) => x && x !== "-");

export function parseSeeds(text, file = "") {
  const seeds = [], errors = [];
  let s = null;
  String(text).replace(/\r/g, "").split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("//")) return;
    const bad = (m) => errors.push(`${file}:${i + 1} ${m}`);
    if (line.startsWith("@")) {
      const m = line.match(/^@\s*([a-z][a-z0-9-]*)\s*\|\s*(.+)$/);
      if (!m) { s = null; return bad("시드 머리 형식: @ id | 제목"); }
      s = { id: m[1], title: m[2].trim(), file, labels: Object.fromEntries(AXES.map(([k]) => [k, []])), facts: [], visual: "", to: [] };
      seeds.push(s);
      return;
    }
    if (!s) return bad("시드 머리(@) 앞에 글이 있어요");
    const m = line.match(/^(\S+?)\s*:\s*(.*)$/);
    if (!m) return bad(`모르는 줄: ${line.slice(0, 24)}`);
    const [, key, val] = m;
    if (key === "사실") s.facts.push(val.trim());
    else if (key === "시각") s.visual = val.trim();
    else if (key === "갈래") s.to.push(...list(val));
    else if (AX_BY_KO[key]) { const k = AX_BY_KO[key]; s.labels[k].push(...(k === "years" ? list(val).map(Number) : list(val))); }
    else bad(`모르는 줄: ${line.slice(0, 24)}`);
  });
  return { seeds, errors };
}

// reg = registryFor(과목) · units = 이미 쓴 단원
export function validateSeeds(seeds, reg, units = []) {
  const errors = [];
  const unitIds = new Set(units.map((u) => u.id)), ids = new Set();
  const E = (s, m) => errors.push(`${s.file}/${s.id}: ${m}`);
  for (const s of seeds) { if (ids.has(s.id)) E(s, "시드 id 중복"); ids.add(s.id); }
  const level = new Set(LEVELS);
  for (const s of seeds) {
    const L = s.labels;
    if (!L.field.length) E(s, "분야 없음");
    if (!L.level.length) E(s, "수준 없음");
    for (const [k, ko] of AXES) {
      if (k === "years") { for (const y of L.years) if (!Number.isInteger(y)) E(s, `연도 형식: ${y}`); continue; }
      const set = k === "level" ? level : reg[k];
      if (set) for (const v of L[k]) if (!set.has(v)) E(s, `${ko} 사전에 없음: ${v}`);
    }
    if (s.facts.length < 3) E(s, `사실 3줄 이상 필요(${s.facts.length})`);
    if (!/^(표|그래프:선|그래프:막대|흐름)(?=\s|—|$)/.test(s.visual)) E(s, "시각: 표 · 그래프:선 · 그래프:막대 · 흐름 가운데 하나로 시작");
    if (new Set(s.to).size < 2) E(s, "갈래 2개 이상");
    for (const to of s.to) {
      if (to === s.id) E(s, "갈래에 자기 자신");
      else if (!unitIds.has(to) && !ids.has(to) && !reg.backlog?.has(to)) E(s, `갈래가 없는 곳: ${to}`);
    }
  }
  // 기초 단원에서 (질문의 이어짐 + 시드의 갈래)를 따라 닿는가
  if (reg.root) {
    const by = Object.fromEntries(units.map((u) => [u.id, u])), sb = Object.fromEntries(seeds.map((x) => [x.id, x]));
    const seen = new Set(units.filter((u) => (u.labels.field[0] || "").startsWith(reg.root)).map((u) => u.id));
    for (const x of seeds) if ((x.labels.field[0] || "").startsWith(reg.root)) seen.add(x.id);
    const todo = [...seen];
    while (todo.length) {
      const id = todo.pop();
      for (const to of [...(by[id]?.qs.flatMap((q) => q.to) || []), ...(sb[id]?.to || [])]) if (!seen.has(to)) { seen.add(to); todo.push(to); }
    }
    for (const x of seeds) if (!seen.has(x.id)) E(x, "기초에서 닿을 수 없어요 — 어느 단원의 질문이나 다른 시드의 갈래가 이 시드를 가리켜야 해요");
  }
  return { errors };
}

// ── 대량 생성 단원의 받아들이기 기준 (사람이 쓴 단원보다 질문이 훨씬 많다) ──
export const BULK = {
  goodPerType: 8,      // 유형마다 좋은 질문
  poorPerType: 3,      // 유형마다 아쉬운 질문
  varsPerGood: 1,      // 좋은 질문마다 다른 표현(~)
  varsTotal: 40,       // 다른 표현 합계
  passageMin: 300, passageMax: 1100,
  dupCos: 0.9,         // 두 질문이 이만큼 겹치면 같은 질문으로 본다
};

function grams(s) {
  const n = String(s).toLowerCase().replace(/[^0-9a-z가-힣]/g, ""), g = new Map();
  for (let i = 0; i < n.length - 1; i++) { const k = n.slice(i, i + 2); g.set(k, (g.get(k) || 0) + 1); }
  return g;
}
function cos(a, b) {
  let d = 0, na = 0, nb = 0;
  for (const [k, v] of a) { na += v * v; d += v * (b.get(k) || 0); }
  for (const v of b.values()) nb += v * v;
  return na && nb ? d / Math.sqrt(na * nb) : 0;
}

// 시드와 들어온 단원을 맞춰 보는 검사(형식 · 사전 검사는 format.validate가 따로 한다) → 문제 목록
// names = { 인물id: 이름 } — 시드의 인물이 본문에 나오는지 보려고
export function checkBulk(unit, seed, names = {}) {
  const out = [];
  const passage = unit.passage.filter((b) => b.t === "p").map((b) => b.text).join(" ");
  const all = passage + " " + unit.passage.filter((b) => b.t !== "p").map((b) => JSON.stringify(b)).join(" ");
  if (passage.length < BULK.passageMin) out.push(`제시문이 짧아요(${passage.length}자 < ${BULK.passageMin})`);
  if (passage.length > BULK.passageMax) out.push(`제시문이 길어요(${passage.length}자 > ${BULK.passageMax})`);
  if (!unit.passage.some((b) => b.t !== "p")) out.push("시각 요소(표 · 그래프 · 흐름)가 없어요");
  for (const y of seed.labels.years) if (!all.includes(String(Math.abs(y)))) out.push(`시드의 연도 ${y}가 제시문에 없어요`);
  // 이름의 낱말 하나라도(두 글자 이상) 본문에 있으면 나온 것으로 — 「야마나카 신야」 · 「커리코 커털린」처럼 성이 앞인 이름도 있다
  const ppl = seed.labels.people.map((p) => names[p] || p);
  const josa = ["은", "는", "이", "가", "의", "과", "와", "을", "를", "에게"];   // 쿤 · 한 · 힐처럼 한 글자 이름은 조사와 붙여서 찾는다
  const met = ppl.filter((n) => n.split(" ").some((t) => (t.length >= 2 ? all.includes(t) : josa.some((j) => all.includes(t + j)))));
  if (ppl.length && met.length < Math.ceil(ppl.length / 2)) out.push(`시드의 인물이 제시문에 반도 안 나와요(${met.join(", ") || "없음"} / ${ppl.join(", ")})`);
  for (const t of TYPES) {
    const g = unit.qs.filter((q) => q.type === t && q.fit), p = unit.qs.filter((q) => q.type === t && !q.fit);
    if (g.length < BULK.goodPerType) out.push(`${t} 좋은 질문 ${g.length}개 < ${BULK.goodPerType}`);
    if (p.length < BULK.poorPerType) out.push(`${t} 아쉬운 질문 ${p.length}개 < ${BULK.poorPerType}`);
  }
  const lacking = unit.qs.filter((q) => q.fit && q.vars.length < BULK.varsPerGood).map((q) => q.id);
  if (lacking.length) out.push(`다른 표현(~)이 없는 좋은 질문: ${lacking.slice(0, 6).join(" ")}${lacking.length > 6 ? " …" : ""}`);
  const nv = unit.qs.reduce((n, q) => n + q.vars.length, 0);
  if (nv < BULK.varsTotal) out.push(`다른 표현 합계 ${nv}개 < ${BULK.varsTotal}`);
  const gs = unit.qs.map((q) => grams(q.q));
  for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
    if (cos(gs[i], gs[j]) >= BULK.dupCos) out.push(`거의 같은 질문: ${unit.qs[i].id} · ${unit.qs[j].id}`);
  }
  return out;
}
