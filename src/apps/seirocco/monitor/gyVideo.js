// 시록고 · 강의실 모니터 — 격언 영상의 시간표(순수 함수, 시험: tests/gymonitor.test.mjs)
// 격언 1,009개마다 따로 찍은 파일이 아니라, 항목 데이터로 그 자리에서 재생하는 짧은 영상이다(같은 격언이면 언제나 같은 영상).
//   표제(title) → 붓으로 그림 그리기(paint) → 고사 자막(story, 문장마다) → 원문 · 뜻(meaning) → 아이에게(kid)
// 그림은 격언 도우미 카드와 같은 그림(gyScene.js). 정답률 · 보고서 문장은 넣지 않는다(교실 화면은 아이들이 본다).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 자막 나누기: 문장 끝(. ! ? 。)에서 나누고, 너무 긴 문장은 쉼표 · 공백에서 한 번 더 나눈다 */
export function splitSubs(text, max = 58) {
  const out = [];
  const sents = String(text || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?。])\s+(?=[^\s"'”’)])/u).filter(Boolean);
  for (const s of sents) {
    if ([...s].length <= max) { out.push(s); continue; }
    let rest = s;
    while ([...rest].length > max) {
      const chars = [...rest], half = Math.floor(chars.length / 2);
      let cut = -1;
      const reach = Math.min(half, 16);
      for (let d = 0; d < reach; d++) {                    // 가운데에서 가까운 쉼표, 없으면 공백
        for (const at of [half + d, half - d]) if (chars[at] === ",") { cut = at + 1; break; }
        if (cut > 0) break;
      }
      if (cut < 0) for (let d = 0; d < reach; d++) { for (const at of [half + d, half - d]) if (chars[at] === " ") { cut = at; break; } if (cut > 0) break; }
      if (cut < 0) cut = half;
      out.push(chars.slice(0, cut).join("").trim());
      rest = chars.slice(cut).join("").trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

/** 읽는 데 걸리는 시간(ms): 글자 수로, 너무 짧거나 길지 않게 */
export const readMs = (text, base = 2600, per = 95, lo = 3600, hi = 8500) => clamp(base + [...String(text || "")].length * per, lo, hi);

/** 격언 하나의 영상 시간표. speed 1 = 보통(0.75 느리게 · 1.25 빠르게) */
export function gyTimeline(e, speed = 1) {
  const sp = clamp(Number(speed) || 1, 0.5, 2);
  const segs = [];
  const add = (k, dur, extra) => segs.push({ k, dur: Math.round(dur / sp), ...extra });
  add("title", 3800);
  add("paint", 6200);
  for (const t of splitSubs(e.story)) add("story", readMs(t), { text: t });
  add("meaning", clamp(4200 + [...String(e.meaning || "")].length * 55 + [...String(e.text || "")].length * 40, 6500, 13000));
  add("kid", readMs(e.kid, 3000, 90, 4500, 8000));
  let t0 = 0;
  for (const s of segs) { s.t0 = t0; t0 += s.dur; }
  return { segs, total: t0 };
}

/** 정보판(격언 도우미 카드 내용)을 띄워 두는 시간 */
export const boardMs = (e, speed = 1) => Math.round(clamp(12000 + [...String(e.story || "")].length * 60, 14000, 22000) / clamp(Number(speed) || 1, 0.5, 2));

/** 원이 한 달씩 자라는 박자(ms): 달이 많으면 빠르게, 한 바퀴는 6~13초 */
export const growStepMs = (months, speed = 1) => Math.round(clamp(9000 / Math.max(1, months), 420, 1200) / clamp(Number(speed) || 1, 0.5, 2));
