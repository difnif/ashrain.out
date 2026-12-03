// 시록고 · 강의실 모니터 — 격언 목소리: 컷 나누기 · 읽기용 글 · 목소리 길이에 맞춘 시간표 (순수 함수, 시험: tests/gymonitor.test.mjs)
// 컷 = 녹음 한 번. 영상 구간과 이렇게 맞물린다:
//   title(표제) → [title] · story(고사 자막 한 줄) → [story-i] · meaning(원문 · 뜻) → [eum, mean] · kid(아이에게) → [kid]
//   paint(붓 그림) 구간에는 목소리가 없다.
// 읽기 원칙: 「계발(啓發)」 · 「啓發(계발)」처럼 한글과 한자가 괄호로 붙어 있으면 한글로 한 번만 읽는다.
//   『』 「」 같은 책 · 편 괄호는 소리 내지 않는다. 그래도 한자가 남은 줄은 hanjaLeft로 골라 사람이 본다.
import { splitSubs } from "./gyVideo.js";

const HAN = "\\p{Script=Han}";
const reHanAfter = new RegExp(`([가-힣0-9A-Za-z]+)\\s?\\((?:[${"\\p{Script=Han}"}·・,\\s]+)\\)`, "gu");   // 계발(啓發) → 계발
const reHanBefore = new RegExp(`(?:[${HAN}]+)\\s?\\(([가-힣0-9\\s·,]+)\\)`, "gu");                       // 啓發(계발) → 계발
const reHanAny = new RegExp(`[${HAN}]`, "gu");

/** 읽기용 글 */
export function readText(s) {
  return String(s || "")
    .replace(reHanAfter, "$1")
    .replace(reHanBefore, "$1")
    .replace(/[『』「」《》〈〉【】]/g, "")
    .replace(/\s*…\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 읽기용 글에 남은 한자(사람이 확인할 것) */
export const hanjaLeft = (s) => [...new Set(String(s || "").match(reHanAny) || [])];

/** 격언 하나의 컷들: [{ key, seg, text(읽기용), shown(화면 글) }] — 영상 시간표와 같은 차례 */
export function voiceCuts(e) {
  const cuts = [{ key: "title", seg: "title", shown: `${e.label} ${e.label_eum}`, text: readText(e.label_eum) }];
  splitSubs(e.story).forEach((t, i) => cuts.push({ key: `story-${i}`, seg: "story", i, shown: t, text: readText(t) }));
  cuts.push({ key: "eum", seg: "meaning", shown: e.text, text: readText(e.eum) });
  cuts.push({ key: "mean", seg: "meaning", shown: e.meaning, text: readText(e.meaning) });
  cuts.push({ key: "kid", seg: "kid", shown: e.kid, text: readText(e.kid) });
  return cuts;
}

/** 재생 속도: 목소리는 조금만(0.9 ~ 1.15배) 바꾸고 나머지 차이는 쉬는 틈으로 */
export const voiceRate = (speed) => Math.max(0.9, Math.min(1.15, Number(speed) || 1));

/**
 * 목소리가 있는 컷은 구간을 목소리 길이에 맞춘다(목소리가 끝나고 조금 쉬었다 넘어감).
 * tl = gyTimeline(e, speed), durs = { [컷 key]: ms } → 같은 꼴의 시간표 + 구간마다 cuts(그 구간에 틀 컷 key들)
 */
export function withVoice(tl, e, speed, durs) {
  if (!durs || !Object.keys(durs).length) return tl;
  const rate = voiceRate(speed), sp = Math.max(0.5, Math.min(2, Number(speed) || 1));
  const gap = Math.round(650 / sp);
  const segs = tl.segs.map((s) => {
    let cuts = [];
    if (s.k === "title") cuts = ["title"];
    else if (s.k === "story") { const i = tl.segs.filter((x) => x.k === "story").indexOf(s); cuts = [`story-${i}`]; }
    else if (s.k === "meaning") cuts = ["eum", "mean"];
    else if (s.k === "kid") cuts = ["kid"];
    const have = cuts.filter((k) => durs[k] > 0);
    if (!have.length) return { ...s, cuts: [] };
    const voice = have.reduce((a, k) => a + durs[k] / rate, 0) + gap * have.length + (s.k === "title" ? 900 : 0);
    return { ...s, cuts: have, dur: Math.round(Math.max(s.dur * (s.k === "meaning" ? 0.6 : 0.5), voice)) };
  });
  let t0 = 0;
  for (const s of segs) { s.t0 = t0; t0 += s.dur; }
  return { segs, total: t0 };
}

/** 내려받은 AI 목소리 파일 이름 → { entryId, key } (이름 꼴: <격언 번호>__<컷>.mp3) */
export function parseVoiceName(name) {
  const m = String(name || "").split(/[\\/]/).pop().match(/^([A-Za-z0-9]+)__(title|eum|mean|kid|story-\d+)\.(mp3|wav|ogg|m4a|webm|opus)$/i);
  return m ? { entryId: m[1], key: m[2], ext: m[3].toLowerCase() } : null;
}
