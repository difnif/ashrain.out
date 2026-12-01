// ashrain.out — 개념 카드 「📘 교과서 정의」 단락 (lib/conceptDefs.js)
//   글은 저장소의 defgen/ 생성기가 학기마다 public/concept-defs/<학기>.json 으로 만든다(DB 에는 넣지 않는다 — PR 로 고치고 머지하면 반영).
//   개념 화면(ConceptViewer)이 개념을 열 때 그 학기 파일을 한 번 받아 두고, 그 개념의 단락을 본문에 끼운다.
//   자리: 앞 네 단락 안의 「핵심 정의」 단락들(정의 단락 또는 이름이 「핵심 정의」인 글 단락) 바로 뒤 → 없으면 「왜 필요할까?」 바로 뒤 → 그것도 없으면 첫 단락 뒤.
//   DB 단락에 src "def" 단락이 이미 있으면 그쪽을 쓴다(파일 단락은 끼우지 않는다).
const WAIT = new Map();
const UNIT_RE = /^([emh][1-6]-[1-3])-\d{2}$/;

/** 개념 id 의 학기("m2-1-12" → "m2-1"), 아니면 null */
export const defUnitOf = (id) => (UNIT_RE.exec(String(id ?? "")) || [])[1] || null;

/** 그 학기 파일({ v, unit, count, items: { 개념 id: 단락 } }) — 없거나 못 받으면 null. 학기마다 한 번만 받는다. */
export function loadUnitDefs(unit) {
  if (!unit || typeof fetch !== "function") return Promise.resolve(null);
  if (!WAIT.has(unit)) {
    WAIT.set(unit, fetch(`/concept-defs/${unit}.json`, { cache: "no-cache" })
      .then((r) => (r.ok && /json/.test(r.headers.get("content-type") || "") ? r.json() : null))
      .then((j) => (j && j.items && typeof j.items === "object" ? j : null))
      .catch(() => null));
  }
  return WAIT.get(unit);
}

/** 개념 하나의 「교과서 정의」 단락(없으면 null) */
export async function defBlockFor(conceptId) {
  const f = await loadUnitDefs(defUnitOf(conceptId));
  const b = f?.items?.[conceptId];
  return b && b.type === "text" && Array.isArray(b.lines) ? b : null;
}

// 「핵심 정의」 단락 — 정의 단락(type definition)이거나, 글 단락이라도 이름이 「핵심 정의」인 것(중3 · 고등 개념에 많다)
const isCoreDef = (b) => b?.type === "definition" || /^핵심 정의/.test(String(b?.label || "").trim());

/** 단락을 끼울 자리(0부터 센 끼울 위치) */
export function defPosition(blocks) {
  const d0 = blocks.findIndex((b, i) => i < 4 && isCoreDef(b));
  if (d0 >= 0) {
    let i = d0;
    while (isCoreDef(blocks[i + 1])) i++;
    return i + 1;
  }
  const w = blocks.findIndex((b) => /왜 필요/.test(b?.label || ""));
  return w >= 0 ? w + 1 : Math.min(1, blocks.length);
}

/** 본문 단락 목록에 「교과서 정의」 단락을 끼운 새 목록 — 끼울 것이 없거나 이미 있으면 그대로 */
export function withDefBlock(blocks, def) {
  if (!def || !Array.isArray(blocks)) return blocks;
  if (blocks.some((b) => b?.src === "def" || b?.id === def.id)) return blocks;
  const at = defPosition(blocks);
  return [...blocks.slice(0, at), def, ...blocks.slice(at)];
}
