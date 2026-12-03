// 시록고 · 강의실 모니터 — 녹음 모드 (#/mon/rec · #/mon/rec/<격언 번호>)
// 격언마다 컷(표제 → 고사 자막 한 줄씩 → 원문 음 → 뜻 → 아이에게)을 한 줄씩 띄우고 녹음한다.
//   ● 녹음 → ■ 끝 → 「다시」(그 컷을 새로 녹음) 또는 「이어서」(그 컷을 저장하고 다음 컷 — 저장되면 그 컷은 완료)
//   ◀ 이전: 같은 격언 안에서도, 지나간 격언으로도 돌아가 다시 녹음할 수 있다.
//   마지막 컷까지 「이어서」를 누르면 그 격언은 녹음 완료 → 격언 녹음 창고(#/gyvoice)에 모인다.
// 읽을 글은 읽기용 글(「계발(啓發)」 → 「계발」 한 번만, 책 괄호 빼기). 한자가 남은 줄은 노란 표시.
// 마이크는 목소리 학습에 맞게 잡음 제거 · 자동 음량을 끈 날소리로 받는다. 키보드: 스페이스 녹음/끝 · 엔터 이어서 · R 다시 · ← 이전.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { drawScene } from "../gyeokeon/gyScene";
import { voiceCuts, hanjaLeft } from "./gyVoice";
import { loadVoiceIndex, loadEntryStatus, saveClip, markEntry, signedUrls, audioDurMs } from "./voiceStore";

const pickMime = () => {
  const cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const m of cands) { try { if (window.MediaRecorder?.isTypeSupported?.(m)) return m; } catch { /* 무시 */ } }
  return "";
};
const CUT_LABEL = (c) => (c.key === "title" ? "표제" : c.key === "eum" ? "원문 음" : c.key === "mean" ? "뜻" : c.key === "kid" ? "아이에게" : `고사 ${c.i + 1}`);

export default function RecordShow({ data, startId, onExit }) {
  const entries = data.entries;
  const [vidx, setVidx] = useState(null);
  const [status, setStatus] = useState(null);
  const [ei, setEi] = useState(null);
  const [ci, setCi] = useState(0);
  const [mode, setMode] = useState("idle");        // idle · rec · take · saving
  const [take, setTake] = useState(null);           // { blob, url, durMs }
  const [err, setErr] = useState("");
  const [mic, setMic] = useState(null);             // MediaStream
  const [micErr, setMicErr] = useState("");
  const [sec, setSec] = useState(0);
  const recRef = useRef(null), chunks = useRef([]), t0 = useRef(0), meter = useRef(null), player = useRef(null);

  // 처음: 목소리 색인 · 녹음 상태 → 시작 격언(고른 것, 없으면 아직 안 끝난 첫 격언)
  useEffect(() => {
    let alive = true;
    Promise.all([loadVoiceIndex(), loadEntryStatus()]).then(([v, s]) => {
      if (!alive) return;
      setVidx(v); setStatus(s);
      let at = startId ? entries.findIndex((e) => e.id === startId) : -1;
      if (at < 0) at = entries.findIndex((e) => s.get(e.id)?.status !== "done");
      setEi(Math.max(0, at)); setCi(0);
    });
    return () => { alive = false; };
  }, [entries, startId]);

  // 마이크(날소리)
  useEffect(() => {
    let stream = null, alive = true;
    navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } })
      .then((s) => { if (alive) { stream = s; setMic(s); } else s.getTracks().forEach((t) => t.stop()); })
      .catch((e) => setMicErr(e?.name === "NotAllowedError" ? "마이크를 허용해 주세요(주소창 왼쪽 자물쇠 → 마이크 허용)." : "마이크를 찾지 못했어요."));
    return () => { alive = false; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  // 소리 크기 막대
  useEffect(() => {
    if (!mic) return undefined;
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC(), an = ac.createAnalyser();
    an.fftSize = 1024;
    ac.createMediaStreamSource(mic).connect(an);
    const buf = new Float32Array(an.fftSize);
    let raf;
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      let s = 0; for (const v of buf) s += v * v;
      const db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-9);
      if (meter.current) { const w = Math.max(0, Math.min(100, (db + 60) * 1.9)); meter.current.style.width = w + "%"; meter.current.dataset.hot = db > -6 ? "1" : "0"; }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); try { ac.close(); } catch { /* 무시 */ } };
  }, [mic]);

  // 녹음 시간
  useEffect(() => {
    if (mode !== "rec") return undefined;
    const id = setInterval(() => setSec(Math.floor((performance.now() - t0.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [mode]);

  const e = ei != null ? entries[ei] : null;
  const cuts = useMemo(() => (e ? voiceCuts(e) : []), [e]);
  const cut = cuts[ci];
  const saved = e && cut ? vidx?.get(e.id)?.[cut.key]?.rec || null : null;
  const pic = useMemo(() => (e ? drawScene(e) : ""), [e]);
  const doneCount = useMemo(() => (status ? [...status.values()].filter((r) => r.status === "done").length : 0), [status]);

  const clearTake = () => { if (take?.url) URL.revokeObjectURL(take.url); setTake(null); };
  const stopPlayer = () => { try { player.current?.pause(); } catch { /* 무시 */ } };

  const start = useCallback(() => {
    if (!mic) return;
    stopPlayer(); clearTake(); setErr("");
    const mime = pickMime();
    const r = new MediaRecorder(mic, mime ? { mimeType: mime, audioBitsPerSecond: 128000 } : undefined);
    chunks.current = [];
    r.ondataavailable = (ev) => { if (ev.data.size) chunks.current.push(ev.data); };
    r.onstop = async () => {
      const blob = new Blob(chunks.current, { type: r.mimeType || mime || "audio/webm" });
      let durMs = Math.round(performance.now() - t0.current);
      try { durMs = await audioDurMs(blob); } catch { /* 재생 시간으로 */ }
      setTake({ blob, url: URL.createObjectURL(blob), durMs });
      setMode("take");
    };
    recRef.current = r;
    t0.current = performance.now(); setSec(0);
    r.start();
    setMode("rec");
  }, [mic, take]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = useCallback(() => { if (recRef.current?.state === "recording") recRef.current.stop(); }, []);

  const goto = (nei, nci) => { stopPlayer(); clearTake(); setMode("idle"); setErr(""); setEi(nei); setCi(nci); };

  const advance = useCallback(async () => {
    if (!e || !cut || mode === "rec" || mode === "saving") return;
    if (!take && !saved) { setErr("이 컷을 먼저 녹음해 주세요."); return; }
    setMode("saving"); setErr("");
    try {
      let v = vidx;
      if (take) {
        const row = await saveClip({ entryId: e.id, key: cut.key, blob: take.blob, text: cut.text, durMs: take.durMs, source: "rec" });
        v = new Map(vidx); const m = { ...(v.get(e.id) || {}) }; m[cut.key] = { ...(m[cut.key] || {}), rec: row }; v.set(e.id, m); setVidx(v);
        await markEntry(e.id, "partial");
      }
      if (ci + 1 < cuts.length) { goto(ei, ci + 1); return; }
      // 마지막 컷: 모든 컷이 녹음돼 있으면 완료
      const m = v.get(e.id) || {};
      if (cuts.every((c) => m[c.key]?.rec)) {
        await markEntry(e.id, "done");
        const s = new Map(status); s.set(e.id, { entry_id: e.id, status: "done", done_at: new Date().toISOString() }); setStatus(s);
      }
      goto(Math.min(entries.length - 1, ei + 1), 0);
    } catch (x) { setErr(x.message || String(x)); setMode(take ? "take" : "idle"); }
  }, [e, cut, mode, take, saved, vidx, status, ci, cuts, ei, entries.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const back = useCallback(() => {
    if (mode === "rec" || mode === "saving" || ei == null) return;
    if (take && !window.confirm("저장하지 않은 녹음이 있어요. 버리고 앞으로 갈까요?")) return;
    if (ci > 0) goto(ei, ci - 1);
    else if (ei > 0) goto(ei - 1, voiceCuts(entries[ei - 1]).length - 1);
  }, [mode, ei, ci, take, entries]); // eslint-disable-line react-hooks/exhaustive-deps

  const skipEntry = () => {
    if (take && !window.confirm("저장하지 않은 녹음이 있어요. 버리고 넘어갈까요?")) return;
    let n = ei + 1;
    while (n < entries.length && status?.get(entries[n].id)?.status === "done") n++;
    goto(Math.min(entries.length - 1, n), 0);
  };

  const playSaved = async () => {
    if (!saved) return;
    try { const u = await signedUrls([saved.path]); const a = player.current || (player.current = new Audio()); a.src = u[saved.path]; a.play(); } catch (x) { setErr(x.message); }
  };
  const playTake = () => { if (!take) return; const a = player.current || (player.current = new Audio()); a.src = take.url; a.play(); };

  // 키보드
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.target?.tagName === "INPUT" || ev.target?.tagName === "TEXTAREA") return;
      if (ev.code === "Space") { ev.preventDefault(); if (mode === "rec") stop(); else if (mode !== "saving") start(); }
      else if (ev.key === "Enter") { ev.preventDefault(); advance(); }
      else if (ev.key === "r" || ev.key === "R" || ev.key === "ㄱ") { if (mode === "take" || (mode === "idle" && saved)) start(); }
      else if (ev.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, start, stop, advance, back, saved]);

  useEffect(() => () => { stopPlayer(); if (recRef.current?.state === "recording") recRef.current.stop(); }, []);

  if (!vidx || ei == null || !e) return <div className="mv-msg"><p className="mv-dim">녹음 기록을 불러오는 중…</p></div>;
  const left = hanjaLeft(cut.text);
  const m = vidx.get(e.id) || {};

  return (
    <div className="mv-rec">
      <div className="mv-rpic">
        <div className="mv-svg" dangerouslySetInnerHTML={{ __html: pic }} />
        <p className="mv-rcutk">{CUT_LABEL(cut)}</p>
      </div>
      <div className="mv-rpanel">
        <div className="mv-rhead">
          <span className="mv-recdot" data-on={mode === "rec" ? "1" : "0"} />
          <b>녹음 모드</b>
          <span className="mv-dim">완료 {doneCount.toLocaleString("en-US")} / {entries.length.toLocaleString("en-US")}</span>
          <span className="mv-sp" />
          <button className="mv-btn2" onClick={() => { location.hash = "#/gyvoice"; }}>녹음 창고</button>
          <button className="mv-btn2" onClick={() => onExit?.()}>녹음 끝내기</button>
        </div>
        <div className="mv-btitle"><b>{e.label}</b><span>{e.label_eum}</span>
          {status?.get(e.id)?.status === "done" && <span className="mv-pinmark">녹음 완료</span>}
          <span className="mv-dim" style={{ fontSize: "2vh" }}>{ei + 1}번째 격언</span>
        </div>
        <div className="mv-rcuts">
          {cuts.map((c, j) => (
            <button key={c.key} className={"mv-rcut" + (j === ci ? " cur" : "") + (m[c.key]?.rec ? " ok" : "")} onClick={() => { if (mode !== "rec" && mode !== "saving" && (!take || window.confirm("저장하지 않은 녹음을 버릴까요?"))) goto(ei, j); }}>
              {CUT_LABEL(c)}
            </button>
          ))}
        </div>
        <p className="mv-rlbl">읽을 글</p>
        <p className="mv-rtext">{cut.text}</p>
        {cut.shown && cut.shown !== cut.text && <p className="mv-rshown">화면 글: {cut.shown}</p>}
        {left.length > 0 && <p className="mv-rwarn">한자가 남아 있어요({left.join(" ")}) — 뜻을 풀어 자연스럽게 읽어 주세요.</p>}
        <div className="mv-rmeter"><i ref={meter} /></div>
        {micErr && <p className="mv-rwarn">{micErr}</p>}
        <div className="mv-racts">
          {mode === "rec"
            ? <button className="mv-big rec" onClick={stop}>■ 끝 <small>{sec}초</small></button>
            : <button className="mv-big" disabled={!mic || mode === "saving"} onClick={start}>{take || saved ? "● 다시 녹음" : "● 녹음"}</button>}
          <button className="mv-big go" disabled={mode === "rec" || mode === "saving" || (!take && !saved)} onClick={advance}>
            {mode === "saving" ? "저장 중…" : take ? "이어서 ▶ (저장)" : "이어서 ▶"}
          </button>
        </div>
        <div className="mv-racts small">
          <button className="mv-btn2" disabled={mode === "rec" || (ei === 0 && ci === 0)} onClick={back}>◀ 이전 컷</button>
          {take && <button className="mv-btn2" onClick={playTake}>▶ 방금 녹음 듣기 ({(take.durMs / 1000).toFixed(1)}초)</button>}
          {!take && saved && <button className="mv-btn2" onClick={playSaved}>▶ 저장된 녹음 듣기 ({(saved.dur_ms / 1000).toFixed(1)}초)</button>}
          <span className="mv-sp" />
          <button className="mv-btn2" disabled={mode === "rec"} onClick={skipEntry}>이 격언 건너뛰기 ▶▶</button>
        </div>
        {err && <p className="mv-rwarn">{err}</p>}
        <p className="mv-dim mv-rkeys">스페이스 녹음 · 끝 / 엔터 이어서 / R 다시 / ← 이전 컷 · 조용한 곳에서, 같은 마이크로, 아이들에게 또박또박 말하는 빠르기로</p>
      </div>
    </div>
  );
}
