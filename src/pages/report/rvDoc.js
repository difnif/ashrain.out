// 학부모 상세 보고서(/r) — 화면이 쓰는 순수 함수(시험: tests/reportpub.test.mjs). 게시본(doc) 모양은 tt/reportpub.js · 만드는 곳은 강사도구.
import { normToken } from "../../apps/seirocco/tt/reportpub.js";
import { unitRows } from "../../apps/seirocco/tt/reportdoc.js";

export const md = (d) => (d ? `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : "");
export const pct = (v) => (v == null ? "–" : `${v}%`);
/** 「2026.5」 → 2026년 5월 / 5월 */
export const ymKo = (label, year = false) => { const [y, m] = String(label || "").split("."); return m ? `${year ? `${y}년 ` : ""}${+m}월` : ""; };
/** 「초3」 → 초등학교 3학년 */
export const gradeKo = (g) => String(g || "").replace(/^초(\d)$/, "초등학교 $1학년").replace(/^중(\d)$/, "중학교 $1학년").replace(/^고(\d)$/, "고등학교 $1학년");
/** 받침에 따라 조사 고르기 */
export const josa = (w, a, b) => { const t = String(w || "").replace(/[\s」』)\]"'.,!?~]+$/u, ""), c = t.charCodeAt(t.length - 1); return (c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(t)) ? a : b; };

/** 주소의 # 뒤 → { token, chap, demo }. 「#표」 · 「#표/장」 · 「#demo」 */
export function parseHash(hash) {
  const raw = String(hash || "").replace(/^#\/?/, ""), [a, b] = raw.split("/");
  if (/^demo$/i.test(a || "")) return { token: "", chap: b || "", demo: true };
  return { token: normToken(a), chap: b || "", demo: false };
}

/** doc 안의 「img:이름」을 서버가 준 주소로 바꾼 것(없는 그림은 null) */
export function withImages(doc, img = {}) {
  const u = (v) => (typeof v === "string" && v.startsWith("img:") ? img[v.slice(4)] || null : v || null);
  return { ...doc, excerpts: (doc.excerpts || []).map((e) => ({ ...e, img: u(e.img) })).filter((e) => e.img),
    mainPrints: (doc.mainPrints || []).map((m) => ({ ...m, thumb: u(m.thumb) })) };
}

/** 2차 채점 정답률(%) — 다시 푼 기록이 5문항 이상일 때만(게시본은 문항 수 대신 비율만 싣는다) */
/** 발췌 그림의 모양 — "wide"(가로로 긴 띠 · 가로세로를 모르는 것) | "tall"(세로로 길거나 네모에 가까운 조각). 가로 ÷ 세로 1.45 가 갈림 */
export const exShape = (e) => (e && e.w > 0 && e.h > 0 && e.w / e.h < 1.45 ? "tall" : "wide");
/** 발췌를 모양에 맞춰 늘어놓기 — 넓은 화면에서 가로로 긴 것은 한 줄을 다 쓰고, 세로로 긴 것이 잇달아 나오면 두 단으로 흘린다(차례는 그대로).
 *  → [{ kind: "wide" | "solo" | "cols", items: [{ e, i }] }] — i 는 처음 차례(번호 매기기용). 좁은 화면에서는 어느 것이든 한 줄에 하나. */
export function groupByShape(list) {
  const out = []; let run = [];
  const flush = () => { if (run.length >= 2) out.push({ kind: "cols", items: run }); else if (run.length === 1) out.push({ kind: "solo", items: run }); run = []; };
  (list || []).forEach((e, i) => { if (exShape(e) === "tall") run.push({ e, i }); else { flush(); out.push({ kind: "wide", items: [{ e, i }] }); } });
  flush();
  return out;
}
/** 두 단으로 나누기 — 차례대로 「지금 더 짧은 단」에 놓는다(왼쪽부터). 그래서 번호가 왼쪽 → 오른쪽, 위 → 아래로 읽힌다.
 *  높이는 그림의 가로세로와 글 길이로 어림한다(단 너비를 1로). items: [{ e, i, note? }] → [[…왼쪽], […오른쪽]] */
export function splitCols(items, n = 2) {
  const cols = Array.from({ length: n }, () => []), hs = new Array(n).fill(0);
  for (const it of items || []) {
    const e = it.e || it, ar = e.w > 0 && e.h > 0 ? e.w / e.h : 1.5;
    const est = 1 / ar + 0.2 + Math.ceil(String(e.cap || "").length / 20) * 0.075 + (it.note ? 0.3 : 0);
    let k = 0;
    for (let j = 1; j < n; j++) if (hs[j] < hs[k] - 1e-9) k = j;
    cols[k].push(it); hs[k] += est;
  }
  return cols;
}
/** 「크게 보기」의 확대 단계 — 화면에 맞춤(1) → 2배 → 3.5배. dir +1 키움 · -1 줄임 · 0 그림을 눌렀을 때(끝에서는 처음으로) */
export const ZOOMS = [1, 2, 3.5];
export function zoomStep(z, dir = 0) {
  const k = Math.max(0, ZOOMS.findIndex((v) => v >= z - 1e-6));
  if (dir > 0) return ZOOMS[Math.min(ZOOMS.length - 1, k + 1)];
  if (dir < 0) return ZOOMS[Math.max(0, k - 1)];
  return ZOOMS[(k + 1) % ZOOMS.length];
}
/** 그림을 그릴 크기 — 본디 크기(nat) · 보는 칸(box) · 확대(z). 작은 그림도 칸에 맞게 키운다. 아직 모르면 null */
export function zoomSize(nat, box, z = 1) {
  if (!nat || !box || !(nat.w > 0 && nat.h > 0 && box.w > 0 && box.h > 0)) return null;
  const fit = Math.min(box.w / nat.w, box.h / nat.h);
  return { w: Math.max(1, Math.round(nat.w * fit * z)), h: Math.max(1, Math.round(nat.h * fit * z)) };
}
/** 그림 주소(잠깐 쓰는 주소)가 곧 끊길 때인가 — 받은 지 (사는 시간 − 여유)가 지났으면 참. ttlSec 이 없으면(본보기) 늘 거짓 */
export const linksStale = (gotAt, ttlSec, now = Date.now(), marginSec = 600) => !!ttlSec && now - gotAt >= Math.max(0, ttlSec - marginSec) * 1000;
export const res2Of = (rates) => (rates && rates.resolved != null && rates.resolved >= 5 ? Math.round((100 * rates.fixedN) / rates.resolved) : null);

// ───────────────────────────── 종이 보고서 뒤에 달라진 것 — 더한 글(선생님 종합 의견) · 바로잡은 수치(수정 안내)
/** 글을 문단으로 — 빈 줄에서 나눈다 */
export const parasOf = (s) => String(s || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
/** 「2026-12-23」 → 2026년 12월 23일(날짜가 아니면 빈 글) */
export const dateKo = (d) => { const m = String(d || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? `${+m[1]}년 ${+m[2]}월 ${+m[3]}일` : ""; };
/** 「94%」와 뒤따르는 조사(로 · 가 · 였습니다 …) 사이에서 줄이 갈리지 않게 붙인다(보이지 않는 이음 글자) */
export const glue = (t) => String(t ?? "").replace(/%(?=[가-힣])/g, "%\u2060");
const str = (v) => (typeof v === "string" ? v.trim() : "");

/** 선생님 종합 의견(doc.opinion) — 채점 기록으로 쓴 코멘트(doc.comment) 뒤에 더하는 글. 글이 없으면 null.
 *  doc.opinion = { date, brief, text: "문단\n\n문단", parts: [{ t: 이름, b: "문단…", main }], why: { lead: "문단…", items: [{ t: 제목, b: 글 }], tail } }
 *  parts = 갈래를 나눠 쓴 종합 의견(수업에서 본 것 / 기록에서 더 보인 것 / 종합 판단 — main 은 힘주어 보일 갈래). 있으면 text 대신 이것을 보인다(text 는 갈래를 모르는 화면용).
 *  → { date, brief, paras: [문단], parts: [{ t, paras, main }], why: { lead: [문단], items: [{ t, b }], tail } | null } — why = 「두 글이 다른 까닭」 */
export function opinionOf(d) {
  const o = d?.opinion;
  if (!o || typeof o !== "object") return null;
  const ps = parasOf(o.text);
  const parts = (Array.isArray(o.parts) ? o.parts : []).map((x) => ({ t: str(x?.t), paras: parasOf(x?.b), main: !!x?.main })).filter((x) => x.paras.length);
  if (!ps.length && !parts.length) return null;
  const w = o.why && typeof o.why === "object" ? o.why : null;
  const items = (Array.isArray(w?.items) ? w.items : []).map((x) => ({ t: str(x?.t), b: str(x?.b) })).filter((x) => x.t || x.b);
  const lead = parasOf(w?.lead), tail = str(w?.tail);
  return { date: str(o.date), brief: str(o.brief), paras: ps, parts, why: lead.length || items.length || tail ? { lead, items, tail } : null };
}

/** 수정 안내(doc.corrections) — 배부한 종이 보고서와 달라진 수치를 알린다. 글도 표도 없는 것은 뺀다.
 *  doc.corrections = [{ date, title, brief, text: "문단\n\n문단", rows: [{ label, before, after }], marks: ["total", "first", "month:12월", "print:제목"] }]
 *  → [{ date, title, brief, paras, rows }] */
export function correctionsOf(d) {
  return (Array.isArray(d?.corrections) ? d.corrections : []).map((c) => {
    if (!c || typeof c !== "object") return null;
    const rows = (Array.isArray(c.rows) ? c.rows : []).map((r) => ({ label: str(r?.label), before: str(r?.before), after: str(r?.after) })).filter((r) => r.label && (r.before || r.after));
    const ps = parasOf(c.text);
    return ps.length || rows.length ? { date: str(c.date), title: str(c.title), brief: str(c.brief), paras: ps, rows } : null;
  }).filter(Boolean);
}
/** 고친 숫자 옆에 「수정」을 붙일 자리 — 수정 안내의 marks 를 모은 것.
 *  "total"(푼 문항) · "first"(처음 풀 때 맞힌 비율) · "month:12월"(두 달의 변화 줄) · "print:프린트 제목"(프린트 기록 줄) */
export function fixedMarks(d) {
  const s = new Set();
  for (const c of Array.isArray(d?.corrections) ? d.corrections : []) for (const m of Array.isArray(c?.marks) ? c.marks : []) if (str(m)) s.add(str(m));
  return s;
}

/** 「종이 보고서에서 달라진 점」 — 보고서를 열 때 본문보다 먼저 짧게 알린다(더한 글 · 바로잡은 수치). 달라진 것이 없으면 [].
 *  → [{ kind: "add" | "fix", tag, title, text, date, go: 장 id }] */
export function briefingOf(d) {
  const out = [], op = opinionOf(d);
  if (op) out.push({ kind: "add", tag: "더한 글", title: "선생님 종합 의견을 더했어요", date: op.date, go: "comment",
    text: op.brief || "수업에서 직접 지켜본 모습을 더해 쓴 글이에요. 채점 기록으로 쓴 글과 다르게 읽히는 까닭도 함께 적었어요." });
  for (const c of correctionsOf(d)) out.push({ kind: "fix", tag: "바로잡음", title: c.title || "수치를 바로잡았어요", date: c.date, go: "top",
    text: c.brief || c.paras[0] || c.rows.map((r) => `${r.label} ${r.before} → ${r.after}`).join(" · ") });
  return out;
}
/** 알림을 이미 본 기기인지 가리는 표 — 알림의 내용이 바뀌면 값도 바뀐다(그때 한 번 더 보여 준다). 알릴 것이 없으면 "" */
export function briefingStamp(d) {
  const items = briefingOf(d);
  if (!items.length) return "";
  let h = 5381;
  for (const ch of JSON.stringify(items.map((x) => [x.kind, x.date, x.title, x.text]))) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
  return `${items.length}.${h.toString(36)}`;
}

/** 이 보고서에 있는 장(章) — 자료가 없는 장은 빠진다 */
export function chaptersOf(d) {
  const A = d.analysis || {}, units = unitRows(d.summary), nEx = (d.excerpts || []).length;
  const hasMonths = (d.months || []).filter((m) => (m.n || 0) > 0).length > 1;
  return [
    { id: "top", t: "한눈에", s: "숫자와 이번 기간의 격언 그림" },
    d.gy?.entry && { id: "pic", t: "그림 해설", s: "원이 자라는 모습 · 원 읽는 법 · 고사 이야기" },
    String(d.comment || "").trim() && { id: "comment", t: "선생님 코멘트", s: opinionOf(d) ? "채점 기록으로 쓴 글 · 선생님 종합 의견 · 두 글이 다른 까닭" : "선생님이 쓴 이번 기간 이야기" },
    (A.change || hasMonths) && { id: "change", t: "두 달의 변화", s: "달마다 푼 문항과 공부한 것" },
    ((A.units || []).length || units.length > 1) && { id: "units", t: "단원별 분석", s: "단원마다 잘한 점 · 짚을 점 · 다음 수업" },
    (A.errors || []).length && { id: "errors", t: "틀린 문제의 모양", s: "어디서 틀리고 어떻게 잡아 가는지" },
    nEx && { id: "excerpts", t: "풀이 발췌", s: `아이가 직접 쓴 풀이 ${nEx}개` },
    ((d.printLog || []).length || (d.mainPrints || []).length) && { id: "prints", t: "프린트 기록", s: "프린트 · 교재마다의 기록과 선생님 분석" },
    (String(d.teacherNote || "").trim() || (d.research || []).length) && { id: "class", t: "수업 이야기", s: "선생님의 고민 · 프린트를 내는 방식" },
    { id: "guide", t: "읽는 법", s: "이 보고서를 읽는 방법" },
  ].filter(Boolean);
}

/** 「읽는 법」 장 — 종이 보고서의 읽는 법을 화면에 맞게 */
export function guideItems(d) {
  const nm = d.student?.name ? d.student.name.slice(1) || d.student.name : "아이";
  return [
    ["이 보고서는 성적표가 아니에요", "수업과 숙제에서 실제로 푼 문항의 기록으로 만든 과정 보고서예요. 등급 · 전국 평균 · 석차는 싣지 않아요. 아이마다 푼 문제와 조건이 달라서, 그런 숫자로 견주면 오히려 잘못 읽히기 때문이에요. 성적은 따로 치르는 시험으로 알려 드릴게요."],
    ["두 곳의 기록을 하나로 합쳤어요", "매쓰플랫(교재 · 학습지) 기록과 학원의 강사도구(학원 프린트 채점) 기록을 함께 셌어요. 같은 프린트를 두 곳에서 모두 채점한 것은 한 번만 셌어요. 달은 프린트를 낸 날을 기준으로 나눴어요 — 채점이 늦어져도 원래 공부한 달에 들어가요."],
    ["풀이 발췌", "아이가 직접 쓴 풀이를 스캔본에서 잘라 실었어요. 정답 여부보다 어떻게 생각했는지를 보시라는 뜻이에요. 「고친 풀이」는 처음에 틀렸다가 다시 풀어 스스로 고친 풀이, 「다지는 중」은 아직 연습하고 있는 풀이예요. 그림을 누르면 크게 볼 수 있어요."],
    ["2차 · 3차 채점", "틀린 문제를 다시 풀린 기록(2차 · 3차 채점)까지 반영했어요. 「처음 풀 때 맞힌 비율」은 처음 한 번의 결과로, 「2차 채점 정답률」은 틀린 문제를 다시 풀었을 때 맞힌 비율로 셌어요. 한 번에 맞히는 것만큼, 틀린 문제를 스스로 고쳐 내는 과정을 중요하게 봐요."],
    ["아직 다듬는 중인 것", "교재 채점(매쓰플랫)은 아직 2차 · 3차 채점이 구분되지 않아, 처음 푼 기록과 다시 푼 기록이 한 숫자에 섞여 있어요. 그래서 교재 정답률은 참고로만 봐 주세요. 스캔본이 없는 프린트는 풀이 발췌에서 빠졌어요."],
    ["그래프 읽는 법", "학년 · 학기 띠: 푼 문항이 몇 학년 몇 학기 내용인지(선행 · 복습의 비중). 달마다 푼 문항: 지난 몇 달과 견준 학습량의 흐름. 점그래프: 점 하나가 단원 하나 — 오른쪽 위로 갈수록 많이 틀린 단원을 더 많이 냈다는 뜻이에요(틀린 곳을 다시 내는 수업). 띠 두 줄: 같은 색이 같은 단원, 아래 띠가 더 넓으면 낸 것에 비해 많이 틀린 단원이에요."],
    ["격언 그림 읽는 법", `등급을 매기던 자리에 넣은 그림이에요. 가운데 원은 ${nm}의 기록이 달마다 한 겹씩 쌓인 것이라 줄어들지 않고, 격언은 이번 기간의 학습 모습에 맞춰 옛 책에서 골랐어요. 정답률은 그림에도 문장에도 넣지 않았어요. 「그림 해설」 장에서 원이 자라는 모습과 읽는 법을 움직이는 그림으로 볼 수 있어요.`],
    ["종이 보고서와 이 화면", "종이 보고서는 한눈에 보실 수 있게 20쪽 안으로 줄였고, 이 화면에는 더 많은 풀이 발췌와 단원별 기록 전체, 움직이는 그림 해설을 담았어요. 맨 뒤 자가진단 용지는 종이로만 있으니, 적어서 아이 편에 보내 주세요."],
    ["1월 보고서부터는 로그인", "이번 보고서는 QR 주소만으로 열려요. 1월 보고서부터는 로그인한 뒤에 상세 보고서를 볼 수 있게 바뀔 예정이에요. 이 주소는 댁에만 드린 것이니 다른 곳에 올리지 말아 주세요."],
  ];
}
