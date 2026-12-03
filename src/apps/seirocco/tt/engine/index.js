// 강사도구 엔진 — backend.js 가 부르는 입구 (PDF 일은 모두 이 브라우저 안에서)
import { openPdf, renderClip, canvas, toBlob, imgToCanvas, pageSpans, rowsText, imgHash } from "./base";
import { parse as parseMathflat } from "./mathflat";
export { convert, convertPeek, wrongMake } from "./print";
export { registerAnalyze, registerCommit, libraryDraft, libraryAuto, draftUrl, draftFile, dropDraft, partsInSheet, itemBoxes } from "./register";
export { exportPrints, exportTranscribe, exportAnalysis, importTranscripts, exportBookPack } from "./exports";
export { gradingPdf, studentPdf, stampNames, mergeScans } from "./reports";
import { attachAnswer as attach } from "./register";

export async function pageCount(bytes) {
  const doc = await openPdf(bytes);
  const n = doc.numPages;
  doc.destroy();
  return n;
}
export async function renderPagePng(bytes, no, scale = 2) {
  const doc = await openPdf(bytes);
  try {
    const page = await doc.getPage(Math.max(1, Math.min(doc.numPages, no)));
    const im = await renderClip(page, null, 72 * scale * 0.76);
    return toBlob(imgToCanvas(im), "image/png");
  } finally { doc.destroy(); }
}
// PDF 글자 전부(쪽마다, 표는 칸을 탭으로) — 외부 보고서(매쓰플랫) 읽기에 씀
export async function pdfText(bytes, maxPages = 40) {
  const doc = await openPdf(bytes);
  try {
    const out = [];
    for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
      const page = await doc.getPage(i);
      out.push(rowsText(await pageSpans(page)));
    }
    return { text: out.join("\n\f\n"), pages: doc.numPages };
  } finally { doc.destroy(); }
}
export const attachAnswer = (pr, up, ctx) => attach(pr, up, ctx);
// 매쓰플랫 원본 PDF → 문항마다 번호 · 유형 이름 · 정답률 · 그림 지문(예전 프린트의 유형 이름을 채울 때 · 어느 프린트의 원본인지 맞출 때)
export async function readTags(bytes) {
  const r = await parseMathflat(bytes);
  try { return { title: r.title, sub: r.sub, items: r.items.map((it) => ({ no: it.no, tag: it.tag || "", rate: it.rate || "", hash: imgHash(it.img) })) }; }
  finally { try { r.doc.destroy(); } catch { /* */ } }
}
void canvas;
