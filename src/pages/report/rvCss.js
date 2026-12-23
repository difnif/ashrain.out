// 학부모 상세 보고서(/r) — 화면 꾸밈. 휴대폰 폭이 기준(넓은 화면에서는 가운데 720px). 한지 · 먹(라이트) / 감지 · 금니(다크) — 격언 그림의 바탕과 같은 결.
// 글자 크기는 .rv 의 font-size(data-fs 1 · 2 · 3)에 맞춰 em 으로 따라간다.
export const RV_CSS = `
.rv { min-height: 100vh; min-height: 100dvh; background: var(--bg); color: var(--ink); font-size: 16px; line-height: 1.6;
  font-family: "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif;
  -webkit-tap-highlight-color: transparent; word-break: keep-all; overflow-wrap: anywhere; }
.rv[data-fs="2"] { font-size: 18px; } .rv[data-fs="3"] { font-size: 20px; }
.rv *, .rv *::before, .rv *::after { box-sizing: border-box; }
.rv-light { --bg:#F3EDE0; --card:#FCF8EE; --card2:#EFE7D4; --ink:#27221B; --mut:#776D5C; --bd:#DCD1BA; --ac:#2F4B76; --acink:#fff; --ju:#A8321F; --gold:#8A6717;
  --ok:#2F6E58; --warn:#9C6D1D; --bad:#A23B2A; --paper:#EFE6D2; --shade: rgba(39,34,27,.14); color-scheme: light; }
.rv-dark { --bg:#12172B; --card:#1A2140; --card2:#232C52; --ink:#EEE7D4; --mut:#A9ABC0; --bd:#303A64; --ac:#EBCB6E; --acink:#1A2140; --ju:#E26A4C; --gold:#EBCB6E;
  --ok:#74D0A0; --warn:#E3B95C; --bad:#F29079; --paper:#1B2340; --shade: rgba(0,0,0,.45); color-scheme: dark; }
.rv button { font: inherit; color: inherit; cursor: pointer; }
.rv h1, .rv h2, .rv h3, .rv h4, .rv p { margin: 0; }
.rv-serif { font-family: "Noto Serif KR", "Nanum Myeongjo", "AppleMyungjo", Batang, serif; }
.rv-wrap { max-width: 720px; margin: 0 auto; padding: 0 16px; }

/* 머리줄 — 제목 · 차례 · 글자 크기 · 밝기, 그 아래 장 고르기 */
.rv-head { position: sticky; top: 0; z-index: 20; background: color-mix(in srgb, var(--bg) 88%, transparent); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--bd); padding-top: env(safe-area-inset-top, 0px); }
.rv-bar { display: flex; align-items: center; gap: 6px; height: 50px; }
.rv-bar h1 { flex: 1; min-width: 0; font-size: 1em; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -.01em; }
.rv-bar h1 small { font-weight: 500; color: var(--mut); font-size: .82em; margin-left: 6px; }
.rv-ib { flex: none; width: 38px; height: 38px; border-radius: 12px; border: 1px solid var(--bd); background: var(--card); display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; padding: 0; }
.rv-ib:active { transform: scale(.94); }
.rv-ib svg { display: block; }
.rv-chips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 0 16px 9px; margin: 0 -16px; scroll-padding: 0 16px; }
.rv-chips::-webkit-scrollbar { display: none; }
.rv-chip { flex: none; border: 1.5px solid var(--bd); background: var(--card); border-radius: 999px; padding: 6px 13px; font-size: 13.5px; font-weight: 700; color: var(--mut); white-space: nowrap; }
.rv-chip[aria-current="true"] { background: var(--ac); border-color: var(--ac); color: var(--acink); }
.rv-prog { height: 2px; background: transparent; }
.rv-prog i { display: block; height: 100%; width: 0; background: var(--ac); transition: width .1s linear; }

/* 장 */
.rv-main { padding-top: 18px; padding-bottom: 110px; }
.rv-ch { scroll-margin-top: 120px; animation: rvIn .35s ease-out both; }
.rv-ch + .rv-ch { margin-top: 44px; padding-top: 30px; border-top: 1px dashed var(--bd); }
@keyframes rvIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.rv-kick { font-size: .78em; font-weight: 800; letter-spacing: .18em; color: var(--ac); }
.rv-h2 { font-size: 1.5em; font-weight: 800; letter-spacing: -.02em; line-height: 1.3; margin: 2px 0 6px !important; }
.rv-lead { color: var(--mut); font-size: .94em; margin-bottom: 16px !important; }
.rv-h3 { font-size: 1.1em; font-weight: 800; margin: 26px 0 10px !important; display: flex; align-items: center; gap: 8px; }
.rv-h3::before { content: ""; width: 4px; height: 1.05em; border-radius: 2px; background: var(--ac); flex: none; }
.rv-card { background: var(--card); border: 1px solid var(--bd); border-radius: 16px; padding: 16px; }
.rv-card + .rv-card { margin-top: 12px; }
.rv-note { color: var(--mut); font-size: .86em; line-height: 1.6; margin-top: 10px !important; }
.rv-p { font-size: 1.02em; line-height: 1.85; }
.rv-p + .rv-p { margin-top: 14px !important; }
.rv-rise { opacity: 0; transform: translateY(10px); transition: opacity .5s ease, transform .5s ease; }
.rv-rise.in { opacity: 1; transform: none; }

/* 한눈에 */
.rv-hero { text-align: center; padding: 6px 0 2px; }
.rv-hero .t { font-size: .82em; letter-spacing: .16em; color: var(--mut); }
.rv-hero .n { font-size: 2em; font-weight: 800; letter-spacing: -.02em; line-height: 1.25; margin-top: 4px !important; }
.rv-hero .n small { font-size: .5em; font-weight: 600; color: var(--mut); margin-left: 6px; }
.rv-hero .p { font-size: .9em; color: var(--mut); }
.rv-pic { position: relative; width: 100%; max-width: 440px; margin: 16px auto 0; aspect-ratio: 1; border-radius: 18px; overflow: hidden; background: var(--paper); box-shadow: 0 10px 30px var(--shade); border: 1px solid var(--bd); }
.rv-pic svg { display: block; width: 100%; height: 100%; }
.rv-pic .go { position: absolute; left: 10px; bottom: 10px; border: 0; border-radius: 999px; padding: 7px 13px; font-size: 13px; font-weight: 800; background: var(--ac); color: var(--acink); box-shadow: 0 2px 10px var(--shade); }
.rv-skel { display: flex; align-items: center; justify-content: center; color: var(--mut); font-size: .9em; }
.rv-nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
.rv-num { background: var(--card); border: 1.5px solid var(--ink); border-radius: 16px; padding: 14px 6px 12px; text-align: center; min-width: 0; }
.rv-num b { display: block; font-size: 2.05em; font-weight: 800; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.rv-num span { display: block; font-size: .8em; color: var(--mut); margin-top: 4px; line-height: 1.35; }
.rv-nums.n3 .rv-num b { font-size: 1.75em; }
.rv-quote { margin-top: 14px; border-left: 4px solid var(--gold); background: var(--card); border-radius: 0 14px 14px 0; padding: 12px 14px; text-align: left; }
.rv-quote b { display: block; font-size: 1.35em; letter-spacing: .08em; }
.rv-quote small { color: var(--mut); font-size: .82em; }
.rv-quote p { margin-top: 6px !important; font-size: .98em; line-height: 1.75; }
.rv-toc { display: grid; gap: 8px; margin-top: 8px; }
.rv-toc button { display: flex; align-items: center; gap: 12px; text-align: left; width: 100%; background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 12px 14px; }
.rv-toc button i { flex: none; width: 30px; height: 30px; border-radius: 10px; background: var(--card2); display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-weight: 800; font-size: .86em; color: var(--ac); }
.rv-toc button b { display: block; font-size: 1em; }
.rv-toc button small { display: block; color: var(--mut); font-size: .82em; line-height: 1.45; }
.rv-toc button em { margin-left: auto; font-style: normal; color: var(--mut); }
.rv-notice { margin-top: 18px; border: 1px dashed var(--bd); border-radius: 14px; padding: 12px 14px; font-size: .86em; line-height: 1.65; color: var(--mut); }
.rv-notice b { color: var(--ink); }

/* 종이 보고서 뒤에 달라진 것 — 더한 글 · 수정 안내 · 고친 숫자 표시 */
.rv-tag { display: inline-block; flex: none; font-size: .74em; font-weight: 800; border-radius: 999px; padding: 2px 9px; white-space: nowrap; background: var(--card2); color: var(--mut); border: 1px solid var(--bd); }
.rv-tag.add { background: var(--ac); border-color: var(--ac); color: var(--acink); }
.rv-tag.fix { background: var(--ju); border-color: var(--ju); color: #fff; }
.rv-fix { display: inline-block; font-style: normal; font-size: 10.5px; font-weight: 800; line-height: 1.5; color: var(--ju); border: 1px solid var(--ju); border-radius: 5px; padding: 0 4px; margin-left: 5px; vertical-align: middle; white-space: nowrap; }
.rv-num span .rv-fix { display: table; margin: 4px auto 0; }
.rv-chg, #rv-opinion { scroll-margin-top: 120px; }
.rv-chg .rv-h3 { margin-top: 22px !important; }
.rv-chgi { display: block; width: 100%; text-align: left; background: var(--card); border: 1.5px solid var(--ac); border-radius: 14px; padding: 12px 14px; }
.rv-chgi .hd, .rv-fixbox .hd, .rv-op .hd, .rv-brief .it .hd { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.rv-chgi .hd b { font-size: 1.02em; } .rv-chgi .hd small, .rv-fixbox .hd small { color: var(--mut); font-size: .8em; }
.rv-chgi .tx { display: block; margin-top: 6px; font-size: .94em; line-height: 1.7; }
.rv-chgi em { display: block; margin-top: 6px; font-style: normal; font-weight: 800; font-size: .86em; color: var(--ac); }
.rv-chgi + .rv-fixbox, .rv-fixbox + .rv-fixbox { margin-top: 10px; }
.rv-fixbox { background: var(--card); border: 1.5px solid var(--ju); border-radius: 14px; padding: 12px 14px; }
.rv-fixbox .tt { margin-top: 7px !important; font-weight: 800; font-size: 1.02em; line-height: 1.5; }
.rv-fixbox .tx { margin-top: 6px !important; font-size: .94em; line-height: 1.75; }
.rv-fixrows { margin-top: 10px; border-top: 1px solid var(--bd); font-size: .9em; }
.rv-fixrows > div { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr); gap: 8px; align-items: baseline; padding: 7px 0; border-bottom: 1px solid var(--bd); }
.rv-fixrows > div.h { color: var(--mut); font-size: .86em; font-weight: 800; padding: 5px 0; }
.rv-fixrows .b { color: var(--mut); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--mut) 55%, transparent); }
.rv-fixrows b { font-variant-numeric: tabular-nums; }
.rv-op .hd b { font-size: 1.08em; font-weight: 800; }
.rv-op .sb { color: var(--mut); font-size: .86em; line-height: 1.6; margin: 4px 0 12px !important; padding-bottom: 10px; border-bottom: 1px dashed var(--bd); }
.rv-op .sb .dt { white-space: nowrap; }
.rv-op.tch { border: 1.5px solid var(--ac); box-shadow: 0 6px 20px var(--shade); }
.rv-opp + .rv-opp { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--bd); }
.rv-opp .lb { display: inline-block; font-size: .8em; font-weight: 800; letter-spacing: .02em; color: var(--mut); border: 1px solid var(--bd); background: var(--card2); border-radius: 7px; padding: 2px 9px; margin-bottom: 7px; }
.rv-opp.main .lb { background: var(--ac); border-color: var(--ac); color: var(--acink); }
.rv-opp.main { border-top: 0; margin-top: 16px; padding: 12px 13px 13px; background: var(--card2); border-radius: 12px; }
.rv-op.why { background: var(--card2); }
.rv-op.why .hd { margin-bottom: 8px; }
.rv-why { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 12px; }
.rv-why li { display: flex; gap: 2px; align-items: flex-start; }
.rv-why li .rv-en { margin-top: .22em; }
.rv-why li div { flex: 1; min-width: 0; }
.rv-why li b { display: block; line-height: 1.5; }
.rv-why li p { margin-top: 3px !important; font-size: .96em; line-height: 1.8; }
.rv-op .tl { margin-top: 14px !important; padding-top: 12px; border-top: 1px dashed var(--bd); font-weight: 700; }
/* 열 때 먼저 뜨는 알림 */
.rv-brief { min-height: 100vh; min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: calc(28px + env(safe-area-inset-top, 0px)) 18px calc(28px + env(safe-area-inset-bottom, 0px)); animation: rvIn .35s ease-out both; }
.rv-brief .in { width: 100%; max-width: 460px; }
.rv-brief .who { font-weight: 800; font-size: 1.02em; } .rv-brief .who small { font-weight: 500; color: var(--mut); font-size: .84em; margin-left: 7px; }
.rv-brief h2 { font-size: 1.62em; font-weight: 800; letter-spacing: -.02em; line-height: 1.32; margin-top: 10px !important; }
.rv-brief .sub { color: var(--mut); font-size: .94em; margin-top: 6px !important; }
.rv-brief .list { display: grid; gap: 10px; margin-top: 18px; }
.rv-brief .it { display: block; width: 100%; text-align: left; background: var(--card); border: 1.5px solid var(--bd); border-radius: 16px; padding: 14px 15px; }
.rv-brief .it.add { border-color: var(--ac); } .rv-brief .it.fix { border-color: var(--ju); }
.rv-brief .it .hd b { font-size: 1.04em; line-height: 1.45; }
.rv-brief .it .tx { display: block; margin-top: 7px; font-size: .95em; line-height: 1.72; }
.rv-brief .it em { display: block; margin-top: 7px; font-style: normal; font-weight: 800; font-size: .86em; color: var(--ac); }
.rv-brief .it.fix em { color: var(--ju); }
.rv-brief .go { display: block; width: 100%; margin-top: 18px; padding: 14px; font-size: 1.02em; border-radius: 14px; }
.rv-brief .ft { text-align: center; color: var(--mut); font-size: .82em; margin-top: 10px !important; }

/* 그림 해설 */
.rv-stage { position: relative; width: 100%; max-width: 420px; margin: 0 auto; aspect-ratio: 1; border-radius: 18px; background: var(--paper); border: 1px solid var(--bd); overflow: hidden; }
.rv-stage > div, .rv-stage > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.rv-stage svg { display: block; width: 100%; height: 100%; }
.mv-svg { width: 100%; height: 100%; } .mv-svg svg { display: block; width: 100%; height: 100%; }
@keyframes mvInk { from { opacity: 0; } to { opacity: 1; } }
@keyframes rvGrow { from { opacity: 0; transform: scale(.9); } to { opacity: 1; transform: none; } }
.rv-grow { animation: rvGrow .6s ease-out both; }
@keyframes rvDash { to { stroke-dashoffset: -24; } }
.rv-hl { fill: none; stroke: var(--ju); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 5 3; animation: rvDash 1.2s linear infinite; }
.rv-hl.soft { stroke-width: 1.4; opacity: .8; }
@keyframes rvWob { 0%, 100% { transform: rotate(0) scale(1); } 25% { transform: rotate(2.2deg) scale(1.015); } 75% { transform: rotate(-2.2deg) scale(.985); } }
.rv-wob { animation: rvWob 2.4s ease-in-out 2; transform-origin: 50% 50%; }
.rv-mline { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 2.2em; margin-top: 10px; font-size: .98em; font-weight: 700; animation: rvIn .25s ease-out both; }
.rv-mline small { color: var(--mut); font-weight: 500; }
.rv-ty { display: inline-block; color: #fff; font-size: .78em; font-weight: 800; border-radius: 999px; padding: 2px 9px; white-space: nowrap; }
.rv-ctl { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.rv-ctl input[type=range] { flex: 1; min-width: 0; accent-color: var(--ac); height: 28px; }
.rv-btn { border: 1.5px solid var(--bd); background: var(--card); border-radius: 12px; padding: 9px 14px; font-weight: 800; font-size: .92em; white-space: nowrap; }
.rv-btn.main { background: var(--ac); border-color: var(--ac); color: var(--acink); }
.rv-btn:active { transform: scale(.97); }
.rv-acc { border: 1px solid var(--bd); border-radius: 14px; background: var(--card); overflow: hidden; }
.rv-acc + .rv-acc { margin-top: 8px; }
.rv-acc > button { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: 0; background: transparent; padding: 13px 14px; font-weight: 800; font-size: 1em; }
.rv-acc > button i { flex: none; width: 26px; height: 26px; border-radius: 50%; border: 1.5px solid var(--ink); display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-size: .82em; }
.rv-acc > button em { margin-left: auto; font-style: normal; color: var(--mut); transition: transform .2s; }
.rv-acc[data-open="1"] > button em { transform: rotate(180deg); }
.rv-acc[data-open="1"] > button i { background: var(--ink); color: var(--bg); }
.rv-acc .body { padding: 0 14px 14px; font-size: .96em; line-height: 1.75; }
.rv-rows { display: grid; gap: 6px; margin-top: 10px; }
.rv-row { display: flex; align-items: center; gap: 9px; width: 100%; text-align: left; border: 1px solid var(--bd); background: var(--bg); border-radius: 11px; padding: 8px 10px; font-size: .92em; }
.rv-row[aria-pressed="true"] { border-color: var(--ju); box-shadow: inset 0 0 0 1px var(--ju); }
.rv-row .k { flex: none; width: 3.9em; font-weight: 800; }
.rv-row .d { flex: 1; min-width: 0; color: var(--mut); font-size: .92em; line-height: 1.4; }
.rv-line { flex: none; width: 46px; height: 12px; }
.rv-line path { stroke: var(--ink); fill: none; stroke-linecap: round; }
.rv-han { font-size: 1.9em; letter-spacing: .1em; font-weight: 700; line-height: 1.3; }
.rv-orig { margin-top: 12px; border-radius: 12px; background: var(--card2); padding: 12px 14px; }
.rv-orig .h { font-size: 1.12em; letter-spacing: .06em; line-height: 1.7; }
.rv-orig .e { color: var(--mut); font-size: .86em; margin-top: 2px !important; }
.rv-orig .m { margin-top: 8px !important; line-height: 1.75; }
.rv-sub { min-height: 4.2em; display: flex; align-items: center; justify-content: center; text-align: center; margin-top: 10px; font-size: 1em; line-height: 1.7; padding: 0 4px; }
.rv-sub span { animation: rvIn .4s ease-out both; }
.rv-lab { display: block; font-size: .8em; font-weight: 800; color: var(--mut); letter-spacing: .04em; margin-bottom: 2px; }

/* 글 · 표 · 막대 */
.rv-sign { margin-top: 18px !important; text-align: right; color: var(--mut); font-size: .92em; }
.rv-mcard { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; align-items: baseline; }
.rv-mcard .m { grid-row: span 2; font-size: 1.5em; font-weight: 800; align-self: center; }
.rv-mcard .v b { font-size: 1.2em; } .rv-mcard .v span { color: var(--mut); font-size: .9em; margin-left: 4px; }
.rv-mcard .w { color: var(--mut); font-size: .9em; line-height: 1.6; }
.rv-ucard h4 { font-size: 1.1em; font-weight: 800; }
.rv-ucard .meta { color: var(--mut); font-size: .84em; margin-top: 2px !important; }
.rv-dl { display: grid; gap: 10px; margin-top: 12px; }
.rv-dl div { border-left: 3px solid var(--bd); padding-left: 11px; }
.rv-dl div.good { border-color: var(--ok); } .rv-dl div.fix { border-color: var(--warn); } .rv-dl div.next { border-color: var(--ac); }
.rv-dl dt { font-size: .8em; font-weight: 800; color: var(--mut); } .rv-dl dd { margin: 1px 0 0; line-height: 1.75; }
.rv-en { display: inline-flex; width: 1.55em; height: 1.55em; border-radius: 50%; background: var(--ink); color: var(--bg); font-size: .8em; align-items: center; justify-content: center; margin-right: 8px; flex: none; }
.rv-list { display: grid; gap: 0; }
.rv-li { padding: 11px 0; border-top: 1px solid var(--bd); }
.rv-li:first-child { border-top: 0; padding-top: 2px; }
.rv-li .top { display: flex; align-items: baseline; gap: 8px; }
.rv-li .top b { flex: 1; min-width: 0; font-size: .98em; line-height: 1.45; }
.rv-li .top span { flex: none; font-variant-numeric: tabular-nums; font-weight: 800; }
.rv-li .top span small { font-weight: 500; color: var(--mut); margin-left: 3px; }
.rv-li .sub { color: var(--mut); font-size: .82em; }
.rv-bar2 { height: 8px; border-radius: 99px; background: var(--card2); overflow: hidden; margin-top: 6px; }
.rv-bar2 i { display: block; height: 100%; border-radius: 99px; background: var(--ac); width: 0; transition: width .8s cubic-bezier(.2,.7,.2,1); }
.rv-bar2.bad i { background: var(--bad); }
.rv-strip { display: flex; height: 30px; border-radius: 9px; overflow: hidden; border: 1px solid var(--bd); }
.rv-strip i { display: flex; align-items: center; justify-content: center; font-style: normal; font-size: 11px; font-weight: 800; color: #fff; min-width: 0; overflow: hidden; white-space: nowrap; }
.rv-lg { display: grid; grid-template-columns: 1fr 1fr; gap: 5px 14px; margin-top: 10px; font-size: .84em; }
.rv-lg span { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rv-lg i { flex: none; width: 11px; height: 11px; border-radius: 3px; }
.rv-lg em { font-style: normal; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rv-lg b { flex: none; font-variant-numeric: tabular-nums; }
.rv-lg b.up { color: var(--bad); }
.rv-srow { display: grid; grid-template-columns: 4.4em 1fr; align-items: center; gap: 8px; margin-top: 8px; font-size: .84em; font-weight: 800; }
.rv-chart { color: var(--ink); } .rv-chart svg { display: block; width: 100%; height: auto; }
.rv-flow { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 8px; }
.rv-flow div { background: var(--card2); border-radius: 12px; padding: 10px; }
.rv-flow div i { font-style: normal; font-size: .74em; font-weight: 800; color: var(--ac); }
.rv-flow div b { display: block; font-size: 1.4em; line-height: 1.2; } .rv-flow div span { font-size: .8em; color: var(--mut); line-height: 1.45; display: block; }
.rv-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.rv-fc { background: var(--card2); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.rv-fc b { display: block; font-size: .94em; line-height: 1.4; } .rv-fc small { color: var(--mut); font-size: .8em; }
.rv-fc .ar { display: flex; align-items: baseline; gap: 5px; margin-top: 4px; flex-wrap: wrap; } .rv-fc .ar em { font-style: normal; font-size: 1.35em; font-weight: 800; } .rv-fc .ar em.up { color: var(--ok); }
.rv-th { font-size: 1.04em; font-weight: 800; margin: 18px 0 6px !important; }

/* 풀이 발췌 */
.rv-filter { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px 12px; padding: 0 16px; }
.rv-filter::-webkit-scrollbar { display: none; }
.rv-ex { margin: 0; background: var(--card); border: 1px solid var(--bd); border-radius: 16px; overflow: hidden; }
.rv-exs, .rv-excol { display: flex; flex-direction: column; gap: 14px; }
.rv-excols { display: flex; gap: 14px; align-items: flex-start; }      /* 넓은 화면에서만 그려진다 — 세로로 긴 발췌 두 단 */
.rv-excol { flex: 1 1 0; min-width: 0; }
.rv-ex figcaption { display: flex; align-items: baseline; gap: 7px; padding: 11px 13px 9px; font-size: .86em; line-height: 1.45; }
.rv-ex figcaption .no { font-weight: 800; flex: none; white-space: nowrap; }
.rv-ex figcaption .rv-ty { flex: none; }
.rv-ex figcaption .src { color: var(--mut); min-width: 0; display: flex; gap: 5px; flex: 1; }
.rv-ex figcaption .src .t { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }   /* 프린트 제목은 두 줄까지(「1회」 「2회」가 잘리지 않게) */
.rv-ex figcaption .src .lb { flex: none; white-space: nowrap; font-weight: 700; }
.rv-ex .im { display: block; width: 100%; border: 0; padding: 0 0 30px; background: #fff; position: relative; min-height: 80px; }   /* 아래 띠: 「크게 보기」가 풀이(답칸)를 가리지 않게 그림 밖에 둔다 */
.rv-ex .im { cursor: zoom-in; }
.rv-ex .im img { display: block; width: 100%; height: auto; max-height: 78vh; object-fit: contain; }
.rv-dark .rv-ex .im img, .rv-dark .rv-mp img { filter: brightness(.9); }
.rv-dark .rv-ex .im { background: #e6e6e6; }
.rv-ex .im .zoom { position: absolute; right: 8px; bottom: 5px; background: rgba(20,20,20,.62); color: #fff; border-radius: 999px; padding: 3px 9px; font-size: 11.5px; font-weight: 700; line-height: 1.25; }
.rv-ex .cap { padding: 11px 14px 13px; line-height: 1.75; }
.rv-ex .tn { margin: 0 12px 12px; padding: 9px 12px; border-left: 3px solid var(--ink); background: var(--card2); border-radius: 0 10px 10px 0; font-size: .92em; line-height: 1.7; }
.rv-ex .tn i { display: block; font-style: normal; font-weight: 800; font-size: .82em; color: var(--mut); }
.rv-mps { display: flex; gap: 10px; overflow-x: auto; margin: 0 -16px; padding: 2px 16px 8px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.rv-mps::-webkit-scrollbar { display: none; }
.rv-mp { flex: none; width: 62%; max-width: 280px; scroll-snap-align: center; background: var(--card); border: 1px solid var(--bd); border-radius: 14px; overflow: hidden; padding: 0; text-align: left; }
.rv-mp .ph { display: block; width: 100%; aspect-ratio: 210/250; overflow: hidden; background: #fff; }
.rv-mp img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.rv-mp .tx { display: block; padding: 9px 11px 11px; }
.rv-mp b { display: block; font-size: .92em; line-height: 1.4; } .rv-mp small { color: var(--mut); font-size: .8em; display: block; }
.rv-pl { padding: 13px 14px; }
.rv-pl .top { display: flex; gap: 10px; align-items: flex-start; }
.rv-pl .top div { flex: 1; min-width: 0; } .rv-pl .top b { display: block; line-height: 1.45; } .rv-pl .top small { color: var(--mut); font-size: .82em; }
.rv-pl .rt { flex: none; text-align: right; font-variant-numeric: tabular-nums; }
.rv-pl .rt b { font-size: 1.25em; } .rv-pl .rt small { display: block; color: var(--mut); font-size: .78em; }
.rv-pl .rt em { font-style: normal; color: var(--ok); font-weight: 800; font-size: .86em; display: block; }
.rv-pl .nt { margin-top: 9px !important; padding-top: 9px; border-top: 1px dashed var(--bd); font-size: .94em; line-height: 1.75; }
.rv-gd b { display: flex; gap: 9px; align-items: center; font-size: 1.02em; } .rv-gd p { margin-top: 6px !important; line-height: 1.75; font-size: .96em; }
.rv-rs b { font-size: 1.02em; line-height: 1.5; } .rv-rs p { margin-top: 6px !important; line-height: 1.75; font-size: .95em; } .rv-rs .ap { color: var(--ok); } .rv-rs .ct { color: var(--mut); font-size: .8em; overflow-wrap: anywhere; }

/* 장 넘기기 · 맨 위로 · 꼬리 */
.rv-nav { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 34px; }
.rv-nav button { border: 1.5px solid var(--bd); background: var(--card); border-radius: 14px; padding: 12px 14px; text-align: left; min-width: 0; }
.rv-nav button:last-child { text-align: right; }
.rv-nav button.next { background: var(--ac); border-color: var(--ac); color: var(--acink); }
.rv-nav button small { display: block; font-size: .76em; opacity: .8; } .rv-nav button b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rv-nav span { display: block; }
.rv-fab { position: fixed; right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(18px + env(safe-area-inset-bottom, 0px)); z-index: 30; width: 48px; height: 48px; border-radius: 50%; border: 0;
  background: var(--ac); color: var(--acink); box-shadow: 0 6px 18px var(--shade); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transform: translateY(12px); transition: opacity .25s, transform .25s; padding: 0; }
.rv-fab.on { opacity: 1; pointer-events: auto; transform: none; }
.rv-foot { margin-top: 36px; padding-top: 16px; border-top: 1px solid var(--bd); color: var(--mut); font-size: .8em; line-height: 1.7; text-align: center; }

/* 차례 창 */
.rv-ov { position: fixed; inset: 0; z-index: 50; background: rgba(10,10,14,.5); display: flex; align-items: flex-end; justify-content: center; animation: rvFade .2s ease-out both; }
@keyframes rvFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes rvUp { from { transform: translateY(40px); opacity: .4; } to { transform: none; opacity: 1; } }
.rv-sheet { width: 100%; max-width: 720px; max-height: 86vh; overflow-y: auto; background: var(--bg); border-radius: 20px 20px 0 0; padding: 8px 16px calc(18px + env(safe-area-inset-bottom, 0px)); animation: rvUp .25s ease-out both; }
.rv-sheet .grip { width: 44px; height: 5px; border-radius: 99px; background: var(--bd); margin: 4px auto 10px; }
.rv-sheet h3 { font-size: 1.1em; font-weight: 800; display: flex; align-items: center; }
.rv-sheet h3 button { margin-left: auto; }
.rv-seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 3px; background: var(--card2); border-radius: 12px; padding: 3px; margin-top: 8px; }
.rv-seg button { border: 0; background: transparent; border-radius: 9px; padding: 9px 4px; font-weight: 800; font-size: .9em; color: var(--mut); }
.rv-seg button[aria-pressed="true"] { background: var(--card); color: var(--ink); box-shadow: 0 1px 3px var(--shade); }
.rv-set { font-size: .8em; font-weight: 800; color: var(--mut); margin-top: 14px !important; }
.rv-tocl { display: grid; gap: 6px; margin-top: 8px; }
.rv-tocl .it { display: flex; align-items: center; gap: 4px; background: var(--card); border: 1px solid var(--bd); border-radius: 12px; }
.rv-tocl .it > button { flex: 1; min-width: 0; text-align: left; border: 0; background: transparent; padding: 11px 12px; font-weight: 800; }
.rv-tocl .it > button small { display: block; font-weight: 500; color: var(--mut); font-size: .8em; }
.rv-tocl .it[data-off="1"] > button { opacity: .45; text-decoration: line-through; }
.rv-tocl label { flex: none; display: flex; align-items: center; gap: 5px; padding: 8px 12px; font-size: .8em; color: var(--mut); }
.rv-tocl input { width: 20px; height: 20px; accent-color: var(--ac); }

/* 그림 크게 보기 */
.rv-lb { position: fixed; inset: 0; z-index: 60; background: rgba(8,8,10,.94); display: flex; flex-direction: column; animation: rvFade .2s ease-out both; }
.rv-lb .tb { flex: none; display: flex; align-items: center; gap: 8px; padding: calc(8px + env(safe-area-inset-top, 0px)) 10px 8px 14px; color: #fff; }
.rv-lb .tb .tt { flex: 1; min-width: 0; font-size: 13px; opacity: .78; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rv-lb .tb .pc { min-width: 3.2em; text-align: center; font-size: 12.5px; opacity: .8; font-variant-numeric: tabular-nums; }
.rv-lb .tb button { flex: none; width: 40px; height: 40px; border-radius: 50%; border: 0; background: rgba(255,255,255,.16); color: #fff; font-size: 19px; line-height: 1; }
.rv-lb .tb button:disabled { opacity: .35; }
.rv-lb .sc { flex: 1; min-height: 0; overflow: auto; display: flex; -webkit-overflow-scrolling: touch; touch-action: pan-x pan-y pinch-zoom; }
.rv-lb img { display: block; flex: none; margin: auto; max-width: none; background: #fff; cursor: zoom-in; -webkit-user-drag: none; user-select: none; }
.rv-lb img.pre { max-width: 100%; max-height: 100%; }                 /* 크기를 알기 전 */
.rv-lb img.out { cursor: zoom-out; }
.rv-lb .cp { color: #fff; font-size: 14px; line-height: 1.6; padding: 10px 16px calc(14px + env(safe-area-inset-bottom, 0px)); background: rgba(0,0,0,.5); max-height: 30vh; overflow: auto; }
.rv-lb .cp small { display: block; opacity: .7; }

/* 상태 화면 */
.rv-state { min-height: 70vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px; padding: 24px; }
.rv-state b { font-size: 1.2em; } .rv-state p { color: var(--mut); line-height: 1.7; max-width: 30em; }
.rv-spin { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--bd); border-top-color: var(--ac); animation: rvSpin .8s linear infinite; }
@keyframes rvSpin { to { transform: rotate(360deg); } }
@media (min-width: 640px) { .rv-two { gap: 12px; } .rv-mp { width: 38%; }
  .rv-ex.solo .im img { max-height: 62vh; } }
@media (prefers-reduced-motion: reduce) { .rv *, .rv *::before, .rv *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } .rv-rise { opacity: 1; transform: none; } }
@media print { .rv-head, .rv-fab, .rv-nav, .rv-ov, .rv-lb, .rv-ex .im .zoom { display: none !important; } .rv { background: #fff; } .rv-ex .im { padding-bottom: 0; } .rv-ex, .rv-card { break-inside: avoid; } }
`;
