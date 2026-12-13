// 장애인복지론 콘텐츠 카드 그림 — 실천론 그림(SilcheonArt.jsx)과 같은 2D 선 그림 규칙(.ar · s/k/f/ff/d/w).
// 카드 제목 → 그림. 그림이 없는 카드는 이모지 스티커. 그림 속 글자는 그 카드에 나온 말만 쓴다.
import { P } from "./SilcheonArt";

const fs = (n) => ({ fontSize: n });
// 휠체어(앉은 사람 포함) — x, y 는 바퀴 아래 기준
const Wc = ({ x, y, s = 1, f = "f" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle className={`s ${f}`} cx="2" cy="-40" r="7" />
    <path className={`s ${f}`} d="M-6 -20 V-30 Q-6 -33 2 -33 Q9 -33 9 -26 V-20 H16 V-8" />
    <circle className="s w" cx="0" cy="-11" r="11" /><circle className="k" cx="0" cy="-11" r="2" /><circle className="s w" cx="18" cy="-4" r="4" />
  </g>
);

export const ART = {
  "공급자 지원 방식 vs 이용자 중심 방식": (
    <>
      <path className="s ff" d="M14 48 H78 V56 q-6 0 -6 6 q0 6 6 6 V76 H14 V68 q6 0 6 -6 q0 -6 -6 -6 Z" />
      <path className="k d" d="M60 48 V76" />
      {[16, 50, 84].map((y, i) => (
        <g key={i}>
          <path className="s f" d={`M132 ${y + 8} H186 V${y + 30} H132 Z`} />
          <path className="s ff" d={`M128 ${y + 8} L134 ${y} H184 L190 ${y + 8} Z`} />
          <path className="k w" d={`M152 ${y + 30} V${y + 18} h14 v12`} />
        </g>
      ))}
      <path className="k d" d="M84 56 Q104 30 124 30 M84 62 H124 M84 68 Q104 94 124 94" />
      <text x="40" y="66" className="t">바우처</text>
    </>
  ),
  "활동지원 수급자 선정 6단계": (
    <>
      <rect className="s f" x="12" y="30" width="40" height="56" rx="4" /><rect className="s ff" x="24" y="24" width="16" height="10" rx="3" />
      <path className="k" d="M20 48 H44 M20 60 H44 M20 72 H36" />
      <path className="k" d="M58 60 H72" /><path className="k" d="M67 55 l6 5 -6 5" />
      <path className="s f" d="M80 98 V66 L102 48 L124 66 V98 Z" /><path className="k w" d="M96 98 V82 h12 v16" />
      <circle className="s w" cx="122" cy="52" r="12" /><path className="s" d="M131 61 L141 71" />
      <path className="k" d="M146 60 H156" /><path className="k" d="M151 55 l6 5 -6 5" />
      <circle className="s ff" cx="176" cy="60" r="15" /><path className="s" d="M168 60 l6 6 10 -12" />
      <text x="102" y="114" className="t">방문조사</text>
    </>
  ),
  "활동지원 급여 3유형": (
    <>
      <P x={24} y={88} s={0.75} /><Wc x={50} y={88} s={0.75} f="ff" />
      <path className="s" d="M31 68 L42 74" />
      <path className="s f" d="M80 60 H130 V68 Q130 88 105 88 Q80 88 80 68 Z" /><path className="k" d="M88 88 v6 M122 88 v6" />
      <circle className="k" cx="96" cy="50" r="3" /><circle className="k" cx="106" cy="44" r="4" /><circle className="k" cx="117" cy="50" r="3" />
      <circle className="s f" cx="166" cy="64" r="21" /><path className="s" d="M166 52 v24 M154 64 h24" />
      <text x="38" y="112">활동보조</text><text x="105" y="112">방문목욕</text><text x="166" y="112">방문간호</text>
    </>
  ),
  "장애여성이 겪는 차별": (
    <>
      <path className="ff" d="M100 26.6 A40 40 0 0 1 100 93.4 A40 40 0 0 1 100 26.6 Z" />
      <circle className="s" cx="78" cy="60" r="40" /><circle className="s" cx="122" cy="60" r="40" />
      <text x="56" y="64">장애</text><text x="144" y="64">여성</text><text x="100" y="64" className="t">교차</text>
      <text x="100" y="116" className="t">이중차별</text>
    </>
  ),
  "통합교육 vs 분리교육": (
    <>
      <rect className="s f" x="8" y="30" width="86" height="72" rx="4" />
      <P x={26} y={94} s={0.62} /><P x={48} y={94} s={0.62} f="ff" /><Wc x={70} y={94} s={0.62} />
      <rect className="s f" x="106" y="30" width="40" height="72" rx="4" /><rect className="s f" x="152" y="30" width="40" height="72" rx="4" />
      <P x={126} y={94} s={0.62} /><Wc x={168} y={94} s={0.62} f="ff" />
      <text x="51" y="22" className="t">통합</text><text x="149" y="22" className="t">분리</text>
    </>
  ),
  "도전적 행동 — 의료모델 vs 사회모델": (
    <>
      <P x={44} y={100} s={0.85} f="ff" />
      <circle className="s" cx="44" cy="58" r="15" /><path className="s" d="M55 69 L68 82" />
      <circle className="s d" cx="148" cy="62" r="42" />
      <P x={148} y={96} s={0.7} />
      <path className="k" d="M118 46 h14 v14 h-14 Z M118 46 l7 -7 7 7" />
      <circle className="k" cx="172" cy="44" r="9" /><path className="k" d="M172 38 v6 l4 3" />
      <path className="k" d="M160 74 q4 -4 0 -8 M166 76 q7 -8 0 -16" />
      <text x="44" y="116" className="t">개인</text><text x="148" y="116" className="t">환경</text>
    </>
  ),
  "큰 위험 vs 작은 위험": (
    <>
      <path className="s f" d="M8 62 H70 L74 72 L66 84 L76 98 L70 112 H8 Z" />
      <path className="s" d="M50 62 V44 M62 62 V44 M46 50 H66 M46 57 H66" />
      <P x={28} y={62} s={0.7} />
      <path className="k" d="M106 98 H192" /><path className="s ff" d="M140 98 v-9 h18 v9" />
      <P x={128} y={98} s={0.7} f="ff" />
      <text x="40" y="22" className="t">큰 위험</text><text x="150" y="40" className="t">작은 위험</text>
    </>
  ),
  "비자의입원 — 2017 개정 전 vs 후": (
    <>
      <P x={66} y={98} s={0.9} f="ff" /><P x={134} y={98} s={0.9} f="ff" />
      <path className="k" d="M60 76 q6 9 12 0 M128 76 q6 9 12 0" />
      <circle className="s w" cx="66" cy="22" r="10" /><path className="s" d="M61 22 l4 4 7 -8" />
      <circle className="s w" cx="134" cy="22" r="10" /><path className="s" d="M129 22 l4 4 7 -8" />
      <text x="100" y="116" className="t">전문의 2명</text>
    </>
  ),
  "장애인 사회복지시설": (
    <>
      <rect className="s f" x="10" y="24" width="74" height="78" rx="3" />
      <path className="k w" d="M20 34 h12 v12 h-12 Z M41 34 h12 v12 h-12 Z M62 34 h12 v12 h-12 Z M20 56 h12 v12 h-12 Z M41 56 h12 v12 h-12 Z M62 56 h12 v12 h-12 Z M40 82 h14 v20 h-14 Z" />
      <path className="s f" d="M110 102 V60 L150 36 L190 60 V102 Z" /><path className="k w" d="M142 102 V82 h16 v20" />
      <P x={124} y={102} s={0.55} /><Wc x={170} y={102} s={0.55} f="ff" />
      <text x="47" y="116">거주시설</text><text x="150" y="116">지역사회</text>
    </>
  ),
  "장애인복지의 두 가지 접근": (
    <>
      <rect className="s f" x="8" y="40" width="112" height="50" rx="9" />
      <path className="k w" d="M18 48 h18 v16 h-18 Z M42 48 h18 v16 h-18 Z M66 48 h18 v16 h-18 Z M92 48 h20 v38 h-20 Z" />
      <circle className="s w" cx="32" cy="92" r="9" /><circle className="s w" cx="98" cy="92" r="9" />
      <path className="s ff" d="M112 90 L136 100 H112 Z" />
      <rect className="s ff" x="146" y="56" width="46" height="34" rx="6" /><path className="k w" d="M154 62 h14 v12 h-14 Z" />
      <circle className="s w" cx="158" cy="92" r="7" /><circle className="s w" cx="182" cy="92" r="7" />
      <text x="64" y="114">저상버스</text><text x="168" y="114" style={fs(9.5)}>특별교통수단</text>
    </>
  ),
  "차별의 6가지 유형 (제4조)": (
    <>
      <rect className="s f" x="126" y="18" width="52" height="86" rx="3" /><circle className="k" cx="168" cy="64" r="2.5" />
      <circle className="s w" cx="152" cy="42" r="13" /><path className="s" d="M143 51 L161 33" />
      <P x={50} y={104} />
      <ellipse className="s ff" cx="92" cy="88" rx="15" ry="7" /><circle className="s ff" cx="108" cy="80" r="5.5" />
      <path className="s" d="M82 94 v10 M100 94 v10 M104 78 l-2 -6" /><path className="k" d="M61 78 L88 84" />
      <text x="92" y="118">안내견</text>
    </>
  ),
  "편의점 경사로 판례": (
    <>
      <path className="s f" d="M70 102 V40 H186 V102 Z" />
      <path className="s ff" d="M64 40 L72 26 H184 L192 40 Z" /><path className="k" d="M92 26 L88 40 M116 26 L114 40 M140 26 L140 40 M164 26 L166 40" />
      <path className="k w" d="M84 54 h40 v24 h-40 Z M148 60 h24 v42 h-24 Z" />
      <path className="s ff" d="M18 104 L70 90 V104 Z" />
      <Wc x={34} y={96} s={0.6} f="ff" />
      <text x="34" y="54" className="t">경사로</text>
    </>
  ),
  "개방형 자막 vs 폐쇄형 자막": (
    <>
      <rect className="s w" x="12" y="12" width="80" height="20" rx="3" /><path className="k" d="M20 20 H84 M20 26 H66" />
      <path className="s f" d="M8 44 H96 V56 H8 Z" />
      <circle className="k" cx="26" cy="78" r="6" /><circle className="k" cx="52" cy="78" r="6" /><circle className="k" cx="78" cy="78" r="6" />
      <path className="k" d="M16 94 q10 -10 20 0 M42 94 q10 -10 20 0 M68 94 q10 -10 20 0" />
      <P x={140} y={98} s={0.8} />
      <rect className="s ff" x="158" y="50" width="26" height="36" rx="4" /><path className="k" d="M163 60 h16 M163 67 h12" />
      <text x="52" y="112" className="t">개방형</text><text x="156" y="112" className="t">폐쇄형</text>
    </>
  ),
  "기술을 보는 세 가지 눈": (
    <>
      <rect className="s f" x="56" y="14" width="88" height="84" rx="5" />
      <path className="k" d="M64 30 H136" /><path className="s ff" d="M92 26 h16 v10 l-4 6 h-8 l-4 -6 Z" />
      <path className="k" d="M66 84 H134" /><path className="s ff" d="M86 84 V72 q0 -4 4 -4 h20 q4 0 4 4 v12" />
      <path className="k d" d="M100 44 V66" />
      <text x="100" y="114" className="t">1%의 개선</text>
    </>
  ),
  "돌봄 로봇과 AI 돌봄": (
    <>
      <P x={58} y={104} />
      <circle className="s ff" cx="108" cy="66" r="10" /><path className="s ff" d="M98 104 V88 Q98 80 108 80 Q118 80 118 88 V104 Z" />
      <path className="k" d="M104 64 h1 M111 64 h1 M104 70 q4 3 8 0" />
      <path className="s ff" d="M82 46 C74 40 76 32 82 36 C88 32 90 40 82 46 Z" />
      <rect className="s f" x="158" y="70" width="18" height="34" rx="7" />
      <path className="k" d="M182 78 q6 7 0 14 M188 74 q10 11 0 22" />
      <text x="108" y="118" className="t">효돌</text><text x="166" y="58">AI 스피커</text>
    </>
  ),
  "전달체계 6대 일반 원칙": (
    <>
      <rect className="s f" x="10" y="44" width="54" height="26" rx="13" /><rect className="s" x="50" y="50" width="54" height="26" rx="13" />
      <rect className="s f" x="90" y="44" width="54" height="26" rx="13" /><rect className="s" x="130" y="50" width="54" height="26" rx="13" />
      <path className="s" d="M50 63 h14 M130 63 h14" />
      <text x="100" y="104" className="t">끊김 없는 연계</text>
    </>
  ),
};
