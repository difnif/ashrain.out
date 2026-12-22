// QR 코드 그리기(src/lib/qrmatrix.js) — 표준 구현(qrcode.react 의 qrcodegen)과 모듈 하나까지 같은지 · SVG · 버전 고르기 (node --test tests/qrmatrix.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";
import { qrMatrix, qrSvg, qrCapacity, QR_MAX_VERSION } from "../src/lib/qrmatrix.js";

// qrcode.react 가 그린 SVG → 모듈 행렬(테두리 없이)
function refMatrix(text, level, boost) {
  const html = renderToStaticMarkup(React.createElement(QRCodeSVG, { value: text, level, marginSize: 0, boostLevel: boost, size: 100 }));
  const n = +html.match(/viewBox="0 0 (\d+) \d+"/)[1], d = [...html.matchAll(/d="([^"]*)"/g)].map((m) => m[1]).pop();
  const M = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const m of d.matchAll(/M(\d+)[ ,](\d+) ?h(\d+)v1H\d+z/g)) for (let i = 0; i < +m[3]; i++) M[+m[2]][+m[1] + i] = true;
  return { n, M };
}
const same = (q, ref) => q.size === ref.n && q.modules.every((row, y) => row.every((v, x) => v === ref.M[y][x]));

test("표준 구현과 같은 그림 — 바이트 모드로 담기는 글(소문자 · # · 한글)", () => {
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const samples = ["https://www.ashrainout.com/r#7K2M9XQ4TD3VHB8N", "https://www.ashrainout.com/r#0123456789ABCDEF", "hello world", "가나다 한글도 됩니다", "x".repeat(100), "y".repeat(180) + "#"];
  for (let k = 0; k < 40; k++) { const len = 1 + Math.floor(rnd() * 200); let s = ""; for (let i = 0; i < len; i++) s += String.fromCharCode(97 + Math.floor(rnd() * 26)); samples.push(s + "#"); }
  let n = 0;
  for (const s of samples) for (const level of ["L", "M", "Q", "H"]) for (const boost of [true, false]) {
    let q; try { q = qrMatrix(s, { level, boost }); } catch { continue; }           // 버전 10을 넘는 글은 건너뜀
    assert.ok(same(q, refMatrix(s, level, boost)), `${JSON.stringify(s.slice(0, 24))} ${level} boost=${boost}`); n++;
  }
  assert.ok(n > 250, "견준 그림 수 " + n);
});

test("상세 보고서 주소 — 버전 4(33칸), 정정 수준은 들어가는 데까지 올림", () => {
  const q = qrMatrix("https://www.ashrainout.com/r#7K2M9XQ4TD3VHB8N", { level: "M" });
  assert.equal(q.version, 4); assert.equal(q.size, 33); assert.equal(q.level, "Q");
  assert.equal(qrMatrix("https://www.ashrainout.com/r#7K2M9XQ4TD3VHB8N", { level: "M", boost: false }).level, "M");
  // 세 귀퉁이 찾기 무늬 · 어두운 칸 하나
  for (const [x, y] of [[0, 0], [26, 0], [0, 26]]) { assert.ok(q.modules[y][x] && q.modules[y + 6][x + 6] && !q.modules[y + 1][x + 1] && q.modules[y + 3][x + 3]); }
  assert.ok(q.modules[q.size - 8][8]);
});

test("담을 수 있는 길이 · 너무 긴 글", () => {
  assert.equal(qrCapacity(1, "L"), 17); assert.equal(qrCapacity(3, "M"), 42); assert.equal(qrCapacity(4, "Q"), 46); assert.equal(qrCapacity(10, "L"), 271);
  assert.equal(qrMatrix("a".repeat(271), { level: "L" }).version, QR_MAX_VERSION);
  assert.throws(() => qrMatrix("a".repeat(272), { level: "L" }), /너무 길어요/);
  assert.equal(qrMatrix("a".repeat(18), { level: "L", boost: false }).version, 2);
});

test("SVG — 테두리 · 색 · 글자 속 꺾쇠", () => {
  const svg = qrSvg("https://www.ashrainout.com/r#7K2M9XQ4TD3VHB8N", { margin: 2, title: 'A<"B' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 37 37"/);
  assert.match(svg, /aria-label="A&lt;&quot;B"/);
  assert.match(svg, /<rect width="37" height="37" fill="#fff"\/><path d="M2 2h7v1h-7z/);
  assert.ok(!qrSvg("a", { light: null }).includes("<rect"));
  assert.equal((svg.match(/<svg/g) || []).length, 1);
});
