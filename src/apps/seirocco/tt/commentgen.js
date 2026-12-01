// 강사 코멘트 — 규칙(인사말 · 맺음말 · 어조 · 부르는 말 · 쓰지 않을 말)에 맞춰 숫자로 초안을 짓고, 강사가 고친다. (순수 함수, LLM 없음)
// 시험: tests/ttreport.test.mjs
import { gradeWords } from "./curriculum.js";

export const DEFAULT_RULES = {
  greeting: "안녕하세요, 매쓰스퀘어 수학학원 박재우입니다.",
  closing: "앞으로도 많은 관심과 격려 부탁드립니다.\n감사합니다.",
  tone: "formal",                 // formal = 합니다체, soft = 해요체
  call: "given",                  // given = 「도원이」, full = 「김도원 학생」
  avoid: ["등급", "석차", "전국 평균", "1등", "꼴찌"],
  parts: { scope: true, volume: true, fixed: true, strong: true, weak: true, next: true, home: true },
  next: "",                       // 다음 달 계획 문장(비우면 기본 문장)
  home: "",                       // 가정에 드리는 부탁(비우면 기본 문장)
};
export const PART_LABELS = { scope: "공부한 범위(몇 단원부터 몇 단원까지)", volume: "학습량 · 처음 정답률", fixed: "틀린 뒤 고친 것", strong: "안정적인 단원", weak: "다지는 단원", next: "다음 달 계획", home: "가정에 부탁" };
export const mergeRules = (r) => ({ ...DEFAULT_RULES, ...(r || {}), parts: { ...DEFAULT_RULES.parts, ...((r && r.parts) || {}) }, avoid: Array.isArray(r?.avoid) ? r.avoid : DEFAULT_RULES.avoid });

// 받침 — 조사 고르기
const hasFinal = (s) => { const c = String(s || "").trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
const J = (w, a, b) => w + (hasFinal(w) ? a : b);                     // J("도원이", "은", "는")
export function callName(full, how = "given") {
  const n = String(full || "").trim();
  if (!n) return "학생";
  if (how === "full") return `${n} 학생`;
  const g = n.length >= 3 ? n.slice(1) : n;
  return hasFinal(g) ? g + "이" : g;
}
const fill = (s, v) => String(s || "").replace(/\{(학생|이름|달)\}/g, (_, k) => v[k] ?? "");

// 문장 한 줄 — 어조 두 가지
const T = (formal, soft) => ({ formal, soft });

// 공부한 범위 한 문장 — 「11월에는 6학년 2학기 4단원 비례식과 비례배분부터 5단원 원의 넓이까지 공부했습니다.」
// 전부 늘어놓지 않고 학기마다 처음 · 끝 단원만(초등은 단원 번호도). 학기가 둘이면 많이 한 쪽을 먼저, 다른 쪽은 「…도 함께」.
// 학생과 같은 학교급이면 「초등학교 · 중학교」를 줄인다(학생 학년을 모르면 다 적는다). 단원을 모르는 학기는 「… 과정」. summary.range 가 없으면 많이 낸 단원 셋.
// d = {month, grade: 학생 학년(「초6」), summary}
export function scopeSentence(d, tone = "formal") {
  const s = d.summary || {}, mon = d.month || "이번 달";
  const sch = (/^(초|중|고)/.exec(String(d.grade || "")) || [])[1] || "";
  const end = (f, x) => (tone === "soft" ? x : f);
  const rs = [...(s.range || [])].sort((a, b) => b.pct - a.pct).map((r) => {
    const el = r.g.startsWith("초"), w = gradeWords(r.g, true), W = sch && r.g.startsWith(sch) ? w.replace(/^\S+\s/, "") : w;
    const u = (x) => (el ? `${x.no}단원 ${x.unit}` : x.unit);
    if (!r.from || !r.to) return { text: `${W} 과정`, one: true };       // 단원을 모르는 학기 — 「4학년 1학기 과정」
    return r.from.no === r.to.no ? { text: `${W} ${u(r.from)}${el ? "" : " 단원"}`, one: true } : { text: `${W} ${u(r.from)}부터 ${u(r.to)}까지`, one: false };
  });
  if (rs.length) {
    const a = rs[0].one ? J(rs[0].text, "을", "를") : rs[0].text;
    if (rs.length === 1) return `${mon}에는 ${a} ${end("공부했습니다.", "공부했어요.")}`;
    return `${mon}에는 ${a} 공부했고, ${rs.slice(1).map((x) => x.text).join(", ")}도 함께 ${end("공부했습니다.", "공부했어요.")}`;
  }
  const top = (s.types || []).filter((t) => t.n > 0).slice(0, 3).map((t) => t.name);
  return top.length ? `${mon}에는 ${top.join(", ")} 단원을 중심으로 ${end("공부했습니다.", "공부했어요.")}` : "";
}
// 코멘트에 「공부한 범위」 문장만 넣기 — 이미 같은 문장이 있으면 그대로, 「…에는 … 공부했…」 문장이 있으면 바꾸고, 없으면 인사말 다음 문단 앞에
export function putScope(comment, sentence) {
  const c = String(comment || "");
  if (!sentence || c.includes(sentence)) return c;
  const re = /[^\n.!?]*월에는[^\n]*?공부했(?:습니다|어요)\./;
  if (re.test(c)) return c.replace(re, sentence);
  const ps = c.split(/\n{2,}/);
  if (!c.trim()) return sentence;
  if (ps.length === 1) return `${c.trim()}\n\n${sentence}`;
  ps[1] = `${sentence} ${ps[1]}`;
  return ps.join("\n\n");
}

// d = {name, grade: 학생 학년, month(「11월」), summary, extDetail:{단원: [{name, rate}]}, excerpts: false면 보고서에 풀이 발췌가 없음}
export function draftComment(d, rules0) {
  const R = mergeRules(rules0);
  const s = d.summary || {};
  const who = callName(d.name, R.call);
  const tone = R.tone === "soft" ? "soft" : "formal";
  const types = (s.types || []).filter((t) => t.n > 0);
  const total = types.reduce((a, t) => a + t.n, 0) || 1;
  const big = (t) => t.n >= Math.max(5, total * 0.03);
  const P = [[], [], []];                                                 // 문단 셋: 이번 달 · 단원 · 다음 달
  const say = (i, t) => P[i].push(t[tone]);
  const mon = d.month || "이번 달";
  // 공부한 범위 — 몇 단원부터 몇 단원까지(학년 · 학기 단원표로 자동)
  if (R.parts.scope) { const sc = scopeSentence({ month: mon, grade: d.grade, summary: s }, tone); if (sc) P[0].push(sc); }
  const v = s.vol?.total || 0;
  const r1 = s.rates?.all ?? s.rates?.first ?? s.rates?.ext ?? null;
  if (R.parts.volume && v) {
    say(0, r1 != null
      ? T(`이번 기간 동안 모두 ${v.toLocaleString("ko-KR")}문항을 풀었고, 처음 풀 때 맞힌 비율은 ${r1}%였습니다.`, `이번 기간 동안 모두 ${v.toLocaleString("ko-KR")}문항을 풀었고, 처음 풀 때 맞힌 비율은 ${r1}%였어요.`)
      : T(`이번 기간 동안 모두 ${v.toLocaleString("ko-KR")}문항을 풀었습니다.`, `이번 기간 동안 모두 ${v.toLocaleString("ko-KR")}문항을 풀었어요.`));
  }
  const w1 = s.rates?.wrong1 || 0, fx = s.rates?.fixedN || 0;
  if (R.parts.fixed && w1 >= 3) {
    say(0, fx
      ? T(`처음에 틀린 ${w1}문항 가운데 ${fx}문항은 다시 풀며 스스로 고쳤습니다.`, `처음에 틀린 ${w1}문항 가운데 ${fx}문항은 다시 풀며 스스로 고쳤어요.`)
      : T(`처음에 틀린 ${w1}문항은 다음 시간에 다시 풀어 보며 고쳐 가겠습니다.`, `처음에 틀린 ${w1}문항은 다음 시간에 다시 풀어 보며 고쳐 갈게요.`));
  }
  const ranked = types.filter(big).map((t) => ({ ...t, acc: 100 - t.rate }));
  const strong = [...ranked].sort((a, b) => b.acc - a.acc || b.n - a.n)[0];
  const weak = [...ranked].sort((a, b) => a.acc - b.acc || b.n - a.n)[0];
  if (R.parts.strong && strong && strong.acc >= 80) {
    say(1, T(`${strong.name} 단원은 실수가 적어 안정적으로 다져지고 있습니다.`, `${strong.name} 단원은 실수가 적어 안정적으로 다져지고 있어요.`));
  }
  if (R.parts.weak && weak && weak !== strong && weak.acc < 80) {
    say(1, T(`${weak.name} 단원은 아직 다지는 중이라 다음 달 프린트에 다시 섞어 내겠습니다.`, `${weak.name} 단원은 아직 다지는 중이라 다음 달 프린트에 다시 섞어 낼게요.`));
    const sub = (d.extDetail?.[weak.name] || Object.entries(d.extDetail || {}).find(([k]) => k.startsWith(weak.name + " "))?.[1] || [])
      .filter((x) => x.rate < 60).sort((a, b) => a.rate - b.rate).slice(0, 2).map((x) => `「${x.name}」`);
    if (sub.length) say(1, T(`특히 ${sub.join(", ")} 유형을 한 번 더 살펴보겠습니다.`, `특히 ${sub.join(", ")} 유형을 한 번 더 살펴볼게요.`));
  }
  if (R.parts.next) say(2, R.next ? { formal: R.next, soft: R.next } : T("다음 달에도 틀린 문제는 바로 답을 알려 주기보다 다시 풀어 보게 하는 흐름을 이어 가겠습니다.", "다음 달에도 틀린 문제는 바로 답을 알려 주기보다 다시 풀어 보게 하는 흐름을 이어 갈게요."));
  // 가정에 부탁 — 보고서에 풀이 발췌가 없으면(d.excerpts === false) 발췌 이야기를 하지 않는다
  if (R.parts.home) say(2, R.home ? { formal: R.home, soft: R.home } : d.excerpts === false
    ? T(`가정에서는 이번 달에 공부한 단원에서 한 문제를 골라 ${J(who, "이", "가")} 어떻게 풀었는지 설명해 보게 해 주시면 큰 도움이 됩니다.`, `가정에서는 이번 달에 공부한 단원에서 한 문제를 골라 ${J(who, "이", "가")} 어떻게 풀었는지 설명해 보게 해 주시면 큰 도움이 돼요.`)
    : T(`가정에서는 보고서의 풀이 발췌를 ${J(who, "과", "와")} 함께 보시며 어떻게 생각했는지 물어봐 주시면 큰 도움이 됩니다.`, `가정에서는 보고서의 풀이 발췌를 ${J(who, "과", "와")} 함께 보시며 어떻게 생각했는지 물어봐 주시면 큰 도움이 돼요.`));
  // 쓰지 않을 말이 든 문장은 뺀다
  const bad = (x) => findAvoid(x, R.avoid).length > 0;
  const vars = { 학생: who, 이름: d.name || "", 달: mon };
  const paras = P.map((p) => p.filter((x) => !bad(x)).join(" ")).filter(Boolean);
  const head = fill(R.greeting, vars).trim(), tail = fill(R.closing, vars).trim();
  return [head, ...paras, tail].filter(Boolean).join("\n\n");
}

// 글 안의 쓰지 않을 말
export function findAvoid(text, avoid) {
  const t = String(text || "");
  return [...new Set((avoid || []).map((w) => String(w).trim()).filter((w) => w && t.includes(w)))];
}
