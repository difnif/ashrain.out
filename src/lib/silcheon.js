// 예상문제 페이지(사회복지실천론 · 의료사회복지론 · 장애인복지론) — 묶음 고르기(전체 · 회차 · 랜덤 · 파일별/대제목별) · 채점 · 동물 리액션 · 오답 기록.
// 화면은 pages/Silcheon.jsx, 과목 설정은 pages/subjects.js
// 데이터: items[{ n, sec, stem?, q, a, x, src:[{f,p}], r, t? }]
//   t 없음 · "short" = 서술/단답(스스로 ○ · ×) / "mc" = 객관식 하나 고르기(o 보기들, a 정답 번호 0부터) / "ms" = 모두 고르기(a 정답 번호 배열)

import { ANIMALS, animalImg, josa } from "./animals.js";

/** 묶음 4가지 — 과목마다 회차 크기(roundN) · 랜덤 개수(randN) · 파일별/대제목별(unit)이 다르다 */
export function modesFor({ total = 200, roundN = 40, randN = roundN, unit = "file" } = {}) {
  return [
    { id: "all", label: `전체 ${total}` },
    { id: "round", label: `${Math.ceil(total / roundN)}회분 · ${roundN}` },
    { id: "rand", label: `랜덤 ${randN}` },
    { id: "file", label: unit === "chapter" ? "대제목별" : "파일별" },
  ];
}
export const MODES = modesFor();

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

/** 자료(파일 · 대제목)별 묶음 — order(대제목 순서)를 주면 그 순서, 없으면 주차 순 */
export function fileGroups(items, order) {
  const map = new Map();
  for (const it of items) for (const s of it.src || []) {
    if (!map.has(s.f)) map.set(s.f, []);
    const arr = map.get(s.f);
    if (!arr.includes(it.n)) arr.push(it.n);
  }
  const rank = (f) => (order ? (order.indexOf(f) + 1 || 999) : weekOf(f));
  return [...map.entries()]
    .map(([f, ns]) => ({ f, ns, label: labelOf(f) }))
    .sort((a, b) => rank(a.f) - rank(b.f) || a.f.localeCompare(b.f, "ko"));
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

/** pick(items, { mode, round, file, seed, n }) → 문항 배열 (n = 랜덤 개수) */
export function pick(items, { mode = "all", round = 1, file = "", seed = 1, n = 40 } = {}) {
  if (mode === "round") return items.filter((it) => it.r === round);
  if (mode === "rand") return shuffle(items, seed).slice(0, n);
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

// ───────────── 객관식 — 보기 번호는 0부터(화면에는 ① ② …). 모두 고르기는 정답 번호를 빠짐없이 · 더하지 않고 골라야 정답
export const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"];
export const isChoice = (it) => it?.t === "mc" || it?.t === "ms";
export function answerSet(it) {
  return it.t === "ms" ? [...it.a].sort((p, q) => p - q) : [it.a];
}
/** 고른 것(mc: 번호 · ms: 번호 배열)이 정답인가 — 안 고르면 틀림 */
export function checkChoice(it, chosen) {
  if (it.t === "mc") return chosen === it.a;
  const want = answerSet(it), got = [...new Set(Array.isArray(chosen) ? chosen : [])].sort((p, q) => p - q);
  return want.length === got.length && want.every((v, i) => v === got[i]);
}
/** 정답 표시 — 「③ 보기 글」 · 「①, ③, ④」 · 단답은 글 그대로 */
export function answerText(it) {
  if (it.t === "mc") return `${CIRCLED[it.a]} ${it.o[it.a]}`;
  if (it.t === "ms") return answerSet(it).map((i) => CIRCLED[i]).join(", ");
  return it.a;
}
/** 고른 것 표시 — 안 골랐으면 (고르지 않음) */
export function chosenText(it, chosen) {
  const arr = it.t === "ms" ? [...new Set(chosen || [])].sort((p, q) => p - q) : chosen == null ? [] : [chosen];
  return arr.length ? arr.map((i) => CIRCLED[i]).join(", ") : "(고르지 않음)";
}

// ───────────── 오답 기록 — 이 기기 localStorage 에만. { "short:12": { t: 푼 횟수, w: 틀린 횟수, at } }
// 과목마다 따로(실천론 silcheon.wrong.v1 · 의료사회복지론 medicbok.wrong.v1 · 장애인복지론 disablebok.wrong.v1)
const WKEY = "silcheon.wrong.v1";
export const wrongKey = (store = "silcheon") => `${store}.wrong.v1`;
export function loadWrong(key = WKEY) {
  try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { return {}; }
}
export function saveWrong(st, key = WKEY) {
  try { localStorage.setItem(key, JSON.stringify(st)); } catch { /* 저장 못 해도 진행 */ }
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

// 약술하기 글 표시: **굵게** · ==형광펜== → 조각 [{t:""|"b"|"m", x}]. HTML 을 해석하지 않는다(그대로 글자).
export function parseMarks(text) {
  const out = [], re = /\*\*(.+?)\*\*|==(.+?)==/gu;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: "", x: text.slice(last, m.index) });
    out.push(m[1] !== undefined ? { t: "b", x: m[1] } : { t: "m", x: m[2] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: "", x: text.slice(last) });
  return out;
}
