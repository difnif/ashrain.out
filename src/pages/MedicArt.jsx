// 의료사회복지론 콘텐츠 카드 그림 — 실천론 그림(SilcheonArt.jsx)과 같은 2D 선 그림 규칙(.ar · s/k/f/ff/d/w).
// 카드 제목 → 그림. 그림이 없는 카드는 이모지 스티커. 그림 속 글자는 그 카드에 나온 말만 쓴다.
import { P } from "./SilcheonArt";

const fs = (n) => ({ fontSize: n });

export const ART = {
  "형성평가 vs 총괄평가": (
    <>
      <path className="k" d="M10 98 C48 98 62 80 100 80 S150 62 190 62" />
      <P x={50} y={95} s={0.75} />
      <path className="s" d="M100 80 V44" /><path className="s ff" d="M100 44 L124 51 L100 58 Z" />
      <path className="s" d="M168 64 V24" /><path className="s f" d="M168 24 H192 V42 H168 Z" />
      <path className="ff" d="M168 24 h8 v9 h-8 Z M184 24 h8 v9 h-8 Z M176 33 h8 v9 h-8 Z" />
      <path className="s d" d="M122 74 a12 12 0 1 0 -8 -20" /><path className="s" d="M110 50 l4 4 -5 3" />
      <text x="100" y="102" className="t">형성평가</text><text x="172" y="84" className="t">총괄평가</text>
    </>
  ),
  "동료검토절차 5단계": (
    <>
      <P x={100} y={74} s={0.8} />
      <ellipse className="s f" cx="100" cy="84" rx="56" ry="15" />
      <path className="k w" d="M84 86 L102 78 L120 82 L102 90 Z" />
      <P x={36} y={100} s={0.85} f="ff" /><P x={164} y={100} s={0.85} />
      <rect className="s w" x="14" y="8" width="34" height="28" rx="3" /><path className="s" d="M14 16 H48 M22 4 v7 M40 4 v7" />
      <circle className="ff" cx="31" cy="26" r="4" />
      <text x="120" y="24">한 달에 한 번</text>
    </>
  ),
  "퇴원계획이 필요한 고위험군 노인": (
    <>
      <P x={58} y={104} />
      <path className="s" d="M74 104 V74 q0 -6 7 -6" />
      <rect className="s f" x="112" y="14" width="72" height="92" rx="5" />
      <rect className="s w" x="122" y="26" width="10" height="10" rx="2" /><rect className="s w" x="122" y="46" width="10" height="10" rx="2" />
      <rect className="s w" x="122" y="66" width="10" height="10" rx="2" /><rect className="s w" x="122" y="86" width="10" height="10" rx="2" />
      <path className="s" d="M123 31 l3 3 6 -7 M123 71 l3 3 6 -7" />
      <path className="k" d="M140 31 H174 M140 51 H170 M140 71 H174 M140 91 H166" />
      <text x="58" y="30" className="t">2개 이상</text>
    </>
  ),
  "종합병원 퇴원계획을 위한 개입 7단계": (
    <>
      <path className="s f" d="M14 104 V40 H76 V104 Z" /><path className="s" d="M45 50 v16 M37 58 h16" />
      <path className="k w" d="M22 76 h12 v10 h-12 Z M56 76 h12 v10 h-12 Z M38 90 h14 v14 h-14 Z" />
      <path className="s f" d="M134 104 V68 L160 46 L186 68 V104 Z" /><path className="k w" d="M154 104 V84 h12 v20" />
      <path className="k d" d="M84 66 Q106 46 128 62" /><path className="k" d="M121 56 l8 7 -10 2" />
      <P x={106} y={100} s={0.7} f="ff" />
      <text x="106" y="40" className="t">퇴원</text>
    </>
  ),
  "자원봉사자의 공통 특성 5": (
    <>
      <P x={70} y={104} />
      <path className="s" d="M80 76 L96 52" /><circle className="s w" cx="98" cy="48" r="4.5" />
      <path className="s ff" d="M136 70 C112 54 120 32 136 44 C152 32 160 54 136 70 Z" />
      <circle className="s f" cx="168" cy="90" r="13" /><path className="s" d="M168 82 V90 L174 94" />
      <text x="54" y="30" className="t">무보상</text><text x="168" y="116">시간</text>
    </>
  ),
  "기금의 다섯 가지 출처": (
    <>
      <path className="s f" d="M74 62 Q70 106 100 108 Q130 106 126 62 Z" />
      <ellipse className="s w" cx="100" cy="62" rx="26" ry="6" />
      <circle className="s ff" cx="26" cy="30" r="7" /><circle className="s ff" cx="62" cy="16" r="7" /><circle className="s ff" cx="100" cy="12" r="7" />
      <circle className="s ff" cx="138" cy="16" r="7" /><circle className="s ff" cx="174" cy="30" r="7" />
      <path className="k d" d="M32 36 Q54 52 80 58 M66 23 Q78 44 88 56 M100 20 V52 M134 23 Q122 44 112 56 M168 36 Q146 52 120 58" />
      <text x="100" y="92" className="t">기금</text>
    </>
  ),
  "사례관리자의 역할 3": (
    <>
      <rect className="s f" x="6" y="26" width="54" height="22" rx="11" /><rect className="s f" x="73" y="6" width="54" height="22" rx="11" />
      <rect className="s f" x="140" y="26" width="54" height="22" rx="11" />
      <path className="k d" d="M90 64 L48 48 M100 58 V28 M110 64 L152 48" />
      <P x={100} y={108} />
      <text x="33" y="41">상담가</text><text x="100" y="21">연계</text><text x="167" y="41">옹호</text>
    </>
  ),
  "생명의료윤리 4원칙": (
    <>
      <path className="s ff" d="M24 40 L100 10 L176 40 Z" />
      <path className="s f" d="M38 40 V98 H50 V40 M76 40 V98 H88 V40 M112 40 V98 H124 V40 M150 40 V98 H162 V40" />
      <path className="s f" d="M20 98 H180 V106 H20 Z" />
      <text x="44" y="118" style={fs(10)}>자율</text><text x="82" y="118" style={fs(10)}>악행금지</text>
      <text x="118" y="118" style={fs(10)}>선행</text><text x="156" y="118" style={fs(10)}>정의</text>
    </>
  ),
  "콩그레스의 ETHIC 모델": (
    <>
      <circle className="s f" cx="66" cy="62" r="44" /><circle className="k" cx="66" cy="62" r="34" />
      <path className="s ff" d="M66 28 L75 62 H57 Z" /><path className="s w" d="M57 62 H75 L66 96 Z" />
      <circle className="s w" cx="66" cy="62" r="4" />
      <path className="k" d="M66 18 v6 M66 100 v6 M22 62 h6 M104 62 h6" />
      <text x="152" y="70" className="t" style={{ fontSize: 22, letterSpacing: 2 }}>ETHIC</text>
    </>
  ),
  "건강보험 관리운영체계": (
    <>
      <path className="s ff" d="M66 28 L96 8 L126 28 Z" /><path className="s f" d="M70 28 V48 H122 V28" />
      <path className="k" d="M82 32 V46 M96 32 V46 M110 32 V46" />
      <path className="k" d="M86 50 L54 70 M106 50 L146 70" />
      <rect className="s f" x="14" y="70" width="80" height="34" rx="4" /><rect className="s f" x="106" y="70" width="80" height="34" rx="4" />
      <text x="160" y="32" className="t">보건복지부</text><text x="54" y="92">공단</text><text x="146" y="92">심사 · 평가</text>
    </>
  ),
  "의료급여 진료체계": (
    <>
      <path className="s f" d="M20 104 V84 H70 V62 H120 V40 H170 V104 Z" />
      <path className="ff" d="M120 40 H170 V48 H120 Z" />
      <P x={44} y={84} s={0.7} f="ff" />
      <text x="45" y="98" className="t">1차</text><text x="95" y="90" className="t">2차</text><text x="145" y="72" className="t">3차</text>
      <text x="56" y="28">1차부터</text>
      <path className="k d" d="M78 26 Q110 14 140 30" /><path className="k" d="M133 24 l8 6 -10 2" />
    </>
  ),
  "장기요양 급여 3종": (
    <>
      <path className="s f" d="M14 98 V62 L40 42 L66 62 V98 Z" /><path className="k w" d="M34 98 V80 h12 v18" />
      <rect className="s f" x="80" y="32" width="44" height="66" rx="3" />
      <path className="k w" d="M88 42 h10 v10 h-10 Z M106 42 h10 v10 h-10 Z M88 60 h10 v10 h-10 Z M106 60 h10 v10 h-10 Z M96 80 h12 v18 h-12 Z" />
      <rect className="s ff" x="138" y="60" width="52" height="30" rx="4" /><circle className="s w" cx="164" cy="75" r="8" />
      <text x="40" y="114">재가</text><text x="102" y="114">시설</text><text x="164" y="114">현금</text>
    </>
  ),
  "협력관계를 방해하는 요인 4": (
    <>
      <P x={34} y={104} /><P x={166} y={104} f="ff" />
      <rect className="s ff" x="88" y="46" width="24" height="58" rx="2" />
      <path className="k" d="M88 60 H112 M88 76 H112 M88 92 H112 M100 46 V60 M94 60 V76 M106 76 V92 M100 92 V104" />
      <path className="k d" d="M50 56 Q100 8 150 56" /><path className="s" d="M92 26 l16 16 M108 26 l-16 16" />
      <text x="100" y="16" className="t">협력</text>
    </>
  ),
  "의료 모델의 전환": (
    <>
      <g transform="rotate(-28 46 60)">
        <rect className="s f" x="16" y="48" width="60" height="24" rx="12" /><rect className="s ff" x="36" y="48" width="20" height="24" />
        <circle className="k" cx="42" cy="56" r="1" /><circle className="k" cx="50" cy="64" r="1" /><circle className="k" cx="50" cy="56" r="1" /><circle className="k" cx="42" cy="64" r="1" />
      </g>
      <path className="k" d="M84 60 H108" /><path className="k" d="M102 54 l8 6 -8 6" />
      <path className="s" d="M116 64 H134 L140 48 L148 80 L154 60 L158 64 H188" />
      <path className="k d" d="M116 88 H188" />
      <text x="46" y="108" className="t">치유</text><text x="152" y="108" className="t">관리</text>
    </>
  ),
  "비대면 진료 제도화 (2026.12.24 시행)": (
    <>
      <rect className="s f" x="62" y="10" width="62" height="102" rx="11" /><rect className="k w" x="68" y="22" width="50" height="74" rx="3" />
      <P x={93} y={92} s={0.75} f="ff" /><path className="k" d="M86 68 q7 9 14 0" />
      <circle className="k" cx="93" cy="104" r="3" />
      <P x={30} y={108} s={0.85} />
      <path className="k d" d="M40 66 Q52 52 64 58" />
      <text x="160" y="56" className="t">비대면 진료</text>
    </>
  ),
  "AI 시대 의료사회복지사의 과제": (
    <>
      <P x={66} y={104} />
      <path className="s" d="M144 48 V40" /><circle className="s ff" cx="144" cy="37" r="3.5" />
      <rect className="s f" x="128" y="48" width="32" height="24" rx="6" /><circle className="k" cx="138" cy="60" r="2.5" /><circle className="k" cx="150" cy="60" r="2.5" />
      <rect className="s f" x="124" y="76" width="40" height="28" rx="5" /><path className="k" d="M136 88 h16" />
      <path className="s" d="M77 84 Q100 70 124 86" />
      <text x="100" y="30" className="t">함께</text>
    </>
  ),
};
