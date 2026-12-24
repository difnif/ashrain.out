// ashrain.out — 나의 방학숙제 진척도 (#/hw/progress, Park 2026-12-24)
// 채점 기록(문항 · 차 · 결과)과 채점받은 때를 모아 — 얼마나 풀었나(나이테 한가운데 %) · 정답률 · 오답률 · 틀린 유형 · 고사성어 · 방학이 몇 % 지났나 · 채점 기록 수직선.
// 순수 함수만(서버 api/_lib/gradereq.js op progress 가 자료를 모아 넘긴다). 정답은 다루지 않는다.

/** 학원 방학(Park 2026-12-24): 12월 25일 ~ 1월 1일 */
export const VACATION = { from: "2026-12-25", to: "2027-01-01" };
const kst = (d, end = false) => Date.parse(`${d}T${end ? "23:59:59" : "00:00:00"}+09:00`);
const dayKo = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : 0);

/** 방학이 몇 % 지났나 — 시작 전 0 · 끝난 뒤 100 */
export function vacationPct(now = Date.now(), v = VACATION) {
  const a = kst(v.from), b = kst(v.to, true);
  return Math.max(0, Math.min(100, Math.round((100 * (now - a)) / (b - a))));
}

/** 고사성어 — 진척 · 정답률 · 고친 문항 · 틀린 유형 · 꾸준함을 보고 하나 고른다(위에서부터 먼저 맞는 것) */
export const IDIOMS = {
  start: { han: "千里之行 始於足下", ko: "천리지행 시어족하", mean: "천 리 길도 한 걸음부터", say: "첫 프린트를 풀어 채점받으면 나이테의 첫 줄이 생겨요." },
  perfect: { han: "有終之美", ko: "유종지미", mean: "끝까지 잘 마무리해서 아름다움", say: "숙제를 모두 풀고 오답까지 다 고쳤어요. 멋지게 끝냈어요!" },
  eye: { han: "畫龍點睛", ko: "화룡점정", mean: "용 그림에 마지막으로 눈동자를 그려 넣음", say: "문제는 다 풀었어요. 남은 오답만 고치면 완성이에요." },
  again: { han: "七顚八起", ko: "칠전팔기", mean: "일곱 번 넘어져도 여덟 번 일어남", say: "틀린 문제를 다시 풀어 고쳐 낸 것이 많아요. 그 힘이 실력이 돼요." },
  hit: { han: "百發百中", ko: "백발백중", mean: "쏘는 대로 다 맞음", say: "처음 풀 때부터 거의 다 맞혔어요. 이 집중력 그대로 가요." },
  review: { han: "溫故知新", ko: "온고지신", mean: "옛것을 익혀 새것을 앎", say: "같은 유형에서 여러 번 틀렸어요. 그 유형만 다시 익히면 쑥 올라가요." },
  fast: { han: "日就月將", ko: "일취월장", mean: "날마다 달마다 자라남", say: "방학이 지난 것보다 숙제가 더 많이 나갔어요. 아주 잘하고 있어요." },
  steady: { han: "水滴穿石", ko: "수적천석", mean: "물방울이 바위를 뚫음", say: "여러 날에 걸쳐 꾸준히 채점받았어요. 꾸준함이 가장 세요." },
  slow: { han: "愚公移山", ko: "우공이산", mean: "조금씩 꾸준히 하면 산도 옮김", say: "아직 남은 양이 많아요. 오늘 한 프린트만 먼저 해 봐요." },
  go: { han: "磨斧作針", ko: "마부작침", mean: "도끼를 갈아 바늘을 만듦", say: "한 장씩 해 나가면 어느새 끝나 있어요." },
};
export function pickIdiom(t) {
  if (!t.solved) return "start";
  if (t.solved >= t.n && !t.wrong && !t.left) return "perfect";
  if (t.solved >= t.n) return "eye";
  if (t.fixed >= 5 && t.fixed >= t.wrong) return "again";
  if (t.solved >= 30 && t.firstRate >= 95) return "hit";
  if (t.topTopic && t.topTopic.n >= 4 && t.topTopic.n * 10 >= t.everWrong * 4) return "review";
  if (t.solvedPct >= t.vacPct + 15) return "fast";
  if (t.days >= 3) return "steady";
  if (t.solvedPct + 20 < t.vacPct) return "slow";
  return "go";
}

/**
 * prints: [{ code, title, items: [{ key, label, topic }], marks: [{ key, round, result }], events: [{ at, round, n, ok, by }] }]
 *   marks 의 result: O 맞음 · X 틀림 · U 안 풂 · P 넘어감.  key 는 문항을 가리키는 값(문항 줄 번호나 문항 번호 글자)
 */
export function progressOf({ prints = [], now = Date.now(), vacation = VACATION } = {}) {
  const out = [], topics = new Map(), events = [], days = new Set();
  const T = { n: 0, solved: 0, ok: 0, wrong: 0, left: 0, firstOk: 0, firstN: 0, fixed: 0, everWrong: 0 };
  for (const p of prints) {
    const by = new Map();
    for (const m of p.marks || []) { if (!by.has(String(m.key))) by.set(String(m.key), []); by.get(String(m.key)).push(m); }
    const row = { code: p.code, title: p.title, n: (p.items || []).length, solved: 0, ok: 0, wrong: 0, fixed: 0, rounds: 0, wrongs: [], fixeds: [] };
    for (const it of p.items || []) {
      const ms = (by.get(String(it.key)) || []).slice().sort((a, b) => (a.round || 1) - (b.round || 1));
      const tried = ms.filter((m) => m.result === "O" || m.result === "X");
      if (!tried.length) continue;
      const first = tried[0].result, cur = ms[ms.length - 1].result === "O" ? "O" : "X";
      row.solved++; T.firstN++;
      if (first === "O") T.firstOk++;
      const ever = tried.some((m) => m.result === "X");
      if (ever) { T.everWrong++; const k = String(it.topic || "").trim().slice(0, 40) || "기타"; const t = topics.get(k) || { topic: k, n: 0, left: 0 }; t.n++; if (cur !== "O") t.left++; topics.set(k, t); }
      if (cur === "O") { row.ok++; if (ever) { row.fixed++; row.fixeds.push(String(it.label)); } } else { row.wrong++; row.wrongs.push({ label: String(it.label), topic: String(it.topic || "").slice(0, 40), tries: tried.length }); }
      row.rounds = Math.max(row.rounds, ...ms.map((m) => m.round || 1));
    }
    row.stage = !row.solved ? "new" : row.solved >= row.n && !row.wrong ? "done" : row.solved >= row.n ? "retry" : "open";
    row.wrongs = row.wrongs.slice(0, 60); row.fixeds = row.fixeds.slice(0, 60);
    out.push(row);
    T.n += row.n; T.solved += row.solved; T.ok += row.ok; T.wrong += row.wrong; T.fixed += row.fixed;
    for (const e of p.events || []) {
      const at = Date.parse(e.at); if (!Number.isFinite(at)) continue;
      days.add(dayKo(at));
      events.push({ at: new Date(at).toISOString(), code: p.code, title: p.title, round: e.round || 1, n: e.n || 0, ok: e.ok || 0, by: e.by === "teacher" ? "teacher" : "app" });
    }
  }
  events.sort((a, b) => (a.at < b.at ? -1 : 1));
  T.left = T.n - T.solved;
  const top = [...topics.values()].sort((a, b) => b.n - a.n || b.left - a.left);
  const total = { ...T, solvedPct: pct(T.solved, T.n), okRate: pct(T.ok, T.solved), wrongRate: T.solved ? 100 - pct(T.ok, T.solved) : 0, firstRate: pct(T.firstOk, T.firstN),
    vacPct: vacationPct(now, vacation), days: days.size, topTopic: top[0] || null };
  const key = pickIdiom(total);
  return { total, prints: out, topics: top.slice(0, 6), events: events.slice(-80), idiom: { key, ...IDIOMS[key], ...(key === "review" && top[0] ? { say: `「${top[0].topic}」에서 ${top[0].n}문항을 틀렸어요. 이 유형만 다시 익히면 쑥 올라가요.` } : {}) },
    vacation: { ...vacation, pct: total.vacPct } };
}

/** 나이테 — 프린트 하나가 테 하나(안쪽부터). 테의 굵기는 문항 수에 맞추고, 푼 만큼만 진하게 돈다 */
export function ringsOf(prints, { r0 = 34, r1 = 118 } = {}) {
  const n = prints.reduce((a, p) => a + Math.max(1, p.n), 0) || 1;
  let r = r0;
  return prints.map((p, k) => {
    const w = ((r1 - r0) * Math.max(1, p.n)) / n, mid = r + w / 2; r += w;
    return { k, code: p.code, r: mid, w: Math.max(3, w - 2.5), done: p.n ? p.solved / p.n : 0, ok: p.n ? p.ok / p.n : 0, wobble: 1 + (((k * 37) % 7) - 3) * 0.006 };
  });
}
