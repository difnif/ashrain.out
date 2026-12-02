// src/apps/seirocco/socra/cards.js — 시록고 소크라테스: 화면에 보이는 것만(숨은 사실은 서버 api/_lib/socra.js에만)
// id는 서버 CARDS와 같아야 한다 — tests/socra.test.mjs가 확인한다.

export const MODES = [
  ["tutor", "튜터", "산파술 — 질문으로 결론까지 이끌어 줘요. 답은 먼저 주지 않아요."],
  ["idea", "이데아", "논박술 — 안다고 믿는 개념의 정의를 소크라테스가 반례로 검증해요."],
  ["probe", "질문평가", "탐문 — 숨은 사실을 가진 인물에게 질문만으로 진짜 원인을 알아내요."],
];

export const IDEA_TOPICS = ["함수", "넓이", "비례", "확률", "등호(=)", "무한", "증명", "변수", "좋은 수업"];
export const TUTOR_EXAMPLES = [
  "왜 음수 × 음수 = 양수일까?",
  "x² = 3x 를 양변 x로 나누면 왜 안 될까?",
  "원의 넓이가 왜 πr² 일까?",
];

export const PROBE_CARDS = [
  { id: "minjun", title: "민준 · 중3 · 이차방정식", brief: "x²=9, x²=3x를 둘 다 x=3으로 적어 틀렸어요.",
    opening: "…네. 저 부르셨어요? 그거… 그냥 실수한 거예요." },
  { id: "seoyeon", title: "서연 · 중1 · 일차방정식 이항", brief: "쉬운 건 다 맞는데 2x=6을 x=4로 적었어요.",
    opening: "선생님~ 숙제 다 했어요! 근데 몇 개 틀렸다면서요? 어디요?" },
  { id: "doyun", title: "도윤 · 중2 · 확률", brief: "동전 두 개에서 앞면 1개 확률을 1/3이라고 했어요.",
    opening: "1/3 맞는 거 아니에요? 저 나름 근거 있는데요." },
  { id: "parent", title: "학부모 상담 · 중2 지호 어머니", brief: "중간고사가 20점 떨어져 상담을 왔어요.",
    opening: "안녕하세요, 선생님. 지호 점수 보셨죠… 너무 많이 떨어져서 걱정이 돼서 왔어요." },
];

export const IDEA_OPENING = (topic) =>
  `「${topic}」라… 좋은 주제네요. 저는 그걸 잘 모르니, 당신에게 배우고 싶어요.\n${topic}란 무엇인가요? 당신의 말로 정의해 주겠어요?`;

export const END_RE = /〔끝:\s*([^〕]+)〕/;
// 응답 끝의 표지를 떼어 낸다 → { text, end }
export function splitEnd(reply) {
  const m = String(reply || "").match(END_RE);
  if (!m) return { text: String(reply || "").trim(), end: null };
  return { text: String(reply).replace(END_RE, "").trim(), end: m[1].trim() };
}
