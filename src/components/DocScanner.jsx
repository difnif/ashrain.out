// ※ 2026-12-24: 채점 요청 화면(pages/photo/AskGrade.jsx)에서는 쓰지 않는다 — 종이 인식이 부정확해 기본 카메라로 바꿈(Park). 다시 쓸 때를 위해 남겨 둠.
// ashrain.out — 앱 안 연속 스캐너 (vFlat 비슷하게, 2026-12-09)
// 카메라를 띄운 채 셔터만 연달아 — 찍을 때마다 종이 테두리를 찾아 반듯하게 펴고 바탕을 하얗게 · 그림자 걷기 · 손가락 · 스테이플러 자국 지우기
// (red 면 빨간 색연필도 — lib/docscan.js).
// 「자동」을 켜면 종이가 잡혀 잠깐 가만히 있을 때 저절로 찍고, 종이를 넘기면(움직임) 다음 장을 기다린다.
// 쓰는 곳: 선생님께 채점 요청(pages/photo/AskGrade.jsx). onShot(blob, { found }) · onClose()
// 카메라를 못 쓰면(권한 · 앱 안 브라우저) onClose({ error }) — 부르는 쪽이 기본 카메라 · 앨범으로 안내.
import { useEffect, useRef, useState } from "react";
import { smallGray, findPaper, scanCanvas, toBlob } from "../lib/docscan";

const CSS = `
.dsc { position:fixed; inset:0; z-index:9999; background:#000; display:flex; flex-direction:column; color:#fff; font-family:inherit; touch-action:none; }
.dsc-top { display:flex; align-items:center; gap:8px; padding:calc(env(safe-area-inset-top) + 8px) 12px 8px; }
.dsc-top .t { flex:1; font-weight:800; font-size:14px; }
.dsc-b { background:rgba(255,255,255,.14); color:#fff; border:1px solid rgba(255,255,255,.25); border-radius:999px; padding:7px 12px; font-size:13px; font-weight:800; font-family:inherit; cursor:pointer; }
.dsc-b.on { background:#22c55e; border-color:#22c55e; color:#04220f; }
.dsc-view { position:relative; flex:1; min-height:0; overflow:hidden; }
.dsc-view video, .dsc-view canvas { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; }
.dsc-flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; transition:opacity .25s; }
.dsc-flash.on { opacity:.7; transition:none; }
.dsc-hint { position:absolute; left:0; right:0; bottom:10px; text-align:center; font-size:12.5px; font-weight:700; text-shadow:0 1px 3px #000; }
.dsc-bot { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px calc(env(safe-area-inset-bottom) + 14px); }
.dsc-thumb { width:58px; height:76px; border-radius:8px; border:2px solid rgba(255,255,255,.6); background:#222 center/cover no-repeat; position:relative; }
.dsc-thumb b { position:absolute; right:-8px; top:-8px; min-width:22px; height:22px; border-radius:11px; background:#22c55e; color:#04220f; font-size:12px; display:flex; align-items:center; justify-content:center; padding:0 5px; }
.dsc-shut { width:74px; height:74px; border-radius:50%; border:5px solid #fff; background:rgba(255,255,255,.25); cursor:pointer; }
.dsc-shut:active { background:#fff; }
.dsc-shut:disabled { opacity:.4; }
.dsc-done { min-width:74px; padding:12px 14px; border-radius:14px; border:none; background:#fff; color:#111; font-weight:900; font-size:14px; font-family:inherit; cursor:pointer; }
`;

export default function DocScanner({ onShot, onClose, count = 0, max = 30, title = "연속 스캔", red = false }) {
  const vid = useRef(null), ov = useRef(null);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(true);
  const [torch, setTorch] = useState(null);           // null = 없음, false/true
  const [flash, setFlash] = useState(false);
  const [hint, setHint] = useState("카메라를 켜는 중…");
  const [last, setLast] = useState("");
  const [made, setMade] = useState(0);
  const st = useRef({ stream: null, quad: null, hist: [], prevG: null, armed: true, still: 0, busy: 0, live: true, autoOn: true });
  const total = count + made;
  const full = total >= max;
  const opt = useRef({});                              // 미리 보기 고리(처음 그린 함수)가 늘 새 값을 보게
  opt.current = { full, red, max };

  useEffect(() => { st.current.autoOn = auto; }, [auto]);
  useEffect(() => {
    const S = st.current;
    S.live = true;
    let timer = 0;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("이 브라우저에서는 앱 안 카메라를 쓸 수 없어요");
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
        if (!S.live) { stream.getTracks().forEach((t) => t.stop()); return; }
        S.stream = stream;
        const v = vid.current;
        v.srcObject = stream;
        await v.play().catch(() => {});
        const tr = stream.getVideoTracks()[0];
        try { const cap = tr.getCapabilities?.(); if (cap && cap.torch) setTorch(false); } catch { /* */ }
        try { await tr.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch { /* */ }
        setReady(true); setHint("종이를 화면에 담아 주세요");
        loop();
      } catch (e) {
        onClose?.({ error: e?.name === "NotAllowedError" ? "카메라 권한이 꺼져 있어요 — 기본 카메라나 앨범으로 올려 주세요" : (e?.message || "카메라를 켜지 못했어요") });
      }
    })();
    function loop() {
      if (!S.live) return;
      try { detect(); } catch { /* 한 번 건너뜀 */ }
      timer = setTimeout(loop, 220);
    }
    return () => { S.live = false; clearTimeout(timer); S.stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 미리 보기 — 종이 테두리 그리기 · 움직임 · 자동 찍기 */
  function detect() {
    const v = vid.current, c = ov.current, S = st.current;
    if (!v || !c || !v.videoWidth) return;
    const sg = smallGray(v, 320);
    const q = findPaper(sg.gray, sg.w, sg.h);
    // 움직임(앞 그림과의 차이) — 종이를 넘기는 중인지
    let motion = 0;
    if (S.prevG && S.prevG.length === sg.gray.length) { let s = 0; for (let i = 0; i < sg.gray.length; i += 3) s += Math.abs(sg.gray[i] - S.prevG[i]); motion = s / (sg.gray.length / 3); }
    S.prevG = sg.gray;
    // 그리기 — 화면(object-fit: contain) 좌표로
    const W = c.clientWidth, H = c.clientHeight;
    if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
    const x = c.getContext("2d");
    x.clearRect(0, 0, W, H);
    const sc = Math.min(W / sg.w, H / sg.h), ox = (W - sg.w * sc) / 2, oy = (H - sg.h * sc) / 2;
    S.quad = q;
    if (q) {
      x.beginPath();
      q.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, ox + p.x * sc, oy + p.y * sc));
      x.closePath();
      x.fillStyle = "rgba(34,197,94,.16)"; x.fill();
      x.lineWidth = 3; x.strokeStyle = "#22c55e"; x.stroke();
    }
    if (opt.current.full) { setHint(`한 번에 ${opt.current.max}장까지예요 — 「다 찍음」을 눌러 주세요`); return; }
    if (!S.autoOn) { setHint(q ? "초록 테두리가 종이에 맞으면 셔터" : "종이를 화면에 담아 주세요 (어두운 바탕 위가 잘 잡혀요)"); return; }
    // 자동: 찍은 뒤엔 크게 움직일 때(종이 넘김)까지 기다렸다가, 종이가 잡힌 채 0.9초 가만히 있으면 찍는다
    if (motion > 14) { S.armed = true; S.still = 0; }
    if (!S.armed) { setHint("다음 장으로 넘겨 주세요"); return; }
    if (q && motion < 4.5) S.still++; else S.still = 0;
    setHint(q ? (S.still >= 2 ? "가만히…" : "종이를 잡았어요 — 잠깐 가만히") : "종이를 화면에 담아 주세요 (어두운 바탕 위가 잘 잡혀요)");
    if (q && S.still >= 4 && !S.busy) { S.armed = false; S.still = 0; shoot(); }
  }

  async function shoot() {
    const v = vid.current, S = st.current;
    if (!v || !v.videoWidth || opt.current.full) return;
    setFlash(true); setTimeout(() => setFlash(false), 60);
    try { navigator.vibrate?.(30); } catch { /* */ }
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    S.busy++;
    setMade((m) => m + 1);
    try {
      // 펴고 하얗게 — 잠깐 걸려도 카메라는 계속
      await new Promise((ok) => setTimeout(ok, 0));
      const r = scanCanvas(c, { red: opt.current.red });
      const blob = await toBlob(r.canvas);
      const orig = await toBlob(c, 0.82);
      setLast(URL.createObjectURL(blob));
      onShot?.(blob, { found: r.found, orig });
    } catch (e) {
      setMade((m) => m - 1);
      setHint(e?.message || "찍지 못했어요 — 다시");
    } finally { S.busy--; }
  }

  async function flip() {
    const tr = st.current.stream?.getVideoTracks()[0];
    if (!tr) return;
    try { await tr.applyConstraints({ advanced: [{ torch: !torch }] }); setTorch(!torch); } catch { setTorch(null); }
  }

  return (
    <div className="dsc" role="dialog" aria-label={title}>
      <style>{CSS}</style>
      <div className="dsc-top">
        <span className="t">{title} · {total}장</span>
        {torch !== null && <button type="button" className={`dsc-b ${torch ? "on" : ""}`} onClick={flip}>🔦</button>}
        <button type="button" className={`dsc-b ${auto ? "on" : ""}`} onClick={() => setAuto(!auto)}>자동 {auto ? "켬" : "끔"}</button>
      </div>
      <div className="dsc-view">
        <video ref={vid} playsInline muted autoPlay />
        <canvas ref={ov} />
        <div className={`dsc-flash ${flash ? "on" : ""}`} />
        <div className="dsc-hint">{hint}</div>
      </div>
      <div className="dsc-bot">
        <div className="dsc-thumb" style={last ? { backgroundImage: `url(${last})` } : undefined}>{total > 0 && <b>{total}</b>}</div>
        <button type="button" className="dsc-shut" aria-label="찍기" disabled={!ready || full} onClick={() => { st.current.armed = false; shoot(); }} />
        <button type="button" className="dsc-done" onClick={() => onClose?.({})}>다 찍음</button>
      </div>
    </div>
  );
}
