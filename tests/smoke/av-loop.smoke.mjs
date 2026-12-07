// 해설 액자 「다 보면」 단추 스모크 — 누를 때마다 한 문항 반복 → 세트 반복 → 이어 재생(frames/loop.js)
//   학생앱 시청각 학습(#/av/<key>):
//     · 이어 재생 · 다른 액자: 초등 기본기 단원 e-mix 를 다 보면 → 유형별 문제 세트의 다음 줄 eprint:58VB3V(초등 프린트 해설 액자)의 1번부터 —
//       주소가 그 프린트로(새로고침하면 그 프린트), 무대는 그대로(다시 서지 않음 — 전체 화면 · 밝기 유지)
//     · 이어 재생 · 같은 액자: eprint:58VB3V 를 다 보면 → eprint:PUQZP8 1번부터(액자 안에서)
//     · 그 뒤 목록(액자 목록)에서 「지금 보는 중」은 넘어온 프린트 · 처음 연 프린트를 고르면 다시 그 프린트로
//     · 단추를 누를 때마다 이름 · 기억(ash.display.loop) · 잠깐 뜨는 말이 바뀐다(한 문항 반복 → 세트 반복 → 이어 재생), R 키도 같다
//     · 듀얼: 판마다 단추 · 머리 글자 — 왼쪽 판(이어 재생)이 PUQZP8 을 다 보면 다음 줄 e-gcd(기본기 단원 — 그때 들여옴) 1번부터, 오른쪽 판은 그대로
//   교실 모니터(#/admin/display): 기본기 액자 e-mix 를 다 보면 초등 프린트 해설 액자로 넘어가 58VB3V 1번부터(켜 둔 액자 기억도 그 액자로)
//   node tests/smoke/av-loop.smoke.mjs [--headed]   (준비: npx vite build)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { avItem, avNext } from "../../src/lib/av.js";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIST = path.join(ROOT, "dist");
const SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, "http://x");
      let f = path.join(DIST, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
      res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "smoke@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: {}, factors: [], created_at: "2026-01-01T00:00:00Z" };
const JWT = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: 9999999999, iat: 1700000000, aal: "aal1", amr: [{ method: "password", timestamp: 1700000000 }], app_metadata: USER.app_metadata, user_metadata: {}, session_id: "s1" })}.sig`;
const SESSION = { access_token: JWT, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r1", user: USER };
const profile = (role) => ({ role, member_code: "SMOKE", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "2011-03-01", settings: {} });

async function open(browser, role, port, viewport = { width: 1280, height: 800 }) {
  const ctx = await browser.newContext({ viewport, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  await ctx.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (o, h = {}) => route.fulfill({ status: 200, contentType: "application/json", headers: h, body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(USER);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0], obj = accept.includes("pgrst.object");
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
      if (table === "profiles") return json(obj ? { id: USER.id, ...profile(role) } : [{ id: USER.id, ...profile(role) }]);
      return json(obj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await ctx.route("https://*.supabase.co/storage/**", (route) => route.fulfill({ status: 400, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"statusCode":"404"}' }));
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", "light"); }, ["sb-placeholder-auth-token", SESSION]);
  return { ctx, page, errs, go: (h) => page.goto(`http://127.0.0.1:${port}/${h}`) };
}
let n = 0;
const step = (s) => console.log(`✓ ${++n}. ${s}`);
const wake = (page) => page.locator(".dsp-root").click({ position: { x: 300, y: 420 } });
const ls = (page, k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), k);
/** 이 프린트의 마지막 문항 끝에 멈춘 자리(재생하면 바로 다 본 것) */
const atEnd = (i) => ({ i, t0: Date.now(), held: 9e9, rep: false });

const T = (k) => avItem(k).title;
assert.equal(avNext("e-mix").key, "eprint:58VB3V", "e-mix 다음 줄");
assert.equal(avNext("eprint:58VB3V").key, "eprint:PUQZP8", "58VB3V 다음 줄(같은 액자)");
assert.equal(avNext("eprint:PUQZP8").key, "e-gcd", "PUQZP8 다음 줄(기본기 단원)");

const { srv, port } = await serve();
const browser = await chromium.launch({ headless: !process.argv.includes("--headed") });
try {
  const { page, errs, go, ctx } = await open(browser, "student", port);
  await go("#/study/av/sol");
  await page.locator(".st-lv button").first().waitFor();
  await page.evaluate((s) => {
    localStorage.setItem("ash.display.loop", JSON.stringify("next"));
    localStorage.setItem("ash.display.basic.e.e-mix.0", JSON.stringify(s));
    localStorage.removeItem("ash.display.eprint.58VB3V.0");
    localStorage.removeItem("ash.display.eprint");
  }, atEnd(99));
  await go("#/av/e-mix");
  await page.locator('svg.dsp-svg[aria-label*="초등 기본기 해설"]').waitFor();
  await page.evaluate(() => { document.querySelector(".dsp-root").dataset.smoke = "keep"; });
  await wake(page);
  assert.equal(await page.locator('.dsp-ctl .dsp-btn.on[title="이어 재생 (R) · 누르면 한 문항 반복"]').count(), 1, "기억대로 이어 재생(켜진 색)");
  assert.equal(await page.locator('.dsp-ctl .dsp-btn[title^="이 장면 반복"]').count(), 0, "예전 켜고 끄기 단추 없음");
  await page.screenshot({ path: path.join(SHOTS, "loop-1-end-of-unit.png") });
  await page.keyboard.press(" ");                                          // 재생 — 마지막 문항 끝이라 바로 다 본 것
  await page.waitForFunction(() => location.hash === "#/av/eprint:58VB3V", null, { timeout: 15000 });
  await page.locator('svg.dsp-svg[aria-label*="초등 프린트 해설"]').waitFor({ timeout: 15000 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.eprint.58VB3V.0") || "null")?.i === 0, null, { timeout: 5000 });
  assert.equal((await ls(page, "ash.display.eprint"))?.set, "58VB3V");
  assert.equal(await page.locator('.dsp-root[data-smoke="keep"]').count(), 1, "무대는 그대로(다시 서지 않음)");
  assert.equal(await page.title(), `${T("eprint:58VB3V")} — 시청각 학습`, "제목도 넘어온 프린트");
  await page.screenshot({ path: path.join(SHOTS, "loop-2-next-frame.png") });
  step(`이어 재생 · 다른 액자 — 기본기 단원 e-mix 를 다 보면 「${T("eprint:58VB3V")}」 1번부터(주소 · 제목도, 무대는 그대로)`);

  // 같은 액자 — 새로고침하면 바뀐 주소(58VB3V)로 열린다 → 마지막 문항 끝에서 재생
  await page.evaluate((s) => {
    localStorage.setItem("ash.display.eprint.58VB3V.0", JSON.stringify(s));
    localStorage.removeItem("ash.display.eprint.PUQZP8.0");
  }, atEnd(99));
  await page.reload();
  await page.locator('svg.dsp-svg[aria-label*="초등 프린트 해설"]').waitFor();
  assert.equal(await page.evaluate(() => location.hash), "#/av/eprint:58VB3V", "새로고침하면 넘어온 프린트");
  await page.evaluate(() => { document.querySelector(".dsp-root").dataset.smoke = "keep2"; });
  await page.keyboard.press(" ");
  await page.waitForFunction(() => location.hash === "#/av/eprint:PUQZP8", null, { timeout: 15000 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.eprint") || "{}").set === "PUQZP8", null, { timeout: 15000 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.eprint.PUQZP8.0") || "null")?.i === 0, null, { timeout: 15000 });
  assert.equal(await page.locator('.dsp-root[data-smoke="keep2"]').count(), 1);
  step(`이어 재생 · 같은 액자 — 「${T("eprint:58VB3V")}」를 다 보면 「${T("eprint:PUQZP8")}」 1번부터(액자 안에서)`);

  // 목록 — 지금 보는 중은 넘어온 프린트, 처음 연 프린트(주소 상태는 그대로인 것)를 고르면 다시 그 프린트로
  await wake(page);
  await page.locator('.dsp-tr button[aria-label="액자 목록"]').click();
  await page.locator(".dsp-fcard.on").waitFor();
  const onTxt = await page.locator(".dsp-fcard.on").textContent();
  assert.ok(onTxt.includes(T("eprint:PUQZP8")) && onTxt.includes("지금 보는 중"), "지금 보는 중 = 넘어온 프린트");
  await page.screenshot({ path: path.join(SHOTS, "loop-3-gallery.png") });
  await page.locator(".dsp-fcard", { hasText: T("eprint:58VB3V") }).click();
  await page.waitForFunction(() => location.hash === "#/av/eprint:58VB3V", null, { timeout: 10000 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.eprint") || "{}").set === "58VB3V", null, { timeout: 10000 });
  assert.equal(await page.locator(".dsp-list").count(), 0, "목록 닫힘");
  step("목록 — 「지금 보는 중」은 넘어온 프린트 · 처음 연 프린트를 고르면 다시 그 프린트로");

  // 단추를 누를 때마다: 이어 재생 → 한 문항 반복 → 세트 반복 → 이어 재생 (이름 · 기억 · 잠깐 뜨는 말)
  for (const [v, lab, nx, hint] of [["one", "한 문항 반복", "세트 반복", "이 문항만 되풀이해요"], ["set", "세트 반복", "이어 재생", "이 프린트 전체를 돌고 돌아요"],
    ["next", "이어 재생", "한 문항 반복", "이 프린트를 다 보면 다음 프린트로 넘어가요"]]) {
    await wake(page);
    await page.locator('.dsp-ctl .dsp-btn[title*="· 누르면"]').click();
    await page.locator(`.dsp-ctl .dsp-btn[title="${lab} (R) · 누르면 ${nx}"]`).waitFor();
    assert.equal(await ls(page, "ash.display.loop"), v, `${lab} 기억`);
    const t = await page.locator(".dsp-loop").textContent();
    assert.ok(t.includes(lab) && t.includes(hint), `잠깐 뜨는 말: ${t}`);
    assert.equal(await page.locator(`.dsp-ctl .dsp-btn${v === "set" ? ":not(.on)" : ".on"}[title^="${lab}"]`).count(), 1, `${lab} 켜진 색`);
    if (v === "one") await page.screenshot({ path: path.join(SHOTS, "loop-4-toast.png") });
  }
  await page.keyboard.press("r");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.loop")) === "one");
  await page.keyboard.press("r");
  await page.keyboard.press("r");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.loop")) === "next");
  step("단추를 누를 때마다 한 문항 반복 → 세트 반복 → 이어 재생(이름 · 켜진 색 · 기억 · 잠깐 뜨는 말) · R 키도 같다");

  // 듀얼 — 판마다: 왼쪽(이어 재생)은 PUQZP8 마지막 문항 끝, 오른쪽(세트 반복)은 58VB3V 처음에 멈춤
  await page.evaluate(() => {
    localStorage.setItem("ash.display.eprint.all.dual", JSON.stringify({
      L: { set: "eprint:PUQZP8", st: 0, sp: 1, i: 19, t0: Date.now(), held: 9e9, loop: "next" },
      R: { set: "eprint:58VB3V", st: 0, sp: 1, i: 0, t0: Date.now(), held: 0, loop: "set" } }));
  });
  await wake(page);
  await page.keyboard.press("d");
  await page.locator(".lsn-pane-ctl.L").waitFor();
  assert.equal(await page.locator('.lsn-pane-ctl.L .dsp-btn.on[title="이어 재생 · 누르면 한 문항 반복"]').count(), 1, "왼쪽 판 단추");
  assert.equal(await page.locator('.lsn-pane-ctl.R .dsp-btn:not(.on)[title="세트 반복 · 누르면 이어 재생"]').count(), 1, "오른쪽 판 단추");
  const heads = await page.locator("svg.dsp-svg > svg > text").allTextContents();
  assert.ok(heads.some((x) => x.includes("1× · 이어 재생 · 멈춤")), `왼쪽 머리: ${heads}`);
  assert.ok(heads.some((x) => x === "1× · 멈춤"), `오른쪽 머리(세트 반복은 적지 않음): ${heads}`);
  await page.screenshot({ path: path.join(SHOTS, "loop-5-dual.png") });
  await page.keyboard.press(" ");                                           // 두 판 다 재생
  await page.waitForFunction(() => { const o = JSON.parse(localStorage.getItem("ash.display.eprint.all.dual") || "{}"); return o.L?.set === "e-gcd" && o.L?.i === 0; },
    null, { timeout: 20000 });
  const dual = await ls(page, "ash.display.eprint.all.dual");
  assert.deepEqual([dual.L.loop, dual.R.set, dual.R.loop], ["next", "eprint:58VB3V", "set"], "오른쪽 판은 그대로");
  await page.locator(`svg.dsp-svg[aria-label*="왼쪽 ${T("e-gcd")}"]`).waitFor({ timeout: 5000 });
  await wake(page);
  await page.locator(".lsn-pane-ctl.R .dsp-btn[title^=\"세트 반복\"]").click();
  assert.equal((await ls(page, "ash.display.eprint.all.dual")).R.loop, "next", "오른쪽 판 단추 — 세트 반복 → 이어 재생");
  assert.equal(await ls(page, "ash.display.loop"), "next", "듀얼 판 단추는 단일 기억과 따로");
  await page.screenshot({ path: path.join(SHOTS, "loop-6-dual-next.png") });
  step(`듀얼 — 판마다 단추 · 머리 글자, 왼쪽 판(이어 재생)이 PUQZP8 을 다 보면 「${T("e-gcd")}」 1번부터(그때 들여옴) · 오른쪽 판은 그대로`);
  assert.deepEqual(errs, []);
  await ctx.close();

  // 교실 모니터 — 켜 둔 기본기 액자(e-mix 마지막 문항 끝) → 초등 프린트 해설 액자로
  const A = await open(browser, "admin", port);
  await A.go("#/");
  await A.page.evaluate((s) => {
    localStorage.setItem("ash.display.view", "basic-e");
    localStorage.setItem("ash.display.basic.e", JSON.stringify({ set: "e-mix", sp: 1, st: 0 }));
    localStorage.setItem("ash.display.basic.e.mode", JSON.stringify("single"));
    localStorage.setItem("ash.display.basic.e.e-mix.0", JSON.stringify(s));
    localStorage.setItem("ash.display.loop", JSON.stringify("next"));
    localStorage.removeItem("ash.display.eprint.58VB3V.0");
  }, atEnd(99));
  await A.go("#/admin/display");
  await A.page.locator('svg.dsp-svg[aria-label*="초등 기본기 해설"]').waitFor({ timeout: 15000 });
  await A.page.keyboard.press(" ");
  await A.page.locator('svg.dsp-svg[aria-label*="초등 프린트 해설"]').waitFor({ timeout: 15000 });
  await A.page.waitForFunction(() => JSON.parse(localStorage.getItem("ash.display.eprint.58VB3V.0") || "null")?.i === 0, null, { timeout: 5000 });
  assert.equal(await A.page.evaluate(() => localStorage.getItem("ash.display.view")), "eprint", "켜 둔 액자 기억");
  assert.equal(await A.page.evaluate(() => location.hash), "#/admin/display");
  assert.deepEqual(A.errs, []);
  step("교실 모니터 — 기본기 액자 e-mix 를 다 보면 초등 프린트 해설 액자로 넘어가 58VB3V 1번부터");
  await A.ctx.close();
} finally {
  await browser.close();
  srv.close();
}
console.log(`\n스모크 ${n}단계 통과`);
