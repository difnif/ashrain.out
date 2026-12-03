// 시록고 · 강의실 모니터 — 재생 모드
// 모드는 MODES 표에 한 줄씩. 모드를 더하려면 { key, label, desc, Show } 한 줄과 Show 컴포넌트 하나를 더하면 된다.
//   Show({ data, idx, speed, paused, onDone, voice, calm, pinE }) — pinE: 격언 도우미에서 고정한 격언(있으면 지금 모드 그대로 그 격언으로). 항목 하나(학생 한 명 · 격언 하나)를 끝까지 보여 주고 onDone. 화면은 idx를 늘려 다음으로 넘긴다.
//   (data = 격언 데이터, idx = 이 모드에서 몇 번째 차례인지 — 0부터 끝없이 는다)
import { useEffect, useMemo, useRef, useState } from "react";
import { sceneLayers, ringRadius } from "../gyeokeon/gyScene";
import { pickMonths } from "../gyeokeon/gyPick";
import { DEMO_CIRCLES } from "./demoCircles";
import { gyTimeline, boardMs, growStepMs } from "./gyVideo";
import { useSteps, Painted, RingGrow, Stamp, RingLegend, Board, TypeChip, LineSample } from "./parts";
import { dominantType } from "../gyeokeon/gyPick";
import { TY, TY_DESC, WHO_DESC, SEAL, TY_ORDER } from "../gyeokeon/data";
import { fmt12, useNow } from "./clock";
import { ClockStage } from "./ClockScene";
import { withVoice, voiceRate } from "./gyVoice";
import { pickClips, signedUrls } from "./voiceStore";

const demoAt = (idx) => DEMO_CIRCLES[((idx % DEMO_CIRCLES.length) + DEMO_CIRCLES.length) % DEMO_CIRCLES.length];

/* ───────── 원 설명 조각(모드 1 · 3 같이 씀) ───────── */
const fmtN = (v) => Math.round(v).toLocaleString("en-US");

/** 소개: 어떤 아이의 어떤 기록인지 */
function RingIntro({ s, lead }) {
  const n = s.months.length;
  return (
    <div className="mv-say">
      <p className="mv-say-tag"><span>데모 학생</span>실제 학생이 아닌 본보기 기록이에요</p>
      <p className="mv-say-big">{s.name} <small>· {s.grade}</small></p>
      <p className="mv-say-sub">{n}달 동안 학원에서 지낸 기록 · {s.months[0].label} ~ {s.months[n - 1].label}</p>
      <p className="mv-say-p">{lead}</p>
    </div>
  );
}

/** 한 달: 그달의 결(색) · 누가 봤는지(선) · 문항(크기) */
function RingMonth({ m, brief }) {
  const k = dominantType(m.S) || "none", [wl, ln] = WHO_DESC[m.who] || WHO_DESC.P;
  return (
    <div className="mv-say" key={m.nth}>
      <p className="mv-say-big">{m.nth}번째 달 <small>· {m.label}</small></p>
      <p className="mv-say-row"><TypeChip k={k} big /><span>{TY_DESC[k]}</span></p>
      {!brief && <p className="mv-say-row"><LineSample who={m.who} /><span>{wl} → {ln}</span></p>}
      {!brief && <p className="mv-say-row num"><b>{fmtN(m.n)}</b><span>이달 푼 문항 · 지금까지 <b>{fmtN(m.cum)}</b>문항 → 원이 그만큼 커져요</span></p>}
      {!brief && !m.seen && <p className="mv-say-note">이 달은 새로 보지 못해 지난달 결을 이어받았어요 → 흐리게</p>}
    </div>
  );
}

/** 원 읽는 법(차례로 하나씩) */
function RingGuide() {
  const items = [
    ["한 겹 = 한 달", "가운데가 첫 달, 바깥으로 갈수록 최근 달"],
    ["색 = 그달 가장 두드러진 결", "아홉 가지 결 가운데 그달에 가장 큰 몫"],
    ["선 = 누가 그달을 봤는지", "선생님 실선 · 다른 선생님이나 AI 끊은 선 · 코멘트 없음 점선"],
    ["크기 = 지금까지 푼 문항", "많이 풀수록 원이 천천히 커져요"],
  ];
  return (
    <div className="mv-say">
      <p className="mv-say-big">원 읽는 법</p>
      <ol className="mv-say-list">
        {items.map(([a, b2], j) => <li key={j} style={{ animationDelay: `${0.4 + j * 1.6}s` }}><b>{a}</b><span>{b2}</span></li>)}
      </ol>
    </div>
  );
}

/** 마무리: 이 원의 결 · 많았던 결 */
function RingSum({ s }) {
  const cnt = {};
  for (const m of s.months) { const k = dominantType(m.S) || "none"; cnt[k] = (cnt[k] || 0) + 1; }
  const top = Object.entries(cnt).sort((x, y) => y[1] - x[1] || TY_ORDER.indexOf(x[0]) - TY_ORDER.indexOf(y[0])).slice(0, 3);
  return (
    <div className="mv-say">
      <p className="mv-say-sub">{s.name}의 원은</p>
      <p className="mv-say-big">{s.kindLabel}</p>
      <p className="mv-say-row wrap">{top.map(([k, v]) => <span key={k} className="mv-say-cnt"><TypeChip k={k} />{v}달</span>)}</p>
      <p className="mv-say-sub">쌓은 문항 {fmtN(s.months[s.months.length - 1].cum)}</p>
    </div>
  );
}

/* ───────── 모드 1 · 원: 소개 → 한 달씩(무슨 데이터로 어떻게 그려지는지) → 읽는 법 → 마무리 ───────── */
function RingShow({ idx, speed, paused, onDone, calm, pinE }) {
  const s = demoAt(idx), n = s.months.length, last = s.months[n - 1];
  const step = Math.round(Math.min(3200, Math.max(1700, 32000 / n)) / speed);
  const durs = useMemo(() => [Math.round(6000 / speed), ...Array(n).fill(step), Math.round(9500 / speed), Math.round(7000 / speed), ...(pinE ? [Math.round(14000 / speed)] : [])], [n, step, speed, pinE]);
  const i = useSteps(durs, paused, onDone);
  const k = i === 0 ? 1 : Math.min(n, i);
  const phase = i === 0 ? "intro" : i <= n ? "month" : i === n + 1 ? "guide" : i === n + 2 ? "sum" : "pin";
  if (phase === "pin") return <div key="pin" className="mv-fade"><Board e={pinE} pinned /></div>;
  const side = calm && idx % 2 ? " flip" : "";
  return (
    <div className={"mv-fade mv-ringshow2" + side}>
      <div className="mv-rbig">
        <RingGrow months={s.months} upto={k} name={s.name} label={last.label} />
        <span className="mv-seal"><Stamp name={SEAL} /></span>
      </div>
      <div className="mv-rpanel2">
        {phase === "intro" && <RingIntro key="i" s={s} lead="이 원은 아이가 지나온 달들을 한 겹씩 쌓아 그린 그림이에요. 한 달씩 어떻게 그려지는지 볼까요?" />}
        {phase === "month" && <RingMonth key={"m" + k} m={s.months[k - 1]} />}
        {phase === "guide" && <RingGuide key="g" />}
        {phase === "sum" && <RingSum key="s" s={s} />}
      </div>
      <RingLegend />
    </div>
  );
}

/* ───────── 격언 영상: 표제 → 붓 그림 → 고사 자막 → 원문 · 뜻 → 아이에게 ───────── */
// voice = { idx(목소리 색인), on(소리 켬), onBlocked(브라우저가 소리를 막음) } — 녹음(또는 AI 목소리)이 있는 컷은 구간이 목소리 길이에 맞춰진다.

/** 격언 하나의 영상 시간표(목소리가 있으면 목소리 길이로) */
function videoTimeline(e, speed, rows) {
  const durs = {};
  for (const [k, r] of Object.entries(rows || {})) durs[k] = r.dur_ms;
  return withVoice(gyTimeline(e, speed), e, speed, durs);
}

/** 구간이 바뀌면 그 구간의 컷 목소리를 차례로 튼다. 멈추면 같이 멈춘다 */
function useVoice(seg, rows, urls, speed, paused, voice) {
  const audio = useRef(null);
  const step = useRef({ seg: null, j: 0 });
  useEffect(() => () => { try { audio.current?.pause(); } catch { /* 무시 */ } }, []);
  useEffect(() => {
    const on = voice?.on && seg?.cuts?.length && urls;
    if (!on) { try { audio.current?.pause(); } catch { /* 무시 */ } return undefined; }
    let alive = true;
    const a = audio.current || (audio.current = new Audio());
    a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true;
    const playAt = (j) => {
      if (!alive || j >= seg.cuts.length) return;
      const row = rows[seg.cuts[j]], url = row && urls[row.path];
      if (!url) { playAt(j + 1); return; }
      step.current = { seg, j };
      a.src = url; a.playbackRate = voiceRate(speed);
      a.onended = () => setTimeout(() => playAt(j + 1), 350);
      a.play().catch((err) => { if (err?.name === "NotAllowedError") voice.onBlocked?.(); });
    };
    playAt(0);
    return () => { alive = false; try { a.onended = null; a.pause(); } catch { /* 무시 */ } };
  }, [seg, urls, voice?.on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const a = audio.current;
    if (!a || !a.src) return;
    if (paused) a.pause(); else if (voice?.on && !a.ended && a.currentTime > 0) a.play().catch(() => {});
  }, [paused]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function GyVideo({ e, speed, paused, onDone, voice, calm }) {
  const rows = useMemo(() => (voice?.on ? pickClips(voice.idx, e.id) : {}), [voice?.on, voice?.idx, e.id]);
  const tl = useMemo(() => videoTimeline(e, speed, rows), [e, speed, rows]);
  const durs = useMemo(() => tl.segs.map((s) => s.dur), [tl]);
  const i = useSteps(durs, paused, onDone);
  const seg = tl.segs[Math.min(i, tl.segs.length - 1)];
  const layers = useMemo(() => sceneLayers(e, { seal: SEAL }), [e]);
  const storyMs = tl.segs.filter((s) => s.k === "story").reduce((a, s) => a + s.dur, 0);
  const [urls, setUrls] = useState(null);
  useEffect(() => {
    let alive = true;
    const paths = Object.values(rows).map((r) => r.path);
    if (paths.length) signedUrls(paths).then((u) => { if (alive) setUrls(u); }).catch(() => {});
    return () => { alive = false; };
  }, [rows]);
  useVoice(seg, rows, urls, speed, paused, voice);
  return (
    <div className={"mv-fade mv-video k-" + seg.k + (calm ? " calm" : "")}>
      <div className="mv-vpic">
        <div className="mv-kb" style={{ "--kb": storyMs + "ms" }}>
          <Painted layers={layers} offset={tl.segs[0].dur} span={tl.segs[1].dur} />
        </div>
      </div>
      <div className="mv-vtitle">
        <b>{e.label}</b><span>{e.label_eum}</span><p>{e.src}</p>
      </div>
      <div className="mv-mean">
        <p className="mv-han">{e.text}</p>
        <p className="mv-dim">{e.eum}</p>
        <p>{e.meaning}</p>
      </div>
      {calm && (
        // 느긋한 재생(위쪽 시계): 그림은 왼쪽으로 비켜 서고, 고사는 오른쪽에 한 줄씩 쌓인다(지난 줄은 옅게) — 발표하듯
        <div className="mv-cstory">
          {(seg.k === "story" || seg.k === "paint") && (
            <>
              <p className="mv-cs-title">{e.label} <small>{e.label_eum}</small></p>
              {tl.segs.filter((x) => x.k === "story" && x.t0 <= seg.t0).map((x) => (
                <p key={x.t0} className={"mv-cs-line" + (x.t0 === seg.t0 ? " now" : "")}>{x.text}</p>
              ))}
            </>
          )}
          {seg.k === "kid" && (
            <>
              <p className="mv-cs-title">{e.label} <small>{e.label_eum}</small></p>
              <p className="mv-cs-kidl">아이에게</p>
              <p className="mv-cs-kid">{e.kid}</p>
            </>
          )}
        </div>
      )}
      <div className="mv-sub">
        {seg.k === "story" && <p key={seg.t0} className="mv-subline">{seg.text}</p>}
        {seg.k === "kid" && <p key="kid" className="mv-subline kid"><small>아이에게</small>{e.kid}</p>}
        {seg.k === "paint" && <p key="pt" className="mv-subline mv-dim">{e.label_eum} · {e.src}</p>}
      </div>
    </div>
  );
}

/** 격언 하나: 영상 → 정보판(그림 · 격언 도우미 내용) */
export function GyOne({ e, speed, paused, onDone, pinned, voice, calm }) {
  const rows = useMemo(() => (voice?.on ? pickClips(voice.idx, e.id) : {}), [voice?.on, voice?.idx, e.id]);
  const durs = useMemo(() => [videoTimeline(e, speed, rows).total, boardMs(e, speed)], [e, speed, rows]);
  const i = useSteps(durs, paused, onDone);
  return i === 0
    ? <GyVideo key="v" e={e} speed={speed} paused={paused} onDone={() => {}} voice={voice} calm={calm} />
    : <div key="b" className={"mv-fade" + (calm ? " mv-calmboard" : "")}><Board e={e} pinned={pinned} /></div>;
}

/* ───────── 모드 2 · 격언: 격언 1,009개를 섞은 차례로 ───────── */
function GyShow({ data, idx, speed, paused, onDone, voice, calm, pinE }) {
  const order = useMemo(() => {   // 켤 때마다 새로 섞는다(같은 날 같은 차례일 필요 없음)
    const a = data.entries.map((_, j) => j);
    for (let j = a.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [a[j], a[r]] = [a[r], a[j]]; }
    return a;
  }, [data]);
  const e = data.entries[order[idx % order.length]];
  return <GyOne key={idx} e={pinE || e} speed={speed} paused={paused} onDone={onDone} voice={voice} calm={calm} pinned={!!pinE} />;
}

/* ───────── 모드 3 · 원 + 격언: 소개 → 원이 자라고 → 왜 이 격언인지 → 원 둘레에 그 이야기가 그려지고 → 표제 · 고사 · 아이에게 ───────── */
function whyText(pk, last) {
  if (pk.pinned) return "선생님이 오늘 띄운 격언이에요. 이 원 위에 그 이야기를 그려 볼게요.";
  const ev = pk.entry.event || {};
  if (ev.nth === 1 || (ev.nthIn && ev.nthIn.includes(1) && last.nth === 1)) return "처음 온 달에 주는 옛말이에요.";
  if (ev.sigCross) return `지금까지 푼 문항이 ${fmtN(ev.sigCross * 100)}을 넘은 달에 주는 옛말이에요.`;
  if (ev.nthIn) return `${last.nth}번째 달을 맞은 아이에게 주는 옛말이에요.`;
  return "이 결의 아이에게 맞는 옛말 1,009개 가운데 하나를 골랐어요. 같은 아이에게 2년 안에 같은 말은 다시 주지 않아요.";
}

function CardShow({ data, idx, speed, paused, onDone, calm, pinE }) {
  const s = demoAt(idx), n = s.months.length, last = s.months[n - 1];
  const pk = useMemo(() => (pinE ? { entry: pinE, pinned: true } : pickMonths(s.name, s.months, data.entries)[n - 1]), [s, n, data, pinE]);
  const e = pk.entry;
  const code = useMemo(() => ({ months: s.months, cum: last.cum, R: last.R, name: s.name, label: last.label, nth: last.nth, seal: SEAL }), [s, last]);
  const layers = useMemo(() => sceneLayers(e, code), [e, code]);
  const paint = Math.round(6800 / speed), step = Math.round(Math.min(1800, Math.max(900, 16000 / n)) / speed);
  const durs = useMemo(() => [Math.round(5000 / speed), ...Array(n).fill(step), Math.round(7500 / speed), paint, Math.round(13000 / speed)], [n, step, speed, paint]);
  const i = useSteps(durs, paused, onDone);
  const k = i === 0 ? 1 : Math.min(n, i);
  const phase = i === 0 ? "intro" : i <= n ? "month" : i === n + 1 ? "why" : i === n + 2 ? "paint" : "hold";
  const growing = phase !== "paint" && phase !== "hold";
  const zoom = Math.min(3.2, 150 / (ringRadius(last.cum) + 10));
  const dom = dominantType(last.S) || "none";
  return (
    <div className={"mv-fade mv-card" + (calm && idx % 2 ? " flip" : "")}>
      <div className="mv-cpic">
        {/* 자라는 동안은 원을 크게 당겨 보고, 그림을 칠할 때 물러나며 둘레가 드러난다 */}
        <div className="mv-zoom" style={{ transform: growing ? `scale(${zoom})` : "none" }}>
          {growing
            ? <RingGrow months={s.months} upto={k} name={s.name} label={last.label} entryId={e.id} view={160} wash={layers.wash} />
            : <Painted layers={layers} offset={0} span={paint} ringInstant />}
        </div>
      </div>
      <div className="mv-ctext">
        {phase === "intro" && <RingIntro key="i" s={s} lead="이 아이의 원 위에, 마지막 달에 어울리는 옛말을 골라 그려 볼게요." />}
        {phase === "month" && <RingMonth key={"m" + k} m={s.months[k - 1]} brief />}
        {phase === "why" && (
          <div className="mv-say" key="w">
            <p className="mv-say-sub">마지막 달 · {last.label}</p>
            <p className="mv-say-row"><TypeChip k={dom} big /><span>{TY_DESC[dom]}</span></p>
            <p className="mv-say-arrow">{pk.pinned ? "오늘의 격언" : "그래서 고른 옛말"}</p>
            <p className="mv-say-big han">{e.label} <small>{e.label_eum}</small></p>
            <p className="mv-say-p">{whyText(pk, last)}</p>
          </div>
        )}
        {phase === "paint" && (
          <div className="mv-say" key="p">
            <p className="mv-say-big han">{e.label} <small>{e.label_eum}</small></p>
            <p className="mv-say-p">이 옛말에 담긴 이야기를 원 둘레에 그려요.</p>
          </div>
        )}
        {phase === "hold" && (
          <div className="mv-say" key="h">
            <p className="mv-say-sub">{s.name} · {last.label} · {last.nth}번째 달의 격언</p>
            <div className="mv-btitle"><b>{e.label}</b><span>{e.label_eum}</span><TypeChip k={e.primary} /></div>
            <p className="mv-bsrc">{e.src}</p>
            <p className="mv-bstory">{e.story}</p>
            <p className="mv-bkid">{e.kid}</p>
          </div>
        )}
      </div>
      <RingLegend />
    </div>
  );
}

/* ───────── 시계 ───────── */
/** 위쪽 시계(다른 모드 위에 겹침) — 12시간제 */
export function TopClock() {
  const t = fmt12(useNow());
  return <div className="mv-topclock"><span>{t.ampm}</span><b>{t.h}:{t.mm}</b></div>;
}

/* ───────── 모드 4 · 5 시계(정적 · 동적): 아주 큰 시계, 둘레 여백에 격언 그림 · 표제 · 뜻 (ClockScene.jsx) ───────── */
function makeClockShow(dyn) {
  return function ClockShow(props) { return <ClockShowIn {...props} dyn={dyn} />; };
}
function ClockShowIn({ data, idx, speed, paused, onDone, dyn, pinE }) {
  const order = useMemo(() => {
    const a = data.entries.map((_, j) => j);
    for (let j = a.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [a[j], a[r]] = [a[r], a[j]]; }
    return a;
  }, [data]);
  const e = data.entries[order[idx % order.length]];
  return <ClockStage e={pinE || e} idx={idx} speed={speed} paused={paused} onDone={onDone} dyn={dyn} />;
}

// persistent: 항목이 바뀌어도 화면 전체를 다시 그리지 않는다(시계가 깜박이지 않게) · clock: 이 모드엔 이미 시계가 있어 위쪽 시계를 겹치지 않음
export const MODES = [
  { key: "1", label: "원", desc: "데모 원 60가지 — 한 달씩 어떻게 그려지는지 설명하며 자라요", Show: RingShow },
  { key: "2", label: "격언", desc: "격언 영상 → 그림 · 격언 도우미 내용", Show: GyShow },
  { key: "3", label: "원 + 격언", desc: "원이 자라고, 왜 이 격언인지 → 그 이야기가 원 둘레에 그려져요", Show: CardShow },
  { key: "4", label: "시계 · 정적", desc: "가운데 고정된 큰 시계 둘레 여백에 격언 그림 · 표제 · 뜻", Show: makeClockShow(false), persistent: true, clock: true },
  { key: "5", label: "시계 · 동적", desc: "큰 시계가 자리를 옮기며 천천히 떠다니고, 둘레에 격언 그림 · 표제 · 뜻", Show: makeClockShow(true), persistent: true, clock: true },
];

/** 고정한 격언(격언 도우미에서 띄운 것) — 영상 → 정보판을 끝없이 */
export function PinShow({ e, idx, speed, paused, onDone, voice, calm }) {
  return <GyOne key={e.id + "#" + idx} e={e} speed={speed} paused={paused} onDone={onDone} pinned voice={voice} calm={calm} />;
}

