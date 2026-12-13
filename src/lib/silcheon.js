// 사회복지실천론 예상문제 — 묶음 고르기(전체 · 회차 · 랜덤 40 · 파일별) · 점수 · 동물 리액션 · 오답 기록. 화면은 pages/Silcheon.jsx
// 데이터: src/data/silcheon/{short,infer}.json — items[{ n, sec, stem?, q, a, x, src:[{f,p}], r }]

import { ANIMALS, animalImg, josa } from "./animals.js";

export const MODES = [
  { id: "all", label: "전체 200" },
  { id: "round", label: "5회분 · 40" },
  { id: "rand", label: "랜덤 40" },
  { id: "file", label: "파일별" },
];

// 파일 이름 앞의 주차 숫자로 정렬(부교재는 맨 뒤)
function weekOf(f) {
  const m = /^(\d+)/.exec(f);
  return m ? Number(m[1]) : 99;
}

// 「15주_사례관리_대면용 rev」 → 「15주 사례관리」, 「(학생용) 부교재_…」 → 「부교재」
export function labelOf(f) {
  if (/부교재/u.test(f)) return "부교재";
  return f.replace(/^(\d+)_(\d+)_(\d+)주/u, "$1·$2·$3주").replace(/_(rev|대면용).*$|\s*\(이론.*$/u, "").replace(/_/g, " ").trim();
}

export function fileGroups(items) {
  const map = new Map();
  for (const it of items) for (const s of it.src || []) {
    if (!map.has(s.f)) map.set(s.f, []);
    const arr = map.get(s.f);
    if (!arr.includes(it.n)) arr.push(it.n);
  }
  return [...map.entries()]
    .map(([f, ns]) => ({ f, ns, label: labelOf(f) }))
    .sort((a, b) => weekOf(a.f) - weekOf(b.f) || a.f.localeCompare(b.f, "ko"));
}

// 씨앗이 같으면 같은 순서 — 새로고침해도 랜덤 40이 바뀌지 않게
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(arr, seed) {
  const rnd = seeded(seed);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** pick(items, { mode, round, file, seed }) → 문항 배열 */
export function pick(items, { mode = "all", round = 1, file = "", seed = 1 } = {}) {
  if (mode === "round") return items.filter((it) => it.r === round);
  if (mode === "rand") return shuffle(items, seed).slice(0, 40);
  if (mode === "file") return items.filter((it) => (it.src || []).some((s) => s.f === file));
  return items;
}

export function score(marks) {
  const v = Object.values(marks);
  const ok = v.filter((m) => m === "o").length;
  return { ok, done: v.length, pct: v.length ? Math.round((ok / v.length) * 100) : 0 };
}

// ───────────── 동물 리액션 — 해우소 미드저니 펫(public/haeuso/pets/<id>-f.webp) + 무작위 한마디
export const PETS = ANIMALS.filter((a) => a.img === "pet");

export const CHEERS = [
  "{A가} 정답이래요! 🎉", "딩동댕! {A가} 박수 쳐요 👏", "정답이에요! {A는} 신났어요", "맞았어요! {A가} 꼬리를 흔들어요",
  "정답! {A랑} 하이파이브 ✋", "와, 정답이에요! {A가} 깜짝 놀랐대요", "완벽해요! {A가} 엄지 척 👍", "역시! {A가} 반짝반짝 쳐다봐요 ✨",
];
export const OOPS = [
  "틀렸어요ㅠㅠ {A가} 같이 아쉬워해요", "앗, 아까워요! {A가} 토닥토닥", "괜찮아요, {A도} 자주 틀려요 🐾", "틀렸어요ㅠ {A가} 다음엔 꼭 맞히재요",
  "{A가} 정답을 한 번 더 읽어 보래요 📖", "아깝다ㅠㅠ {A가} 응원하고 있어요", "으앙 틀렸어요ㅠ {A가} 간식 나눠 줄게요", "{A가} 괜찮다고 꼭 안아 줘요 🤗",
];

/** 「{A가} · {A는} · {A도} · {A랑} · {A}」 → 동물 이름 + 맞는 조사 */
export function fillName(t, name) {
  return t.replace(/\{A(가|는|도|랑)?\}/gu, (_, j) => (!j ? name : j === "도" ? name + "도" : josa(name, j)));
}

export function reaction(ok, rand = Math.random) {
  const a = PETS[Math.floor(rand() * PETS.length)];
  const lines = ok ? CHEERS : OOPS;
  return { ok, id: a.id, name: a.name, img: animalImg(a, "f"), text: fillName(lines[Math.floor(rand() * lines.length)], a.name) };
}

// ───────────── 오답 기록 — 이 기기 localStorage 에만. { "short:12": { t: 푼 횟수, w: 틀린 횟수, at } }
const WKEY = "silcheon.wrong.v1";
export function loadWrong() {
  try { return JSON.parse(localStorage.getItem(WKEY) || "{}") || {}; } catch { return {}; }
}
export function saveWrong(st) {
  try { localStorage.setItem(WKEY, JSON.stringify(st)); } catch { /* 저장 못 해도 진행 */ }
}

/** 채점한 문항(맞음 · 틀림 모두)을 기록에 더한다 — 오답률 = 틀린 횟수 ÷ 푼 횟수 */
export function addResults(st, kind, marks, now = Date.now()) {
  const out = { ...st };
  for (const [n, m] of Object.entries(marks)) {
    if (m !== "o" && m !== "x") continue;
    const k = `${kind}:${n}`;
    const cur = out[k] || { t: 0, w: 0 };
    out[k] = { t: cur.t + 1, w: cur.w + (m === "x" ? 1 : 0), at: now };
  }
  return out;
}

/** 한 번이라도 틀린 문항을 오답률 높은 순(같으면 틀린 횟수 · 최근 순)으로 */
export function wrongRank(st, kind, items) {
  const byN = new Map(items.map((it) => [it.n, it]));
  return Object.entries(st)
    .filter(([k, v]) => k.startsWith(kind + ":") && v.w > 0 && byN.has(Number(k.split(":")[1])))
    .map(([k, v]) => ({ it: byN.get(Number(k.split(":")[1])), t: v.t, w: v.w, rate: v.w / v.t, at: v.at || 0 }))
    .sort((a, b) => b.rate - a.rate || b.w - a.w || b.at - a.at || a.it.n - b.it.n);
}

export function clearWrong(st, kind) {
  return Object.fromEntries(Object.entries(st).filter(([k]) => !k.startsWith(kind + ":")));
}

// ───────────── 콘텐츠 카드(공부하기 › 콘텐츠) 도우미
/** 첫음절 암기 항목의 굵게 할 글자 — k 가 있으면 그것(낱말 안에 있어야 함), 없으면 첫 글자 */
export function keyOf(it) {
  return it.k || [...it.w][0];
}

/** 가중치 × 성과 표 — 곱과 합을 계산(부동소수 오차는 소수 넷째 자리에서 정리) */
export function calcRows(rows) {
  const r4 = (x) => Math.round(x * 10000) / 10000;
  const out = rows.map((r) => ({ ...r, p: r4(r.w * r.v) }));
  return { rows: out, sum: r4(out.reduce((a, r) => a + r.p, 0)) };
}

/** 구조도 속 모델 이름 → 모델 카드(이름이 조금 달라도 — 「반억압 모델」 = 반억압적 실천모델, 「생태체계적 접근」 = 생태체계 관점) */
const MODEL_ALIAS = { 반억압모델: "반억압적실천모델", 생태체계적접근: "생태체계관점" };
export function modelFor(name, cards) {
  const norm = (x) => String(x).replace(/\s+/gu, "");
  const n = norm(name);
  const want = MODEL_ALIAS[n] || n;
  return cards.find((c) => c.type === "model" && norm(c.t) === want) || null;
}

/** 카드 속 낱말 → 말풍선 사전 항목(띄어쓰기 · 가운뎃점 둘레 공백 무시, 별칭 포함). 없으면 null */
export function glossFor(text, gloss) {
  const norm = (x) => String(x).replace(/\s+/gu, "");
  const n = norm(text);
  return (gloss || []).find((g) => g.k.some((k) => norm(k) === n)) || null;
}
