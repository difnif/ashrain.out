// 선빵스타즈(#/admin/games/sb) 스모크 — 관리자 게임 자리와 게임을 실제 브라우저로 해 본다(캐릭터 30 · 스터디룸 대전(6각형 맵, 기본) · 클래식 처치전 3대3 · 5대5 · 훈련장 · 전체 화면).
//   node tests/smoke/sbstars.smoke.mjs [--headed]     빌드 후(dist/ 필요): 비관리자 막힘 · 관리자 iframe · 상단 바 · 전투 중 상단 바 숨김 · 진행 저장 + 게임 검사
//   node tests/smoke/sbstars.smoke.mjs --game-only    빌드 없이 게임 HTML 한 장만 바로 열어 게임 검사
// 준비: playwright + Chromium. 30초 ~ 1분. 키패드 · 조이스틱 · 단추는 진짜 클릭 · 터치(PointerEvent)로, 필살기 게이지와 시간 끝은 갈고리(__sbstars)로.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { try { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); } catch { ({ chromium } = require("/opt/npm-tools/node_modules/playwright")); } }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIST = path.join(ROOT, "dist");
const GAME = path.join(ROOT, "src/features/games/sbstars.html");
const HEADED = process.argv.includes("--headed");
const GAME_ONLY = process.argv.includes("--game-only");
const SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, "http://x");
      let f = GAME;
      if (!GAME_ONLY) {
        f = path.join(DIST, decodeURIComponent(u.pathname));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
      }
      res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}

// ── Supabase 모의 — 역할만 바꿔 가며(games.smoke.mjs 와 같은 꼴) ──
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "smoke@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: {}, factors: [], created_at: "2026-01-01T00:00:00Z" };
const JWT = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: 9999999999, iat: 1700000000, aal: "aal1", amr: [{ method: "password", timestamp: 1700000000 }], session_id: "s1" })}.sig`;
const SESSION = { access_token: JWT, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r1", user: USER };
let ROLE = "student";
const profile = () => ({ id: USER.id, role: ROLE, member_code: "SMOKE", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "1990-03-01", settings: {} });
async function mockSupabase(page) {
  await page.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (obj, headers = {}) => route.fulfill({ status: 200, contentType: "application/json", headers, body: JSON.stringify(obj) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(USER);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/storage/v1/object/list")) return json([]);
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0];
      const wantObj = accept.includes("pgrst.object");
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
      if (table === "profiles") return json(wantObj ? profile() : [profile()]);
      if (req.method() === "POST") return json(wantObj ? {} : []);
      return json(wantObj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await page.addInitScript(([key, sess]) => {
    if (window.top !== window) return;
    localStorage.setItem(key, JSON.stringify(sess));
    if (!localStorage.getItem("ashrain-theme")) localStorage.setItem("ashrain-theme", "light");
  }, ["sb-placeholder-auth-token", SESSION]);
}

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) { pass++; console.log("ok   -", name); } else { fail++; console.log("FAIL -", name); } };
const typeAns = async (fr, s) => { for (const ch of String(s).replace(/-/g, "−")) await fr.locator(`#kp button[data-key="${ch}"]`).click(); };
const touch = (fr, type, id, x, y) => fr.evaluate(([type, id, x, y]) => document.getElementById("cv").dispatchEvent(
  new PointerEvent(type, { pointerId: id, pointerType: "touch", clientX: x, clientY: y, bubbles: true, isPrimary: true, button: 0 })), [type, id, x, y]);
const drag = async (fr, id, x, y, dx, dy, holdMs = 120) => { await touch(fr, "pointerdown", id, x, y); await touch(fr, "pointermove", id, x + dx, y + dy); await sleep(holdMs); await touch(fr, "pointerup", id, x + dx, y + dy); };

// ── 게임 검사 — fr: 게임 문서가 든 프레임 ──
async function sbChecks(fr, shot, app) {
  await fr.locator("#lobby").waitFor({ timeout: 20000 });
  await fr.waitForFunction(() => !!window.__sbstars, null, { timeout: 20000 });
  await fr.waitForFunction(() => document.getElementById("help").classList.contains("open"), null, { timeout: 5000 }).catch(() => {});
  ok(await fr.evaluate(() => document.getElementById("help").classList.contains("open")), "G1 처음 열면 게임 방법을 보여 준다");
  await fr.locator("#help [data-close]").click();
  const st = await fr.evaluate(() => { const S = __sbstars.S; return { lines: S.lines.length, fuel: S.lines.reduce((s, L) => s + L.fuel, 0), slopes: new Set(S.lines.map((L) => L.n + "/" + L.d)).size, ammo: S.ammo, lobs: S.lobs.length, shocks: S.shocks, cnt: S.cnt.length, prb: S.prb.length }; });
  ok(st.lines > 1000 && st.slopes === 22 && st.ammo >= 300 && st.lobs >= 16 && st.shocks >= 8 && st.cnt >= 3 && st.prb >= 3,
    `G2 문제를 많이 푼 상태로 시작 — 초대형 맵까지 덮는 직선 ${st.lines}개(기울기 ${st.slopes}가지) · 탄환 ${st.ammo} · 투척 ${st.lobs} · 충격파 ${st.shocks} · 부스터 ${st.cnt + st.prb}`);
  const roles = await fr.evaluate(() => { const c = {}; for (const ch of __sbstars.CH) c[ch.role] = (c[ch.role] || 0) + 1; return c; });
  ok((await fr.locator(".ch").count()) === 30 && Object.keys(roles).length === 8, `G3 캐릭터 30 — 역할 ${Object.entries(roles).map(([k, v]) => k + " " + v).join(" · ")}`);
  await fr.locator('#rolef [data-r="탱커"]').click();
  ok((await fr.locator(".ch:not([hidden])").count()) === 5, "G3 역할 거르기 — 탱커만 5명");
  await fr.locator('#rolef [data-r="all"]').click();
  await fr.locator("#ch-sol").click();
  const chd = await fr.locator("#chd").innerText();
  ok(/솔/.test(chd) && /데카르트 저격/.test(chd) && /가우스의 합/.test(chd) && /르네 데카르트 — \(x, y\)/.test(chd), "G3 고른 캐릭터(솔)의 기본 공격 · 필살기 · 수학자 상징(수학자 상징 DB)");
  const looks = await fr.evaluate(() => new Set(__sbstars.CH.map((c) => [c.look.hw, c.look.hr, c.look.top, c.look.tc, c.wp].join("|"))).size);
  ok(looks === 30, "G3 서른 명의 생김새(머리 · 상반신 · 하반신 · 든 것)가 모두 다르다");
  const l1 = await fr.evaluate(() => ({ rule: __sbstars.S.rule, info: getComputedStyle(document.getElementById("hexInfo")).display !== "none", cls: getComputedStyle(document.querySelector("main.grid.classic")).display === "none", go: document.getElementById("go").textContent, grade: getComputedStyle(document.getElementById("gradesel")).display !== "none" }));
  ok(l1.rule === "hex" && l1.info && l1.cls && /대전 시작/.test(l1.go) && l1.grade, "L1 기본 모드는 스터디룸 대전 — 로비에 6각형 맵 안내 · 시작 문제(학년) 고르기, 클래식 문제 칸은 숨김");
  await fr.locator('#rulesel [data-r="ko"]').click();
  ok(await fr.evaluate(() => getComputedStyle(document.querySelector("main.grid.classic")).display !== "none" && getComputedStyle(document.getElementById("hexInfo")).display === "none"), "L1 「클래식 처치전」을 고르면 직선 문제 칸이 보인다");

  const ans = await fr.evaluate(() => { const p = __sbstars.cur.lin; return { a: SB.fs(p.ans.a), b: String(p.ans.b), lock: !!p.blanks[0].lock }; });
  if (!ans.lock) { await fr.locator("#bl-a").click(); await typeAns(fr, ans.a); }
  await fr.locator("#bl-b").click(); await typeAns(fr, ans.b); await fr.locator("#okKey").click();
  const g4 = await fr.evaluate(() => ({ fb: document.getElementById("fb").textContent, log: document.querySelector("#log .li").textContent, fuel: __sbstars.S.lines.reduce((s, L) => s + L.fuel, 0), cnt: __sbstars.S.cnt.length }));
  ok(/정답/.test(g4.fb) && /획득/.test(g4.log) && g4.fuel > st.fuel && g4.cnt === st.cnt - 1, `G4 일차함수를 키패드로 맞히면 길이 늘고 파스칼 부스터 하나를 쓴다(+${Math.round(g4.fuel - st.fuel)}칸)`);
  await fr.locator("#tab-cnt").click(); await fr.locator("#bl-n").click(); await typeAns(fr, "999"); await fr.locator("#okKey").click();
  ok(/다시/.test(await fr.locator("#fb").innerText()), "G5 틀리면 「다시」 — 보상 없음");
  await fr.locator("#tab-eq2").click();
  const q = await fr.evaluate(() => ({ r: __sbstars.cur.eq2.ans.map(String), dbl: __sbstars.cur.eq2.dbl, lobs: __sbstars.S.lobs.length, shocks: __sbstars.S.shocks }));
  await fr.locator("#bl-r1").click(); await typeAns(fr, q.r[1]); await fr.locator("#bl-r2").click(); await typeAns(fr, q.r[0]); await fr.locator("#okKey").click();
  const q2 = await fr.evaluate(() => ({ lobs: __sbstars.S.lobs.length, shocks: __sbstars.S.shocks }));
  ok(q.dbl ? q2.shocks === q.shocks + 1 : q2.lobs === q.lobs + 1, `G6 이차방정식(두 근 순서를 바꿔 넣어도) → ${q.dbl ? "알콰리즈미 충격파" : "브라마굽타 투척"} +1`);
  await fr.locator("#tab-lin").click();
  await sleep(300); await shot("sbstars-lobby");

  await fr.locator('#mode [data-m="3"]').click(); await fr.locator('#rulesel [data-r="ko"]').click();
  await fr.locator("#go").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.cd <= 0, null, { timeout: 8000 });
  const b0 = await fr.evaluate(() => ({ units: __sbstars.U.length, mine: __sbstars.U.filter((u) => u.team === 0).length, ch: __sbstars.P.ch.name, w: __sbstars.AR.x1 - __sbstars.AR.x0, h: __sbstars.AR.y1 - __sbstars.AR.y0, goal: __sbstars.B.goal }));
  ok(b0.units === 6 && b0.mine === 3 && b0.ch === "솔" && b0.w === 28 && b0.h === 20, `G7 3대3 처치전 — 내 캐릭터 솔 + 아군 AI 둘 · 적 AI 셋, 맵 ${b0.w} × ${b0.h}(예전의 2배) · ${b0.goal}점 먼저`);
  if (app) ok((await app.page.locator(".ag-root.ag-imm").count()) === 1, "G7 전투 중에는 앱 상단 바를 숨긴다(ash-immersive)");

  const [W, H] = await fr.evaluate(() => [innerWidth, innerHeight]);
  const before = await fr.evaluate(() => ({ x: __sbstars.P.x, y: __sbstars.P.y }));
  const mx = Math.round(W * 0.15), my = H - 140;
  await touch(fr, "pointerdown", 11, mx, my); await touch(fr, "pointermove", 11, mx + 60, my - 45);
  const onLine = [];
  for (let i = 0; i < 6; i++) { await sleep(150); onLine.push(await fr.evaluate(() => { const P = __sbstars.P, L = P.line; if (!L) return P.snap ? "snap" : "none"; const a = L.n / L.d; return P.snap ? "snap" : Math.abs(a * P.x - P.y + L.b) / Math.hypot(1, a) < 0.06 ? "on" : "off"; })); }
  const g8 = await fr.evaluate(() => { const P = __sbstars.P, L = P.line; return { x: P.x, y: P.y, line: L && [L.n, L.d, L.b], fuel: L && L.fuel, dist: __sbstars.B.stats.dist, eqn: document.getElementById("eqn").textContent }; });
  ok(Math.hypot(g8.x - before.x, g8.y - before.y) > 1 && !onLine.includes("off") && onLine.includes("on") && /y =/.test(g8.eqn),
    `G8 왼쪽 조이스틱 — 가진 직선 위로만 달린다(${g8.line && g8.line.join(",")} · ${g8.dist.toFixed(1)}칸 · 표본 ${onLine.join(" ")})`);
  ok(g8.fuel < 40, `G8 달린 만큼 그 직선의 이동값이 준다(남은 ${g8.fuel && g8.fuel.toFixed(1)}칸)`);
  await shot("sbstars-move");
  await touch(fr, "pointerup", 11, mx + 60, my - 45);
  // 깜빡임 방지 — 분수 기울기(¼ 같은 두 줄 분수)와 정수 기울기를 오가도 상단 줄 높이가 그대로이고, 전투 캔버스는 그리는 순간(draw)에만 크기를 바꾼다
  const g8b = await fr.evaluate(async () => {
    const H = __sbstars, P = H.P, hud = document.getElementById("hud"), cv = document.getElementById("cv"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const proto = HTMLCanvasElement.prototype, outside = [], sets = [];
    const spy = (k) => { const d = Object.getOwnPropertyDescriptor(proto, k); return { get() { return d.get.call(this); }, set(v) { const st = (new Error().stack || "").split("\n").slice(1, 4).join(" "); sets.push(k); if (!/\bdraw\b/.test(st)) outside.push(st.slice(0, 160)); d.set.call(this, v); }, configurable: true }; };
    Object.defineProperty(cv, "width", spy("width")); Object.defineProperty(cv, "height", spy("height"));
    const L0 = P.line, hs = [];
    for (const [n, d] of [[1, 4], [2, 1], [-2, 3], [3, 1], [1, 4], [-1, 1]]) { P.line = { n, d, b: 1, fuel: 30 }; P.lastMove = H.B.t; await wait(180); hs.push(Math.round(hud.getBoundingClientRect().height * 10) / 10); }
    P.line = L0;
    // 화면 배율이 바뀌어도(회전 · 전체 화면 · 창 크기) 지우기와 다시 그리기가 같은 순간에
    const od = Object.getOwnPropertyDescriptor(window, "devicePixelRatio");
    Object.defineProperty(window, "devicePixelRatio", { get: () => 1.5, configurable: true }); dispatchEvent(new Event("resize")); await wait(120);
    const w15 = cv.width; if (od) Object.defineProperty(window, "devicePixelRatio", od); else delete window.devicePixelRatio; dispatchEvent(new Event("resize")); await wait(120);
    delete cv.width; delete cv.height;
    return { hs, outside, sets: sets.length, w15, iw: innerWidth };
  });
  ok(new Set(g8b.hs).size === 1, `G8 분수 · 정수 기울기를 오가도 상단 줄 높이 그대로(${[...new Set(g8b.hs)].join(" · ")}px)`);
  ok(g8b.outside.length === 0 && g8b.sets >= 2 && g8b.w15 === Math.round(g8b.iw * 1.5), `G8 전투 캔버스 크기는 그리는 순간에만 바꾼다(바꿈 ${g8b.sets}번, 그리기 밖 ${g8b.outside.length}번${g8b.outside.length ? " — " + g8b.outside[0] : ""})`);

  const ammo0 = await fr.evaluate(() => __sbstars.S.ammo);
  await drag(fr, 12, W - 130, H - 140, -10, -70);
  ok((await fr.evaluate(() => __sbstars.S.ammo)) === ammo0 - 1 && (await fr.evaluate(() => __sbstars.B.stats.atk)) >= 1, "G9 오른쪽 조이스틱을 끌었다 놓으면 탄환 1발로 기본 공격");
  await fr.evaluate(() => { const P = __sbstars.P; P.sup = P.ch.sup.need; });
  const bp = await fr.evaluate(() => __sbstars.btnPos());
  await sleep(350);
  const n0 = await fr.evaluate(() => __sbstars.shotN);
  await drag(fr, 13, bp.sup.x, bp.sup.y, 0, -60);
  await sleep(1000);
  const g10 = await fr.evaluate(() => ({ sup: __sbstars.P.sup, fired: __sbstars.shotN }));
  ok(g10.sup === 0 && g10.fired - n0 >= 10, `G10 필살기 단추 — 가우스의 합 10연사(1초 동안 쏜 탄 ${g10.fired - n0}발 — 아군 · 적 AI 탄 포함)`);
  await shot("sbstars-super");
  const gl = await fr.evaluate(() => ({ lobs: __sbstars.S.lobs.length, shocks: __sbstars.S.shocks }));
  await drag(fr, 14, bp.bra.x, bp.bra.y, 0, -60);
  await touch(fr, "pointerdown", 15, bp.shk.x, bp.shk.y); await touch(fr, "pointerup", 15, bp.shk.x, bp.shk.y);
  const gl2 = await fr.evaluate(() => ({ lobs: __sbstars.S.lobs.length, shocks: __sbstars.S.shocks, flying: __sbstars.lobs }));
  ok(gl2.lobs === gl.lobs - 1 && gl2.flying >= 1 && gl2.shocks === gl.shocks - 1, "G11 브라마굽타 투척(끌어 겨누기) · 알콰리즈미 충격파(톡) 단추");
  await sleep(1500);
  await fr.evaluate(() => { __sbstars.B.left = 0.05; });
  await fr.waitForFunction(() => document.getElementById("result").classList.contains("open"), null, { timeout: 6000 }).catch(() => {});
  ok(await fr.evaluate(() => document.getElementById("result").classList.contains("open")), "G12 시간이 끝나면 결과(처치 · 준 피해 · 달린 거리 · 남은 길)");
  await shot("sbstars-result");
  await fr.locator("#toLobbyBtn").click();
  await sleep(200);
  ok(await fr.locator("#lobby").isVisible(), "G12 로비로 돌아온다");
  if (app) ok((await app.page.locator(".ag-root.ag-imm").count()) === 0, "G12 로비에서는 앱 상단 바가 다시 보인다");

  // F. 전체 화면 — Fullscreen API(안 되면 몰입 모드)
  await fr.locator("#fsL").click(); await sleep(500);
  const f1 = await fr.evaluate(() => __sbstars.fs());
  ok((f1.el || f1.imm) && /끝/.test(await fr.locator("#fsL").innerText()), `F1 전체 화면 켜기(${f1.el ? "Fullscreen API" : "몰입 모드"})`);
  await fr.locator("#fsL").click(); await sleep(500);
  const f2 = await fr.evaluate(() => __sbstars.fs());
  ok(!f2.el && !f2.imm, "F2 전체 화면 끄기");

  // K. 5대5 처치전
  await fr.locator('#mode [data-m="5"]').click();
  await fr.locator("#go").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.cd <= 0, null, { timeout: 8000 });
  await sleep(1500);
  const k5 = await fr.evaluate(() => ({ units: __sbstars.U.length, t0: __sbstars.U.filter((u) => u.team === 0).length, chars: new Set(__sbstars.U.map((u) => u.ch.k)).size, goal: __sbstars.B.goal }));
  ok(k5.units === 10 && k5.t0 === 5 && k5.chars === 10, `K1 5대5 — 열 명 모두 다른 캐릭터 · ${k5.goal}점 먼저`);
  await shot("sbstars-5v5");
  await fr.evaluate(() => __sbstars.toLobby()); await sleep(200);

  // H. 스터디룸 대전(6각형 맵) — 기본 모드
  await fr.locator('#rulesel [data-r="hex"]').click(); await fr.locator('#mode [data-m="3"]').click();
  ok(await fr.evaluate(() => getComputedStyle(document.getElementById("hexInfo")).display !== "none"), "H0 스터디룸 대전을 다시 고르면 6각형 맵 안내");
  await fr.locator("#go").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.cd <= 0, null, { timeout: 8000 });
  const hh1 = await fr.evaluate(() => { const H = __sbstars; H.HX.cap = 99; return { rule: H.B.rule, free: H.B.free, n: H.U.length, w: +(H.AR.x1 - H.AR.x0).toFixed(1), w2: +(2 * H.HEX.R2).toFixed(1), R: H.HEX.R, h: +(H.AR.y1 - H.AR.y0).toFixed(1), d: Math.hypot(H.P.x - H.HEX.rooms[0].x, H.P.y - H.HEX.rooms[0].y), left: H.B.left, btn: getComputedStyle(document.getElementById("roomBtn")).display !== "none" }; });
  ok(hh1.rule === "hex" && hh1.free && hh1.n === 6 && hh1.R === 130 && hh1.w === hh1.w2 && hh1.d < 6.2 && hh1.left > 895 && hh1.left <= 900 && hh1.btn, `H1 스터디룸 대전 3대3 — 아주 큰 6각형 맵(한 변 ${hh1.R}, 변 도로까지 ${hh1.w} × ${hh1.h}), 우리 스터디룸 앞에서 시작, 15분, 귀환 · 스터디룸 단추`);
  if (app) ok((await app.page.locator(".ag-root.ag-imm").count()) === 1, "H1 전투 중에는 앱 상단 바를 숨긴다");
  await fr.evaluate(() => { for (const u of __sbstars.U) if (u !== __sbstars.P) u.st.stunT = 1e9; });
  const hq0 = await fr.evaluate(() => ({ x: __sbstars.P.x, y: __sbstars.P.y }));
  await touch(fr, "pointerdown", 41, mx, my); await touch(fr, "pointermove", 41, mx + 70, my); await sleep(800);
  await touch(fr, "pointermove", 41, mx + 45, my - 55); await sleep(800);
  const hq1 = await fr.evaluate(() => { const P = __sbstars.P; return { x: P.x, y: P.y, on: !__sbstars.solidAt(P.x, P.y, P.r, null) }; });
  await touch(fr, "pointerup", 41, mx + 45, my - 55);
  ok(Math.hypot(hq1.x - hq0.x, hq1.y - hq0.y) > 3 && hq1.on, `H2 자유 이동 — 도로를 따라 ${Math.hypot(hq1.x - hq0.x, hq1.y - hq0.y).toFixed(1)}칸(비스듬히 밀어도 도로 가장자리를 따라 미끄러짐)`);
  const ham0 = await fr.evaluate(() => __sbstars.S.ammo), hat0 = await fr.evaluate(() => __sbstars.B.stats.atk);
  await drag(fr, 42, W - 130, H - 140, -10, -70);
  ok((await fr.evaluate(() => __sbstars.S.ammo)) === ham0 && (await fr.evaluate(() => __sbstars.B.stats.atk)) > hat0, "H2 기본 공격은 탄환을 쓰지 않는다");
  await fr.evaluate(() => { const P = __sbstars.P, r = __sbstars.HEX.rooms[0]; P.x = r.x + 4; P.y = r.y; });
  await sleep(250);
  ok(/들어가기/.test(await fr.locator("#roomBtn").innerText()), "H3 앞마당에서는 「스터디룸 들어가기」");
  await fr.locator("#roomBtn").click(); await sleep(150);
  const hw0 = await fr.evaluate(() => __sbstars.mobs.filter((m) => m.wk && m.team === 0).length);
  for (let i = 0; i < 4; i++) { const a = await fr.evaluate(() => __sbstars.P.room.q.a); for (const ch of String(a).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); }
  const hw1 = await fr.evaluate(() => ({ n: __sbstars.mobs.filter((m) => m.wk && m.team === 0).length, hv: __sbstars.mobs.filter((m) => m.mk === "hv" && m.team === 0).length, solved: __sbstars.hex.room[0].solved, inRoom: __sbstars.P.inRoom, panel: document.getElementById("hexP").classList.contains("on") }));
  ok(hw1.solved === 4 && hw1.n - hw0 === 5 && hw1.hv === 1 && hw1.inRoom && hw1.panel, `H3 스터디룸 키패드로 연산 4문제 → 인부 ${hw1.n - hw0}명(4번째에 중장비)`);
  await shot("sbstars-hex-room");
  await fr.locator("#hpX").click(); await sleep(100);
  ok(await fr.evaluate(() => !__sbstars.P.inRoom && !document.getElementById("hexP").classList.contains("on")), "H3 「나가기」로 문 앞에");
  const hg4 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, s = H.HEX.segs.find((s0) => s0.diag === "1-3" && (s0.a === 3 || s0.b === 3)); for (const u of H.U) if (u !== H.P && u.team === 0) u.inRoom = true;
    const f = s.a === 3 ? [s.x0, s.y0, s.ux, s.uy] : [s.x1, s.y1, -s.ux, -s.uy]; H.P.x = f[0] + f[2] * 9; H.P.y = f[1] + f[3] * 9;
    const hw0 = X.W[s.id], ms = [], cnt = {}; for (let i = 0; i < 20; i++) { const m = H.spawnWorker(0, "wk"); if (m) { ms.push(m); cnt[m.seg] = (cnt[m.seg] || 0) + 1; } }
    const on = cnt[s.id] || 0; H.sim(5); return { on, max: Math.max(...Object.values(cnt)), n: ms.length, hw0, hw1: X.W[s.id], walk: ms.filter((m) => !m.dead).every((m) => !H.solidAt(m.x, m.y, m.r, null)) }; });
  ok(hg4.on > hg4.n / 2 && hg4.on === hg4.max, `H4 인부는 우리 편 챔피언이 선 도로로 끌려간다(${hg4.n}명 중 ${hg4.on}명이 내 쪽 도로로)`);
  ok(hg4.hw1 > hg4.hw0 && hg4.walk, `H4 인부가 걸으면 도로가 넓어진다(${hg4.hw0.toFixed(2)} → ${hg4.hw1.toFixed(2)}) · 인부는 도로 위로만`);
  const hg5 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, si = 1, st = H.HEX.sites[si], inS = H.HEX.nodes[st.node].adj[0]; X.W[inS] = H.HEX.WBUILD + .1;
    for (let i = 0; i < 4; i++) { const m = H.spawnWorker(0, "wk"); m.x = st.x + (i - 1.5) * .6; m.y = st.y - .5; m.state = "site"; m.site = si; m.inSeg = inS; }
    H.sim(8); const tw = X.towers[si]; return { tw: tw ? tw.team : -1, mode: tw && tw.mode }; });
  ok(hg5.tw === 0 && hg5.mode === "log", "H5 꼭짓점에 닿은 인부들이 넓혀 둔 도로 끝 자리에 우리 포탑을 세운다(처음은 로그함수 꼴)");
  await fr.evaluate(() => { const st = __sbstars.HEX.sites[1]; __sbstars.P.x = st.x + 1.5; __sbstars.P.y = st.y - 1; }); await sleep(250);
  const htb = await fr.evaluate(() => !document.getElementById("towerBtn").hidden);
  await fr.locator("#towerBtn").click(); const hmd1 = await fr.evaluate(() => __sbstars.hex.towers[1].mode);
  await fr.evaluate(() => { const t = __sbstars.hex.towers[1]; t.hp = t.max * .45; }); await sleep(150); await fr.locator("#towerBtn").click(); const hmd2 = await fr.evaluate(() => __sbstars.hex.towers[1].mode);
  const hrg = await fr.evaluate(() => ({ log: __sbstars.HX.tw.logR, quad: __sbstars.HX.tw.quadR }));
  ok(htb && hmd1 === "quad" && hmd2 === "quad" && hrg.log > hrg.quad, `H6 우리 포탑 곁 「궤적」 — 로그함수(사정거리 ${hrg.log}) → 이차함수(${hrg.quad}), 반피 이하면 이차 고정`);
  await shot("sbstars-hex-tower");
  const hg6 = await fr.evaluate(() => { const H = __sbstars, tw = H.hex.towers[1], m = H.spawnWorker(1, "wk"); m.x = tw.x + 2.5; m.y = tw.y - 2.5; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; const hp0 = m.hp; H.sim(2.5); return m.dead || m.hp < hp0; });
  ok(hg6, "H6 포탑이 사정거리 안 상대 인부를 맞힌다");
  const hg7 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, lv0 = X.lv.slice(), m = H.spawnWorker(1, "hv"); m.x = P.x + 1.2; m.y = P.y; H.hurt(m, 99999, P); const d = X.debris[X.debris.length - 1], ok1 = !!d && d.sides === 5;
    H.sim(.6); P.x = d.x; P.y = d.y; H.sim(.2); return { ok1, gone: !X.debris.includes(d), lv: X.lv.slice(), lv0 }; });
  ok(hg7.ok1 && hg7.gone && hg7.lv[0] < hg7.lv0[0] && hg7.lv[1] > hg7.lv0[1], `H7 중장비를 잡으면 오각형 잔해 → 주우면 우리 문제 ${hg7.lv0[0]} → ${hg7.lv[0].toFixed(2)}, 상대 ${hg7.lv0[1]} → ${hg7.lv[1].toFixed(2)}`);
  const hg8 = await fr.evaluate(() => { const H = __sbstars, P = H.P, er = H.HEX.rooms[1]; P.x = er.x - 7; P.y = er.y; H.sim(.1); const weak = P.weakT > H.B.t, k = H.HX.zoneSlow; const m = H.spawnWorker(0, "hv"); m.x = P.x + 1; m.y = P.y; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; H.sim(.1); return { weak, k, esc: !(P.weakT > H.B.t) }; });
  ok(hg8.weak && hg8.esc, `H8 상대 스터디룸 둘레 출입 통제 구역 — 혼자면 느리고(×${hg8.k}) 약하고, 우리 중장비 곁이면 괜찮다`);
  const hg9 = await fr.evaluate(() => { const H = __sbstars, P = H.P, er = H.HEX.rooms[1]; for (const u of H.U) if (u.team === 1) { u.inRoom = false; u.x = -18; u.y = 14; } P.x = er.x; P.y = er.y; H.sim(.1); return { pushed: Math.hypot(P.x - er.x, P.y - er.y) > H.HEX.ROOM_R, duel: !!H.myDuel() }; });
  ok(hg9.pushed && !hg9.duel, "H9 4:00 전에는 상대 스터디룸 문이 닫혀 있다");
  await fr.evaluate(() => { const H = __sbstars, er = H.HEX.rooms[1]; H.B.t = 250; H.B.left = 650; H.P.x = er.x - 3.3; H.P.y = er.y; });
  await touch(fr, "pointerdown", 43, mx, my); await touch(fr, "pointermove", 43, mx + 70, my); await sleep(700); await touch(fr, "pointerup", 43, mx + 70, my); await sleep(100);
  const hg9b = await fr.evaluate(() => { const H = __sbstars, D = H.myDuel(); if (!D) return null; const P = H.P, h0 = P.hp; H.hurt(P, 800, H.U.find((u) => u.team === 1)); return { inv: D.inv === P, def: D.def ? D.def.ch.name : "감독관", panel: document.getElementById("hexP").classList.contains("on"), dmg: h0 - P.hp }; });
  ok(!!hg9b && hg9b.inv && hg9b.panel && hg9b.dmg === 0, `H9 문이 열린 뒤 상대 스터디룸에 들어가면 무적 · 연산 대결(상대: ${hg9b && hg9b.def})`);
  await shot("sbstars-hex-duel");
  if (hg9b) { const ia = await fr.evaluate(() => __sbstars.myDuel().iq.a); for (const ch of String(ia).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); }
  await fr.waitForFunction(() => document.getElementById("result").classList.contains("open"), null, { timeout: 6000 }).catch(() => {});
  const hg9c = await fr.evaluate(() => ({ end: __sbstars.B.end, why: __sbstars.hex && __sbstars.hex.endWhy, res: document.getElementById("resB").innerText }));
  ok(hg9c.end === "win" && /함락/.test(hg9c.why || "") && /푼 문제/.test(hg9c.res), "H9 먼저 맞히면 상대 스터디룸 함락 → 승리 · 결과(점수 · 푼 문제 · 잡은 인부 · 잔해 · 포탑)");
  await shot("sbstars-hex-result");
  await fr.locator("#again").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.cd <= 0 && __sbstars.B.rule === "hex", null, { timeout: 8000 });
  await fr.evaluate(() => { const H = __sbstars; for (const u of H.U) if (u !== H.P) u.st.stunT = 1e9; H.B.t = 250; H.B.left = 650; const r = H.HEX.rooms[0]; H.P.x = r.x + 4; H.P.y = r.y; });
  await sleep(150); await fr.locator("#roomBtn").click(); await sleep(150);
  await fr.evaluate(() => { const H = __sbstars, r = H.HEX.rooms[0], e = H.U.find((u) => u.team === 1); e.st.stunT = 0; e.x = r.x + 1; e.y = r.y; });
  await sleep(250);
  const hg10 = await fr.evaluate(() => { const D = __sbstars.myDuel(); return D ? { def: D.def === __sbstars.P, inv: D.inv.ch.name, title: document.getElementById("hpT").textContent } : null; });
  ok(!!hg10 && hg10.def && /대결/.test(hg10.title), `H10 우리 스터디룸에 상대(${hg10 && hg10.inv})가 들어오면 안에 있던 내가 연산 대결`);
  if (hg10) { const da = await fr.evaluate(() => __sbstars.myDuel().dq.a); for (const ch of String(da).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); await sleep(200); }
  const hg10b = await fr.evaluate(() => { const H = __sbstars, e = H.U.find((u) => u.team === 1), r = H.HEX.rooms[0]; return { duel: !!H.myDuel(), out: Math.hypot(e.x - r.x, e.y - r.y) > H.HEX.ROOM_R, stun: e.st.stunT > H.B.t, end: H.B.end }; });
  ok(!hg10b.duel && hg10b.out && hg10b.stun && !hg10b.end, "H10 먼저 맞혀 막아 내면 상대는 튕겨 나가 기절");
  await fr.locator("#hpX").click();
  const hg11 = await fr.evaluate(() => { const H = __sbstars, X = H.hex; for (const u of H.U) if (u !== H.P && u.inRoom) H.exitRoom(u); for (const m of H.mobs) if (m.wk && m.team === 1) m.dead = true; H.P.invT = H.B.t + 40;
    X.misT = H.B.t; H.sim(.1); const pk = X.pk, p = pk.path, sg = Math.sign(p.y1 - p.y0);
    const closed = (+X.open[pk.k] || 0) === 0 && X.digOn[pk.k] && H.solidAt(pk.sage.x, pk.sage.y + sg * 2.5, .45, null);
    const ms = []; for (let i = 0; i < 6; i++) { const m = H.spawnWorker(0, i === 5 ? "hv" : "wk"); m.x = p.x0 + (i - 2.5) * .5; m.y = p.y0 - sg * .8; m.state = "dig"; m.pk = pk; ms.push(m); }
    H.sim(2); const mid = +X.open[pk.k] || 0, midWalk = !H.solidAt(0, p.y0 + sg * Math.max(.5, pk.dig * mid - 1), .45, null), midShut = H.solidAt(0, p.y0 + sg * (pk.dig * mid + 1.5), .45, null);
    H.sim(12); return { sage: !!H.SAGE, closed, mid, midWalk, midShut, open: X.open[pk.k], walk: !H.solidAt(pk.sage.x, pk.sage.y + sg * 2.5, .45, null), back: ms.filter((m) => !m.dead).every((m) => m.state !== "dig"), shut: H.HEX.pockets.filter((q) => q !== pk).every((q) => !(+X.open[q.k] || 0)) }; });
  ok(hg11.sage && hg11.closed && hg11.shut, "H11 수학자가 나타나도 광장은 바로 열리지 않는다 — 갈림길의 통로가 막혀 있다");
  ok(hg11.mid > 0 && hg11.mid < 1 && hg11.midWalk && hg11.midShut && hg11.open === 1 && hg11.walk && hg11.back, `H11 인부들이 통로를 뚫는다(2초에 ${Math.round(hg11.mid * 100)}% — 뚫린 데까지만 걷는다) → 다 뚫리면 광장이 열리고 인부는 도로로 돌아간다`);
  const hg11v = await fr.evaluate(() => { const H = __sbstars, X = H.hex, pk = X.pk, P = H.P, sg = Math.sign(pk.path.y1 - pk.path.y0); for (const m of H.mobs) if (!m.dead && SB.inPocket(pk, m.x, m.y, 1)) { m.x = pk.path.x0 + (m.team ? 6 : -6); m.y = pk.path.y0; }
    P.x = pk.path.x0 + 2.5; P.y = pk.path.y0 - sg * 3.5; H.visUpd(true); const out = H.sageSeen(0);
    P.x = H.SAGE.x; P.y = H.SAGE.y + sg * 2.5; H.visUpd(true); return { out, inn: H.sageSeen(0), dead: P.dead }; });
  ok(!hg11v.out && hg11v.inn, "H11 수학자는 통로 · 광장 안에 들어가야 보인다(밖에서는 안개 — 작은 지도에만 ★)" + (hg11v.out || !hg11v.inn ? " — " + JSON.stringify(hg11v) : ""));
  await sleep(250); await shot("sbstars-hex-tunnel");
  const hg11b = await fr.evaluate(async () => { const H = __sbstars, P = H.P, S0 = H.SAGE; P.x = S0.x; P.y = S0.y + (S0.y > 0 ? 2.5 : -2.5); P.cd = 0; H.doAttack(P, S0.x - P.x, S0.y - P.y, Math.hypot(S0.x - P.x, S0.y - P.y)); await new Promise((r) => setTimeout(r, 800)); return { on: !!(H.QZ && H.QZ.on), opts: document.querySelectorAll("#quiz .qo > span").length }; });
  ok(hg11b.on && hg11b.opts === 3, "H11 수학자를 때리면 ①②③ 존과 3지 선다 문제");
  await shot("sbstars-hex-sage");
  const hq11 = await fr.evaluate(async () => { const H = __sbstars, P = H.P, r = H.HEX.rooms[0], x0 = P.x, y0 = P.y; P.x = r.x + 4; P.y = r.y; await new Promise((res) => setTimeout(res, 450)); const far = document.getElementById("quiz").classList.contains("on"), hudFar = document.getElementById("hinv").textContent;
    P.x = x0; P.y = y0; await new Promise((res) => setTimeout(res, 450)); return { far, hudFar, near: document.getElementById("quiz").classList.contains("on") }; });
  ok(!hq11.far && hq11.near && /수학자 문제 중/.test(hq11.hudFar), "H11 문제 판은 통로 근처에 있는 사람에게만 — 멀리 있으면 위쪽 줄에 「수학자 문제 중」만");
  const hq11r = await fr.evaluate(() => { const H = __sbstars, Q = H.QZ, P = H.P, c = H.zoneCenter(Q.list[Q.q].ai); P.x = c.x; P.y = c.y; Q.t0 = H.B.t - Q.T - .01; H.sim(.05); const rev = Q.phase === "reveal"; H.sim(5.0); const still = Q.on && Q.phase === "reveal"; H.sim(.6); return { rev, still, next: !Q.on || Q.phase === "ask", T: H.QZ_REV }; });
  ok(hq11r.rev && hq11r.still && hq11r.next && hq11r.T >= 5.4, `H11 정답 공개는 ${hq11r.T}초 동안(예전 1.8초의 3배)`);
  const hv11 = await fr.evaluate(() => { const H = __sbstars, Q = H.QZ, P = H.P, S0 = H.SAGE, X = H.hex, k = X.pk.k; for (const u of H.U) u.quizOut = true; Q.phase = "ask"; Q.t0 = H.B.t - Q.T - .01; H.sim(.1);
    const v = { same: H.SAGE === S0, off: !(H.QZ && H.QZ.on), rest: H.SAGE ? +(H.SAGE.rest - H.B.t).toFixed(1) : -1, open: X.open[k], closeT: X.closeT[k], why: (H.B.stats.quiz.slice(-1)[0] || {}).why };
    H.sageHit(P); v.during = !!(H.QZ && H.QZ.on); H.sim(H.SAGE_REST + .3); v.stay = H.SAGE === S0; H.sageHit(P); v.again = !!(H.QZ && H.QZ.on); return v; });
  ok(hv11.same && hv11.off && hv11.rest > 10 && hv11.open === 1 && !hv11.closeT && !hv11.during && hv11.stay && hv11.again, `H11 무효(${hv11.why})면 수학자는 그대로 남아 광장도 열려 있고, ${hv11.rest}초 쉬었다가 다시 때리면 새 문제 — 이겨야만 해치운다`);
  await fr.evaluate(() => { __sbstars.B.left = 0.05; });
  await fr.waitForFunction(() => document.getElementById("result").classList.contains("open"), null, { timeout: 6000 }).catch(() => {});
  const hg12 = await fr.evaluate(() => ({ why: (__sbstars.hex && __sbstars.hex.endWhy) || "", res: document.getElementById("resB").innerText }));
  ok(/시간이 끝났어요/.test(hg12.why) && /점수/.test(hg12.res), "H12 15분이 끝나면 점수(포탑 3 · 처치 1 · 수학자 2)로 결과");
  await fr.locator("#toLobbyBtn").click(); await sleep(200);
  ok(await fr.locator("#lobby").isVisible(), "H12 로비로 돌아온다");

  // H13 ~ H16. 큰 맵 — 철거 · 6인실 · 부활 시간 · 출발 가속 (5대5)
  await fr.locator('#mode [data-m="5"]').click(); await fr.locator("#go").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.cd <= 0 && __sbstars.B.rule === "hex", null, { timeout: 8000 });
  await fr.evaluate(() => { for (const u of __sbstars.U) if (u !== __sbstars.P) u.st.stunT = 1e9; });
  const hg13 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, si = 1, st = H.HEX.sites[si]; H.buildTower(si, 0); const tw = X.towers[si];
    const far = H.spawnWorker(1, "wk"); far.x = tw.x + 7; far.y = tw.y - 7; const pick = H.wkTarget(far, H.HX.wk.aggro);
    const ms = []; for (let i = 0; i < 7; i++) { const m = H.spawnWorker(1, i === 6 ? "hv" : "wk"); m.x = tw.x + (i - 3) * .7; m.y = tw.y - 2.2; ms.push(m); }
    const hp0 = tw.hp; H.P.x = st.x + 4; H.P.y = st.y - 4; H.sim(1.5); const dmg1 = hp0 - tw.hp, label = tw.demoT > H.B.t - 1.2;
    H.sim(40); return { pick: pick === tw, d: +Math.hypot(far.x - tw.x, far.y - tw.y).toFixed(1), dmg1, label, demo: X.demoDmg[1], gone: !X.towers[si] || X.towers[si] !== tw, log: X.twLog.map((e) => e.by) }; });
  ok(hg13.pick && hg13.dmg1 > 0 && hg13.label && hg13.demo > 0, `H13 상대 인부가 우리 포탑을 철거한다 — ${hg13.d}칸 떨어진 인부도 포탑으로 · 첫 1.5초에 ${hg13.dmg1} 피해 · 「철거 중!」`);
  ok(hg13.gone && hg13.log.some((b) => b === "wk" || b === "hv"), `H13 인부 · 중장비가 몰려오면 포탑이 무너진다(${hg13.log.join(", ")})`);
  await shot("sbstars-hex-demolish");
  const hg14 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, r = H.HEX.rooms[0]; H.B.t = 250; H.B.left = 650;
    const mates = H.U.filter((u) => u.team === 0 && u !== P), foes = H.U.filter((u) => u.team === 1); for (const u of H.U) { u.st.stunT = 0; u.ai = false; }
    H.enterRoom(P); for (const u of mates) H.enterRoom(u); const occ5 = H.roomOcc(0);
    const go = (e) => { e.x = r.x + 1; e.y = r.y + .3; H.sim(.05); }; go(foes[0]); const d1 = X.room[0].duels.slice(); const occ6 = H.roomOcc(0);
    go(foes[1]); const pushed = Math.hypot(foes[1].x - r.x, foes[1].y - r.y) > H.HEX.ROOM_R && !foes[1].duelInv;
    H.exitRoom(mates[0]); const occ5b = H.roomOcc(0); const extra = H.U.find((u) => u.team === 0 && !u.inRoom && u !== P); H.enterRoom(mates[0]); const full7 = !mates[0].inRoom ? 0 : 1;
    H.exitRoom(mates[0]); go(foes[1]); const d2 = X.room[0].duels.slice();
    return { occ5, occ6, def1: d1.length === 1 && d1[0].def === P, pushed, occ5b, full7, two: d2.length === 2 && d2[1].def && d2[1].def !== P && d2[1].def.inRoom, title: document.getElementById("hpT").textContent, seats: H.HX.seats }; });
  ok(hg14.seats === 6 && hg14.occ5 === 5 && hg14.occ6 === 6 && hg14.def1, `H14 스터디룸은 6인실 — 우리 다섯이 들어가 있고 상대 하나가 들어오면 6/6(나와 대결)`);
  ok(hg14.pushed && hg14.occ5b === 5 && hg14.full7 === 1, "H14 꽉 차면(6/6) 상대도 못 들어오고 튕겨 나간다 · 한 명이 나가면 다시 들어갈 수 있다");
  ok(hg14.two && /대결/.test(hg14.title), "H14 상대가 여럿 들어오면 저마다 비어 있는 우리 편과 따로 대결(대결 2건)");
  await shot("sbstars-hex-6seats");
  const hg15 = await fr.evaluate(() => { const H = __sbstars, P = H.P, e = H.U.find((u) => u.team === 1), o = [];
    for (const t of [0, 300, 600, 1200]) { H.B.t = t; o.push(H.respT()); }
    if (P.inRoom) H.exitRoom(P); for (const rm of H.hex.room) { for (const D of rm.duels) { D.inv.duelInv = false; D.inv.x = -100; D.inv.y = 12; D.inv.st.stunT = 1e9; } rm.duels.length = 0; }
    H.B.t = 600; H.B.left = 300; P.x = 0; P.y = 0; H.hurt(P, 1e7, e); const r0 = P.resp; return { o, r0, hud: document.getElementById("hinv").textContent }; });
  ok(hg15.o.join(",") === "5,18,30,45" && Math.round(hg15.r0) === 30, `H15 부활 시간이 점점 길어진다(0분 ${hg15.o[0]}초 · 5분 ${hg15.o[1]}초 · 10분 ${hg15.o[2]}초 · 20분 ${hg15.o[3]}초, 최대 45초)`);
  await sleep(300);
  ok(/부활\s*30초/.test(await fr.evaluate(() => document.getElementById("hinv").textContent)), "H15 위쪽 줄에 지금 부활 시간");
  const hg16 = await fr.evaluate(() => { const H = __sbstars, P = H.P; P.resp = .01; H.sim(.2); const after = !P.dead && P.dashT > H.B.t, k = H.spdOf(P);
    H.doAttack(P, 1, 0, 3); const k2 = H.spdOf(P); return { after, k: +k.toFixed(2), k2: +k2.toFixed(2) }; });
  ok(hg16.after && hg16.k > hg16.k2 * 1.5, `H16 다시 살아나면(스터디룸에서 나와도) 잠깐 빨라지고(×${hg16.k}) 공격하면 끝(×${hg16.k2})`);

  // H17 ~ H22. 전장의 안개 · 지형지물
  await fr.evaluate(() => { const H = __sbstars; for (const rm of H.hex.room) { for (const D of rm.duels) D.inv.duelInv = false; rm.duels.length = 0; } for (const u of H.U) if (u !== H.P) { u.st.stunT = 1e9; u.ai = false; u.inRoom = false; u.x = -100; u.y = u.team ? 14 : -14; } H.P.hp = H.P.max; H.B.left = 280; });
  const hg17 = await fr.evaluate(() => { const H = __sbstars, P = H.P, T = SB.TER, e = H.U.filter((u) => u.team === 1), W0 = H.hex.W;
    const f = T.FO.find((f0) => f0.q === 2), c = f.P.reduce((a, p) => [a[0] + p[0] / f.P.length, a[1] + p[1] / f.P.length], [0, 0]);
    let out = null; for (let a = 0; a < 6.28 && !out; a += .2) { const x = c[0] + Math.cos(a) * 6, y = c[1] + Math.sin(a) * 6; if (SB.hexWalk(x, y, .45, W0, null) && !SB.forestAt(x, y) && SB.terLos(x, y, c[0], c[1])) out = [x, y]; }
    e[0].x = c[0]; e[0].y = c[1]; P.x = out[0]; P.y = out[1]; H.visUpd(true); const hid = !H.seenBy(0, e[0]);
    P.x = c[0] + .8; P.y = c[1]; H.visUpd(true); const inF = H.seenBy(0, e[0]);
    const q = T.QU[2], a = q.P[3], b = q.P[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    e[1].x = a[0] + ux * 10; e[1].y = a[1] + uy * 10; P.x = a[0] + ux * 10 - uy * 8; P.y = a[1] + uy * 10 + ux * 8; H.visUpd(true); const hedge = !H.seenBy(0, e[1]);
    P.x = e[1].x - uy * 1.5 + ux * 3; P.y = e[1].y + ux * 1.5 + uy * 3; H.visUpd(true); const open = H.seenBy(0, e[1]);
    e[0].revealT = H.B.t + 1.6; P.x = out[0]; P.y = out[1]; H.visUpd(true); const rev = H.seenBy(0, e[0]); e[0].revealT = 0;
    return { hid, inF, hedge, open, rev }; });
  ok(hg17.hid && hg17.inF && hg17.rev, "H17 벨만의 숲 속 상대는 밖에서 안 보이고, 같은 숲에 들어가거나 상대가 공격해 드러나면 보인다");
  ok(hg17.hedge && hg17.open, "H17 산울타리 너머 도로의 상대는 정글 안에서 안 보이고, 도로에 나가면 보인다");
  await sleep(250); await shot("sbstars-hex-fog");
  // H17 안개: 느린 기기 단계에서도 꺼지지 않고, 시야 끝은 계단 없이 서서히 짙어진다
  const hg17f = await fr.evaluate(() => { const H = __sbstars, P = H.P, D = window.__sbdbg, FQ = D.FQ, FG = D.FG, src0 = H.hex.src[0], lv0 = FQ.lv;
    const cv = document.getElementById("cv"), gx = cv.getContext("2d"), r = cv.width / innerWidth, pts = [[.08, .3], [.15, .5], [.1, .75], [.5, .2], [.85, .8]];
    const shade = () => { let s = 0; for (const [a, b] of pts) { const d = gx.getImageData(Math.round(innerWidth * a * r), Math.round(innerHeight * b * r), 1, 1).data; s += d[0] + d[1] + d[2]; } return s / pts.length; };
    H.camUpdate(1); H.hex.src[0] = [{ x: P.x, y: P.y, r: 10, sure: true }]; const out = {};
    for (const lv of [0, 2]) { FQ.lv = lv; D.noFog = 1; FG.ok = false; H.draw(); const lit = shade(); delete D.noFog; FG.ok = false; H.draw(); const dark = shade();
      const c = D.fogC, w = c.width, h = c.height, dd = c.getContext("2d").getImageData(0, 0, w, h).data, A = (i, j) => dd[(j * w + i) * 4 + 3];
      let si = 0, sj = 0, n = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (A(i, j) < 6) { si += i; sj += j; n++; }
      const ci = Math.round(si / n), cj = Math.round(sj / n), prof = []; for (let i = ci; i < w - 2; i++) prof.push(A(i, cj));
      let jump = 0, mid = 0; for (let i = 1; i < prof.length; i++) jump = Math.max(jump, Math.abs(prof[i] - prof[i - 1])); for (const a of prof) if (a > 16 && a < 112) mid++;
      out["lv" + lv] = { far: A(3, 3), edge: prof[prof.length - 1], jump, mid, lit: Math.round(lit), dark: Math.round(dark) }; }
    H.hex.src[0] = src0; FQ.lv = lv0; FG.ok = false; H.visUpd(true); return out; });
  for (const lv of ["lv0", "lv2"]) { const f = hg17f[lv];
    ok(Math.abs(f.far - 128) <= 3 && f.dark < f.lit - 30, `H17 안개 품질 ${lv === "lv0" ? "기본" : "최저(느린 기기)"}에서도 안개를 그린다(먼 곳 알파 ${f.far} · 화면 밝기 ${f.lit}→${f.dark})`);
    ok(f.jump <= 24 && f.mid >= 6, `H17 안개 품질 ${lv === "lv0" ? "기본" : "최저"} — 시야 끝이 서서히 짙어진다(이웃 칸 알파 차 최대 ${f.jump} · 중간 밝기 ${f.mid}칸)`); }
  const hg18 = await fr.evaluate(() => { const H = __sbstars, P = H.P, cs = H.hex.camp[0]; for (const u of H.U) if (u.team === 1) { u.x = -120; u.y = 3; } cs.rdy = 0; P.x = cs.c.x + 2.6; P.y = cs.c.y; P.lx = P.x; P.ly = P.y; P.lastMove = -9; P.cbuff = null; return { kind: cs.c.kind }; });
  await fr.waitForFunction(() => { const P = __sbstars.P; return P.camp && P.camp.cs.q; }, null, { timeout: 7000 }).catch(() => {});
  const hq18 = await fr.evaluate(() => { const P = __sbstars.P; return P.camp && P.camp.cs.q ? { a: P.camp.cs.q.a, panel: document.getElementById("hexP").classList.contains("on"), t: document.getElementById("hpT").textContent } : null; });
  if (hq18) { for (const ch of String(hq18.a).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); await sleep(150); }
  const hg18b = await fr.evaluate(() => { const H = __sbstars, P = H.P, cs = H.hex.camp[0]; return { buff: P.cbuff && P.cbuff.k, cd: cs.rdy - H.B.t, panel: document.getElementById("hexP").classList.contains("on") }; });
  ok(!!hq18 && hq18.panel && /사과나무/.test(hq18.t) && hg18b.buff === "grav" && hg18b.cd > 80 && !hg18b.panel, `H18 뉴턴의 사과나무 아래에 가만히 있으면 문제 → 맞히면 만유인력 버프 · 90초 뒤 다시 열매`);
  const hg18c = await fr.evaluate(() => { const H = __sbstars, P = H.P, cs = H.hex.camp.find((c) => c.c.kind === "sun" && c.c.team === 0); cs.rdy = 0; P.x = cs.c.x + 2.6; P.y = cs.c.y; P.lx = P.x; P.ly = P.y; P.lastMove = -9; P.hp = P.max; return cs.c.id; });
  await fr.waitForFunction(() => { const P = __sbstars.P; return P.camp && P.camp.cs.q; }, null, { timeout: 7000 }).catch(() => {});
  const hq18c = await fr.evaluate(() => { const P = __sbstars.P; return P.camp && P.camp.cs.q ? P.camp.cs.q.a : null; });
  if (hq18c != null) { const wrong = String(hq18c + 1).replace("-", "−"); for (const ch of wrong) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); }
  await sleep(900);
  const hg18d = await fr.evaluate(() => { const H = __sbstars, P = H.P, cs = H.hex.camp.find((c) => c.c.kind === "sun" && c.c.team === 0); return { hp: P.hp / P.max, cd: cs.rdy - H.B.t, buff: P.cbuff && P.cbuff.k }; });
  ok(hq18c != null && hg18d.hp < .85 && hg18d.cd > 20 && hg18d.cd < 31 && hg18d.buff === "grav", `H18 피보나치의 해바라기에서 틀리면 씨앗이 쏟아져 체력 −22%(지금 ${(hg18d.hp * 100).toFixed(0)}%) · 30초 뒤 다시`);
  const hg19 = await fr.evaluate(() => { const H = __sbstars, P = H.P, c = SB.TER.CR[0], cs = H.hex.crane[0]; cs.cd = 0; P.x = c.a.x; P.y = c.a.y; P.lx = P.x; P.ly = P.y; P.padS = 0; return { bx: c.b.x, by: c.b.y }; });
  await sleep(2700);
  const hq19 = await fr.evaluate(() => ({ x: __sbstars.P.x, y: __sbstars.P.y, air: !!__sbstars.P.air }));
  ok(Math.hypot(hq19.x - hg19.bx, hq19.y - hg19.by) < 1.5 && !hq19.air, `H19 다빈치의 기중기 발판에 가만히 서 있으면 강 건너편으로(${hq19.x.toFixed(1)}, ${hq19.y.toFixed(1)})`);
  const hg20 = await fr.evaluate(() => { const H = __sbstars, P = H.P, h = SB.TER.HO.find((o) => o.team === 0); P.x = h.a.x + .3; P.y = h.a.y; H.sim(.05); const d1 = Math.hypot(P.x - h.b.x, P.y - h.b.y); P.x = h.b.x; P.y = h.b.y; H.sim(.3); const d2 = Math.hypot(P.x - h.a.x, P.y - h.a.y); return { d1, d2, q: SB.quadAt(P.x, P.y).kind }; });
  ok(hg20.d1 < 1 && hg20.d2 > 5 && hg20.q === "river", "H20 가브리엘의 뿔 — 우리 정글의 넓은 입으로 들어가면 강으로 나오고, 거꾸로는 안 돌아간다");
  const hg21 = await fr.evaluate(() => { const H = __sbstars, P = H.P, gs = H.hex.gas[0]; P.hp = P.max; P.x = gs.x; P.y = gs.y; const h0 = P.hp; H.sim(1.2); return { lost: (h0 - P.hp) / P.max, poison: P.poisonT > H.B.t - .5 }; });
  ok(hg21.lost > .05 && hg21.poison, `H21 가우스 독안개 가운데에 서 있으면 체력이 깎인다(1.2초에 ${(hg21.lost * 100).toFixed(0)}%)`);
  const hg22 = await fr.evaluate(() => { const H = __sbstars, P = H.P, l = H.hex.lotus[0]; l.rdy = 0; P.hp = P.max * .5; P.x = l.l.x; P.y = l.l.y; H.sim(.1); const healed = P.hp / P.max; return { healed, rdy: l.rdy - H.B.t }; });
  ok(hg22.healed > .65 && hg22.rdy > 40, `H22 릴라바티의 연꽃을 먹으면 체력 +22%(50% → ${(hg22.healed * 100).toFixed(0)}%) · 다시 피기까지 50초`);
  const hg22b = await fr.evaluate(() => { const H = __sbstars, P = H.P, s = SB.TER.SC[0], ss = H.hex.scope[0]; ss.cd = 0; const e = H.U.find((u) => u.team === 1), cp = SB.TER.CAMP.find((c) => c.x > 0 && c.y > 0); e.x = cp.x + 2.5; e.y = cp.y; P.x = s.x + 1.2; P.y = s.y; P.lx = P.x; P.ly = P.y; H.visUpd(true); return { before: H.seenBy(0, e) }; });
  await sleep(1500);
  const hq22 = await fr.evaluate(() => { const H = __sbstars, e = H.U.find((u) => u.team === 1); H.visUpd(true); return { rev: H.hex.reveal[0].length, seen: H.seenBy(0, e) }; });
  ok(!hg22b.before && hq22.rev >= 1 && hq22.seen, "H22 갈릴레오의 망원경 곁에 1초 서 있으면 건너편 정글(상대 사과나무 둘레)이 보인다");

  // H23 ~ H32. 변 도로 · 도로 폭 속도 · 학년 경제 · 상점 · 강화 스킬 · 5분 성장 · 파업
  const hg23 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, E = H.HEX.segs.filter((s) => s.edge), top = E.find((s) => s.diag === "e1-2");
    P.x = (top.x0 + top.x1) / 2; P.y = top.y0; const walk = !H.solidAt(P.x, P.y, P.r, P); X.W[top.id] = H.HEX.W0E; P.rkT = 0; const k0 = H.roadK(P); X.W[top.id] = H.HEX.WMAX; P.rkT = 0; const k1 = H.roadK(P); X.W[top.id] = H.HEX.W0E;
    const s = E.find((q) => q.diag === "e2-3"), f = s.a === 3 ? [s.x0, s.y0, s.ux, s.uy] : [s.x1, s.y1, -s.ux, -s.uy]; P.x = f[0] + f[2] * 9; P.y = f[1] + f[3] * 9; P.rkT = 0;
    const away = H.U.filter((u) => u.team === 0 && u !== P && !u.inRoom); for (const u of away) u.inRoom = true;
    let on = 0, n = 0; for (let i = 0; i < 16; i++) { const m = H.spawnWorker(0, "wk"); if (m) { n++; if (m.seg === s.id) on++; } } for (const u of away) u.inRoom = false;
    const m0 = H.spawnWorker(1, "wk"), seg = H.HEX.segs[m0.seg]; return { walk, k0: +k0.toFixed(2), k1: +k1.toFixed(2), on, n, deg: H.HEX.nodes[3].adj.length, wk: +H.RDK(X.W[m0.seg]).toFixed(2) }; });
  ok(hg23.walk && hg23.deg === 5 && hg23.on > hg23.n / 2, `H23 육각형의 변도 도로 — 위 변 가운데를 걷고, 꼭짓점에서 길이 다섯 갈래 · 인부도 변 도로로(${hg23.on}/${hg23.n})`);
  ok(hg23.k0 === 1 && hg23.k1 > 1.5, `H23 도로가 넓을수록 빨라진다(챔피언 · 인부) — 폭 2.6칸 ×${hg23.k0} → 4.8칸 ×${hg23.k1}`);
  const hg24 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, cnt = () => H.mobs.filter((m) => !m.dead && m.wk && m.team === 0).length; H.HX.cap = 18; let g = 0; while (cnt() < 18 && g++ < 40) H.spawnWorker(0, "wk");
    const n0 = cnt(), G0 = X.G[0], xp = H.xpNeed(0), outs = []; for (let i = 0; i < xp; i++) outs.push(H.studyCorrect(0, P));
    return { n0, n1: cnt(), G0, G1: X.G[0], xp, full: outs.every((o) => o.full), buf: X.wbuf[0] > H.B.t, k: X.wbufK[0].dmg, nm: H.HEX && SB.GRADE_NM }; });
  ok(hg24.n0 >= 18 && hg24.n1 === hg24.n0 && hg24.full && hg24.G1 === hg24.G0 + 1 && hg24.buf && hg24.k > 1, `H24 인부가 꽉 차면(${hg24.n0}명) 맞혀도 인부는 그대로 — 인부들이 잠깐 강해지고(공격 ×${hg24.k}) ${hg24.xp}문제마다 학년이 오른다(${hg24.nm[hg24.G0]} → ${hg24.nm[hg24.G1]})`);
  const hg25 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, cnt = () => H.mobs.filter((m) => !m.dead && m.wk && m.team === 0).length; while (X.G[0] < 7) H.gradeUp(0); for (const m of H.mobs) if (m.wk && m.team === 0) m.dead = true; H.sim(.05);
    const tier = H.tierOf(0), n0 = cnt(), b0 = P.bud || 0; const o = H.studyCorrect(0, P); H.enterRoom(P); H.hexPanel(true); const st = document.getElementById("hpSt").textContent; H.exitRoom(P);
    return { tier, G: X.G[0], bud: (P.bud || 0) - b0, same: cnt() === n0, st }; });
  ok(hg25.tier === 1 && hg25.G === 7 && hg25.bud === 100 && hg25.same && /예산/.test(hg25.st), `H25 중1이 되면 맞힐 때마다 인부 대신 예산 +${hg25.bud}(스터디룸 안내에도)`);
  await fr.evaluate(() => { const H = __sbstars, P = H.P; P.bud = 3000; P.x = -60; P.y = 0; P.dashT = 0; P.veh = 0; });
  await sleep(450); await fr.locator("#hxShopBtn").click(); await sleep(250);
  const hs26 = await fr.evaluate(() => ({ on: document.getElementById("hxShop").classList.contains("on"), items: document.querySelectorAll("#hxShop [data-hbuy]").length, dis: [...document.querySelectorAll("#hxShop [data-hbuy]")].filter((b) => b.disabled).map((b) => b.dataset.hbuy) }));
  ok(hs26.on && hs26.items === 6 && hs26.dis.includes("cat") && hs26.dis.includes("mob") && !hs26.dis.includes("veh") && !hs26.dis.includes("branch") && !hs26.dis.includes("lib"), `H26 「상점」 — 여섯 가지 · 중등은 교통수단 · 분관 스터디룸 · 도서관(고등 스킬은 잠김: ${hs26.dis.join(", ")})`);
  await shot("sbstars-hex-shop");
  const k26 = await fr.evaluate(() => { const P = __sbstars.P; P.rkT = 0; P.dashT = 0; return __sbstars.spdOf(P); });
  await fr.locator('#hxShop [data-hbuy="veh"]').click(); await sleep(150);
  const hs26b = await fr.evaluate(() => { const H = __sbstars, P = H.P; P.rkT = 0; P.dashT = 0; return { veh: P.veh > H.B.t, k: H.spdOf(P), bud: P.bud }; });
  ok(hs26b.veh && Math.abs(hs26b.k / k26 - 1.35) < .02 && hs26b.bud === 2750, `H26 사이클로이드 자전거 — 이동 속도 ×${(hs26b.k / k26).toFixed(2)} · 예산 −250`);
  const sb27 = await fr.evaluate(() => { const H = __sbstars, P = H.P, sp = H.aiSpot(0, "branch"); P.x = sp.x - 4; P.y = sp.y; P.lx = P.x; P.ly = P.y; return sp; }); await sleep(500);
  await fr.locator('#hxShop [data-hbuy="branch"]').click(); await sleep(150);
  const hp27 = await fr.evaluate(() => ({ pick: __sbstars.pick && __sbstars.pick.k, ban: !document.getElementById("pickBan").hidden, shop: document.getElementById("hxShop").classList.contains("on") }));
  const tp = await fr.evaluate(([x, y]) => { const q = __sbstars.scr(x, y); return { x: q.x, y: q.y, wx: x, wy: y }; }, [sb27.x, sb27.y]);
  await touch(fr, "pointerdown", 51, tp.x, tp.y); await touch(fr, "pointerup", 51, tp.x, tp.y); await sleep(150);
  const hp27b = await fr.evaluate(() => { const H = __sbstars, X = H.hex, o = X.orders.find((q) => q.kind === "branch" && q.team === 0); return { o: !!o, hv: !!(o && o.hv && o.hv.state === "order"), x: o && o.x, y: o && o.y, pick: !!H.pick, bud: H.P.bud }; });
  ok(hp27.pick === "place" && hp27.ban && !hp27.shop && hp27b.o && hp27b.hv && !hp27b.pick && Math.abs(hp27b.x - tp.wx) < .3 && Math.abs(hp27b.y - tp.wy) < .3 && hp27b.bud === 2050, `H27 분관 스터디룸(중등 · 700) — 세울 곳을 누르면 설치 표시가 생기고 중장비가 스터디룸에서 출발한다(예산 ${hp27b.bud})`);
  await sleep(200); await shot("sbstars-hex-order");
  const hp27c = await fr.evaluate(() => { const H = __sbstars, X = H.hex, o = X.orders.find((q) => q.kind === "branch" && q.team === 0), m = o.hv; m.x = o.x + 1; m.y = o.y; H.sim(11); return { built: X.st.some((b) => b.bk === "branch" && b.team === 0), orders: X.orders.length, hvBack: m.state !== "order" }; });
  ok(hp27c.built && hp27c.orders === 0 && hp27c.hvBack, "H27 중장비가 표시에 닿아 몇 초 지으면 분관 스터디룸이 선다");
  // H28 도서관 — 활용 문제를 맞히면 책 → 분관에서 포물선으로 던진다
  const hl28 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, sp = H.aiSpot(0, "lib"), w = H.orderBuild(P, "lib", sp.x, sp.y); const o = X.orders.find((q) => q.kind === "lib" && q.team === 0); o.hv.x = o.x + 1; o.hv.y = o.y; H.sim(9);
    const lib = X.st.find((b) => b.bk === "lib" && b.team === 0); X.book[0] = 0; for (const u of H.U) if (u !== P && u.inRoom && u.rmB === lib) H.exitRoom(u); if (lib) { P.x = lib.x + 2.4; P.y = lib.y; P.lx = P.x; P.ly = P.y; } return { w, lib: !!lib, bud: P.bud }; });
  await fr.waitForFunction(() => { const H = __sbstars, P = H.P, lib = H.hex.st.find((b) => b.bk === "lib" && b.team === 0); if (lib && Math.hypot(P.x - lib.x, P.y - lib.y) > 3) { P.x = lib.x + 2.4; P.y = lib.y; } return /도서관/.test(document.getElementById("roomBtn").textContent); }, null, { timeout: 4000 }).catch(() => {});
  const hb28 = await fr.locator("#roomBtn").innerText(); await fr.locator("#roomBtn").click(); await sleep(200);
  const hl28b = await fr.evaluate(() => { const P = __sbstars.P, q = document.getElementById("hpQ"); return { inRoom: P.inRoom, lib: !!(P.rmB && P.rmB.bk === "lib"), title: document.getElementById("hpT").textContent, word: q.classList.contains("word"), q: q.textContent, a: P.room && P.room.q.a }; });
  await shot("sbstars-hex-library");
  if (hl28b.inRoom) { for (const ch of String(hl28b.a).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); await sleep(150); }
  const hl28c = await fr.evaluate(() => ({ book: __sbstars.hex.book[0], fb: document.getElementById("hpFb").textContent, bud: __sbstars.P.bud }));
  const c28 = !hl28.w && hl28.lib && /도서관/.test(hb28) && hl28b.inRoom && hl28b.lib && /도서관/.test(hl28b.title) && hl28b.word && /\?$/.test(hl28b.q.trim());
  ok(c28, `H28 도서관(400) — 앞에서 「도서관」 → 들어가면 활용 문제(문장제): ${hl28b.q.slice(0, 40)}…` + (c28 ? "" : " " + JSON.stringify({ w: hl28.w, lib: hl28.lib, hb: hb28, in: hl28b.inRoom, l: hl28b.lib, t: hl28b.title, word: hl28b.word, end: hl28b.q.slice(-12) })));
  ok(hl28c.book === 1 && /책 \+1/.test(hl28c.fb) && hl28c.bud === hl28.bud, `H28 활용 문제를 맞히면 우리 편 책 +1(${hl28c.fb}) · 예산은 그대로`);
  await fr.locator("#hpX").click(); await sleep(150);
  const tg28 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, L = X.st.find((b) => b.bk === "branch" && b.team === 0), tx = L.x + 40, ty = L.y, ids = [];
    for (let i = 0; i < 3; i++) { const m = H.spawnWorker(1, "wk"); m.x = tx + (i - 1) * .8; m.y = ty; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; m.st.stunT = 1e9; ids.push(m.id); }
    H.P.x = tx - 6; H.P.y = ty; H.P.lx = H.P.x; H.P.ly = H.P.y; return { tx, ty, ids }; });
  await sleep(800);
  const hm28 = await fr.evaluate(() => ({ btn: !document.getElementById("bookBtn").hidden, txt: document.getElementById("bookBtn").textContent }));
  await fr.locator("#bookBtn").click(); await sleep(150);
  /* 교점 조준 — 주어진 직선 ℓ(근처를 지나는 쉬운 직선)과 만나는 내 직선을 넣는다. 검사는 ℓ을 과녁을 지나는 y = x + (ty − tx)로 고정하고 y = 0x + ty(가로선)를 넣는다 */
  const sp28 = await fr.evaluate(([tx, ty]) => { const H = __sbstars, A = H.AIM; if (!A) return { aim: null }; const l1 = A.l1 && { m: A.l1.m.n + "/" + A.l1.m.d, c: A.l1.c }; A.l1 = { m: { n: 1, d: 1 }, c: Math.round(ty) - tx }; H.aimPanel(true); return { aim: A.k, l1, on: document.getElementById("aimP").classList.contains("on"), l1t: document.getElementById("apL1").textContent }; }, [tg28.tx, tg28.ty]);
  for (const k of ["0", "ab", ...String(Math.round(tg28.ty)).replace("-", "−").split("")]) { const kk = k === "−" ? "−" : k; await fr.locator(`#aimP [data-ak="${kk}"]`).first().click(); }
  if (Math.round(tg28.ty) < 0) await fr.locator('#aimP [data-ak="−"]').click();
  await sleep(200); await shot("sbstars-hex-book-aim");
  const ev28 = await fr.evaluate(() => ({ e: __sbstars.aimEval(), o: document.getElementById("apO").textContent }));
  await fr.locator("#apFire").click(); await sleep(150);
  await shot("sbstars-hex-book");
  const hm28b = await fr.evaluate(([ids]) => { const H = __sbstars, X = H.hex, fly = X.fly.length, T = fly ? X.fly[0].T : 0; H.sim(T + .3); return { fly, T: +T.toFixed(2), dead: ids.filter((id) => !H.mobs.some((m) => m.id === id && !m.dead)).length, left: X.book[0], aim: !!H.AIM }; }, [tg28.ids]);
  ok(hm28.btn && /책/.test(hm28.txt) && sp28.aim === "book" && sp28.on && /ℓ/.test(sp28.l1t) && sp28.l1 && ev28.e.ok && Math.abs(ev28.e.x - tg28.tx) < .01 && /교점/.test(ev28.o), `H28 「책」 → 교점 조준 창: 주어진 직선 ℓ(처음 ${sp28.l1 && "y = " + sp28.l1.m + "x + " + sp28.l1.c}) · 내 직선 y = ax + b → 교점 (${ev28.e.x}, ${ev28.e.y})`);
  ok(hm28b.fly === 1 && hm28b.dead === 3 && hm28b.left === 0 && !hm28b.aim, `H28 「발사」 — 분관에서 ${hm28b.T}초 날아가 교점의 상대 인부 셋을 잡는다`);
  const hg29 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P, e = H.U.find((u) => u.team === 1); while (X.G[0] < 10) H.gradeUp(0); P.bud = 6000; const t = H.tierOf(0);
    const w1 = H.buyItem(P, "mob"), has = P.mobius; P.hp = P.max; P.invT = 0; H.hurt(P, 1e8, e); const alive = !P.dead, hp = P.hp / P.max, inv = P.invT > H.B.t, left = P.mobius;
    const mates = H.U.filter((u) => u.team === 0 && u !== P).slice(0, 2); for (const u of mates) { u.inRoom = false; u.x = -60; u.y = 0; H.hurt(u, 1e8, e); } const dead2 = mates.every((u) => u.dead);
    const w2 = H.buyItem(P, "poin"); return { t, w1, has, alive, hp: +hp.toFixed(2), inv, left, dead2, w2, back: mates.every((u) => !u.dead) }; });
  ok(hg29.t === 2 && !hg29.w1 && hg29.has === 1 && hg29.alive && Math.abs(hg29.hp - .5) < .02 && hg29.inv && hg29.left === 0, "H29 고1 — 뫼비우스의 띠: 쓰러지는 순간 그 자리에서 체력 50%로 다시 일어난다(2초 무적, 한 번)");
  ok(hg29.dead2 && !hg29.w2 && hg29.back, "H29 푸앵카레 회귀 — 쓰러진 우리 편을 모두 곧바로 되살린다");
  const hg30 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P; for (const u of H.U) if (u.team === 1) { if (u.inRoom) H.exitRoom(u); u.x = 120; u.y = 0; u.st.stunT = 1e9; } for (const m of H.mobs) if (m.team === 1 && m.x < 0) m.dead = true; P.x = -60; P.y = 0; const sc = H.aiSpot(0, "cat"), w2 = H.orderBuild(P, "cat", sc.x, sc.y);
    if (!X.st.some((b) => b.bk === "branch" && b.team === 0)) { const sb = H.aiSpot(0, "branch"); H.orderBuild(P, "branch", sb.x, sb.y); }
    for (const o of X.orders) { o.hv.x = o.x + 1; o.hv.y = o.y; } H.sim(11); return { w2, br: X.st.some((b) => b.bk === "branch" && b.team === 0), ca: X.st.some((b) => b.bk === "cat" && b.team === 0) }; });
  ok(!hg30.w2 && hg30.br && hg30.ca, "H30 아르키메데스 투석기(고등) — 중장비가 가서 세운다 · 분관 스터디룸도 서 있다" + (hg30.br && hg30.ca && !hg30.w2 ? "" : " — " + JSON.stringify(hg30)));
  await fr.evaluate(() => { const H = __sbstars, b = H.hex.st.find((q) => q.bk === "branch" && q.team === 0); H.P.x = b.x + 2.6; H.P.y = b.y; H.P.dead = false; }); await sleep(350);
  const hb30 = /분관/.test(await fr.locator("#roomBtn").innerText()); await fr.locator("#roomBtn").click(); await sleep(150);
  const hb30b = await fr.evaluate(() => { const P = __sbstars.P; return { inRoom: P.inRoom, br: !!P.rmB, title: document.getElementById("hpT").textContent, a: P.room && P.room.q.a, b0: P.bud }; });
  if (hb30b.inRoom) { for (const ch of String(hb30b.a).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click(); await fr.locator('#hexP [data-k="확인"]').click(); await sleep(100); }
  const hb30c = await fr.evaluate(() => ({ bud: __sbstars.P.bud }));
  ok(hb30 && hb30b.inRoom && hb30b.br && /분관/.test(hb30b.title) && hb30c.bud - hb30b.b0 === 150, "H30 분관 스터디룸 앞에서 「분관」 → 들어가 풀면 예산 +150(고등) — 책을 던지는 곳이기도 하다");
  await shot("sbstars-hex-branch");
  await fr.locator("#hpX").click(); await sleep(100);
  await fr.evaluate(() => { const H = __sbstars, c = H.hex.st.find((q) => q.bk === "cat" && q.team === 0), P = H.P; c.cd = 0; P.x = c.x + .4; P.y = c.y; P.lx = P.x; P.ly = P.y; P.catS = 0; });
  await sleep(1700); const hc30 = await fr.evaluate(() => ({ air: !!__sbstars.P.air }));
  await sleep(2700); const hc30b = await fr.evaluate(() => { const H = __sbstars, er = H.HEX.rooms[1], P = H.P; return { d: Math.hypot(P.x - er.x, P.y - er.y), z: H.HEX.ZONE_R, air: !!P.air }; });
  ok(hc30.air && !hc30b.air && hc30b.d < hc30b.z + 6, `H30 아르키메데스 투석기 위에 가만히 → 상대 진영(상대 스터디룸에서 ${hc30b.d.toFixed(1)}칸)으로 날아가 내려앉는다`);
  const hg31 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, P = H.P; X.sc5 = 0; X.wbuf = [0, 0]; X.econT = 0; H.B.t = 299.8; H.B.left = 600; P.hp = P.max; const base = P.ch.hp; H.sim(.5); const m = H.mobs.find((q) => !q.dead && q.wk && q.team === 0) || H.spawnWorker(0, "wk");
    return { sc: X.sc5, k: +(P.max / base).toFixed(2), full: P.hp >= P.max - 1, wk: +H.wkDmgK(m).toFixed(2) }; });
  ok(hg31.sc === 1 && hg31.k === 1.3 && hg31.full && hg31.wk === 1.2, `H31 5분마다 강해진다 — 캐릭터 체력 ×${hg31.k}(늘어난 만큼 바로 채움) · 인부 공격력 ×${hg31.wk}`);
  const hg32 = await fr.evaluate(() => { const H = __sbstars, X = H.hex, pk = H.HEX.pockets[1], p = pk.path, sg = Math.sign(p.y1 - p.y0); X.strike = null; for (const u of H.U) if (u.team === 0 && u.dead) u.resp = .01; H.sim(.1);
    const mates = H.U.filter((u) => u.team === 0); mates.forEach((u, i) => { if (u.inRoom) H.exitRoom(u); u.air = false; const st = H.strikeSeat(pk, 0, i); u.x = st.x; u.y = st.y; u.st.stunT = 1e9; });
    return { k1: H.B.kills[1], wk: H.mobs.filter((m) => !m.dead && m.wk && m.state !== "order").length, n: mates.length }; });
  await sleep(350);
  const hs32 = await fr.evaluate(() => ({ btn: !document.getElementById("strikeBtn").hidden, txt: document.getElementById("strikeBtn").textContent }));
  await fr.evaluate(() => { const H = __sbstars; for (const u of H.U) if (u.team === 0 && u !== H.P) H.orderStrike(u); });
  await fr.locator("#strikeBtn").click(); await sleep(60);
  const hs32b = await fr.evaluate(() => { const H = __sbstars, X = H.hex; H.sim(.3); return { on: !!X.strike, dead: H.U.filter((u) => u.team === 0).every((u) => u.dead), st: H.mobs.filter((m) => !m.dead && m.wk && m.state === "strike").length, k1: H.B.kills[1] }; });
  await sleep(200); await shot("sbstars-hex-strike");
  const hs32m = await fr.evaluate(() => { const H = __sbstars, pk = H.hex.strike.pk, p = pk.path; H.sim(20); const ws = H.mobs.filter((m) => !m.dead && m.wk && m.state === "strike"); return { near: ws.filter((m) => Math.hypot(m.x - p.x0, m.y - p.y0) < 16).length, n: ws.length, arr: ws.filter((m) => m.arrT).length }; });
  const hs32c = await fr.evaluate(() => { const H = __sbstars; H.sim(30); return { left: H.mobs.filter((m) => !m.dead && m.wk && m.state === "strike").length, on: !!H.hex.strike }; });
  ok(hs32.btn && /파업/.test(hs32.txt), `H32 통로 근처에서는 「파업 지시」 단추(${hs32.txt.trim()})`);
  ok(hs32b.on && hs32b.dead && hs32b.st >= hg32.wk - 1 && hs32b.k1 === hg32.k1, `H32 우리 편 ${hg32.n}명 모두가 지시하면 모두 쓰러지는 대신(처치 점수 없음) 두 편 인부 ${hs32b.st}명이 모두 파업`);
  ok(hs32c.left === 0 && !hs32c.on, `H32 파업한 인부는 통로 갈림길에 모였다가(20초 뒤 ${hs32m.near}/${hs32m.n}명 모임) 모두 사라진다`);
  // H33 쓰러져 있는 동안 시점이 자유 — 화면 끌기 · 작은 지도 누르기, 다시 나오면 내 자리로
  const hd33 = await fr.evaluate(() => { const H = __sbstars, P = H.P; if (P.inRoom) H.exitRoom(P); if (!P.dead) { P.invT = 0; P.mobius = 0; H.hurt(P, 1e9, H.U.find((u) => u.team === 1)); } if (!P.dead) P.dead = true; P.resp = 30; H.CAM.x = -40; H.CAM.y = 0; H.camUpdate(.016); return { dead: P.dead, cam: [H.CAM.x, H.CAM.y], s: H.V.s, k: H.TV.k }; });
  await touch(fr, "pointerdown", 61, 600, 420); for (let i = 1; i <= 8; i++) { await touch(fr, "pointermove", 61, 600 - i * 25, 420 + i * 10); await sleep(25); } await touch(fr, "pointerup", 61, 400, 500); await sleep(250);
  const hd33b = await fr.evaluate(() => ({ cam: [__sbstars.CAM.x, __sbstars.CAM.y], hint: document.getElementById("eqn").textContent }));
  const mm33 = await fr.evaluate(() => { const r = __sbstars.mmRect(); return { x: r.x + r.w * .82, y: r.y + r.h * .5 }; });
  await touch(fr, "pointerdown", 62, mm33.x, mm33.y); await touch(fr, "pointerup", 62, mm33.x, mm33.y); await sleep(200);
  const hd33c = await fr.evaluate(() => ({ cam: [__sbstars.CAM.x, __sbstars.CAM.y] }));
  await shot("sbstars-hex-deadcam");
  await fr.evaluate(() => { const H = __sbstars; H.P.resp = .01; H.sim(.2); }); await sleep(400);
  const hd33d = await fr.evaluate(() => { const H = __sbstars, P = H.P; return { alive: !P.dead, d: Math.hypot(H.CAM.x - P.x, H.CAM.y - P.y) }; });
  const dx33 = hd33b.cam[0] - hd33.cam[0], dy33 = hd33b.cam[1] - hd33.cam[1];
  ok(hd33.dead && Math.abs(dx33 - 200 / hd33.s) < .8 && Math.abs(dy33 - 80 / (hd33.s * hd33.k)) < .8 && /둘러봐요/.test(hd33b.hint), `H33 쓰러져 있는 동안 화면을 끌면 시점이 따라 움직인다(${dx33.toFixed(1)}, ${dy33.toFixed(1)}칸) · 위쪽 줄 안내`);
  ok(hd33c.cam[0] > 60 && hd33d.alive && hd33d.d < 3, `H33 작은 지도를 누르면 그곳으로(x ${hd33c.cam[0].toFixed(0)}), 다시 나오면 내 자리로`);
  // H34 비스듬한 시점(기본) — 땅을 눕히고 사람 · 건물은 세워서, 화면 ↔ 맵 좌표가 맞는다 · 「위에서」로 바꿀 수 있다
  const ht34 = await fr.evaluate(() => { const H = __sbstars, TV = H.TV, P = H.P, q = H.scr(P.x + 7, P.y + 5), w = H.toW(q.x, q.y), q2 = H.scr(P.x, P.y + 10);
    H.S.view = "top"; H.draw(); const off = !TV.on, w2 = H.toW(H.scr(P.x + 3, P.y - 4).x, H.scr(P.x + 3, P.y - 4).y); H.S.view = "tilt"; H.draw();
    return { on: TV.on, k: TV.k, back: Math.hypot(w.x - P.x - 7, w.y - P.y - 5), up: +((H.scr(P.x, P.y).y - q2.y) / (10 * H.V.s)).toFixed(2), off, back2: Math.hypot(w2.x - P.x - 3, w2.y - P.y + 4) }; });
  ok(ht34.on && ht34.k < .8 && ht34.up === ht34.k && ht34.back < 1e-6 && ht34.off && ht34.back2 < 1e-6, `H34 기본 시점은 비스듬히 — 땅의 세로를 ×${ht34.k}로 눕히고(화면 ↔ 맵 좌표가 맞음), 「위에서」로 바꾸면 예전처럼`);
  await shot("sbstars-hex-tilt");
  await fr.evaluate(() => __sbstars.toLobby()); await sleep(200);
  await fr.locator('#viewsel [data-v="top"]').click(); await sleep(100);
  const hv34 = await fr.evaluate(() => ({ v: __sbstars.S.view, pr: document.querySelector('#viewsel [data-v="top"]').getAttribute("aria-pressed") }));
  await fr.locator('#viewsel [data-v="tilt"]').click(); await sleep(100);
  ok(hv34.v === "top" && hv34.pr === "true" && (await fr.evaluate(() => __sbstars.S.view)) === "tilt", "H34 로비 「시점」 — 비스듬히 · 입체 / 위에서(저장됨)");
  // H35 ~ H41. 본거지 스터디룸(아이비리그 대학) 체력 · 인실 · 수리 · 공성, 회복 1/10, 빈터 장치 · 발사대 · 격납고 · 셔틀, 교점 조준
  await fr.evaluate(() => { const H = __sbstars; H.S.mode = 5; H.S.rule = "hex"; H.S.grade = 6; H.startBattle("battle"); H.auto(false); H.B.cd = 0; H.sim(1);
    for (const u of H.U) if (u.team === 1) { if (u.inRoom) H.exitRoom(u); u.x = 120; u.y = (u.id % 5) * 1.5 - 3; u.st.stunT = 1e9; } });
  await sleep(200);
  // H35 체력 반 → 3인실, 안에서 맞히면 2.5% 수리 → 4인실, 자리가 줄면 나중에 들어온 사람부터 나온다
  const hh35 = await fr.evaluate(() => { const H = __sbstars, h0 = H.homeOf(0), P = H.P; h0.hp = h0.max * .5; H.homeTick(); const s0 = H.seatsOf(0);
    for (const u of H.U) if (u.team === 0 && u !== P && u.inRoom) H.exitRoom(u); if (!P.inRoom) H.enterRoom(P); H.hexPanel(true); return { s0, hp0: h0.hp, a: P.room && P.room.q.a, inRoom: P.inRoom, max: h0.max }; });
  await sleep(150); await shot("sbstars-hex-campus-room");
  for (const ch of String(hh35.a).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click();
  await fr.locator('#hexP [data-k="확인"]').click(); await sleep(150);
  const hh35b = await fr.evaluate(() => { const H = __sbstars, h0 = H.homeOf(0); return { hp: h0.hp, s: H.seatsOf(0), fb: document.getElementById("hpFb").textContent, score: document.getElementById("score").innerHTML }; });
  ok(hh35.inRoom && hh35.s0 === 3 && Math.round(hh35b.hp - hh35.hp0) === Math.round(hh35.max * .025) && hh35b.s === 4 && /수리/.test(hh35b.fb) && /class="hb/.test(hh35b.score), `H35 스터디룸 체력 50% → 3인실, 안에서 맞히면 수리 +2.5% → ${hh35b.s}인실(${hh35b.fb}) · 점수 옆 체력 막대`);
  const hh35c = await fr.evaluate(() => { const H = __sbstars, h0 = H.homeOf(0), P = H.P, ms = H.U.filter((u) => u.team === 0 && u !== P).slice(0, 2); if (P.inRoom) H.exitRoom(P); h0.hp = h0.max; H.homeTick();
    for (const u of ms) { u.x = H.HEX.rooms[0].x; u.y = 0; H.enterRoom(u); u.roomT = H.B.t - 10; } H.enterRoom(P); P.roomT = H.B.t; const n0 = H.roomOcc(0); h0.hp = h0.max * .3; H.homeTick();
    return { n0, n1: H.roomOcc(0), s: H.seatsOf(0), pIn: P.inRoom, mates: ms.filter((u) => u.inRoom).length }; });
  ok(hh35c.n0 === 3 && hh35c.s === 2 && hh35c.n1 === 2 && !hh35c.pIn && hh35c.mates === 2, `H35 30%로 부서지면 2인실 — 3명 중 나중에 들어온 나부터 밖으로(${hh35c.n0} → ${hh35c.n1}명)`);
  // H36 체력 자동 회복은 예전의 1/10(초당 1%), 스터디룸 안은 초당 1.5% + 맞힐 때마다 10%
  const hr36 = await fr.evaluate(() => { const H = __sbstars, P = H.P, h0 = H.homeOf(0); h0.hp = h0.max; H.homeTick(); if (P.inRoom) H.exitRoom(P); P.x = -100; P.y = 0; P.hp = P.max * .5; P.lastDmg = -99; P.lastAtk = -99; H.sim(10); const g1 = (P.hp - P.max * .5) / P.max;
    P.hp = P.max * .5; H.enterRoom(P); H.sim(4); const g2 = (P.hp - P.max * .5) / P.max; H.exitRoom(P); return { g1: +g1.toFixed(3), g2: +g2.toFixed(3) }; });
  ok(hr36.g1 > .06 && hr36.g1 < .14 && hr36.g2 > .07 && hr36.g2 < .13, `H36 체력 회복이 느려졌다(예전의 1/10) — 밖 10초 +${(hr36.g1 * 100).toFixed(1)}%(예전 +100%) · 스터디룸 안 4초 +${(hr36.g2 * 100).toFixed(1)}%(예전 +100%)`);
  // H37 회복 샘 — 둘레에 가만히 서 있으면 문제(키패드로 풀기) → 체력 +40%, 식는다
  const hp37 = await fr.evaluate(() => { const H = __sbstars, P = H.P, dv = H.hex.dev.find((d) => d.k === "heal" && d.x < 0 && d.z.k === "clear"); dv.rdy = 0; P.x = dv.x; P.y = dv.y; P.lx = P.x; P.ly = P.y; P.hp = P.max * .4; P.moving = false; P.lastMove = -9; P.lastDmg = -99;
    for (let i = 0; i < 30 && !(P.dev && P.dev.dv.q); i++) { P.x = dv.x; P.y = dv.y; H.sim(.05); } H.hexPanel(true); return { id: dv.id, q: P.dev && P.dev.dv.q && P.dev.dv.q.a, t: document.getElementById("hpT").textContent, on: document.getElementById("hexP").classList.contains("on"), hp0: P.hp, max: P.max, hint: document.getElementById("eqn").textContent }; });
  await sleep(150); await shot("sbstars-hex-spot");
  for (const ch of String(hp37.q).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click();
  await fr.locator('#hexP [data-k="확인"]').click(); await sleep(150);
  const hp37b = await fr.evaluate((id) => { const H = __sbstars, P = H.P, dv = H.hex.dev[id]; return { hp: P.hp, cd: Math.round(dv.rdy - H.B.t), dev: !!P.dev }; }, hp37.id);
  ok(hp37.on && /히포크라테스/.test(hp37.t) && Math.abs((hp37b.hp - hp37.hp0) / hp37.max - .4) < .025 && hp37b.cd > 30 && !hp37b.dev, `H37 회복 샘 — 둘레에 가만히 서면 문제 → 맞히면 체력 +40% · ${hp37b.cd}초 식음`);
  // H38 중립 발사대 — 맞히면 교점 조준 창(주어진 직선 ℓ · 내 직선 y = ax + b), 지도를 누르면 좌표 · 새 ℓ, 평행이면 안 쏜다, 교점으로 미사일
  const hm38 = await fr.evaluate(() => { const H = __sbstars, P = H.P, dv = H.hex.dev.find((d) => d.k === "mis" && d.x < 0 && d.y > 0 && d.y < 40); dv.rdy = 0; P.x = dv.x; P.y = dv.y; P.lx = P.x; P.ly = P.y; P.moving = false; P.lastMove = -9; P.hp = P.max;
    for (let i = 0; i < 30 && !(P.dev && P.dev.dv.q); i++) { P.x = dv.x; P.y = dv.y; H.sim(.05); } H.hexPanel(true); const tx = Math.round(dv.x + 40), ty = Math.round(dv.y - 6), ids = [];
    for (let i = 0; i < 3; i++) { const m = H.spawnWorker(1, "wk"); m.x = tx + (i - 1) * .8; m.y = ty; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; m.st.stunT = 1e9; ids.push(m.id); }
    return { id: dv.id, q: P.dev && P.dev.dv.q && P.dev.dv.q.a, tx, ty, ids }; });
  for (const ch of String(hm38.q).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click();
  await fr.locator('#hexP [data-k="확인"]').click(); await sleep(200);
  const hm38b = await fr.evaluate(() => { const H = __sbstars, A = H.AIM; return { k: A && A.k, on: document.getElementById("aimP").classList.contains("on"), l1: document.getElementById("apL1").textContent, c: A && A.l1 && A.l1.c }; });
  await fr.waitForFunction(() => { const H = __sbstars, c = H.aimCam(); return c && Math.hypot(H.CAM.x - c.x, H.CAM.y - c.y) < .05; }, null, { timeout: 4000 }).catch(() => {});
  const tp38 = await fr.evaluate(([x, y]) => __sbstars.scr(x, y), [hm38.tx - 3, hm38.ty + 2]);
  await touch(fr, "pointerdown", 71, tp38.x, tp38.y); await touch(fr, "pointerup", 71, tp38.x, tp38.y); await sleep(150);
  const hm38c = await fr.evaluate(() => { const H = __sbstars, A = H.AIM; return { tap: A && A.tap, l1: A && A.l1 && Math.abs(A.l1.c - ((A.tap.y) - A.l1.m.n / A.l1.m.d * A.tap.x)) }; });
  await fr.evaluate(([tx, ty]) => { const A = __sbstars.AIM; A.l1 = { m: { n: 1, d: 1 }, c: ty - tx }; A.a = ""; A.b = ""; A.f = "a"; __sbstars.aimPanel(true); }, [hm38.tx, hm38.ty]);
  await fr.locator('#aimP [data-ak="1"]').click(); await fr.locator('#aimP [data-ak="ab"]').click();
  for (const ch of String(Math.abs(hm38.ty))) await fr.locator(`#aimP [data-ak="${ch}"]`).click();
  if (hm38.ty < 0) await fr.locator('#aimP [data-ak="−"]').click();
  await sleep(60);
  const par38 = await fr.evaluate(() => ({ e: __sbstars.aimEval(), dis: document.getElementById("apFire").disabled, o: document.getElementById("apO").textContent }));
  await fr.locator('#aimP [data-ak="ab"]').click(); await fr.locator('#aimP [data-ak="⌫"]').click(); await fr.locator('#aimP [data-ak="0"]').click();
  await sleep(250); await shot("sbstars-hex-launcher-aim");
  const hm38d = await fr.evaluate(() => ({ e: __sbstars.aimEval(), o: document.getElementById("apO").textContent, cam: [__sbstars.CAM.x, __sbstars.CAM.y] }));
  await fr.locator("#apFire").click(); await sleep(100);
  const hm38e = await fr.evaluate(([ids, id]) => { const H = __sbstars, X = H.hex, n = X.miss.length, T = n ? X.miss[0].T : 0; H.sim(T + .3); return { n, T: +T.toFixed(2), dead: ids.filter((i) => !H.mobs.some((m) => m.id === i && !m.dead)).length, aim: !!H.AIM, cd: Math.round(X.dev[id].rdy - H.B.t) }; }, [hm38.ids, hm38.id]);
  ok(hm38b.k === "mis" && hm38b.on && /ℓ/.test(hm38b.l1) && hm38c.tap && Math.abs(hm38c.tap.x - (hm38.tx - 3)) <= 1.5 && hm38c.l1 < 2.6, `H38 발사대 — 맞히면 교점 조준 창(${hm38b.l1.replace("다른 직선", "").trim()}), 지도를 누르면 그 자리 좌표(${hm38c.tap && hm38c.tap.x}, ${hm38c.tap && hm38c.tap.y})와 그 근처를 지나는 새 ℓ`);
  ok(!par38.e.ok && par38.e.par && par38.dis && /평행/.test(par38.o), `H38 ℓ과 기울기가 같으면(평행) 「발사」가 꺼지고 안내 — ${par38.o}`);
  ok(hm38d.e.ok && Math.abs(hm38d.e.x - hm38.tx) < .01 && Math.abs(hm38d.e.y - hm38.ty) < .01 && /교점/.test(hm38d.o) && hm38e.n === 1 && hm38e.dead === 3 && !hm38e.aim && hm38e.cd > 30, `H38 교점 (${hm38.tx}, ${hm38.ty})으로 미사일 — ${hm38e.T}초 뒤 상대 인부 셋을 잡고 발사대는 ${hm38e.cd}초 식음`);
  // H39 전투기 격납고 — 맞히면 직선 조준, y = ax + b 를 따라 맵 끝에서 끝까지 날며 둘레를 폭격
  const hj39 = await fr.evaluate(() => { const H = __sbstars, P = H.P, dv = H.hex.dev.find((d) => d.k === "jet" && d.x < 0 && d.y > 0 && d.y < 80); dv.rdy = 0; P.x = dv.x; P.y = dv.y; P.lx = P.x; P.ly = P.y; P.moving = false; P.lastMove = -9;
    for (let i = 0; i < 30 && !(P.dev && P.dev.dv.q); i++) { P.x = dv.x; P.y = dv.y; H.sim(.05); } H.hexPanel(true); const ids = [];
    for (let i = 0; i < 4; i++) { const m = H.spawnWorker(1, "wk"); m.x = -40 + i * 9; m.y = 20; m.hp = 1500; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; m.st.stunT = 1e9; ids.push(m.id); }
    return { id: dv.id, q: P.dev && P.dev.dv.q && P.dev.dv.q.a, ids }; });
  for (const ch of String(hj39.q).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click();
  await fr.locator('#hexP [data-k="확인"]').click(); await sleep(150);
  for (const k of ["0", "ab", "2", "0"]) await fr.locator(`#aimP [data-ak="${k}"]`).click();
  await sleep(200); await shot("sbstars-hex-jet-aim");
  const hj39b = await fr.evaluate(() => ({ k: __sbstars.AIM && __sbstars.AIM.k, l1: !!(__sbstars.AIM && __sbstars.AIM.l1), e: __sbstars.aimEval() }));
  await fr.locator("#apFire").click(); await sleep(100);
  const hj39c = await fr.evaluate(([ids]) => { const H = __sbstars, j = H.hex.jets[0]; if (!j) return { n: 0 }; const len = j.len; H.sim(.5); const mid = { x: j.x0 + j.ux * Math.max(0, j.s), y: j.y0 + j.uy * Math.max(0, j.s) }; H.sim((len + 14) / H.JET.spd + .3); return { n: 1, len: Math.round(len), y: [Math.round(j.y0), Math.round(j.y1)], mid, dead: ids.filter((i) => !H.mobs.some((m) => m.id === i && !m.dead)).length, left: H.hex.jets.length }; }, [hj39.ids]);
  ok(hj39b.k === "jet" && !hj39b.l1 && hj39b.e.ok && hj39c.n === 1 && hj39c.y[0] === 20 && hj39c.y[1] === 20 && hj39c.dead === 4 && hj39c.left === 0, `H39 격납고 — y = 20 을 따라 전투기가 ${hj39c.len}칸을 날며 둘레의 상대 인부 넷을 폭격`);
  // H40 케플러 셔틀 — 정류장 안의 우리 편을 모두 태워 건너편 광장으로(날아가는 동안은 맞지 않는다)
  const hs40 = await fr.evaluate(() => { const H = __sbstars, P = H.P, X = H.hex, dv = X.dev.find((d) => d.k === "shut" && d.x < 0 && d.y > 0), m = H.U.find((u) => u !== P && u.team === 0); dv.rdy = 0; if (m.inRoom) H.exitRoom(m); m.ai = false; m.dead = false;
    for (let i = 0; i < 40 && !(P.dev && P.dev.dv.q); i++) { P.x = dv.x; P.y = dv.y; P.moving = false; m.x = dv.x + 1.2; m.y = dv.y; H.sim(.05); } H.hexPanel(true); return { id: dv.id, q: P.dev && P.dev.dv.q && P.dev.dv.q.a, mid: m.id }; });
  for (const ch of String(hs40.q).replace("-", "−")) await fr.locator(`#hexP [data-k="${ch}"]`).click();
  await fr.locator('#hexP [data-k="확인"]').click(); await sleep(100);
  const hs40b = await fr.evaluate(([id, mid]) => { const H = __sbstars, P = H.P, X = H.hex, dv = X.dev[id], dp = X.dev[dv.sp.pair], m = H.U.find((u) => u.id === mid); const rides = X.rides.length; H.sim(1.6); const air = P.air, hit = H.hurt(P, 500, H.U.find((u) => u.team === 1));
    H.sim(3.2); const r = { rides, air, hit, land: Math.hypot(P.x - dp.x, P.y - dp.y), mate: Math.hypot(m.x - dp.x, m.y - dp.y), after: P.air, name: dp.z.name }; m.ai = true; return r; }, [hs40.id, hs40.mid]);
  await sleep(150); await shot("sbstars-hex-shuttle");
  ok(hs40b.rides === 2 && hs40b.air && hs40b.hit === 0 && hs40b.land < 2.5 && hs40b.mate < 2.5 && !hs40b.after, `H40 케플러 셔틀 — 둘이 함께 ${hs40b.name}(으)로(나는 동안 맞지 않음, 내린 곳 ${hs40b.land.toFixed(1)}칸)`);
  // H41 빈 땅을 채운 광장 · 쉼터 — 스터디룸에서 길 찾기로 걸어 들어간다
  const hn41 = await fr.evaluate(() => { const H = __sbstars, P = H.P, z = H.FL.Z.find((q) => q.k === "clear" && q.cx < 0 && q.cy > 0), n = H.FL.Z.find((q) => q.k === "nook" && q.cx < 0 && q.cy > 50), out = [];
    for (const tg of [z, n]) { P.x = H.HEX.rooms[0].x + 6; P.y = 0; P.nav = null; let k = 0; for (; k < 3000; k++) { if (!H.navStep(P, tg.cx, tg.cy, 8, .05, .4) && Math.hypot(P.x - tg.cx, P.y - tg.cy) < 1) break; if (Math.hypot(P.x - tg.cx, P.y - tg.cy) < .5) break; } out.push({ d: +Math.hypot(P.x - tg.cx, P.y - tg.cy).toFixed(2), s: +(k * .05).toFixed(1) }); }
    return { out, name: z.name }; });
  ok(hn41.out.every((o) => o.d < 1.1), `H41 길 찾기 — 우리 스터디룸에서 ${hn41.name}(${hn41.out[0].s}초) · 쉼터(${hn41.out[1].s}초)까지 걸어 들어간다`);
  // H35 끝 — 우리 인부들이 상대 스터디룸을 부수면(문 밖에서 공성) 승리
  const hw35 = await fr.evaluate(() => { const H = __sbstars, h1 = H.homeOf(1), r1 = H.HEX.rooms[1]; h1.hp = 900; for (const u of H.U) if (u.team === 1) { u.st.stunT = 1e9; u.x = 40; }
    for (let i = 0; i < 5; i++) { const m = H.spawnWorker(0, "wk"); m.x = r1.x - 4.6; m.y = (i - 2) * 1.2; m.state = "escort"; m.wx = m.x; m.wy = m.y; m.wt = 99; }
    let t = 0; for (; t < 40 && !H.B.end; t += .5) H.sim(.5); return { end: H.B.end, why: H.hex.endWhy, t, hp: h1.hp }; });
  ok(hw35.end === "win" && /스터디룸 파괴/.test(hw35.why || "") && hw35.t < 30, `H35 인부들이 상대 스터디룸을 부수면 승리(${hw35.t}초 · ${hw35.why})`);
  await sleep(300); await shot("sbstars-hex-campus-win");
  await fr.evaluate(() => { document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open")); __sbstars.toLobby(); }); await sleep(200);
  await fr.locator('#mode [data-m="3"]').click();

  // T. 훈련장 — 서른 명의 기본 공격 · 필살기
  await fr.locator('#rulesel [data-r="ko"]').click();
  await fr.locator("#ch-gom").click();
  await fr.locator("#train").click();
  await fr.waitForFunction(() => __sbstars.B.on && __sbstars.B.mode === "train" && __sbstars.B.cd <= 0, null, { timeout: 8000 });
  const res = () => fr.evaluate(() => ({ ammo: __sbstars.S.ammo, fuel: __sbstars.S.lines.reduce((s, L) => s + L.fuel, 0), lobs: __sbstars.S.lobs.length, shocks: __sbstars.S.shocks }));
  const t0 = await res();
  const tu = await fr.evaluate(() => ({ n: __sbstars.U.length, kinds: __sbstars.U.filter((u) => u.dummy).map((u) => u.dk).join(","), hud: document.getElementById("hud").classList.contains("train"), btn: getComputedStyle(document.getElementById("chBtn")).display !== "none" }));
  ok(tu.n === 4 && tu.kinds === "still,move,shoot" && tu.hud && tu.btn, "T1 훈련장 — 나 + 과녁 셋(가만히 · 직선 따라 움직이는 · 쏘는), 캐릭터 바꾸기 · 반격 단추");
  await touch(fr, "pointerdown", 21, mx, my); await touch(fr, "pointermove", 21, mx + 60, my - 45); await sleep(700); await touch(fr, "pointerup", 21, mx + 60, my - 45);
  const moved = await fr.evaluate(() => __sbstars.B.stats.dist);
  const kit = [], fx = { hexwall: "dws", euclid: "dws", pento: "dws", collatz: "dws", sofa: "dws", pet: "mobs", swarm: "mobs" };
  for (let i = 0; i < 30; i++) {
    const r = await fr.evaluate(async () => { const H = __sbstars, P = H.P, d = H.U.find((u) => u.dk === "still"); P.x = -3; P.y = 0; P.cd = 0; P.line = null; P.snap = null; P.st.stunT = 0; d.x = -3; d.y = 1.6; d.hp = d.max;
      for (const w of H.dws) w.dead = true; const hp0 = d.hp, mob0 = H.mobs.length;
      H.doAttack(P, 0, 1, 1.6); await new Promise((r) => setTimeout(r, 650)); const hp1 = d.hp; P.sup = P.ch.sup.need; if (P.ch.sup.t === "pento") { d.x = 8; d.y = -6; } const used = H.useSuper(P, 0, 1, 1.6);
      await new Promise((r) => setTimeout(r, 1100)); return { k: P.ch.k, name: P.ch.name, sup: P.ch.sup.t, atk: hp0 - hp1, used, sup0: P.sup, dws: H.dws.filter((w) => !w.dead).length + H.movers, mobs: H.mobs.length - mob0, st: Object.keys(P.st).filter((k) => typeof P.st[k] === "number" && P.st[k] > H.B.t).length + (P.st.orb ? 1 : 0) + (P.st.duel ? 1 : 0) }; });
    kit.push(r);
    await fr.locator("#chBtn").click(); await sleep(150);
  }
  const badKit = kit.filter((r) => !r.used || (r.sup0 !== 0 && fx[r.sup] !== "mobs") || r.atk <= 0 || (fx[r.sup] === "dws" && r.dws < 1) || (fx[r.sup] === "mobs" && r.mobs < 1));
  ok(kit.length === 30 && badKit.length === 0, `T2 서른 명 모두 기본 공격이 과녁에 닿고 필살기가 나간다(벽 세우기 ${kit.filter((r) => fx[r.sup] === "dws").length} · 소환 ${kit.filter((r) => fx[r.sup] === "mobs").length})` + (badKit.length ? " — 문제: " + badKit.map((r) => r.name + "/" + r.sup + "/" + r.atk + "/" + r.dws + "/" + r.mobs).join(", ") : ""));
  await sleep(400); await shot("sbstars-train");
  await fr.locator("#fbBtn").click();
  const t3 = await fr.evaluate(() => ({ fire: __sbstars.B.train.fire, label: document.getElementById("fbBtn").textContent }));
  const t2 = await res();
  ok(moved > 1 && t2.ammo === t0.ammo && Math.abs(t2.fuel - t0.fuel) < 1e-6 && t2.lobs === t0.lobs && t2.shocks === t0.shocks && t3.fire && /켬/.test(t3.label),
    `T3 훈련장에서는 달리고(${moved.toFixed(1)}칸) 쏘아도 길 · 탄환 · 투척 · 충격파가 그대로 · 반격 켜기`);
  await fr.locator("#exitBtn").click(); await fr.locator("#quitYes").click(); await sleep(200);
  ok(await fr.locator("#lobby").isVisible(), "T4 훈련장에서 나가면 로비");
  return fr.evaluate(() => ({ ammo: __sbstars.S.ammo, ch: __sbstars.S.ch }));
}

(async () => {
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ headless: !HEADED, ...(fs.existsSync("/usr/bin/google-chrome") && !process.env.PW_BUNDLED ? { executablePath: "/usr/bin/google-chrome" } : {}) });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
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
      await sbChecks(page.mainFrame(), shot, null);
    } else {
      await mockSupabase(page);
      ROLE = "student";
      await page.goto(base + "#/admin/games/sb");
      await page.getByText("관리자만 들어올 수 있는 곳이에요.").waitFor({ timeout: 20000 });
      ok((await page.locator("iframe").count()) === 0 && !urls.some((u) => /sbstars/.test(u)), "A1 비관리자 — 안내만, 게임 파일을 받지 않는다");

      ROLE = "admin";
      await page.goto(base + "#/");
      await page.reload();
      await page.locator(".sh-abtn", { hasText: "🎱 게임" }).waitFor({ timeout: 20000 });
      await page.evaluate(() => { location.hash = "#/admin/games/sb"; });
      const el = page.locator('iframe.ag-frame[title="선빵스타즈"]');
      await el.waitFor({ timeout: 20000 });
      ok((await el.getAttribute("sandbox")) === "allow-scripts" && urls.some((u) => /sbstars/.test(u)) && !urls.some((u) => /slope-shot|po-minjok/.test(u)),
        "B1 #/admin/games/sb — 고른 게임 파일만 받아 샌드박스(allow-scripts) iframe 에 띄운다");
      ok((await page.locator(".fb-act").count()) === 3 && /선빵스타즈/.test(await page.locator(".fb-act.pri").innerText()), "B2 상단 바에 세 게임 — 지금은 선빵스타즈");
      const fr = await (await el.elementHandle()).contentFrame();
      await fr.locator("#lobby").waitFor({ timeout: 20000 });
      await fr.waitForFunction(() => !!window.__sbstars, null, { timeout: 20000 });
      const h = await fr.evaluate(() => __sbstars.host());
      ok(h.inFrame && !h.canLocal, "B3 게임 안에서는 앱 저장소에 닿지 않는다 — 저장은 부모에게 맡긴다");
      const end = await sbChecks(fr, shot, { page }), ammo = end.ammo;
      const saved = await page.evaluate(() => { const t = localStorage.getItem("ashrain.games.sbstars"); return t ? { len: t.length, d: JSON.parse(t) } : null; });
      const nLines = saved && Array.isArray(saved.d.L) ? saved.d.L.reduce((t, a) => t + (a.length >= 6 ? a[4] : 1), 0) : 0;
      ok(saved && saved.len < 20000 && nLines > 1000 && saved.d.ammo === ammo && saved.d.help === true && saved.d.ch === end.ch,
        `S1 진행은 앱이 이 기기에 맡아 둔다(ashrain.games.sbstars · ${saved && saved.len}자 · 직선 ${nLines}개를 ${saved && saved.d.L.length}줄로 묶음 · 탄환 ${saved && saved.d.ammo})`);
      await page.reload();
      const el2 = page.locator('iframe.ag-frame[title="선빵스타즈"]');
      await el2.waitFor({ timeout: 20000 });
      const fr2 = await (await el2.elementHandle()).contentFrame();
      await fr2.locator("#lobby").waitFor({ timeout: 20000 });
      await fr2.waitForFunction((a) => window.__sbstars && __sbstars.S.ammo === a, ammo, { timeout: 5000 }).catch(() => {});
      await sleep(1000);
      const back = await fr2.evaluate(() => ({ ammo: __sbstars.S.ammo, ch: __sbstars.S.ch, help: document.getElementById("help").classList.contains("open") }));
      ok(back.ammo === ammo && back.ch === end.ch && !back.help, "S2 새로고침해도 자원 · 고른 캐릭터가 돌아오고, 게임 방법은 다시 뜨지 않는다");
    }
    ok(errors.length === 0, "E1 콘솔 오류 없음" + (errors.length ? " — " + errors.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    fail++; console.log("FAIL - 예외:", e.message);
    await shot("sbstars-fail");
  } finally {
    await browser.close(); srv.close();
  }
  console.log(`\n${pass} passed · ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
