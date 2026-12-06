// ashrain.out — 강사도구 「동물 버전 출력」이 되는 프린트 (animalsets.js) — 키위새판 13세트(중1 일차방정식의 활용)
// 키위새판(code · 크리스마스 양식)과 같은 수 · 같은 차례의 일반판(base_code · 중등 양식). 문항 글은 시청각 해설 자료(src/features/display/basics/<kw · base>.js).
// 동물 버전은 키위새판 코드로 찍는다(문항 자리가 같아 채점 · 스캔본이 그대로) — 레이아웃만이면 일반판 글, 문제 표현까지면 키위새판 글을 그 동물로 바꾼 글.
// 만든 곳: avgen/g_mw.py 의 TYPES · avgen/codes.json — 세트를 더하면 같은 꼴로 한 줄
export const ANIMAL_SETS = [
  {"code": "AWSVPE", "base_code": "DBVWEE", "kw": "m-kwx", "base": "m-eqx", "title": "키위새 일차방정식 — 연산에서 활용까지", "base_title": "일차방정식 — 연산에서 활용까지", "short": "연산에서 활용까지", "stages": {"1": "이항 — ax + b = c", "2": "양변에 x가 있는 식", "3": "괄호 · 분수 · 소수", "4": "문장을 식으로", "5": "활용 맛보기"}},
  {"code": "CSD4X3", "base_code": "ZEJDDF", "kw": "m-kwnum", "base": "m-eqnum", "title": "키위새 일차방정식 — 수", "base_title": "일차방정식의 활용 — 수", "short": "수", "stages": {"1": "어떤 수", "2": "양쪽에 어떤 수", "3": "연속하는 수", "4": "자리 숫자", "5": "두 수의 관계"}},
  {"code": "5JB48E", "base_code": "EZ2X8N", "kw": "m-kwage", "base": "m-eqage", "title": "키위새 일차방정식 — 나이", "base_title": "일차방정식의 활용 — 나이", "short": "나이", "stages": {"1": "나이의 합", "2": "몇 배가 되는 해", "3": "몇 년 전", "4": "지금 나이 구하기", "5": "세 사람의 나이"}},
  {"code": "WGJPFY", "base_code": "QHXYEM", "kw": "m-kwcnt", "base": "m-eqcnt", "title": "키위새 일차방정식 — 개수와 금액", "base_title": "일차방정식의 활용 — 개수와 금액", "short": "개수와 금액", "stages": {"1": "두 물건의 값", "2": "다리 수", "3": "동전", "4": "거스름돈", "5": "개수 사이의 관계"}},
  {"code": "RCHCR4", "base_code": "YFEE8D", "kw": "m-kwshr", "base": "m-eqshr", "title": "키위새 일차방정식 — 과부족(나누어 주기)", "base_title": "일차방정식의 활용 — 과부족(나누어 주기)", "short": "과부족", "stages": {"1": "사람 수 구하기", "2": "전체 개수 구하기", "3": "긴 의자", "4": "남는 텐트", "5": "마지막 한 사람"}},
  {"code": "BNGQXN", "base_code": "KNUWZC", "kw": "m-kwspd", "base": "m-eqspd", "title": "키위새 일차방정식 — 거리 · 속력 · 시간", "base_title": "일차방정식의 활용 — 거리 · 속력 · 시간", "short": "거리 속력 시간", "stages": {"1": "왕복", "2": "도중에 속력 바꾸기", "3": "따라잡기", "4": "마주 보고 가기", "5": "기차와 다리"}},
  {"code": "6KH76U", "base_code": "48MSQ8", "kw": "m-kwsalt", "base": "m-eqsalt", "title": "키위새 일차방정식 — 농도", "base_title": "일차방정식의 활용 — 농도", "short": "농도", "stages": {"1": "물 넣기", "2": "물 증발", "3": "소금 넣기", "4": "두 소금물 섞기", "5": "퍼내고 물 채우기"}},
  {"code": "6QZS5E", "base_code": "N7ANP9", "kw": "m-kwprc", "base": "m-eqprc", "title": "키위새 일차방정식 — 원가와 정가", "base_title": "일차방정식의 활용 — 원가와 정가", "short": "원가와 정가", "stages": {"1": "이익을 붙인 정가", "2": "할인 금액과 이익", "3": "할인율", "4": "이익률과 할인율", "5": "여러 개 팔기"}},
  {"code": "GUA6CT", "base_code": "YAXNEM", "kw": "m-kwwrk", "base": "m-eqwrk", "title": "키위새 일차방정식 — 일의 양", "base_title": "일차방정식의 활용 — 일의 양", "short": "일의 양", "stages": {"1": "함께 하기", "2": "이어서 하기", "3": "함께 하다 혼자", "4": "채우는 관과 빼는 관", "5": "세 사람"}},
  {"code": "3XYDZJ", "base_code": "25XKGD", "kw": "m-kwfig", "base": "m-eqfig", "title": "키위새 일차방정식 — 도형", "base_title": "일차방정식의 활용 — 도형", "short": "도형", "stages": {"1": "직사각형의 둘레", "2": "넓이가 같은 직사각형", "3": "삼각형의 둘레", "4": "사다리꼴의 넓이", "5": "철사로 만든 직사각형"}},
  {"code": "V9M9DG", "base_code": "ZVFVB3", "kw": "m-kwrate", "base": "m-eqrate", "title": "키위새 일차방정식 — 증가와 감소", "base_title": "일차방정식의 활용 — 증가와 감소", "short": "증가와 감소", "stages": {"1": "늘어난 뒤", "2": "줄어든 뒤", "3": "남녀 늘고 줄고", "4": "올렸다가 내리기", "5": "전체 증가율"}},
  {"code": "7VVV7W", "base_code": "AVN2W2", "kw": "m-kwclk", "base": "m-eqclk", "title": "키위새 일차방정식 — 시계", "base_title": "일차방정식의 활용 — 시계", "short": "시계", "stages": {"1": "바늘이 움직이는 각", "2": "두 바늘이 겹칠 때", "3": "일직선일 때", "4": "직각일 때", "5": "주어진 각일 때"}},
  {"code": "4MYWJD", "base_code": "EMCUEA", "kw": "m-kwsav", "base": "m-eqsav", "title": "키위새 일차방정식 — 저금과 예금", "base_title": "일차방정식의 활용 — 저금과 예금", "short": "저금과 예금", "stages": {"1": "목표 금액", "2": "저금액이 같아질 때", "3": "2배가 될 때", "4": "쓰는 돈과 모으는 돈", "5": "단리 예금"}}
];
/** 프린트 코드(키위새판 · 일반판 어느 쪽이든) → 세트 */
export const animalSetOf = (code) => ANIMAL_SETS.find((s) => s.code === code || s.base_code === code) || null;
