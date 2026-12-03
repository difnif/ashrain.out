// node tests/gymonitor.test.mjs — 시록고 강의실 모니터: 격언 영상 시간표 · 자막 · 데모 원 60 · 원만 그리기 · 그림 층
import { readFileSync } from "node:fs";
import { drawScene, sceneLayers, drawRing } from "../src/apps/seirocco/gyeokeon/gyScene.js";
import { pickMonths, dominantType, TYPES } from "../src/apps/seirocco/gyeokeon/gyPick.js";
import { gyTimeline, splitSubs, boardMs, growStepMs } from "../src/apps/seirocco/monitor/gyVideo.js";
import { DEMO_CIRCLES, DEMO_NAMES, DEMO_KINDS } from "../src/apps/seirocco/monitor/demoCircles.js";
import { fmt12 } from "../src/apps/seirocco/monitor/clock.js";
import { clockLayout, fitTransform, DYN_SPOTS, CENTER } from "../src/apps/seirocco/monitor/clockLayout.js";
import { readText, hanjaLeft, voiceCuts, withVoice, parseVoiceName, voiceRate } from "../src/apps/seirocco/monitor/gyVoice.js";
import { buildScripts, genScript, readme } from "../src/apps/seirocco/monitor/voiceScripts.js";
import { frameAt, SUBS, SCENES, FILM_TOTAL, FILM_END } from "../src/apps/seirocco/monitor/jyFilm.js";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const data = JSON.parse(readFileSync(new URL("../public/gyeokeon/gyeokeon.v2.json", import.meta.url), "utf8"));
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log("FAIL -", name); } };
const strip = (s) => String(s).replace(/\s+/g, "");

// 1. 영상 시간표: 1,009개 모두 — 자막이 고사를 빠짐없이 담고, 길이는 20~60초
let short = 0, long = 0, lost = 0, order = 0;
for (const e of data.entries) {
  const tl = gyTimeline(e);
  if (tl.total < 20000) short++;
  if (tl.total > 60000) long++;
  if (strip(splitSubs(e.story).join("")) !== strip(e.story)) lost++;
  const ks = tl.segs.map((s) => s.k);
  if (ks[0] !== "title" || ks[1] !== "paint" || ks.at(-2) !== "meaning" || ks.at(-1) !== "kid" || !ks.includes("story")) order++;
  if (tl.segs.some((s, j) => s.dur <= 0 || (j && s.t0 !== tl.segs[j - 1].t0 + tl.segs[j - 1].dur))) order++;
}
ok(short === 0 && long === 0, `영상 길이 20~60초 (짧음 ${short} · 김 ${long})`);
ok(lost === 0, `자막이 고사를 다 담음 (빠짐 ${lost})`);
ok(order === 0, `구간 차례 표제 → 그림 → 고사 → 원문·뜻 → 아이에게 (어긋남 ${order})`);
ok(gyTimeline(data.entries[0], 2).total < gyTimeline(data.entries[0], 1).total, "빠르게 하면 짧아짐");
ok(boardMs(data.entries[0]) >= 14000 && growStepMs(30) >= 420 && growStepMs(1) <= 1200, "정보판 · 원 박자 범위");
ok(JSON.stringify(gyTimeline(data.entries[5])) === JSON.stringify(gyTimeline(data.entries[5])), "같은 격언이면 같은 영상");

// 2. 데모 원 60
const REAL = ["하랑", "지후", "소현", "러비", "가원", "지민", "유진", "다인", "도예", "려원", "세은", "수아", "태연"];
ok(DEMO_CIRCLES.length === 60 && DEMO_NAMES.length === 60 && new Set(DEMO_NAMES).size === 60, "데모 60명 · 이름 겹침 없음");
ok(!DEMO_NAMES.some((n) => REAL.includes(n)), "실제 학생 이름 없음");
ok(DEMO_KINDS.length === 12 && DEMO_KINDS.every((k) => DEMO_CIRCLES.filter((s) => s.kind === k.key).length === 5), "흐름 12갈래 × 5명");
let bad = 0, none = 0, tot = 0;
const domSeen = new Set();
for (const s of DEMO_CIRCLES) {
  s.months.forEach((m, j) => {
    tot++;
    const sum = TYPES.reduce((a, k) => a + m.S[k], 0);
    if (Math.abs(sum - 1) > 1e-9 && m.digits !== "222222222" && Math.abs(sum - 1) > 0.21) bad++;
    if (m.nth !== j + 1 || m.cum <= m.prevCum || (j && m.prevCum !== s.months[j - 1].cum)) bad++;
    if (!["P", "O", "AI", "E"].includes(m.who) || m.R < 1 || m.R > 5 || m.vb < 0 || m.vb > 5) bad++;
    const d = dominantType(m.S); if (d) domSeen.add(d); else none++;
  });
  const [y, mo] = s.months.at(-1).label.split(".").map(Number);
  if (y !== 2026 || (mo !== 11 && mo !== 10)) bad++;
}
ok(bad === 0, `데모 달 기록 모양 (어긋남 ${bad})`);
ok(domSeen.size === 9 && none > 0 && none < tot * 0.2, `아홉 유형 모두 · 주 유형 없음 달도 조금 (${none}/${tot})`);
ok(DEMO_CIRCLES.some((s) => s.months.length <= 3) && DEMO_CIRCLES.some((s) => s.months.length >= 20), "짧은 기록 · 긴 기록이 섞임");

// 3. 모드 3: 데모마다 그달 격언이 골라지고, 다 자란 원 = 그림 속 원(넘어갈 때 튀지 않음)
let pickBad = 0, seam = 0;
for (const s of DEMO_CIRCLES) {
  const last = s.months.at(-1);
  const pk = pickMonths(s.name, s.months, data.entries).at(-1);
  if (!pk?.entry) { pickBad++; continue; }
  const L = sceneLayers(pk.entry, { months: s.months, cum: last.cum, R: last.R, name: s.name, label: last.label, nth: last.nth });
  const ringOnly = drawRing({ months: s.months, name: s.name, label: last.label, entryId: pk.entry.id, view: 160, wash: L.wash });
  const inner = ringOnly.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  if (inner !== L.ring) seam++;
}
ok(pickBad === 0, "데모 60명 모두 그달 격언");
ok(seam === 0, `다 자란 원과 그림 속 원이 같음 (다름 ${seam})`);

// 4. 층 나누기 = 그림 한 장(격언 도우미 카드와 같은 그림)
let joinBad = 0;
for (const e of data.entries.slice(0, 200)) {
  const L = sceneLayers(e);
  if (L.open + L.paper + `<g opacity="${L.seen ? 1 : .55}">` + L.back + L.ring + L.front + L.ground + `</g>` + L.words + `</svg>` !== drawScene(e)) joinBad++;
}
ok(joinBad === 0, "층을 이으면 drawScene과 같음");
ok(drawRing({ months: DEMO_CIRCLES[0].months, upto: 1, name: "하늘" }) !== drawRing({ months: DEMO_CIRCLES[0].months, name: "하늘" }), "원이 달마다 자람");

// 5. 시계는 언제나 12시간제(오전 · 오후 + 1~12시)
const at = (h, m) => fmt12(new Date(2026, 11, 3, h, m));
ok(at(0, 5).text === "오전 12:05" && at(9, 0).text === "오전 9:00" && at(12, 0).text === "오후 12:00" && at(13, 7).text === "오후 1:07" && at(23, 59).text === "오후 11:59", "12시간제 표기(0시 → 오전 12시, 13시 → 오후 1시)");
let h24 = 0; for (let h = 0; h < 24; h++) { const t = at(h, 30); if (t.h < 1 || t.h > 12) h24++; }
ok(h24 === 0, "시는 1~12만");
ok(at(9, 0).date === "12월 3일 목요일", "날짜 · 요일");

// 6. 시계 모드 짜임: 1,009개 모두 짜임이 정해지고, 조각 표시를 달아도 그림 내용은 같다
{
  const kinds = {}; let tagBad = 0, sameBad = 0, clBad = 0;
  for (const e of data.entries) {
    const T = sceneLayers(e, { tag: true }), U = sceneLayers(e);
    const sides = [...T.ground.matchAll(/data-fig="(-?\d)"/g)].map((m) => +m[1]);
    const lay = clockLayout(e.id, sides, T.bespoke);
    kinds[lay.kind] = (kinds[lay.kind] || 0) + 1;
    if (!T.bespoke) {
      if (!/data-part="far"/.test(T.back) || !/data-part="ringback"/.test(T.back) || !/data-part="gnd"/.test(T.ground) || !/data-part="marks"/.test(T.ground)) tagBad++;
      const strip = (x) => x.replace(/<g data-(?:part|fig)="[^"]*"(?: data-(?:ground|raised)="\d")?>/g, "").replace(/<\/g>/g, "");
      if (strip(T.back + T.ground) !== strip(U.back + U.ground)) sameBad++;
      if (lay.kind !== "W" && sides.length && !lay.clusters.some((c) => sides.some((sd) => c.sides.includes(sd)))) clBad++;
    }
  }
  ok(Object.keys(kinds).sort().join() === "A,B,C,W" && kinds.W === 6, `짜임 A · B · C · W (${JSON.stringify(kinds)})`);
  ok(tagBad === 0, `조각 표시(먼 풍경 · 원 꾸밈 · 땅 · 표시) (빠짐 ${tagBad})`);
  ok(sameBad === 0, `표시를 달아도 그림 내용은 같음 (다름 ${sameBad})`);
  ok(clBad === 0, `사람 · 동물이 빠짐없이 어느 무리에 (빠짐 ${clBad})`);
  // 정적은 숫자가 언제나 화면 한가운데, 동적은 다섯 자리 가운데 하나 · 표제와 뜻은 서로 다른 자리
  let stBad = 0, dyBad = 0;
  const spots = new Set();
  for (const e of data.entries) {
    const T = sceneLayers(e, { tag: true }), sides = [...T.ground.matchAll(/data-fig="(-?\d)"/g)].map((m) => +m[1]);
    const st = clockLayout(e.id, sides, T.bespoke, false), dy = clockLayout(e.id, sides, T.bespoke, true);
    if (st.digits.x !== CENTER.x || st.digits.y !== CENTER.y || JSON.stringify(st.title) === JSON.stringify(st.mean)) stBad++;
    if (!DYN_SPOTS.some((p) => p.x === dy.digits.x && p.y === dy.digits.y) || !dy.dyn || JSON.stringify(dy.title) === JSON.stringify(dy.mean)) dyBad++;
    spots.add(dy.digits.x + "," + dy.digits.y);
  }
  ok(stBad === 0, `정적: 숫자 가운데 고정 · 표제와 뜻 따로 (어긋남 ${stBad})`);
  ok(dyBad === 0 && spots.size === DYN_SPOTS.length, `동적: 숫자 자리 ${spots.size}곳 · 표제와 뜻 따로 (어긋남 ${dyBad})`);
  ok(sceneLayers(data.entries[0], { seal: "애쉬래인" }).words.includes(">애<") && !sceneLayers(data.entries[0]).words.includes(">애<"), "낙관 「애쉬래인」(모니터 그림만)");
  const tf = fitTransform({ x: -50, y: -100, width: 100, height: 100 }, { x: 0, y: 400, w: 400, h: 400 }, "bl", 6);
  ok(tf === "translate(200.0 800.0) scale(4.0000)", "무리를 상자 왼아래에 맞춤 " + tf);
}

// 7. 목소리: 읽기 원칙 · 컷 = 영상 구간 · 목소리 길이로 구간 늘리기 · 파일 이름 · 내려받기 글
ok(readText('"계발(啓發)"이라는 말') === '"계발"이라는 말' && readText("啓發(계발)이다") === "계발이다", "「계발(啓發)」 · 「啓發(계발)」은 한 번만");
ok(readText("『논어』 「학이」 편") === "논어 학이 편" && readText("가 … 나") === "가, 나", "책 괄호 빼기 · … 는 쉼");
let cutBad = 0, leftN = 0, nCuts = 0;
for (const e of data.entries) {
  const cuts = voiceCuts(e), tl = gyTimeline(e);
  nCuts += cuts.length;
  const st = tl.segs.filter((x) => x.k === "story");
  const sc = cuts.filter((c) => c.seg === "story");
  if (st.length !== sc.length || st.some((x, j) => x.text !== sc[j].shown)) cutBad++;
  if (cuts.some((c) => !c.text)) cutBad++;
  for (const c of cuts) if (hanjaLeft(c.text).length) leftN++;
}
ok(cutBad === 0, `고사 컷 = 영상 자막 구간 (어긋남 ${cutBad})`);
ok(leftN <= 10, `읽기용 글에 한자가 남은 컷은 몇 개뿐 (${leftN}/${nCuts})`);
{
  const e = data.entries[0], tl = gyTimeline(e), cuts = voiceCuts(e);
  const durs = Object.fromEntries(cuts.map((c) => [c.key, 9000]));
  const tv = withVoice(tl, e, 1, durs);
  ok(tv.segs.every((x, j) => x.dur >= (x.cuts?.length ? 9000 : tl.segs[j].dur)) && tv.total > tl.total, "긴 목소리면 구간이 목소리만큼 늘어남");
  ok(withVoice(tl, e, 1, {}) === tl && withVoice(tl, e, 1, { title: 500 }).segs.find((x) => x.k === "paint").dur === tl.segs[1].dur, "목소리 없는 구간은 그대로");
  ok(tv.segs.find((x) => x.k === "meaning").cuts.join() === "eum,mean", "원문 · 뜻 구간은 원문 음 → 뜻");
}
ok(voiceRate(0.75) === 0.9 && voiceRate(1.25) === 1.15 && voiceRate(1) === 1, "목소리 빠르기는 0.9~1.15배만");
ok(JSON.stringify(parseVoiceName("out/LY37__story-2.mp3")) === JSON.stringify({ entryId: "LY37", key: "story-2", ext: "mp3" }) && parseVoiceName("LY37_story.mp3") === null, "AI 목소리 파일 이름 읽기");
{
  const sc = buildScripts(data.entries, new Set(["LY37|title"]));
  ok(sc.script.trim().split("\n").length === nCuts && sc.have.trim() === "LY37|title", "대본 = 모든 컷 · 이미 녹음한 컷 목록");
  const dir = mkdtempSync(join(tmpdir(), "gyv-"));
  writeFileSync(join(dir, "gen_all.py"), genScript({ name: "wavs/LY37_kid.wav", text: "하루 끝에", d: 6 }));
  let pyOk = true;
  try { execFileSync("python3", ["-m", "py_compile", join(dir, "gen_all.py")], { stdio: "pipe" }); } catch (x) { pyOk = String(x.message).includes("ENOENT"); }
  ok(pyOk, "gen_all.py 문법");
  ok(readme(null, 0).includes("3~10초") && readme({ name: "a.wav", text: "가", d: 5 }, 3).includes("a.wav"), "README");
}

// 서막 · 『중용』 23장 움직이는 그림
ok(SUBS[0].ko === "작은 일도 무시하지 않고 최선을 다해야 한다." && SUBS.at(-1).ko === "나와 세상을 변화시킬 수 있는 것이다.", "첫 자막 · 끝 자막은 선생님 글");
ok(SUBS.length === 10 && strip(SUBS.map((x) => x.han).join("")) === strip("其次致曲 曲能有誠 誠則形 形則著 著則明 明則動 動則變 變則化 唯天下至誠爲能化"), "자막 한문을 이으면 23장 원문");
ok(SUBS.some((x) => x.gloss?.[0] === "생육된다" && x.gloss[1] === "자라난다" && x.ko.includes("생육된다")), "「생육된다」 아래 (자라난다)");
ok(SUBS.every((x, i) => x.at < x.to && (!i || SUBS[i - 1].to <= x.at)) && SCENES.every((x, i) => !i || SCENES[i - 1][1] < x[1]), "자막 · 장면 차례가 겹치지 않음");
ok(FILM_END.han === "曲能有誠" && FILM_END.at < FILM_TOTAL && FILM_TOTAL > 240000, `끝은 曲能有誠 (${Math.round(FILM_TOTAL / 1000)}초)`);
{
  let bad = 0, slow = 0, n = 0, prev = "", same = 0;
  for (let t = 0; t <= FILM_TOTAL; t += 1000) {
    const a = Date.now(), f = frameAt(t), ms = Date.now() - a; n++;
    if (!f.svg.startsWith("<svg") || /NaN|undefined|Infinity/.test(f.svg)) bad++;
    if (ms > 80) slow++;
    if (f.svg === prev) same++; prev = f.svg;
  }
  ok(bad === 0, `모든 순간이 그려짐 (${n}장 중 문제 ${bad})`);
  ok(slow <= 2, `한 장 그리는 시간 (느린 장 ${slow})`);
  ok(same < 3, `그림이 멈추지 않고 움직임 (같은 장 ${same})`);
  ok(frameAt(10000).sub?.han === "其次致曲" && frameAt(160000).sub === null && frameAt(300000).end && frameAt(2000).title, "때에 맞는 자막 · 제목 · 끝");
}

console.log(fail ? `실패 ${fail} · 통과 ${pass}` : `통과 ${pass}`);
if (fail) process.exit(1);
