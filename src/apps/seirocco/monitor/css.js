// 시록고 · 강의실 모니터 — 모양(가로 화면, 한지 · 먹). 글자 크기는 화면 높이(vh)로 — 멀리서도 읽히게.
export const MON_CSS = `
.mv{position:fixed;inset:0;z-index:50;overflow:hidden;color:#2A2520;user-select:none;-webkit-user-select:none;
  background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.35),transparent 60%),radial-gradient(ellipse at 80% 90%,rgba(120,90,40,.10),transparent 55%),#EFE6D2;
  font-family:var(--font-serif,"Noto Serif KR","Noto Serif CJK KR",serif);--pic:min(76vh,52vw)}
.mv.mv-nocursor{cursor:none}
.mv-stage{position:absolute;inset:0}
.mv-svg{width:100%;height:100%}
.mv-svg svg{display:block;width:100%;height:100%}
.mv-dim{color:#6B6157}
.mv-paused *{animation-play-state:paused!important}
@keyframes mvInk{from{opacity:0}to{opacity:1}}
@keyframes mvFade{from{opacity:0}to{opacity:1}}
@keyframes mvUp{from{opacity:0;transform:translateY(1.2vh)}to{opacity:1;transform:none}}
@keyframes mvGrow{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
.mv-fade{position:absolute;inset:0;animation:mvFade .9s ease-out both}

/* 격언 영상 */
.mv-video{display:flex;align-items:center;justify-content:center}
.mv-vpic{width:var(--pic);height:var(--pic);margin-top:-9vh;transition:transform 1.1s ease;border-radius:1.2vh;overflow:hidden;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-kb{width:100%;height:100%;transform-origin:50% 60%;transition:transform 1.2s ease}
.k-story .mv-kb{transform:scale(1.05);transition:transform var(--kb) linear}
.k-meaning .mv-vpic{transform:translateX(-23vw) scale(.88)}
.mv-vtitle{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#EFE6D2;opacity:0;transition:opacity 1s ease;pointer-events:none}
.k-title .mv-vtitle{opacity:1}
.mv-vtitle b{font-size:15vh;letter-spacing:.12em;line-height:1.1;animation:mvUp 1.4s ease-out both}
.mv-vtitle span{font-size:5vh;margin-top:2vh;color:#6B6157;letter-spacing:.3em;animation:mvUp 1.4s .4s ease-out both}
.mv-vtitle p{font-size:2.6vh;margin-top:3vh;color:#8a7e6e;animation:mvUp 1.4s .8s ease-out both}
.mv-mean{position:absolute;right:5vw;top:50%;width:40vw;transform:translateY(-58%);opacity:0;transition:opacity .9s ease .3s;pointer-events:none}
.k-meaning .mv-mean{opacity:1}
.mv-mean p{font-size:2.9vh;line-height:1.75;margin:0 0 1.6vh}
.mv-han{font-size:4.2vh!important;line-height:1.6!important;letter-spacing:.06em}
.mv-sub{position:absolute;left:6vw;right:6vw;bottom:3.5vh;min-height:11vh;display:flex;align-items:center;justify-content:center;text-align:center}
.mv-subline{margin:0;font-size:3.7vh;line-height:1.5;animation:mvUp .7s ease-out both;max-width:80vw;word-break:keep-all}
.mv-subline.kid{font-weight:700;font-size:4.1vh}
.mv-subline.kid small{display:block;font-size:2.2vh;font-weight:400;color:#A8321F;letter-spacing:.3em;margin-bottom:.6vh}
.k-meaning .mv-sub{opacity:0}

/* 정보판 */
.mv-board{position:absolute;inset:0;display:flex;align-items:center;gap:4vw;padding:0 5vw}
.mv-bpic{flex:0 0 var(--pic);height:var(--pic);border-radius:1.2vh;overflow:hidden;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-btext{flex:1;min-width:0;max-height:88vh;overflow:hidden}
.mv-btitle{display:flex;align-items:baseline;flex-wrap:wrap;gap:1.4vh 2vh}
.mv-btitle b{font-size:8vh;line-height:1.1;letter-spacing:.06em}
.mv-btitle span:not(.mv-ty):not(.mv-pinmark){font-size:3.4vh;color:#6B6157;letter-spacing:.2em}
.mv-bsrc{font-size:2.3vh;color:#8a7e6e;margin:1vh 0 2.2vh}
.mv-bstory{font-size:2.7vh;line-height:1.75;margin:0 0 2vh;word-break:keep-all}
.mv-blbl{font-size:1.9vh;letter-spacing:.3em;color:#A8321F;margin:0 0 .4vh}
.mv-bkid{font-size:3.3vh;line-height:1.6;font-weight:700;margin:0 0 2.4vh;word-break:keep-all}
.mv-borig{border-top:1px solid rgba(42,37,32,.2);padding-top:1.6vh}
.mv-borig p{font-size:2.1vh;line-height:1.7;margin:0 0 .8vh}
.mv-borig .mv-han{font-size:3vh!important}
.mv-ty{display:inline-block;color:#fff;font-family:system-ui,sans-serif;font-size:1.8vh;font-weight:800;border-radius:999px;padding:.3vh 1.2vh;vertical-align:.3vh}
.mv-ty.big{font-size:2.4vh}
.mv-pinmark{font-family:system-ui,sans-serif;font-size:1.8vh;font-weight:800;color:#A8321F;border:2px solid #A8321F;border-radius:999px;padding:.2vh 1.2vh}

/* 원(모드 1) */
.mv-ringshow{display:flex;align-items:center;justify-content:center;gap:3vw}
.mv-rbig{width:min(80vh,50vw);height:min(80vh,50vw);margin-top:-5vh}
.mv-ring{position:relative;width:100%;height:100%}
.mv-ring>.mv-svg{position:absolute;inset:0}
.mv-grow{animation:mvGrow .55s ease-out both}
.mv-rside{width:22vw;display:flex;flex-direction:column;align-items:flex-end;gap:1.4vh;margin-top:-5vh}
.mv-rside.right{align-items:flex-start}
.mv-rside p{margin:0;font-size:2.4vh}
.mv-mline{display:flex;align-items:center;gap:1.4vh;font-size:3.2vh;animation:mvFade .2s ease-out both}
.mv-kind{font-size:3vh!important;font-weight:700;opacity:0;transition:opacity 1s ease}
.mv-kind.on{opacity:1}
.mv-stamp{display:inline-flex;flex-direction:column;align-items:center;background:#A8321F;color:#EFE6D2;border-radius:.6vh;padding:1vh .9vh;gap:.2vh}
.mv-stamp b{font-size:3.6vh;line-height:1.1}
.mv-legend{position:absolute;left:0;right:0;bottom:2.6vh;display:flex;flex-wrap:wrap;justify-content:center;gap:.6vh 2vh;font-size:1.9vh;font-family:system-ui,sans-serif}
.mv-legend i{display:inline-block;width:1.4vh;height:1.4vh;border-radius:50%;margin-right:.6vh;vertical-align:-.15vh}

/* 원(모드 1) v2 — 원 왼쪽 크게, 오른쪽에 설명(소개 → 한 달씩 → 읽는 법 → 마무리) */
.mv-ringshow2{display:flex;align-items:center;justify-content:center;gap:4vw;padding:0 5vw 5vh}
.mv-ringshow2.flip{flex-direction:row-reverse}
.mv-ringshow2 .mv-rbig{position:relative;flex:0 0 min(76vh,46vw);height:min(76vh,46vw);margin-top:0}
.mv-rpanel2{flex:1;min-width:0;max-width:44vw}
.mv-seal{position:absolute;right:4%;bottom:6%;transform:scale(.62);transform-origin:bottom right}
/* 설명 조각 — 들어올 때 살짝 떠오름 */
.mv-say{animation:mvSay .8s ease-out both}
@keyframes mvSay{from{opacity:0;transform:translateY(1.6vh);filter:blur(2px)}to{opacity:1;transform:none;filter:none}}
.mv-say>*{margin:0 0 1.6vh}
.mv-say-tag{display:flex;align-items:center;gap:1.2vh;font-family:system-ui,sans-serif;font-size:1.9vh;color:#6B6157}
.mv-say-tag span{background:#2A2520;color:#EFE6D2;border-radius:999px;padding:.3vh 1.2vh;font-weight:800;letter-spacing:.1em}
.mv-say-big{font-size:6vh;font-weight:700;line-height:1.2;letter-spacing:.02em}
.mv-say-big small{font-size:3vh;font-weight:500;color:#6B6157}
.mv-say-big.han{font-size:7vh;letter-spacing:.06em}
.mv-say-sub{font-size:2.6vh;color:#6B6157}
.mv-say-p{font-size:2.9vh;line-height:1.65;word-break:keep-all}
.mv-say-row{display:flex;align-items:center;gap:1.6vh;font-size:2.9vh;line-height:1.5;word-break:keep-all}
.mv-say-row.wrap{flex-wrap:wrap}
.mv-say-row.num b{font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
.mv-say-row.num>b{font-size:4.2vh;min-width:9vh}
.mv-say-note{font-size:2.2vh;color:#8A5A00;background:#F6E3A8;border-radius:.8vh;padding:.6vh 1.2vh;display:inline-block}
.mv-say-cnt{display:inline-flex;align-items:center;gap:.8vh;font-size:2.8vh;margin-right:2vh}
.mv-say-arrow{font-size:2.4vh;color:#A8321F;letter-spacing:.2em}
.mv-say-arrow::before{content:"↓ "}
.mv-say-list{list-style:none;padding:0;margin:0;counter-reset:g}
.mv-say-list li{counter-increment:g;display:grid;grid-template-columns:5vh 1fr;column-gap:1.4vh;margin:0 0 2.2vh;animation:mvSay .8s ease-out both}
.mv-say-list li::before{content:counter(g);grid-row:span 2;display:flex;align-items:center;justify-content:center;width:4.4vh;height:4.4vh;border-radius:50%;background:#2A2520;color:#EFE6D2;font-family:system-ui,sans-serif;font-weight:800;font-size:2.2vh}
.mv-say-list b{font-size:3.2vh}
.mv-say-list span{font-size:2.3vh;color:#6B6157}
.mv-lines{width:9vh;height:2vh;flex:0 0 9vh}

/* 원 + 격언(모드 3) */
.mv-card{display:flex;align-items:center;gap:4vw;padding:0 5vw 4vh}
.mv-card.flip{flex-direction:row-reverse}
.mv-cpic{flex:0 0 var(--pic);height:var(--pic);border-radius:1.2vh;overflow:hidden;background:#EFE6D2;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-ctext{flex:1;min-width:0}
.mv-zoom{width:100%;height:100%;transform-origin:50% 50%;transition:transform 2.4s cubic-bezier(.45,0,.2,1)}
.mv-chead{display:flex;align-items:center;gap:2vh;margin-bottom:3vh}
.mv-chead p{margin:0;font-size:2.4vh}
.mv-ctext>p{font-size:2.4vh;margin:1.2vh 0 0}
.mv-cgy{opacity:.0;transition:opacity 1.2s ease}
.mv-cgy.on{opacity:1}
.mv-cgy>p:first-child{font-size:2.2vh;margin:0 0 1vh}

/* 시계(12시간제) — 모드 4 정적 · 5 동적: 숫자의 한가운데가 자리, 날짜 줄은 밑에 매달림 */
.mv-clockshow{position:absolute;inset:0}
.mv-cart{position:absolute;inset:0}
.mv-cart svg{display:block;width:100%;height:100%}
.mv-cdig{position:absolute;width:0;height:0;z-index:1;pointer-events:none;transition:left 2.8s cubic-bezier(.45,0,.2,1),top 2.8s cubic-bezier(.45,0,.2,1)}
.mv-cdig-in{position:absolute;left:0;top:0}
.mv-cdig.drift .mv-cdig-in{animation:mvDriftA 47s ease-in-out infinite alternate}
.mv-hm{position:absolute;left:0;top:0;transform:translate(-50%,-50%);margin:0;white-space:nowrap;font-family:system-ui,"Noto Sans KR",sans-serif;font-variant-numeric:tabular-nums;
  font-size:var(--dig,min(44vh,23vw));font-weight:800;line-height:.9;letter-spacing:-.03em;color:#2A2520;
  text-shadow:0 0 .03em #EFE6D2,0 0 .07em rgba(239,230,210,.85);transition:font-size 2.4s ease}
.mv-cinfo{position:absolute;left:0;top:calc(var(--dig,min(44vh,23vw)) * .5);transform:translateX(-50%);margin:0;white-space:nowrap;padding:.3vh 1.6vh;border-radius:999px;
  background:rgba(239,230,210,.88);font-family:system-ui,"Noto Sans KR",sans-serif;font-size:min(2.8vh,1.55vw);font-weight:600;color:#6B6157;letter-spacing:.14em;transition:top 2.4s ease}
.mv-clockgy{position:absolute;inset:0}
.mv-ktitle{position:absolute;z-index:2;opacity:0;transform:translateY(1.2vh);transition:opacity 1.4s ease,transform 1.4s ease}
.mv-ktitle.on{opacity:1;transform:none}
.mv-ktitle b{display:block;font-size:min(10vh,5.6vw);line-height:1.05;letter-spacing:.06em;color:#2A2520;text-shadow:0 0 .1em #EFE6D2,0 0 .25em #EFE6D2}
.mv-ktitle span{display:block;margin-top:.9vh;font-size:min(3vh,1.7vw);color:#6B6157;letter-spacing:.32em;text-shadow:0 0 .4em #EFE6D2}
.mv-kmean{position:absolute;z-index:2;opacity:0;transform:translateY(1.2vh);transition:opacity 1.4s ease .9s,transform 1.4s ease .9s}
.mv-kmean.on{opacity:1;transform:none}
.mv-kmean p{display:inline-block;margin:0;padding:1.3vh 2vh;border-radius:1.2vh;background:rgba(239,230,210,.9);box-shadow:0 .2vh 1.6vh rgba(60,40,10,.10);
  font-size:min(3.3vh,1.85vw);line-height:1.62;font-weight:500;color:#2A2520;word-break:keep-all;text-align:inherit}
.mv-kmean[data-len="m"] p{font-size:min(2.95vh,1.65vw)}
.mv-kmean[data-len="l"] p{font-size:min(2.6vh,1.45vw);line-height:1.55}
.mv-kmean[style*="center"]{display:flex;justify-content:center}
.mv-drift{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.mv-drift.d1{animation-name:mvDriftB;animation-duration:38s}
.mv-drift.d2{animation-name:mvDriftC;animation-duration:53s}
.mv-drift.d3{animation-name:mvDriftB;animation-duration:61s;animation-delay:-20s}
@keyframes mvDriftA{0%{transform:translate(0,0)}33%{transform:translate(1.8vw,-1.4vh)}66%{transform:translate(-1.4vw,1.2vh)}100%{transform:translate(1vw,1.8vh)}}
@keyframes mvDriftB{0%{transform:translate(0px,0px)}50%{transform:translate(-26px,14px)}100%{transform:translate(18px,-16px)}}
@keyframes mvDriftC{0%{transform:translate(0px,0px)}50%{transform:translate(20px,-10px)}100%{transform:translate(-16px,8px)}}
.mv-topclock{position:absolute;left:50%;top:3.4vh;transform:translateX(-50%);display:flex;align-items:baseline;gap:1.2vh;padding:.6vh 2.4vh;border-radius:999px;
  background:rgba(239,230,210,.86);box-shadow:0 .2vh 1.2vh rgba(60,40,10,.12);font-family:system-ui,"Noto Sans KR",sans-serif;font-variant-numeric:tabular-nums;z-index:2}
.mv-topclock span{font-size:2.6vh;font-weight:700;color:#A8321F;letter-spacing:.12em}
.mv-topclock b{font-size:5.4vh;font-weight:800;line-height:1.1}
.mv-withclock .mv-stage{top:12.5vh}
.mv-withclock{--pic:min(68vh,48vw)}
.mv-withclock .mv-bar{top:auto;bottom:1.6vh}
.mv-withclock .mv-rbig{width:min(72vh,46vw);height:min(72vh,46vw)}

/* 녹음 모드 */
.mv-rec{position:absolute;inset:0;display:flex;align-items:center;gap:3.5vw;padding:0 4vw}
.mv-rpic{position:relative;flex:0 0 min(70vh,40vw);height:min(70vh,40vw);border-radius:1.2vh;overflow:hidden;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-rcutk{position:absolute;left:1.6vh;top:1.4vh;margin:0;font-family:system-ui,sans-serif;font-size:2vh;font-weight:800;color:#A8321F;background:rgba(239,230,210,.9);border-radius:999px;padding:.3vh 1.4vh}
.mv-rpanel{flex:1;min-width:0;font-family:system-ui,"Noto Sans KR",sans-serif}
.mv-rhead{display:flex;align-items:center;gap:1.2vh;margin-bottom:2vh;font-size:2vh}
.mv-rhead b{font-size:2.4vh}
.mv-recdot{width:1.6vh;height:1.6vh;border-radius:50%;background:#bbb}
.mv-recdot[data-on="1"]{background:#C8452D;box-shadow:0 0 0 .5vh rgba(200,69,45,.25);animation:mvBlink 1s infinite}
@keyframes mvBlink{50%{opacity:.35}}
.mv-rpanel .mv-btitle{font-family:var(--font-serif,"Noto Serif KR",serif)}
.mv-rpanel .mv-btitle b{font-size:6vh}
.mv-rcuts{display:flex;flex-wrap:wrap;gap:.8vh;margin:1.6vh 0 2.2vh}
.mv-rcut{font:inherit;font-size:1.8vh;border:1.5px solid rgba(42,37,32,.25);background:transparent;color:#2A2520;border-radius:999px;padding:.4vh 1.4vh;cursor:pointer}
.mv-rcut.ok{background:#5E8C4A;border-color:#5E8C4A;color:#fff}
.mv-rcut.cur{outline:3px solid #A8321F;outline-offset:2px}
.mv-rlbl{margin:0 0 .6vh;font-size:1.8vh;color:#A8321F;letter-spacing:.2em}
.mv-rtext{margin:0 0 1.2vh;font-family:var(--font-serif,"Noto Serif KR",serif);font-size:4vh;line-height:1.55;word-break:keep-all}
.mv-rshown{margin:0 0 1vh;font-size:1.9vh;color:#6B6157;line-height:1.5}
.mv-rwarn{margin:.8vh 0;font-size:2vh;color:#8A5A00;background:#F6E3A8;border-radius:.8vh;padding:.6vh 1.2vh}
.mv-rmeter{height:1.2vh;border-radius:999px;background:rgba(42,37,32,.12);overflow:hidden;margin:1.6vh 0}
.mv-rmeter i{display:block;height:100%;width:0;background:#5E8C4A;transition:width .06s linear}
.mv-rmeter i[data-hot="1"]{background:#C8452D}
.mv-racts{display:flex;align-items:center;gap:1.2vh;margin-top:1.2vh;flex-wrap:wrap}
.mv-big{font:inherit;font-size:2.8vh;font-weight:800;border:0;border-radius:1.2vh;padding:1.6vh 3vh;background:#2A2520;color:#EFE6D2;cursor:pointer}
.mv-big.rec{background:#C8452D}
.mv-big.go{background:#5E8C4A}
.mv-big:disabled{opacity:.35;cursor:default}
.mv-big small{font-size:2vh;font-weight:600;margin-left:1vh}
.mv-btn2{font:inherit;font-size:1.9vh;border:1.5px solid rgba(42,37,32,.3);background:rgba(255,255,255,.4);color:#2A2520;border-radius:999px;padding:.6vh 1.6vh;cursor:pointer}
.mv-btn2:disabled{opacity:.35;cursor:default}
.mv-rkeys{font-size:1.7vh;margin-top:2vh}
.mv-hint{position:absolute;left:50%;bottom:3vh;transform:translateX(-50%);font-family:system-ui,sans-serif;font-size:2.2vh;font-weight:700;background:#2A2520;color:#EFE6D2;border-radius:999px;padding:1vh 2.6vh;z-index:4}

/* 느긋한 재생(위쪽 시계 켬) — 그림이 천천히 떠다니고, 격언 영상은 그림이 비켜 서서 고사가 한 줄씩 쌓인다 */
.mv-calm .mv-ringshow2 .mv-rbig,.mv-calm .mv-cpic,.mv-calm .mv-bpic{animation:mvFloat 26s ease-in-out infinite alternate}
.mv-calm .mv-calmboard .mv-board{animation:mvFloat 34s ease-in-out infinite alternate}
@keyframes mvFloat{0%{transform:translate(0,0)}50%{transform:translate(.8vw,-1.2vh)}100%{transform:translate(-.6vw,.8vh)}}
.mv-video.calm .mv-sub{display:none}
.mv-video.calm.k-paint .mv-vpic,.mv-video.calm.k-story .mv-vpic,.mv-video.calm.k-kid .mv-vpic{transform:translateX(-22vw) scale(.9)}
.mv-video.calm.k-story .mv-kb{transform:scale(1.03)}
.mv-cstory{position:absolute;right:5vw;top:50%;transform:translateY(-50%);width:40vw;max-height:80vh;overflow:hidden}
.mv-cs-title{margin:0 0 2.4vh;font-size:5.4vh;font-weight:700;letter-spacing:.05em;animation:mvSay 1.2s ease-out both}
.mv-cs-title small{font-size:2.6vh;color:#6B6157;letter-spacing:.24em;margin-left:1vh}
.mv-cs-line{margin:0 0 1.8vh;font-size:3vh;line-height:1.65;word-break:keep-all;color:#9a8f80;transition:color 1.2s ease}
.mv-cs-line.now{color:#2A2520;animation:mvSay 1.2s ease-out both}
.mv-cs-kidl{margin:0 0 .8vh;font-size:2.2vh;letter-spacing:.3em;color:#A8321F;animation:mvSay 1s ease-out both}
.mv-cs-kid{margin:0;font-size:4.2vh;line-height:1.55;font-weight:700;word-break:keep-all;animation:mvSay 1.4s .3s ease-out both}

/* 서막 · 『중용』 23장 */
.mv-jy{position:absolute;inset:0}
@keyframes mvChar{from{opacity:0;transform:translateY(.5em);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
.mv-jy-open{display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:8vh}
.mv-jy-otitle{margin:0 0 4vh;font-size:3vh;letter-spacing:.6em;color:#A8321F;animation:mvSay 1.6s ease-out both}
.mv-jy-ohan{margin:0;max-width:86vw;text-align:center;font-size:min(6.4vh,3.6vw);line-height:1.7;letter-spacing:.18em;word-break:keep-all}
.mv-jy-w{display:inline-block;margin:0 .45em}
.mv-jy-c{display:inline-block;animation:mvChar .9s ease-out both}
.mv-jy-osub{margin:4vh 0 0;font-size:2.8vh;color:#6B6157;letter-spacing:.3em;animation:mvSay 1.6s 4.4s ease-out both}
.mv-jy-line{display:flex;align-items:center;gap:5vw;padding:0 6vw 12vh}
.mv-jy-line.flip{flex-direction:row-reverse}
.mv-jy-pic{flex:0 0 min(70vh,40vw);height:min(70vh,40vw);border-radius:1.2vh;overflow:hidden;box-shadow:0 .5vh 3vh rgba(60,40,10,.2)}
.mv-jy-text{flex:1;min-width:0}
.mv-jy-text p{margin:0}
.mv-jy-no{font-family:system-ui,sans-serif;font-size:2vh;letter-spacing:.3em;color:#A8321F;margin-bottom:2.4vh!important;animation:mvSay 1s ease-out both}
.mv-jy-han{font-size:min(11vh,6vw);font-weight:700;line-height:1.15;letter-spacing:.12em}
.mv-jy-han span{display:inline-block;animation:mvChar 1s ease-out both}
.mv-jy-eum{margin-top:1.4vh!important;font-size:3.2vh;color:#6B6157;letter-spacing:.4em;animation:mvSay 1s 1.4s ease-out both}
.mv-jy-ko{margin-top:4.4vh!important;font-size:min(4.6vh,2.6vw);line-height:1.6;font-weight:600;word-break:keep-all;animation:mvSay 1.4s 2.2s ease-out both}
.mv-jy-chain{position:absolute;left:0;right:0;bottom:4.5vh;display:flex;justify-content:center;align-items:center;gap:.4vw;font-size:3.2vh}
.mv-jy-k{display:inline-flex;align-items:center;gap:.4vw;color:rgba(42,37,32,.25);transition:color 1s ease}
.mv-jy-k i{font-style:normal;font-size:2.2vh;color:rgba(42,37,32,.25)}
.mv-jy-k b{display:inline-flex;align-items:center;justify-content:center;min-width:5.6vh;height:5.6vh;padding:0 .6vh;border-radius:2.8vh;font-weight:700;transition:all 1s ease}
.mv-jy-k.past{color:#2A2520}
.mv-jy-k.past i{color:#6B6157}
.mv-jy-k.now b{background:#A8321F;color:#EFE6D2;transform:scale(1.15)}
.mv-jy-full{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 6vw 12vh;text-align:center}
.mv-jy-thumbs{display:flex;gap:1vw;margin-bottom:4vh}
.mv-jy-th{width:min(9vw,15vh);height:min(9vw,15vh);border-radius:.8vh;overflow:hidden;box-shadow:0 .3vh 1.4vh rgba(60,40,10,.16);animation:mvSay 1s ease-out both}
.mv-jy-th svg{display:block;width:100%;height:100%}
.mv-jy-fhan{margin:0 0 3vh;font-size:min(3.4vh,1.9vw);letter-spacing:.16em;color:#6B6157;animation:mvSay 1.2s .8s ease-out both}
.mv-jy-fko{max-width:78vw;font-size:min(3.6vh,2vw);line-height:1.95;font-weight:500;word-break:keep-all}
.mv-jy-fko span{animation:mvSay 1.2s ease-out both}
.mv-jy-fko span:last-child{font-weight:800}
.mv-jy-gloss{ruby-position:under;-webkit-ruby-position:after}
.mv-jy-gloss rt{font-size:.5em;font-weight:500;color:#A8321F;letter-spacing:.1em}
.mv-jy-fko{line-height:2.3}
.mv-jy-src{margin:3vh 0 0;font-size:2.4vh;color:#6B6157;letter-spacing:.2em;animation:mvSay 1.2s 10s ease-out both}

/* 조작 막대 */
.mv-bar{position:absolute;z-index:5;left:1.6vw;right:1.6vw;top:1.6vh;display:flex;align-items:center;flex-wrap:wrap;gap:.8vh;padding:1vh 1.2vh;border-radius:1.4vh;
  background:rgba(42,37,32,.82);color:#EFE6D2;font-family:system-ui,sans-serif;opacity:0;transform:translateY(-1vh);transition:opacity .35s,transform .35s;pointer-events:none}
.mv-bar.on{opacity:1;transform:none;pointer-events:auto}
.mv-modes,.mv-seg{display:flex;gap:.6vh;flex-wrap:wrap}
.mv-sp{flex:1}
.mv-btn{font:inherit;font-size:max(13px,1.8vh);color:inherit;background:rgba(239,230,210,.12);border:1px solid rgba(239,230,210,.25);border-radius:999px;padding:.7vh 1.6vh;cursor:pointer}
.mv-btn.on{background:#EFE6D2;color:#2A2520;border-color:#EFE6D2}
.mv-btn b{font-weight:900}
.mv-msg .mv-btn,.mv-msg .mv-btn{color:#2A2520;border-color:rgba(42,37,32,.3)}
.mv-dot{width:1.3vh;height:1.3vh;border-radius:50%;background:#B8901F}
.mv-dot.on{background:#5E8C4A}.mv-dot.off{background:#9a9081}
.mv-pinbar{position:absolute;left:2vw;bottom:1.6vh;font-family:system-ui,sans-serif;font-size:1.7vh;color:#A8321F;font-weight:800;letter-spacing:.05em}
.mv-pausemark{position:absolute;right:2vw;bottom:2vh;font-family:system-ui,sans-serif;font-size:2vh;font-weight:800;color:#A8321F}
.mv-msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;font-size:3vh}
@media (prefers-reduced-motion: reduce){.mv-grow,.mv-subline,.mv-mline{animation:none}}
`;
