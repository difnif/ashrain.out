// api/_lib/addict.js — 중독과 사회복지(/seirocco/addictbok) 약술 ＋ D안: 학생의 경험을 녹인 모범 답안 (Opus 5.5, 선생님 요청 예외)
// 근거 순서: 녹취(교수님이 풀어 말한 설명 · 사례) → 문서 자료 → 학생 경험 → 일반 지식(보충, 최소)
// 속도 제한 · 출처 검사 · 스트림은 글다콘과 같은 것을 쓴다(api/_lib/gldacon.js).
import KB from "./addictKb.js";
import { rateCheck, sameSite, ipOf, pipeClaude, GLD_MODEL } from "./gldacon.js";

export const AB_LIMITS = { exps: 3, expChars: 1000, mineChars: 3000, maxTokens: 2800, noteChars: 7000 };

/** { mode: "draft", q, exps[], mine, avoid[] } 검사 */
export function cleanAddict(b = {}) {
  if (b.mode !== "draft") return { error: "알 수 없는 요청이에요" };
  const q = KB.questions?.[String(b.q || "")];
  if (!q) return { error: "문항을 찾지 못했어요" };
  const L = AB_LIMITS;
  const exps = (Array.isArray(b.exps) ? b.exps : []).filter((x) => typeof x === "string" && x.trim()).slice(0, L.exps).map((x) => x.replace(/\s+/g, " ").trim().slice(0, L.expChars));
  const mine = typeof b.mine === "string" ? b.mine.trim().slice(0, L.mineChars) : "";
  const avoid = (Array.isArray(b.avoid) ? b.avoid : []).filter((x) => typeof x === "string").slice(0, 4).map((x) => x.slice(0, 80));
  return { mode: "draft", qid: String(b.q), q, exps, mine, avoid };
}

const RULES = `너는 「중독과 사회복지」 기말 약술형 시험의 모범 답안을 쓰는 조교다. 이 시험은 교수님이 풀어 말하고 사례를 든 내용을 바탕으로, 학생 자신의 경험을 넣어 풀어 쓰는 답을 원한다.
근거 순서(꼭 지킨다): 1) <녹취>(교수님이 풀어 말한 설명 · 사례 · 책 토론 · 특강) 2) <문서>(강의 자료) 3) <내경험>(학생의 실제 경험 — 1인칭으로 자연스럽게) 4) 그래도 모자랄 때만 일반 지식.
규칙:
- 근거 · 개념 · 사례가 든 문장 바로 뒤에 꼬리표: 녹취면 [녹취], 수업에서 토론한 책이면 [책], 문서면 [문서], 학생 경험이면 [경험], 일반 지식이면 [보충](2개까지).
- <내경험>이 있으면 반드시 한 단락 이상을 그 경험으로 쓰고, 경험을 개념과 연결해 해석한다. 경험에 없는 사실을 지어내지 않는다. <내경험>이 비어 있으면 대학생이 흔히 겪을 만한 일반적인 경험을 '예를 들어'로 짧게 쓰고 [보충]을 붙인다.
- 강의 노트에 없는 수치 · 날짜 · 인용 · 고유명사를 지어내지 않는다.
- 시험 답안 문체(~다). 손글씨 A4 한 쪽 이상 — 1,000~1,400자, 단락 4~6개, 단락 사이 빈 줄.
- 첫 줄은 "제목: "으로 시작하는 이 답안의 관점 한 줄. 소제목 · 목록 · 표 · 이모지 없이.
- 흐름: 개념 정의 → 교수님 설명 · 사례 → 내 경험 → 경험을 개념으로 해석 → 사회복지 실천의 시사점 · 결론.`;

export function addictPrompt({ q, exps, mine, avoid }) {
  const lines = [];
  let room = AB_LIMITS.noteChars;
  for (const n of q.rel || []) {
    const L = KB.lectures?.[n];
    if (!L) continue;
    const pin = new Set(q.pin || []); // 이 문항에 걸린 단락(학습하기 연결 · 각주)을 맨 앞에
    for (const [tag, arr0] of [["녹취", L.rec || []], ["문서", L.doc || []]]) {
      const arr = [...arr0.filter((p) => pin.has(p)), ...arr0.filter((p) => !pin.has(p))];
      const pts = [];
      for (const p of arr) { if (room - p.length < 0) break; room -= p.length; pts.push(`- ${p}`); }
      if (pts.length) lines.push(`<${tag} 강="${n}강">`, `# ${n}강 · ${L.t}`, ...pts, `</${tag}>`);
    }
  }
  lines.push("<문항>", `${q.t} — ${q.q}`, "</문항>");
  lines.push("<내경험>", ...(exps.length ? exps.map((x, i) => `(${i + 1}) ${x}`) : ["(비어 있음)"]), "</내경험>");
  if (mine) lines.push("<학생초안>", mine, "</학생초안>", "학생 초안의 관점과 표현을 살리되 빈 곳을 강의 근거로 채운다.");
  if (avoid.length) lines.push(`이미 있는 답안의 관점(겹치지 않게): ${avoid.join(" / ")}`);
  lines.push("할 일: 위 문항의 새 모범 답안 1개를 쓴다.");
  return { system: RULES, user: lines.join("\n"), max_tokens: AB_LIMITS.maxTokens };
}

/** api/ai.js 의 task === "addictbok" — 로그인 확인보다 먼저(로그인 없는 페이지) */
export async function addictHandler(req, res) {
  if (!sameSite(req)) return res.status(403).json({ error: "이 페이지에서만 쓸 수 있어요" });
  const inp = cleanAddict(req.body);
  if (inp.error) return res.status(400).json({ error: inp.error });
  const capMsg = rateCheck(ipOf(req));
  if (capMsg) return res.status(429).json({ error: capMsg });
  return pipeClaude(res, addictPrompt(inp), GLD_MODEL);
}
