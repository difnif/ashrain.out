// 글다콘(/seirocco/gldacon) 화면 로직 — 책갈피 · 생각하기 버튼 흐름 · AI 답 글 나누기. 화면은 pages/Gldacon.jsx
// 서버 쪽(프롬프트 · 한도)은 api/_lib/gldacon.js

export const BM_KEY = "gldacon.bm.v1";      // 책갈피 { 단락 id: 누른 시각 }
export const HIDE_KEY = "gldacon.hide";     // 상기하기 답 가리기
export const OPEN_KEY = "gldacon.open.v1";  // 학습하기 섹션 펼침 { bg, is, st, ld, me }

export const SECTIONS = [
  { k: "bg", e: "📚", t: "배경자료" },
  { k: "is", e: "⚖️", t: "주요 쟁점" },
  { k: "st", e: "🗣", t: "입장별 의견과 논조" },
  { k: "ld", e: "🪜", t: "질문 사다리" },
  { k: "me", e: "✍️", t: "내 주장 뼈대" },
];
export const OPEN0 = { bg: true, is: true, st: false, ld: false, me: true };

export const lecLabel = (n) => `${String(n).padStart(2, "0")}강`;

export function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v && typeof v === "object" ? v : fallback; } catch { return fallback; }
}
export function writeJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장 공간 없음 */ } }

/** 책갈피 켜고 끄기 — 새 객체를 돌려준다 */
export function toggleBm(bm, id, now = Date.now()) {
  const next = { ...bm };
  if (next[id]) delete next[id]; else next[id] = now;
  return next;
}

/** 책갈피를 주제별로 — 주제 순서대로, 주제 안에서는 단락 순서대로. 지금 데이터에 없는 id는 버린다 */
export function groupBookmarks(bm, topics) {
  const out = [];
  for (const t of topics) {
    const items = t.bg.filter((b) => bm[b.id]);
    if (items.length) out.push({ topic: t, items });
  }
  return out;
}

/** 꾸러미가 바뀌었는지 보는 지문 */
export const bundlesHash = (bundles) => bundles.map((b) => b.text.trim()).join("␞");

/**
 * summary · help · fight 버튼을 눌렀을 때 할 일.
 *  - summary: 언제나 새로 정리 → 동의 절차
 *  - help: 지금 꾸러미로 동의한 정리가 있으면 바로 보충, 없으면 정리부터(동의하면 이어서 보충)
 *  - fight: 정리가 있어도 「이 정리로 반박할까요?」를 다시 묻고(동의 절차), 없으면 정리부터 → 동의하면 반박
 * 돌려주는 것: { run: 부를 모드 | null, reask: 지금 정리를 다시 물을지, pending: 동의 뒤 이어 할 모드 }
 */
export function plan(btn, sum, hash) {
  const fresh = !!sum && sum.status === "agreed" && sum.hash === hash;
  if (btn === "help") return fresh ? { run: "help", reask: false, pending: null } : { run: "summary", reask: false, pending: "help" };
  if (btn === "fight") return fresh ? { run: null, reask: true, pending: "fight" } : { run: "summary", reask: false, pending: "fight" };
  return { run: "summary", reask: false, pending: null };
}

const TAG_RE = /(\[\d{1,2}강\]|\[보충\]|\(꾸러미\s?\d+(?:\s?[,·]\s?\d+)*\)|\*\*[^*\n]+\*\*)/u;

/** 한 줄 안의 꼬리표 · 굵게 → [{ k: "t"|"b"|"lec"|"sup"|"bun", x }] */
export function inlineParts(line) {
  return String(line).split(TAG_RE).filter((x) => x !== "").map((x) => {
    if (/^\[\d{1,2}강\]$/u.test(x)) return { k: "lec", x: x.slice(1, -1) };
    if (x === "[보충]") return { k: "sup", x: "보충" };
    if (/^\(꾸러미/u.test(x)) return { k: "bun", x: x.slice(1, -1) };
    if (/^\*\*.+\*\*$/u.test(x)) return { k: "b", x: x.slice(2, -2) };
    return { k: "t", x };
  });
}

/** AI 답 글 → 블록 [{ k: "h"|"li"|"ol"|"p", x, n? }] — "## 소제목", "- 항목", "1. 항목" */
export function parseAi(text) {
  const out = [];
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = line.match(/^#{1,4}\s+(.*)$/u))) out.push({ k: "h", x: m[1] });
    else if ((m = line.match(/^(\d{1,2})[.)]\s+(.*)$/u))) out.push({ k: "ol", n: +m[1], x: m[2] });
    else if ((m = line.match(/^[-*•]\s+(.*)$/u))) out.push({ k: "li", x: m[1] });
    else out.push({ k: "p", x: line });
  }
  return out;
}

/** 답 안의 출처 꼬리표 세기 — { lec: 강 꼬리표 수, sup: 보충 수 } */
export function countTags(text) {
  const s = String(text);
  return { lec: (s.match(/\[\d{1,2}강\]/gu) || []).length, sup: (s.match(/\[보충\]/gu) || []).length };
}

/** 주제 고르기 목록 — 강별 묶음 */
export function topicGroups(topics) {
  const m = new Map();
  for (const t of topics) { if (!m.has(t.l)) m.set(t.l, []); m.get(t.l).push(t); }
  return [...m.entries()].map(([l, list]) => ({ l, list }));
}

/** 씨앗으로 섞기(상기하기 🔀) — 같은 씨앗이면 같은 순서 */
export function shuffled(list, seed) {
  const a = list.slice();
  let s = (seed >>> 0) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
