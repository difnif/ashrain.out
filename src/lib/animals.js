// ashrain.out — 동물 버전 프린트 · 해설의 동물 102종 (src/lib/animals.js)
// 펫 97종(해우소 미드저니 그림 public/haeuso/pets/<id>-f · -s · -b.webp, scripts/haeuso-mj/pets/roster.json) + 키위새 · 도도새 · 타조 · 홍학 · 달팽이(선 그림 — animalArt.js).
// 강사도구 「동물 버전 출력」(레이아웃만 · 레이아웃 + 문제 표현) · 채점 화면 · 시청각 해설 재생 옵션이 같이 쓴다.
// 한 줄: id · name 이름 · g 무리 · size 몸집(S · M · L — 레이아웃 크기) · img 그림(pet = 미드저니 · svg = 선 그림) · asp [앞모습, 옆모습] 가로 ÷ 세로
//   (+ 무리 기본값을 덮는 것) base 문제 글에 쓰는 이름(「아기 펭귄」 → 펭귄 — 아빠 · 아기 같은 가족 말과 함께 쓰므로) · text 문제 표현
//   (true 종 이름 · "group" 무리 이름만 · false 레이아웃만) · legs 다리 수 · F 먹이(개수로 세는 말) · P 맛(젤리 · 케이크 · 잼 · 쿠키 앞) · H 사는 곳 · gname 무리 이름
//   faint 흑백으로 뽑으면 흐린 그림(하얗거나 아주 옅은 종 19 — 진하게 찍히는 부분이 12% 아래) — 프린트에서는 빼 둠(그림을 고쳐 넣으면 지움). 화면(컬러)에서는 그대로
// 문제 표현은 키위새판 글(키위새 · 키위 · 둥지)을 바꿔 만든다 — kiwiTo(). 조금이라도 어색한 종은 text false / "group".

export const GROUPS = [
  { id: "dog", name: "강아지", gname: "강아지", legs: 4, F: "간식", P: "고구마", H: "집" },
  { id: "cat", name: "고양이", gname: "고양이", legs: 4, F: "생선 과자", P: "우유", H: "집" },
  { id: "bird", name: "새", gname: "앵무새", legs: 2, fly: true, F: "해바라기씨", P: "사과", H: "둥지" },
  { id: "horse", name: "말", gname: "말", legs: 4, F: "당근", P: "당근", H: "마구간" },
  { id: "bear", name: "곰", gname: "곰", legs: 4, F: "산딸기", P: "꿀", H: "집" },
  { id: "farm", name: "농장", gname: "", legs: 4, F: "사과", P: "사과", H: "집" },
  { id: "wild", name: "야생", gname: "", legs: 4, F: "사과", P: "사과", H: "집" },
  { id: "extra", name: "더", gname: "새", legs: 2, F: "열매", P: "사과", H: "둥지" },
];
const GMAP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

export const ANIMALS = [
  {"id": "golden-retriever", "name": "골든 리트리버", "g": "dog", "size": "M", "img": "pet", "asp": [0.87, 0.98]},
  {"id": "dachshund", "name": "닥스훈트", "g": "dog", "size": "M", "img": "pet", "asp": [0.95, 1.52]},
  {"id": "maltese", "name": "말티즈", "g": "dog", "size": "S", "img": "pet", "asp": [0.71, 0.91], "faint": true},
  {"id": "schnauzer", "name": "미니어처 슈나우저", "g": "dog", "size": "M", "img": "pet", "asp": [0.71, 1.06]},
  {"id": "border-collie", "name": "보더콜리", "g": "dog", "size": "M", "img": "pet", "asp": [0.84, 0.81]},
  {"id": "black-lab", "name": "블랙 래브라도", "g": "dog", "size": "M", "img": "pet", "asp": [0.87, 0.98]},
  {"id": "beagle", "name": "비글", "g": "dog", "size": "M", "img": "pet", "asp": [0.71, 0.83]},
  {"id": "bichon", "name": "비숑 프리제", "g": "dog", "size": "M", "img": "pet", "asp": [0.84, 0.93]},
  {"id": "samoyed", "name": "사모예드", "g": "dog", "size": "M", "img": "pet", "asp": [0.8, 0.99], "faint": true},
  {"id": "sapsali", "name": "삽살개", "g": "dog", "size": "M", "img": "pet", "asp": [0.84, 1.0]},
  {"id": "shiba", "name": "시바견", "g": "dog", "size": "M", "img": "pet", "asp": [0.78, 0.93]},
  {"id": "husky", "name": "시베리안 허스키", "g": "dog", "size": "M", "img": "pet", "asp": [0.69, 0.81]},
  {"id": "shih-tzu", "name": "시츄", "g": "dog", "size": "M", "img": "pet", "asp": [0.8, 0.84], "faint": true},
  {"id": "yorkshire", "name": "요크셔테리어", "g": "dog", "size": "S", "img": "pet", "asp": [0.64, 0.77]},
  {"id": "corgi", "name": "웰시코기", "g": "dog", "size": "M", "img": "pet", "asp": [0.69, 0.79]},
  {"id": "jindo", "name": "진돗개", "g": "dog", "size": "M", "img": "pet", "asp": [0.77, 0.86]},
  {"id": "chihuahua", "name": "치와와", "g": "dog", "size": "S", "img": "pet", "asp": [0.84, 0.64]},
  {"id": "poodle", "name": "토이 푸들", "g": "dog", "size": "S", "img": "pet", "asp": [0.84, 0.83], "faint": true},
  {"id": "pug", "name": "퍼그", "g": "dog", "size": "M", "img": "pet", "asp": [0.76, 0.9]},
  {"id": "pomeranian", "name": "포메라니안", "g": "dog", "size": "S", "img": "pet", "asp": [0.85, 0.99], "faint": true},
  {"id": "french-bulldog", "name": "프렌치 불도그", "g": "dog", "size": "M", "img": "pet", "asp": [0.77, 0.82]},
  {"id": "ragdoll", "name": "랙돌", "g": "cat", "size": "M", "img": "pet", "asp": [0.73, 0.88]},
  {"id": "russian-blue", "name": "러시안 블루", "g": "cat", "size": "M", "img": "pet", "asp": [0.71, 0.74]},
  {"id": "munchkin", "name": "먼치킨", "g": "cat", "size": "S", "img": "pet", "asp": [0.77, 0.84]},
  {"id": "maine-coon", "name": "메인쿤", "g": "cat", "size": "M", "img": "pet", "asp": [0.72, 0.81]},
  {"id": "bengal", "name": "벵갈", "g": "cat", "size": "M", "img": "pet", "asp": [0.75, 0.81]},
  {"id": "british-shorthair", "name": "브리티시 쇼트헤어", "g": "cat", "size": "M", "img": "pet", "asp": [0.73, 0.65]},
  {"id": "calico", "name": "삼색 고양이", "g": "cat", "size": "M", "img": "pet", "asp": [0.87, 0.83]},
  {"id": "siamese", "name": "샴", "g": "cat", "size": "M", "img": "pet", "asp": [0.68, 0.73]},
  {"id": "scottish-fold", "name": "스코티시 폴드", "g": "cat", "size": "M", "img": "pet", "asp": [0.72, 0.87]},
  {"id": "abyssinian", "name": "아비시니안", "g": "cat", "size": "M", "img": "pet", "asp": [0.61, 0.71]},
  {"id": "orange-tabby", "name": "치즈 태비", "g": "cat", "size": "M", "img": "pet", "asp": [0.65, 0.72]},
  {"id": "korean-shorthair", "name": "코리안 쇼트헤어", "g": "cat", "size": "M", "img": "pet", "asp": [0.87, 0.83]},
  {"id": "tuxedo", "name": "턱시도 고양이", "g": "cat", "size": "M", "img": "pet", "asp": [0.63, 0.62]},
  {"id": "persian", "name": "페르시안", "g": "cat", "size": "M", "img": "pet", "asp": [0.86, 0.86], "faint": true},
  {"id": "gcc", "name": "그린칙 코뉴어", "g": "bird", "size": "S", "img": "pet", "asp": [0.65, 0.77]},
  {"id": "gcc-turquoise", "name": "그린칙 코뉴어 터콰이즈", "g": "bird", "size": "S", "img": "pet", "asp": [0.78, 0.86], "base": "그린칙 코뉴어"},
  {"id": "gcc-pineapple", "name": "그린칙 코뉴어 파인애플", "g": "bird", "size": "S", "img": "pet", "asp": [0.63, 0.73], "base": "그린칙 코뉴어"},
  {"id": "macaw", "name": "금강앵무", "g": "bird", "size": "M", "img": "pet", "asp": [0.68, 0.89]},
  {"id": "crow", "name": "까마귀", "g": "bird", "size": "S", "img": "pet", "asp": [0.96, 1.19], "F": "열매", "P": "사과", "gname": "새"},
  {"id": "magpie", "name": "까치", "g": "bird", "size": "S", "img": "pet", "asp": [0.86, 1.22], "F": "열매", "P": "사과", "gname": "새"},
  {"id": "lovebird", "name": "모란앵무", "g": "bird", "size": "S", "img": "pet", "asp": [0.73, 0.77]},
  {"id": "budgie", "name": "사랑앵무", "g": "bird", "size": "S", "img": "pet", "asp": [0.7, 0.92]},
  {"id": "eagle-owl", "name": "수리부엉이", "g": "bird", "size": "M", "img": "pet", "asp": [0.68, 0.68], "F": "열매", "P": "사과", "gname": "새"},
  {"id": "sun-conure", "name": "썬 코뉴어", "g": "bird", "size": "S", "img": "pet", "asp": [0.73, 0.94]},
  {"id": "eagle", "name": "아기 독수리", "g": "bird", "size": "M", "img": "pet", "asp": [0.72, 0.77], "base": "독수리", "F": "열매", "P": "사과", "gname": "새"},
  {"id": "penguin", "name": "아기 펭귄", "g": "bird", "size": "M", "img": "pet", "asp": [0.84, 0.76], "base": "펭귄", "F": "생선 과자", "P": "우유", "H": "집", "gname": "새", "fly": false},
  {"id": "owl", "name": "올빼미", "g": "bird", "size": "S", "img": "pet", "asp": [0.79, 0.84], "F": "열매", "P": "사과", "gname": "새"},
  {"id": "cockatiel", "name": "왕관앵무", "g": "bird", "size": "S", "img": "pet", "asp": [0.61, 0.75], "faint": true},
  {"id": "parrotlet-green", "name": "유리앵무 그린", "g": "bird", "size": "S", "img": "pet", "asp": [0.69, 0.8], "base": "유리앵무"},
  {"id": "parrotlet-blue", "name": "유리앵무 블루", "g": "bird", "size": "S", "img": "pet", "asp": [0.67, 0.87], "base": "유리앵무"},
  {"id": "parrotlet-yellow", "name": "유리앵무 옐로", "g": "bird", "size": "S", "img": "pet", "asp": [0.76, 0.88], "base": "유리앵무"},
  {"id": "parrotlet-white", "name": "유리앵무 화이트", "g": "bird", "size": "S", "img": "pet", "asp": [0.7, 0.78], "base": "유리앵무", "faint": true},
  {"id": "cockatoo", "name": "유황앵무", "g": "bird", "size": "M", "img": "pet", "asp": [0.55, 0.7]},
  {"id": "jenday", "name": "젠다이 코뉴어", "g": "bird", "size": "S", "img": "pet", "asp": [0.77, 0.89]},
  {"id": "parrot", "name": "초록 앵무", "g": "bird", "size": "S", "img": "pet", "asp": [0.64, 0.67]},
  {"id": "quaker-green", "name": "퀘이커 그린", "g": "bird", "size": "S", "img": "pet", "asp": [0.81, 0.89], "base": "퀘이커 앵무"},
  {"id": "quaker-lutino", "name": "퀘이커 루티노", "g": "bird", "size": "S", "img": "pet", "asp": [0.72, 0.9], "base": "퀘이커 앵무", "faint": true},
  {"id": "quaker-blue", "name": "퀘이커 블루", "g": "bird", "size": "S", "img": "pet", "asp": [0.7, 0.81], "base": "퀘이커 앵무"},
  {"id": "donkey", "name": "당나귀", "g": "horse", "size": "L", "img": "pet", "asp": [0.54, 0.57]},
  {"id": "western", "name": "서양 망아지", "g": "horse", "size": "L", "img": "pet", "asp": [0.51, 0.74], "base": "서양 말", "text": "group"},
  {"id": "shetland", "name": "셰틀랜드 포니", "g": "horse", "size": "L", "img": "pet", "asp": [0.83, 0.99]},
  {"id": "arabian", "name": "아라비안 망아지", "g": "horse", "size": "L", "img": "pet", "asp": [0.54, 0.88], "base": "아라비안 말"},
  {"id": "appaloosa", "name": "애펄루사 망아지", "g": "horse", "size": "L", "img": "pet", "asp": [0.54, 0.76], "base": "애펄루사 말"},
  {"id": "jeju-pony", "name": "제주마", "g": "horse", "size": "L", "img": "pet", "asp": [0.74, 0.9]},
  {"id": "pony", "name": "조랑말", "g": "horse", "size": "L", "img": "pet", "asp": [0.73, 0.88]},
  {"id": "clydesdale", "name": "클라이즈데일 망아지", "g": "horse", "size": "L", "img": "pet", "asp": [0.55, 0.76], "base": "클라이즈데일 말"},
  {"id": "friesian", "name": "프리지안 망아지", "g": "horse", "size": "L", "img": "pet", "asp": [0.74, 1.04], "base": "프리지안 말"},
  {"id": "moon-bear", "name": "반달가슴곰", "g": "bear", "size": "L", "img": "pet", "asp": [0.74, 0.62]},
  {"id": "polar", "name": "북극곰", "g": "bear", "size": "L", "img": "pet", "asp": [0.68, 0.66], "faint": true},
  {"id": "black-bear", "name": "아메리칸 흑곰", "g": "bear", "size": "L", "img": "pet", "asp": [0.67, 0.74]},
  {"id": "panda", "name": "판다", "g": "bear", "size": "L", "img": "pet", "asp": [0.68, 0.69]},
  {"id": "pizzly", "name": "피즐리 곰", "g": "bear", "size": "L", "img": "pet", "asp": [0.72, 0.74]},
  {"id": "grizzly", "name": "회색곰", "g": "bear", "size": "L", "img": "pet", "asp": [0.76, 0.73]},
  {"id": "dromedary", "name": "단봉낙타", "g": "farm", "size": "L", "img": "pet", "asp": [0.65, 0.76], "gname": "낙타"},
  {"id": "merino", "name": "메리노 양", "g": "farm", "size": "M", "img": "pet", "asp": [0.73, 0.62], "gname": "양", "faint": true},
  {"id": "suffolk", "name": "서퍽 양", "g": "farm", "size": "M", "img": "pet", "asp": [0.82, 0.64], "gname": "양"},
  {"id": "calf", "name": "송아지", "g": "farm", "size": "L", "img": "pet", "asp": [0.9, 0.81], "base": "소", "gname": "소"},
  {"id": "bactrian", "name": "쌍봉낙타", "g": "farm", "size": "L", "img": "pet", "asp": [0.69, 0.9], "gname": "낙타"},
  {"id": "chick", "name": "아기 닭", "g": "farm", "size": "S", "img": "pet", "asp": [0.75, 0.76], "base": "닭", "legs": 2, "F": "옥수수", "P": "사과", "gname": "닭"},
  {"id": "piglet", "name": "아기 돼지", "g": "farm", "size": "M", "img": "pet", "asp": [0.9, 0.87], "base": "돼지", "gname": "돼지", "faint": true},
  {"id": "lamb", "name": "아기 양", "g": "farm", "size": "M", "img": "pet", "asp": [0.81, 0.64], "base": "양", "gname": "양"},
  {"id": "goat", "name": "아기 염소", "g": "farm", "size": "M", "img": "pet", "asp": [0.73, 0.72], "base": "염소", "gname": "염소"},
  {"id": "alpaca", "name": "알파카", "g": "farm", "size": "M", "img": "pet", "asp": [0.62, 0.72], "gname": "알파카"},
  {"id": "frog", "name": "개구리", "g": "wild", "size": "S", "img": "pet", "asp": [0.73, 0.69], "text": false, "faint": true},
  {"id": "hamster", "name": "골든 햄스터", "g": "wild", "size": "S", "img": "pet", "asp": [0.75, 0.78], "F": "해바라기씨", "P": "사과", "gname": "햄스터", "faint": true},
  {"id": "chipmunk", "name": "다람쥐", "g": "wild", "size": "S", "img": "pet", "asp": [0.66, 0.73], "F": "도토리", "P": "밤", "gname": "다람쥐"},
  {"id": "fennec", "name": "사막여우", "g": "wild", "size": "M", "img": "pet", "asp": [0.86, 0.63], "gname": "사막여우"},
  {"id": "mouse", "name": "생쥐", "g": "wild", "size": "S", "img": "pet", "asp": [0.88, 0.8], "F": "치즈", "P": "치즈", "gname": "생쥐", "faint": true},
  {"id": "snake", "name": "아기 뱀", "g": "wild", "size": "S", "img": "pet", "asp": [0.67, 0.73], "base": "뱀", "text": false, "legs": 0, "faint": true},
  {"id": "dragon", "name": "아기 용", "g": "wild", "size": "M", "img": "pet", "asp": [0.76, 0.8], "base": "용", "F": "별사탕", "P": "별사탕", "H": "동굴", "gname": "용"},
  {"id": "monkey", "name": "아기 원숭이", "g": "wild", "size": "M", "img": "pet", "asp": [0.88, 0.72], "base": "원숭이", "F": "바나나", "P": "바나나", "gname": "원숭이"},
  {"id": "elephant", "name": "아기 코끼리", "g": "wild", "size": "L", "img": "pet", "asp": [1.04, 0.81], "base": "코끼리", "gname": "코끼리", "faint": true},
  {"id": "hippo", "name": "아기 하마", "g": "wild", "size": "L", "img": "pet", "asp": [0.74, 0.85], "base": "하마", "F": "수박", "P": "수박", "gname": "하마", "faint": true},
  {"id": "tiger", "name": "아기 호랑이", "g": "wild", "size": "M", "img": "pet", "asp": [0.84, 0.85], "base": "호랑이", "gname": "호랑이"},
  {"id": "squirrel", "name": "청설모", "g": "wild", "size": "S", "img": "pet", "asp": [0.61, 0.92], "F": "도토리", "P": "밤", "gname": "청설모"},
  {"id": "bunny", "name": "토끼", "g": "wild", "size": "S", "img": "pet", "asp": [0.54, 0.6], "F": "당근", "P": "당근", "gname": "토끼", "faint": true},
  {"id": "kiwi", "name": "키위새", "g": "extra", "size": "S", "img": "svg", "asp": [1.18, 1.18], "F": "키위", "P": "키위", "H": "둥지"},
  {"id": "dodo", "name": "도도새", "g": "extra", "size": "M", "img": "svg", "asp": [0.9, 1.1]},
  {"id": "ostrich", "name": "타조", "g": "extra", "size": "L", "img": "svg", "asp": [0.6, 0.75], "F": "씨앗", "P": "씨앗"},
  {"id": "flamingo", "name": "홍학", "g": "extra", "size": "L", "img": "svg", "asp": [0.55, 0.6], "F": "새우", "P": "딸기", "fly": true},
  {"id": "snail", "name": "달팽이", "g": "extra", "size": "S", "img": "svg", "asp": [1.3, 1.3], "legs": 0, "text": false, "F": "상추", "P": "상추", "H": "집", "gname": "달팽이"}
].map((a) => {
  const g = GMAP[a.g];
  const base = a.base || a.name;
  return { text: true, legs: g.legs, fly: !!g.fly, F: g.F, P: g.P, H: g.H, ...a, base, gname: a.gname || g.gname || base };
});
export const animalById = (id) => ANIMALS.find((a) => a.id === id) || null;
export const KIWI = animalById("kiwi");
/** 그림 주소 — view: f 앞모습 · s 옆모습 · b 뒷모습 (선 그림 종은 null — animalArt.js 의 svg) */
export const animalImg = (a, view = "f") => (a && a.img === "pet" ? `/haeuso/pets/${a.id}-${view}.webp` : null);
/** 문제 표현이 되는지 — mode: "species" 종 이름 · "group" 무리 이름 */
export const canText = (a, mode = "species") => !!a && a.text !== false && (mode === "group" || a.text === true);
/** 문제 글에 쓰는 이름 */
export const textName = (a, mode = "species") => (mode === "group" || a.text === "group" ? a.gname : a.base);

// ───────────── 조사 — 앞말 끝 글자에 받침이 있는지(ㄹ 받침은 「로」)
const HANGUL = (c) => c >= 0xac00 && c <= 0xd7a3;
export function batchim(word) {
  const s = String(word || "").trim();
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s.charCodeAt(i);
    if (HANGUL(c)) return (c - 0xac00) % 28;              // 0 = 받침 없음, 8 = ㄹ
    if (/[0-9]/.test(s[i])) return [1, 1, 0, 1, 0, 0, 1, 1, 1, 0][+s[i]] ? 1 : 0;    // 영 일 이 삼 사 오 육 칠 팔 구
    if (/[A-Za-z]/.test(s[i])) return 0;
  }
  return 0;
}
const JOSA = { 가: ["이", "가"], 이: ["이", "가"], 는: ["은", "는"], 은: ["은", "는"], 를: ["을", "를"], 을: ["을", "를"], 와: ["과", "와"], 과: ["과", "와"],
  로: ["으로", "로"], 으로: ["으로", "로"], 예요: ["이에요", "예요"], 이에요: ["이에요", "예요"], 야: ["이야", "야"], 나: ["이나", "나"], 랑: ["이랑", "랑"] };
/** word + 조사(받침 없는 말 꼴로 적은 「가 · 는 · 를 · 와 · 로 · 예요 …」) */
export function josa(word, j) {
  const p = JOSA[j];
  if (!p) return word + j;
  const b = batchim(word);
  if (j === "로" || j === "으로") return word + (b === 0 || b === 8 ? "로" : "으로");
  return word + (b ? p[0] : p[1]);
}

// ───────────── 키위새판 글 → 그 동물 글
// 키위새(새) · 키위(먹이) · 둥지(사는 곳)를 바꾸고 조사를 맞춘다. 「키위 젤리 · 케이크 · 잼 · 쿠키 · 수확량」은 맛(P), 「키위 인형」은 그 동물 인형.
// 다리 수 문항(「키위새와 거북이 … 다리 수」): 네 발 동물이면 키위새 자리에 「오리」(두 발), 거북 자리에 그 동물 — 답이 그대로.
// 나뭇가지에 앉기: 나는 새(fly)만 나뭇가지, 나머지는 긴 의자. 걷기 · 달리기: 나는 새는 날기로.
const J_AFTER = "(이에요|예요|으로|에게|에서|보다|들이|들에게|들|가|는|를|와|로|의|도|만|이|은|을|과)?";
const RE_PROD = /키위 (젤리|케이크|잼|쿠키|수확량)/g;
const RE_DOLL = /키위 인형/g;
const RE_BIRD = new RegExp("키위새" + J_AFTER, "g");
const RE_FRUIT = new RegExp("키위(?!새)" + J_AFTER, "g");
const RE_NEST = new RegExp("둥지" + J_AFTER, "g");
const RE_TURTLE = /거북이?(?= 모두)|거북(?=은|이)/g;
const put = (w, j) => (!j ? w : j.startsWith("들") || ["에게", "에서", "보다", "의", "도", "만"].includes(j) ? w + j : josa(w, j));
/** 키위새판 글 한 줄 → 동물 a 의 글. opt.mode "species" · "group", opt.legsSwap 이 문항이 다리 수 문항이면 true */
export function kiwiTo(text, a, opt = {}) {
  if (!text || !a || a.id === "kiwi") return text;
  const name = textName(a, opt.mode);
  let s = String(text);
  if (opt.legsSwap && a.legs === 4) {
    s = s.replace(/거북이 모두/g, josa(name, "가") + " 모두").replace(RE_TURTLE, name);
    return s.replace(RE_BIRD, (m, j) => put("오리", j));
  }
  if (!a.fly) s = s.replace(/긴 나뭇가지/g, "긴 의자").replace(/나뭇가지/g, "의자").replace(/한 가지에/g, "의자 하나에").replace(/(마지막|빈) 가지/g, "$1 의자");
  if (a.fly) s = s.replace(/걸었더니/g, "날아갔더니").replace(/걷다가/g, "천천히 날다가").replace(/달렸더니/g, "빠르게 날았더니")
    .replace(/걸어간 거리|걸은 거리/g, "천천히 날아간 거리").replace(/뛴 거리/g, "빠르게 날아간 거리").replace(/분 걸음/g, "분 날아감");
  s = s.replace(RE_PROD, (m, w) => `${a.P} ${w}`).replace(RE_DOLL, `${name} 인형`);
  s = s.replace(RE_BIRD, (m, j) => put(name, j)).replace(RE_FRUIT, (m, j) => put(a.F, j)).replace(RE_NEST, (m, j) => put(a.H, j));
  return s;
}
/** 문항 하나(q · plan · ans · lines[{s, memo, pre}]) 를 동물 a 로 — 새 객체 */
export function kiwiItemTo(it, a, opt = {}) {
  if (!it || !a || a.id === "kiwi") return it;
  const o = { ...opt, legsSwap: /거북/.test(it.q || "") && /다리/.test(it.q || "") };
  const t = (x) => (typeof x === "string" ? kiwiTo(x, a, o) : x);
  return { ...it, q: t(it.q), plan: t(it.plan), ans: t(it.ans),
    lines: (it.lines || []).map((l) => ({ ...l, s: t(l.s), ...(l.memo ? { memo: t(l.memo) } : {}), ...(l.pre ? { pre: t(l.pre) } : {}) })) };
}
/** 프린트에 쓸 수 있는 그림인지(흑백으로 흐린 그림은 아직 뺌) */
export const printable = (a) => !!a && !a.faint;
/** 무작위 — 문제 표현까지 되는 종에서 주인공 하나 + 함께 나올 동물 n 마리(아무 종). rand = () => 0 … 1 · opt.print 이면 흑백으로 흐린 그림은 빼고 */
export function randomCombo(rand = Math.random, n = 2, mode = "species", opt = {}) {
  const ok = (a) => !opt.print || printable(a);
  const pool = ANIMALS.filter((a) => canText(a, mode) && ok(a));
  const main = pool[Math.floor(rand() * pool.length)];
  const rest = ANIMALS.filter((a) => a.id !== main.id && ok(a)), pals = [];
  while (pals.length < n && rest.length) pals.push(rest.splice(Math.floor(rand() * rest.length), 1)[0]);
  return { main, pals };
}

// ───────────── 시청각 해설 「동물」 재생 옵션(frames/basics.jsx) — 키위새판 단원(m-kw…)만
// 키위새 · 🎲 섞어서(문항마다 다른 동물) · 무리(강아지 · 고양이 · 앵무새 · 말 · 곰 · 농장 · 야생 — 문항마다 그 무리의 다른 종). 같은 문항엔 늘 같은 동물.
export const AV_ANIMAL_OPT = { key: "animal", label: "동물", title: "동물 — 키위새 이야기를 다른 동물로", def: "kiwi", hot: "a",
  options: [["kiwi", "키위새"], ["mix", "🎲 섞어서"], ["dog", "강아지"], ["cat", "고양이"], ["bird", "앵무새"], ["horse", "말"], ["bear", "곰"], ["farm", "농장"], ["wild", "야생"]],
  when: (set) => /^m-kw/.test(String(set || "")), tag: (v) => (v && v !== "kiwi" ? "🐾" : "") };
export function animalFor(pick, no) {
  if (!pick || pick === "kiwi") return null;
  const pool = ANIMALS.filter((a) => a.id !== "kiwi" && canText(a) && (pick === "mix" || a.g === pick));
  return pool.length ? pool[(no * 37 + 11) % pool.length] : null;
}
/** 키위새판 단원의 문항 · 제목을 고른 동물로 — 다른 단원 · 키위새면 그대로. meta.id 에 「@고른 것」을 붙여 장면 저장을 따로 */
export function animalSet(meta, set, pick) {
  if (!/^m-kw/.test(String(meta && meta.id)) || !pick || pick === "kiwi" || !set) return { meta, set };
  const ids = new Set(), items = set.items.map((it) => { const a = animalFor(pick, it.no); if (a) ids.add(a.id); return a ? { ...kiwiItemTo(it, a), pet: a.id } : it; });
  const word = ids.size === 1 ? textName(animalById([...ids][0])) : "동물 친구들";
  return { meta: { ...meta, id: `${meta.id}@${pick}`, title: String(meta.title || "").replace("키위새", word) }, set: { ...set, items } };
}
/** 시청각 해설에 함께 나오는 동물(frames/mascot.jsx) — 키위새판 단원의 문항마다: 고른 동물(문항의 pet — animalSet 이 붙인다) · 없으면 키위새. 다른 단원은 null */
export const avPetOf = (metaId, it) => (/^m-kw/.test(String(metaId || "")) ? (it && it.pet) || "kiwi" : null);
