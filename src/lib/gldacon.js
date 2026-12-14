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

// ── 족보 ──
export const JBX_KEY = "gldacon.jbx.v1"; // + 버튼으로 만든 새 답안 { 문항 id: { title, text, at } }
const CITE_RE = /\[\[([^\]|]+)\|(\w+)\]\]/gu;

/** 답안 단락 → [{ k: "t", x } | { k: "c", x, f }] — [[인용·근거 글|각주 키]] */
export function jbParts(text) {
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
/** 한 답안에서 각주가 처음 나온 순서대로 1, 2, 3 … */
export function jbOrder(paras) {
  const order = [];
  for (const p of paras) for (const x of jbParts(p)) if (x.k === "c" && !order.includes(x.f)) order.push(x.f);
  return order;
}
export const jbBmId = (q, a, i) => `jb-${q}-${a}-${i}`;
/** 손글씨 분량 어림 — A4 한 쪽 ≈ 750자(한 줄 30자 × 25줄) */
export const jbPlain = (paras) => paras.map((p) => jbParts(p).map((x) => x.x).join("").replace(/\*\*|==/g, "")).join("");
export const a4Pages = (chars) => Math.round((chars / 750) * 10) / 10;

/** AI 새 답안 글 → { title, paras: [{ x, tags }] } — 꼬리표 [N강] · [코퍼스] · [보충] */
export function draftParts(text) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  let title = "";
  const body = [];
  for (const raw of lines) {
    const l = raw.trim();
    const m = l.match(/^제목\s*[:：]\s*(.*)$/u);
    if (m && !title) { title = m[1].trim(); continue; }
    body.push(raw);
  }
  const paras = body.join("\n").split(/\n\s*\n/u).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  return { title, paras };
}
/** 문장 단위로 나누고, 꼬리표가 붙은 문장을 표시 — [{ x, tag: null | { k: "lec", n } | { k: "cor" } | { k: "sup" } }] */
export function tagSentences(para) {
  const out = [];
  const re = /[^.!?。]*?(?:[.!?。]+(?:\s*\[(?:\d{1,2}강|코퍼스|보충)\])*|\[(?:\d{1,2}강|코퍼스|보충)\](?:\s*\[(?:\d{1,2}강|코퍼스|보충)\])*|$)/gu;
  for (const m of String(para).matchAll(re)) {
    const seg = m[0];
    if (!seg.trim()) continue;
    const tags = [...seg.matchAll(/\[(\d{1,2})강\]|\[(코퍼스)\]|\[(보충)\]/gu)].map((t) => (t[1] ? { k: "lec", n: +t[1] } : t[2] ? { k: "cor" } : { k: "sup" }));
    out.push({ x: seg.replace(/\s*\[(?:\d{1,2}강|코퍼스|보충)\]/gu, ""), tags });
  }
  return out;
}

// ── 생각하기: 붙여넣기 · 파일 → 꾸러미 ──
/** 긴 글을 꾸러미로 — 빈 줄(없으면 줄바꿈) 기준 단락, 너무 긴 단락은 문장 경계에서 max자 이하로, 너무 짧은 단락은 앞과 합침 */
export function splitBundles(text, max = 600, room = 30) {
  const src = String(text).replace(/\r/g, "").trim();
  if (!src) return [];
  let paras = src.split(/\n\s*\n/u);
  if (paras.length === 1) paras = src.split("\n");
  paras = paras.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const out = [];
  for (const p of paras) {
    if (p.length <= max) {
      if (out.length && p.length < 40 && out[out.length - 1].length + p.length + 1 <= max) out[out.length - 1] += ` ${p}`;
      else out.push(p);
      continue;
    }
    let cur = "";
    for (const s of p.match(/[^.!?。]+[.!?。]*\s*/gu) || [p]) {
      if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ""; }
      if (s.length > max) { for (let i = 0; i < s.length; i += max) out.push(s.slice(i, i + max).trim()); continue; }
      cur += s;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out.slice(0, Math.max(0, room));
}

/** .docx(zip) → 글. 브라우저 · Node 의 DecompressionStream("deflate-raw") 사용, 외부 라이브러리 없음 */
export async function docxText(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("워드 파일(.docx)이 아니에요");
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), cmtLen = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + cmtLen;
    if (name !== "word/document.xml") continue;
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    const data = u8.subarray(start, start + size);
    let xmlBytes;
    if (method === 0) xmlBytes = data;
    else if (method === 8) {
      const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      xmlBytes = new Uint8Array(await new Response(ds).arrayBuffer());
    } else throw new Error("이 압축 방식의 워드 파일은 읽지 못해요");
    return xmlToText(dec.decode(xmlBytes));
  }
  throw new Error("워드 본문을 찾지 못했어요");
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export function xmlToText(xml) {
  return String(xml)
    .replace(/<w:tab\/>/g, " ").replace(/<w:br\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ENT[e]).replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/\n{3,}/g, "\n\n").trim();
}
