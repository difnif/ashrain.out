// 강사도구 학부모 보고서 — 코멘트와 함께 붙일 수 있는 연구자료(고른 것만). 요약은 우리 말로 짧게, 원문 문장을 옮기지 않는다.
// cues = 코멘트(띄어쓰기 뺀 글)에서 찾을 낱말 [정규식, 점수] — reportcore.matchResearch 가 점수를 매겨 제안하고, 첨부는 강사가 정한다.
// 서지는 2026-12-01 출판사 · 학술 목록에서 확인.
export const RESEARCH = [
  {
    id: "rohrer2007",
    title: "유형을 섞어 푼 연습이 오래 남는다",
    cite: "Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. Instructional Science, 35(6), 481–498.",
    doi: "10.1007/s11251-007-9015-8",
    gist: "한 단원 문제만 몰아 푼 학생보다, 여러 단원 문제를 섞어 며칠에 걸쳐 푼 학생이 일주일 뒤 시험에서 더 잘했습니다. 연습하는 동안은 섞어 푼 쪽이 더 많이 틀렸지만, 어떤 문제에 어떤 방법을 써야 하는지 고르는 힘이 함께 길러졌습니다.",
    apply: "프린트에 지난 단원 문제와 오답을 섞어 다시 내는 까닭입니다. 연습 중 오답이 늘어 보여도 그 자체가 나쁜 신호는 아닙니다.",
    cues: [[/섞|여러유형|여러단원|복습|다시출제|다시냈|재출제|간격|잊지|오래/, 3], [/오답프린트|오답만|틀린문제를다시/, 2]],
  },
  {
    id: "metcalfe2017",
    title: "틀리고 고치는 과정에서 배운다",
    cite: "Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology, 68, 465–489.",
    doi: "10.1146/annurev-psych-010416-044022",
    gist: "여러 실험을 모아 보면, 틀린 뒤 바로잡는 피드백을 받은 학습이 처음부터 틀리지 않게 막은 학습보다 더 잘 남았습니다. 특히 자신 있게 틀린 답일수록 고친 뒤 더 잘 기억했고, 왜 틀렸는지 따져 보는 피드백이 중요했습니다.",
    apply: "보고서의 「고친 풀이」 발췌가 이 과정입니다. 시험이 아닌 연습에서 틀리는 것은 고칠 기회입니다.",
    cues: [[/틀|오답|실수|고쳐|고친|고치|바로잡|다시풀/, 3], [/자신있게|확신|헷갈/, 2]],
  },
  {
    id: "rittlejohnson2007",
    title: "풀이 방법을 나란히 비교하면 더 유연해진다",
    cite: "Rittle-Johnson, B., & Star, J. R. (2007). Does comparing solution methods facilitate conceptual and procedural knowledge? An experimental study on learning to solve equations. Journal of Educational Psychology, 99(3), 561–574.",
    doi: "10.1037/0022-0663.99.3.561",
    gist: "중학교 1학년 70명이 일차방정식을 배울 때, 같은 문제의 두 가지 풀이를 나란히 놓고 비교한 학생들이 풀이를 하나씩 따로 본 학생들보다 절차를 더 잘 익히고 상황에 맞는 방법을 더 잘 골랐습니다.",
    apply: "수업에서 같은 문제를 다른 길로 풀어 보게 하고, 학생 풀이와 다른 풀이를 나란히 놓고 이야기하는 까닭입니다.",
    cues: [[/다른풀이|여러방법|다른방법|비교|풀이법|두가지|방법을바꿔|더쉬운방법/, 3], [/방정식|식세우/, 1]],
  },
  {
    id: "king1994",
    title: "스스로 묻고 설명하게 하면 깊이 이해한다",
    cite: "King, A. (1994). Guiding knowledge construction in the classroom: Effects of teaching children how to question and how to explain. American Educational Research Journal, 31(2), 338–368.",
    doi: "10.3102/00028312031002338",
    gist: "과학 수업을 들은 초등 4·5학년 짝들에게 스스로 질문을 만들어 서로 묻고 설명하는 법을 가르쳤더니, 그렇지 않은 학생보다 내용을 더 깊게 엮어 이해했습니다. 특히 이미 아는 것과 새 내용을 잇는 질문이 효과가 컸습니다. 수학이 아닌 과학 수업 연구라는 점은 감안해 주세요.",
    apply: "수업 중 「왜 그렇게 했어?」를 묻고, 학생이 자기 말로 설명하게 하는 까닭입니다. 자가진단 용지의 질문 칸도 같은 뜻입니다.",
    cues: [[/질문|물어|설명|말로|왜그런|이유를|스스로/, 3], [/대화|토론|발표/, 1]],
  },
  {
    id: "dunlosky2013",
    title: "스스로 떠올려 보는 연습과 나눠서 하는 연습",
    cite: "Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. Psychological Science in the Public Interest, 14(1), 4–58.",
    doi: "10.1177/1529100612453266",
    gist: "널리 쓰이는 공부법 열 가지를 연구 결과로 견주어 본 정리 논문입니다. 스스로 문제를 풀어 떠올려 보는 연습과 한 번에 몰아 하지 않고 나눠 하는 연습이 가장 쓸모가 높다고 평가했고, 다시 읽기나 밑줄 긋기는 낮게 보았습니다.",
    apply: "짧은 확인 테스트와 나눠서 내는 숙제의 근거입니다. 집에서도 「다시 읽기」보다 「가리고 다시 풀기」를 권합니다.",
    cues: [[/테스트|시험|확인|기억|떠올|외우|암기|숙제|매일|꾸준/, 3], [/다시읽|밑줄|복습/, 2]],
  },
];

export const researchById = (id) => RESEARCH.find((r) => r.id === id) || null;
