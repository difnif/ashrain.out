// ashrain.out — AI 통합 서버리스 함수 (v0.3.4)
// [v0.3.4] 학생 태스크 자격 게이트 — 체험 계정 차단, 고유번호 미등록 시 AI 잠금(등록하면 활성화)
// [v0.3.3] find(개념 검색) 태스크 + 학생별 일일 한도(hint 10 · find 30 · omr 20, KST 자정 리셋 — ai_calls 테이블 필요)
// 위치: 레포 "최상단"의 api/ai.js  (genCalc.js와 같은 api 폴더, src 안 아님!)
// 필요 환경변수는 genCalc.js와 동일 — 추가 설정 없음:
//   ANTHROPIC_API_KEY  (필수, 이미 설정하셨음)
//   CALC_GEN_MODEL     (선택 — slice/answers/omr 태스크 모델, 기본 claude-sonnet-4-6)
//   힌트 모델은 DB의 app_settings.hint_model 값을 읽음 (기본 claude-opus-4-8, SQL로 변경 가능)
//
// task 종류:
//   hint    (로그인 유저) : 문제 사진 → 정답 없이 접근법 힌트
//   find    (로그인 유저) : 개념 검색 — 질문 → 관련 개념 id 최대 5개 (텍스트 응답 없음, 하이쿠)
//   slice   (관리자)      : 문제지 페이지 이미지 → 문제별 번호+경계상자(0~1 비율)
//   answers (관리자)      : 빠른정답 페이지 이미지 → 번호별 정답 목록
//   omr     (로그인 유저) : 손글씨 답안지 사진 → 번호별 답 자동 인식
//   socra   (강사·관리자)  : 시록고 소크라테스 — 튜터(산파술) · 이데아(논박술) · 질문평가(탐문) 대화, phase:"review"면 대화 평가 JSON
//                           모델은 app_settings.socra_model (기본 claude-fable-5), 숨은 인물 카드 · 프롬프트는 api/_lib/socra.js

import { createClient } from "@supabase/supabase-js";
import { learnGate, GATE_MSG } from "../src/lib/learnAccess.js";
import { gldaconHandler } from "./_lib/gldacon.js"; // 글다콘 생각하기 — 로그인 없는 페이지라 로그인 확인보다 먼저(함수 수를 늘리지 않으려고 여기에 붙임)
import { addictHandler } from "./_lib/addict.js"; // 중독복지(addictbok) 약술 ＋ D안 — 같은 이유로 여기에
import { SOCRA_MODES, CARDS as SOCRA_CARDS, systemFor, cleanMessages, transcriptOf, userTurns, reviewPrompt, normalizeReview, parseLoose } from "./_lib/socra.js";

const VISION_MODEL = process.env.CALC_GEN_MODEL || "claude-sonnet-4-6";
const FIND_MODEL = "claude-haiku-4-5";                 // 개념 라우팅은 하이쿠로 충분 (호출당 ~0.1원)
const DAILY_CAP = { hint: 10, find: 30, omr: 20, ask: 50, socra: 120 };  // socra = 시록고 소크라테스(강사, 대화 + 평가 합산)  // ask = 질문챗 (무료 안전 한도)     // 학생 1인당 하루 "무료" 한도 — 숫자만 바꿔서 재배포하면 조정됨
const POINT_COST = { hint: 10, find: 1, omr: 5, ask: 0 };   // ask 0 = 한도 후 차감 없이 내일 안내 (유료 세팅은 추후)      // 무료 한도 소진 후 1회당 차감 포인트 — 숫자만 조정

function svcClient() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// ── 일일 한도 (KST 자정 기준 리셋) ──
function kstDayStartISO() {
  const kst = Date.now() + 9 * 3600 * 1000;
  return new Date(Math.floor(kst / 86400000) * 86400000 - 9 * 3600 * 1000).toISOString();
}
async function checkCap(sb, uid, task) {
  const cap = DAILY_CAP[task];
  if (!cap) return null;
  const { count } = await sb.from("ai_calls").select("*", { count: "exact", head: true })
    .eq("user_id", uid).eq("task", task).gte("created_at", kstDayStartISO());

  if ((count ?? 0) < cap) {
    // 무료 구간
    await sb.from("ai_calls").insert({ user_id: uid, task });   // 호출 전에 기록 → 오류 재시도 남용도 차단
    return null;
  }

  // 무료 한도 소진 → 포인트 차감 (서비스 롤 필요)
  const cost = POINT_COST[task] ?? 0;
  const db = svcClient();
  if (!cost || !db) return `오늘 사용 한도(${cap}회)를 다 썼어요 — 내일 다시 이용할 수 있어요`;

  const { data: bal } = await db.rpc("point_balance", { p_uid: uid });
  if ((bal ?? 0) < cost) {
    return `오늘 무료 한도(${cap}회)를 다 썼어요 — 포인트로 계속하려면 ${cost}P가 필요해요 (보유 ${bal ?? 0}P). 마이페이지에서 쿠폰을 등록할 수 있어요`;
  }
  await sb.from("ai_calls").insert({ user_id: uid, task });
  await db.from("point_ledger").insert({ user_id: uid, delta: -cost, reason: "spend:" + task });
  return null;
}

async function callClaude(model, content, maxTokens) {
  const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: "user", content }] }),
  });
  const aiJson = await aiRes.json();
  if (!aiRes.ok) throw new Error("AI 호출 실패: " + (aiJson?.error?.message || aiRes.status));
  return (aiJson.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

const img = (data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } });

function parseJson(text) {
  const clean = text.replace(/```json|```/g, "").trim();
  try { return JSON.parse(clean); }
  catch { throw new Error("AI 응답을 JSON으로 해석하지 못했어요 — 다시 시도해 주세요"); }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST만 지원해요" });
  if (req.body?.task === "gldacon") return gldaconHandler(req, res);
  if (req.body?.task === "addictbok") return addictHandler(req, res);

  try {
    // ── 1) 로그인 확인 ──
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ error: "로그인이 필요해요" });

    const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const anon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !anon) return res.status(500).json({ error: "Supabase 환경변수가 없어요" });

    const sb = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData, error: uErr } = await sb.auth.getUser(token);
    if (uErr || !userData?.user) return res.status(401).json({ error: "인증 실패" });

    if (!process.env.ANTHROPIC_API_KEY)
      return res.status(500).json({ error: "ANTHROPIC_API_KEY가 Vercel에 설정되지 않았어요" });

    const { task, image, question, items, concept_id, block_id, block_json, messages } = req.body || {};
    if (task !== "find" && task !== "qchat" && task !== "ask" && task !== "title" && task !== "socra" && (!image || typeof image !== "string"))
      return res.status(400).json({ error: "이미지가 없어요" });

    // ── 2) 관리자 전용 태스크 확인 ──
    if (task === "slice" || task === "answers" || task === "qchat" || task === "title") {
      const { data: prof } = await sb.from("profiles").select("role").eq("id", userData.user.id).single();
      if (prof?.role !== "admin") return res.status(403).json({ error: "관리자만 사용할 수 있어요" });
    }

    // ── 2.5) 학생 태스크: 이용 자격 게이트 — 가입을 끝까지 마쳤으면 연다 (src/lib/learnAccess.js) ──
    if (task === "hint" || task === "find" || task === "omr" || task === "ask") {
      const gate = await learnGate(sb, userData.user);
      if (!gate.ok) return res.status(403).json({ error: GATE_MSG[gate.why] || GATE_MSG.need_verify });
    }

    // ══════════ socra — 시록고 소크라테스 (강사 · 관리자, 다회전) ══════════
    if (task === "socra") {
      const uid = userData.user.id;
      const { data: prof } = await sb.from("profiles").select("role").eq("id", uid).maybeSingle();
      let ok = prof?.role === "admin";
      if (!ok) {
        const { data: mem } = await sb.from("memberships").select("role")
          .eq("user_id", uid).eq("status", "active").eq("role", "instructor").limit(1);
        ok = !!mem?.length;
      }
      if (!ok) return res.status(403).json({ error: "강사만 사용할 수 있어요" });

      const { mode, topic, card, phase } = req.body || {};
      if (!SOCRA_MODES.includes(mode)) return res.status(400).json({ error: "모드를 골라 주세요" });
      if (mode === "probe" && !SOCRA_CARDS[card]) return res.status(400).json({ error: "인물 카드를 골라 주세요" });
      if (mode !== "probe" && !String(topic || "").trim()) return res.status(400).json({ error: "주제가 비어 있어요" });

      const capMsg = await checkCap(sb, uid, "socra");
      if (capMsg) return res.status(429).json({ error: capMsg });

      const cleaned = cleanMessages(messages);
      if (!cleaned.length) return res.status(400).json({ error: "대화 내용이 없어요" });

      const { data: ms } = await sb.from("app_settings").select("value").eq("key", "socra_model").maybeSingle();
      const model = ms?.value || "claude-fable-5";
      const call = async (system, msgs, maxTokens) => {
        const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": process.env.ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({ model, max_tokens: maxTokens, ...(system ? { system } : {}), messages: msgs }),
        });
        const aiJson = await aiRes.json();
        if (!aiRes.ok) throw new Error("AI 호출 실패: " + (aiJson?.error?.message || aiRes.status));
        return (aiJson.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      };

      // 평가 — 대화 전체를 루브릭으로 (숨은 사실은 평가 뒤에야 화면에 나간다)
      if (phase === "review") {
        const turns = userTurns(cleaned);
        if (turns < 2) return res.status(400).json({ error: "평가하려면 최소 두 번은 말해야 해요" });
        const prompt = reviewPrompt(mode, { topic, card, transcript: transcriptOf(cleaned) });
        const raw = parseLoose(await call(null, [{ role: "user", content: prompt }], 3000));
        return res.status(200).json({ review: normalizeReview(mode, raw, { card, turns }), model });
      }

      if (cleaned[cleaned.length - 1].role !== "user") return res.status(400).json({ error: "보낼 말이 없어요" });
      const reply = await call(systemFor(mode, { topic, card }), cleaned, 900);
      if (!reply) return res.status(502).json({ error: "빈 응답을 받았어요 — 다시 시도해 주세요" });
      return res.status(200).json({ reply, model });
    }

    // ══════════ title — 대화 제목 자동 제안 (관리자, Haiku) ══════════
    if (task === "title") {
      const text = String(req.body.transcript || "").slice(0, 4000);
      if (!text.trim()) return res.status(400).json({ error: "내용이 비어 있어요" });
      const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: FIND_MODEL, max_tokens: 60,
          system: "아래 수학 교재 집필 대화의 핵심 논제를 한국어 명사구 제목으로 요약하세요. 8~18자, 따옴표·마침표 없이 제목만 출력.",
          messages: [{ role: "user", content: text }],
        }),
      });
      const aiJson = await aiRes.json();
      if (!aiRes.ok) return res.status(502).json({ error: "제목 생성 실패" });
      const title = (aiJson.content || []).filter((b) => b.type === "text").map((b) => b.text).join("")
        .trim().replace(/^["'「]+|["'」]+$/g, "").slice(0, 30);
      return res.status(200).json({ title: title || "제목 없는 대화" });
    }

    // ══════════ qchat — 관리자 개념 질문 대화 (블록 단위, 다회전) ══════════
    if (task === "qchat") {
      if (!Array.isArray(messages) || !messages.length)
        return res.status(400).json({ error: "대화 내용이 없어요" });

      // 정리: user/assistant만, 문자열만, 최근 40턴, 같은 역할 연속은 병합, 첫 메시지는 user 보장
      const cleaned = [];
      for (const m of messages.slice(-40)) {
        const role = m?.role === "assistant" ? "assistant" : m?.role === "user" ? "user" : null;
        const text = typeof m?.content === "string" ? m.content.trim() : "";
        if (!role || !text) continue;
        const last = cleaned[cleaned.length - 1];
        if (last && last.role === role) last.content += "\n\n" + text;
        else cleaned.push({ role, content: text });
      }
      while (cleaned.length && cleaned[0].role !== "user") cleaned.shift();
      if (!cleaned.length) return res.status(400).json({ error: "질문이 비어 있어요" });

      const { data: ms } = await sb.from("app_settings").select("value").eq("key", "qchat_model").maybeSingle();
      const model = ms?.value || "claude-fable-5";   // 집필 대화는 Fable (app_settings로 변경 가능)

      const system = [
        "당신은 수학 학원 원장의 교재 집필을 돕는 협업 조수입니다.",
        "아래는 ashrain.out 플랫폼(대상: 수학이 어려운 중·고등학생)의 개념 페이지 중 한 단락(JSON)입니다.",
        "원장의 질문에 한국어로 정확하고 간결하게 답하세요.",
        "- 학생 눈높이 설명, 자주 나오는 오개념, 좋은 예시, 문구 개선안을 제안할 수 있습니다.",
        "- 수식은 일반 텍스트로 씁니다 (예: x^2, 1/2, √2).",
        "- 단락 수정안을 제안할 때는 기존 JSON 구조를 존중합니다.",
        "",
        `[개념 ID] ${String(concept_id || "").slice(0, 60)}`,
        `[단락 ID] ${String(block_id || "").slice(0, 60)}`,
        "[단락 JSON]",
        String(block_json || "").slice(0, 8000),
      ].join("\n");

      const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({ model, max_tokens: 1500, system, messages: cleaned }),
      });
      const aiJson = await aiRes.json();
      if (!aiRes.ok)
        return res.status(502).json({ error: "AI 호출 실패: " + (aiJson?.error?.message || aiRes.status) });
      const reply = (aiJson.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (!reply) return res.status(502).json({ error: "빈 응답을 받았어요 — 다시 시도해 주세요" });
      return res.status(200).json({ reply, model });
    }

    // ══════════ ask — 학생 질문챗 (블록 단위, 다회전, 현재 전면 무료) ══════════
    if (task === "ask") {
      const capMsg = await checkCap(sb, userData.user.id, "ask");
      if (capMsg) return res.status(429).json({ error: capMsg });
      if (!Array.isArray(messages) || !messages.length)
        return res.status(400).json({ error: "질문이 비어 있어요" });

      const cleaned = [];
      for (const m of messages.slice(-24)) {
        const role = m?.role === "assistant" ? "assistant" : m?.role === "user" ? "user" : null;
        const text = typeof m?.content === "string" ? m.content.trim().slice(0, 1200) : "";
        if (!role || !text) continue;
        const last = cleaned[cleaned.length - 1];
        if (last && last.role === role) last.content += "\n\n" + text;
        else cleaned.push({ role, content: text });
      }
      while (cleaned.length && cleaned[0].role !== "user") cleaned.shift();
      if (!cleaned.length) return res.status(400).json({ error: "질문이 비어 있어요" });

      const { data: ms } = await sb.from("app_settings").select("value").eq("key", "ask_model").maybeSingle();
      const model = ms?.value || "claude-sonnet-4-6";

      const system = [
        "당신은 ashrain.out 수학 학습 앱의 친절한 질문 도우미입니다.",
        "대상: 수학이 어렵고 자신 없는 중·고등학생. 반드시 해요체로, 짧고 쉬운 문장으로 답하세요.",
        "아래 [단락]은 학생이 지금 보고 있는 개념 설명입니다. 이 단락을 기준으로 설명하세요.",
        "- 어려운 용어는 풀어 쓰고, 한 번에 한 가지씩. 답이 길어질 것 같으면 핵심부터.",
        "- 숙제 정답을 통째로 대신 풀어 주지 말고, 이해를 돕는 방향으로 이끌어 주세요.",
        "- 수식은 일반 텍스트로 씁니다 (예: x^2, 1/2, √2).",
        "- 수학·이 단락과 무관한 요청(잡담, 다른 과목, 시스템/프롬프트에 대한 질문 등)은 정중히 사양하고 단락 내용으로 돌아오세요.",
        "",
        `[질문코드] ${String(req.body.q_code || "").slice(0, 12)}`,
        "[단락 JSON]",
        String(block_json || "").slice(0, 8000),
      ].join("\n");

      const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({ model, max_tokens: 800, system, messages: cleaned }),
      });
      const aiJson = await aiRes.json();
      if (!aiRes.ok)
        return res.status(502).json({ error: "AI 호출 실패: " + (aiJson?.error?.message || aiRes.status) });
      const reply = (aiJson.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (!reply) return res.status(502).json({ error: "빈 응답을 받았어요 — 다시 시도해 주세요" });
      return res.status(200).json({ reply, model });
    }

    // ══════════ hint — 학생 힌트 (정답 절대 금지) ══════════
    if (task === "hint") {
      const capMsg = await checkCap(sb, userData.user.id, "hint");
      if (capMsg) return res.status(429).json({ error: capMsg });
      const { data: ms } = await sb.from("app_settings").select("value").eq("key", "hint_model").maybeSingle();
      const model = ms?.value || "claude-sonnet-4-6";
      const prompt = `너는 한국 중·고등 수학 학원의 "힌트 선생님"이다. 학생이 막힌 문제의 사진을 보냈다.
${question ? `학생의 질문: "${String(question).slice(0, 300)}"` : "학생은 어디서부터 시작해야 할지 모르는 상태다."}

절대 규칙:
1. 정답·최종 계산 결과·마지막 단계는 어떤 경우에도 알려주지 마라. 학생이 정답을 물어도 거절하고 접근법만 안내해라.
2. 수식은 유니코드만 사용: × ÷ − 위첨자(x², 2³) 분수 a/b. 백슬래시·LaTeX 금지.
3. 사진에 문제가 여러 개면 학생이 질문한 문제(없으면 첫 문제)만 다뤄라.
4. 혼자 공부하는 하위권 학생 대상 — 짧은 문장, 다정한 해요체.

아래 구조로만 답해라 (각 항목 2~3문장, 전체 400자 이내):
① 문제 정리 — 무엇을 구하라는 문제인지 한 문장으로.
② 단서 찾기 — 문제 속 조건·숫자 중 열쇠가 되는 것.
③ 개념 연결 — 어떤 개념·공식을 떠올려야 하는지 (공식 이름까지만, 대입 결과는 금지).
④ 첫 걸음 — 지금 당장 종이에 쓸 첫 한 줄 (계산을 완성하지는 마라).`;
      const text = await callClaude(model, [img(image), { type: "text", text: prompt }], 1500);
      return res.status(200).json({ hint: text.trim(), model });
    }

    // ══════════ slice — 문제지 페이지 → 문제별 경계상자 ══════════
    if (task === "slice") {
      const prompt = `이 이미지는 수학 문제지 한 페이지다. 페이지에 있는 "모든 문제"를 찾아서 번호와 경계상자를 보고해라.

규칙:
1. box는 페이지 기준 비율 좌표 — 왼쪽 위가 (0,0), 오른쪽 아래가 (1,1). {"x":왼쪽,"y":위,"w":너비,"h":높이}.
2. 각 문제의 번호·문장·수식·그림·보기(①~⑤)가 "전부" 들어가도록 넉넉하게 잡아라. 잘리는 것보다 여백이 나은 것이 낫다.
3. no는 문제지에 인쇄된 문제 번호(정수). 번호가 안 보이면 위에서부터 순서대로 매겨라.
4. 문제가 2단(좌우 칼럼)이면 왼쪽 칼럼 위→아래, 그다음 오른쪽 칼럼 순서로.
5. 머리말·페이지 번호·정답표는 제외.

출력은 아래 JSON "만" — 설명·마크다운 금지:
{"problems":[{"no":1,"box":{"x":0.05,"y":0.08,"w":0.42,"h":0.18}}, …]}`;
      const parsed = parseJson(await callClaude(VISION_MODEL, [img(image), { type: "text", text: prompt }], 2000));
      const problems = (parsed.problems || []).filter((p) =>
        p && Number.isFinite(+p.no) && p.box &&
        [p.box.x, p.box.y, p.box.w, p.box.h].every((v) => Number.isFinite(+v))
      ).map((p) => ({
        no: Math.round(+p.no),
        box: {
          x: Math.min(Math.max(+p.box.x, 0), 1), y: Math.min(Math.max(+p.box.y, 0), 1),
          w: Math.min(Math.max(+p.box.w, 0.01), 1), h: Math.min(Math.max(+p.box.h, 0.01), 1),
        },
      }));
      return res.status(200).json({ problems });
    }

    // ══════════ answers — 빠른정답 페이지 → 번호별 정답 ══════════
    if (task === "answers") {
      const prompt = `이 이미지는 수학 문제지의 "빠른정답" 페이지(또는 정답표)다. 각 문제 번호와 정답을 전부 읽어라.

규칙:
1. 객관식 정답은 동그라미 숫자 그대로: ① ② ③ ④ ⑤ 중 하나.
2. 주관식(단답) 정답은 키보드 입력 가능한 ASCII로: 정수(-6), 분수(3/4), 식(2x+1), 부등식(x>4). 유니코드 마이너스 − 는 -로.
3. 정답이 O/X면 "O" 또는 "X".
4. 읽기 불확실한 항목은 목록에서 빼라 (추측 금지).

출력은 아래 JSON "만":
{"answers":[{"no":1,"answer":"③"},{"no":2,"answer":"-5/2"}, …]}`;
      const parsed = parseJson(await callClaude(VISION_MODEL, [img(image), { type: "text", text: prompt }], 2500));
      const answers = (parsed.answers || []).filter((a) => a && Number.isFinite(+a.no) && a.answer != null && String(a.answer) !== "")
        .map((a) => ({ no: Math.round(+a.no), answer: String(a.answer).trim() }));
      return res.status(200).json({ answers });
    }

    // ══════════ omr — 손글씨 답안지 사진 → 답 자동 인식 ══════════
    if (task === "omr") {
      const capMsg = await checkCap(sb, userData.user.id, "omr");
      if (capMsg) return res.status(429).json({ error: capMsg });
      const meta = Array.isArray(items) && items.length
        ? "문항 구성: " + items.map((it) => `${it.no}번(${it.type === "choice" ? "①~⑤ 객관식" : it.type === "ox" ? "O/X" : "단답"})`).join(", ")
        : "";
      const prompt = `이 이미지는 학생이 손으로 작성한 수학 답안지 사진이다. 각 문제 번호에 적힌(또는 마킹된) 답을 읽어라.
${meta}

규칙:
1. 객관식 문항은 학생이 표시한 번호를 ① ② ③ ④ ⑤ 로. (숫자 3을 적었으면 ③으로 해석)
2. 단답 문항은 손글씨를 ASCII로: 정수(-6), 분수(3/4), 소수(0.5), 식(2x+1 · y=-2x+3), 점((2,-1)). 유니코드 마이너스 금지.
3. O/X 문항은 "O" 또는 "X".
4. 비어 있거나 읽기 불확실하면 answer를 빈 문자열 ""로 — 절대 추측하지 마라. 학생이 제출 전에 직접 확인·수정한다.

출력은 아래 JSON "만":
{"answers":[{"no":1,"answer":"③"},{"no":2,"answer":""}, …]}`;
      const parsed = parseJson(await callClaude(VISION_MODEL, [img(image), { type: "text", text: prompt }], 2000));
      const answers = (parsed.answers || []).filter((a) => a && Number.isFinite(+a.no) && a.answer != null)
        .map((a) => ({ no: Math.round(+a.no), answer: String(a.answer).trim() }));
      return res.status(200).json({ answers });
    }

    // ══════════ find — 개념 검색 라우팅 (로그인 유저) ══════════
    // 출력이 "목록 안의 id 배열"로 고정 + 서버가 실존 id만 통과 → 모델 문장은 화면에 못 나감
    if (task === "find") {
      const capMsg = await checkCap(sb, userData.user.id, "find");
      if (capMsg) return res.status(429).json({ error: capMsg });
      const query = String(req.body?.query || "").slice(0, 100).trim();
      if (!query) return res.status(400).json({ error: "질문이 비어 있어요" });
      const { data: cs } = await sb.from("concepts").select("id, unit_id, title, subtitle");
      if (!cs?.length) return res.status(400).json({ error: "등록된 개념이 없어요" });
      const listTxt = cs.map((c) => `${c.id}\t${c.unit_id}\t${c.title}${c.subtitle ? " — " + c.subtitle : ""}`).join("\n");
      const prompt = `너는 수학 개념 "라우터"다. 아래는 이 앱에 등록된 개념 목록이다 (형식: id[탭]단원[탭]제목).
학생 질문: "${query}"

규칙:
1. 질문이 중·고등 수학의 개념·문제·용어에 관한 것이면, 목록에서 가장 관련 있는 개념 id를 관련도 순으로 최대 5개 골라라.
2. 학생이 용어를 몰라 상황으로 설명해도("x가 두 개 나오는 방정식") 뜻을 헤아려 골라라.
3. 수학과 무관한 질문(잡담·다른 과목·숙제 대행·너에 대한 질문 등)이면 빈 배열로 답해라.
4. 목록에 없는 id를 지어내지 마라. 설명·문장을 쓰지 마라.

출력은 아래 JSON "만":
{"ids":["h1-1-03","h1-1-04"]}

개념 목록:
${listTxt}`;
      const parsed = parseJson(await callClaude(FIND_MODEL, [{ type: "text", text: prompt }], 200));
      const valid = new Set(cs.map((c) => c.id));
      const ids = (parsed.ids || []).filter((id) => valid.has(id)).slice(0, 5);
      return res.status(200).json({ ids });
    }

    return res.status(400).json({ error: "알 수 없는 task: " + String(task) });
  } catch (err) {
    return res.status(500).json({ error: "서버 오류: " + (err?.message || String(err)) });
  }
}
