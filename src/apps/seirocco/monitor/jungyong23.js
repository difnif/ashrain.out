// 시록고 · 강의실 모니터 — 서막: 『중용』 23장 (순수 데이터 · 시험: tests/gymonitor.test.mjs)
// 모니터를 켤 때마다 맨 처음 이 장의 전문을 구절마다 그림과 함께 띄운다(Park 지정, 2026-12-03 — 모니터에서 가장 공들일 것).
//   원문(공개 고전): 其次致曲 曲能有誠 誠則形 形則著 著則明 明則動 動則變 變則化 唯天下至誠爲能化
//   우리말: 첫 문장과 끝 문장은 Park이 준 문장 그대로. 가운데 일곱 문장은 원문을 직접 옮긴 것 — 바꾸려면 ko만 고치면 된다.
//   gloss: [낱말, 풀이] — 그 낱말 아래에 작게 「(풀이)」를 단다(變則化의 「생육된다」 아래 「(자라난다)」).
// 그림은 격언 그림 엔진(gyScene)의 장면 문법으로 구절마다 하나씩 — 한 아이가 작은 일에 정성을 들이는 데서 시작해,
// 그 빛이 둘레 사람들을 움직이고, 마침내 온 마을이 달라지는 데까지 이어지는 한 줄기 이야기. 늘어나는 표시(N)도 구절마다 는다.

export const JY23_TITLE = { han: "中庸 第二十三章", ko: "『중용』 23장" };
export const JY23_HAN = "其次致曲 曲能有誠 誠則形 形則著 著則明 明則動 動則變 變則化 唯天下至誠爲能化";

/** 구절 9: han 원문 · eum 음 · key 고리 글자(사슬에 쓰는 한 글자) · ko 우리말 · scene 그림 · N 늘어나는 표시 수 */
export const JY23 = [
  { han: "其次致曲", eum: "기차치곡", key: "曲", ko: "작은 일도 무시하지 않고 최선을 다해야 한다.",
    scene: { circle: "작은 등잔불", figures: [{ who: "아이", pose: "write", clock: 8 }], props: ["서안", "붓", "벼루"], grows: "한 획" }, N: 2 },
  { han: "曲能有誠", eum: "곡능유성", key: "誠", ko: "작은 일에 지극하면 그 안에 정성이 깃든다.",
    scene: { circle: "정성껏 다듬은 구슬", figures: [{ who: "아이", pose: "carve", clock: 8 }], props: ["작은 끌", "등잔"], grows: "다듬은 결" }, N: 3 },
  { han: "誠則形", eum: "성즉형", key: "形", ko: "정성이 깃들면 저절로 몸가짐에 배어 나오고,",
    scene: { circle: "먹이 번지는 물결", figures: [{ who: "아이", pose: "bow", clock: 8 }], props: ["벼루", "종이"], grows: "번지는 물결" }, N: 4 },
  { han: "形則著", eum: "형즉저", key: "著", ko: "배어 나온 정성은 누구의 눈에도 또렷해지며,",
    scene: { circle: "산 위로 떠오르는 새벽 해", figures: [{ who: "아이", pose: "stand", clock: 8 }], props: ["먼 산", "구름"], grows: "떠오른 빛" }, N: 5 },
  { han: "著則明", eum: "저즉명", key: "明", ko: "또렷해진 정성은 둘레를 환히 밝힌다.",
    scene: { circle: "온 들을 비추는 밝은 해", figures: [{ who: "아이", pose: "gaze", clock: 8 }], props: ["들판", "소나무"], grows: "햇살" }, N: 6 },
  { han: "明則動", eum: "명즉동", key: "動", ko: "그 밝음은 곁에 있는 이의 마음을 움직이고,",
    scene: { circle: "밝은 해", figures: [{ who: "아이", pose: "stand", clock: 8 }, { who: "벗", pose: "bow", clock: 4 }], props: ["길"], grows: "다가온 사람" }, N: 6 },
  { han: "動則變", eum: "동즉변", key: "變", ko: "움직인 마음은 달라지기 시작하며,",
    scene: { circle: "해", figures: [{ who: "아이", pose: "read", clock: 8 }, { who: "벗", pose: "write", clock: 4 }, { who: "제자", pose: "read", clock: 3 }], props: ["서안", "책", "서당"], grows: "글줄" }, N: 7 },
  { han: "變則化", eum: "변즉화", key: "化", ko: "달라진 것은 마침내 생육된다.", gloss: ["생육된다", "자라난다"],
    scene: { circle: "꽃이 핀 나무", figures: [{ who: "아이", pose: "sprinkle", clock: 8 }, { who: "농부", pose: "dig", clock: 4 }], props: ["새싹", "밭", "꽃"], grows: "핀 꽃" }, N: 8 },
  { han: "唯天下至誠爲能化", eum: "유천하지성위능화", key: "至誠", ko: "그러니 오로지 이 세상에서 지극히 정성을 다하는 자만이 나와 세상을 변화시킬 수 있는 것이다.",
    scene: { circle: "온 세상을 비추는 해", figures: [{ who: "아이", pose: "bow", clock: 8 }, { who: "선비", pose: "stand", clock: 9 }, { who: "여인", pose: "sprinkle", clock: 4 }, { who: "농부", pose: "plow", clock: 3 }], props: ["먼 산", "마을", "강", "밭"], grows: "사람" }, N: 9 },
];

/** 구절 그림에 넘길 항목(격언 항목 꼴) */
export const jyEntry = (c, i) => ({ id: `JY23-${i + 1}`, label: c.han, label_eum: c.eum, primary: "steady", scene: c.scene });

/** 시간표(ms): 여는 말 → 구절 9 → 전문. speed 1 = 보통 */
export function jyTimeline(speed = 1) {
  const sp = Math.max(0.4, Math.min(2, Number(speed) || 1));
  const segs = [{ k: "open", dur: 6500 }];
  JY23.forEach((c, i) => segs.push({ k: "line", i, dur: Math.max(8200, 5600 + [...c.ko].length * 95) }));
  segs.push({ k: "full", dur: 22000 });
  return segs.map((s) => ({ ...s, dur: Math.round(s.dur / sp) }));
}
