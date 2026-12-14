// api/_lib/gldacon.js — 글다콘 생각하기(/seirocco/gldacon) · summary · help · fight + 족보 새 답안(draft) (Opus 5.5)
// ⚠ 「서비스 순간에는 LLM을 쓰지 않음」 원칙의 예외 — 박재우 선생님이 직접 요청(2026-12-14). 이 페이지의 생각하기 탭에서만 쓴다.
// 근거 순서: 이 주제의 강 노트 → 연결된 다른 강 노트 → 그래도 없을 때만 일반 지식([보충], 응답마다 최대 2개).
// 로그인 없는 페이지라서: 같은 사이트에서 온 요청만 · IP마다 10분 12번 · 하루 60번(인스턴스 메모리 기준) · 입력 길이 상한.
// 응답은 글자를 받는 대로 흘려보낸다(text/plain 스트림). 노트는 서버에 저장하지 않는다.
import KB from "./gldaconKb.js";

export const GLD_MODEL = "claude-opus-5-5";
export const GLD_MODES = ["summary", "help", "fight", "draft"];
// 한도 — 보충 · 반박이 끝없이 길어지지 않게(선생님이 정해 달라고 하심)
export const GLD_LIMITS = {
  bundles: 30, bundleChars: 600, totalChars: 6000, summaryChars: 2000,
  maxTokens: { summary: 900, help: 1500, fight: 1500, draft: 2800 },
  corpusItems: 40, corpusItemChars: 900, corpusChars: 9000,
  perIp10m: 12, perIpDay: 60,
};

const hits = new Map(); // ip → [시각…] (인스턴스가 살아 있는 동안만)
export function rateCheck(ip, now = Date.now()) {
  const list = (hits.get(ip) || []).filter((t) => now - t < 86400e3);
  if (list.filter((t) => now - t < 600e3).length >= GLD_LIMITS.perIp10m) return "잠깐 쉬었다가 해 주세요 — 10분에 12번까지예요.";
  if (list.length >= GLD_LIMITS.perIpDay) return "오늘은 여기까지 쓸 수 있어요 — 하루 60번까지예요.";
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.delete(hits.keys().next().value);
  return null;
}

export function sameSite(req) {
  const o = String(req.headers?.origin || req.headers?.referer || "");
  if (!o) return false;
  try {
    const h = new URL(o).hostname;
    return h === "localhost" || h === "127.0.0.1" || h.endsWith("ashrainout.com") || h.endsWith(".vercel.app");
  } catch { return false; }
}

/** 요청 본문 검사 → { mode, topic, bundles, summary } 또는 { error } */
export function cleanInput(body) {
  const b = body || {};
  const mode = String(b.mode || "");
  if (!GLD_MODES.includes(mode)) return { error: "모드는 summary · help · fight 중 하나예요" };
  if (mode === "draft") return cleanDraft(b);
  const topic = KB.topics[String(b.topic || "")];
  if (!topic) return { error: "주제를 찾지 못했어요" };
  const raw = Array.isArray(b.bundles) ? b.bundles : [];
  const bundles = raw.map((x) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, GLD_LIMITS.bundleChars) : "")).filter(Boolean);
  if (!bundles.length) return { error: "말하기 꾸러미가 비어 있어요" };
  if (bundles.length > GLD_LIMITS.bundles) return { error: `꾸러미는 ${GLD_LIMITS.bundles}개까지 보낼 수 있어요` };
  if (bundles.join("").length > GLD_LIMITS.totalChars) return { error: `꾸러미가 너무 길어요 — 모두 합쳐 ${GLD_LIMITS.totalChars}자까지예요` };
  const summary = typeof b.summary === "string" ? b.summary.trim().slice(0, GLD_LIMITS.summaryChars) : "";
  if (mode !== "summary" && !summary) return { error: "동의한 정리(summary)가 먼저 있어야 해요" };
  return { mode, topicId: String(b.topic), topic, bundles, summary };
}

/** 족보 새 답안: { jokbo, corpus[], avoid[] } — 코퍼스(책갈피 · 생각하기 꾸러미 · 동의한 정리)는 비어도 된다 */
function cleanDraft(b) {
  const q = KB.jokbo?.[String(b.jokbo || "")];
  if (!q) return { error: "족보 문항을 찾지 못했어요" };
  const L = GLD_LIMITS;
  const raw = Array.isArray(b.corpus) ? b.corpus : [];
  const corpus = [];
  let room = L.corpusChars;
  for (const x of raw.slice(0, L.corpusItems)) {
    if (typeof x !== "string") continue;
    const t = x.replace(/\s+/g, " ").trim().slice(0, L.corpusItemChars);
    if (!t || room - t.length < 0) continue;
    room -= t.length; corpus.push(t);
  }
  const avoid = (Array.isArray(b.avoid) ? b.avoid : []).filter((x) => typeof x === "string").slice(0, 4).map((x) => x.slice(0, 80));
  return { mode: "draft", jokboId: String(b.jokbo), q, corpus, avoid };
}

// ── 강의 노트 묶기: 이 주제의 강을 먼저, 연결된 강은 뒤에(분량 상한) ──
function lectureBlock(topic) {
  const own = KB.lectures[topic.l];
  const lines = [`<강의노트 강="${topic.l}강" 우선="1">`, `# ${topic.l}강 · ${own?.t || ""}`, ...(own?.pts || []).map((p) => `- ${p}`), "</강의노트>"];
  let room = 9000;
  for (const n of topic.rel || []) {
    const L = KB.lectures[n];
    if (!L) continue;
    const pts = [];
    for (const p of L.pts) { if (room - p.length < 0) break; room -= p.length; pts.push(`- ${p}`); }
    if (pts.length) lines.push(`<강의노트 강="${n}강" 우선="2">`, `# ${n}강 · ${L.t}`, ...pts, "</강의노트>");
  }
  return lines.join("\n");
}

function topicBlock(topic) {
  return [
    `<주제 강="${topic.l}강">`,
    `질문: ${topic.q}`,
    `배경(강의 우선): ${topic.bg.map((x) => `${x.x}${x.lec ? ` [${x.lec}강]` : " [보충]"}`).join(" / ")}`,
    `쟁점: ${topic.issues.join(" / ")}`,
    ...topic.stances.map((s) => `입장 ${s.k} ${s.t}: ${s.pts.join(" / ")}`),
    "</주제>",
  ].join("\n");
}

const RULES = `너는 「글로벌 시대의 다문화콘텐츠 이해」(글다콘) 수업의 토론·논술 연습 상대다. 학생이 한 주제에 대해 말로 던진 짧은 주장 조각(말하기 꾸러미)을 다룬다.
근거를 쓰는 순서(꼭 지킨다):
1) <강의노트 우선="1"> — 이 주제가 나온 강
2) <강의노트 우선="2"> — 연결된 다른 강
3) 위 둘로 채울 수 없을 때만 일반 지식 — 그 줄 끝에 [보충], 응답 전체에서 [보충]은 2개까지
규칙:
- 근거·사례·개념을 쓴 줄 끝에는 출처 꼬리표를 단다: [3강]처럼 강 번호, 또는 [보충].
- 강의 노트에 없는 수치·날짜·인용·고유명사를 지어내지 않는다. 확실하지 않으면 쓰지 않는다.
- 학생이 말하지 않은 주장을 학생 것처럼 덧붙이지 않는다.
- 한국어, 학생에게는 해요체. 문장은 짧게. 줄마다 한두 문장.
- 형식: 소제목은 "## ", 항목은 "- " 또는 "1. ", 강조는 **굵게**. 표·코드블록·이모지는 쓰지 않는다.`;

const TASK = {
  summary: `할 일: 꾸러미들을 학생의 주장 하나로 일목요연하게 정리한다. 새 근거는 보태지 않는다(정리만).
형식(이 순서, 이 소제목 그대로):
## 한 줄 주장
- 학생의 결론을 한 문장으로
## 근거
- 최대 5개. 각 줄 끝에 어느 꾸러미에서 왔는지 (꾸러미 2)처럼
## 숨은 전제
- 학생이 말하지 않았지만 기대고 있는 전제, 최대 2개
## 빈 곳
- 논리가 비거나 서로 부딪히는 곳, 최대 2개(판단 없이 짚기만)
전체 600자 안쪽.`,
  help: `할 일: 학생이 동의한 정리를 받쳐 줄 보충 근거와 의견을 준다. 학생의 입장을 바꾸지 않는다.
형식(이 순서, 이 소제목 그대로):
## 보충 근거
1. 최대 5개 — 근거 한 줄 + 그것이 학생 주장의 어느 부분을 받치는지 한 줄, 끝에 출처 꼬리표
## 보충 의견
1. 최대 3개 — 논술에서 주장을 넓히거나 깊게 만들 관점, 끝에 출처 꼬리표
## 예상 반론 대비
- 가장 강한 반론 1개와 받아칠 한 줄
전체 1,100자 안쪽.`,
  fight: `할 일: 학생이 동의한 정리를 반박한다. 대화로 설득하는 방식 — 먼저 인정하고, 질문을 이어 가다가, 쌓인 인정 위에서 반박한다.
형식(이 순서, 이 소제목 그대로):
## 인정
- 학생 주장에서 맞는 점 1~2개
## 질문 사다리
1. 2~3개. 각 줄: 질문 → 학생이 할 법한 답 → 그 답으로 인정하게 되는 것
## 반박
1. 최대 3개 — 위 질문에서 얻은 인정을 근거로, 끝에 출처 꼬리표
## 되묻기
- 학생이 답해야 살아남는 질문 1개
전체 1,100자 안쪽. 인신공격이나 비꼬기는 하지 않는다.`,
};

const DRAFT_RULES = `너는 「글로벌 시대의 다문화콘텐츠 이해」(글다콘) 수업 기말 서술형 시험의 모범 답안을 쓰는 조교다.
근거를 쓰는 순서(꼭 지킨다): 1) <강의노트> 2) <학생코퍼스>(학생이 책갈피하거나 말로 정리한 생각 — 학생의 관점을 살린다) 3) 그래도 모자랄 때만 일반 지식.
규칙:
- 근거 · 개념 · 사례 · 인용이 든 문장 바로 뒤에 출처 꼬리표를 붙인다: 강의 노트면 [3강]처럼 강 번호, 학생 코퍼스에서 왔으면 [코퍼스], 일반 지식이면 [보충]. [보충]은 3개까지.
- 강의 노트와 코퍼스에 없는 수치 · 날짜 · 인용 · 고유명사를 지어내지 않는다. 확실하지 않으면 쓰지 않는다.
- 시험 답안 문체(~다, ~이다). 손글씨 A4 한 쪽 이상 — 1,100~1,400자, 단락 4~6개. 단락 사이는 빈 줄.
- 첫 줄은 "제목: "으로 시작하는 이 답안의 관점 한 줄. 그 뒤 빈 줄, 본문. 소제목 · 목록 · 표 · 이모지는 쓰지 않는다.
- 서론(개념 · 문제 제기) → 본론(근거 · 사례 · 반론 검토) → 결론(입장 · 다문화 콘텐츠의 과제) 흐름.`;

function draftPrompt({ q, corpus, avoid }) {
  const lines = [];
  let room = 7000;
  for (const n of q.rel || []) {
    const L = KB.lectures[n];
    if (!L) continue;
    const pts = [];
    for (const p of L.pts) { if (room - p.length < 0) break; room -= p.length; pts.push(`- ${p}`); }
    if (pts.length) lines.push(`<강의노트 강="${n}강">`, `# ${n}강 · ${L.t}`, ...pts, "</강의노트>");
  }
  lines.push("<문항>", `${q.t} — ${q.q}`, "</문항>");
  lines.push("<학생코퍼스>", ...(corpus.length ? corpus.map((x, i) => `(${i + 1}) ${x}`) : ["(비어 있음 — 강의 노트로만 쓴다)"]), "</학생코퍼스>");
  if (avoid.length) lines.push(`이미 있는 답안의 관점(겹치지 않게 다른 관점으로): ${avoid.join(" / ")}`);
  lines.push("할 일: 위 문항의 새 모범 답안 1개를 쓴다. 학생 코퍼스의 관점과 근거를 가능한 한 살린다.");
  return { system: DRAFT_RULES, user: lines.join("\n"), max_tokens: GLD_LIMITS.maxTokens.draft };
}

/** Anthropic에 보낼 { system, user, max_tokens } */
export function buildPrompt(inp) {
  if (inp.mode === "draft") return draftPrompt(inp);
  const { mode, topic, bundles, summary } = inp;
  const parts = [lectureBlock(topic), topicBlock(topic), "<꾸러미>", ...bundles.map((x, i) => `(꾸러미 ${i + 1}) ${x}`), "</꾸러미>"];
  if (mode !== "summary") parts.push("<동의한정리>", summary, "</동의한정리>");
  parts.push(TASK[mode]);
  return { system: RULES, user: parts.join("\n"), max_tokens: GLD_LIMITS.maxTokens[mode] };
}

export const ipOf = (req) => String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim() || String(req.socket?.remoteAddress || "") || "unknown";

/** api/ai.js 의 task === "gldacon" — 로그인 확인보다 먼저 탄다(로그인 없는 페이지) */
export async function gldaconHandler(req, res) {
  if (!sameSite(req)) return res.status(403).json({ error: "이 페이지에서만 쓸 수 있어요" });
  const inp = cleanInput(req.body);
  if (inp.error) return res.status(400).json({ error: inp.error });
  const capMsg = rateCheck(ipOf(req));
  if (capMsg) return res.status(429).json({ error: capMsg });
  return pipeClaude(res, buildPrompt(inp));
}

/** Anthropic 스트림을 받아 글만 text/plain 으로 흘려보낸다(중독복지 addictbok 도 같이 씀) */
export async function pipeClaude(res, p, model = GLD_MODEL) {
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: "ANTHROPIC_API_KEY가 Vercel에 설정되지 않았어요" });

  let up;
  try {
    up = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: p.max_tokens, system: p.system, stream: true, messages: [{ role: "user", content: p.user }] }),
    });
  } catch {
    return res.status(502).json({ error: "AI에 연결하지 못했어요 — 잠시 뒤 다시 해 주세요" });
  }
  if (!up.ok || !up.body) {
    const t = await up.text().catch(() => "");
    return res.status(502).json({ error: `AI 응답 오류(${up.status})`, detail: t.slice(0, 200) });
  }
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  const reader = up.body.getReader(), dec = new TextDecoder();
  let buf = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const ev = buf.slice(0, i); buf = buf.slice(i + 2);
        for (const line of ev.split("\n")) {
          if (!line.startsWith("data:")) continue;
          let j; try { j = JSON.parse(line.slice(5)); } catch { continue; }
          if (j.type === "content_block_delta" && j.delta?.type === "text_delta") res.write(j.delta.text);
          else if (j.type === "error") res.write("\n〔AI 쪽 오류로 끊겼어요〕");
        }
      }
    }
  } catch {
    res.write("\n〔연결이 끊겼어요〕");
  }
  res.end();
}
