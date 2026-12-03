// 시록고 · 강의실 모니터 — 데모 원 60가지(합성 학생 60명의 달 기록)
// 아직 보고서를 만들지 않아 실제 코드 결이 없다. 그래서 그럴듯한 흐름 12갈래 × 5명 = 60명의 달 기록을 씨앗 난수로 만든다.
// 실제 학생 이름 · 기록은 쓰지 않는다(ashrain.out은 공개 저장소). 같은 코드면 언제나 같은 60명이다.
// 달 기록 모양은 codeline.js가 만드는 것과 같다: { label, nth, who, seen, S, dacc, R, vb, cum, prevCum }
//   S는 코드처럼 15분의 몇(합 15)으로 맞춘다. dacc(정답률 방향)는 고르는 데만 쓰이고 화면 어디에도 보이지 않는다.
import { TYPES, rband } from "../gyeokeon/gyPick.js";

/** 순우리말 이름 60(실제 수강생 이름과 겹치지 않게 고름) */
export const DEMO_NAMES = [
  "하늘", "바다", "가람", "나래", "보람", "누리", "다솜", "라온", "마루", "별하",
  "새봄", "솔빛", "아라", "여울", "온새", "윤슬", "은솔", "이슬", "자람", "초롱",
  "한결", "해솔", "미르", "빛나", "소담", "슬기", "아름", "예솔", "온유", "찬솔",
  "푸름", "한빛", "햇살", "가온", "고운", "그루", "나린", "노을", "늘봄", "단비",
  "도담", "로운", "마중", "모아", "벼리", "봄길", "시원", "아로", "여름", "우솔",
  "은별", "새길", "꽃님", "들레", "산들", "시내", "별님", "해나", "구름", "새벽",
];

/** 흐름 12갈래. arc(t) → 유형 무게(t = 0 첫 달 ~ 1 마지막 달) */
const W = (o) => TYPES.map((k) => o[k] || 0);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const DEMO_KINDS = [
  { key: "steady", label: "꾸준히 쌓는 결", months: [10, 22], vol: [0, 2], arc: () => W({ steady: 6, cue: 2, auto: 1 }) },
  { key: "rush2steady", label: "조급함이 차분해지는 결", months: [8, 18], vol: [2, 4], arc: (t) => mix(W({ rush: 6, shadow: 2, cross: 1 }), W({ steady: 5, cue: 2, rush: 1 }), t) },
  { key: "shadow", label: "그림자를 돌아보는 결", months: [6, 16], vol: [1, 3], arc: (t) => W({ shadow: 5, cue: 2 + 2 * t, evap: 1 }) },
  { key: "cross", label: "갈림길을 오가는 결", months: [6, 14], vol: [2, 5], arc: (t) => (Math.sin(t * 9) > 0 ? W({ cross: 5, evap: 2 }) : W({ cross: 3, steady: 3, cue: 1 })) },
  { key: "stubborn", label: "고집이 단서로 풀리는 결", months: [8, 20], vol: [1, 3], arc: (t) => mix(W({ stubborn: 6, rush: 1, shadow: 1 }), W({ stubborn: 2, cue: 5, steady: 1 }), t * t) },
  { key: "cue", label: "단서를 잘 잡는 결", months: [5, 15], vol: [0, 2], arc: () => W({ cue: 6, steady: 2, auto: 1 }) },
  { key: "evap", label: "배운 것이 날아가는 결", months: [4, 12], vol: [2, 4], arc: (t) => mix(W({ evap: 6, shadow: 2, shrink: 1 }), W({ evap: 3, steady: 3, cue: 1 }), t) },
  { key: "shrink", label: "움츠렸다 펴는 결", months: [6, 16], vol: [1, 4], arc: (t) => mix(W({ shrink: 6, evap: 1, shadow: 1 }), W({ steady: 4, cue: 3, shrink: 1 }), Math.min(1, t * 1.4)) },
  { key: "auto", label: "손에 익어 가는 결", months: [12, 28], vol: [0, 1], arc: (t) => mix(W({ steady: 4, cue: 2 }), W({ auto: 5, steady: 2 }), t) },
  { key: "flat", label: "아직 갈래가 없는 결", months: [3, 9], vol: [0, 2], arc: () => W({ steady: 1, cue: 1, cross: 1, rush: 1 }), flat: 0.45 },
  { key: "wave", label: "달마다 바뀌는 결", months: [8, 18], vol: [3, 5], arc: (t, r) => { const k = TYPES[Math.floor(r() * 9)]; return W({ [k]: 5, steady: 1 }); } },
  { key: "new", label: "이제 막 시작한 결", months: [1, 3], vol: [0, 3], arc: () => W({ cross: 2, rush: 2, steady: 2, cue: 1 }), flat: 0.3 },
];

/* xorshift — 같은 씨앗이면 같은 수열 */
const rng = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const seedOf = (s) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const between = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));

/** 무게 → 15분의 몇(합 15, 큰 나머지 차례) */
function quantize(w) {
  const sum = w.reduce((a, b) => a + b, 0) || 1, raw = w.map((v) => (v / sum) * 15), base = raw.map(Math.floor);
  let left = 15 - base.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
  return base;
}

/** 마지막 달 = 2026.11. k달이면 그 앞으로 거슬러 첫 달 */
function labelsBack(k, endY = 2026, endM = 11) {
  const out = []; let y = endY, m = endM;
  for (let j = 0; j < k; j++) { out.unshift(`${y}.${m}`); m--; if (m === 0) { m = 12; y--; } }
  return out;
}
const GRADES = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"];

function makeStudent(idx) {
  const kind = DEMO_KINDS[idx % DEMO_KINDS.length], variant = Math.floor(idx / DEMO_KINDS.length);
  const name = DEMO_NAMES[idx];
  const r = rng(seedOf("데모원|" + name + "|" + kind.key + "|" + variant));
  const k = between(r, kind.months);
  const labels = labelsBack(k, 2026, 11 - (variant % 2));   // 반은 10월에 끝나 달이 섞이게
  const baseN = 80 + Math.floor(r() * 9) * 40;                   // 한 달 문항 80~400
  const pP = 0.55 + r() * 0.35;                                  // 박재우 선생님 관측 몫
  const ns = [];
  for (let j = 0; j < k; j++) {
    const swing = 0.12 + 0.11 * between(r, kind.vol);
    ns.push(Math.max(10, Math.round(baseN * (1 + (r() - 0.5) * 2 * swing) * (j === 0 ? 0.6 : 1))));
  }
  const med = [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)];
  let cum = Math.round(r() * 3) * 100 * (variant >= 3 ? 4 : 0);   // 몇 명은 앞서 쌓아 둔 문항이 있다(원이 처음부터 조금 크다)
  const months = [];
  for (let j = 0; j < k; j++) {
    const t = k === 1 ? 1 : j / (k - 1);
    let w = kind.arc(t, r).map((v) => Math.max(0, v * (0.7 + r() * 0.6) + (r() < 0.25 ? r() * 2 : 0)));
    let digits;
    if (kind.flat && r() < kind.flat) digits = r() < 0.6 ? [2, 2, 2, 2, 2, 2, 2, 2, 2] : (() => { const a = Math.floor(r() * 9), b = (a + 1 + Math.floor(r() * 8)) % 9, d = Array(9).fill(0); d[a] = 6; d[b] = 6; d[(b + 2) % 9 === a ? (b + 3) % 9 : (b + 2) % 9] = 3; return d; })();
    else digits = quantize(w);
    const S = {}; TYPES.forEach((key, i) => { S[key] = digits[i] / 15; });
    const u = r(), who = j === 0 && r() < 0.5 ? "O" : u < pP ? "P" : u < pP + (1 - pP) * 0.35 ? "O" : u < pP + (1 - pP) * 0.65 ? "AI" : "E";
    const prevCum = cum;
    cum += ns[j];
    months.push({
      label: labels[j], nth: j + 1, who, seen: who === "E" ? (r() < 0.3 ? 1 : 0) : (r() < 0.93 ? 1 : 0),
      S, digits: digits.map((d) => d.toString(16).toUpperCase()).join(""),
      dacc: j === 0 ? 0 : pick(r, [-1, 0, 1, 1]), R: rband(ns[j], med), vb: Math.min(5, between(r, kind.vol)),
      n: ns[j], cum, prevCum,
    });
  }
  return { id: `D${String(idx + 1).padStart(2, "0")}`, name, grade: pick(r, GRADES), kind: kind.key, kindLabel: kind.label, months };
}

/** 데모 학생 60명(흐름 12갈래 × 5) */
export const DEMO_CIRCLES = Array.from({ length: 60 }, (_, i) => makeStudent(i));
