// 프린트 찾기 스모크 — 종이 프린트 코드 → 그 프린트가 놓인 곳(lib/printfind.js · components/PrintFind.jsx)
//   ① 시청각 학습 첫 화면 칸: 시그니처 프린트 코드(소문자 · 하이픈 없이) → 한 곳이라 바로 #/av/<액자>:<세트>
//   ② 우물 시트 칸: 학교별 모의고사 코드 → 두 곳(시험 · 해설 영상) 버튼 → 해설 영상 누르면 그리로 · 시트 닫힘
//   ③ 헷갈리는 글자(O) 안내 · 없는 코드 안내 + 「코드로 시험 보기」 · ④ #/print/<코드> 로 열면 바로 그 화면(뒤로 가기가 찾기 화면으로 오지 않음)
//   밝은 · 어두운 테마 둘 다, 휴대폰 폭 430.   node tests/smoke/printfind.smoke.mjs   (준비: npx vite build)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { avOfLevel } from "../../src/lib/av.js";

const MOCK = { v: 1, schools: [{ id: "fake", name: "가짜중학교" }], exams: [{ id: "fake-m2-2-a", school: "fake", ed: "basic", grade: "중2", year: 2026, term: "2학기 기말", no: 1, title: "가짜중 중2 2학기 기말 모의 1회", code: "ZZ23AB", n: { mc: 1, sa: 0 }, pages: 1, units: [] }] };
const SPECIAL = { v: 1, exams: [] };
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

async function open(browser, role, port, viewport = { width: 1280, height: 800 }, theme = "light") {
  const ctx = await browser.newContext({ viewport, hasTouch: true, acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e) + " @ " + page.url() + " " + String(e.stack).split("\n").slice(0,3).join(" | ")));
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
  await ctx.route("https://*.supabase.co/storage/v1/object/public/**", (route) => {
    const u = route.request().url();
    const body = u.includes("/mock-exams/index.json") ? MOCK : u.includes("/special-exams/index.json") ? SPECIAL : null;
    if (body) return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    return route.fulfill({ status: 400, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"statusCode":"404","error":"not_found"}' });
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s, THEME]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", THEME); }, ["sb-placeholder-auth-token", SESSION, theme]);
  return { ctx, page, errs, go: (h) => page.goto(`http://127.0.0.1:${port}/${h}`) };
}
let n = 0;
const step = (s) => console.log(`✓ ${++n}. ${s}`);
const SIG = avOfLevel("중등").find((x) => x.sig && x.code);
const { srv, port } = await serve();
const browser = await chromium.launch({ headless: !process.argv.includes("--headed") });
try {
  for (const theme of ["light", "dark"]) {
    const { page, errs, go, ctx } = await open(browser, "student", port, { width: 430, height: 900 }, theme);
    await go("#/study/av");
    const box = page.locator(".st-pfind input");
    await box.waitFor();
    await page.screenshot({ path: path.join(SHOTS, `pf-0-av-${theme}.png`) });
    await box.fill(SIG.code.replace("-", "").toLowerCase());
    assert.equal(await box.inputValue(), SIG.code.includes("-") ? SIG.code : `${SIG.code.slice(0, 3)}-${SIG.code.slice(3)}`);
    await page.locator(".st-pfind button[type=submit]").click();
    await page.waitForFunction((k) => decodeURIComponent(location.hash) === `#/av/${k}`, SIG.key, { timeout: 8000 });
    step(`[${theme}] 시청각 학습 칸 — ${SIG.code}(${SIG.title}) → 한 곳이라 바로 #/av/${SIG.key}`);

    await go("#/study/concept");
    await page.locator(".wl-btn").first().waitFor();
    await page.locator(".wl-btn").first().click();
    const wb = page.locator(".wl-find input");
    await wb.waitFor();
    await wb.fill("zz2o");
    await page.locator(".wl-find .pf-hint", { hasText: "0 · O · 1 · I · L" }).waitFor();
    assert.ok(await page.locator(".wl-find button[type=submit]").isDisabled(), "O 가 섞이면 찾기 꺼짐");
    await wb.fill("ZZ2-3AB");
    await page.locator(".wl-find button[type=submit]").click();
    await page.locator(".wl-find .pf-go").nth(1).waitFor({ timeout: 8000 });
    assert.equal(await page.locator(".wl-find .pf-go").count(), 2);
    assert.ok((await page.locator(".wl-find .pf-msg").textContent()).includes("2곳"));
    assert.ok((await page.locator(".wl-find .pf-go").first().textContent()).includes("가짜중학교"), "학교 이름");
    await page.screenshot({ path: path.join(SHOTS, `pf-1-well-${theme}.png`) });
    await page.locator(".wl-find .pf-go").nth(1).click();
    await page.waitForFunction(() => location.hash.startsWith("#/mock/fake-m2-2-a/video"), null, { timeout: 5000 });
    assert.equal(await page.locator(".wl-sheet").count(), 0, "시트 닫힘");
    step(`[${theme}] 우물 칸 — O 안내 · 모의고사 코드 → 두 곳 버튼 → 해설 영상으로 · 시트 닫힘`);

    await go("#/study/concept");
    await page.locator(".wl-btn").first().click();
    await page.locator(".wl-find input").fill("222-222");
    await page.locator(".wl-find button[type=submit]").click();
    await page.locator(".wl-find .pf-alt").waitFor({ timeout: 8000 });
    assert.ok((await page.locator(".wl-find .pf-msg").textContent()).includes("아직 앱에 올라오지 않았어요"));
    await page.screenshot({ path: path.join(SHOTS, `pf-2-none-${theme}.png`) });
    await page.locator(".wl-find .pf-alt").click();
    await page.waitForFunction(() => location.hash === "#/solve/test/code/222222", null, { timeout: 5000 });
    step(`[${theme}] 없는 코드 — 안내 + 「코드로 시험 보기」로`);

    await go("#/study/av");
    await page.locator(".st-pfind input").waitFor();
    await go(`#/print/${SIG.code}`);
    await page.waitForFunction((k) => decodeURIComponent(location.hash) === `#/av/${k}`, SIG.key, { timeout: 8000 });
    await page.goBack();
    await page.waitForTimeout(300);
    assert.ok(!(await page.evaluate(() => location.hash)).startsWith("#/print"), "뒤로 가기가 찾기 화면으로 오지 않음");
    step(`[${theme}] #/print/<코드> — 바로 그 화면 · 뒤로 가면 앞 화면`);
    assert.deepEqual(errs, [], errs.join("\n"));
    await ctx.close();
  }
  console.log(`\n${n}단계 통과`);
} catch (e) {
  console.log("✗", e.stack || e); process.exitCode = 1;
} finally {
  await browser.close(); srv.close();
}
