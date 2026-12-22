// 학부모 상세 보고서(/r#demo) — 본보기 자료. 실제 학생이 아니다(이름 · 숫자 · 글 모두 지어낸 것). 화면을 미리 보고 시험하는 데 쓴다.
// 격언 항목은 public/gyeokeon/gyeokeon.v2.json 의 LY37(吾日三省)에서 보이는 칸만 옮겼다.
const ph = (t, sub) => "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520"><rect width="900" height="520" fill="#fff"/>
  <g font-family="sans-serif" fill="#334155"><text x="40" y="70" font-size="30" font-weight="700">${t}</text><text x="40" y="112" font-size="20" fill="#64748b">${sub}</text></g>
  <g fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round"><path d="M60 200 q40 -40 80 0 t80 0 t80 0"/><path d="M60 280 h300"/><path d="M420 190 l50 60 l80 -110"/><path d="M60 360 q60 30 120 0 t120 0 t120 0 t120 0"/></g>
  <path d="M640 150 a90 90 0 1 0 1 0" fill="none" stroke="#dc2626" stroke-width="6" opacity=".7"/><text x="450" y="470" font-size="18" fill="#94a3b8" font-family="sans-serif">본보기 그림 — 실제 풀이가 아니에요</text></svg>`);

const M = (label, nth, who, type, cum, R = 3) => ({ label, nth, who, seen: true, type, R, cum });

export function demoReport() {
  return {
    v: 1, title: "2026년 11월~12월 학습 보고서", code: "DEMO00", student: { name: "강하늘", grade: "초4" }, period: { start: "2026-11-01", end: "2026-12-21" },
    academy: "본보기 학원", teacher: "본보기 선생님",
    summary: {
      vol: { total: 1284 }, rates: { first: 81, all: 81, resolved: 100, fixedN: 86, taught: 12 }, sheets: { n: 14, wrong: 2 },
      range: [{ g: "초4-2", label: "초4-2", pct: 62 }, { g: "초5-1", label: "초5-1", pct: 31 }],
      focus: [{ name: "분수의 덧셈과 뺄셈 5단계 100제", n: 100, first: 78, final: 93 }, { name: "혼합 계산, 왜 이 순서일까? 100제", n: 100, first: 64, final: 81 }],
      grades: {
        band: [{ g: "초4-1", label: "초4-1", n: 90, pct: 7 }, { g: "초4-2", label: "초4-2", n: 796, pct: 62 }, { g: "초5-1", label: "초5-1", n: 398, pct: 31 }],
        units: [
          { key: "초4-2#1", g: "초4-2", no: 1, label: "초4-2 분수의 덧셈과 뺄셈", n: 310, wrong: 52, rate: 16.8 }, { key: "초4-2#3", g: "초4-2", no: 3, label: "초4-2 소수의 덧셈과 뺄셈", n: 236, wrong: 31, rate: 13.1 },
          { key: "초4-2#5", g: "초4-2", no: 5, label: "초4-2 꺾은선그래프", n: 140, wrong: 18, rate: 12.9 }, { key: "초4-2#6", g: "초4-2", no: 6, label: "초4-2 다각형", n: 110, wrong: 24, rate: 21.8 },
          { key: "초5-1#1", g: "초5-1", no: 1, label: "초5-1 자연수의 혼합 계산", n: 398, wrong: 112, rate: 28.1 }, { key: "초4-1#1", g: "초4-1", no: 1, label: "초4-1 큰 수", n: 90, wrong: 7, rate: 7.8 },
        ],
      },
      types: [
        { name: "자연수의 혼합 계산", n: 398, rate: 28, diff: { 하: 120, 중: 200, 상: 78, 모름: 0 } }, { name: "분수의 덧셈과 뺄셈", n: 310, rate: 17, diff: { 하: 100, 중: 160, 상: 50, 모름: 0 } },
        { name: "소수의 덧셈과 뺄셈", n: 236, rate: 13, diff: { 하: 90, 중: 110, 상: 36, 모름: 0 } }, { name: "꺾은선그래프", n: 140, rate: 13, diff: { 하: 60, 중: 60, 상: 20, 모름: 0 } },
      ],
    },
    months: [{ month: "2026-07", n: 480 }, { month: "2026-08", n: 395 }, { month: "2026-09", n: 520 }, { month: "2026-10", n: 610 }, { month: "2026-11", n: 702, cur: true }, { month: "2026-12", n: 582, cur: true }]
      .map((m) => ({ cur: false, ...m })),
    analysis: {
      change: { rows: [["11월", "702문항", "84%", "4학년 2학기 분수 · 소수의 덧셈과 뺄셈, 꺾은선그래프"], ["12월", "582문항", "77%", "5학년 1학기 자연수의 혼합 계산, 다각형 복습"]],
        text: "11월에는 익숙한 단원을 다지며 84%를 맞혔고, 12월에는 새 단원을 처음 배우며 77%가 되었습니다. 새 단원의 어려운 단계까지 한꺼번에 풀었기 때문이에요. 본보기 글입니다." },
      units: [{ title: "분수의 덧셈과 뺄셈", meta: "초4-2 · 310문항 · 처음 맞힌 비율 약 83%", good: "분모가 같은 분수의 계산은 거의 다 맞혔습니다.", fix: "대분수를 가분수로 바꿀 때 자연수 부분을 빠뜨린 문항이 있었습니다.", next: "대분수 바꾸기만 따로 떼어 짧게 반복하겠습니다." },
        { title: "자연수의 혼합 계산", meta: "초5-1 · 398문항 · 처음 맞힌 비율 약 72%", good: "괄호가 없는 식의 계산 순서는 잘 지켰습니다.", fix: "괄호가 두 겹인 식에서 순서가 섞였습니다.", next: "계산할 차례에 번호를 먼저 적고 풀게 하겠습니다." }],
      errors: [{ title: "문장 끝까지 읽기", where: "혼합 계산 활용 · 꺾은선그래프 읽기", how: "묻는 것과 다른 값을 답한 문항입니다. 물음의 마지막 말에 동그라미를 치고 시작하게 합니다." },
        { title: "계산 순서", where: "혼합 계산 100제의 뒤쪽 단계", how: "곱셈과 나눗셈을 먼저 하는 규칙을 괄호와 함께 쓸 때 순서가 섞였습니다." }],
    },
    comment: "안녕하세요, 본보기 학원입니다.\n\n이 글은 화면을 미리 보기 위한 본보기입니다. 하늘이는 실제 학생이 아니에요. 두 달 동안 1,284문항을 풀었고, 틀린 문제를 다시 풀어 고쳐 내는 힘이 좋았습니다.\n\n다음 달에는 문장을 끝까지 읽고 식을 세우는 연습을 이어 가겠습니다.\n\n감사합니다.",
    teacherNote: "## 요즘 가장 많이 하는 고민\n많이 풀게 하는 것과 제대로 읽고 생각하게 하는 것 사이의 균형을 늘 고민합니다.\n\n## 프린트는 이렇게 만듭니다\n한 개념을 다섯 단계로 쪼갠 프린트를 기본으로 씁니다. 단계가 올라갈 때마다 조건을 하나씩 더합니다.",
    printLog: [
      { title: "분수의 덧셈과 뺄셈 5단계 100제", sub: "11월 6일 채점", n: 100, first: 78, final: 93, note: "처음 틀린 문항 대부분을 다시 풀어 고쳤습니다." },
      { title: "꺾은선그래프 읽기 40", sub: "11월 20일 채점", n: 40, first: 88, final: 88, note: "눈금 한 칸의 크기를 먼저 확인하는 습관이 생겼습니다." },
      { title: "혼합 계산, 왜 이 순서일까? 100제", sub: "12월 4일 채점", n: 100, first: 64, final: 81, note: "" },
      { title: "본보기 교재 5-1", sub: "교재 24쪽 · 12월", n: 148, first: 74, final: null, note: "" },
    ],
    mainPrints: [{ title: "분수의 덧셈과 뺄셈 5단계 100제", n: 100, day: "2026-11-06", first: 78, final: 93, thumb: ph("분수의 덧셈과 뺄셈", "5단계 100제 · 첫 쪽") }, { title: "혼합 계산, 왜 이 순서일까? 100제", n: 100, day: "2026-12-04", first: 64, final: 81, thumb: ph("혼합 계산", "왜 이 순서일까? · 첫 쪽") }],
    excerpts: [
      { img: ph("고친 풀이", "분수의 덧셈과 뺄셈 37번"), title: "분수의 덧셈과 뺄셈 5단계 100제", label: "37", reason: "fixed", reason_ko: "고친 풀이", cap: "대분수를 가분수로 바꾸는 줄을 다시 써서 고쳤어요.", note: "처음 틀린 문항 대부분을 다시 풀어 고쳤습니다." },
      { img: ph("처음부터 맞힘", "꺾은선그래프 읽기 12번"), title: "꺾은선그래프 읽기 40", label: "12", reason: "praise", reason_ko: "처음부터 맞힘", cap: "눈금 한 칸이 얼마인지 먼저 적고 읽었어요.", note: "" },
      { img: ph("다지는 중", "혼합 계산 81번"), title: "혼합 계산, 왜 이 순서일까? 100제", label: "81", reason: "still", reason_ko: "다지는 중", cap: "괄호 안을 먼저 계산하는 차례를 다시 연습하고 있어요.", note: "" },
    ],
    research: [],
    gy: {
      report: "증자는 날마다 세 가지로 자신을 돌아보았습니다. 하늘이는 풀이를 마친 뒤 조건·계산·답 세 가지를 스스로 점검하는 습관을 만들겠습니다.", short: "하늘", name: "하늘",
      entry: { id: "LY37", label: "吾日三省", label_eum: "오일삼성", label_kind: "원문", text: "曾子曰 吾日三省吾身 爲人謀而不忠乎 與朋友交而不信乎 傳不習乎", eum: "증자왈 오일삼성오신 위인모이불충호 여붕우교이불신호 전불습호",
        meaning: "증자가 말했다. 나는 날마다 세 가지로 나를 돌아본다. 남을 위해 꾀하면서 정성을 다하지 않았는가, 벗과 사귀면서 미덥지 않았는가, 배운 것을 익히지 않았는가.",
        src: "『논어』 「학이」", story: "공자의 제자 증자의 말이다. 하루를 마치며 세 번 자신을 돌아보았고, 마지막 물음은 \"배운 것을 익혔는가\"였다.", kid: "하루 끝에 세 가지만 물어봐요. 오늘 배운 것, 다시 해 봤나요?", primary: "shadow",
        scene: { circle: "저녁 대야 물에 비친 얼굴", figures: [{ who: "증자", pose: "sit", clock: 8 }], props: ["등잔", "대야"], grows: "돌아본 횟수 점" } },
      months: [M("2026.7", 1, "P", "steady", 500), M("2026.8", 2, "P", "steady", 900), M("2026.9", 3, "O", null, 1400), M("2026.10", 4, "P", "cue", 2000), M("2026.11", 5, "E", "cue", 2700), M("2026.12", 6, "P", "shadow", 3300, 4)],
    },
  };
}
