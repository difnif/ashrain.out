// 학년 · 학기 찾기 — 단원 · 유형 이름과 프린트의 표시(부제 · 제목 · 초등/중등 · 보관함 학년)에서 「몇 학년 몇 학기 몇 단원」을 찾는다 (순수 함수)
// 쓰는 곳: 보고서 「학년 · 학기 비중」 띠 · 단원별 그림 · 코멘트 「몇 단원부터 몇 단원까지」
// 단원표는 2015 · 2022 개정 교과서 단원 차례(초등은 단원 번호, 중등은 중단원 차례). 한 이름이 여러 학기에 있으면(분수의 나눗셈 · 다각형 · 규칙 찾기 …)
// 그 프린트의 표시(「4-2 다각형」 · 초5)나 그 학생의 다른 단원(기준 학년)에 가까운 쪽을 고른다. 못 찾으면 「모름」 — 강사가 보고서 화면에서 한 번 정하면 다음부터 그대로(gradeMap).
// 믿는 차례: 강사가 정한 것 > 단원 이름 그대로인 유형 이름 > 프린트에 적힌 「N-M」 > 보관함 학년 + 찾는 말 > 찾는 말만

// [학년·학기, [[단원 번호, 단원 이름, …찾는 말]]] — 한 글자 찾는 말(원 · 구 · 만 …)은 이름 전체가 같을 때만
const C = [
  ["초1-1", [[1, "9까지의 수"], [2, "여러 가지 모양"], [3, "덧셈과 뺄셈"], [4, "비교하기"], [5, "50까지의 수"]]],
  ["초1-2", [[1, "100까지의 수"], [2, "덧셈과 뺄셈(1)"], [3, "모양과 시각"], [4, "덧셈과 뺄셈(2)"], [5, "규칙 찾기", "시계 보기와 규칙 찾기"], [6, "덧셈과 뺄셈(3)"]]],
  ["초2-1", [[1, "세 자리 수"], [2, "여러 가지 도형"], [3, "덧셈과 뺄셈"], [4, "길이 재기"], [5, "분류하기"], [6, "곱셈"]]],
  ["초2-2", [[1, "네 자리 수"], [2, "곱셈구구"], [3, "길이 재기"], [4, "시각과 시간", "달력"], [5, "표와 그래프", "표로 나타내기", "그래프로 나타내기"], [6, "규칙 찾기", "덧셈표", "곱셈표", "무늬에서 규칙", "모양에서 규칙", "생활에서 규칙"]]],
  ["초3-1", [[1, "덧셈과 뺄셈"], [2, "평면도형", "직각삼각형", "직사각형", "정사각형", "선분", "반직선"], [3, "나눗셈"], [4, "곱셈"], [5, "길이와 시간"], [6, "분수와 소수"]]],
  ["초3-2", [[1, "곱셈"], [2, "나눗셈"], [3, "원", "원의 중심", "반지름"], [4, "분수", "대분수", "가분수"], [5, "들이와 무게", "들이", "무게", "저울"], [6, "자료의 정리", "그림그래프"]]],
  ["초4-1", [[1, "큰 수", "만", "억", "조"], [2, "각도"], [3, "곱셈과 나눗셈"], [4, "평면도형의 이동", "밀기", "뒤집기", "돌리기"], [5, "막대그래프"], [6, "규칙 찾기", "수의 배열", "도형의 배열", "계산식에서 규칙"]]],
  ["초4-2", [[1, "분수의 덧셈과 뺄셈", "분수의 덧셈", "분수의 뺄셈", "대분수의 덧셈", "대분수의 뺄셈"], [2, "삼각형", "이등변삼각형", "정삼각형", "예각삼각형", "둔각삼각형"], [3, "소수의 덧셈과 뺄셈", "소수 두 자리 수", "소수 세 자리 수"],
    [4, "사각형", "수직", "평행", "사다리꼴", "평행사변형", "마름모"], [5, "꺾은선그래프"], [6, "다각형", "대각선", "정다각형", "모양 만들기", "모양 채우기"]]],
  ["초5-1", [[1, "자연수의 혼합 계산", "혼합 계산"], [2, "약수와 배수", "약수", "배수", "공약수", "공배수"], [3, "규칙과 대응", "대응"], [4, "약분과 통분", "약분", "통분"],
    [5, "분수의 덧셈과 뺄셈", "분수의 덧셈", "분수의 뺄셈"], [6, "다각형의 둘레와 넓이", "둘레와 넓이"]]],
  ["초5-2", [[1, "수의 범위와 어림하기", "수의 범위", "어림하기", "이상과 이하", "초과와 미만", "올림", "버림", "반올림"], [2, "분수의 곱셈", "(분수)×(자연수)", "(자연수)×(분수)", "(분수)×(분수)", "분수의 곱셈의 활용"],
    [3, "합동과 대칭", "합동", "대칭", "선대칭", "점대칭"], [4, "소수의 곱셈", "소수와 자연수의 곱셈"], [5, "직육면체", "직육면체와 정육면체", "정육면체", "겨냥도"], [6, "평균과 가능성", "평균", "가능성"]]],
  ["초6-1", [[1, "분수의 나눗셈", "(분수)÷(자연수)", "(자연수)÷(자연수)"], [2, "각기둥과 각뿔", "각기둥", "각뿔"], [3, "소수의 나눗셈", "(소수)÷(자연수)"], [4, "비와 비율", "비율", "백분율"],
    [5, "여러 가지 그래프", "띠그래프", "원그래프"], [6, "직육면체의 부피와 겉넓이", "부피와 겉넓이", "겉넓이"]]],
  ["초6-2", [[1, "분수의 나눗셈", "(분수)÷(분수)", "(자연수)÷(분수)"], [2, "소수의 나눗셈", "(소수)÷(소수)", "(자연수)÷(소수)"], [3, "공간과 입체", "쌓기나무"],
    [4, "비례식과 비례배분", "비의 성질", "비례식", "비례배분"], [5, "원의 넓이", "원주와 지름", "원주율", "원주", "색칠한 부분"], [6, "원기둥, 원뿔, 구", "원기둥", "원뿔", "구"]]],
  ["중1-1", [[1, "소인수분해", "소수와 합성수", "거듭제곱"], [2, "최대공약수와 최소공배수", "최대공약수", "최소공배수"], [3, "정수와 유리수", "유리수", "절댓값"], [4, "정수와 유리수의 계산", "유리수의 덧셈", "유리수의 뺄셈", "유리수의 곱셈", "유리수의 나눗셈"],
    [5, "문자의 사용과 식의 계산", "문자와 식", "문자의 사용", "식의 값", "일차식", "곱셈과 나눗셈 기호의 생략", "다항식과 일차식"], [6, "일차방정식", "방정식과 그 해", "등식의 성질"],
    [7, "일차방정식의 활용"], [8, "좌표평면과 그래프", "좌표평면", "순서쌍", "그래프의 해석"], [9, "정비례와 반비례", "정비례", "반비례", "그래프와 비례"]]],
  ["중1-2", [[1, "기본 도형", "점, 선, 면", "맞꼭지각"], [2, "위치 관계", "평행선", "꼬인 위치"], [3, "작도와 합동", "작도", "삼각형의 합동", "삼각형의 작도"], [4, "다각형", "내각", "외각", "평면도형의 성질"],
    [5, "원과 부채꼴", "부채꼴", "색칠한 부분"], [6, "다면체와 회전체", "다면체", "회전체", "입체도형의 성질"], [7, "입체도형의 겉넓이와 부피", "겉넓이", "원뿔대"], [8, "자료의 정리와 해석", "줄기와 잎", "도수분포", "히스토그램", "상대도수"]]],
  ["중2-1", [[1, "유리수와 순환소수", "순환소수", "유리수의 소수 표현"], [2, "식의 계산", "단항식의 계산", "다항식의 계산", "지수법칙"], [3, "일차부등식", "부등식"], [4, "연립일차방정식", "연립방정식"],
    [5, "일차함수와 그 그래프", "일차함수와 그래프", "일차함수", "기울기", "절편"],
    [6, "일차함수와 일차방정식의 관계", "두 직선의 교점", "직선이 도형과 만날 조건", "넓이를 이등분하는 직선", "세 직선으로 삼각형", "넓이가 주어질 때 미지수"]]],
  ["중2-2", [[1, "삼각형의 성질", "이등변삼각형의 성질", "외심", "내심"], [2, "사각형의 성질", "여러 가지 사각형", "평행사변형의 성질", "평행사변형이 되는 조건"], [3, "도형의 닮음", "닮음", "닮음 조건"], [4, "평행선과 선분의 길이의 비", "무게중심"],
    [5, "피타고라스 정리"], [6, "경우의 수"], [7, "확률"]]],
  ["중3-1", [[1, "제곱근과 실수", "제곱근", "무리수", "실수"], [2, "근호를 포함한 식의 계산", "근호", "분모의 유리화"], [3, "다항식의 곱셈", "곱셈 공식"], [4, "인수분해"], [5, "이차방정식"], [6, "이차함수와 그 그래프", "이차함수"]]],
  ["중3-2", [[1, "삼각비"], [2, "삼각비의 활용"], [3, "원과 직선", "원의 현", "접선"], [4, "원주각"], [5, "대푯값과 산포도", "대푯값", "산포도", "분산", "표준편차"], [6, "상관관계", "산점도"]]],
  ["고1", [[1, "다항식의 연산"], [2, "나머지정리", "항등식"], [3, "인수분해"], [4, "복소수"], [5, "이차방정식과 이차함수", "판별식"], [6, "여러 가지 방정식"], [7, "여러 가지 부등식"], [8, "평면좌표"], [9, "직선의 방정식"],
    [10, "원의 방정식"], [11, "도형의 이동"], [12, "집합"], [13, "명제"], [14, "함수"], [15, "유리함수"], [16, "무리함수"], [17, "순열과 조합", "순열", "조합"], [18, "행렬"]]],
];
export const GRADES = C.map(([g]) => g);
const SCH = { 초: 0, 중: 1, 고: 2 };
const norm = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
export const normName = norm;
const KEYS = [];
for (const [g, units] of C) for (const [no, name, ...more] of units) for (const k of [name, ...more]) KEYS.push({ g, no, unit: name, key: norm(k), exactOnly: norm(k).length <= 1 });
const UNITS = new Map(C.map(([g, us]) => [g, new Map(us.map(([no, name]) => [no, name]))]));
export const unitName = (g, no) => UNITS.get(g)?.get(no) || "";

// 차례 번호(거리 재기용) — 「초3」처럼 학기가 없으면 두 학기 사이
export function gradeIndex(g) {
  const i = GRADES.indexOf(g);
  if (i >= 0) return i;
  const j = GRADES.indexOf(`${g}-1`);
  return j >= 0 ? j + 0.5 : -1;
}
// 늘어놓는 차례
export function gradeKey(g) {
  const m = /^(초|중|고)(\d)(?:-(\d))?$/.exec(g || "");
  return m ? SCH[m[1]] * 100 + +m[2] * 10 + (m[3] ? +m[3] * 2 : 3) : 9999;
}
export const gradeLabel = (g) => g || "모름";
// 풀어 쓴 말 — 「초6-2」 → 「초등 6학년 2학기」(long: 「초등학교 6학년 2학기」), 「초3」 → 「초등 3학년」, 「고1」 → 「고등 1학년」
export function gradeWords(g, long = false) {
  const m = /^(초|중|고)(\d)(?:-(\d))?$/.exec(g || "");
  if (!m) return "";
  const sch = long ? { 초: "초등학교", 중: "중학교", 고: "고등학교" }[m[1]] : { 초: "초등", 중: "중등", 고: "고등" }[m[1]];
  return `${sch} ${m[2]}학년${m[3] ? ` ${m[3]}학기` : ""}`;
}

// 이름 속 학년 · 학기 — 「[중1-1]」 「중1 1」 「초6-2」 「초등수학6-2」 「중등수학1(상)」 「초등학교 5 학년 2 학기」 「2학년 2학기」 「6-2」
// 학교가 안 적힌 것은 프린트의 초등/중등(lv) → 보관함 학년(gr) → 「중간 · 기말」이면 중 → 기준 학년(anchor) → 초 차례로 정한다
export function gradeToken(text, o = {}) {
  const t = String(text || "");
  const { anchor = -1, lv = "", gr = "" } = o;
  let m = /(초|중)\s*([1-6])\s*[-–]\s*([12])(?![\d.])/.exec(t);
  if (m && !(m[1] === "중" && +m[2] > 3)) return `${m[1]}${m[2]}-${m[3]}`;
  m = /(초|중)\s*([1-6])\s+([12])(?![\d.\-–]|\s*(?:회|차|번|단원|개|문|제|쪽|일|월|등|명))/.exec(t);
  if (m && !(m[1] === "중" && +m[2] > 3)) return `${m[1]}${m[2]}-${m[3]}`;
  m = /초등수학\s*([1-6])\s*-\s*([12])/.exec(t); if (m) return `초${m[1]}-${m[2]}`;
  m = /중등수학\s*([1-3])\s*\(\s*(상|하)\s*\)/.exec(t); if (m) return `중${m[1]}-${m[2] === "상" ? 1 : 2}`;
  m = /(초등|중)학교\s*([1-6])\s*학년\s*([12])\s*학기/.exec(t); if (m) return `${m[1] === "초등" ? "초" : "중"}${m[2]}-${m[3]}`;
  m = /(?<!\d)([1-6])\s*학년\s*([12])\s*학기/.exec(t) || /(?<![\d/.:\-–])([1-6])\s*-\s*([12])(?![\d/.\-–])/.exec(t);
  if (!m) return null;
  let sch = lv || (gr ? gr[0] : "") || (/중간|기말|내신/.test(t) ? "중" : "") || (anchor >= GRADES.indexOf("중1-1") && +m[1] <= 3 ? "중" : "초");
  if (sch === "중" && +m[1] > 3) sch = "초";
  if (sch === "고") sch = "중";
  return `${sch}${m[1]}-${m[2]}`;
}
// 학기 없이 학년만 — 「3학년」 「초2 학력평가」
export function gradeOnly(text, lv = "") {
  const t = String(text || "");
  let m = /(초|중)\s*([1-6])(?![\d\-–]|\s*[12](?!\d))/.exec(t);
  if (m && !(m[1] === "중" && +m[2] > 3) && !/예비\s*중/.test(t)) return `${m[1]}${m[2]}`;
  m = /(?<!\d)([1-6])\s*학년(?!\s*[12]\s*학기)/.exec(t);
  if (m) { const sch = lv === "중" && +m[1] <= 3 ? "중" : "초"; return `${sch}${m[1]}`; }
  return "";
}

// 단원 · 유형 이름 → {g, no, unit, strong(이름이 단원 이름 그대로), span?} 또는 null
// o = {anchor: 가까운 쪽을 고를 기준 번호, lv: 초|중(같은 학교면 조금 더), gr: 「초5」(같은 학년이면 더), only: 이 학기 안에서만}
export function unitGrade(name, o = {}) {
  const n = norm(name);
  if (!n || n === "미분류") return null;
  const { anchor = -1, lv = "", gr = "", only = "" } = o;
  const pool = only ? KEYS.filter((k) => k.g === only) : KEYS;
  let hits = pool.filter((k) => k.key === n);
  const exact = hits.length > 0;
  if (!exact) {
    hits = pool.filter((k) => !k.exactOnly && k.key.length >= 2 && n.includes(k.key));
    hits = hits.filter((k) => !hits.some((x) => x.g === k.g && x.key.length > k.key.length && x.key.includes(k.key)));   // 「일차방정식」은 「일차방정식의 활용」에 들어 있으면 뺌
  }
  if (!hits.length) return null;
  // 학기마다 맞은 말의 길이를 더해 견준다 — 「덧셈표에서 규칙 찾기」는 「규칙 찾기」(1-2 · 2-2 · 4-1)만 맞은 학기보다 「덧셈표」도 맞은 2-2로
  const sum = new Map();
  for (const k of new Map(hits.map((h) => [h.g + "\u0001" + h.key, h])).values()) sum.set(k.g, (sum.get(k.g) || 0) + k.key.length);
  const val = (k) => sum.get(k.g) + (lv && k.g[0] === lv ? 2 : 0) + (gr && k.g.startsWith(gr) ? 5 : 0) + (anchor >= 0 ? -10 * Math.abs(gradeIndex(k.g) - anchor) : gradeIndex(k.g) * 0.01);
  const best = [...hits].sort((a, b) => val(b) - val(a) || b.key.length - a.key.length)[0];
  const inG = hits.filter((k) => k.g === best.g);
  // 같은 학기의 단원 여럿이 이름에 함께 있으면(「들이와 무게 그림그래프」 「표와 그래프·규칙 찾기」) 그 사이 전부
  const nos = exact ? [best.no] : [...new Set(inG.filter((k) => k.key.length >= 3 || k.no === best.no).map((k) => k.no))].sort((a, b) => a - b);
  const out = { g: best.g, no: best.no, unit: best.unit, strong: exact, klen: sum.get(best.g), far: anchor >= 0 ? Math.abs(gradeIndex(best.g) - anchor) : 0 };
  if (nos.length > 1) { out.span = [nos[0], nos[nos.length - 1]]; out.no = null; out.unit = null; }
  return out;
}
// 이름이 들어 있는 학기들(여럿이면 애매)
export function unitCandidates(name) {
  const n = norm(name);
  if (!n || n === "미분류") return [];
  let hits = KEYS.filter((k) => k.key === n);
  if (!hits.length) hits = KEYS.filter((k) => !k.exactOnly && k.key.length >= 2 && n.includes(k.key));
  return [...new Set(hits.map((k) => k.g))];
}
// 학생 학년(「중2」 「초6」) → 기준 번호(그 학년 1학기)
export function studentAnchor(grade) {
  const m = /(초|중|고)\s*([1-6])/.exec(String(grade || ""));
  if (!m) return -1;
  return m[1] === "고" ? GRADES.indexOf("고1") : GRADES.indexOf(`${m[1]}${m[2]}-1`);
}
const lastNo = (g) => Math.max(0, ...(UNITS.get(g) ? [...UNITS.get(g).keys()] : [0]));

// 한 줄(문항 뭉치)을 학년 · 학기 · 단원에 놓기
// r = {name: 유형 이름(없으면 프린트 제목), title: 프린트 제목(강사도구 문항), sub: 프린트 부제, lv: 초|중, gr: 보관함 학년, n, wrong,
//      set: 프린트에 정해 둔 학년 · 학기(「초4-1」), setNo: 그 단원 번호(없으면 null)} — set은 강사가 프린트 화면에서 정한 것이라 보고서 화면 규칙(map)보다 먼저
export function placeRow(r, anchor = -1, map = null) {
  const title = r.title || "", sub = r.sub || "", hint = `${sub} ${title}`.trim();
  const lv = r.lv || "";
  const gr = r.gr || gradeOnly(hint, lv) || "";
  const who = norm(title || r.name);                                  // 강사가 정할 때의 이름(프린트 제목, 외부 보고서는 단원 이름)
  const set = r.set || (map ? map[who] || map[norm(r.name)] || "" : "");
  const pin = r.set && r.setNo != null && unitName(r.set, r.setNo) ? { g: r.set, no: r.setNo, unit: unitName(r.set, r.setNo) } : null;     // 단원까지 정한 프린트
  const o0 = { anchor, lv, gr };
  const tok = set && /-/.test(set) ? set : gradeToken(hint, o0) || (title ? null : gradeToken(r.name, o0));
  const ctx = tok ? gradeIndex(tok) : set ? gradeIndex(set) : gr ? gradeIndex(gr) : anchor;
  const o = { anchor: ctx, lv, gr: tok ? tok.slice(0, 2) : gr };
  const un = unitGrade(r.name, o), uh = hint ? unitGrade(hint, o) : null;
  const inGr = (x, g) => x && x.g.startsWith(g);
  let u = null, from = "";                                              // from = 단원을 어디서 찾았나(un 이름 · uh 부제+제목)
  const pick = (...xs) => { for (const [x, f] of xs) if (x) { from = f; return x; } return null; };
  if (pin) u = pin;
  else if (set) u = pick([un && inGr(un, set) && un, "un"], [uh && inGr(uh, set) && uh, "uh"]) || { g: set, no: null, unit: null };
  else if (un && un.strong) u = pick([un, "un"]);                        // 유형 이름이 단원 이름 그대로
  else if (tok) u = pick([un && un.g === tok && un, "un"], [uh && uh.g === tok && uh, "uh"]) || { g: tok, no: null, unit: null };
  else if (gr) u = pick([inGr(un, gr) && un, "un"], [inGr(uh, gr) && uh, "uh"], [un && un.far <= 2.5 && un, "un"], [uh && uh.far <= 2.5 && uh, "uh"]) || { g: gr, no: null, unit: null };
  else {
    // 표시가 없으면 이름만으로 — 이름 일부만 맞은 것(「평행이동」 속 「평행」)이 기준 학년에서 두 해 넘게 멀면 믿지 않는다(모름 → 강사가 정함)
    const near = (x) => x && (x.strong || anchor < 0 || x.far <= 4) && x;
    const n1 = near(un), h1 = near(uh);
    u = pick([h1 && h1.strong && h1, "uh"], [n1 && (!h1 || n1.klen >= h1.klen) && n1, "un"], [h1, "uh"], [n1, "un"]);
  }
  if (!u) return { g: "", who, name: title || r.name };
  u = { g: u.g, no: u.no ?? null, unit: u.unit ?? null, span: u.span || null };
  const fixed = !!(set || tok);
  let full = /^(초|중)\d-\d$/.test(u.g);
  // 단원 번호가 적힌 제목 — 「5,6단원」 「1~2단원」 「5·6단원」 · 「전범위」 「전 단원」
  let numbered = false;
  if (full && hint && !pin) {
    let m = /(?<!\d)([1-9])\s*[,·~∼\-–]\s*([1-9])\s*단원/.exec(hint);
    if (m) { const a = Math.min(+m[1], +m[2]), b = Math.max(+m[1], +m[2]); if (b <= lastNo(u.g)) { u.span = [a, b]; u.no = null; numbered = true; } }
    else if (/전\s*범위|전\s*단원|전체/.test(hint)) { u.span = [1, lastNo(u.g)]; u.no = null; numbered = true; }
    else if (u.no == null && !u.span && (m = /(?<![\d,·~])([1-9])\s*단원/.exec(hint)) && +m[1] <= lastNo(u.g)) { u.no = +m[1]; numbered = true; }
  }
  // 부제가 「처음 유형 ~ 끝 유형」(매쓰플랫 변환 · 시험 범위)이면 그 사이 단원. 두 학기에 걸치면 단원은 정하지 않는다
  const rg = sub.split(/\s[~∼]\s/);
  if (rg.length === 2 && !numbered && !pin) {
    const a = unitGrade(rg[0], o), b = unitGrade(rg[1], o);
    if (a && b && a.g === b.g && (!fixed || a.g === u.g)) {
      if (u.g !== a.g) { u = { g: a.g, no: null, unit: null, span: null }; full = true; }
      const nos = [a.no ?? a.span?.[0], b.no ?? b.span?.[1], u.no, u.span?.[0], u.span?.[1]].filter((x) => x != null);
      const lo = Math.min(...nos), hi = Math.max(...nos);
      if (lo === hi) { u.no = lo; u.span = null; } else { u.span = [lo, hi]; u.no = null; }
    } else if (a && b && a.g !== b.g) {
      if (!fixed && a.g.slice(0, 2) === b.g.slice(0, 2)) u = { g: a.g.slice(0, 2), no: null, unit: null, span: null };   // 「일차함수 ~ 확률」 → 학년만
      else if (from !== "un") { u.no = null; u.unit = null; u.span = null; }                                             // 범위가 넓은 시험 — 단원 하나로 적지 않음
    }
  }
  if (u.span && u.span[0] === u.span[1]) { u.no = u.span[0]; u.span = null; }
  if (u.no != null) u.unit = unitName(u.g, u.no) || u.unit;
  const el = u.g.startsWith("초");
  const label = u.no != null ? `${u.g} ${u.unit}`
    : u.span ? (el ? `${u.g} ${u.span[0]}~${u.span[1]}단원` : `${u.g} ${unitName(u.g, u.span[0])} ~ ${unitName(u.g, u.span[1])}`)
    : title || r.name;
  const key = u.no != null ? `${u.g}#${u.no}` : u.span ? `${u.g}#${u.span[0]}-${u.span[1]}` : `${u.g}#?${norm(title || r.name)}`;
  return { ...u, key, label, who, name: title || r.name, set: !!set };
}

// 문항 뭉치들 → 학년 · 학기 비중(band) · 단원(units) · 못 찾은 이름(unknown) · 이름마다 놓인 곳(names, 강사 확인용 — 못 찾은 문항이 있는 이름이 먼저)
export function gradeBand(rows, anchor0 = -1, map = null) {
  // 기준 학년: 학년 · 학기가 확실한 줄(프린트에 적혔거나, 한 학기에만 있는 단원)의 가운데(문항 수로). 없으면 학생 학년
  const sure = [];
  for (const r of rows) {
    const p = placeRow(r, -1, map);
    const gs = unitCandidates(r.name), un = gs.length === 1 ? unitGrade(r.name) : null;
    // 확실한 줄 — 강사가 정함 · 프린트에 「N-M」 · 한 학기에만 있는 단원 이름(그대로이거나 네 글자 넘게 맞음)
    const certain = p.g && /-/.test(p.g) && (p.set || gradeToken(`${r.sub || ""} ${r.title || ""}`, { lv: r.lv, gr: r.gr }) || (un && (un.strong || un.klen >= 4)));
    if (certain) sure.push([gradeIndex(p.g), r.n || 0]);
  }
  sure.sort((a, b) => a[0] - b[0]);
  const half = sure.reduce((a, x) => a + x[1], 0) / 2;
  let anchor = anchor0, acc = 0;
  for (const [i, n] of sure) { acc += n; if (acc >= half && n) { anchor = i; break; } }
  const by = new Map(), units = new Map(), unknown = new Map(), names = new Map();
  for (const r of rows) {
    if (!r.n) continue;
    const p = placeRow(r, anchor, map);
    const nm = names.get(p.who) || { who: p.who, name: p.name, g: "", n: 0, un: 0, set: !!p.set, at: new Map() };       // un = 그 이름(프린트)에서 못 찾은 문항 수
    nm.n += r.n; if (p.g) { nm.g = nm.g || p.g; nm.at.set(p.label, (nm.at.get(p.label) || 0) + r.n); } else nm.un += r.n;
    names.set(p.who, nm);
    if (!p.g) {                                                          // 못 찾은 것 — 단원 줄에는 제 이름으로(띠그래프 「출제 · 오답 비중」에 씀), 학년 띠에는 「모름」
      unknown.set(p.name, (unknown.get(p.name) || 0) + r.n);
      const k = `#?${p.who}`, u = units.get(k) || { key: k, g: "", no: null, span: null, unit: null, label: p.name, n: 0, wrong: 0 };
      u.n += r.n; u.wrong += r.wrong || 0; units.set(k, u);
      continue;
    }
    by.set(p.g, (by.get(p.g) || 0) + r.n);
    const u = units.get(p.key) || { key: p.key, g: p.g, no: p.no, span: p.span, unit: p.unit, label: p.label, n: 0, wrong: 0 };
    u.n += r.n; u.wrong += r.wrong || 0; units.set(p.key, u);
  }
  const nu = [...unknown.values()].reduce((a, b) => a + b, 0);
  const tot = [...by.values()].reduce((a, b) => a + b, 0) + nu || 1;
  const band = [...by.entries()].sort((a, b) => gradeKey(a[0]) - gradeKey(b[0])).map(([g, n]) => ({ g, label: gradeLabel(g), n, pct: Math.round((1000 * n) / tot) / 10 }));
  if (nu) band.push({ g: "", label: "모름", n: nu, pct: Math.round((1000 * nu) / tot) / 10 });
  const us = [...units.values()].sort((a, b) => gradeKey(a.g) - gradeKey(b.g) || (a.no ?? a.span?.[0] ?? 99) - (b.no ?? b.span?.[0] ?? 99) || (a.span ? 1 : 0) - (b.span ? 1 : 0))
    .map((u) => ({ ...u, rate: u.n ? Math.round((1000 * u.wrong) / u.n) / 10 : 0 }));
  return { band, units: us, unknown: [...unknown.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    // names[].where = 놓인 단원(여럿이면 문항이 많은 것 「외 n」)
    names: [...names.values()].map(({ at, ...x }) => { const ls = [...at.entries()].sort((a, b) => b[1] - a[1]); return { ...x, where: ls.length ? ls[0][0] + (ls.length > 1 ? ` 외 ${ls.length - 1}` : "") : "" }; })
      .sort((a, b) => (a.un ? 0 : 1) - (b.un ? 0 : 1) || b.n - a.n), anchor };
}

// 「몇 단원부터 몇 단원까지」 — 비중 10% 넘는 학기(많은 순 두 개까지, 학년 차례로), 그 학기 안에서 3% 넘게 낸 단원의 처음 · 끝.
// 단원을 모르는 학기(프린트 제목으로만 맞춘 것 · 「초2」처럼 학기를 모르는 것)는 from · to 없이 — 코멘트에서 「… 과정」이라고 적는다
export function studyRange(units) {
  const known = units.filter((u) => u.g);
  const tot = known.reduce((a, u) => a + u.n, 0) || 1;
  const byG = new Map();
  for (const u of known) { if (!byG.has(u.g)) byG.set(u.g, []); byG.get(u.g).push(u); }
  const gs = [...byG.entries()].map(([g, us]) => ({ g, n: us.reduce((a, u) => a + u.n, 0), us }))
    .filter((x) => x.n / tot >= 0.1).sort((a, b) => b.n - a.n).slice(0, 2).sort((a, b) => gradeKey(a.g) - gradeKey(b.g));
  return gs.map(({ g, n, us }) => {
    const per = new Map();
    const add = (no, w) => per.set(no, (per.get(no) || 0) + w);
    for (const u of us) {
      if (u.no != null) add(u.no, u.n);
      else if (u.span) for (let k = u.span[0]; k <= u.span[1]; k++) add(k, u.n / (u.span[1] - u.span[0] + 1));
    }
    const ok = [...per.entries()].filter(([, w]) => w / n >= 0.03).map(([no]) => no).sort((a, b) => a - b);
    const U = (no) => ({ no, unit: unitName(g, no) });
    return { g, label: gradeLabel(g), pct: Math.round((100 * n) / tot), from: ok.length ? U(ok[0]) : null, to: ok.length ? U(ok[ok.length - 1]) : null };
  });
}
