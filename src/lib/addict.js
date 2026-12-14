// lib/addict.js — 「중독과 사회복지」(/seirocco/addictbok) 의 결정적 로직(서비스 순간 LLM 없음, ＋ D안만 예외)
// 데이터: src/data/addictbok/course.json — 강(문서 · 녹취에서 뽑은 단락) · 주관식 카드 · 약술 문항(A · B · C안 + 내 경험 자리)

export const BM_KEY = "addictbok.bm.v1";      // 책갈피 { id: 누른 시각 }
export const EXP_KEY = "addictbok.exp.v1";    // 내 경험 [{ id, text, tags, at }]
export const DRAFT_KEY = "addictbok.draft.v1"; // 써 보기 { 문항 id: { text, at, sec } }
export const KNOWN_KEY = "addictbok.known.v1"; // 주관식 카드 { id: 1 알아요 | 2 다시 }
export const SLOT_KEY = "addictbok.slot.v1";   // C안 경험 자리에 넣은 내 경험 { 문항 id: 경험 id }
export const GEN_KEY = "addictbok.gen.v1";     // ＋ 로 만든 D안 { 문항 id: { text, at } }
export const OPEN_KEY = "addictbok.open.v1";   // 학습하기 섹션 펼침

export const SLOT = "{{경험}}";

/** 문항 유형 — 기출 방식: 주관식(용어 · 단답) · 약술(특성 → 한계 → 대안 · 해외 사례) · 5줄 보너스 */
export const QTYPES = {
  short: { t: "주관식", goal: 250, unit: "자", hint: "용어 · 정의 · 핵심 두세 가지를 짧고 정확하게" },
  essay: { t: "약술", goal: 750, unit: "자", hint: "개념 → 교수님 설명 · 사례 → 내 경험 → 한계 · 대안 → 결론" },
  bonus: { t: "5줄", goal: 5, unit: "줄", hint: "5줄 이내 — 한 줄 약 30자" },
};
/** 손글씨 줄 수 어림(한 줄 ≈ 30자, 줄바꿈마다 새 줄) */
export const lines = (text, per = 30) => String(text || "").split("\n").reduce((s, l) => s + Math.max(1, Math.ceil(l.trim().length / per)), 0) - (String(text || "").trim() ? 0 : 1);

/** 단락 종류 — 녹취에서 교수님이 풀어 말한 설명 · 사례가 먼저 */
export const KINDS = [
  { k: "case", e: "🗂", t: "교수님 사례", s: "녹취에서 사례 · 경험담으로 설명한 부분" },
  { k: "talk", e: "🎙", t: "교수님 설명", s: "녹취에서 풀어 말한 설명" },
  { k: "book", e: "📚", t: "책 · 토론", s: "수업에서 함께 읽고 토론한 책 · 특강" },
  { k: "star", e: "★", t: "강조", s: "중요 · 시험 · 되풀이" },
  { k: "concept", e: "📌", t: "개념 정리", s: "문서 자료의 정의 · 목록" },
];

/** 경험 주제 — 글에 이 말이 있으면 자동으로 추천(직접 고칠 수 있음) */
export const THEMES = [
  { k: "phone", t: "스마트폰 · 영상", w: ["스마트폰", "핸드폰", "휴대폰", "폰을", "폰만", "유튜브", "쇼츠", "릴스", "알림", "넷플릭스", "웹툰", "숏폼"] },
  { k: "sns", t: "SNS", w: ["SNS", "인스타", "페이스북", "틱톡", "좋아요", "팔로워", "스토리", "단톡"] },
  { k: "game", t: "게임", w: ["게임", "롤", "배그", "피시방", "PC방", "랭크", "과금", "현질", "가챠"] },
  { k: "alcohol", t: "술", w: ["술", "음주", "소주", "맥주", "회식", "폭음", "알코올", "취해", "숙취"] },
  { k: "smoke", t: "담배 · 니코틴", w: ["담배", "흡연", "전자담배", "니코틴", "금연"] },
  { k: "drug", t: "카페인 · 약물", w: ["커피", "카페인", "에너지드링크", "진통제", "수면제", "약물", "마약", "처방"] },
  { k: "gamble", t: "도박 · 코인", w: ["도박", "토토", "코인", "주식", "복권", "로또", "경마", "베팅", "슬롯"] },
  { k: "buy", t: "쇼핑 · 음식", w: ["쇼핑", "택배", "할인", "야식", "폭식", "배달", "충동구매", "단것"] },
  { k: "family", t: "가족 · 관계", w: ["가족", "부모", "엄마", "아빠", "어머니", "아버지", "형", "누나", "언니", "오빠", "동생", "친구", "연인", "남자친구", "여자친구", "배우자", "남편", "아내", "자녀", "아이"] },
  { k: "work", t: "일 · 공부", w: ["공부", "시험", "과제", "알바", "아르바이트", "야근", "직장", "회사", "성적", "취업"] },
  { k: "field", t: "현장 · 실습", w: ["실습", "봉사", "기관", "복지관", "상담", "클라이언트", "센터", "사례관리", "현장"] },
  { k: "recover", t: "끊기 · 회복", w: ["끊", "줄이", "회복", "변화", "다짐", "결심", "재발", "참았", "멈췄", "단주", "단도박"] },
];

export const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
export const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 없음 */ } };
export const toggle = (obj, id, now = Date.now()) => { const n = { ...obj }; if (n[id]) delete n[id]; else n[id] = now; return n; };
export const heat = (n) => "🔥".repeat(Math.max(0, Math.min(3, n || 0)));
export const lecLabel = (n) => `${String(n).padStart(2, "0")}강`;
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
/** 손글씨 A4 한 쪽 ≈ 750자(한 줄 30자 × 25줄) */
export const a4 = (chars) => Math.round((chars / 750) * 10) / 10;
export const count = (text) => String(text || "").replace(/\s+/g, " ").trim().length;

/** 글 → 어울리는 경험 주제 */
export function suggestThemes(text) {
  const s = String(text || "");
  return THEMES.filter((t) => t.w.some((w) => s.includes(w))).map((t) => t.k);
}
const overlap = (a = [], b = []) => a.filter((x) => b.includes(x)).length;
/** 문항에 어울리는 내 경험 순서: 주제가 많이 겹칠수록 · 최근일수록 */
export function rankExps(exps, q) {
  return [...exps].map((e) => ({ e, s: overlap(e.tags, q?.themes) })).sort((x, y) => y.s - x.s || y.e.at - x.e.at).map((x) => ({ ...x.e, fit: x.s }));
}
/** 경험 하나에 어울리는 문항(주제가 겹치는 것만, 많이 겹치는 순) */
export function fitQuestions(exp, questions) {
  return questions.map((q) => ({ q, s: overlap(exp.tags, q.themes) })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s || (y.q.heat || 0) - (x.q.heat || 0)).map((x) => x.q);
}

/** 핵심어 체크 — keys: [["대표어", "다른 말", …], …] → [{ k: 대표어, hit }] */
export function keyHits(text, keys = []) {
  const s = String(text || "").replace(/\s+/g, "");
  return keys.map((g) => ({ k: g[0], hit: g.some((w) => s.includes(String(w).replace(/\s+/g, ""))) }));
}

/** 답안 단락의 [[근거 글|각주 키]] → [{ k: "t", x } | { k: "c", x, f }] — 글다콘 족보와 같은 표기 */
const CITE_RE = /\[\[([^\]|]+)\|(\w+)\]\]/gu;
export function citeParts(text) {
  const s = String(text), out = [];
  let last = 0, m;
  CITE_RE.lastIndex = 0;
  while ((m = CITE_RE.exec(s))) {
    if (m.index > last) out.push({ k: "t", x: s.slice(last, m.index) });
    out.push({ k: "c", x: m[1], f: m[2] });
    last = CITE_RE.lastIndex;
  }
  if (last < s.length) out.push({ k: "t", x: s.slice(last) });
  return out;
}
export function citeOrder(paras) {
  const order = [];
  for (const p of paras) for (const x of citeParts(p)) if (x.k === "c" && !order.includes(x.f)) order.push(x.f);
  return order;
}
/** 경험 자리({{경험}})를 나눔 — [{ k: "t", x } | { k: "slot" }] */
export function slotParts(para) {
  const bits = String(para).split(SLOT);
  const out = [];
  bits.forEach((b, i) => { if (b) out.push({ k: "t", x: b }); if (i < bits.length - 1) out.push({ k: "slot" }); });
  return out;
}
/** 답안 글자 수(표시 · 각주 · 경험 자리 반영) */
export function answerText(paras, expText) {
  return paras.map((p) => citeParts(p).map((x) => x.x).join("").split(SLOT).join(expText || "")).join("\n").replace(/\*\*|==/g, "");
}
export const bmId = (q, a, i) => `ab-${q}-${a}-${i}`;

/** AI 새 안: "제목: …" 첫 줄 + 빈 줄로 나뉜 단락 */
export function draftParts(text) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  let title = "";
  const body = [];
  for (const raw of lines) {
    const m = raw.trim().match(/^제목\s*[:：]\s*(.*)$/u);
    if (m && !title) { title = m[1].trim(); continue; }
    body.push(raw);
  }
  return { title, paras: body.join("\n").split(/\n\s*\n/u).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean) };
}
const TAG = String.raw`\[(?:\d{1,2}강|녹취|책|문서|경험|보충)\]`;
const SENT_RE = new RegExp(String.raw`[^.!?。]*?(?:[.!?。]+(?:\s*${TAG})*|${TAG}(?:\s*${TAG})*|$)`, "gu");
/** 문장마다 꼬리표 — [{ x, tags: [{ k: "lec", n } | { k: "rec" } | { k: "doc" } | { k: "exp" } | { k: "sup" }] }] */
export function tagSentences(para) {
  const out = [];
  for (const m of String(para).matchAll(SENT_RE)) {
    const seg = m[0];
    if (!seg.trim()) continue;
    const tags = [...seg.matchAll(/\[(\d{1,2})강\]|\[(녹취|책|문서|경험|보충)\]/gu)].map((t) => (t[1] ? { k: "lec", n: +t[1] } : { k: { 녹취: "rec", 책: "book", 문서: "doc", 경험: "exp", 보충: "sup" }[t[2]] }));
    out.push({ x: seg.replace(new RegExp(String.raw`\s*${TAG}`, "gu"), ""), tags });
  }
  return out;
}

/** 학습하기 목록 — mode: lec(한 강) · hot(🔥 2 이상, 뜨거운 순) · case(사례만) */
export function partList(lectures, mode, n) {
  const all = lectures.flatMap((L) => L.parts.map((p) => ({ ...p, n: L.n })));
  if (mode === "hot") return all.filter((p) => p.heat >= 2).sort((a, b) => b.heat - a.heat || a.n - b.n);
  if (mode === "case") return all.filter((p) => p.k === "case");
  return all.filter((p) => p.n === n);
}

/** 씨앗 난수로 섞기(같은 씨앗 = 같은 순서) */
export function shuffled(list, seed) {
  const a = [...list];
  let x = (seed >>> 0) || 1;
  for (let i = a.length - 1; i > 0; i--) { x = (x * 1664525 + 1013904223) >>> 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** 주관식 카드 줄 — 강 · 🔥 · 다시만 · 섞기 */
export function cardQueue(cards, { n = 0, hot = false, again = false, known = {}, seed = 0 } = {}) {
  let c = cards.filter((x) => (!n || x.n === n) && (!hot || x.heat >= 2) && (!again || known[x.id] !== 1));
  if (seed) c = shuffled(c, seed);
  return c;
}

/** 학습하기 강별 보기: 주제(sec) 묶음 — 나온 순서대로, 묶음 안에서는 녹취(교수님 말 · 사례 · 강조)를 🔥 순으로 먼저, 그다음 문서 정리 */
export function secGroups(L) {
  const order = [], by = {};
  for (const p of L?.parts || []) {
    const k = p.sec || "정리";
    if (!by[k]) { by[k] = []; order.push(k); }
    by[k].push(p);
  }
  const isRec = (p) => !!p.ref?.rec;
  return order.map((sec) => {
    const list = by[sec];
    const rec = list.filter(isRec).sort((a, b) => b.heat - a.heat);
    const rest = list.filter((p) => !isRec(p));
    return { sec, parts: [...rec, ...rest], rec: rec.length, hot: list.filter((p) => p.heat >= 3).length };
  });
}
