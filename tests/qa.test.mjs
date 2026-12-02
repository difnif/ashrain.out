// node tests/qa.test.mjs — 정반합(질문으로 배우기): 팩 형식 · 콘텐츠 전수 검증 · 색인 · 과제 · 질문 맞추기 · 기록
import { readFileSync } from "node:fs";
import { parsePack, validate, buildIndex, indexText, TYPES } from "../src/shared/qa/format.js";
import { applyTask, checkOrder, passN, openStage, rng, STAGES } from "../src/shared/qa/tasks.js";
import { makeMatcher, norm, expand, SHOW_MIN } from "../src/shared/qa/match.js";
import { loadState, saveState, makeRow, enqueue, flush } from "../src/shared/qa/store.js";
import { registryFor, checkRegistry, labelName, labelNote, subject } from "../src/shared/qa/registry.js";
import { readSubject } from "../scripts/qa-lib.mjs";

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log("FAIL -", name); } };

// ── 1) 팩 형식 읽기 ──
const SAMPLE = `// 주석
=== a-unit | 제목 하나
분야: sci.basic.method, sci.meta.phil
수준: 초, 중
인물: newton
단체: -
연도: -400, 1687
---
첫 문단 첫 줄
첫 문단 둘째 줄

[표] 표 제목
| | 가 | 나 |
| 줄 | 1 | 2 |

[그래프:선] 그래프 제목 | 가로 | 세로
1:10, 2:20.5, 셋:30
[흐름] 흐름 제목
하나 -> 둘 -> 셋
둘째 문단
--- 인지
? 물음 하나
* 정답
- 오답 1
- -3
= 해설
--- 이해
? 물음 둘
- 오답
* 정답
- 오답 2
= 해설 둘
--- 질문
정+ 좋은 정 질문인가요? -> b-unit, c-unit
= 까닭
# 열쇠, 말
~ 다른 표현인가요?
정- 아쉬운 정 질문
= 까닭
반+ 좋은 반 질문
= 까닭
합- 아쉬운 합
= 까닭
정+ 뒤에 덧붙인 정 질문
= 까닭
`;
{
  const { units, errors } = parsePack(SAMPLE, "sample");
  const u = units[0];
  ok(errors.length === 0 && units.length === 1 && u.id === "a-unit" && u.title === "제목 하나" && u.pack === "sample", "단원 머리");
  ok(u.labels.field.join() === "sci.basic.method,sci.meta.phil" && u.labels.level.join() === "초,중" && u.labels.people.join() === "newton", "라벨");
  ok(u.labels.orgs.length === 0 && u.labels.years.join() === "-400,1687", "라벨: - 는 빈 값 · 연도는 수");
  ok(u.passage.map((b) => b.t).join() === "p,table,chart,flow,p" && u.passage[0].text === "첫 문단 첫 줄 첫 문단 둘째 줄", "제시문 구역 순서 · 문단 잇기");
  ok(u.passage[1].rows.length === 2 && u.passage[1].rows[0].join("|") === "|가|나" && u.passage[1].cap === "표 제목", "표: 빈 첫 칸도 칸으로");
  ok(u.passage[2].kind === "line" && u.passage[2].x === "가로" && u.passage[2].y === "세로" && JSON.stringify(u.passage[2].pts) === '[["1",10],["2",20.5],["셋",30]]', "그래프");
  ok(u.passage[3].steps.join() === "하나,둘,셋", "흐름");
  ok(u.checks.cog[0].a === 0 && u.checks.cog[0].opts[2] === "-3" && u.checks.comp[0].a === 1 && u.checks.comp[0].why === "해설 둘", "확인 문항: 정답 자리 · 음수 보기");
  ok(u.qs.map((q) => q.id).join() === "j1,j2,b1,h1,j3", "질문 id는 유형별 순서 — 뒤에 덧붙이면 앞 id가 안 바뀐다");
  ok(u.qs[0].fit === 1 && u.qs[1].fit === 0 && u.qs[0].to.join() === "b-unit,c-unit" && u.qs[0].q === "좋은 정 질문인가요?", "질문: 좋음 · 아쉬움 · 이어짐");
  ok(u.qs[0].keys.join() === "열쇠,말" && u.qs[0].vars[0] === "다른 표현인가요?" && u.qs[0].why === "까닭", "질문: 열쇠말 · 다른 표현 · 까닭");
  const bad = parsePack("머리 앞 글\n=== Bad Id | x\n=== ok | 제목\n모름: 1\n---\n글\n--- 인지\n* 물음 없이 정답\n? q\n* a\n* b\n--- 이상\n--- 질문\n= 질문 없이\n", "bad").errors;
  ok(bad.length === 7 && /bad:1 /.test(bad[0]) && /단원 머리 형식/.test(bad[1]) && /모르는 라벨/.test(bad[2]) && /정답\(\*\)이 둘/.test(bad[4]) && /모르는 구역/.test(bad[5]), "형식 오류를 줄 번호와 함께 모은다");
}

// ── 2) 검증 규칙 ──
{
  const mk = (id, f = {}) => {
    const u = parsePack(`=== ${id} | t\n분야: ${f.field || "sci.basic.method"}\n수준: ${f.level || "초"}\n${f.label || ""}\n---\n${"가".repeat(f.plen ?? 130)}\n--- 인지\n` +
      `? q1\n* a\n- b\n- c\n= w\n? q2\n* a\n- b\n- c\n= w\n? q3\n* a\n- b\n- c\n= w\n--- 이해\n? q1\n* a\n- b\n- c\n= w\n? q2\n* a\n- b\n- c\n= w\n? q3\n* a\n- b\n- c\n= w\n--- 질문\n` +
      TYPES.map((t) => `${t}+ ${t}1 -> ${f.to || "x1"}\n= w\n# k\n${t}+ ${t}2 -> ${f.to2 || "x2"}\n= w\n# k\n${t}- ${t}3\n= w`).join("\n") + (f.extra || ""), "p").units[0];
    return u;
  };
  const reg = { ...registryFor("sci"), backlog: new Set(["x1", "x2"]) };
  ok(validate([mk("u1")], reg).errors.length === 0, "기준에 맞는 단원은 통과");
  const errs = (u, r = reg) => validate([].concat(u), r).errors.join(" | ");
  ok(/분야 사전에 없음: sci.nope/.test(errs(mk("u1", { field: "sci.nope" }))), "모르는 분야");
  ok(/수준 사전에 없음: 대학/.test(errs(mk("u1", { level: "대학" }))), "모르는 수준");
  ok(/인물 사전에 없음: nobody/.test(errs(mk("u1", { label: "인물: nobody" }))), "모르는 인물");
  ok(/제시문이 너무 짧아요/.test(errs(mk("u1", { plen: 50 }))), "짧은 제시문");
  ok(/이어지는 단원이 없어요 → nowhere/.test(errs(mk("u1", { to: "nowhere" }))), "없는 곳으로 이어짐");
  ok(/갈래가 2개 이상/.test(errs(mk("u1", { to2: "x1" }))), "갈래가 하나뿐");
  ok(/같은 질문이 또/.test(errs(mk("u1", { extra: "\n정+ 정1\n= w" }))), "같은 질문");
  ok(/단원 id 중복/.test(errs([mk("u1"), mk("u1")])), "단원 id 중복");
  ok(!/닿을 수 없어요/.test(errs([mk("u1", { to: "s1" }), mk("u2", { field: "sci.phys.mech" })], { ...reg, backlog: new Set(["x1", "x2", "s1"]), edges: { s1: ["u2"] } })), "시드의 갈래를 거쳐도 닿는다");
  ok(/닿을 수 없어요/.test(errs([mk("u1"), mk("u2", { field: "sci.phys.mech" })])), "기초에서 닿지 않는 단원");
  ok(!/닿을 수 없어요/.test(errs([mk("u1", { to: "u2" }), mk("u2", { field: "sci.phys.mech" })])), "질문으로 이어지면 닿는다");
  const broken = mk("u1"); broken.checks.cog[0].a = -1; broken.checks.comp.pop(); broken.qs = broken.qs.filter((q) => !(q.type === "합" && !q.fit));
  ok(/인지 1: 정답\(\*\) 없음/.test(errs(broken)) && /이해 문항 3개 이상/.test(errs(broken)) && /합 아쉬운 질문 1개 이상/.test(errs(broken)), "문항 · 질문 수 기준");
}

// ── 3) 실제 콘텐츠 전수 + 사전 + 색인 ──
const S = readSubject("sci");
if (S.errors.length) S.errors.slice(0, 20).forEach((e) => console.log("  ", e));
ok(S.errors.length === 0, "과학 콘텐츠 검증 통과");
ok(checkRegistry("sci").length === 0, "라벨 사전 짜임");
ok(readFileSync(S.indexPath, "utf8") === indexText(S.index), "색인(index.gen.json)이 최신 — 낡았으면 node scripts/qa-build.mjs");
ok(S.units.length >= 30 && S.index.units.every((u) => u.to.length >= 2 && u.n[2] >= 9), "단원 30개 이상 · 단원마다 갈래 2 · 질문 9 이상");
ok(buildIndex(S.units).units[0].labels.field.length > 0 && !("passage" in S.index.units[0]), "색인에는 본문이 없다");
ok(labelName("sci", "people", "newton") === "아이작 뉴턴" && labelNote("people", "newton") === "1643~1727 · 영국", "라벨 이름 · 설명");
ok(labelNote("people", "democritus") === "기원전 460~기원전 370 · 그리스" && labelNote("people", "doudna") === "1964년생 · 미국", "기원전 · 죽은 해를 적지 않은 사람");
ok(labelName("sci", "years", -400) === "기원전 400년" && labelName("sci", "field", "sci.phys.mech") === "역학" && labelNote("events", "ww1") === "1914년", "연도 · 분야 · 사건");
{ // 사전에 있는데 아무 단원도 안 쓰는 인물 · 사건은 없다(쓰는 것만 사전에 둔다)
  const reg = registryFor("sci"), used = (k) => new Set([...S.units, ...S.seeds].flatMap((u) => u.labels[k]));
  const idle = [...reg.people].filter((p) => !used("people").has(p)).concat([...reg.events].filter((e) => !used("events").has(e)));
  if (idle.length) console.log("  안 쓰는 사전 항목:", idle.join(" "));
  ok(idle.length === 0, "사전의 인물 · 사건은 모두 어느 단원이나 시드에서 쓰인다");
  ok(Object.values(subject("sci").backlog).every(([t, f]) => t && subject("sci").fields[f]), "backlog의 분야");
}

// ── 3b) 시드 · 직렬화 · 대량 기준 · 받아들이기 ──
{
  const { parseSeeds, validateSeeds, checkBulk, BULK } = await import("../src/shared/qa/seeds.js");
  const { serializeUnit } = await import("../src/shared/qa/format.js");
  const r = parseSeeds("// c\n@ s-one | 제목\n분야: sci.basic.method\n수준: 초\n인물: newton\n연도: 1687\n사실: 가\n사실: 나\n사실: 다\n시각: 표 — 무엇\n갈래: observe, motion\n이상한 줄\n", "t");
  ok(r.seeds.length === 1 && r.seeds[0].facts.length === 3 && r.seeds[0].to.join() === "observe,motion" && r.seeds[0].labels.years[0] === 1687, "시드 읽기");
  ok(r.errors.length === 1 && /t:12 모르는 줄/.test(r.errors[0]), "시드 형식 오류");
  const reg = { ...registryFor("sci"), backlog: new Set(["s-one"]) };
  ok(validateSeeds(r.seeds, reg, S.units).errors.length === 0, "맞는 시드는 통과");
  const bad = parseSeeds("@ s-two | t\n분야: sci.nope\n수준: 초\n사실: 가\n시각: 사진\n갈래: s-two\n", "t").seeds;
  const be = validateSeeds(bad, reg, S.units).errors.join(" | ");
  ok(/분야 사전에 없음/.test(be) && /사실 3줄/.test(be) && /시각:/.test(be) && /갈래 2개/.test(be) && /자기 자신/.test(be) && /닿을 수 없어요/.test(be), "시드 검증 규칙");
  ok(S.seeds.length >= 60 && S.seeds.every((x) => x.facts.length >= 3), "시드 60개 이상 · 사실 3줄 이상");
  ok(S.units.every((u) => JSON.stringify(parsePack(serializeUnit(u), u.pack).units[0]) === JSON.stringify(u)), "직렬화 왕복 — 모든 단원");
  // 대량 기준: 사람이 쓴 단원은 질문 수가 모자라 걸리고, 질문을 불린 단원은 통과
  const u = S.units.find((x) => x.id === "gravity");
  const seed = { labels: u.labels };
  ok(checkBulk(u, seed, { newton: "아이작 뉴턴" }).some((m) => /좋은 질문 \d+개 < 8/.test(m)), "질문이 모자라면 걸린다");
  const big = JSON.parse(JSON.stringify(u));
  let k = 0;
  const words = ["사과", "달", "궤도", "혜성", "질량", "거리", "행성", "중력", "타원", "인공위성", "조석", "무게", "속력", "우주", "관측"];
  for (const t of TYPES) for (let i = 0; i < 12; i++, k++) big.qs.push({ id: "x" + k, type: t, fit: i < 9 ? 1 : 0, q: `${words[k % 15]}과 ${words[(k * 7 + 3) % 15]}에 대해 ${k}번째로 ${t} 쪽에서 묻는 질문인가요?`, why: "w", keys: ["k"], vars: ["다른 표현 " + k], to: [] });
  big.qs.forEach((q) => { if (q.fit && !q.vars.length) q.vars = ["v"]; });
  const msgs = checkBulk(big, { labels: { ...u.labels, years: [1687] } }, { newton: "아이작 뉴턴", halley: "에드먼드 핼리", leverrier: "위르뱅 르베리에" });
  ok(!msgs.some((m) => /좋은 질문|아쉬운 질문|다른 표현/.test(m)), "질문을 불리면 개수 기준은 통과 — " + msgs.filter((m) => /좋은|아쉬운|표현/.test(m)).join(" / "));
  ok(checkBulk(big, { labels: { ...u.labels, years: [1999] } }).some((m) => /연도 1999/.test(m)), "시드의 연도가 제시문에 없으면 걸린다");
  const twin = JSON.parse(JSON.stringify(big)); twin.qs.push({ ...twin.qs[0], id: "dup" });
  ok(checkBulk(twin, seed).some((m) => /거의 같은 질문/.test(m)), "거의 같은 질문을 잡는다");
  ok(BULK.goodPerType === 8 && BULK.dupCos === 0.9, "대량 기준 값");
}

// ── 4) 과제 ──
{
  const u = S.units.find((x) => x.id === "gravity");
  for (const t of TYPES) for (const round of [0, 1, 2, 3]) {
    const a = applyTask(u, t, round), b = applyTask(u, t, round);
    const ans = a.opts.find((o) => o.id === a.answer);
    ok(JSON.stringify(a.opts.map((o) => o.id)) === JSON.stringify(b.opts.map((o) => o.id)), `응용 과제는 같은 입력이면 같다 ${t}${round}`);
    ok(a.opts.length === 4 && new Set(a.opts.map((o) => o.id)).size === 4 && ans.type === t && ans.fit === 1, `보기 넷 · 답은 그 유형의 좋은 질문 ${t}${round}`);
    ok(a.opts.filter((o) => o.type === t && !o.fit).length === 1 && a.opts.filter((o) => o.type !== t && o.fit).length === 2
      && new Set(a.opts.filter((o) => o.type !== t).map((o) => o.type)).size === 2, `아쉬운 같은 유형 1 + 다른 두 유형의 좋은 질문 ${t}${round}`);
  }
  ok(applyTask(u, "정", 0).answer !== applyTask(u, "정", 1).answer, "다시 하면 답이 되는 질문이 바뀐다");
  const o0 = checkOrder(u, "cog", 0, 0), o1 = checkOrder(u, "cog", 0, 1);
  ok(o0.slice().sort().join() === "0,1,2" && o0.join() === checkOrder(u, "cog", 0, 0).join(), "보기 섞기: 순열 · 같은 입력이면 같다");
  ok([0, 1, 2, 3, 4, 5, 6, 7].some((r) => checkOrder(u, "cog", 0, r).join() !== o0.join()) && o1.length === 3, "다시 풀면 순서가 달라질 수 있다");
  ok(passN(3) === 2 && passN(4) === 3 && passN(5) === 4, "통과 기준");
  ok(openStage(undefined) === 0 && openStage({ cog: { done: true } }) === 1 && openStage({ cog: { done: true }, comp: { done: true } }) === 2
    && openStage({ cog: { done: true }, comp: { done: true }, apply: { done: true } }) === 3, "열린 단계");
  ok(STAGES.map((s) => s.k).join() === "cog,comp,apply,solve,research" && rng("a")() === rng("a")() && rng("a")() !== rng("b")(), "단계 · 난수");
}

// ── 5) 질문 맞추기 — 내가 쓴 바꿔 말하기로 잰 값(실제 사용자 문장에서는 더 낮을 수 있다) ──
const PARA = [ // 쉬운 말로 바꿔 쓴 것: [단원, 쓴 말, 기대하는 은행 질문의 한 토막]
  ["gravity", "떨어져 있는 물체끼리 어떻게 힘이 전달되나요? 중간에 아무것도 없는데요", "서로 닿지도 않은 물체가"],
  ["gravity", "수성 궤도가 안 맞았는데 왜 뉴턴 법칙을 계속 썼나요?", "수성의 어긋남이 풀리지 않았는데도"],
  ["gravity", "우주정거장도 사실 떨어지는 중인가요?", "인공위성과 우주 정거장도"],
  ["observe", "자가 잘못 만들어졌으면 여러 번 재서 평균 내도 소용없지 않나요?", "줄자 자체가 조금 늘어나"],
  ["observe", "미터라는 단위는 맨 처음에 뭘 기준으로 만든 거예요?", "미터는 처음에 무엇을 기준으로"],
  ["particles", "원자 크기는 어느 정도예요?", "원자 하나의 크기는"],
  ["particles", "눈에 안 보이는데 있다고 해도 되는 근거가 뭐죠?", "직접 보지 못한 것을"],
  ["motion", "지구가 그렇게 빨리 도는데 점프하면 왜 같은 자리에 떨어져요?", "뛰어오른 사람은 왜 제자리에"],
  ["energy", "에너지가 안 없어진다면서 왜 절약하라고 해요?", "왜 에너지를 아껴 쓰라고"],
  ["cell", "제일 처음 세포는 어디서 생겼어요?", "맨 처음 세포는 어디에서"],
  ["cell", "바이러스는 세포가 아닌데 생물이에요?", "바이러스는 생물인가요"],
  ["sky", "지구가 도는데 왜 우리는 못 느껴요?", "왜 우리는 아무것도 느끼지 못하나요"],
  ["light", "빛을 한 알씩 쏴도 무늬가 생기면 그 한 알은 어디로 지나간 거죠?", "알갱이 하나는 어느 틈을"],
  ["light", "파동이면서 동시에 입자라는 게 말이 되나요? 모순 같은데", "모순 아닌가요"],
  ["em", "전자기파는 진공에서 어떻게 전달돼요? 파동은 매질이 필요하잖아요", "빈 우주를 어떻게 건너오나요"],
  ["quantum", "안 볼 때는 달이 없다는 얘기예요?", "달은 그 자리에 없다는"],
  ["relativity", "에딩턴 관측은 오차가 컸다던데 한 번으로 확인됐다고 해도 돼요?", "에딩턴의 사진은 오차가"],
  ["combustion", "나무는 타면 가벼워지는데 그 무게는 어디로 사라진 거예요?", "재가 나무보다 가벼운데"],
  ["periodic", "왜 일정한 간격으로 비슷한 성질이 반복돼요?", "되풀이되는 까닭은"],
  ["haber", "촉매를 쓰면 평형이 달라지나요 아니면 속도만 빨라지나요?", "촉매는 평형의 위치를"],
  ["germ", "손 씻기 말고 다른 원인 때문에 사망률이 줄어든 건 아닐까요?", "손 씻기 말고 다른 것이"],
  ["heredity", "멘델 데이터가 너무 깔끔한데 조작한 거 아니에요?", "숫자가 이론에 너무 잘 맞는다면"],
  ["evolution", "눈같이 복잡한 건 어떻게 조금씩 만들어져요? 반만 있는 눈은 쓸모없잖아요", "눈처럼 복잡한 기관"],
  ["dna", "프랭클린 사진을 몰래 본 건데 그게 정당한가요?", "프랭클린이 빠진 채"],
  ["helio", "별의 시차가 안 보였으면 당시엔 반대하는 게 합리적이지 않았나요?", "시차가 안 보인다는 반론이"],
  ["drift", "증거가 많은데 원리를 모른다고 거부하는 게 맞았나요?", "'어떻게'를 모른다는 이유만으로"],
  ["spectra", "별에서도 지구랑 똑같은 물리 법칙이 적용된다는 건 어떻게 알아요?", "별에서도 지구와 같은 법칙이"],
  ["steam", "에너지 보존인데 왜 열을 100% 일로 못 바꿔요?", "버려지는 열까지 모두 일로"],
  ["transistor", "무어의 법칙은 진짜 법칙이에요 아니면 회사들이 맞춘 거예요?", "무어의 예측은 자연의 법칙인가요"],
  ["crystal", "결정이 아닌 유리 같은 건 이 방법으로 못 보나요?", "유리나 액체처럼 결정이 아닌"],
  ["circulation", "갈레노스 이론이 어떻게 그렇게 오래 안 깨졌어요?", "1,400년 동안 의심받지 않았나요"],
  ["vaccine", "애한테 일부러 천연두를 넣은 건 윤리적으로 괜찮았나요?", "여덟 살 아이에게 일부러"],
  ["dose", "쥐한테 괜찮았다고 사람한테도 괜찮다고 볼 근거가 뭐예요?", "동물에게 안전하다는 결과를"],
  ["gw", "찾고 싶은 파형을 미리 정해놓고 찾은 거면 편향 아닌가요?", "찾으려던 것을 본 것은 아닌가요"],
  ["crispr", "치료랑 능력 강화는 어디서 구분해요?", "병을 고치는 것과 능력을 높이는 것의 경계"],
  ["lk99", "다른 연구실에서 못 만들었다고 없는 거라고 할 수 있어요?", "'못 만들었다'는 것이 '없다'는 증거가"],
];
const HARD = [ // 용어를 바꿔 쓴 것 — 용어 사전(TERMS)을 만들 때 본 묶음
  ["quantum", "관측하기 전에는 천체가 존재하지 않는다는 뜻입니까?", "달은 그 자리에 없다는"],
  ["energy", "보존된다면 고갈될 걱정은 왜 하죠?", "왜 에너지를 아껴 쓰라고"],
  ["cell", "생명의 기원은 세포설과 모순되지 않습니까?", "맨 처음 세포는 어디에서"],
  ["germ", "교란 변수가 있었던 건 아닐까요?", "손 씻기 말고 다른 것이"],
  ["heredity", "데이터 조작 의혹은 없습니까?", "숫자가 이론에 너무 잘 맞는다면"],
  ["lk99", "재현 실패가 곧 반증입니까?", "'못 만들었다'는 것이 '없다'는 증거가"],
  ["gw", "확증 편향은 어떻게 배제했습니까?", "찾으려던 것을 본 것은 아닌가요"],
  ["dose", "종간 차이를 무시해도 됩니까?", "동물에게 안전하다는 결과를"],
  ["evolution", "적자생존은 동어 반복 아닙니까?", "같은 말의 되풀이"],
  ["relativity", "단일 관측으로 입증됐다고 볼 수 있습니까?", "에딩턴의 사진은 오차가"],
];
const HELD = [ // 용어를 바꿔 쓴 것 — 용어 사전을 다 쓴 뒤에 따로 쓴 묶음(사전을 고치는 데 쓰지 않는다)
  ["observe", "계통 오차는 반복 측정으로 제거되지 않잖습니까?", "줄자 자체가 조금 늘어나"],
  ["particles", "브라운 운동에 대한 대안 가설은 배제되었습니까?", "떨림이 물의 흐름 때문이거나"],
  ["motion", "사고 실험이 경험적 증거가 될 수 있습니까?", "생각 속 실험을 증거로"],
  ["em", "에테르 없이 전자기파가 전파될 수 있습니까?", "빈 우주를 어떻게 건너오나요"],
  ["light", "단일 광자의 경로는 어떻게 됩니까?", "알갱이 하나는 어느 틈을"],
  ["combustion", "질량 보존은 핵반응에서도 유효합니까?", "질량이 변하지 않는다는 원리는"],
  ["periodic", "성공 사례만 선택적으로 기억하는 것 아닙니까?", "예언이 틀린 경우는 없었나요"],
  ["helio", "티코 체계로도 금성의 위상을 설명할 수 있지 않습니까?", "절충 모형으로도 설명되는데"],
  ["drift", "육교설로 화석 분포를 설명할 수 있지 않았습니까?", "대륙을 잇던 땅이 가라앉았다는"],
  ["vaccine", "표본이 한 명이면 통계적으로 무의미하지 않습니까?", "소년 한 명이 병에 안 걸린 것만으로"],
  ["crispr", "생식세포 편집에서 미래 세대의 동의 문제는요?", "태어날 사람의 동의를 받을 수 없는데"],
  ["transistor", "무어의 법칙의 물리적 한계는 무엇입니까?", "원자 크기에 가까워지면"],
];
{
  const by = Object.fromEntries(S.units.map((u) => [u.id, u]));
  const finder = (u) => makeMatcher(u.qs, S.units.filter((x) => x.pack === u.pack).flatMap((x) => x.qs));
  const top3 = (set) => set.filter(([uid, text, exp]) => {
    if (!by[uid].qs.some((q) => q.q.includes(exp))) { console.log("  기대 질문이 은행에 없음:", uid, exp); return false; }
    return finder(by[uid])(text, 3).some((x) => x.score >= SHOW_MIN && x.q.q.includes(exp));
  }).length;
  const a = top3(PARA), b = top3(HARD), c = top3(HELD);
  console.log(`  맞추기 — 쉬운 말 ${a}/${PARA.length} · 용어 바꿈(사전 만들 때 봄) ${b}/${HARD.length} · 용어 바꿈(따로 씀) ${c}/${HELD.length} (셋째 안에 뜬 수)`);
  ok(a >= PARA.length - 2, "쉬운 말로 바꿔 쓴 질문은 거의 다 셋째 안에 뜬다");
  ok(b >= 8 && c >= 7, "용어를 바꿔 쓴 질문도 절반 넘게 뜬다");
  const off = ["오늘 점심 뭐 먹지?", "ㅋㅋㅋㅋㅋㅋㅋㅋ", "xyz qwerty"];
  ok(off.every((t) => finder(by.gravity)(t, 3).every((x) => x.score < 0.25)), "엉뚱한 말은 점수가 낮다");
  ok(finder(by.gravity)("ㅋㅋㅋㅋ", 3).filter((x) => x.score >= SHOW_MIN).length === 0, "겹치는 것이 없으면 후보를 안 보여 준다");
  ok(norm(" 3:1 이라는 — 비(比)! ") === "31이라는비" && expand("재현 실패").includes("되풀이") && expand("그냥 말") === "그냥 말", "글 다듬기 · 용어 풀기");
  const r = finder(by.heredity)("3:1이라는 비율이 어떻게 나오죠?", 1)[0];
  ok(r.q.q.startsWith("왜 하필 3:1"), "다른 표현(~)으로도 찾는다");
}

// ── 6) 진행 · 기록 ──
{
  const mem = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
  ok(loadState("u1", mem).queue.length === 0 && loadState("u1", mem).v === 1, "빈 상태");
  saveState("u1", { v: 1, units: { a: { cog: { done: true } } }, queue: [], last: "a", sent: 3 }, mem);
  ok(loadState("u1", mem).units.a.cog.done && loadState("u1", mem).sent === 3 && !loadState("u2", mem).last, "계정별로 따로 둔다");
  mem.m["ashrain.qa.v1.u3"] = "{깨진";
  ok(loadState("u3", mem).v === 1, "깨진 저장은 빈 상태로");
  const row = makeRow("sci", "seirocco", "gravity", "solve", { item: "반", body: "가".repeat(1500), none: 1, self_type: "반" });
  ok(row.subject === "sci" && row.unit_id === "gravity" && row.stage === "solve" && row.none === true && row.picked === null && row.body.length === 1000, "기록 한 줄 · 글 길이 제한");
  ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(row.client_id) && !Number.isNaN(Date.parse(row.client_ts)), "client_id · client_ts");
  let q = []; for (let i = 0; i < 900; i++) q = enqueue(q, { client_id: String(i) });
  ok(q.length === 800 && q[0].client_id === "100", "대기열은 800줄까지 — 오래된 것부터 밀려난다");
  // 표의 열과 기록의 키가 맞는다
  const sql = readFileSync(new URL("../supabase/2026-12_qa_responses.sql", import.meta.url), "utf8");
  ok(Object.keys(row).every((k) => new RegExp(`\\n  ${k} `).test(sql)), "기록의 키가 모두 표의 열에 있다");
  ok(["cog", "comp", "apply", "solve"].every((s) => sql.includes(`'${s}'`)) && /enable row level security/.test(sql) && /revoke all on table public.qa_responses from anon/.test(sql), "단계 · RLS");
  // 올리기
  const fake = (plan) => { const got = []; return { got, from: () => ({ insert: async (rows) => { const n = Array.isArray(rows) ? rows.length : 1; got.push(n); return { error: plan(rows, got.length) }; } }) }; };
  const rows = Array.from({ length: 5 }, (_, i) => ({ client_id: "c" + i }));
  let sb = fake(() => null), r = await flush(sb, rows, 2);
  ok(r.sent === 5 && r.left.length === 0 && !r.error && sb.got.join() === "2,2,1", "묶음으로 올린다");
  sb = fake(() => ({ code: "42P01", message: "relation does not exist" })); r = await flush(sb, rows, 2);
  ok(r.sent === 0 && r.left.length === 5 && /relation/.test(r.error), "표가 없으면 그대로 둔다");
  sb = fake((x, n) => (n === 2 ? { message: "network" } : null)); r = await flush(sb, rows, 2);
  ok(r.sent === 2 && r.left.length === 3 && r.left[0].client_id === "c2", "중간에 끊기면 올라간 만큼만 뺀다");
  sb = fake((x) => (Array.isArray(x) || x.client_id === "c1" ? { code: "23505" } : null)); r = await flush(sb, rows.slice(0, 2), 2);
  ok(r.sent === 2 && r.left.length === 0 && !r.error && sb.got.join() === "2,1,1", "이미 올라간 줄이 섞이면 한 줄씩 — 중복은 올라간 것으로");
}

// ── 7) 받아들이기(qa-intake) — 임시 폴더에 복사해서 끝까지 돌려 본다 ──
{
  const { mkdtempSync, cpSync, writeFileSync, readdirSync, existsSync, readFileSync: rf } = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  const { tmpdir } = await import("node:os");
  const root = mkdtempSync(tmpdir() + "/qa-intake-");
  cpSync(new URL("../scripts", import.meta.url), root + "/scripts", { recursive: true });
  cpSync(new URL("../src/shared/qa", import.meta.url), root + "/src/shared/qa", { recursive: true });
  writeFileSync(root + "/src/shared/qa/sci/seeds/zz-test.txt", "@ test-seed | 시험용 시드 제목\n분야: sci.basic.matter\n수준: 초\n사실: 가\n사실: 나\n사실: 다\n시각: 표 — 시험\n갈래: heat-temp, bond\n");
  const words = "물 얼음 수증기 끓는점 녹는점 기압 산 냄비 온도계 열 입자 결합 구름 이슬 눈 서리 소금 설탕 알코올 쇠".split(" ");
  const qs = [];
  let k = 0;
  for (const t of TYPES) for (let i = 0; i < 13; i++, k++) {
    const a = words[k % 20], b = words[(k * 7 + 5) % 20];
    qs.push(`${t}${i < 10 ? "+" : "-"} ${a}의 ${b}에 대해 ${k}번째 ${t} 질문을 하면 어떨까요?${i < 2 ? " -> heat-temp, bond, nowhere" : ""}`, `= 까닭 ${k}`);
    if (i < 10) qs.push(`# ${a}`, `~ ${a} ${b} 다른 표현 하나 ${k}`, `~ ${b} ${a} 다른 표현 둘 ${k}`);
  }
  const check = (n) => Array.from({ length: 3 }, (_, i) => `? ${n} 물음 ${i}\n* 정답 ${i}\n- 오답 a${i}\n- 오답 b${i}\n= 해설 ${i}`).join("\n");
  const passage = "물은 1기압에서 0℃에 얼고 100℃에 끓어요. ".repeat(12);
  const unit = `=== test-seed | 아무 제목\n분야: sci.phys.mech\n수준: 연구\n인물: newton\n---\n${passage}\n\n[표] 녹는점과 끓는점\n| 물질 | 녹는점 | 끓는점 |\n| 물 | 0 | 100 |\n\n${passage}\n--- 인지\n${check("인지")}\n--- 이해\n${check("이해")}\n--- 질문\n${qs.join("\n")}\n`;
  const inc = root + "/src/shared/qa/sci/incoming";
  (await import("node:fs")).mkdirSync(inc, { recursive: true });
  writeFileSync(inc + "/gemini-1.md", "여기 단원입니다!\n```\n" + unit + "\n=== no-such-seed | 엉뚱\n---\n짧은 글\n```\n");
  const out = execFileSync("node", [root + "/scripts/qa-intake.mjs"], { encoding: "utf8" });
  const packs = readdirSync(root + "/src/shared/qa/sci/packs").filter((f) => f.startsWith("gen-"));
  ok(/받아들임 1 · 반려 1/.test(out) && packs.join() === "gen-basic-01.txt", "받아들이기: 통과 1 · 반려 1 · 팩 이름은 시드의 가지로 — " + out.split("\n")[0]);
  const txt = packs.length ? rf(root + "/src/shared/qa/sci/packs/" + packs[0], "utf8") : "";
  ok(/=== test-seed \| 시험용 시드 제목/.test(txt) && /=== test-seed[^]*분야: sci.basic.matter/.test(txt) && !/sci.phys.mech/.test(txt) && !/인물: newton/.test(txt), "제목 · 라벨은 시드 것으로 덮어쓴다");
  ok(/-> heat-temp, bond\n/.test(txt) && !/nowhere/.test(txt), "없는 이어짐은 지운다");
  ok(existsSync(inc + "/_rejected/no-such-seed.txt") && /\/\/ 시드가 없는 id/.test(rf(inc + "/_rejected/no-such-seed.txt", "utf8")), "반려는 사유와 함께 _rejected 에");
  ok(!existsSync(inc + "/gemini-1.md"), "다 읽은 incoming 파일은 지운다");
  const idx = JSON.parse(rf(root + "/src/shared/qa/sci/index.gen.json", "utf8"));
  ok(idx.units.some((u) => u.id === "test-seed") && !idx.pending["test-seed"], "색인에 들어가고 준비 중에서 빠진다");
  const again = execFileSync("node", [root + "/scripts/qa-build.mjs", "--check"], { encoding: "utf8" });
  ok(/검증 통과 · 색인 최신/.test(again), "받아들인 뒤에도 전체 검증 통과");
  writeFileSync(inc + "/_rejected/test-seed.txt", "// 옛 반려\n");
  const sd = root + "/src/shared/qa/sci/seeds/zz-test.txt";
  writeFileSync(sd, rf(sd, "utf8") + "\n@ test-seed-2 | 둘째 시험 시드\n분야: sci.basic.matter\n수준: 초\n사실: 가\n사실: 나\n사실: 다\n시각: 표 — 시험\n갈래: heat-temp, bond\n");
  writeFileSync(inc + "/_rejected/test-seed-2.txt", "// 옛 반려\n");
  writeFileSync(inc + "/fix.txt", unit.replace("=== test-seed |", "=== test-seed-2 |"));
  execFileSync("node", [root + "/scripts/qa-intake.mjs"], { encoding: "utf8" });
  ok(!existsSync(inc + "/_rejected/test-seed-2.txt"), "고쳐 낸 것이 통과하면 반려 기록을 지운다");
  writeFileSync(inc + "/gemini-2.txt", unit);
  ok(/이미 쓴 단원/.test(execFileSync("node", [root + "/scripts/qa-intake.mjs"], { encoding: "utf8" })), "같은 단원을 두 번 받지 않는다");
}

console.log(`qa: ${pass} 통과 · ${fail} 실패`);
if (fail) process.exit(1);
