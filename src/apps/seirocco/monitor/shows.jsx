// 시록고 · 강의실 모니터 — 재생 모드
// 모드는 MODES 표에 한 줄씩. 모드를 더하려면 { key, label, desc, Show } 한 줄과 Show 컴포넌트 하나를 더하면 된다.
//   Show({ data, idx, speed, paused, onDone, voice }) — 항목 하나(학생 한 명 · 격언 하나)를 끝까지 보여 주고 onDone. 화면은 idx를 늘려 다음으로 넘긴다.
//   (data = 격언 데이터, idx = 이 모드에서 몇 번째 차례인지 — 0부터 끝없이 는다)
import { useEffect, useMemo, useRef, useState } from "react";
import { sceneLayers, ringRadius } from "../gyeokeon/gyScene";
import { pickMonths } from "../gyeokeon/gyPick";
import { DEMO_CIRCLES } from "./demoCircles";
import { gyTimeline, boardMs, growStepMs } from "./gyVideo";
import { useSteps, Painted, RingGrow, MonthLine, Stamp, RingLegend, Board, TypeChip } from "./parts";
import { fmt12, useNow } from "./clock";
import { withVoice, voiceRate } from "./gyVoice";
import { pickClips, signedUrls } from "./voiceStore";

const demoAt = (idx) => DEMO_CIRCLES[((idx % DEMO_CIRCLES.length) + DEMO_CIRCLES.length) % DEMO_CIRCLES.length];

/* ───────── 모드 1 · 원: 데모 원이 첫 달부터 한 겹씩 자란다 ───────── */
function RingShow({ idx, speed, paused, onDone }) {
  const s = demoAt(idx), n = s.months.length, last = s.months[n - 1];
  const durs = useMemo(() => [...Array(n).fill(growStepMs(n, speed)), Math.round(5200 / speed)], [n, speed]);
  const i = useSteps(durs, paused, onDone);
  const k = Math.min(n, i + 1), m = s.months[k - 1];
  return (
    <div className="mv-fade mv-ringshow">
      <div className="mv-rside">
        <Stamp name={s.name} />
        <p className="mv-dim">{s.grade} · 데모</p>
      </div>
      <div className="mv-rbig">
        <RingGrow months={s.months} upto={k} name={s.name} label={last.label} />
      </div>
      <div className="mv-rside right">
        <MonthLine m={m} />
        <p className={"mv-kind" + (i >= n ? " on" : "")}>{s.kindLabel}</p>
        <p className="mv-dim">{n}달 · 쌓은 문항 약 {m.cum.toLocaleString("en-US")}</p>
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

export function GyVideo({ e, speed, paused, onDone, voice }) {
  const rows = useMemo(() => (voice?.on ? pickClips(voice.idx, e.id) : {}), [voice?.on, voice?.idx, e.id]);
  const tl = useMemo(() => videoTimeline(e, speed, rows), [e, speed, rows]);
  const durs = useMemo(() => tl.segs.map((s) => s.dur), [tl]);
  const i = useSteps(durs, paused, onDone);
  const seg = tl.segs[Math.min(i, tl.segs.length - 1)];
  const layers = useMemo(() => sceneLayers(e), [e]);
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
    <div className={"mv-fade mv-video k-" + seg.k}>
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
      <div className="mv-sub">
        {seg.k === "story" && <p key={seg.t0} className="mv-subline">{seg.text}</p>}
        {seg.k === "kid" && <p key="kid" className="mv-subline kid"><small>아이에게</small>{e.kid}</p>}
        {seg.k === "paint" && <p key="pt" className="mv-subline mv-dim">{e.label_eum} · {e.src}</p>}
      </div>
    </div>
  );
}

/** 격언 하나: 영상 → 정보판(그림 · 격언 도우미 내용) */
export function GyOne({ e, speed, paused, onDone, pinned, voice }) {
  const rows = useMemo(() => (voice?.on ? pickClips(voice.idx, e.id) : {}), [voice?.on, voice?.idx, e.id]);
  const durs = useMemo(() => [videoTimeline(e, speed, rows).total, boardMs(e, speed)], [e, speed, rows]);
  const i = useSteps(durs, paused, onDone);
  return i === 0
    ? <GyVideo key="v" e={e} speed={speed} paused={paused} onDone={() => {}} voice={voice} />
    : <div key="b" className="mv-fade"><Board e={e} pinned={pinned} /></div>;
}

/* ───────── 모드 2 · 격언: 격언 1,009개를 섞은 차례로 ───────── */
function GyShow({ data, idx, speed, paused, onDone, voice }) {
  const order = useMemo(() => {   // 켤 때마다 새로 섞는다(같은 날 같은 차례일 필요 없음)
    const a = data.entries.map((_, j) => j);
    for (let j = a.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [a[j], a[r]] = [a[r], a[j]]; }
    return a;
  }, [data]);
  const e = data.entries[order[idx % order.length]];
  return <GyOne key={idx} e={e} speed={speed} paused={paused} onDone={onDone} voice={voice} />;
}

/* ───────── 모드 3 · 원 + 격언: 원이 자라고 → 그달 격언 그림이 원 둘레에 그려진다 ───────── */
function CardShow({ data, idx, speed, paused, onDone }) {
  const s = demoAt(idx), n = s.months.length, last = s.months[n - 1];
  const pick = useMemo(() => pickMonths(s.name, s.months, data.entries)[n - 1], [s, n, data]);
  const e = pick.entry;
  const code = useMemo(() => ({ months: s.months, cum: last.cum, R: last.R, name: s.name, label: last.label, nth: last.nth }), [s, last]);
  const layers = useMemo(() => sceneLayers(e, code), [e, code]);
  const paint = Math.round(6400 / speed);
  const durs = useMemo(() => [...Array(n).fill(growStepMs(n, speed)), paint, Math.round(11000 / speed)], [n, speed, paint]);
  const i = useSteps(durs, paused, onDone);
  const growing = i < n, k = Math.min(n, i + 1), m = s.months[k - 1];
  const zoom = Math.min(3.2, 150 / (ringRadius(last.cum) + 10));
  return (
    <div className="mv-fade mv-card">
      <div className="mv-cpic">
        {/* 자라는 동안은 원을 크게 당겨 보고, 그림을 칠할 때 물러나며 둘레가 드러난다 */}
        <div className="mv-zoom" style={{ transform: growing ? `scale(${zoom})` : "none" }}>
          {growing
            ? <RingGrow months={s.months} upto={k} name={s.name} label={last.label} entryId={e.id} view={160} wash={layers.wash} />
            : <Painted layers={layers} offset={0} span={paint} ringInstant />}
        </div>
      </div>
      <div className="mv-ctext">
        <div className="mv-chead"><Stamp name={s.name} /><div><p className="mv-dim">{s.grade} · 데모 원</p><p className="mv-kind on">{s.kindLabel}</p></div></div>
        {growing ? (
          <>
            <MonthLine m={m} />
            <p className="mv-dim">쌓은 문항 약 {m.cum.toLocaleString("en-US")}</p>
          </>
        ) : (
          <div className={"mv-cgy" + (i > n ? " on" : "")}>
            <p className="mv-dim">{last.label} · {last.nth}번째 달의 격언</p>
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
/** 큰 시계(12시간제) — 오전/오후 · 시:분 · 날짜. 콜론은 초마다 살짝 깜박 */
export function BigClock() {
  const now = useNow(), t = fmt12(now);
  return (
    <div className="mv-bigclock">
      <p className="mv-ampm">{t.ampm}</p>
      <p className="mv-hm">{t.h}<span className={"mv-colon" + (now.getSeconds() % 2 ? " dim" : "")}>:</span>{t.mm}</p>
      <p className="mv-date">{t.date}</p>
    </div>
  );
}

/** 위쪽 시계(다른 모드 위에 겹침) */
export function TopClock() {
  const t = fmt12(useNow());
  return <div className="mv-topclock"><span>{t.ampm}</span><b>{t.h}:{t.mm}</b></div>;
}

/** 시계 옆 격언 하나: 그림이 칠해지고 → 표제 · 음 · 뜻(고사 설명 없이) */
function ClockGy({ e, speed, paused, onDone }) {
  const layers = useMemo(() => sceneLayers(e), [e]);
  const paint = Math.round(6000 / speed);
  const hold = Math.round(Math.min(16000, Math.max(9000, 5000 + [...String(e.meaning || "")].length * 80)) / speed);
  const durs = useMemo(() => [paint, hold], [paint, hold]);
  const i = useSteps(durs, paused, onDone);
  return (
    <div className="mv-fade mv-clockgy">
      <div className="mv-kpic"><Painted layers={layers} offset={0} span={paint} /></div>
      <div className={"mv-ktext" + (i >= 1 ? " on" : "")}>
        <div className="mv-btitle"><b>{e.label}</b></div>
        <p className="mv-keum">{e.label_eum}</p>
        <p className="mv-kmean">{e.meaning}</p>
      </div>
    </div>
  );
}

/* ───────── 모드 4 · 시계: 큰 시계 가운데, 둘레로 격언 그림 · 표제 · 뜻 ───────── */
function ClockShow({ data, idx, speed, paused, onDone }) {
  const order = useMemo(() => {
    const a = data.entries.map((_, j) => j);
    for (let j = a.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [a[j], a[r]] = [a[r], a[j]]; }
    return a;
  }, [data]);
  const e = data.entries[order[idx % order.length]];
  return (
    <div className="mv-clockshow">
      <BigClock />
      <ClockGy key={idx} e={e} speed={speed} paused={paused} onDone={onDone} />
    </div>
  );
}

// persistent: 항목이 바뀌어도 화면 전체를 다시 그리지 않는다(시계가 깜박이지 않게) · clock: 이 모드엔 이미 시계가 있어 위쪽 시계를 겹치지 않음
export const MODES = [
  { key: "1", label: "원", desc: "데모 원 60가지가 한 겹씩 자라요", Show: RingShow },
  { key: "2", label: "격언", desc: "격언 영상 → 그림 · 격언 도우미 내용", Show: GyShow },
  { key: "3", label: "원 + 격언", desc: "원이 자라고, 그달 격언 그림이 둘레에 그려져요", Show: CardShow },
  { key: "4", label: "시계", desc: "큰 시계 둘레로 격언 그림 · 표제 · 뜻", Show: ClockShow, persistent: true, clock: true },
];

/** 고정한 격언(격언 도우미에서 띄운 것) — 영상 → 정보판을 끝없이 */
export function PinShow({ e, idx, speed, paused, onDone, voice }) {
  return <GyOne key={e.id + "#" + idx} e={e} speed={speed} paused={paused} onDone={onDone} pinned voice={voice} />;
}

