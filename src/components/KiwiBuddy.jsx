// 키위새 친구 — 화면 오른쪽 아래에 떠서 표정 · 몸짓 · 대사로 「얼마나 힘든지」를 보여 준다 (2026-12-07, 강사도구 시험 만들기)
// props: mood("idle"|"joy"|"ok"|"tense"|"hard"|"despair") · line(대사) · score(예상 점수, 없으면 숨김) · sub(작은 글) · name(학생 이름)
// 그림은 SVG 로 직접(외부 그림 없음). 기본 캐릭터 = 키위새 — 다른 동물은 나중에 같은 자리(mood)로 바꿔 끼운다.
import { useEffect, useState } from "react";

const CSS = `
.kb-wrap { position:fixed; right:18px; bottom:18px; z-index:60; display:flex; align-items:flex-end; gap:8px; pointer-events:none; }
.kb-wrap.kb-min .kb-bubble { display:none; }
.kb-bubble { pointer-events:auto; max-width:230px; background:#fff; color:#222; border:2px solid #3b2a1a; border-radius:14px; padding:8px 11px; font-size:13px; line-height:1.45;
  box-shadow:0 3px 10px rgba(0,0,0,.18); position:relative; margin-bottom:46px; animation:kb-pop .25s ease-out; }
.kb-bubble:after { content:""; position:absolute; right:-10px; bottom:14px; border:8px solid transparent; border-left-color:#3b2a1a; }
.kb-bubble b.kb-sc { display:block; font-size:12px; color:#7a5b3a; margin-bottom:2px; }
.kb-bubble .kb-sub { display:block; font-size:11px; color:#888; margin-top:3px; }
.kb-bird { pointer-events:auto; width:116px; height:116px; cursor:pointer; filter:drop-shadow(0 3px 4px rgba(0,0,0,.25)); }
.kb-bird svg { width:100%; height:100%; overflow:visible; }
@keyframes kb-pop { from { transform:scale(.85); opacity:0 } to { transform:none; opacity:1 } }
@keyframes kb-bounce { 0%,100% { transform:translateY(0) } 40% { transform:translateY(-14px) rotate(-4deg) } 60% { transform:translateY(-6px) rotate(3deg) } }
@keyframes kb-sway { 0%,100% { transform:rotate(-3deg) } 50% { transform:rotate(3deg) } }
@keyframes kb-shake { 0%,100% { transform:translateX(0) } 25% { transform:translateX(-2px) } 75% { transform:translateX(2px) } }
@keyframes kb-droop { 0%,100% { transform:translateY(4px) rotate(4deg) scaleY(.96) } 50% { transform:translateY(6px) rotate(6deg) scaleY(.94) } }
@keyframes kb-tremble { 0%,100% { transform:translate(0,6px) rotate(8deg) } 20% { transform:translate(-2px,6px) rotate(7deg) } 60% { transform:translate(2px,7px) rotate(9deg) } }
@keyframes kb-drop { 0% { transform:translateY(0); opacity:0 } 20% { opacity:1 } 100% { transform:translateY(16px); opacity:0 } }
@keyframes kb-wave { 0%,100% { transform:rotate(0) } 50% { transform:rotate(-35deg) } }
.kb-body { transform-origin:60px 100px; }
.kb-joy .kb-body { animation:kb-bounce .9s ease-in-out infinite; }
.kb-ok .kb-body, .kb-idle .kb-body { animation:kb-sway 2.6s ease-in-out infinite; }
.kb-tense .kb-body { animation:kb-shake .35s linear infinite; }
.kb-hard .kb-body { animation:kb-droop 2.2s ease-in-out infinite; }
.kb-despair .kb-body { animation:kb-tremble .4s linear infinite; }
.kb-drip { animation:kb-drop 1.4s ease-in infinite; }
.kb-wing { transform-origin:44px 62px; }
.kb-joy .kb-wing { animation:kb-wave .45s ease-in-out infinite; }
@media print { .kb-wrap { display:none !important; } }
`;

function Eyes({ mood }) {
  // 눈 두 개(왼 48, 오 70 · 높이 46) — 기분마다 모양이 다르다
  if (mood === "joy") return <g stroke="#1b1208" strokeWidth="3" fill="none" strokeLinecap="round"><path d="M43 47 q5 -6 10 0" /><path d="M65 47 q5 -6 10 0" /></g>;
  if (mood === "despair") return (
    <g stroke="#1b1208" strokeWidth="3" fill="none" strokeLinecap="round">
      <path d="M43 44 l10 5 M53 44 l-10 5" /><path d="M65 44 l10 5 M75 44 l-10 5" />
    </g>);
  const half = mood === "hard";
  return (
    <g>
      <circle cx="48" cy="46" r="5" fill="#1b1208" /><circle cx="70" cy="46" r="5" fill="#1b1208" />
      {!half && <><circle cx="49.6" cy="44.4" r="1.6" fill="#fff" /><circle cx="71.6" cy="44.4" r="1.6" fill="#fff" /></>}
      {half && <><rect x="42" y="38" width="12" height="7" fill="#8a6a45" /><rect x="64" y="38" width="12" height="7" fill="#8a6a45" /></>}
      {(mood === "tense" || mood === "hard") && <g stroke="#1b1208" strokeWidth="2.4" strokeLinecap="round"><path d="M42 36 l10 3" /><path d="M76 36 l-10 3" /></g>}
    </g>);
}

function Kiwi({ mood }) {
  const sweat = mood === "tense" || mood === "hard";
  const tears = mood === "despair";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="rgba(0,0,0,.18)" />
      <g className="kb-body">
        {/* 다리 */}
        <g stroke="#c98b3b" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M50 92 l-3 16 M47 108 l-6 2 M47 108 l1 4" /><path d="M70 92 l3 16 M73 108 l6 2 M73 108 l-1 4" />
        </g>
        {/* 몸 */}
        <ellipse cx="60" cy="70" rx="40" ry="30" fill="#8a6a45" />
        <ellipse cx="60" cy="76" rx="30" ry="18" fill="#a5845a" />
        <g stroke="#6e5232" strokeWidth="1.4" strokeLinecap="round" opacity=".7">
          <path d="M30 64 l5 3" /><path d="M36 82 l5 2" /><path d="M86 66 l-5 3" /><path d="M82 84 l-5 2" /><path d="M58 50 l2 4" />
        </g>
        {/* 머리 */}
        <circle cx="59" cy="46" r="21" fill="#8a6a45" />
        {/* 날개(작은 깃) */}
        <path className="kb-wing" d="M44 62 q-14 4 -12 16 q8 -4 14 -10 z" fill="#6e5232" />
        {/* 볼 */}
        {(mood === "joy" || mood === "ok") && <><ellipse cx="44" cy="54" rx="5" ry="3" fill="#f2a7a0" opacity=".8" /><ellipse cx="75" cy="54" rx="5" ry="3" fill="#f2a7a0" opacity=".8" /></>}
        <Eyes mood={mood} />
        {/* 부리 — 길쭉하게. 힘들수록 아래로 처진다 */}
        <path d={mood === "despair" || mood === "hard" ? "M76 52 q18 10 30 24 q-16 -8 -30 -18 z" : mood === "joy" ? "M76 50 q20 -2 34 -8 q-14 8 -34 14 z" : "M76 50 q20 4 34 6 q-16 2 -34 2 z"}
          fill="#e7c48c" stroke="#b8925a" strokeWidth="1" />
        {sweat && <path className="kb-drip" d="M82 30 q4 7 0 9 q-4 -2 0 -9 z" fill="#7cc4f0" />}
        {tears && <><path className="kb-drip" d="M46 52 q3 6 0 8 q-3 -2 0 -8 z" fill="#7cc4f0" /><path className="kb-drip" style={{ animationDelay: ".5s" }} d="M72 52 q3 6 0 8 q-3 -2 0 -8 z" fill="#7cc4f0" /></>}
        {mood === "joy" && <g fill="#f5c542"><path d="M18 30 l2 5 5 1 -5 2 -2 5 -2 -5 -5 -2 5 -1z" /><path d="M100 22 l1.5 4 4 1 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1z" /></g>}
      </g>
    </svg>
  );
}

export default function KiwiBuddy({ mood = "idle", line = "", score = null, sub = "", name = "" }) {
  const [min, setMin] = useState(false);
  const [k, setK] = useState(0);
  useEffect(() => { setK((x) => x + 1); }, [mood, line]);       // 대사가 바뀌면 말풍선이 다시 톡
  return (
    <div className={`kb-wrap kb-${mood}` + (min ? " kb-min" : "")}>
      <style>{CSS}</style>
      <div className="kb-bubble" key={k} role="status" aria-live="polite">
        {score != null && <b className="kb-sc">{name ? `${name} · ` : ""}예상 {score}점</b>}
        {line}
        {sub && <span className="kb-sub">{sub}</span>}
      </div>
      <div className="kb-bird" title={min ? "키위새 말풍선 보이기" : "말풍선 숨기기"} onClick={() => setMin((m) => !m)}><Kiwi mood={mood} /></div>
    </div>
  );
}
