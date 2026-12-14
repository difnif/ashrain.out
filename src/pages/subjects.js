// 예상문제 페이지 과목 설정 — /seirocco/<slug> (로그인 없이 · 링크를 아는 사람만 · 시록고 화면에는 안 보임)
// 화면은 pages/Silcheon.jsx 하나가 과목 설정을 받아 그린다. 데이터는 과목마다 src/data/<폴더>/ — 들어올 때 그 과목 것만 불러온다.
//   store: 이 기기 저장 키 앞머리(오답 기록 · 정답 가리기 · 진행 중인 시험). 실천론은 처음 쓰던 silcheon 그대로.
//   unit: file = 강의안 파일별(실천론) · chapter = 요약본 대제목별(의료사회복지론 · 장애인복지론)
//   roundN: 회차 크기(5회분 · 40 / 8회분 · 25) · randN: 랜덤 묶음 크기
//   sets: 아래 탭(세트) — ans · x 는 정답 · 해설 칸 이름, chip/roundTitle 은 회차 칩 · 시험 제목, desc 는 회차 설명을 보일지

const 회 = (r) => `${r.r}회`;

export const SUBJECTS = {
  silcheonlon: {
    slug: "silcheonlon", mark: "실", title: "사회복지실천론", store: "silcheon", unit: "file", roundN: 40, randN: 40,
    sub: (d) => `예상문제 · 단답형 200 · 추론형 200 · 이야기치료 ${d?.narr?.items.length || ""}`,
    sets: [
      { k: "short", name: "단답형", ans: "정답", x: "코멘트", chip: 회, roundTitle: 회 },
      { k: "infer", name: "추론형", ans: "모범답안", x: "해설", chip: (r) => r.t, roundTitle: (r) => r.t.split(" · ")[0], desc: true },
      { k: "narr", name: "🌱 이야기치료", ans: "모범답안", x: "해설", chip: (r) => r.t, roundTitle: (r) => r.t, desc: true, resetR: true,
        modeLabel: (m, total) => m.label.replace("200", String(total)).replace("5회분 · 40", "주제별 5묶음") },
    ],
    load: () => Promise.all([
      import("../data/silcheon/short.json"), import("../data/silcheon/infer.json"),
      import("../data/silcheon/narr.json"), import("../data/silcheon/content.json"),
    ]).then(([a, b, n, c]) => ({ short: a.default, infer: b.default, narr: n.default, content: c.default, art: null })),
  },
  medicbok: {
    slug: "medicbok", mark: "의", title: "의료사회복지론", store: "medicbok", unit: "chapter", roundN: 25, randN: 25,
    sub: (d) => `기본 200 · 실전 200 · 세트마다 객관식 150 + 단답 50 · 카드 ${d?.content?.cards.length || ""} · 약술 ${d?.essay?.items.length || ""}`,
    sets: [
      { k: "basic", name: "기본", ans: "정답", x: "해설", chip: 회, roundTitle: 회 },
      { k: "real", name: "실전", ans: "정답", x: "해설", chip: 회, roundTitle: (r) => `${r.r}회 모의고사` },
    ],
    load: () => Promise.all([
      import("../data/medicbok/basic.json"), import("../data/medicbok/real.json"),
      import("../data/medicbok/content.json"), import("./MedicArt.jsx"), import("../data/medicbok/essay.json"),
    ]).then(([a, b, c, art, e]) => ({ basic: a.default, real: b.default, content: c.default, art: art.ART, essay: e.default })),
  },
  disablebok: {
    slug: "disablebok", mark: "장", title: "장애인복지론", store: "disablebok", unit: "chapter", roundN: 25, randN: 25,
    sub: (d) => `기본 200 · 실전 200 · 세트마다 객관식 150 + 단답 50 · 카드 ${d?.content?.cards.length || ""} · 약술 ${d?.essay?.items.length || ""}`,
    sets: [
      { k: "basic", name: "기본", ans: "정답", x: "해설", chip: 회, roundTitle: 회 },
      { k: "real", name: "실전", ans: "정답", x: "해설", chip: 회, roundTitle: (r) => `${r.r}회 모의고사` },
    ],
    load: () => Promise.all([
      import("../data/disablebok/basic.json"), import("../data/disablebok/real.json"),
      import("../data/disablebok/content.json"), import("./DisableArt.jsx"), import("../data/disablebok/essay.json"),
    ]).then(([a, b, c, art, e]) => ({ basic: a.default, real: b.default, content: c.default, art: art.ART, essay: e.default })),
  },
};

export const SUBJECT_SLUGS = Object.keys(SUBJECTS);

// 시험이 끝나 단추에서 내린 과목 — 페이지 · 링크는 그대로 살아 있고, 다른 과목 제목 옆 단추에만 안 보인다
export const ENDED = ["silcheonlon"];

// 제목 옆 과목 단추 — 예상문제 과목 + 글다콘(토론 · 논술 대비, 화면은 pages/Gldacon.jsx) + 중독복지(pages/Addict.jsx)
export const SWITCH = [
  ...SUBJECT_SLUGS.filter((s) => !ENDED.includes(s)).map((s) => ({ slug: s, mark: SUBJECTS[s].mark, title: SUBJECTS[s].title })),
  { slug: "gldacon", mark: "글", title: "글로벌 시대의 다문화콘텐츠 이해" },
  { slug: "addictbok", mark: "중", title: "중독과 사회복지" },
];
