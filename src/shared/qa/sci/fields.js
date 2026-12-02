// src/shared/qa/sci/fields.js — 과학의 분야 가지 (교과 과목이 아니라 주제 — 대학 강좌 이름에 가까운 갈래)
// 기초 과학에서 출발해 물리 · 화학 · 생명 · 지구 → 천문 · 공학 · 의약 · 과학사로 뻗는다. id는 점으로 이어 쓴 길이다.
export const FIELDS = {
  sci: "과학",
  "sci.basic": "기초 과학",
  "sci.basic.method": "과학의 방법", "sci.basic.matter": "물질의 기초", "sci.basic.motion": "운동의 기초",
  "sci.basic.energy": "에너지의 기초", "sci.basic.life": "생명의 기초", "sci.basic.earth": "지구와 하늘의 기초",
  "sci.phys": "물리학",
  "sci.phys.mech": "역학", "sci.phys.em": "전자기학", "sci.phys.optics": "광학 · 파동", "sci.phys.thermo": "열 · 통계 물리",
  "sci.phys.rel": "상대성 이론", "sci.phys.quantum": "양자 물리", "sci.phys.nuclear": "핵 · 입자 물리", "sci.phys.cond": "응집 물질 물리",
  "sci.chem": "화학",
  "sci.chem.general": "일반 화학", "sci.chem.phys": "물리 화학", "sci.chem.organic": "유기 화학", "sci.chem.inorganic": "무기 화학",
  "sci.chem.analytic": "분석 화학", "sci.chem.bio": "생화학", "sci.chem.mater": "재료 화학",
  "sci.life": "생명 과학",
  "sci.life.cell": "세포 생물학", "sci.life.genetics": "유전학", "sci.life.molbio": "분자 생물학", "sci.life.evol": "진화 생물학",
  "sci.life.micro": "미생물학", "sci.life.eco": "생태학", "sci.life.physio": "생리학", "sci.life.neuro": "신경 과학", "sci.life.immun": "면역학",
  "sci.earth": "지구 과학",
  "sci.earth.geology": "지질학", "sci.earth.mineral": "광물학", "sci.earth.atmos": "대기 · 기후 과학", "sci.earth.ocean": "해양학",
  "sci.astro": "천문 · 우주 과학",
  "sci.astro.solar": "태양계 · 천체 역학", "sci.astro.stellar": "항성 천문학", "sci.astro.cosmo": "우주론",
  "sci.astro.exo": "외계 행성", "sci.astro.obs": "관측 천문학",
  "sci.eng": "공학",
  "sci.eng.mech": "기계 · 열 공학", "sci.eng.elec": "전기 · 전자 공학", "sci.eng.chem": "화학 공학", "sci.eng.mater": "재료 공학",
  "sci.eng.nuclear": "원자력 공학", "sci.eng.aero": "항공 우주 공학", "sci.eng.comp": "컴퓨터 · 정보", "sci.eng.bio": "생명 공학",
  "sci.med": "의 · 약학",
  "sci.med.anatomy": "인체의 구조와 기능", "sci.med.pharm": "약리학", "sci.med.path": "병리 · 감염",
  "sci.med.public": "공중 보건 · 역학", "sci.med.clinical": "임상 시험 · 신약 개발",
  "sci.meta": "과학사 · 과학 철학",
  "sci.meta.history": "과학사", "sci.meta.phil": "과학 철학", "sci.meta.ethics": "연구 윤리 · 과학과 사회",
  // 다음 과목 — 과학 단원의 질문이 건너가는 곳(아직 단원 없음)
  his: "역사", soc: "사회",
};
export const ROOT = "sci.basic";
// 지도에 보이는 큰 가지의 차례
export const BRANCHES = ["sci.basic", "sci.phys", "sci.chem", "sci.life", "sci.earth", "sci.astro", "sci.eng", "sci.med", "sci.meta", "his", "soc"];
export const branchOf = (f) => (f || "").split(".").slice(0, 2).join(".");
export const fieldName = (f) => FIELDS[f] || f;
