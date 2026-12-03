// 강사도구 공장 — 문서에서 글자 읽기 · 문항 덩이로 나누기 (node --test tests/ttdoctext.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { docText, splitProblems } from "../src/apps/seirocco/tt/doctext.js";
import { zipStore } from "../src/lib/zipstore.js";

const enc = new TextEncoder();
const zip = (files) => zipStore(Object.entries(files).map(([name, s]) => ({ name, data: enc.encode(s) })));

test("docx · pptx · hwpx — 문단마다 한 줄", async () => {
  const docx = zip({ "word/document.xml": `<w:document><w:body><w:p><w:r><w:t>1. 두 수의 합이 12</w:t></w:r><w:r><w:t xml:space="preserve"> &amp; 차가 4</w:t></w:r></w:p><w:p><w:r><w:t>2. 넓이를 구하시오.</w:t></w:r></w:p></w:body></w:document>` });
  assert.equal(await docText("a.docx", docx), "1. 두 수의 합이 12 & 차가 4\n2. 넓이를 구하시오.");
  const pptx = zip({ "ppt/slides/slide2.xml": `<p:sld><a:p><a:r><a:t>2) 둘째</a:t></a:r></a:p></p:sld>`, "ppt/slides/slide1.xml": `<p:sld><a:p><a:r><a:t>1) 첫째</a:t></a:r></a:p></p:sld>` });
  assert.equal(await docText("a.pptx", pptx), "1) 첫째\n\n2) 둘째");
  const hwpx = zip({ "Contents/section0.xml": `<hs:sec><hp:p><hp:run><hp:t>1. 사과 3개</hp:t></hp:run></hp:p><hp:p><hp:run><hp:t>2. 배 &lt;2개&gt;</hp:t></hp:run></hp:p></hs:sec>` });
  assert.equal(await docText("a.hwpx", hwpx), "1. 사과 3개\n2. 배 <2개>");
  assert.equal(await docText("a.txt", enc.encode("글")), "글");
  await assert.rejects(docText("a.xls", enc.encode("x")), /읽지 못해요/);
  await assert.rejects(docText("a.hwp", enc.encode("not ole")), /HWP 파일이 아니에요/);
});

test("문항 덩이 — 줄머리 번호 · 빈 줄 · 통째", () => {
  assert.deepEqual(splitProblems("머리말\n1. 첫 문제\n이어지는 줄\n2) 둘째 문제\n[문제 3] 셋째"), [
    { no: "1", body: "첫 문제\n이어지는 줄" }, { no: "2", body: "둘째 문제" }, { no: "3", body: "셋째" }]);
  assert.deepEqual(splitProblems("가 문제\n\n\n나 문제").map((x) => x.body), ["가 문제", "나 문제"]);
  assert.deepEqual(splitProblems("하나뿐"), [{ no: "1", body: "하나뿐" }]);
  assert.deepEqual(splitProblems("  "), []);
});
