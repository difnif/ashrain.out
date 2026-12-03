// 시록고 — 강의실 모니터 (#/mon)
// 켜면 바로 재생되고 끝없이 돈다. 시록고 틀(머리 · 탭) 없이 화면 전체를 쓴다. 화면 꺼짐 방지 · 전체 화면.
//   모드 1 원: 데모 원 60가지가 첫 달부터 한 겹씩 자란다(demoCircles.js — 실제 학생 기록이 아님)
//   모드 2 격언: 격언 영상(표제 → 붓 그림 → 고사 자막 → 원문 · 뜻 → 아이에게) → 정보판(그림 · 격언 도우미 내용)
//   모드 3 원 + 격언: 원이 자라고 → 그 아이 그달의 격언 그림이 원 둘레에 그려진다
//   모드 4 시계: 큰 시계(12시간제) 둘레로 격언 그림 · 표제 · 뜻(고사 설명 없이)
//   서막: 켤 때마다 맨 처음 『중용』 23장 움직이는 그림(약 5분 · opening.jsx · jyFilm.js). 「서막 건너뛰기」 · 「중용 23장」(다시 보기).
//   격언 고정(격언 도우미 「모니터에 띄우기」): 지금 모드 그대로 그 격언으로 — 2 격언 영상 · 3 원+격언의 격언 · 4/5 시계 둘레 그림 · 1 원 끝에 「오늘의 격언」.
//   모드 5 시계 · 동적: 숫자 자리가 격언마다 옮겨 가고 숫자 · 원 · 사람이 천천히 떠다님(모드 4는 가운데 고정)
//   「위쪽 시계」: 위쪽에 시계를 작게 두고 「느긋한 재생」 — 박자를 0.6배로 늦추고, 발표하듯 그림과 설명을 옮겨 가며 보여 준다
//   (격언 영상은 그림이 비켜 서고 고사가 한 줄씩 쌓임, 원 · 원+격언은 격언마다 좌우를 바꾸고 그림이 떠다님). 시계는 언제나 12시간제(오전 · 오후).
//   모드를 더하려면 shows.jsx의 MODES에 한 줄.
// 목소리: 격언 영상(모드 2 · 고정한 격언)은 녹음(없으면 AI 목소리)이 있는 컷을 소리 내어 읽는다 — 「소리」 단추로 켜고 끔.
//   브라우저는 화면을 한 번 누르기 전엔 소리를 막으므로, 막히면 「화면을 한 번 눌러 주세요」가 뜬다.
// 녹음 모드: #/mon/rec(아직 안 끝난 첫 격언부터) · #/mon/rec/<격언 번호> — record.jsx. 녹음이 끝난 격언은 격언 녹음 창고(#/gyvoice).
// 격언 도우미에서 「모니터에 띄우기」를 누르면 그 격언이 고정되어 영상 → 정보판을 끝없이 돈다(link.js). 모드 단추나 「고정 풀기」로 돌아온다.
// 조작 막대는 화면을 누르거나 마우스를 움직이면 잠깐 뜨고 스스로 숨는다. 고른 모드 · 빠르기 · 고정은 이 기기에 기억한다.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadGyeokeon } from "../gyeokeon/data";
import { MODES, TopClock } from "./shows";
import JYOpening from "./opening";
import { openLink, loadPin, savePin } from "./link";
import { MON_CSS } from "./css";
import { loadVoiceIndex } from "./voiceStore";
import RecordShow from "./record";

const LS = { mode: "seirocco.mon.mode", speed: "seirocco.mon.speed", clock: "seirocco.mon.topclock", voice: "seirocco.mon.voice" };
const recOf = () => { const m = location.hash.match(/^#\/mon\/rec(?:\/([A-Za-z0-9]+))?/); return m ? { id: m[1] || null } : null; };
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* 사생활 모드 */ } };
const SPEEDS = [[0.75, "느리게"], [1, "보통"], [1.25, "빠르게"]];
const IDLE_MS = 3600;

export default function Monitor() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState(() => (MODES.some((m) => m.key === lsGet(LS.mode, "3")) ? lsGet(LS.mode, "3") : "3"));
  const [speed, setSpeed] = useState(() => Number(lsGet(LS.speed, "1")) || 1);
  const [pin, setPin] = useState(loadPin);
  const [paused, setPaused] = useState(false);
  const [topClock, setTopClock] = useState(() => lsGet(LS.clock, "0") === "1");
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * 60));   // 켤 때마다 다른 자리에서 시작
  const [bar, setBar] = useState(true);
  const [isFs, setIsFs] = useState(false);
  const [peer, setPeer] = useState("local");
  const [rec, setRec] = useState(recOf);
  const [opening, setOpening] = useState(() => (recOf() ? 0 : 1));   // 켤 때마다 맨 처음 『중용』 23장(서막) — 숫자를 바꾸면 다시 처음부터
  const [voiceOn, setVoiceOn] = useState(() => lsGet(LS.voice, "1") === "1");
  const [vidx, setVidx] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const idle = useRef(null);

  const load = useCallback(() => { setErr(""); loadGyeokeon().then(setData).catch(() => setErr("격언을 불러오지 못했어요. 「다시」를 눌러 주세요.")); }, []);
  useEffect(load, [load]);

  // 격언 도우미(리모컨)와 잇기
  useEffect(() => {
    const link = openLink({
      role: "monitor",
      onPeers: (_, st) => setPeer(st),
      onMsg: (msg) => {
        if (msg.t === "pin" && msg.id) { const p = { id: String(msg.id), at: Date.now() }; savePin(p); setPin(p); setIdx(0); }
        else if (msg.t === "unpin") { savePin(null); setPin(null); }
        else if (msg.t === "mode" && MODES.some((m) => m.key === msg.mode)) { setMode(msg.mode); lsSet(LS.mode, msg.mode); setIdx((x) => x + 1); }
        else if (msg.t === "clock") setTopClock((v) => { const nv = msg.on === "toggle" ? !v : !!msg.on; lsSet(LS.clock, nv ? "1" : "0"); return nv; });
      },
    });
    return () => link.close();
  }, []);

  // 녹음 모드(주소로 들어오고 나감) · 목소리 색인(녹음 모드에서 나올 때 다시 읽음)
  useEffect(() => {
    const on = () => setRec(recOf());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => { if (!rec) loadVoiceIndex().then(setVidx); }, [rec]);
  const voice = useMemo(() => ({ idx: vidx, on: voiceOn && !!vidx, onBlocked: () => setBlocked(true) }), [vidx, voiceOn]);

  // 화면 꺼짐 방지
  useEffect(() => {
    let lock = null;
    const req = async () => { try { if (document.visibilityState === "visible" && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch { /* 지원 안 함 */ } };
    req();
    const onVis = () => { if (document.visibilityState === "visible") req(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); try { lock?.release?.(); } catch { /* 무시 */ } };
  }, []);

  // 제목 · 전체 화면 상태
  useEffect(() => {
    const prev = document.title;
    document.title = "강의실 모니터 — 시록고";
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => { document.title = prev; document.removeEventListener("fullscreenchange", onFs); };
  }, []);

  // 조작 막대: 움직이면 뜨고 스스로 숨는다
  const wake = useCallback(() => {
    setBar(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setBar(false), IDLE_MS);
  }, []);
  useEffect(() => { wake(); return () => clearTimeout(idle.current); }, [wake]);

  const pinEntry = useMemo(() => (pin && data ? data.entries.find((e) => e.id === pin.id) || null : null), [pin, data]);
  const cur = MODES.find((m) => m.key === mode) || MODES[2];
  const next = useCallback(() => setIdx((x) => x + 1), []);
  // 모드를 바꿔도 고정한 격언은 그대로 — 고정은 「고정 풀기」로만 푼다(고정한 격언은 지금 모드 그대로 재생)
  const pickMode = (k) => { setMode(k); lsSet(LS.mode, k); setIdx((x) => x + 1); setPaused(false); };
  const unpin = () => { savePin(null); setPin(null); setIdx((x) => x + 1); };
  const fs = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* 지원 안 함 */ }
  };

  // 위쪽 시계를 켜면 「느긋한 재생」: 모든 박자를 늦추고(0.6배) 발표하듯 배치를 옮겨 가며 설명한다
  const calm = !rec && !opening && topClock && !cur.clock;
  const eff = calm ? speed * 0.6 : speed;
  let body;
  if (err) body = <div className="mv-msg"><p>{err}</p><button className="mv-btn" onClick={load}>다시</button></div>;
  else if (!data) body = <div className="mv-msg"><p className="mv-dim">격언을 불러오는 중…</p></div>;
  else if (rec) body = <RecordShow key={"rec" + (rec.id || "")} data={data} startId={rec.id} onExit={() => { if (/^#\/mon\/rec/.test(location.hash)) location.hash = "#/mon"; }} />;
  else if (opening) body = <JYOpening key={"jy" + opening} speed={speed} paused={paused} onDone={() => setOpening(0)} />;
  else { const Show = cur.Show; body = <Show key={mode + (cur.persistent ? "" : "#" + idx) + "#" + eff + "#" + (pinEntry ? pinEntry.id : "")} data={data} idx={idx} speed={eff} paused={paused} onDone={next} voice={voice} calm={calm} pinE={pinEntry} />; }
  const showTop = calm;
  const toggleTop = () => setTopClock((v) => { lsSet(LS.clock, v ? "0" : "1"); return !v; });

  return (
    <div className={"mv" + (paused ? " mv-paused" : "") + (bar ? "" : " mv-nocursor") + (showTop ? " mv-withclock mv-calm" : "")} onPointerMove={wake} onPointerDown={() => { wake(); if (blocked) setBlocked(false); }}>
      <style>{MON_CSS}</style>
      <div className="mv-stage">{body}</div>
      {showTop && <TopClock />}
      {pinEntry && !opening && <div className="mv-pinbar">고정 · {pinEntry.label} {pinEntry.label_eum}</div>}
      {blocked && voiceOn && !rec && <div className="mv-hint">소리를 들으려면 화면을 한 번 눌러 주세요</div>}
      <div className={"mv-bar" + (bar && !rec ? " on" : "")} onPointerDown={(ev) => ev.stopPropagation()}>
        <div className="mv-modes">
          {MODES.map((m) => (
            <button key={m.key} className={"mv-btn" + (!opening && mode === m.key ? " on" : "")} title={m.desc} onClick={() => { setOpening(0); pickMode(m.key); }}>
              <b>{m.key}</b> {m.label}
            </button>
          ))}
          {pinEntry && <button className="mv-btn on" onClick={unpin}>고정 풀기</button>}
        </div>
        <span className="mv-sp" />
        <button className="mv-btn" onClick={() => setPaused((p) => !p)}>{paused ? "▶ 재생" : "❚❚ 멈춤"}</button>
        {opening
          ? <button className="mv-btn on" onClick={() => { setPaused(false); setOpening(0); }}>서막 건너뛰기 ▶▶</button>
          : <button className="mv-btn" onClick={() => { setPaused(false); next(); }}>다음 ▶▶</button>}
        {!opening && <button className="mv-btn" onClick={() => { setPaused(false); setOpening((o) => o + 1 || 1); }}>중용 23장</button>}
        <span className="mv-seg">
          {SPEEDS.map(([v, l]) => <button key={v} className={"mv-btn" + (speed === v ? " on" : "")} onClick={() => { setSpeed(v); lsSet(LS.speed, v); }}>{l}</button>)}
        </span>
        <button className={"mv-btn" + (topClock ? " on" : "")} onClick={toggleTop}>위쪽 시계</button>
        <button className={"mv-btn" + (voiceOn ? " on" : "")} onClick={() => setVoiceOn((v) => { lsSet(LS.voice, v ? "0" : "1"); return !v; })}>{voiceOn ? "소리 켬" : "소리 끔"}</button>
        <button className="mv-btn" onClick={() => { setPaused(false); location.hash = "#/mon/rec"; }}>● 녹음 모드</button>
        <button className="mv-btn" onClick={fs}>{isFs ? "전체 화면 끄기" : "전체 화면"}</button>
        <span className={"mv-dot " + peer} title={peer === "on" ? "격언 도우미와 연결됨" : peer === "off" ? "연결 안 됨 — 혼자 계속 돌아요" : "연결하는 중"} />
        <button className="mv-btn" onClick={() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); location.hash = "#/gyeok"; }}>나가기</button>
      </div>
      {paused && <div className="mv-pausemark">멈춤</div>}
    </div>
  );
}
