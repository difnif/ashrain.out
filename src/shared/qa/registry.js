// src/shared/qa/registry.js — 정반합: 과목 목록 + 검증에 쓰는 사전 묶음 + 라벨 이름 읽기
import { PEOPLE, ORGS, SCHOOLS, COUNTRIES, ERAS, EVENTS, CONCEPTS, METHODS } from "./labels.js";
import { FIELDS as SCI_FIELDS, ROOT as SCI_ROOT, BRANCHES as SCI_BRANCHES } from "./sci/fields.js";
import { BACKLOG as SCI_BACKLOG } from "./sci/backlog.js";

export const SUBJECTS = [
  { id: "sci", name: "과학", ready: true },
  { id: "his", name: "역사", ready: false },
  { id: "soc", name: "사회", ready: false },
];
const BY = { sci: { fields: SCI_FIELDS, root: SCI_ROOT, branches: SCI_BRANCHES, backlog: SCI_BACKLOG } };
export const subject = (id) => BY[id];

// validate()에 넘기는 사전
export function registryFor(id) {
  const s = BY[id];
  return {
    field: new Set(Object.keys(s.fields)), people: new Set(Object.keys(PEOPLE)), orgs: new Set(Object.keys(ORGS)),
    schools: new Set(Object.keys(SCHOOLS)), countries: new Set(Object.keys(COUNTRIES)), eras: new Set(Object.keys(ERAS)),
    events: new Set(Object.keys(EVENTS)), concept: new Set(CONCEPTS), method: new Set(METHODS),
    backlog: new Set(Object.keys(s.backlog)), root: s.root,
  };
}

// 사전 자체의 짜임 검사 — 문제를 글로 돌려준다
export function checkRegistry(id) {
  const s = BY[id], out = [];
  for (const [k, v] of Object.entries(PEOPLE)) {
    if (!v[0] || !Number.isInteger(v[1]) || !(v[2] === null || (Number.isInteger(v[2]) && v[2] > v[1]))) out.push(`인물 ${k}: [이름, 난 해, 죽은 해|null, 국가]`);
    if (!COUNTRIES[v[3]]) out.push(`인물 ${k}: 국가 사전에 없음 ${v[3]}`);
  }
  for (const [k, v] of Object.entries(ORGS)) if (!v[0] || (v[2] !== null && !COUNTRIES[v[2]])) out.push(`단체 ${k}`);
  for (const [k, v] of Object.entries(EVENTS)) if (!v[0] || !Number.isInteger(v[1]) || (v[2] !== null && !COUNTRIES[v[2]])) out.push(`사건 ${k}`);
  for (const [k, v] of Object.entries(ERAS)) if (!v[0] || !Number.isInteger(v[1]) || !(v[2] === null || v[2] > v[1])) out.push(`시대 ${k}`);
  for (const k of Object.keys(s.fields)) { const up = k.split(".").slice(0, -1).join("."); if (up && !s.fields[up]) out.push(`분야 ${k}: 윗가지 ${up} 없음`); }
  for (const [k, v] of Object.entries(s.backlog)) if (!v[0] || !s.fields[v[1]]) out.push(`backlog ${k}: [제목, 분야]`);
  for (const [name, arr] of [["개념", CONCEPTS], ["탐구", METHODS]]) if (new Set(arr).size !== arr.length) out.push(`${name} 낱말 중복`);
  return out;
}

const year = (y) => (y < 0 ? `기원전 ${-y}년` : `${y}년`);
const life = ([, b, d]) => (d === null ? `${year(b)}생` : `${b < 0 ? "기원전 " + -b : b}~${d < 0 ? "기원전 " + -d : d}`);
// 라벨 값 → 화면에 보일 이름 (모르는 값은 그대로)
export function labelName(sid, axis, v) {
  const s = BY[sid];
  switch (axis) {
    case "field": return s?.fields[v] || v;
    case "people": return PEOPLE[v]?.[0] || v;
    case "orgs": return ORGS[v]?.[0] || v;
    case "schools": return SCHOOLS[v] || v;
    case "countries": return COUNTRIES[v] || v;
    case "eras": return ERAS[v]?.[0] || v;
    case "events": return EVENTS[v]?.[0] || v;
    case "years": return year(v);
    default: return String(v);
  }
}
// 라벨 값에 덧붙일 짧은 설명 (인물의 생몰 · 국가, 사건의 해 …)
export function labelNote(axis, v) {
  if (axis === "people" && PEOPLE[v]) return `${life(PEOPLE[v])} · ${COUNTRIES[PEOPLE[v][3]]}`;
  if (axis === "events" && EVENTS[v]) return year(EVENTS[v][1]);
  if (axis === "eras" && ERAS[v]) return ERAS[v][2] === null ? `${ERAS[v][1]}~` : `${year(ERAS[v][1])} ~ ${year(ERAS[v][2])}`;
  if (axis === "orgs" && ORGS[v]?.[1]) return `${ORGS[v][1]}년~`;
  return "";
}
