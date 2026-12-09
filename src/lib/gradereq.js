// ashrain.out — 선생님께 채점 요청(학생이 푼 프린트를 쪽마다 찍어 보내면 강사도구에 바로 매겨져 돌아온다) — 순수 부분 (2026-12-09)
// 서버(api/_lib/gradereq.js) · 학생 화면(pages/photo/AskGrade.jsx) · 강사도구 · 시험이 같이 쓴다. DOM · 네트워크 없음.
//
// 흐름(Park 12-09): 채점 요청 → 학생 이름 입력 → 프린트 코드 입력(없으면 프린트 이름 — 모의고사 · 매쓰플랫 변환 프린트) → 확인
//   → 사진 여러 장(연속 스캔 · 앨범 · PDF — 쪽 칸 없이 순서 상관없이, 문제지든 답안지든) 올리기(그동안 서버가 강사도구의 학생 이름 · 코드 · 비슷한 프린트 이름을 미리 맞대 봄) → 확인
//   → 자동 채점(강사도구 judge 그대로) · 강사도구에 바로 반영 → 결과.
// 학생 확인 = 2중 대조: 입력한 이름 = 종이 1쪽 맨 위에 적힌 이름(AI 가 읽음) = 강사도구에 등록된 학생 이름. 셋이 맞으면 바로 등록,
//   아니면 「보류」로 두고 강사도구 「채점 요청」 탭에서 선생님이 학생을 골라 넣는다(자동 채점 결과는 그대로 쓴다).
// 원칙: 모르면 쓰지 않는다 — 글씨가 애매하거나 · 다르게 읽힐 수도 있는데 그게 정답이면 · 단위만 다르거나 · 서술형이면 「선생님 확인」으로 남기고
//   강사도구에는 매기지 않는다(그 문항은 채점 화면에 안 매김으로 남아 선생님이 매긴다). 답을 AI 에게 알려 주지 않는다(학생 글씨만 옮겨 적게).
import { judge } from "../apps/seirocco/tt/logic.js";

export const REQ_MAX_SHOTS = 30;             // 한 요청에 올리는 사진 수 상한(문제지 + 서답형 답안지까지)
export const REQ_DAILY_PAGES = 0;            // 하루에 읽는 사진 수(학생 한 명) 상한 — 0 = 없음(Park 12-09: 학생당 한도 없앰. 쓴 양은 ai_calls 에 남음)
export const A4_PT = { w: 595.3, h: 841.9 }; // 문항 자리(bbox)는 PDF pt(왼쪽 위 원점) — 쪽 크기를 모르면 A4 세로로 본다

export const RESULT_KO = { O: "맞음", X: "틀림", U: "안 풂", "?": "선생님 확인" };

/** 이름 맞대기 꼴 — 빈칸 · 점 · 괄호 꼬리 빼고(「김 지민」 = 「김지민」) */
export const normName = (s) => String(s || "").normalize("NFC").replace(/\(.*?\)/g, "").replace(/[\s·.\-_]/g, "").trim();
export const sameName = (a, b) => !!normName(a) && normName(a) === normName(b);

/** 프린트 이름 비슷함(0~1) — 빈칸 · 기호를 빼고 같으면 1, 한쪽이 다른 쪽을 품으면 길이 비율로, 아니면 두 글자 묶음(Dice) */
export function titleScore(q, t) {
  const n = (x) => String(x || "").normalize("NFC").toLowerCase().replace(/[\s\-_·.,()\[\]「」『』<>:~!?'"]/g, "");
  const a = n(q), b = n(t);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (b.includes(a) || a.includes(b)) return 0.6 + 0.35 * (Math.min(a.length, b.length) / Math.max(a.length, b.length));
  const bg = (x) => { const m = new Map(); for (let i = 0; i < x.length - 1; i++) { const k = x.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const A = bg(a), B = bg(b);
  let hit = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const v of B.values()) nb += v;
  for (const [k, v] of A) hit += Math.min(v, B.get(k) || 0);
  return na + nb ? (2 * hit) / (na + nb) : 0;
}
/** 프린트 이름으로 찾기 — prints [{id, title, sub}] → 비슷한 순 상위 max개(0.3 아래는 버림). boost(print) 는 더할 점수(그 학생에게 낸 프린트 등) */
export function titleMatches(q, prints, { max = 6, boost = () => 0 } = {}) {
  return prints.map((p) => ({ p, s: Math.max(titleScore(q, p.title), titleScore(q, `${p.title} ${p.sub || ""}`)) + boost(p) }))
    .filter((x) => x.s >= 0.3).sort((x, y) => y.s - x.s).slice(0, max).map((x) => ({ ...x.p, score: Math.round(x.s * 100) / 100 }));
}

/** 정답이 기계로 맞댈 만한 꼴인지 — 기호 · 수 · 짧은 식 · 단위. 문장으로 된 답(서술형)은 선생님이 본다 */
export function autoable(key) {
  const k = String(key || "").trim();
  if (!k || k.length > 24 || /\n/.test(k)) return false;
  const words = (k.match(/[가-힣]+/g) || []).join("");
  const UNITW = /^(가지|개|명|번째|번|장|권|마리|자루|송이|대|살|쪽|점|배|도|세트|상자|컵|병|봉지|줄|칸|층|회|씩|시간|시|분|초|일|주|개월|달|년|원|또는)+$/;
  return !words || UNITW.test(words);
}

/**
 * 읽은 답 하나 → 결과. item { seq, label, answer(정답) } · read { seq, answer, blank, sure, alt[] } | undefined
 * → { result: "O" | "X" | "U" | "?", why }
 */
export function decide(item, read) {
  if (!read) return { result: "?", why: "사진에서 이 문항을 찾지 못했어요" };
  if (read.blank) return { result: "U", why: "답을 쓰지 않았어요" };
  const given = String(read.answer || "").trim();
  if (!given) return { result: "?", why: "답을 읽지 못했어요" };
  if (read.sure === false) return { result: "?", why: "글씨를 확실히 읽지 못했어요" };
  const key = String(item.answer || "").trim();
  if (!key) return { result: "?", why: "정답이 등록되지 않은 문항이에요" };
  if (!autoable(key)) return { result: "?", why: "서술형이라 선생님이 봐요" };
  const j = judge(key, given);
  if (j.result === "?") return { result: "?", why: j.why || "선생님이 봐요" };
  if (j.result === "O") return { result: "O", why: "" };
  if (j.result === "X") {
    // 다르게 읽힐 수 있는 글씨인데 그쪽이 정답이면 틀림으로 적지 않는다
    for (const a of read.alt || []) if (judge(key, a).result === "O") return { result: "?", why: `「${given}」인지 「${a}」인지 애매해요` };
    return { result: "X", why: "" };
  }
  return { result: "?", why: "선생님이 봐요" };
}

/** 이번에 매길 문항들 · 문제지에서 그 문항이 있는 쪽(안내용 — 사진은 쪽 칸 없이 몇 장이든). items [{ seq, label, page }] · targets(다시 풀기 차의 문항 seq) · pages(프린트 쪽 수) */
export function planOf(items, { targets = null, pages = 0 } = {}) {
  const want = targets && targets.length ? items.filter((it) => targets.includes(it.seq)) : items.slice();
  const known = want.every((it) => Number.isInteger(it.page) && it.page >= 1);
  const total = Math.max(1, Math.min(60, Number(pages) || Math.max(1, ...items.map((it) => it.page || 1))));
  // 1쪽은 늘 — 맨 위에 적힌 이름으로 학생을 2중 대조
  const need = known ? [...new Set([1, ...want.map((it) => it.page)])].sort((a, b) => a - b) : Array.from({ length: total }, (_, k) => k + 1);
  return { items: want, pages: need, known };
}

/** 한 쪽에서 읽을 문항 — 자리를 아는 프린트면 그 쪽 문항만, 모르면 전부 */
export function itemsOnPage(plan, page) {
  return plan.known ? plan.items.filter((it) => it.page === page) : plan.items;
}

/** 문항 자리(pt) → 「가로 12~48% · 세로 20~35%」 (AI 에게 어디를 볼지) */
export function regionText(bbox, size = A4_PT) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return "";
  const p = (v, d) => Math.max(0, Math.min(100, Math.round((Number(v) / d) * 100)));
  return `가로 ${p(bbox[0], size.w)}~${p(bbox[2], size.w)}% · 세로 ${p(bbox[1], size.h)}~${p(bbox[3], size.h)}%`;
}

/** AI 에게 보낼 지시(사진 한 장) — 정답은 넣지 않는다. 사진은 문제지의 어느 쪽이든 · 서답형 답안지든 되므로 이번 문항 전부를 주고 「보이는 것만」 */
export function shotPrompt(code, list) {
  const lines = !list.length ? ["- (이번에 매길 문항이 없어요 — 이름 · 코드 · 제목만 읽어요)"]
    : list.map((it) => `- seq ${it.seq} · 문항 「${it.label || it.seq}」${it.choice ? " · 객관식" : ""}${Number.isInteger(it.page) ? ` · 문제지 ${it.page}쪽` : ""}`);
  // 예시 숫자를 넣지 않는다(읽는 쪽이 예시에 끌려가지 않게)
  return [
    `학생이 풀어서 낸 수학 프린트(코드 ${code})를 찍은 사진 한 장이에요. 문제지의 어느 쪽일 수도, 따로 낸 답안지(서답형 답안지 · 답 칸만 있는 종이)일 수도 있어요.`,
    "아래 문항 가운데 「이 사진에 보이는 문항」만, 학생이 적은 「최종 답」을 그대로 옮겨 적어 주세요.",
    "",
    ...lines,
    "",
    "규칙",
    "- 문제를 직접 풀지 마세요. 정답을 짐작해 고쳐 쓰지 마세요. 학생 글씨에 있는 그대로만 옮겨요.",
    "- 풀이 과정이 아니라 답 칸 · 밑줄 · 「답:」 옆 · 마지막에 쓴 답을 옮겨요. 지운 것 · 줄 그은 것은 빼요.",
    "- 서술형(풀이를 쓰는 문항)은 마지막에 낸 답(결론)을 옮겨요.",
    "- 객관식은 학생이 쓰거나 동그라미 친 번호를 ①②③④⑤ 기호로 적어요(여러 개면 쉼표로).",
    "- 분수는 「분자/분모」, 대분수는 「자연수 분자/분모」, 거듭제곱은 「밑^지수」 꼴로. 단위를 썼으면 단위도 그대로.",
    "- 문항은 보이는데 답을 안 썼으면 blank: true. 글씨가 애매하면 sure: false 로 두고, 다르게 읽힐 수 있는 후보를 alt 에 적어요.",
    "- 이 사진에 안 보이는 문항은 적지 마세요(다른 사진에 있어요). 목록에 없는 문항도 적지 마세요.",
    "- 사진 오른쪽 위의 「코드 XXX-XXX」를 읽을 수 있으면 code 에 6글자로(하이픈 없이). 다른 프린트로 보이면 other_print: true.",
    "- 맨 위 제목(프린트 이름)을 읽을 수 있으면 title 에 그대로. 쪽 번호가 보이면 page_no 에 숫자로.",
    "- 맨 위 이름 칸(「이름」 옆 · 밑줄 위)이 보이면 학생이 손으로 쓴 이름을 name 에 그대로 옮겨요. 인쇄된 글자가 아니라 손글씨만. 애매하면 name_sure: false, 이름 칸이 없거나 비었으면 빈 칸.",
    "",
    'JSON 하나만: {"code":"","title":"","page_no":null,"name":"","name_sure":true,"other_print":false,"items":[{"seq":1,"answer":"","blank":false,"sure":true,"alt":[]}]}',
  ].join("\n");
}
/** (이전 이름) 한 쪽 지시 — 쪽 번호는 쓰지 않는다 */
export const readPrompt = (code, _page, list) => shotPrompt(code, list);

/** 올린 사진들 가운데 이름이 적힌 첫 사진(올린 순) → { name, sure } */
export function nameFrom(shots) {
  const s = (shots || []).filter((x) => !x.other && normName(x.name)).sort((a, b) => a.page - b.page)[0];
  return s ? { name: s.name, sure: s.name_sure !== false } : { name: "", sure: true };
}

/** 올린 사진들에서 찾은 문항 수(다른 프린트 사진 빼고) */
export const foundOf = (shots) => new Set((shots || []).filter((x) => !x.other).flatMap((x) => (x.reads || []).map((r) => r.seq))).size;

/** AI 응답(JSON) → 정리된 읽기 [{ seq, answer, blank, sure, alt[], found }] — 목록 밖 seq · 이상한 값은 버린다 */
export function cleanReads(raw, list) {
  const ok = new Set(list.map((it) => it.seq));
  const out = new Map();
  for (const r of Array.isArray(raw?.items) ? raw.items : []) {
    const seq = Number(r?.seq);
    if (!ok.has(seq) || out.has(seq)) continue;
    if (r.found === false) continue;
    out.set(seq, {
      seq,
      answer: String(r.answer ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
      blank: r.blank === true,
      sure: r.sure !== false,
      alt: (Array.isArray(r.alt) ? r.alt : []).map((a) => String(a ?? "").trim().slice(0, 120)).filter(Boolean).slice(0, 4),
    });
  }
  return [...out.values()];
}

/** 사진마다 읽은 것을 모아 문항마다 결과 — 같은 문항을 두 장에서 읽었으면 답을 쓴 쪽 · 확실한 쪽(문제지엔 빈칸, 답안지엔 답이면 답안지) */
export function resultsOf(plan, pageReads) {
  const best = new Map();
  for (const pr of pageReads || []) for (const r of pr.reads || []) {
    const prev = best.get(r.seq);
    if (!prev || (prev.blank && !r.blank) || (prev.sure === false && r.sure !== false)) best.set(r.seq, r);
  }
  return plan.items.map((it) => {
    const r = best.get(it.seq);
    const d = decide(it, r);
    return { seq: it.seq, label: it.label || String(it.seq), read: r ? (r.blank ? "" : r.answer) : "", result: d.result, why: d.why };
  });
}

/** 결과 → 강사도구에 적을 것(O · X · U 만 — 「?」는 선생님 몫) */
export const marksOf = (results) => results.filter((r) => ["O", "X", "U"].includes(r.result)).map((r) => ({ seq: r.seq, result: r.result, answer: r.read || "" }));

/** 학생 화면 요약 */
export function summaryOf(results) {
  const n = (k) => results.filter((r) => r.result === k).length;
  return { n: results.length, O: n("O"), X: n("X"), U: n("U"), check: n("?") };
}

/** 학생에게 보내는 결과 — 「(정답 cm · 적은 답 m)」 꼬리 · 「11인지 17인지」(한쪽이 정답)처럼 정답의 단서가 되는 까닭은 지운다. 선생님 기록에는 원문 그대로 */
export const studentWhy = (w) => (/인지 .*인지 애매/.test(String(w || "")) ? "글씨가 애매해서 선생님이 봐요"
  : String(w || "").replace(/\s*\([^)]*정답[^)]*\)/g, "").replace(/\s*—\s*값은 같아요/, "") || (w ? "선생님이 보고 매겨요" : ""));
export const forStudent = (results) => (results || []).map((r) => ({ seq: r.seq, label: r.label, read: r.read, result: r.result, why: r.result === "?" ? studentWhy(r.why) : "" }));

/**
 * 학생 2중 대조 — 입력한 이름(typed) · 종이 1쪽 맨 위에 적힌 이름(written, AI 가 읽음) · 강사도구 학생(found = 입력한 이름의 학생이 있는지)
 * → { ok, why }  ok 면 바로 등록, 아니면 보류(선생님이 학생을 골라 넣음)
 */
export function nameCheck({ typed, written, sure = true, found }) {
  if (!found) return { ok: false, why: `선생님 강사도구에 「${String(typed || "").trim()}」 학생이 없어요` };
  if (!normName(written)) return { ok: false, why: "종이 맨 위 이름 칸에 적힌 이름을 읽지 못했어요" };
  if (!sameName(typed, written)) return { ok: false, why: `종이에 적힌 이름이 「${String(written).trim()}」로 읽혀요 — 입력한 이름과 달라요` };
  if (sure === false) return { ok: false, why: "종이의 이름 글씨가 애매해요" };
  return { ok: true, why: "" };
}
