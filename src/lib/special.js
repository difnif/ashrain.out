// ashrain.out — 공부하기 › 시험 보기 › 스페셜: 설문형 시험(「어떤 질문이 더 좋을까?」 초등부 · 중등부 …) 목록 · 데이터 · 진도 · 제출
//
// 데이터는 공개 버킷 special-exams — 비공개 저장소(difnif/ashrainout_prints)의 tools/special_build.py 가 보관함 프린트로 만들어 올린다
// (프린트는 공개 저장소에 넣지 않는다 — 앱은 버킷에서 읽기만 한다. 시험이 늘어도 앱을 다시 배포할 일이 없다).
//   index.json      { v, updated, exams[{ id, type:"survey", title, sub, level, icon, minutes, code, n, pages, desc, order, sections[] }] }
//   <id>/exam.json  { …같은 머리…, docs[{ id, label, pdf, bytes, pages[{ img, w, h }] }],
//                     items[{ i, no, label, sec, q, opts[], optl[], write, why, box{ p, x, y, w, h }(쪽 비율), stim[{ p, x, y, w, h }] }] }
//                     optl: 단추 글(기호 + 보기 글) · write: 직접 쓰는 문항 · why: 까닭 칸(문제지에 까닭 줄이 있는 문항)
//   공개 파일에는 정답 · 문항 성격이 없다(설문 · 숨은 문해력 확인 문항이 드러나지 않게) — 앱은 고른 것과 까닭만 모아 낸다.
// 진도는 이 기기 · 계정별 localStorage. 「제출」하면 test_runs 에 한 줄(test_type "special", unit_id 시험 id) — 못 넣으면 이 기기에.
//   answers [{ no, pick?, why?, text?, t? }]  pick: 고른 기호(문제지의 「가」 · 「①」 그대로) · why: 까닭 · text: 쓰는 문항의 답 · t: 머문 초
//   강사도구는 문항 번호(no)로 보관함 등록 정보(record pick/free · options)와 맞춘다.

const DEFAULT_BASE = "https://ueohwmjtfmvqunjgfrhx.supabase.co/storage/v1/object/public/special-exams";
const ENV_BASE = (() => { try { return import.meta.env && import.meta.env.VITE_SPECIAL_BASE; } catch { return ""; } })();
export const SPECIAL_BASE = String(ENV_BASE || DEFAULT_BASE).replace(/\/+$/, "");
export const specialUrl = (rel) => `${SPECIAL_BASE}/${rel}`;
export const specialFileUrl = (exam, name) => specialUrl(`${exam.id}/${name}`);
export const SPECIAL_TYPE = "special";
const ID_RE = /^[a-z0-9][a-z0-9-]{2,60}$/;

// ── 불러오기 ──────────────────────────────────────────────────────────────────
let indexWait = null;
const examWait = new Map();
async function getJson(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw Object.assign(new Error(r.status === 400 || r.status === 404 ? "NOINDEX" : `불러오지 못했어요 (${r.status})`), { status: r.status });
  return r.json();
}
/** 순서(order) → 제목 */
export const sortExams = (list) => (list || []).slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || String(a.title || "").localeCompare(String(b.title || ""), "ko"));
/** 목록 — 아직 올라간 시험이 없으면(버킷 · 파일 없음) { exams: [], empty: true } */
export function loadSpecialIndex(force = false) {
  if (force || !indexWait) {
    indexWait = getJson(specialUrl("index.json"))
      .then((j) => ({ v: j.v || 1, updated: j.updated || "", exams: sortExams(j.exams), empty: false }))
      .catch((e) => { indexWait = null; if (e.message === "NOINDEX") return { exams: [], empty: true }; throw e; });
  }
  return indexWait;
}
export function loadSpecialExam(id) {
  if (!ID_RE.test(String(id || ""))) return Promise.reject(new Error("없는 시험이에요"));
  if (!examWait.has(id)) {
    examWait.set(id, getJson(specialUrl(`${id}/exam.json`)).catch((e) => {
      examWait.delete(id);
      throw e.message === "NOINDEX" ? new Error("없는 시험이에요 — 목록에서 다시 골라 주세요") : e;
    }));
  }
  return examWait.get(id);
}

// ── 주소 ──────────────────────────────────────────────────────────────────────
/** #/special/<id>[/q/<i> | /paper | /done] */
export function parseSpecialHash(hash) {
  const parts = String(hash || "").split("?")[0].replace(/^#\/special\/?/, "").split("/").filter(Boolean);
  const id = ID_RE.test(parts[0] || "") ? parts[0] : "";
  const v = parts[1] || "";
  const view = ["q", "paper", "done"].includes(v) ? v : "home";
  const i = view === "q" ? Math.max(1, parseInt(parts[2], 10) || 1) : null;
  return { id, view, i };
}
/** 「초등부 · 6학년 …」 → 「초등부」 (같은 제목 시험을 가르는 짧은 이름) */
export const shortSub = (exam) => String(exam?.sub || exam?.level || "").split("·")[0].trim();

// ── 문항 · 답 ─────────────────────────────────────────────────────────────────
export const itemOf = (exam, i) => (exam?.items || []).find((it) => it.i === Number(i)) || null;
export const sectionOf = (exam, it) => (it && exam?.sections?.[it.sec]) || null;
/** 쓰는 문항(보기 없음)인가 */
export const isWrite = (it) => !!(it && (it.write || !(it.opts || []).length));
/** 까닭 칸을 주나 — 문제지에 「까닭」 줄이 있는 문항(exam.json why). 없으면 고르는 문항만 */
export const hasWhy = (it) => !!it && (typeof it.why === "boolean" ? it.why : !isWrite(it));
/** 고르기 단추 짜임 — 기호만(가 · ①) "" · 짧은 보기 글(① (가)) " wide"(두 칸) · 문장 보기 " list"(한 줄에 하나) */
export function optLayout(it) {
  const m = Math.max(0, ...((it?.optl?.length ? it.optl : it?.opts) || []).map((s) => String(s).length));
  return m <= 2 ? "" : m <= 9 ? " wide" : " list";
}
/** 한 문항 답했나 — 고르는 문항은 고른 것, 쓰는 문항은 쓴 글 */
export function isDone(it, a) {
  if (!it || !a) return false;
  return isWrite(it) ? !!String(a.text || "").trim() : !!a.pick && (it.opts || []).includes(a.pick);
}
export const countDone = (exam, answers = {}) => (exam?.items || []).filter((it) => isDone(it, answers[it.i])).length;
/** 다음에 풀 문항 — from 뒤에서 안 한 문항, 없으면 앞에서, 다 했으면 null */
export function nextTodo(exam, answers = {}, from = 0) {
  const its = exam?.items || [];
  return its.find((it) => it.i > from && !isDone(it, answers[it.i])) || its.find((it) => !isDone(it, answers[it.i])) || null;
}
/** 장(묶음)별 { title, from, to, items[], done } */
export function sectionStats(exam, answers = {}) {
  const its = exam?.items || [];
  const secs = exam?.sections?.length ? exam.sections : [{ title: "문항", from: its[0]?.no || 1, to: its[its.length - 1]?.no || 1 }];
  return secs.map((s, k) => {
    const list = exam?.sections?.length ? its.filter((it) => it.sec === k) : its;
    return { ...s, k, items: list, done: list.filter((it) => isDone(it, answers[it.i])).length };
  });
}
/** 한 문항 답 고치기 — 고르는 문항은 같은 기호를 다시 누르면 지운다 */
export function setAnswer(prev = {}, it, patch) {
  const cur = { ...(prev[it.i] || {}) };
  if ("pick" in patch) cur.pick = cur.pick === patch.pick ? "" : patch.pick;
  if ("why" in patch) cur.why = String(patch.why || "").slice(0, WHY_MAX);
  if ("text" in patch) cur.text = String(patch.text || "").slice(0, TEXT_MAX);
  if ("t" in patch) cur.t = Math.max(0, Math.round(Number(patch.t) || 0));
  return { ...prev, [it.i]: cur };
}
export const WHY_MAX = 300;
export const TEXT_MAX = 600;
/** 머문 시간 더하기 — 한 번에 10분까지만(화면을 켜 둔 채 자리를 비운 시간은 빼려고) */
export const addStay = (prev = {}, it, ms) => setAnswer(prev, it, { t: (prev[it.i]?.t || 0) + Math.min(600, Math.max(0, ms / 1000)) });

/** 같은 쪽 · 같은 단(x · w)에서 맞닿은 상자는 하나로 — 잘라 본 띠가 덜 끊기게(제시문이 여러 덩이로 나뉘어 있어도) */
export function mergeRegions(list) {
  const out = [];
  for (const b of list || []) {
    if (!b) continue;
    const last = out[out.length - 1];
    const end = last ? last.y + last.h : 0;
    if (last && last.p === b.p && Math.abs(last.x - b.x) < 0.002 && Math.abs(last.w - b.w) < 0.002 && b.y >= last.y - 0.001 && b.y <= end + 0.006) {
      last.h = +(Math.max(end, b.y + b.h) - last.y).toFixed(4);
    } else out.push({ p: b.p, x: b.x, y: b.y, w: b.w, h: b.h });
  }
  return out;
}
/** 진도에서 답한 수(문항 정보 없이 — 목록 타일용) */
export const countLoose = (answers = {}) => Object.values(answers || {}).filter((a) => a && (a.pick || String(a.text || "").trim())).length;

// ── 진도 (이 기기 · 계정별) ───────────────────────────────────────────────────
const store = () => { try { return typeof globalThis !== "undefined" && globalThis.localStorage ? globalThis.localStorage : null; } catch { return null; } };
export const progressKey = (id, uid = "") => `ash.special.${uid ? String(uid).slice(0, 8) + "." : ""}${id}`;
/** { answers:{ i:{ pick, why, text, t } }, started: iso|null, submitted: null | { at, n, saved:"db"|"local" } } */
export function readProgress(id, uid = "") {
  try {
    const v = JSON.parse(store()?.getItem(progressKey(id, uid)) || "null");
    if (v && typeof v === "object") return { answers: v.answers && typeof v.answers === "object" ? v.answers : {}, started: v.started || null, submitted: v.submitted || null };
  } catch { /* 무시 */ }
  return { answers: {}, started: null, submitted: null };
}
export function saveProgress(id, uid = "", st = {}) {
  try {
    store()?.setItem(progressKey(id, uid), JSON.stringify({ answers: st.answers || {}, started: st.started || null, submitted: st.submitted || null }));
    return true;
  } catch { return false; }
}
export function clearProgress(id, uid = "") { try { store()?.removeItem(progressKey(id, uid)); } catch { /* 무시 */ } }

// ── 제출 (test_runs 한 줄) ─────────────────────────────────────────────────────
const iso = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };
/** 답한 문항만, 문항 순서대로 */
export function packAnswers(exam, answers = {}) {
  const out = [];
  for (const it of exam?.items || []) {
    const a = answers[it.i];
    if (!a) continue;
    const t = a.t ? Math.round(a.t) : 0;
    if (isWrite(it)) {
      const text = String(a.text || "").trim();
      const why = hasWhy(it) ? String(a.why || "").trim() : "";
      if (text) out.push({ no: it.no, text, ...(why ? { why } : {}), ...(t ? { t } : {}) });
    } else if (isDone(it, a)) {
      const why = String(a.why || "").trim();
      out.push({ no: it.no, pick: a.pick, ...(why ? { why } : {}), ...(t ? { t } : {}) });
    }
  }
  return out;
}
export function surveyRow(uid, exam, progress = {}, now = Date.now()) {
  const answers = packAnswers(exam, progress.answers || {});
  const stay = answers.reduce((s, a) => s + (a.t || 0), 0);
  return {
    user_id: uid || null,
    test_type: SPECIAL_TYPE,
    unit_id: exam.id,
    answers,
    n: answers.length,
    correct_n: 0,
    score: null,
    max: null,
    started_at: progress.started ? iso(progress.started) : null,
    finished_at: iso(now),
    elapsed_sec: stay || null,
    meta: {
      kind: exam.type || "survey", code: exam.code || "", title: exam.title || "", sub: exam.sub || "", level: exam.level || "",
      total: (exam.items || []).length, v: exam.v || 1,
    },
  };
}
