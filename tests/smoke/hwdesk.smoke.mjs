// 여러 차 채점 숙제 화면 스모크(#/hw, Park 2026-12-23) — 만든 화면(dist) + 진짜 서버 코드(api/_lib/gradereq.js) + 표 흉내(fixtures/roundsDb.mjs), AI 만 가짜
//   ① 공용 QR(#/hw) 이름 + 코드 → 없는 이름 · 로그인할지 물음 → 1차(사진) → 결과(정답 없음) → 2차 → 오답 풀이 끝 → 이어진 숙제 → 화면으로 풀기(√ · 분수 자판) → 끝
//   ② 로그인한 학생(어두운 화면) — 코드가 든 QR 이면 이름만 · 가입 이름과 다르면 안내만 띄우고 닫음 · 다른 학생은 잠김 · 다른 방학 숙제는 두 갈래
//   ③ 로그인하고 숙제로 돌아오기
//   휴대폰 폭 390.   node tests/smoke/hwdesk.smoke.mjs   (준비: npx vite build)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gradeReqCore, hwHintCore } from "../../api/_lib/gradereq.js";
import { roundsDb, seedOf, FIRST, NEXT } from "../fixtures/roundsDb.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); }
const HERE = path.dirname(fileURLToPath(import.meta.url)), DIST = path.resolve(HERE, "../../dist"), SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const PIC = path.join(SHOTS, "hd-paper.jpg");
execFileSync("python3", ["-c", `from PIL import Image, ImageDraw\nim=Image.new('RGB',(1240,1754),'white'); d=ImageDraw.Draw(im)\nfor y in range(200,1700,60): d.line((100,y,1100,y),fill='black',width=2)\nim.save(${JSON.stringify(PIC)})`]);

const U = "00000000-0000-4000-8000-0000000000c1", NOW = Date.parse("2026-12-28T10:00:00Z"), { T, svc } = roundsDb(seedOf(U));
let shotNo = 0, aiFail = false, pageCalls = 0;
const CREDIT = "AI 호출 실패: Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.";
const ai = async ({ text }) => {                            // 1차 — 3번 틀림 · 4번 덜 간단히 · 5번 안 씀, 그다음은 다 맞음
  if (aiFail) throw Object.assign(new Error(CREDIT), { status: 400, kind: "invalid_request_error" });      // ⑦ 크레딧이 떨어졌을 때
  shotNo++;
  const seqs = [...text.matchAll(/- seq (\d+) /g)].map((m) => +m[1]), over = shotNo === 1 ? { 3: "19", 4: "4√26/26" } : {};
  return { code: "RND234", name: "홍길동", items: seqs.map((s) => (shotNo === 1 && s === 5 ? { seq: s, blank: true } : { seq: s, answer: over[s] || FIRST.items[s - 1].answer })) };
};
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
let line = Promise.resolve();
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/api/photo") {
    let b = "";
    req.on("data", (d) => (b += d));
    req.on("end", () => { line = line.then(async () => {
      const body = JSON.parse(b), uid = /^Bearer /.test(req.headers.authorization || "") ? U : null;
      if (body.op === "page") pageCalls++;
      let out, st = 200;
      try { out = body.task === "hwhint" ? await hwHintCore({ svc, body, now: NOW }) : await gradeReqCore({ svc, uid, guest: uid ? null : body.guest, body, ai, now: NOW }); }
      catch (e) { st = e.status || 500; out = { error: e.message, ...e.extra }; if (!e.status) console.log("서버 오류", e); }
      res.writeHead(st, { "content-type": "application/json" }); res.end(JSON.stringify(out));
    }); });
    return;
  }
  let f = path.join(DIST, decodeURIComponent(u.pathname));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const HOME = `http://127.0.0.1:${srv.address().port}/`;

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = { id: U, aud: "authenticated", role: "authenticated", email: "s@example.com", app_metadata: { provider: "email" }, user_metadata: {}, factors: [], created_at: "2026-01-01T00:00:00Z" };
const SESSION = { access_token: `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: U, aud: "authenticated", role: "authenticated", exp: 9999999999, iat: 1700000000, aal: "aal1" })}.sig`, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r", user };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("ok   -", m); } else { fail++; console.log("FAIL -", m); } };
const browser = await chromium.launch({ headless: true });
async function open(theme, login) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await c.route("https://placeholder.supabase.co/**", (r) => {
    const u = new URL(r.request().url()), one = (r.request().headers().accept || "").includes("pgrst.object"), j = (o) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return j(user);
    if (u.pathname.startsWith("/auth/v1/token")) return j(SESSION);
    if (u.pathname.startsWith("/rest/v1/profiles")) { const p = { id: U, role: "student", name: "gildong77", nickname: "길동", phone_verified: true, is_minor: false, birth_date: "2011-01-01", member_code: "AB2CD3", settings: {} }; return j(one ? p : [p]); }
    return j(one ? null : []);
  });
  await c.route("https://cdn.jsdelivr.net/**", (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await c.addInitScript(([s, t]) => { localStorage.setItem("ashrain-theme", t); if (s) localStorage.setItem("sb-placeholder-auth-token", JSON.stringify(s)); }, [login ? SESSION : null, theme]);
  const p = await c.newPage();
  p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e)));
  return p;
}
const pic = (p, k) => p.screenshot({ path: path.join(SHOTS, `hd-${k}.png`), fullPage: true });
const body = (p) => p.locator("body").innerText();
const btn = (p, t) => p.locator("button", { hasText: t });
// 사진 올리기 — 안내 「확인」 → 「📸 사진 찍기」(휴대폰 기본 카메라 · 앱 안 자동 스캔 없음) → 채점받기.  shot: 올린 화면을 찍어 둘 이름
const sendPic = async (p, shot = "") => {
  await p.locator(".ag-note button").click();
  if (shot) {
    const cam = p.locator(".ag-add .main input"), t = await p.locator(".sv-card").first().innerText();
    ok((await cam.getAttribute("capture")) === "environment" && /사진 찍기/.test(t) && /밝은 곳에서/.test(t) && !/스캔하기/.test(t) && (await p.locator(".ag-add input").count()) === 2, "사진 올리기 — 「사진 찍기」(기본 카메라) · 「앨범 · 파일」 둘뿐, 안내는 「밝은 곳에서」 한 줄");
  }
  await p.locator(".ag-add .main input").setInputFiles(PIC); await p.locator(".ag-pg.ok").waitFor({ timeout: 30000 });
  if (shot) await pic(p, shot);
  await btn(p, "채점받기").click(); await p.locator(".hk-cnt").waitFor();
};

try {
  { // ①
    const p = await open("light", false);
    await p.goto(HOME + "#/hw"); await p.locator(".hk-f input").first().waitFor();
    ok((await p.locator(".hk-row").count()) === 4, "공용 QR 첫 화면 — 이름 · 코드 + 숙제 검사 · 질문하기 · 진척도 · 사용 방법 바로 가기"); await pic(p, "0-home");
    const boxes = async () => (await p.locator(".hk-f .cbx .b").allTextContents()).join("");
    ok((await p.locator(".hk-f .cbx .b").count()) === 6 && (await p.locator(".hk-f .cbx .d").count()) === 1, "프린트 코드 칸 — 6칸(3 - 3), 강사도구 프린트 등록과 같은 꼴");
    await p.locator(".hk-f .cbx-in").fill("ㄱㅜㅇ"); ok((await boxes()) === "RND", "한글 자판으로 쳐도 그 자리 알파벳(ㄱㅜㅇ → RND)");
    await p.locator(".hk-f .cbx-in").fill("RND0"); ok((await boxes()) === "RND" && /0 · O · 1 · I · L/.test(await p.locator(".hk-f .cbx-h").innerText()), "코드에 없는 글자(0)는 칸에 안 나오고 안내가 뜸");
    await p.locator(".hk-f input").first().fill("홍길순"); await p.locator(".hk-f .cbx-in").fill("rnd-234"); ok((await boxes()) === "RND234" && (await p.locator(".hk-f .cbx.full").count()) === 1 && (await p.locator(".hk-f .cbx-h").count()) === 0, "소문자 · 하이픈으로 넣어도 6칸에 대문자로");
    await pic(p, "0b-code"); await p.locator(".hk-f button[type=submit]").click();
    await p.locator("[role=alert]").waitFor(); ok(/이름을 다시 입력/.test(await p.locator("[role=alert]").textContent()), "명단에 없는 이름 → 다시 입력");
    await p.locator(".hk-f input").first().fill("홍길동"); await pic(p, "0c-home-filled"); await p.locator(".hk-f button[type=submit]").click();
    await p.locator("[role=dialog]").waitFor(); let dg = await p.locator("[role=dialog]").innerText();
    ok(/홍길동 학생, 선생님 명단에서 확인했어요/.test(dg) && /지금은 가입하지 않아도/.test(dg) && /지금 푼 기록을 가입한 계정으로 옮길 수 있어요/.test(dg), "이름 확인 뒤 안내 — 지금은 안 해도 되고, 나중에 가입해도 기록을 옮길 수 있음");
    ok((await p.locator("[role=dialog] button").allTextContents()).join("|") === "로그인 없이 계속하기|회원가입|이미 가입했다면 로그인", "가입 전인 이름 → 로그인 없이 계속하기 · 회원가입"); await pic(p, "1-login");
    await btn(p, "로그인 없이 계속하기").click(); await p.locator(".hk-rd").waitFor(); await pic(p, "2-desk");
    ok((await p.locator(".hk-rd span").allTextContents()).join("|") === "1차", "처음에는 1차만 보임(2차 · 3차는 아직 없음)");
    let t = await body(p); ok(/1월 31일\(일\)까지/.test(t) && /선생님께 바로 알림/.test(t) && !/강사도구|보관함/.test(t), "알림 · 기간 안내, 강사도구 말 없음"); ok(await p.locator(".hk-row", { hasText: NEXT.title }).isDisabled(), "이어진 숙제는 잠김");
    await btn(p, "1차 채점 받기").click(); await sendPic(p, "3a-upload"); await pic(p, "3-round1"); t = await body(p);
    ok(/틀림 2/.test(t) && /안 풂 1/.test(t) && /더 간단히/.test(t), "1차 결과 — 틀림 · 안 풂 · 덜 간단히 한 답"); ok(!(await p.content()).includes("2√26/13"), "정답은 화면 어디에도 없음");
    await btn(p, "숙제 첫 화면으로").click(); await p.locator(".hk-rd").waitFor(); await p.locator(".hk-rd span.ok").waitFor();
    ok((await p.locator(".hk-rd span").allTextContents()).join("|") === "✓ 1차|2차" && /2차 채점을 받을 수 있어요/.test(await body(p)), "1차를 끝내고 틀린 문항이 남으니 2차가 열림(3차는 아직 없음)"); await pic(p, "3b-round2-open");
    await btn(p, "2차 채점 받기").click(); await p.locator(".ag-note").waitFor(); ok(/이번에 낼 문항/.test(await body(p)) && /빈 종이에 번호와 답만/.test(await body(p)), "2차 — 틀린 문항만 · 빈 종이에 번호와 답만"); await sendPic(p);
    ok(/선생님께 알림을 보냈어요/.test(await body(p)) && T.tt_events.filter((e) => e.detail.done).length === 1, "오답 풀이 끝 → 선생님께 알림"); await btn(p, NEXT.title).click(); await p.locator(".hk-two").waitFor();
    ok((await p.locator(".hk-two a").count()) === 2 && (await p.locator(".hk-f").count()) === 0, "이어진 숙제 — 이름을 다시 안 묻고 문제지 열기 · 내려받기"); await pic(p, "4-next");
    await btn(p, "화면으로 풀기").click(); await p.locator(".hs-q").first().waitFor();
    const key = async (s) => { for (const ch of s) await p.locator(".hs-pad button.k").filter({ hasText: new RegExp(`^${{ "/": "분수", "+": "\\+" }[ch] || ch}$`) }).click(); };
    for (const [k, a] of [[1, "3√19"], [2, "26/√13"], [3, "√34/2"]]) { await p.locator(`[data-q="${k}"]`).click(); await key(a); }
    await pic(p, "5-solve"); await btn(p, "채점받기 (3/3)").click(); await p.locator(".hk-cnt").waitFor(); ok(/맞음 2/.test(await body(p)), "화면으로 푼 답 채점");
    await btn(p, "화면으로 2차 풀기").click(); await p.locator(".hs-q").waitFor(); await key("3√13"); await btn(p, "채점받기 (1/1)").click(); await p.locator(".hk-cnt").waitFor(); ok(/모두 끝냈어요/.test(await body(p)), "이어진 숙제도 끝");
    ok(p.errs.length === 0, "오류 없음 " + p.errs.join(" | "));
  }
  { // ②
    const p = await open("dark", true);
    await p.goto(HOME + "#/hw/check/RND234"); await p.locator(".hk-t", { hasText: FIRST.title }).waitFor(); ok((await p.locator(".hk-f input").count()) === 1, "로그인 + 코드가 든 QR → 이름만");
    await p.locator(".hk-f input").fill("홍길동"); await p.locator(".hk-f button[type=submit]").click(); await p.locator("[role=dialog]").waitFor(); ok(/가입할 때 쓴 이름이 달라요/.test(await p.locator("[role=dialog]").innerText()), "가입 이름과 다르면 한 번 더 확인"); await pic(p, "6-name");
    await p.locator("[role=dialog] button").click(); ok((await p.locator(".hk-f").count()) === 1, "닫으면 그대로"); await p.locator(".hk-f button[type=submit]").click(); await p.locator(".hk-rd").waitFor(); ok(/모두 끝냈어요/.test(await body(p)), "다른 기기에서도 이어짐");
    ok((await p.locator(".hk-rd span").allTextContents()).join("|") === "✓ 1차|✓ 2차", "다 맞으면 끝낸 차만 — 3차는 생기지 않음");
    await p.goto(HOME + "#/hw"); await p.locator(".hk-f .cbx-in").waitFor(); await p.locator(".hk-f input").first().fill("이몽룡"); await p.locator(".hk-f .cbx-in").fill("MXD234"); await p.locator(".hk-f button[type=submit]").click(); await p.locator("[role=dialog] button").click(); await p.locator(".hk-f button[type=submit]").click();
    await p.locator("text=오답 풀이를 모두 끝내면 열려요").waitFor(); ok(true, "다른 학생은 잠김"); await pic(p, "7-lock");
    await p.goto(HOME + "#/hw"); await p.locator(".hk-f .cbx-in").waitFor(); await p.locator(".hk-f .cbx-in").fill("HW2345"); await p.locator(".hk-f button[type=submit]").click(); await p.locator(".hk-t", { hasText: "분수 숙제" }).waitFor(); await p.locator(".hk-row", { hasText: "질문하기" }).waitFor(); ok((await p.locator(".hk-row").count()) === 2, "여느 방학 숙제 코드 → 숙제 검사 · 질문하기");
    ok(p.errs.length === 0, "오류 없음 " + p.errs.join(" | "));
  }
  { // ③
    const p = await open("light", false);
    T.profiles.push({ id: "p-9", name: "이몽룡", role: "student", merged_into: null });      // 이몽룡은 가입한 학생
    await p.goto(HOME + "#/hw/check/SXR567"); await p.locator(".hk-f input").first().fill("홍길동"); await p.locator(".hk-f button[type=submit]").click(); await btn(p, "회원가입").click();
    await p.waitForFunction(() => location.hash === "#/signup"); ok((await p.evaluate(() => JSON.parse(sessionStorage.getItem("ash.back") || "{}").h)) === "#/hw/check/SXR567?go=1", "가입 전인 이름 → 회원가입 화면으로(끝나면 이 숙제로 돌아오게 적어 둠)");
    await p.goto(HOME + "#/hw/check/RND234"); await p.locator(".hk-f input").first().fill("이몽룡"); await p.locator(".hk-f button[type=submit]").click(); await p.locator("[role=dialog]").waitFor();
    const dg = await p.locator("[role=dialog]").innerText();
    ok(/이 이름으로 가입한 계정이 있어요/.test(dg) && /지금은 로그인하지 않아도/.test(dg) && /지금 푼 기록을 내 계정으로 옮길 수 있어요/.test(dg) && (await p.locator("[role=dialog] button").allTextContents()).join("|") === "로그인 없이 계속하기|로그인하기", "가입한 이름 → 로그인 없이 계속하기 · 로그인하기"); await pic(p, "1b-login-member");
    await btn(p, "로그인하기").click(); await p.locator(".ar-card").waitFor();
    await p.evaluate((s) => localStorage.setItem("sb-placeholder-auth-token", JSON.stringify(s)), SESSION); await p.reload();
    await p.waitForFunction(() => location.hash.startsWith("#/hw/check/RND234"), null, { timeout: 8000 }); await p.locator("[role=dialog]").waitFor(); ok(/가입할 때/.test(await p.locator("[role=dialog]").innerText()), "로그인하고 그 숙제로 돌아와 넣은 이름으로 이어감");
  }
  for (const [theme, code, title] of [["light", "SXR234", "해설이 있는 숙제 ①"], ["dark", "SXR567", "해설이 있는 여러 차 숙제"]]) { // ④ 해설 확인하기(Park 2026-12-24)
    const p = await open(theme, false);
    await p.goto(HOME + "#/hw"); await p.locator(".hk-f input").first().fill("홍길동"); await p.locator(".hk-f .cbx-in").fill(code); await p.locator(".hk-f button[type=submit]").click();
    if (code === "SXR567") await btn(p, "로그인 없이 계속하기").click();
    await p.locator(".hk-row", { hasText: "해설 확인하기" }).waitFor(); ok(!/질문하기/.test(await body(p)) && !/정답은 알려 주지/.test(await body(p)), `${title} — 질문하기 대신 해설 확인하기`); await pic(p, `8-sol-home-${theme}`);
    await p.locator(".hk-row", { hasText: "해설 확인하기" }).click(); await p.locator(".sl-c").first().waitFor();
    ok((await p.locator(".sl-c").count()) === 1 && (await p.locator(".sl-nos button").count()) === 3, "문항별로 보기 — 한 문항 · 번호 3개");
    await p.locator(".sl-nos button", { hasText: "2" }).click(); ok(/2번/.test(await p.locator(".sl-c").innerText()) && /<4개씩>/.test(await p.locator(".sl-c").innerText()), "번호를 누르면 그 문항 · 글자 그대로"); await btn(p, "3번").last().click(); ok(/②/.test(await p.locator(".sl-c").innerText()), "뒤 문항으로");
    await btn(p, "전체 보기").click(); ok((await p.locator(".sl-c").count()) === 3, "전체 보기 — 모두"); await pic(p, `9-sol-all-${theme}`);
    await p.reload(); await p.locator(".sl-c").first().waitFor(); ok((await p.locator(".sl-c").count()) === 3, "새로 고쳐도 이름 없이 바로 · 고른 보기가 이어짐");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "가로 넘침 없음");
    await p.goto(HOME + "#/hw/ask"); await p.locator(".hw-f .cbx-in").fill(code); await p.locator(".hw-f input").nth(1).fill("2"); await p.locator(".hw-f button[type=submit]").click(); await p.locator(".sl-c").waitFor(); ok(/2번/.test(await p.locator(".sl-c").innerText()), "코드 + 번호로 찾아도 그 문항의 해설");
    ok(p.errs.length === 0, "오류 없음 " + p.errs.join(" | "));
  }
  { // ⑤ 나의 방학숙제 진척도 — 나이테 · 고사성어 · 채점 기록 점 → 말풍선 · 방학 %
    for (const theme of ["light", "dark"]) {
      const p = await open(theme, false);
      await p.goto(HOME + "#/hw"); await btn(p, "나의 방학숙제 진척도").click(); await p.locator(".hp-f input").waitFor();
      await p.locator(".hp-f input").fill("홍길동"); await btn(p, "보기").click(); await p.locator(".hp-ring").waitFor();
      const t = await body(p); ok(/\d+%/.test(await p.locator(".hp-ring").textContent()) && /푼 문항/.test(t) && /학원 방학 \d+% 지났어요/.test(t) && (await p.locator(".hp-id .han").textContent()).length >= 4, `[${theme}] 진척도 — 나이테 한가운데 % · 고사성어 · 방학 %`);
      const dots = p.locator(".hp-tl button"); ok((await dots.count()) >= 1, `[${theme}] 채점 기록 점`); await dots.first().click(); ok(/차 채점/.test(await p.locator(".hp-bub").innerText()), `[${theme}] 점을 누르면 말풍선`);
      ok(!(await p.content()).includes("2√26/13") && p.errs.length === 0, `[${theme}] 정답 없음 · 화면 오류 없음`); await pic(p, `9-progress-${theme}`);
      await p.setViewportSize({ width: 390, height: 844 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `[${theme}] 폭 390 에서 옆으로 안 넘침`);
      await p.context().close();
    }
  }
  { // ⑥ 사용 방법 — 목차 · 부분 · 도우미(글자로 찾아 옮김 · 서버 답 · 상관없는 질문)
    for (const theme of ["light", "dark"]) {
      const p = await open(theme, false);
      await p.route("**/api/photo", async (r) => { const b = r.request().postDataJSON(); if (b.task !== "hwguide") return r.fallback(); return r.fulfill({ contentType: "application/json", body: JSON.stringify(/날씨/.test(b.q) ? { kind: "off", answer: "숙제 QR 화면을 쓰는 방법만 답할 수 있어요." } : { kind: "answer", answer: "태블릿에서도 똑같이 쓸 수 있어요.", section: "start" }) }); });
      await p.goto(HOME + "#/hw"); await btn(p, "사용 방법").click(); await p.locator("#hg-source").waitFor();
      ok((await p.locator(".hg-s").count()) >= 8 && (await p.locator(".hg-toc button").count()) >= 8 && /출처 코드/.test(await p.locator("#hg-source").innerText()), `[${theme}] 사용 방법 — 목차와 부분(출처 코드 활용 포함)`);
      await p.locator(".hg-chips button", { hasText: "출처 코드" }).click(); await p.locator("#hg-source.hit").waitFor(); ok(/옮겼어요/.test(await p.locator(".hg-log").innerText()), `[${theme}] 준비된 질문 → 그 부분으로`);
      await p.locator(".hg-f input").fill("태블릿으로도 되나요"); await btn(p, "묻기").click(); await p.locator(".hg-log .bot", { hasText: "태블릿에서도" }).waitFor(); ok(true, `[${theme}] 준비된 내용이 없으면 도우미가 답`);
      await p.locator(".hg-f input").fill("오늘 날씨 어때"); await btn(p, "묻기").click(); await p.locator(".hg-log .bot", { hasText: "방법만 답할 수" }).waitFor(); ok(true, `[${theme}] 상관없는 질문은 거름`);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1) && p.errs.length === 0, `[${theme}] 폭 390 에서 안 넘침 · 화면 오류 없음`); await pic(p, `10-guide-${theme}`);
      await p.context().close();
    }
  }
  { // ⑦ AI 읽기가 멈췄을 때(크레딧) — 한 장이 막히면 나머지는 보내지 않고 기다림 · 선생님 알림에 까닭 · 고쳐지면 「다시 시도」로 이어서
    const p = await open("light", false);
    await p.goto(HOME + "#/hw/check/RND234"); await p.locator(".hk-f input").first().fill("이몽룡"); await p.locator(".hk-f button[type=submit]").click(); await btn(p, "로그인 없이 계속하기").click();
    await btn(p, "1차 채점 받기").click(); await p.locator(".ag-note button").click();
    const used0 = T.ai_calls.length, calls0 = pageCalls; aiFail = true;
    await p.locator(".ag-add .main input").setInputFiles(PIC); await p.locator(".ag-who[role=alert]").waitFor({ timeout: 30000 });
    const t = await p.locator(".sv-card").first().innerText();
    ok(/선생님 쪽 채점 읽기가 잠깐 멈췄어요/.test(t) && /사진은 그대로 두었어요/.test(t) && !/credit|크레딧|결제/i.test(t), "크레딧이 떨어지면 — 학생 화면에는 선생님께 알리라는 안내만(요금 이야기 없음)");
    await p.locator(".ag-add .main input").setInputFiles(PIC); await p.waitForFunction(() => document.querySelectorAll(".ag-pg").length === 2); await p.waitForTimeout(700);
    ok(pageCalls === calls0 + 1 && T.ai_calls.length === used0, `막힌 뒤에 넣은 사진은 보내지 않고 기다림 · 쓴 양도 안 늘어남 (호출 ${pageCalls - calls0})`); await pic(p, "11-ai-down");
    const ev = T.tt_events.filter((e) => e.detail.ai === "credit");
    ok(ev.length === 1 && /platform\.claude\.com/.test(ev[0].detail.why) && /credit balance/.test(ev[0].detail.msg), "선생님 강사도구 알림에 까닭(크레딧)과 받은 오류가 한 번 남음");
    aiFail = false; await btn(p, "다시 시도").click();
    await p.waitForFunction(() => document.querySelectorAll(".ag-pg.ok").length === 2, null, { timeout: 30000 });
    ok((await p.locator(".ag-who[role=alert]").count()) === 0 && T.ai_calls.length === used0 + 2, "고쳐진 뒤 「다시 시도」 — 기다리던 사진까지 이어서 읽음");
    ok(p.errs.length === 0, "오류 없음 " + p.errs.join(" | "));
  }
} catch (e) { fail++; console.log("FAIL -", e.stack || e); } finally { await browser.close(); srv.close(); }
console.log(`\n${pass} ok · ${fail} fail`);
process.exit(fail ? 1 : 0);
