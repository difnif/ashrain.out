// 사회복지실천론 콘텐츠 카드 그림 — 2D 선 그림(SVG). 카드 색(--tc)을 따라 칠해지고, 다크/라이트 둘 다 보인다.
// 카드 제목 → 그림. 그림이 없는 카드는 이모지 스티커(SilcheonContent.jsx).
// 내용과 어긋나지 않게: 그림 속 글자는 카드에 나온 말만 쓴다.

export const ART_CSS = `
.ar { display: block; width: 100%; max-width: 300px; height: auto; margin: 8px auto 0; overflow: visible; }
.ar .s { fill: none; stroke: var(--tc); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.ar .k { fill: none; stroke: var(--ink); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.ar .f { fill: color-mix(in srgb, var(--tc) 16%, var(--card)); }
.ar .ff { fill: color-mix(in srgb, var(--tc) 38%, var(--card)); }
.ar .d { stroke-dasharray: 5 6; }
.ar .w { fill: var(--card); }
.ar text { font-family: inherit; font-size: 11px; font-weight: 800; fill: var(--ink); text-anchor: middle; }
.ar text.t { fill: var(--tc); }
`;

// 사람 하나(머리 + 몸) — x, y 는 발 기준
export const P = ({ x, y, s = 1, c = "s", f = "f" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle className={`${c} ${f}`} cx="0" cy="-34" r="8" />
    <path className={`${c} ${f}`} d="M-11 0 V-14 Q-11 -24 0 -24 Q11 -24 11 -14 V0 Z" />
  </g>
);

const ART = {
  // ── 모델
  심리사회모델: (
    <>
      <path className="s f" d="M30 98 V74 Q30 66 38 66 H92 Q100 66 100 74 V98 Z" />
      <path className="s" d="M24 98 V80 Q24 74 30 74 M106 98 V80 Q106 74 100 74 M36 98 V104 M94 98 V104" />
      <P x={66} y={88} />
      <path className="k f" d="M92 40 Q88 24 104 22 Q110 10 126 16 Q140 8 150 20 Q166 20 164 34 Q172 46 156 50 Q150 60 134 54 Q120 62 110 52 Q94 54 92 40 Z" />
      <circle className="s w" cx="128" cy="36" r="11" />
      <path className="s" d="M128 29 V36 L122 40 M114 30 l-3 -5 M114 30 l5 -1" />
      <circle className="k" cx="84" cy="60" r="2.5" /><circle className="k" cx="90" cy="53" r="3.5" />
      <P x={172} y={98} s={0.9} f="ff" />
      <text x="128" y="70" className="t">과거 ↺ 지금</text>
    </>
  ),
  인지행동모델: (
    <>
      <path className="s f" d="M40 100 V84 Q28 78 30 60 Q30 30 60 26 Q90 24 94 52 L102 66 L94 68 V80 Q94 88 82 88 H72 V100" />
      <circle className="s w" cx="58" cy="52" r="10" /><circle className="s ff" cx="58" cy="52" r="3" />
      <path className="s" d="M58 38 v4 M58 62 v4 M44 52 h4 M68 52 h4 M48 42 l3 3 M65 59 l3 3 M68 42 l-3 3 M51 59 l-3 3" />
      <path className="k d" d="M108 56 H140" /><path className="k" d="M134 50 l8 6 -8 6" />
      <ellipse className="s ff" cx="158" cy="78" rx="7" ry="11" transform="rotate(-12 158 78)" />
      <ellipse className="s ff" cx="176" cy="58" rx="7" ry="11" transform="rotate(-12 176 58)" />
      <text x="120" y="44">생각 → 행동</text>
    </>
  ),
  문제해결모델: (
    <>
      <path className="s f" d="M20 40 H48 q0 -10 8 -10 q8 0 8 10 H76 V62 q-10 0 -10 8 q0 8 10 8 V100 H20 Z" />
      <path className="s f" d="M84 40 H140 V62 q10 0 10 8 q0 8 -10 8 V100 H112 q0 -10 -8 -10 q-8 0 -8 10 H84 V78 q10 0 10 -8 q0 -8 -10 -8 Z" />
      <path className="s d" d="M150 40 H186 V100 H150 V78 q10 0 10 -8 q0 -8 -10 -8 Z" />
      <text x="48" y="76" className="t">동기 M</text><text x="114" y="74" className="t">능력 C</text><text x="168" y="74" className="t">기회?</text>
      <text x="100" y="20">하나가 막혔을 뿐</text>
    </>
  ),
  "생태체계 관점": (
    <>
      <circle className="s f" cx="100" cy="62" r="54" /><circle className="s w" cx="100" cy="62" r="36" /><circle className="s ff" cx="100" cy="62" r="18" />
      <P x={100} y={74} s={0.62} f="w" />
      <text x="100" y="21" className="t">거시</text><text x="100" y="38">중범위</text><text x="100" y="94">미시</text>
      <circle className="k w" cx="40" cy="30" r="9" /><path className="k" d="M36 30 h8 M40 26 v8" />
      <rect className="k w" x="152" y="22" width="18" height="14" rx="2" /><path className="k" d="M156 22 v-4 h10 v4" />
      <path className="k w" d="M154 96 l8 -10 8 10 Z" />
      <path className="k d" d="M48 36 L70 50 M152 34 L132 48 M156 92 L130 76" />
    </>
  ),
  강점관점: (
    <>
      <P x={70} y={104} s={1.3} />
      <path className="s ff" d="M48 66 q-14 2 -14 18 v14 h20" />
      {[[34, 52], [24, 70], [46, 44]].map(([x, y], i) => <path key={i} className="s ff" d={`M${x} ${y - 7} l2.2 4.6 5 .7 -3.6 3.5 .9 5 -4.5 -2.4 -4.5 2.4 .9 -5 -3.6 -3.5 5 -.7 Z`} />)}
      <circle className="k w" cx="140" cy="56" r="20" /><path className="k" d="M154 70 L172 90" />
      <path className="s ff" d="M140 46 l3 6.2 6.8 1 -4.9 4.8 1.2 6.8 -6.1 -3.2 -6.1 3.2 1.2 -6.8 -4.9 -4.8 6.8 -1 Z" />
      <text x="140" y="108">이미 가진 것</text>
    </>
  ),
  내러티브실천: (
    <>
      <path className="s f" d="M20 92 Q50 80 92 92 V40 Q50 28 20 40 Z" /><path className="s f" d="M164 92 Q134 80 92 92 V40 Q134 28 164 40 Z" />
      <path className="k" d="M34 52 h40 M34 62 h34 M34 72 h40 M110 52 h40 M110 62 h28" />
      <path className="s ff" d="M142 74 l26 -26 6 6 -26 26 -8 2 Z" />
      <path className="k f" d="M150 106 q-8 -18 6 -22 q10 -14 22 -2 q14 4 6 18 q-4 10 -16 6 q-10 6 -18 0 Z" />
      <circle className="k" cx="162" cy="96" r="1.6" /><circle className="k" cx="174" cy="96" r="1.6" />
      <text x="170" y="118">문제(밖으로)</text><text x="56" y="24" className="t">다시 쓰는 이야기</text>
    </>
  ),
  "임파워먼트 모델": (
    <>
      <circle className="s ff" cx="160" cy="26" r="12" /><path className="s" d="M160 6 v-4 M178 26 h4 M174 12 l3 -3 M146 12 l-3 -3" />
      <P x={50} y={104} /><P x={86} y={104} /><P x={122} y={104} />
      <path className="s" d="M61 86 Q68 80 75 86 M97 86 Q104 80 111 86" />
      <path className="k" d="M30 52 Q70 30 108 40" /><path className="k" d="M100 32 l10 8 -12 4" />
      <text x="58" y="34">무력감 → 힘</text>
    </>
  ),
  반억압적실천모델: null, // 아래 이름 맞춤
  "비판적 관점": (
    <>
      <path className="s f" d="M40 52 L100 30 V96 L40 74 Z" /><rect className="s ff" x="24" y="52" width="16" height="22" rx="3" />
      <path className="s" d="M52 76 l8 22 h10 l-6 -18" />
      <path className="k" d="M112 46 q10 16 0 32 M124 38 q18 24 0 48" />
      <path className="s" d="M146 54 q-8 0 -8 8 q0 8 8 8 h6 M160 54 h6 q8 0 8 8 q0 8 -8 8 h-6" /><path className="k" d="M153 50 l3 -8 M157 74 l3 8" />
      <text x="160" y="100">사슬 끊기</text>
    </>
  ),
  트라우마기반실천: (
    <>
      <path className="s f" d="M30 90 Q40 60 70 64 L96 70 Q104 72 100 80 L80 82" /><path className="s f" d="M170 90 Q160 60 130 64 L104 70" />
      <path className="s ff" d="M100 58 Q86 44 86 36 Q86 26 96 26 Q100 26 100 32 Q100 26 104 26 Q114 26 114 36 Q114 44 100 58 Z" />
      <path className="k d" d="M60 30 Q100 -2 140 30" />
      <text x="100" y="110">안전 → 신뢰 → 다시 연결</text>
    </>
  ),
  탈식민주의관점: null,
  그린소셜워크: (
    <>
      <circle className="s f" cx="100" cy="70" r="36" />
      <path className="k" d="M74 58 q10 -6 18 2 q6 8 16 2 M80 84 q12 -4 20 4 q8 6 18 -2" />
      <path className="s" d="M100 34 V14" /><path className="s ff" d="M100 22 Q86 6 74 14 Q86 26 100 22 Z" /><path className="s ff" d="M100 18 Q116 2 128 10 Q116 22 100 18 Z" />
      <path className="s" d="M40 112 Q60 96 80 102 M160 112 Q140 96 120 102" />
      <text x="166" y="46" className="t">환경정의</text>
    </>
  ),
  // ── 사례
  "장민호 씨 이야기": (
    <>
      <path className="s f" d="M14 26 Q40 10 66 22 L72 52 Q50 64 22 56 Z" />
      <path className="s f" d="M84 14 Q120 4 150 18 L148 52 Q120 62 92 50 Z" />
      <path className="s f" d="M118 72 Q140 64 160 74 L166 108 Q142 116 120 104 Z" />
      <path className="k d" d="M46 40 Q80 52 112 34 Q156 46 142 88" />
      <path className="k" d="M136 82 l6 8 5 -9" />
      <circle className="s ff" cx="46" cy="40" r="4" /><circle className="s ff" cx="112" cy="34" r="4" /><circle className="s ff" cx="142" cy="90" r="4" />
      <text x="40" y="76">북한</text><text x="120" y="76" className="t">중국 5년</text><text x="170" y="100">한국 2016</text>
    </>
  ),
  명수네: (
    <>
      <path className="s f" d="M30 104 V56 L80 22 L130 56 V104 Z" /><rect className="s w" x="68" y="76" width="22" height="28" rx="2" />
      <rect className="s ff" x="42" y="62" width="18" height="16" rx="2" /><rect className="s ff" x="100" y="62" width="18" height="16" rx="2" />
      <P x={172} y={104} f="ff" /><rect className="k w" x="182" y="70" width="12" height="16" rx="1.5" /><path className="k" d="M185 75 h6 M185 80 h6" />
      <path className="k d" d="M140 92 H156" /><path className="k" d="M150 86 l7 6 -7 6" />
      <text x="80" y="16" className="t">다시 방문해 발견</text>
    </>
  ),
  // ── 개념
  "사회복지실천의 6체계": (
    <>
      {/* 가운데 클라이언트, 둘레에 다섯 체계 — 선을 먼저 그려 칸 뒤로 숨긴다. 글자는 모두 칸 안에 */}
      {[[100, 16], [166, 46], [144, 100], [56, 100], [34, 46]].map(([x, y], i) => <path key={`l${i}`} className="k d" d={`M100 62 L${x} ${y}`} />)}
      {[[100, 16, "표적", 1], [166, 46, "행동", 1], [144, 100, "의뢰-반응", 2], [56, 100, "전문가집단", 2], [34, 46, "변화매개", 1]].map(([x, y, t, g], i) => (
        <g key={i}>
          <rect className={`s ${g === 2 ? "ff d" : "w"}`} x={x - 30} y={y - 11} width="60" height="22" rx="11" />
          <text x={x} y={y + 4}>{t}</text>
        </g>
      ))}
      <rect className="s ff" x="62" y="48" width="76" height="28" rx="14" />
      <text x="100" y="66" className="t" style={{ fontSize: 12.5 }}>클라이언트</text>
    </>
  ),
  "세계관 축의 이동": (
    <>
      <path className="k" d="M20 92 H178" /><path className="k" d="M172 86 l8 6 -8 6" />
      <path className="s ff" d="M44 50 l4 9 10 1.4 -7.2 7 1.7 10 -8.5 -4.6 -8.5 4.6 1.7 -10 -7.2 -7 10 -1.4 Z" />
      <P x={100} y={82} />
      <path className="s ff" d="M150 80 Q138 60 152 44 Q170 58 158 80 Z" /><path className="s" d="M154 82 V58" />
      <text x="44" y="110">초월자</text><text x="100" y="110">인간</text><text x="154" y="110" className="t">생물종</text>
    </>
  ),
};
ART["반억압적 실천모델"] = (
  <>
    <path className="s f" d="M100 10 L156 26 V58 Q156 94 100 114 Q44 94 44 58 V26 Z" />
    <path className="s w" d="M100 28 L138 39 V60 Q138 84 100 98 Q62 84 62 60 V39 Z" />
    <path className="s ff" d="M100 46 L120 52 V62 Q120 76 100 82 Q80 76 80 62 V52 Z" />
    <text x="100" y="67">개인</text><text x="100" y="95" className="t">문화</text><text x="100" y="111">구조</text>
  </>
);
ART["탈식민주의 관점"] = (
  <>
    <circle className="s f" cx="92" cy="64" r="42" />
    <path className="k" d="M50 64 H134 M92 22 V106 M60 38 Q92 50 124 38 M60 90 Q92 78 124 90" />
    <ellipse className="k" cx="92" cy="64" rx="18" ry="42" />
    <path className="s ff" d="M160 22 q-12 0 -12 12 q0 10 12 24 q12 -14 12 -24 q0 -12 -12 -12 Z" /><circle className="s w" cx="160" cy="34" r="4" />
    <text x="160" y="76" className="t">그 땅의 지식</text>
  </>
);
ART["반억압 실천 — 억압의 세 층(PCS)"] = ART["반억압적 실천모델"];
delete ART.반억압적실천모델;
delete ART.탈식민주의관점;

// map 을 주면 그 과목의 그림만(의료사회복지론 · 장애인복지론은 MedicArt · DisableArt) — 다른 과목 그림이 섞이지 않게
export function artFor(title, map) {
  return (map || ART)[title] || null;
}

export default function Art({ title, map }) {
  const a = artFor(title, map);
  if (!a) return null;
  return <svg className="ar" viewBox="0 0 200 120" role="img" aria-label={`${title} 그림`}>{a}</svg>;
}
