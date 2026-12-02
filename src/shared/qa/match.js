// src/shared/qa/match.js — 정반합 풀이 단계: 직접 쓴 질문을 그 단원의 질문 은행에서 찾기 (API · 모델 없이 브라우저에서)
// 후보가 한 단원의 질문 십여 개뿐이라 "순위"만 맞으면 된다. 글자 두 개씩 묶음(bigram)의 TF-IDF 코사인으로 순위를 매긴다.
//   · IDF는 같은 팩의 질문 전체를 바탕으로 — "~인가요", "~할까요" 같은 말끝은 저절로 가벼워진다
//   · 질문에 다른 표현(~)이 있으면 그중 가장 가까운 것으로 재고, 열쇠말(#)이 들어 있으면 조금 더한다
//   · 은행은 쉬운 말로 쓰여 있다. 쓴 사람이 한자어 · 전문 용어를 쓰면 TERMS로 쉬운 말을 덧붙여서 잰다
// 점수의 절댓값은 믿지 않는다(바꿔 말하면 0.05도 나온다). 가까운 셋을 보여 주고, 고르는 것은 사람이다 — 원문은 바꾸지 않는다.
// 응답이 쌓이면: 사람이 맞다고 고른 (쓴 문장 → 은행 질문) 짝을 그 질문의 다른 표현(~)으로, 자주 엇갈리는 낱말을 TERMS로 옮긴다.

export const norm = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");

// 용어 → 은행이 쓰는 쉬운 말
export const TERMS = [
  ["교란", "다른 것이 함께 바뀌어"], ["변수", "다른 원인"], ["재현", "되풀이 다시 해 본"], ["반증", "틀렸 없다는 증거 반례"],
  ["입증", "확인 보였"], ["증명", "확인 보였"], ["검증", "확인 걸러"], ["편향", "보고 싶은 것 기대가 찾으려던 치우침"],
  ["동어", "같은 말의 되풀이"], ["순환논", "같은 말의 되풀이"], ["조작", "고르거나 다듬 꾸며"], ["기원", "맨 처음 어디에서 생겼"],
  ["고갈", "바닥 아껴"], ["절약", "아껴"], ["관측", "본 보지 재"], ["존재", "있다 없다"], ["가설", "생각 설명"],
  ["전제", "바탕 깔고"], ["가정", "치고 바탕"], ["인과", "원인 때문"], ["일반화", "모든 넓혀"], ["정당", "옳았 괜찮"],
  ["타당", "옳았 맞"], ["윤리", "옳았 괜찮 해도 되"], ["기제", "어떻게 까닭"], ["메커니즘", "어떻게 까닭"], ["원리", "어떻게 까닭"],
  ["권위", "유명 명성 누가 말했"], ["우연", "원래 그냥"], ["예언", "미리 말한"], ["모순", "부딪 말이 안"], ["대안", "다른 설명 달리"],
  ["증거", "근거"], ["측정", "잰 재"], ["종간", "동물 사람"], ["부작용", "해로운"], ["형질", "특징"], ["돌연변이", "차이 틀리면"],
  ["진공", "빈 우주 빈 공간"], ["매질", "실어 나를 물질"], ["속도", "빠르기"], ["단일", "한 번 한 명"], ["실패", "못 만들었 못 찾은"],
  ["동의", "허락"], ["영구기관", "영원히 도는 기계"], ["감염", "옮"], ["점프", "뛰어오른"], ["깔끔", "너무 잘 맞"],
].map(([t, plain]) => [norm(t), plain]);
export const expand = (text) => { const n = norm(text); return text + TERMS.filter(([t]) => n.includes(t)).map(([, p]) => " " + p).join(""); };

function grams(s) {
  const n = norm(s), g = new Map();
  for (let i = 0; i < n.length - 1; i++) { const k = n.slice(i, i + 2); g.set(k, (g.get(k) || 0) + 1); }
  return g;
}

export const SHOW_MIN = 0.03;   // 이보다 낮으면 겹치는 것이 거의 없다 — 후보로 보여 주지 않는다
export const KEY_W = 0.15;      // 열쇠말이 모두 들어 있을 때 더하는 몫

export function makeMatcher(pool, background = pool) {
  const df = new Map();
  for (const q of background) for (const k of grams(q.q).keys()) df.set(k, (df.get(k) || 0) + 1);
  const N = Math.max(1, background.length);
  const idf = (k) => Math.log(1 + N / (1 + (df.get(k) || 0)));
  const vec = (s) => {
    const v = new Map(); let n2 = 0;
    for (const [k, c] of grams(s)) { const w = (1 + Math.log(c)) * idf(k); v.set(k, w); n2 += w * w; }
    return { v, n: Math.sqrt(n2) };
  };
  const cos = (a, b) => {
    if (!a.n || !b.n) return 0;
    const [s, l] = a.v.size < b.v.size ? [a.v, b.v] : [b.v, a.v];
    let dot = 0;
    for (const [k, w] of s) { const x = l.get(k); if (x) dot += w * x; }
    return dot / (a.n * b.n);
  };
  const items = pool.map((q) => ({ q, vecs: [q.q, ...(q.vars || [])].map(vec), keys: (q.keys || []).map(norm).filter(Boolean) }));

  return (text, k = 3) => {
    const full = expand(text), t = vec(full), nt = norm(full);
    return items.map((it) => {
      const c = Math.max(...it.vecs.map((v) => cos(t, v)));
      const hit = it.keys.length ? it.keys.filter((x) => nt.includes(x)).length / it.keys.length : 0;
      return { q: it.q, score: c + KEY_W * hit };
    }).sort((a, b) => b.score - a.score).slice(0, k);
  };
}
