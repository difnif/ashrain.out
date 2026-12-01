// 강사도구 엔진 — backend.js 가 부르는 입구 (PDF 일은 모두 이 브라우저 안에서)
import { openPdf, renderClip, canvas, toBlob, imgToCanvas, pageSpans, rowsText } from "./base";
export { convert, wrongMake } from "./print";
export { registerAnalyze, registerCommit, libraryDraft, libraryAuto, draftUrl, partsInSheet } from "./register";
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
void canvas;
