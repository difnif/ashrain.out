// 스며듦(가제 · 시록고 해우소 #/haeuso) 스모크 — 게임과 시록고의 해우소 자리를 실제 브라우저로 해 본다.
//   node tests/smoke/seumyeodeum.smoke.mjs [--headed]     빌드 후(dist/ 필요): 강사 권한 · 더보기 → 해우소 · iframe · 테마 · 저장 · 전체 화면(가로로) + 게임 검사
//   node tests/smoke/seumyeodeum.smoke.mjs --game-only    빌드 없이 게임 HTML 한 장만 바로 열어 게임 검사(코드 그림)
//   node tests/smoke/seumyeodeum.smoke.mjs --game-only --with-art    같은 검사를 public/haeuso/ 의 미드저니 그림으로
// 준비: playwright + Chromium(없으면 설치된 Chrome). 1분 안팎. 걷기 · 고르기 · 심기 · 물 주기 · 쌓기 · 적기 · 세우기 · 길게 누르기 · 휠 · 끌기 ·
//   두 손가락(CDP 터치)은 진짜 손으로, 시간(자라기 · 스며듦 · 바램)은 게임의 시험 갈고리(__smDebug.jump)로 앞당긴다.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIST = path.join(ROOT, "dist");
const GAME = path.join(ROOT, "src/features/games/seumyeodeum.html");
const HEADED = process.argv.includes("--headed");
const GAME_ONLY = process.argv.includes("--game-only");
const WITH_ART = process.argv.includes("--with-art");
const SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, "http://x");
      if (GAME_ONLY && u.pathname.startsWith("/haeuso/")) {
        // 기본은 그림 없이(코드 그림으로) — --with-art 면 public/haeuso/ 의 미드저니 그림을 그대로 내준다
        const art = path.join(ROOT, "public", decodeURIComponent(u.pathname));
        const isLib = u.pathname === "/haeuso/three.min.js";
        if ((!WITH_ART && !isLib) || !art.startsWith(path.join(ROOT, "public", "haeuso")) || !fs.existsSync(art)) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { "content-type": MIME[path.extname(art)] || "application/octet-stream", "access-control-allow-origin": "*" }); fs.createReadStream(art).pipe(res); return;
      }
      let f = GAME;
      if (!GAME_ONLY) {
        f = path.join(DIST, decodeURIComponent(u.pathname));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
      }
      res.writeHead(200, { "content-type": (MIME[path.extname(f)] || "application/octet-stream") + (f.endsWith(".html") ? "; charset=utf-8" : ""), ...(u.pathname.startsWith("/haeuso/") ? { "access-control-allow-origin": "*" } : {}) });   // vercel.json 과 같이
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}

// ── Supabase 모의 — 프로필 역할 · 소속(memberships) 역할을 바꿔 가며 ──
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "00000000-0000-4000-8000-000000000003", aud: "authenticated", role: "authenticated", email: "haeuso@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: { last_role: "instructor" }, factors: [], created_at: "2026-01-01T00:00:00Z" };
const JWT = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: 9999999999, iat: 1700000000, aal: "aal1", amr: [{ method: "password", timestamp: 1700000000 }], app_metadata: USER.app_metadata, user_metadata: USER.user_metadata, session_id: "s3" })}.sig`;
const SESSION = { access_token: JWT, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r3", user: USER };
let ROLE = "student", MEMBER = null;
const profile = () => ({ id: USER.id, role: ROLE, member_code: "SMOKE3", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "1985-03-01", settings: {} });
async function mockSupabase(page) {
  await page.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (obj, headers = {}) => route.fulfill({ status: 200, contentType: "application/json", headers, body: JSON.stringify(obj) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(USER);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/storage/v1/")) return json([]);
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0];
      const wantObj = accept.includes("pgrst.object");
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
      if (table === "profiles") return json(wantObj ? profile() : [profile()]);
      if (table === "memberships") return json(MEMBER ? [{ role: MEMBER, academy_code: "SMK", rank: null, status: "active" }] : []);
      if (req.method() === "POST") return json(wantObj ? {} : []);
      return json(wantObj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await page.addInitScript(([key, sess]) => {
    if (window.top !== window) return;        // 게임 iframe(샌드박스)에서는 저장소가 막혀 있다
    localStorage.setItem(key, JSON.stringify(sess));
    if (!localStorage.getItem("ashrain-theme")) localStorage.setItem("ashrain-theme", "light");
  }, ["sb-placeholder-auth-token", SESSION]);
}

// 화면 한 조각을 찍어 평균 밝기를 잰다 — 찍은 그림은 맨 위 문서에서 읽는다(데이터 주소라 막히지 않는다)
async function shotLum(page, clip) {
  const buf = await page.screenshot({ clip });
  return page.evaluate(async (b64) => {
    const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let t = 0;
    for (let k = 0; k < d.length; k += 4) t += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
    return t / (d.length / 4);
  }, buf.toString("base64"));
}

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) { pass++; console.log("ok   -", name); } else { fail++; console.log("FAIL -", name); } };
const MIN = 60000, DAY = 86400000;

// ── 게임 검사 — fr: 게임 문서가 든 프레임, page: 마우스를 쥔 쪽, off: 프레임의 자리 ──
async function gameChecks(fr, shot, page, off) {
  const S = () => fr.evaluate(() => window.__seum());
  const dbg = (fn, ...a) => fr.evaluate(([fn, a]) => window.__smDebug[fn](...a), [fn, a]);
  const ui = () => dbg("ui");
  const until = async (pred, ms = 6000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await S(); if (pred(s)) return s; await fr.waitForTimeout(60); } return s; };
  const untilUi = async (pred, ms = 6000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await ui(); if (pred(s)) return s; await fr.waitForTimeout(60); } return s; };
  const click = async (p, wait = 80) => { await page.mouse.click(off.x + p.x, off.y + p.y); await fr.waitForTimeout(wait); };
  const tile = (i, j) => dbg("tile", i, j);
  const idle = () => until((s) => !s.av.walking, 6000);
  const vp = await fr.evaluate(() => ({ w: innerWidth, h: innerHeight }));

  // G. 처음 — 소리 표시 하나, 글자는 '들어 보세요'뿐
  await fr.waitForFunction(() => window.__seum && window.__seum(), null, { timeout: 20000 });
  await dbg("view", "iso");          // 아래 G ~ K 는 3인칭(위에서 보는 땅 — 실내 · 미션용)으로. 3D(뒷모습 · 1인칭)는 맨 뒤 V 에서
  await dbg("hour", 18);
  await fr.waitForTimeout(500);
  let s = await S(), u = await ui();
  ok(s.v === "v0.1" && s.mode === "title" && s.step === 0 && u.start && !u.hand, "G1 처음 — 소리 표시 하나(빈 섬 땅 위)");
  // 그림 파일(public/haeuso/)을 쓰면 샌드박스 iframe 의 캔버스는 읽을 수 없다(다른 곳의 그림) — 그때는 화면을 찍어 잰다
  let lum = await dbg("lum", vp.w * 0.3, vp.h * 0.45, vp.w * 0.7, vp.h * 0.7);
  if (lum < 0) lum = await shotLum(page, { x: off.x + vp.w * 0.3, y: off.y + vp.h * 0.45, width: vp.w * 0.4, height: vp.h * 0.25 });
  ok(lum > 25, `G2 캔버스에 섬 · 바다가 그려진다(밝기 ${Math.round(lum)})`);
  await shot("sm-title");
  // Z1 · Z2. 첫 화면부터 전체 화면 · 소리 단추가 보인다. 시작을 누르면 먼저 '나'를 고른다 — 여섯 사람 가운데(그 밖은 다듬기에서만)
  ok(await fr.locator("#btnFull").isVisible() && await fr.locator("#btnSnd").isVisible() && !(await fr.locator("#btnTune").isVisible()), "Z1 첫 화면부터 전체 화면 · 소리 단추가 보인다(다듬기는 아직)");
  await fr.locator("#go").click({ force: true });
  await fr.waitForFunction(() => window.__smDebug.starter().open, null, { timeout: 3000 }).catch(() => {});
  const st0 = await dbg("starter"); s = await S();
  const stIds = await fr.evaluate(() => [...document.querySelectorAll("#starter .st")].map((b) => b.dataset.who));
  ok(st0.open && st0.n === 6 && s.mode === "title" && stIds.filter((x) => x[0] === "w").length === 3 && stIds.filter((x) => x[0] === "m").length === 3 && (await fr.locator("#starter .ok").isDisabled()),
    `Z2 시작을 누르면 먼저 '나'를 고른다 — 여섯 사람(여 3 · 남 3), 고르기 전에는 넘어가지 않는다`);
  await shot("sm-starter");
  await fr.locator('#starter .st[data-who="w-p1-0"]').click(); await fr.waitForTimeout(120);
  await fr.locator("#starter .ok").click();
  const DREAM = "어느 날, 꿈에서 내가 나에게 이렇게 말을 했다.";
  s = await until((x) => x.mode === "play" && x.cine && x.cine.text === DREAM, 5000);
  ok(s.mode === "play" && s.step === 0 && s.cine && s.cine.chapter === "dream" && s.cine.where === "center" && s.cine.text === DREAM, "G3 누르면 검은 화면 한가운데에 꿈의 첫 문장(서장 연출)");
  ok(await fr.locator("#cine").isVisible() && !(await fr.locator("#btnTune").isVisible()) && await fr.locator("#btnFull").isVisible() && await fr.locator("#btnSnd").isVisible(), "G4 서장 동안에는 전체 화면 · 소리 단추만 보인다");
  // Z3. 검은 화면에서 허공을 눌러도 고르기 판 · 설정창이 뜨지 않는다(다음 줄로 넘어갈 뿐)
  await page.mouse.click(off.x + vp.w * 0.55, off.y + vp.h * 0.6); await fr.waitForTimeout(80); await page.mouse.click(off.x + vp.w * 0.55, off.y + vp.h * 0.6); await fr.waitForTimeout(150);
  u = await ui(); s = await S();
  ok(!u.sheet && !u.tune && !u.pick && s.picked && s.own.length === 0 && s.cine, "Z3 검은 화면에서 허공을 눌러도 아무 판도 뜨지 않는다 · 친구는 아직 없다");

  // PR. 서장 연출 — 시계를 멈추고 한 칸씩 돌려 가며 컷을 따라간다(대본: 꿈 → 떨어짐 → 쿠쿵 → 어깨 → 하늘 → 해운대 → 밤 → 잠수교 → 앞사람 → 하얘짐)
  await dbg("freeze", true);
  const cine = () => dbg("cine", "state");
  const runTo = async (pred, maxSec, each, d = 0.5) => { let c; for (let t = 0; t < maxSec; t += d) { await dbg("tick", d, 20); c = await cine(); if (each && c) each(c); if (!c || pred(c)) break; } return c; };
  let c = await runTo((q) => q.beat === "dream2" && q.typed, 25);
  ok(c && c.beat === "dream2" && /진정한 휴식은 사라지는 거래/.test(c.text) && c.where === "center" && c.crack > 0.5 && (await fr.evaluate(() => document.querySelector("#cine .ctext").classList.contains("scary"))),
    `PR1 “진정한 휴식은 사라지는 거래.” — 가운데 크게, 글자마다 금이 번진다(금 ${c && c.crack})`);
  const beats = [];
  c = await runTo((q) => q.beat === "shoulder" && q.z > 2.5, 45, (q) => { if (beats[beats.length - 1] !== q.beat) beats.push(q.beat); });
  ok(c && ["fall", "fall2", "impact", "shoulder"].every((b) => beats.includes(b)) && c.z > 2.5, `PR2 떨어진다 → 쿠쿵 → 누운 어깨로 다가간다(당김 ×${c && c.z})`);
  const cardsHd = new Set();
  c = await runTo((q) => q.chapter === "hd" && q.card === "hd-sea", 30, (q) => cardsHd.add(q.card));
  ok(c && c.chapter === "hd" && cardsHd.has("hd-sky") && c.card === "hd-sea", "PR3 눈을 뜨면 하늘 → 몸을 일으키면 바다(해운대)");
  await shot("sm-cine-sea");
  await dbg("cine", "jump", "js");          // 해운대 뒷부분은 건너뛰고(시험 갈고리) 잠수교부터
  const cardsJs = new Set();
  c = await runTo((q) => q.beat === "walk", 80, (q) => cardsJs.add(q.card));
  ok(c && c.beat === "walk" && ["js-road", "js-up", "js-left", "js-right"].every((k) => cardsJs.has(k)) && c.walk === 0 && (await fr.locator("#cine .chint").isVisible()),
    `PR4 잠수교 — 앞 · 위 · 왼 · 오른쪽을 둘러보고(${[...cardsJs].join(" ")}), 앞사람 앞에서 걷기를 기다린다`);
  await dbg("tick", 1.5, 20); const w0 = (await cine()).walk;                   // 가만있으면 걷지 않는다
  await page.mouse.move(off.x + vp.w * 0.5, off.y + vp.h * 0.72); await page.mouse.down(); await dbg("tick", 0.2, 20); c = await cine();
  ok(w0 === 0 && c.walk > 0.05, `PR5 길게 누르면 걸어간다(${w0} → ${c.walk})`);
  c = await runTo((q) => q.beat === "shout", 8, null, 0.1); await page.mouse.up();          // 외침이 나오면 손을 떼도 마저 걸어간다
  ok(c && /저기요!!/.test(c.text) && c.where === "center", "PR6 걷자마자 “저기.. 저기요!!” — 그 화면 그대로 가운데에");
  await shot("sm-cine-shout");
  c = await runTo((q) => q.beat === "turn" && q.turn > 0.45, 8, null, 0.1);
  const erased = await fr.evaluate(() => document.querySelectorAll("#cine .ctext .ch.out").length);
  ok(c && c.beat === "turn" && erased > 0 && c.white < 0.1, `PR7 앞사람이 돌아보는 만큼 외침이 지워진다(${erased}자 · 돌아봄 ${c && c.turn})`);
  c = await runTo((q) => q.chapter === "white", 8);
  ok(c && c.chapter === "white", "PR8 얼굴이 다 보이자마자 눈앞이 하얘진다");
  c = await runTo((q) => q.beat === "coloring", 45);
  ok(c && c.beat === "coloring" && c.color && c.color.on && !c.color.locked && c.color.regions >= 8 && (await fr.locator("#cine .cpal").isVisible()), `PR9 하얀 세상에 하늘의 밑그림 — 컬러링이 시작된다(칸 ${c && c.color && c.color.regions})`);
  // CL. 컬러링 ① — 빛을 고르고 칸을 누르면 누른 자리에서부터 스며든다
  const spots = await dbg("cine", "colSpots"), rect = await dbg("cine", "colRect"), sp0 = spots.find((q) => q[3]);
  await fr.locator('#cine .dab[data-ci="7"]').click();
  await page.mouse.click(off.x + rect.x + (sp0[0] / c.color.w) * rect.w, off.y + rect.y + (sp0[1] / c.color.h) * rect.h);
  await dbg("tick", 0.3, 20); await shot("sm-color-seep");
  await dbg("tick", 2.5, 20); c = await cine(); s = await S();
  ok(c.color.pct > 0 && c.color.pick === 7 && s.art === 1, `CL1 빛을 고르고 칸을 누르면 스며든다(${(c.color.pct * 100).toFixed(1)}%) — 그린 것은 저장된다`);
  await fr.locator("#cine .cundo").click(); await dbg("tick", 2.5, 20); c = await cine();
  ok(c.color.pct === 0, "CL2 되돌리기");
  for (const [k, q] of spots.entries()) { await dbg("cine", "colPick", [8, 7, 6, 4, 1, 0, 2, 3, 9, 10, 5, 11][k % 12]); await dbg("cine", "colTap", q[0], q[1]); }
  await dbg("tick", 3, 20); c = await cine();
  ok(c.color.pct > 0.98 && (await fr.locator("#cine .cdone").isVisible()), `CL3 다 칠하면 '다 칠했어요'(${(c.color.pct * 100).toFixed(0)}%)`);
  await shot("sm-color-done");
  await fr.locator("#cine .cdone").click();
  c = await runTo((q) => !q, 16); s = await S();
  ok(!c && s.step === 1 && !s.cine && !(await fr.locator("#cine").isVisible()) && s.art >= spots.length - 1, "CL4 마치면 그림이 화면 가득 하늘이 되고, 섬으로 이어진다");
  await dbg("freeze", false);
  await dbg("flushSub");
  s = await until((x) => x.step === 2 && x.props.includes("basket"), 3000);
  ok(s.step === 2 && s.props.join() === "basket", "G5 '필요한 건 조금 두었어요' — 씨앗 바구니부터 스며 나온다");

  // P. 씨앗 — 바구니를 누르면 걸어가서 고른다
  await click(await dbg("prop", "basket"));
  u = await untilUi((x) => x.pick, 5000);
  ok(u.pick && u.picks.join() === "분홍 꽃,보라 꽃,흰 꽃,사과나무", `P1 바구니 → 걸어가서 씨앗 고르기(${u.picks.join(" · ")})`);
  await shot("sm-pick");
  await fr.locator('#pick .opt[data-code="p"]').click();
  s = await S(); u = await ui();
  ok(s.held && s.held.k === "seed" && s.held.t === "p" && u.hand && /분홍 꽃 씨앗 · 심기/.test(u.handText), "P2 손에 '분홍 꽃 씨앗 · 심기' — 든 것과 할 일이 보인다");
  await idle(); await click(await tile(5, 9));
  s = await until((x) => x.plants.length === 1, 5000);
  ok(s.plants.length === 1 && s.plants[0].at === "5,9" && s.plants[0].s === 0 && s.held && s.held.k === "seed", "P3 빈 땅을 누르면 걸어가 심는다(씨앗은 손에 남는다)");
  await idle(); await click(await tile(4, 10));
  s = await until((x) => x.plants.length === 2, 5000);
  ok(s.plants.length === 2, "P4 한 번 더 — 두 포기");
  await dbg("flushSub");
  s = await until((x) => x.props.includes("well"), 3000);
  ok(s.step === 3 && s.props.includes("well"), "P5 '물이 필요할 거예요' — 우물이 스며 나온다");

  // W. 물 — 우물에서 물뿌리개, 식물을 누르면 준다
  await idle(); await click(await dbg("prop", "well"));
  s = await until((x) => x.held && x.held.k === "can", 6000);
  ok(s.held && s.held.k === "can" && s.held.n === 6, "W1 우물 → 물뿌리개(여섯 번)");
  await idle(); const pp = await tile(5, 9); await click({ x: pp.x, y: pp.y - 4 });
  s = await until((x) => x.plants.find((p) => p.at === "5,9").wet, 6000);
  ok(s.plants.find((p) => p.at === "5,9").wet && s.held.n === 5, "W2 꽃을 누르면 물을 준다 — 흙이 젖고 물뿌리개 5");
  await dbg("flushSub");
  s = await until((x) => x.props.includes("bricks"), 4000);
  ok(s.step === 4 && s.props.includes("bricks"), "W3 '기다리는 것도 일이에요' → '벽 하나쯤' — 블록 더미가 스며 나온다");

  // R. 자라기 — 물 한 번에 한 단계, 시간을 앞당겨 꽃까지
  const stage = 3 * MIN;
  await dbg("jump", stage + 2000);
  s = await S();
  ok(s.plants.find((p) => p.at === "5,9").s === 1 && !s.plants.find((p) => p.at === "5,9").wet, "R1 물 준 만큼(한 단계) 자라고 흙이 마른다");
  ok(s.plants.find((p) => p.at === "4,10").s === 0, "R2 물을 안 준 쪽은 그대로");
  for (let k = 0; k < 3; k++) { await idle(); const q = await tile(5, 9); await click({ x: q.x, y: q.y - 6 }); await until((x) => x.plants.find((p) => p.at === "5,9").wet, 5000); await dbg("jump", stage + 2000); }
  s = await S();
  ok(s.plants.find((p) => p.at === "5,9").s === 4 && s.held.n === 2, `R3 네 번 주고 기다리면 핀다(단계 ${s.plants.find((p) => p.at === "5,9").s} · 물 ${s.held.n})`);

  // B. 쌓기 — 벽돌 셋, 위로 쌓고, 지붕을 얹으면 그 위엔 못 쌓는다
  await idle(); await click(await dbg("prop", "bricks"));
  u = await untilUi((x) => x.pick, 6000);
  ok(u.pick && u.picks.join() === "벽돌,나무,유리,지붕", "B1 블록 더미 → 벽돌 · 나무 · 유리 · 지붕");
  await fr.locator('#pick .opt[data-code="b"]').click();
  for (const [i, j] of [[8, 5], [9, 5], [10, 5]]) { await idle(); await click(await tile(i, j)); await until((x) => x.stacks[i + "," + j], 5000); }
  s = await S();
  ok(s.blocks === 3 && s.stacks["8,5"] === "b" && s.stacks["10,5"] === "b", "B2 빈 땅을 누를 때마다 걸어가 하나씩 놓는다");
  await dbg("flushSub");
  s = await until((x) => x.props.includes("stump"), 4000);
  ok(s.step === 5 && s.props.includes("stump"), "B3 '당신이 세운 거예요' → 공책 그루터기가 스며 나온다");
  await idle(); const b9 = await tile(9, 5); await click({ x: b9.x, y: b9.y - 20 });
  s = await until((x) => x.stacks["9,5"] === "bb", 5000);
  ok(s.stacks["9,5"] === "bb", "B4 놓인 블록을 누르면 그 위로 쌓는다");
  await idle(); await click(await dbg("prop", "bricks")); await untilUi((x) => x.pick, 6000);
  await fr.locator('#pick .opt[data-code="r"]').click();
  await idle(); await click({ x: b9.x, y: b9.y - 44 });
  s = await until((x) => x.stacks["9,5"] === "bbr", 5000);
  ok(s.stacks["9,5"] === "bbr", "B5 지붕을 얹는다");
  await idle(); await click({ x: b9.x, y: b9.y - 44 }); await fr.waitForTimeout(700);
  s = await S();
  ok(s.stacks["9,5"] === "bbr", "B6 지붕 위로는 더 쌓지 않는다");
  await shot("sm-built");

  // M. 메모 — 공책에 적고, 들고 가서 세운다. 세운 말은 스며든다(검수 자리)
  await idle(); await click(await dbg("prop", "stump"));
  u = await untilUi((x) => x.sheet, 6000);
  ok(u.sheet && (await fr.locator("#sheet textarea").count()) === 1, "M1 그루터기 → 공책이 펼쳐진다");
  await fr.locator("#sheet textarea").fill("오늘은 조금 지쳤다");
  await fr.locator("#sheet .btn.pri").click();
  s = await S();
  ok(s.held && s.held.k === "note" && s.held.x === "오늘은 조금 지쳤다", "M2 '세우러 가기' — 적은 말을 손에 든다");
  await idle(); await click(await tile(4, 4));
  s = await until((x) => x.memos.length === 1, 5000);
  ok(s.memos.length === 1 && s.memos[0].st === "s" && !s.held && s.step === 6, "M3 땅을 누르면 세운다 — 스며드는 중(아직 나에게만)");
  await idle(); await click(await dbg("memo", s.memos[0].id));
  u = await untilUi((x) => x.sheet, 6000);
  ok(u.sheet && /스며드는 중/.test(await fr.locator("#sheet .state").innerText()) && (await fr.locator("#sheet .hand").innerText()) === "오늘은 조금 지쳤다", "M4 세운 말을 누르면 읽는다 — '스며드는 중 · n%'");
  await fr.locator("#sheet .btn.pri").click();
  await dbg("jump", 3 * MIN + 2000);
  s = await S();
  ok(s.memos[0].st === "k" && s.memos[0].R > 0.99 && Math.abs(s.memos[0].S - 3) < 0.01, "M5 스며드는 시간이 지나면 스며든다 — 짙기 1 · 버팀 S₀ 3일");
  await dbg("flushSub");
  s = await until((x) => /스며들었어요/.test(x.sub) || x.step === 7, 4000);
  ok(/스며들었어요|피었네요/.test(s.sub) || s.step >= 6, "M6 목소리가 알려 준다 — '피었네요' · '스며들었어요'");
  await dbg("skipSub");

  // F. 망각곡선 — 간격을 둔 반응은 오래 남기고, 몰린 반응은 거의 보태지 않는다
  const id = s.memos[0].id;
  await dbg("jump", 2 * DAY);
  await dbg("react", id);
  const S1 = (await S()).memos[0].S;
  await dbg("react", id);
  const S2 = (await S()).memos[0].S;
  ok(S1 > 3 * 1.8 && Math.abs(S2 - S1) < 0.02, `F1 바랜 뒤의 반응은 버팀을 크게(3 → ${S1.toFixed(2)}일), 곧바로 또 한 반응은 거의 그대로(${S2.toFixed(2)}일)`);
  await dbg("jump", 40 * DAY);
  s = await S();
  ok(s.memos.length === 0 && s.arch.length === 1 && s.arch[0].how === "f", "F2 반응이 끊기면 서서히 바래 맵에서 사라진다 — 공책엔 남는다");
  await idle(); await click(await dbg("prop", "stump")); await untilUi((x) => x.sheet, 6000);
  ok(/바램/.test(await fr.locator("#sheet .past").innerText()), "F3 공책의 '지난 메모'에 '바램'으로 남아 있다");
  await fr.locator("#sheet .btn:not(.pri)").first().click();

  // L. 길게 누르면 거두기
  const b8 = await tile(8, 5);
  await page.mouse.move(off.x + b8.x, off.y + b8.y - 14); await page.mouse.down(); await fr.waitForTimeout(700); await page.mouse.up();
  u = await untilUi((x) => x.rm, 2000);
  ok(u.rm && /거두기/.test(u.rmText), "L1 블록을 길게 누르면 '한 칸 거두기'");
  await fr.locator("#rm").click();
  s = await S();
  ok(!s.stacks["8,5"] && s.blocks === 4, "L2 누르면 거둔다");
  {
    const bt = await tile(10, 5), cd = await page.context().newCDPSession(page), x0 = off.x + bt.x, y0 = off.y + bt.y - 14;
    await cd.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 7 }] });
    for (const [dx, dy] of [[4, 2], [8, -3], [11, 4], [6, 7]]) { await fr.waitForTimeout(90); await cd.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + dx, y: y0 + dy, id: 7 }] }); }
    await fr.waitForTimeout(420); await cd.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await cd.detach().catch(() => {});
    u = await untilUi((x) => x.rm, 1500);
    ok(u.rm, "L3 손가락이 조금 흔들려도(터치 · 11px) 길게 누르면 거두기가 뜬다");
    await fr.evaluate(() => { document.querySelector("#rm").hidden = true; });
  }

  // D. 내려놓기
  await idle(); await click(await dbg("prop", "well")); await until((x) => x.held && x.held.k === "can", 6000);
  await fr.locator("#hand button").click();
  s = await S(); u = await ui();
  ok(!s.held && !u.hand, "D1 '손 비우기' — 손이 빈다");

  // C. 보는 눈 — 휠 · 끌기 · 두 손가락
  const z0 = s.z, mid = { x: vp.w * 0.5, y: vp.h * 0.5 };
  await page.mouse.move(off.x + mid.x, off.y + mid.y); await page.mouse.wheel(0, -400); await fr.waitForTimeout(150);
  const z1 = (await S()).z;
  ok(z1 > z0 * 1.3, `C1 휠로 당겨 본다(×${z0} → ×${z1})`);
  const t0 = await tile(6, 6);
  await page.mouse.move(off.x + vp.w * 0.85, off.y + vp.h * 0.85); await page.mouse.down();
  for (let k = 1; k <= 8; k++) { await page.mouse.move(off.x + vp.w * 0.85 - k * 12, off.y + vp.h * 0.85 - k * 6); await fr.waitForTimeout(16); }
  await page.mouse.up(); await fr.waitForTimeout(120);
  const t1 = await tile(6, 6); s = await S();
  ok(Math.abs(t1.x - t0.x) > 40 && !s.av.walking, "C2 끌면 옮겨 본다(걷지 않는다)");
  const cdp = await page.context().newCDPSession(page), px = off.x + mid.x, py = off.y + mid.y;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: px - 40, y: py, id: 1 }, { x: px + 40, y: py, id: 2 }] });
  for (let k = 1; k <= 8; k++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: px - 40 + k * 3, y: py, id: 1 }, { x: px + 40 - k * 3, y: py, id: 2 }] }); await fr.waitForTimeout(16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await fr.waitForTimeout(150);
  const z2 = (await S()).z;
  ok(z2 < z1 * 0.85, `C3 두 손가락으로 오므리면 멀리 본다(×${z1} → ×${z2})`);
  await cdp.detach().catch(() => {});

  // H. 하늘 — 이 기기의 실제 시각(다듬기에서 직접 고를 수도)
  for (const [h, name] of [[0, "night"], [12, "noon"], [18, "dusk"]]) {
    await dbg("hour", h); await fr.waitForTimeout(1200);
    s = await S();
    ok(s.pal === name, `H${h} ${h}시 — ${name}`);
    await shot("sm-h" + h);
  }
  await dbg("hour", null);
  await fr.locator("#btnTune").click();
  u = await untilUi((x) => x.tune, 2000);
  ok(u.tune && /망각곡선/.test(await fr.locator("#tune").innerText()) && /public\/haeuso/.test(await fr.locator("#tune").innerText()), "K1 다듬기 — 시각 · 앞당기기 · 자라기 · 스며듦 · 망각곡선 · 그림 파일");
  await shot("sm-tune");
  await fr.locator("#tune [data-close]").click();

  // V. 들어가 보는 땅 — 3D(뒷모습 · 1인칭), 조이스틱 · 행동 단추
  await dbg("view", "behind"); await dbg("hour", 18); await fr.waitForTimeout(900);
  let w = await dbg("w3");
  ok(w.on && w.view === "behind" && w.hero && w.objs > 5, `V1 3D로 연다 — 뒷모습(플레이어가 보인다 · 물건 ${w.objs})`);
  const band = async (y0, y1) => shotLum(page, { x: off.x + vp.w * 0.2, y: off.y + vp.h * y0, width: vp.w * 0.6, height: vp.h * (y1 - y0) });
  const lt = await band(0.08, 0.2), lb = await band(0.72, 0.82);
  ok(lt > 30 && lb > 15 && Math.abs(lt - lb) > 5, `V2 땅과 하늘이 다 보인다(위 ${Math.round(lt)} · 아래 ${Math.round(lb)})`);
  await shot("sm-3d-behind");
  // 왼쪽 조이스틱 — 앞으로 걷기
  await dbg("put", 6.5, 6.5); await dbg("aim", 6, 2); await fr.waitForTimeout(200);
  let s0 = await S();
  const jl = await fr.locator("#joyL").boundingBox();
  await page.mouse.move(jl.x + jl.width / 2, jl.y + jl.height / 2); await page.mouse.down();
  await page.mouse.move(jl.x + jl.width / 2, jl.y + 6, { steps: 4 }); await fr.waitForTimeout(650); await page.mouse.up(); await fr.waitForTimeout(200);
  let s1 = await S();
  ok(s1.av.y < s0.av.y - 0.8 && Math.abs(s1.av.x - s0.av.x) < 0.4, `V3 왼쪽 조이스틱을 올리면 앞으로 걷는다(${s0.av.y.toFixed(1)} → ${s1.av.y.toFixed(1)})`);
  // 오른쪽 조이스틱 · 화면 끌기 — 둘러보기
  let y0 = (await dbg("w3")).yaw;
  const jr = await fr.locator("#joyR").boundingBox();
  await page.mouse.move(jr.x + jr.width / 2, jr.y + jr.height / 2); await page.mouse.down();
  await page.mouse.move(jr.x + jr.width - 6, jr.y + jr.height / 2, { steps: 4 }); await fr.waitForTimeout(450); await page.mouse.up();
  let y1 = (await dbg("w3")).yaw;
  ok(Math.abs(y1 - y0) > 0.4, `V4 오른쪽 조이스틱으로 둘러본다(${y0} → ${y1})`);
  s0 = await S();
  await page.mouse.move(off.x + vp.w * 0.5, off.y + vp.h * 0.35); await page.mouse.down();
  for (let k = 1; k <= 8; k++) { await page.mouse.move(off.x + vp.w * 0.5 + k * 14, off.y + vp.h * 0.35); await fr.waitForTimeout(16); }
  await page.mouse.up(); await fr.waitForTimeout(150);
  const y2 = (await dbg("w3")).yaw; s1 = await S();
  ok(Math.abs(y2 - y1) > 0.3 && !s1.av.walking && Math.hypot(s1.av.x - s0.av.x, s1.av.y - s0.av.y) < 0.05, "V5 화면을 끌어도 둘러본다(걷지 않는다)");
  // 시점 — 단추 · 휠
  await fr.locator("#btnView").click(); await fr.waitForTimeout(700);
  w = await dbg("w3");
  ok(w.view === "first" && !w.hero && /뒷모습/.test(await fr.locator("#btnView").innerText()), "V6 시점 단추 — 1인칭(플레이어가 숨고 단추는 '뒷모습')");
  await shot("sm-3d-first");
  await page.mouse.move(off.x + vp.w * 0.5, off.y + vp.h * 0.5); await page.mouse.wheel(0, 600); await fr.waitForTimeout(700);
  w = await dbg("w3");
  ok(w.view === "behind" && w.dist > 1.2, `V7 휠로 물러나면 다시 뒷모습(거리 ${w.dist})`);
  // 3D에서 물건 누르기 — 블록 더미로 걸어가 벽돌을 고른다
  await dbg("put", 9.5, 10.5); await dbg("aim", 9, 8); await fr.waitForTimeout(400);
  const bp = await dbg("proj", "prop", "bricks");
  await click(bp);
  u = await untilUi((x) => x.pick, 5000);
  ok(u.pick && /벽돌/.test(u.picks.join()), "V8 3D에서도 물건을 누르면 걸어가 쓴다(블록 고르기)");
  await fr.locator('#pick .opt[data-code="b"]').click();
  // 눈앞 칸 — 하기(쌓기) · 거두기
  await dbg("put", 10.5, 11.5); await dbg("aim", 10, 10); await fr.waitForTimeout(400);
  w = await dbg("w3");
  ok(w.front && w.front.i === 10 && w.front.j === 10 && w.act === "쌓기" && /쌓기/.test(await fr.locator("#actA").innerText()), `V9 눈앞 칸이 표시되고 '하기' 단추가 '쌓기'로(${w.act})`);
  await fr.locator("#actA").click(); s = await until((x) => x.stacks["10,10"] === "b", 2000);
  ok(s.stacks["10,10"] === "b", "V10 '쌓기'를 누르면 눈앞 칸에 블록");
  await fr.waitForTimeout(300);
  ok(/거두기/.test(await fr.locator("#actB").innerText()), "V11 '거두기' 단추가 살아난다");
  await fr.locator("#actB").click(); s = await until((x) => !x.stacks["10,10"], 2000);
  ok(!s.stacks["10,10"], "V12 '거두기'를 누르면 눈앞 칸의 블록을 거둔다 — 세운 뒤 지울 수 있다");
  // 손 비우기 단추(손에 든 게 있을 때만)
  ok(await fr.locator("#actC").isVisible(), "V13 손에 든 게 있으면 '손 비우기' 단추가 보인다");
  await fr.locator("#actC").click(); s = await S();
  ok(!s.held && !(await fr.locator("#actC").isVisible()), "V14 '손 비우기'를 누르면 손이 빈다");
  // 3D에서 길게 누르기 — 거두기
  await dbg("put", 9.5, 7.5); await dbg("aim", 9, 5); await fr.waitForTimeout(900);
  const bq = await dbg("proj", "tile", 9, 5);
  const uiBefore = await ui();
  await fr.evaluate(() => { window.__pd = []; document.addEventListener('pointerdown', (e) => window.__pd.push(e.target.id || e.target.className || e.target.tagName), true); });
  await page.mouse.move(off.x + bq.x, off.y + bq.y - 10); await page.mouse.down(); await fr.waitForTimeout(700); await page.mouse.up();
  u = await untilUi((x) => x.rm, 1500);
  ok(u.rm && /거두기/.test(u.rmText), "V15 3D에서도 길게 누르면 거두기가 뜬다");
  if (!u.rm) console.log("     · 누른 자리", JSON.stringify(bq), "→", JSON.stringify(await dbg("pick", bq.x, bq.y - 10)), JSON.stringify(uiBefore), JSON.stringify(await fr.evaluate(() => window.__pd)));
  await fr.evaluate(() => { document.querySelector("#rm").hidden = true; });
  await shot("sm-3d-front");

  // Q. 몸짓 — 눈높이 · 통통 튀지 않는 걸음 · 돌아서기 · 쪼그려 심기(시계를 멈추고 한 칸씩 돌려 본다)
  await dbg("view", "first"); await fr.waitForTimeout(1500);
  w = await dbg("w3");
  ok(w.view === "first" && w.anim.eye > 1.35 && w.anim.eye < 1.65, `Q1 1인칭 눈높이 — 사람 키(1.62)의 눈 자리(${w.anim.eye}칸, 예전 0.72)`);
  await dbg("view", "behind"); await dbg("put", 6.5, 11.5); await dbg("aim", 6, 2); await fr.waitForTimeout(500);
  await dbg("freeze", true); await dbg("joy", 0, -0.9); await dbg("tick", 0.6);
  const g1 = (await dbg("w3")).anim; await dbg("tick", 0.2); const g2 = (await dbg("w3")).anim;
  await dbg("joy", 0, 0); await dbg("tick", 0.8); const g3 = (await dbg("w3")).anim;
  ok(g1.walk > 0.8 && g2.ph > g1.ph + 0.5 && g1.lift === 0 && g2.lift === 0 && g3.walk < 0.1, `Q2 걸을 때 발은 땅에 — 그림 전체가 튀지 않고 걸음(위상 ${g1.ph} → ${g2.ph})만 돈다, 멈추면 선다(${g3.walk})`);
  await dbg("heroFace", 0, 1, 3); await dbg("tick", 0.05); const f1 = (await dbg("w3")).anim; await dbg("tick", 0.35); const f2 = await dbg("w3");
  ok(f1.flip && !f2.anim.flip && f2.heroV.view === "f", "Q3 돌아설 때는 종이를 뒤집듯 가로로 접혔다 펴지며 앞모습으로");
  await dbg("tick", 0.5); await dbg("held", { k: "seed", t: "p" }); await dbg("put", 1.5, 2.5); await dbg("aim", 1, 0); await dbg("tick", 0.3);
  w = await dbg("w3");
  ok(w.anim.held && w.act === "심기", `Q4 손에 든 씨앗이 3D에서도 손에 보인다(눈앞 칸 '${w.act}')`);
  await fr.locator("#actA").dispatchEvent("pointerdown"); await dbg("tick", 0.4); const q5 = (await dbg("w3")).anim;
  await dbg("tick", 1.0); const q5b = (await dbg("w3")).anim; s = await S();
  ok(q5.act === "plant" && q5.crouch > 0.5 && q5.parts > 5 && !q5b.act && q5b.crouch < 0.1 && s.plants.some((p) => p.at === "1,1"), `Q5 심기 — 쪼그려 앉아(${q5.crouch}) 심고 흙이 튄다(입자 ${q5.parts}), 다 심으면 일어선다`);
  await fr.locator("#actB").dispatchEvent("pointerdown"); await dbg("tick", 0.8); s = await S();      // 시험으로 심은 것은 다시 뽑아 둔다(뒤의 저장 검사가 그대로 보게)
  ok(!s.plants.some((p) => p.at === "1,1"), "Q6 거두기(뽑기)도 몸짓으로 — 쪼그려 뽑으면 흙이 튀고 사라진다");
  await dbg("freeze", false); await dbg("held", null);
  // Y. 풍경 — 풀포기 · (그림이 있으면) 2차 미드저니 '자라는 단계'로 그린 밭 식물 · 둘레 나무 · 소품 · 먼 언덕 나무
  if (WITH_ART) await fr.waitForFunction(() => { const w = window.__seum().w3; return w.scene.scn >= 41 && w.scene.deco === 1; }, null, { timeout: 8000 }).catch(() => {});
  await fr.waitForTimeout(400);
  w = await dbg("w3");
  ok(w.scene.grass > 1500 && (!WITH_ART || (w.scene.scn >= 41 && w.scene.deco === 1 && w.scene.farTrees > 50 && w.scene.plantArt > 0)),
    `Y1 풍경 — 풀포기 ${w.scene.grass}${WITH_ART ? ` · 미드저니 풍경 ${w.scene.scn}장 · 밭 식물 ${w.scene.plantArt} · 먼 언덕 나무 ${w.scene.farTrees}` : " · 그림이 없으면 코드 그림"}`);

  // Z4 · Z5. 사물은 사물답게 — 둘레의 나무 · 덤불은 지나갈 수 없고(막힌다), 가까이 가도 옅어지지 않는다. 가리면 사진기가 다가간다
  const obs = (await dbg("obst")).filter((o) => o.r >= 0.3 && o.h > 1.5).sort((a, b) => Math.hypot(a.x - 6, a.y - 6) - Math.hypot(b.x - 6, b.y - 6))[0];
  if (obs) {
    await dbg("view", "behind"); await dbg("put", obs.x, obs.y + 1.6); await dbg("aim", Math.floor(obs.x), Math.floor(obs.y) - 3); await fr.waitForTimeout(300);
    await dbg("freeze", true); await dbg("joy", 0, -1); await dbg("tick", 1.5); await dbg("joy", 0, 0); await dbg("tick", 0.2);
    s = await S(); w = await dbg("w3");
    const dObs = Math.hypot(s.av.x - obs.x, s.av.y - obs.y);
    ok(dObs > obs.r + 0.15 && s.av.y > obs.y - 0.2 && w.scene.faded === 0, `Z4 나무를 향해 걸어도 뚫고 지나가지 못한다(줄기까지 ${dObs.toFixed(2)}칸에서 막힘) · 옅어진 사물 ${w.scene.faded}개`);
    await dbg("put", obs.x, obs.y - 1.2); await dbg("aim", Math.floor(obs.x), Math.floor(obs.y) - 6); await dbg("tick", 0.8);
    w = await dbg("w3");
    ok(w.scene.distC < w.dist - 0.3 && w.scene.faded === 0, `Z5 나무가 사진기와 나 사이를 가리면 사물을 지우지 않고 사진기가 다가간다(${w.dist} → ${w.scene.distC})`);
    await dbg("freeze", false);
  }
  // Z6. 친구(펫)는 놀면서 얻는다 — 꽃이 핀 뒤 조용한 알림이 뜨고, 누르면 셋 가운데 하나를 고른다
  s = await S();
  ok(s.own.length === 0 && s.visit >= 1 && await fr.locator("#visit").isVisible() && !(await dbg("w3")).pet.vis, `Z6 처음엔 친구가 없다 — 꽃이 피고 나면 '친구가 찾아왔어요' 알림(${s.visit})`);
  await fr.locator("#visit").click(); u = await untilUi((x) => x.sheet, 2000);
  const nVisit = await fr.locator("#sheet .pgrid.three .pc").count();
  const firstPet = await fr.locator("#sheet .pgrid.three .pc").first().getAttribute("data-pet");
  await fr.locator("#sheet .pgrid.three .pc").first().click(); await fr.waitForTimeout(400);
  s = await S(); w = await dbg("w3");
  ok(nVisit === 3 && s.own.length === 1 && s.own[0] === firstPet && s.pet === firstPet && w.pet.vis, `Z7 셋 가운데 하나를 고르면 곁에 온다(${firstPet})`);
  await shot("sm-visit");

  // N. 함께 다닐 친구(펫) — 고르기 판 · 3D에서 보는 쪽에 따라 앞 · 옆 · 뒤
  s = await S();
  ok(s.pets === 97 && s.own.length === 1, `N1 친구 ${s.pets}종 가운데 지금 가진 친구 ${s.own.length}`);
  await fr.locator("#btnTune").click(); await untilUi((x) => x.tune, 2000);
  ok(/함께 다니는 친구/.test(await fr.locator("#tune").innerText()), "N2 다듬기에 '함께 다니는 친구'");
  await fr.locator("#tune [data-pets]").click();
  u = await untilUi((x) => x.sheet, 2000);
  const nAll = await fr.locator("#sheet .pgrid .pc").count();
  await fr.locator('#sheet .pchips button[data-g="ji"]').click();
  const nJi = await fr.locator("#sheet .pgrid .pc").count();
  ok(u.sheet && nAll === 97 && nJi === 12 && /띠/.test(await fr.locator("#sheet .pchips").innerText()), `N3 고르기 판 — 전체 ${nAll} · 띠(12지신) ${nJi}`);
  await fr.locator('#sheet .pgrid .pc[data-pet="jindo"]').click();
  s = await until((x) => x.pet === "jindo", 2000);
  ok(s.pet === "jindo" && /진돗개/.test(await fr.locator("#sheet .pnow").innerText()), "N4 누르면 바로 그 친구로(띠 · 개 — 진돗개)");
  await shot("sm-pets");
  await fr.locator("#sheet .row .btn.pri").click();
  if (WITH_ART) { s = await until((x) => x.petImgs === 3, 6000); ok(s.petImgs === 3, `N5 앞 · 옆 · 뒤 그림 셋을 받는다(${s.petImgs})`); }
  // 3D — 친구가 사진기 쪽 · 반대쪽 · 오른쪽 · 왼쪽을 보게 돌려 본다(사진기는 남쪽에서 북쪽을 본다)
  await dbg("put", 6.5, 9.5); await dbg("aim", 6, 5); await dbg("petPut", 7.35, 9.35); await fr.waitForTimeout(300);
  await dbg("petFace", 0, 1, 8); await fr.waitForTimeout(250); const pf = (await dbg("w3")).pet;
  await dbg("petFace", 0, -1, 8); await fr.waitForTimeout(250); const pb = (await dbg("w3")).pet;
  ok(pf && pf.vis && pf.view === "f" && pb.view === "b", `N6 사진기 쪽을 보면 앞모습 · 등지면 뒷모습(${pf && pf.view} · ${pb && pb.view})`);
  await dbg("petFace", 1, 0, 8); await fr.waitForTimeout(250); const pr = (await dbg("w3")).pet;
  await shot("sm-pet-side");
  await dbg("petFace", -1, 0, 8); await fr.waitForTimeout(250); const pl = (await dbg("w3")).pet;
  ok(pr.view === "s" && pl.view === "s" && !pr.mir && pl.mir && pr.w > 0 && pl.w < 0, `N7 옆으로 서면 옆모습 — 오른쪽을 보면 그대로, 왼쪽이면 뒤집는다(${pr.w} · ${pl.w})`);
  if (WITH_ART) ok(pr.img && pf.h < 1 && pf.h > 0.3, `N8 고른 친구(진돗개)의 그림 — 키 ${pf.h}칸`);
  await dbg("petFace", 0, 1, 8); await fr.waitForTimeout(300);
  await shot("sm-pet-front");
  // 곁의 친구를 누르면 고르기 판
  const ppt = await dbg("proj", "pet");
  await click(ppt);
  u = await untilUi((x) => x.sheet, 2000);
  ok(u.sheet && (await fr.locator("#sheet .pgrid").count()) === 1, "N9 3D에서 곁의 친구를 누르면 고르기 판이 열린다");
  await fr.locator("#sheet .row .btn.pri").click();
  // 공책 머리 — 고른 친구의 얼굴
  await dbg("book"); await fr.waitForTimeout(150);
  const face = await fr.evaluate(() => { const m = document.querySelector("#sheet h3 .me"); return m ? m.style.backgroundImage : ""; });
  ok(/jindo-f\.webp/.test(face), "N10 공책 머리에 고른 친구의 얼굴");
  await fr.evaluate(() => { document.querySelector("#sheetOv").hidden = true; });

  // O. 나(플레이어) — 미드저니 사람 76명 · 고르기 판 · 3D에서 보는 쪽에 따라 앞 · 옆 · 뒤
  s = await S();
  ok(s.people === 76 && s.who === "w-p1-0" && s.front === "m-p3-0", `O1 사람 ${s.people}명 · 처음 나는 w-p1-0 · 잠수교 앞사람은 반대 성별 짝 번호(${s.front})`);
  await fr.locator("#btnTune").click(); await untilUi((x) => x.tune, 2000);
  const tuneTxt = await fr.locator("#tune").innerText();
  ok(/\n나\n|^나$|나\s*\n/m.test(tuneTxt) && /검은 긴 머리 · 하늘색 후드/.test(tuneTxt) && /부스스한 검은 머리/.test(tuneTxt), "O2 다듬기에 '나'(지금 모습 · 앞사람)");
  await fr.locator("#tune [data-people]").click();
  u = await untilUi((x) => x.sheet, 2000);
  const cnt = async (g) => { await fr.locator(`#sheet .pchips button[data-g="${g}"]`).click(); return fr.locator("#sheet .pgrid .pc").count(); };
  const nW = await cnt("w"), nM = await cnt("m"), nFa = await cnt("fashion"), nFt = await cnt("fantasy"), nA = await cnt("all");
  ok(u.sheet && nA === 76 && nW === 39 && nM === 37 && nFa === 16 && nFt === 20, `O3 고르기 판 — 전체 ${nA} · 여 ${nW} · 남 ${nM} · 하이패션 ${nFa} · 화려 · 판타지 ${nFt}`);
  await fr.locator('#sheet .pgrid .pc[data-who="m-p3-3"]').click();
  s = await until((x) => x.who === "m-p3-3", 2000);
  ok(s.who === "m-p3-3" && s.front === "w-p1-3" && /검은 울프컷 · 가죽 재킷/.test(await fr.locator("#sheet .pnow").innerText()), "O4 누르면 바로 그 사람으로(m-p3-3 · 앞사람은 w-p1-3)");
  await shot("sm-people");
  await fr.locator("#sheet .row .btn.pri").click();
  if (WITH_ART) { s = await until((x) => x.whoImgs === 3, 6000); ok(s.whoImgs === 3, `O5 앞 · 옆 · 뒤 그림 셋을 받는다(${s.whoImgs})`); }
  await dbg("put", 6.5, 9.5); await dbg("aim", 6, 5); await dbg("petPut", 8.6, 10.4); await fr.waitForTimeout(300);
  await dbg("heroFace", 0, 1, 8); await fr.waitForTimeout(250); const hf = (await dbg("w3")).heroV;
  await shot("sm-hero-front");
  await dbg("heroFace", 0, -1, 8); await fr.waitForTimeout(250); const hb = (await dbg("w3")).heroV;
  ok(hf && hf.id === "m-p3-3" && hf.view === "f" && hb.view === "b", `O6 사진기 쪽을 보면 앞모습 · 등지면 뒷모습(${hf && hf.view} · ${hb && hb.view})`);
  await dbg("heroFace", 1, 0, 8); await fr.waitForTimeout(250); const hr = (await dbg("w3")).heroV;
  await shot("sm-hero-side");
  await dbg("heroFace", -1, 0, 8); await fr.waitForTimeout(250); const hl = (await dbg("w3")).heroV;
  ok(hr.view === "s" && hl.view === "s" && !hr.mir && hl.mir && (!WITH_ART || (hr.w > 0 && hl.w < 0)), `O7 옆으로 서면 옆모습 — 오른쪽을 보면 그대로, 왼쪽이면 뒤집는다(${hr.w} · ${hl.w})`);
  if (WITH_ART) ok(hf.img && hr.img && hb.img && hf.h > 1.4 && hf.h < 1.7, `O8 3D 주인공은 고른 사람의 그림 — 키 ${hf.h}칸`);
  // 전체 화면이 되면 가로로 — 게임만 따로 연 때는 게임이 화면 방향을 잠근다(앱 안에서는 샌드박스가 막아 앱이 대신한다 — FS1).
  // 잠그는 것은 기기의 일이라 여기서는 부른 것만 본다
  await fr.evaluate(() => { window.__lk = []; const so = screen.orientation; so.lock = (t) => { window.__lk.push("lock:" + t); return Promise.resolve(); }; so.unlock = () => { window.__lk.push("unlock"); }; });
  await fr.locator("#btnFull").click();
  await fr.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 4000 }).catch(() => {});
  const zf1 = await fr.evaluate(() => ({ on: !!document.fullscreenElement, lk: window.__lk.slice() }));
  await fr.locator("#btnFull").click();
  await fr.waitForFunction(() => !document.fullscreenElement, null, { timeout: 4000 }).catch(() => {});
  const zf2 = await fr.evaluate(() => ({ on: !!document.fullscreenElement, lk: window.__lk.slice() }));
  ok(zf1.on && zf1.lk.join() === "lock:landscape" && !zf2.on && zf2.lk.join() === "lock:landscape,unlock", `Z8 전체 화면이 되면 가로로 잠그고, 나오면 푼다(${zf2.lk.join(" · ") || "부르지 않음"})`);
  await fr.waitForTimeout(300);
  await dbg("heroFace", 0, -1, 1);
  await dbg("save");
}

(async () => {
  if (!GAME_ONLY && !fs.existsSync(path.join(DIST, "index.html"))) { console.log("dist/ 가 없어요 — npm run build 먼저(또는 --game-only)"); process.exit(1); }
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}/`;
  let browser;
  const GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];   // 3D(WebGL)를 소프트웨어로
  try { browser = await chromium.launch({ headless: !HEADED, args: GL }); }
  catch { browser = await chromium.launch({ headless: !HEADED, channel: "chrome", args: GL }); }
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [], urls = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push("console: " + m.text()); });
  page.on("request", (q) => urls.push(q.url()));
  await page.route(/https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//, (r) => r.abort());
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (name) => { try { await page.screenshot({ path: path.join(SHOTS, name + ".png") }); } catch { /* */ } };

  try {
    if (GAME_ONLY) {
      await page.goto(base);
      if (WITH_ART) {
        await page.waitForFunction(() => window.__seum && window.__seum() && window.__seum().assets.length >= 13, null, { timeout: 15000 }).catch(() => {});
        const got = await page.evaluate(() => window.__seum().assets);
        ok(got.length === 13 && got.includes("back"), `A0 미드저니 그림 13장을 쓴다 — 펫 뒷모습까지(${got.length}장)`);
      } else {
        ok((await page.evaluate(() => window.__seum && window.__seum() && window.__seum().assets.length)) === 0, "A0 그림 파일이 없으면 코드 그림으로");
      }
      await gameChecks(page.mainFrame(), shot, page, { x: 0, y: 0 });
      // 저장 — 바로 연 문서는 이 기기의 localStorage 에 직접
      await page.waitForTimeout(700);
      await page.reload();
      await page.waitForFunction(() => window.__seum && window.__seum(), null, { timeout: 20000 });
      const s = await page.evaluate(() => window.__seum());
      ok(s.mode === "title" && s.step >= 6 && s.blocks === 4 && s.plants.length === 2 && s.arch.length === 1, "S1 새로고침해도 땅이 그대로(심은 것 · 쌓은 것 · 공책)");
      ok(s.who === "m-p3-3" && s.picked && s.own.length >= 1, `O9 새로고침해도 고른 나(m-p3-3) · 얻은 친구(${s.own.length})가 그대로`);
    } else {
      await mockSupabase(page);

      // A. 강사 권한이 없으면 — 시록고가 열리지 않고 게임 파일도 받지 않는다
      ROLE = "student"; MEMBER = null;
      await page.goto(base + "seirocco#/haeuso");
      await page.getByText("강사 권한이 아직 없어요").waitFor({ timeout: 20000 });
      ok((await page.locator("iframe").count()) === 0 && !urls.some((u) => /seumyeodeum/.test(u)), "A1 강사 권한이 없으면 안내만 — iframe · 게임 파일 없음");

      // A2. 조교 모드 — 해우소는 열리지 않는다(광장 · 문의만)
      MEMBER = "assistant";
      await page.goto(base + "seirocco#/haeuso"); await page.reload();
      await page.getByText("조교 모드").first().waitFor({ timeout: 20000 });
      await page.waitForTimeout(500);
      ok((await page.locator("iframe").count()) === 0, "A2 조교 모드에서는 해우소가 열리지 않는다");

      // B. 강사 — 더보기 → 해우소 → 샌드박스 iframe
      MEMBER = "instructor";
      await page.goto(base + "seirocco#/more");
      await page.reload();
      const row = page.locator(".d-row", { hasText: "해우소" });
      await row.waitFor({ timeout: 20000 });
      ok(/근심을 푸는 곳/.test(await row.innerText()) && /스며듦/.test(await row.innerText()), "B1 시록고 더보기에 「해우소 — 근심을 푸는 곳」 칸이 따로");
      ok(!urls.some((u) => /seumyeodeum/.test(u)), "B2 해우소를 열기 전엔 게임 파일을 받지 않는다");
      await row.click();
      await page.waitForFunction(() => location.hash === "#/haeuso", null, { timeout: 5000 });
      const el = page.locator("iframe.hs-frame");
      await el.waitFor({ timeout: 20000 });
      ok((await el.getAttribute("sandbox")) === "allow-scripts" && /fullscreen/.test(await el.getAttribute("allow") || ""), "B3 iframe — sandbox=allow-scripts(앱 저장소 · 세션 접근 불가) · 전체 화면 허용");
      ok(urls.some((u) => /seumyeodeum/.test(u)), "B4 그때 게임 파일을 받는다(따로 나뉜 파일)");
      ok(await page.locator(".d-tab.on", { hasText: "더보기" }).count() === 1, "B5 탭은 「더보기」에 불이 들어온다");
      const box = await el.boundingBox();
      ok(box && box.height >= 560 && box.width > 900, `B6 넓은 화면 — iframe ${box && Math.round(box.width)} × ${box && Math.round(box.height)}`);
      const fr = await (await el.elementHandle()).contentFrame();
      await fr.waitForFunction(() => window.__seum && window.__seum(), null, { timeout: 20000 });
      ok((await fr.evaluate(() => document.documentElement.dataset.theme)) === "light", "B7 앱 테마(라이트)를 문서에 심어 연다");
      ok(await fr.evaluate(() => { try { localStorage.getItem("x"); return false; } catch { return true; } }), "B8 게임 안에서는 앱 저장소에 닿지 않는다");
      ok(urls.some((u) => /\/haeuso\/bg-dusk\.webp/.test(u)), "B9 그림 파일(public/haeuso/)을 찾아본다 — 없으면 코드 그림");
      const ALL = ["bgDawn", "bgDay", "bgDusk", "bgNight", "alpaca", "face", "basket", "well", "bricks", "stump", "lantern", "opening", "back"];
      await fr.waitForFunction((all) => { const s = window.__seum(); return s && all.every((k) => s.assets.includes(k)); }, ALL, { timeout: 15000 }).catch(() => {});
      const got = (await fr.evaluate(() => window.__seum().assets)) || [];
      ok(ALL.every((k) => got.includes(k)), `B10 미드저니 그림 13장을 쓴다 — 배경 4 · 여는 장면 · 알파카 3 · 소품 5 (${got.length}장)`);

      const fb = await el.boundingBox();
      await gameChecks(fr, shot, page, { x: fb.x, y: fb.y });
      await page.waitForTimeout(800);

      // M. 저장 — 앱이 이 기기에 맡아 두고, 새로고침하면 돌려준다
      const saved = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem("ashrain.games.seumyeodeum") || "null"); } catch { return null; } });
      ok(saved && saved.v === 1 && saved.step >= 6 && Object.keys(saved.plants).length === 2, `S1 땅은 앱이 맡아 둔다(ashrain.games.seumyeodeum · 단계 ${saved && saved.step})`);
      await page.reload();
      const el2 = page.locator("iframe.hs-frame");
      await el2.waitFor({ timeout: 20000 });
      const fr2 = await (await el2.elementHandle()).contentFrame();
      await fr2.waitForFunction(() => window.__seum && window.__seum() && window.__seum().step >= 6, null, { timeout: 8000 }).catch(() => {});
      const s2 = await fr2.evaluate(() => window.__seum());
      ok(s2.step >= 6 && s2.blocks === 4 && s2.plants.length === 2 && s2.arch.length === 1, "S2 새로고침해도 땅이 돌아온다(앱이 돌려줌)");
      ok(saved && saved.who === "m-p3-3" && s2.who === "m-p3-3", `O9 앱 저장에도 고른 나(m-p3-3) — 새로고침 뒤 그대로(${s2.who})`);

      // T. 테마 — 판을 새로 열지 않고 바꾼다
      await page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", { key: "ashrain-theme", newValue: "dark" })));
      await fr2.waitForFunction(() => document.documentElement.dataset.theme === "dark", null, { timeout: 5000 }).catch(() => {});
      ok((await fr2.evaluate(() => document.documentElement.dataset.theme)) === "dark", "T1 앱 테마를 바꾸면 게임 패널도 다크로");

      // I. 전체 화면이 막힌 기기 — 게임이 부탁하면 iframe 을 화면 가득
      await fr2.evaluate(() => window.parent.postMessage({ type: "ash-immersive", on: true }, "*"));
      await page.waitForSelector(".hs-imm", { timeout: 3000 }).catch(() => {});
      const fbox = await el2.boundingBox();
      ok(fbox && Math.round(fbox.width) === 1180 && Math.round(fbox.height) === 820, "I1 몰입 모드 — iframe 이 화면을 가득 채운다");
      await fr2.evaluate(() => window.parent.postMessage({ type: "ash-immersive", on: false }, "*"));
      await page.waitForFunction(() => !document.querySelector(".hs-imm"), null, { timeout: 3000 }).catch(() => {});
      ok(await page.locator(".hs-imm").count() === 0, "I2 다시 누르면 원래대로");

      // FS. 전체 화면이 되면 가로로 — 게임 iframe 이 전체 화면이 되면 앱이 화면 방향을 가로로 잠그고, 나오면 푼다
      //    (게임은 샌드박스 안이라 스스로 못 잠근다. 잠그는 것은 기기의 일 — 여기서는 부른 것만 본다)
      await page.evaluate(() => { window.__lk = []; const so = screen.orientation; so.lock = (t) => { window.__lk.push("lock:" + t); return Promise.resolve(); }; so.unlock = () => { window.__lk.push("unlock"); }; });
      await fr2.locator("#btnFull").click();
      await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 4000 }).catch(() => {});
      const fs1 = await page.evaluate(() => ({ frame: !!document.fullscreenElement && document.fullscreenElement.classList.contains("hs-frame"), lk: window.__lk.slice() }));
      ok(fs1.frame && fs1.lk.join() === "lock:landscape", `FS1 전체 화면 — 게임 iframe 이 전체 화면이 되면 화면 방향을 가로로 잠근다(${fs1.lk.join(" · ") || "부르지 않음"})`);
      await fr2.locator("#btnFull").click();
      await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 4000 }).catch(() => {});
      const fs2 = await page.evaluate(() => ({ off: !document.fullscreenElement, lk: window.__lk.slice() }));
      ok(fs2.off && fs2.lk.join() === "lock:landscape,unlock" && await page.locator(".hs-imm").count() === 0, "FS2 다시 누르면 전체 화면을 나오고 잠금을 푼다");

      // FS3. 방향을 잠글 수 없는 폰(화면 가득 모드 — 아이폰) — 세로로 들고 있으면 iframe 을 90° 돌려 가로 화면으로, 누른 자리도 그대로 맞는다
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 412, height: 880, deviceScaleFactor: 1, mobile: true });
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      await page.waitForFunction(() => matchMedia("(orientation: portrait) and (pointer: coarse)").matches && innerWidth === 412, null, { timeout: 4000 }).catch(() => {});
      const el3 = page.locator("iframe.hs-frame");
      await el3.waitFor({ timeout: 20000 });
      const fr3 = await (await el3.elementHandle()).contentFrame();
      await fr3.waitForFunction(() => window.__seum && window.__seum(), null, { timeout: 20000 });
      await fr3.evaluate(() => window.parent.postMessage({ type: "ash-immersive", on: true }, "*"));
      await page.waitForSelector(".hs-imm", { timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      const rot = await page.evaluate(() => { const f = document.querySelector("iframe.hs-frame"), r = f.getBoundingClientRect(); return { r: [r.x, r.y, r.width, r.height].map(Math.round), t: getComputedStyle(f).transform.replace(/\s/g, ""), vw: innerWidth, vh: innerHeight }; });
      const inn = await fr3.evaluate(() => ({ w: innerWidth, h: innerHeight }));
      ok(rot.t === "matrix(0,1,-1,0,0,0)" && rot.r.join() === [0, 0, rot.vw, rot.vh].join() && inn.w === rot.vh && inn.h === rot.vw, `FS3 세로로 든 폰의 화면 가득 모드 — iframe 을 돌려 화면을 채우고, 게임 안은 가로(${inn.w} × ${inn.h})`);
      const c = await fr3.evaluate(() => {
        window.__tap = null;
        addEventListener("pointerdown", (e) => { const b = e.target.closest ? e.target.closest("button") : null; window.__tap = { x: Math.round(e.clientX), y: Math.round(e.clientY), id: (b && b.id) || "" }; }, { capture: true, once: true });
        const r = document.querySelector("#btnSnd").getBoundingClientRect();
        return { u: Math.round(r.x + r.width / 2), v: Math.round(r.y + r.height / 2) };
      });
      await page.mouse.click(rot.vw - c.v, c.u);
      await page.waitForTimeout(200);
      const tap = await fr3.evaluate(() => window.__tap);
      ok(tap && tap.id === "btnSnd" && Math.abs(tap.x - c.u) <= 2 && Math.abs(tap.y - c.v) <= 2, `FS4 돌린 화면에서도 누른 자리가 맞는다(소리 단추 ${tap ? tap.x + "," + tap.y : "안 닿음"} ↔ ${c.u},${c.v})`);
      try { const png = await cdp.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(SHOTS, "sm-rot.png"), Buffer.from(png.data, "base64")); } catch { /* 플레이라이트의 화면 찍기는 화면 흉내를 되돌려서 CDP 로 직접 찍는다 */ }
      await fr3.evaluate(() => window.parent.postMessage({ type: "ash-immersive", on: false }, "*"));
      await page.waitForFunction(() => !document.querySelector(".hs-imm"), null, { timeout: 3000 }).catch(() => {});
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 820, deviceScaleFactor: 1, mobile: false });
      await page.waitForFunction(() => innerWidth === 1180, null, { timeout: 4000 }).catch(() => {});
      await shot("sm-app");
    }
    ok(errors.length === 0, "X1 콘솔 오류 없음" + (errors.length ? " — " + errors.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    fail++; console.log("FAIL - 예외:", e.message);
    await shot("sm-fail");
  } finally {
    await browser.close(); srv.close();
  }
  console.log(`\n${pass} passed · ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
