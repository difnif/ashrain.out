// 시록고 · 강의실 모니터 — 시계(무조건 12시간제: 오전 · 오후 + 1~12시. 13:00 같은 24시간 표기는 쓰지 않는다)
import { useEffect, useState } from "react";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 12시간제로: 0시 → 오전 12시, 12시 → 오후 12시, 13시 → 오후 1시 */
export function fmt12(d) {
  const H = d.getHours(), M = d.getMinutes();
  const ampm = H < 12 ? "오전" : "오후";
  const h = H % 12 === 0 ? 12 : H % 12;
  const mm = String(M).padStart(2, "0");
  return { ampm, h, mm, text: `${ampm} ${h}:${mm}`, date: `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일` };
}

/** 지금 시각 — 초가 바뀔 때마다(초 경계에 맞춰) */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let id;
    const tick = () => { const d = new Date(); setNow(d); id = setTimeout(tick, 1000 - d.getMilliseconds() + 5); };
    id = setTimeout(tick, 1000 - new Date().getMilliseconds() + 5);
    return () => clearTimeout(id);
  }, []);
  return now;
}
