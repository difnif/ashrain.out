// src/shared/qa/tasks.js — 정반합: 단계 · 응용 과제 · 보기 섞기 (같은 입력이면 늘 같은 결과 — 기록과 다시 맞춰 볼 수 있게)
import { TYPES } from "./format.js";

export const STAGES = [
  { k: "cog", name: "인지", note: "글과 표 · 그래프를 그대로 읽어 냈는지" },
  { k: "comp", name: "이해", note: "맥락과 내용을 조금 더 깊이 이해했는지" },
  { k: "apply", name: "응용", note: "알맞은 질문을 고르고, 고른 이유를 적기" },
  { k: "solve", name: "풀이", note: "질문을 스스로 만들어 내기" },
  { k: "research", name: "연구", note: "예상 밖의 답에 맞춰 질문을 이어 가기" },
];

export const TYPE_INFO = {
  정: { name: "정", tag: "수용 · 확장", role: "세미나적 질문",
    prompt: "이 내용을 받아들이고, 더 구체적으로 파고들거나 아는 범위를 넓히려 해요.",
    write: "받아들인 내용을 더 구체적으로 묻거나, 아는 범위를 넓히는 질문" },
  반: { name: "반", tag: "반례 · 근원", role: "토론적 질문",
    prompt: "이 내용에 반례를 들거나 더 근본적인 전제를 물어, 따져 보려 해요.",
    write: "반례를 들거나 밑바탕의 전제를 묻는, 따져 보는 질문" },
  합: { name: "합", tag: "재해석 · 새 가능성", role: "토의적 질문",
    prompt: "이 내용을 다르게 해석하거나, 새로운 가능성을 열어 보려 해요.",
    write: "내용을 다르게 해석하거나 새로운 가능성을 여는 질문" },
};

// 문자열 씨앗 → 0~1 난수 (FNV-1a → mulberry32)
export function rng(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 통과 기준 — 3문항이면 2개
export const passN = (n) => Math.ceil((n * 2) / 3);

// 인지 · 이해: i번째 문항의 보기 순서(원래 보기 번호의 배열)
export function checkOrder(unit, sec, i, round = 0) {
  return shuffle(unit.checks[sec][i].opts.map((_, k) => k), rng(`${unit.id}|${sec}|${i}|${round}`));
}

// 응용: 유형 하나에 보기 넷 — 그 유형의 좋은 질문(답) · 그 유형의 아쉬운 질문 · 다른 두 유형의 좋은 질문
export function applyTask(unit, type, round = 0) {
  const r = rng(`${unit.id}|apply|${type}|${round}`);
  const of = (t, fit) => unit.qs.filter((q) => q.type === t && !!q.fit === fit);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const good = of(type, true);
  const answer = good[round % good.length];
  const opts = shuffle([answer, pick(of(type, false)), ...TYPES.filter((t) => t !== type).map((t) => pick(of(t, true)))], r);
  return { type, answer: answer.id, opts };
}

// 단원 진행(prog)에서 지금 열려 있는 가장 높은 단계 번호 (0 인지 … 3 풀이)
export function openStage(prog) {
  if (!prog?.cog?.done) return 0;
  if (!prog?.comp?.done) return 1;
  if (!prog?.apply?.done) return 2;
  return 3;
}
