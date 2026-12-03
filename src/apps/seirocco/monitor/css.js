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

/* 원 + 격언(모드 3) */
.mv-card{display:flex;align-items:center;gap:4vw;padding:0 5vw 4vh}
.mv-cpic{flex:0 0 var(--pic);height:var(--pic);border-radius:1.2vh;overflow:hidden;background:#EFE6D2;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-ctext{flex:1;min-width:0}
.mv-zoom{width:100%;height:100%;transform-origin:50% 50%;transition:transform 2.4s cubic-bezier(.45,0,.2,1)}
.mv-chead{display:flex;align-items:center;gap:2vh;margin-bottom:3vh}
.mv-chead p{margin:0;font-size:2.4vh}
.mv-ctext>p{font-size:2.4vh;margin:1.2vh 0 0}
.mv-cgy{opacity:.0;transition:opacity 1.2s ease}
.mv-cgy.on{opacity:1}
.mv-cgy>p:first-child{font-size:2.2vh;margin:0 0 1vh}

/* 시계(12시간제) */
.mv-clockshow{position:absolute;inset:0}
.mv-bigclock{position:absolute;left:50%;top:50%;transform:translate(-50%,-56%);text-align:center;font-family:system-ui,"Noto Sans KR",sans-serif;font-variant-numeric:tabular-nums;z-index:1;pointer-events:none}
.mv-ampm{margin:0;font-size:min(6vh,3.4vw);font-weight:700;letter-spacing:.2em;color:#A8321F}
.mv-hm{margin:0;font-size:min(25vh,13vw);font-weight:800;line-height:1;letter-spacing:-.02em}
.mv-colon{display:inline-block;margin:0 .02em;transform:translateY(-.06em);transition:opacity .25s}
.mv-colon.dim{opacity:.35}
.mv-date{margin:2.4vh 0 0;font-size:min(3.6vh,2vw);color:#6B6157;letter-spacing:.08em}
.mv-clockgy{display:flex;align-items:center;justify-content:space-between;padding:0 3.5vw}
.mv-kpic{flex:0 0 min(58vh,27vw);height:min(58vh,27vw);border-radius:1.2vh;overflow:hidden;box-shadow:0 .4vh 2.4vh rgba(60,40,10,.18)}
.mv-ktext{flex:0 0 27vw;opacity:0;transform:translateY(1vh);transition:opacity 1.2s ease,transform 1.2s ease}
.mv-ktext.on{opacity:1;transform:none}
.mv-ktext .mv-btitle b{font-size:min(9vh,5vw)}
.mv-keum{font-size:3vh;color:#6B6157;letter-spacing:.24em;margin:1vh 0 2.4vh}
.mv-kmean{font-size:2.8vh;line-height:1.7;margin:0;word-break:keep-all}
.mv-topclock{position:absolute;left:50%;top:1.6vh;transform:translateX(-50%);display:flex;align-items:baseline;gap:1.2vh;padding:.6vh 2.4vh;border-radius:999px;
  background:rgba(239,230,210,.86);box-shadow:0 .2vh 1.2vh rgba(60,40,10,.12);font-family:system-ui,"Noto Sans KR",sans-serif;font-variant-numeric:tabular-nums;z-index:2}
.mv-topclock span{font-size:2.6vh;font-weight:700;color:#A8321F;letter-spacing:.12em}
.mv-topclock b{font-size:5.4vh;font-weight:800;line-height:1.1}
.mv-withclock .mv-stage{top:10vh}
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
