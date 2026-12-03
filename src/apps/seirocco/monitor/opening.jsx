// 시록고 · 강의실 모니터 — 서막: 『중용』 23장 움직이는 그림 (모니터를 켤 때마다 맨 처음 한 번)
//   그림은 jyFilm.js의 frameAt(t)가 순간마다 새로 그린다(약 5분 14초, 보통 빠르기 기준).
//   자막: 위에 원문 구절(작게) · 음, 아래에 우리말 한 줄. 「생육된다」 아래에 (자라난다).
//   처음 6초는 「中庸 第二十三章」, 끝에는 「曲能有誠 · 곡능유성 — 『중용』 23장」.
//   멈춤 · 빠르기는 모니터 조작 막대를 따른다. 끝나면 onDone.
import { useEffect, useRef, useState } from "react";
import { frameAt, FILM_TOTAL, FILM_END } from "./jyFilm";

function Ko({ s }) {
  if (!s.gloss) return s.ko;
  const [w, g] = s.gloss, at = s.ko.indexOf(w);
  if (at < 0) return s.ko;
  return <>{s.ko.slice(0, at)}<ruby className="mv-jy-gloss">{w}<rt>({g})</rt></ruby>{s.ko.slice(at + w.length)}</>;
}

export default function JYOpening({ speed = 1, paused, onDone }) {
  const box = useRef(null), clock = useRef({ t: 0, last: 0 }), live = useRef({ speed, paused, onDone });
  live.current = { speed, paused, onDone };
  const [sub, setSub] = useState(null), [title, setTitle] = useState(true), [end, setEnd] = useState(false);
  useEffect(() => {
    let raf = 0, drawn = -1, done = false, subKey = "";
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const c = clock.current, L = live.current;
      const dt = c.last ? Math.min(100, now - c.last) : 0; c.last = now;
      if (!L.paused) c.t += dt * (L.speed || 1);
      if (c.t >= FILM_TOTAL && !done) { done = true; L.onDone?.(); return; }
      if (Math.abs(c.t - drawn) < 30) return;                 // 초당 30장 남짓
      drawn = c.t;
      const f = frameAt(c.t);
      if (box.current) box.current.innerHTML = f.svg;
      const k = f.sub ? f.sub.at : "";
      if (k !== subKey) { subKey = k; setSub(f.sub); }
      setTitle(f.title); setEnd(f.end);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="mv-jy">
      <div className="mv-jy-film" ref={box} />
      {title && <div className="mv-jy-title"><b>中庸 第二十三章</b><span>『중용』 23장</span></div>}
      {sub && (
        <div className="mv-jy-sub" key={sub.at}>
          <p className="mv-jy-shan">{sub.han}<i>{sub.eum}</i></p>
          <p className="mv-jy-sko"><Ko s={sub} /></p>
        </div>
      )}
      {end && (
        <div className="mv-jy-end">
          <p className="mv-jy-ehan">{FILM_END.han}</p>
          <p className="mv-jy-eko">{FILM_END.eum} — {FILM_END.src}</p>
        </div>
      )}
    </div>
  );
}
