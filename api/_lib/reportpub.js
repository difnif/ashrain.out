// api/_lib/reportpub.js — 학부모 「상세 보고서」(웹) 읽기 (2026-12-22)
// 종이 보고서 3쪽의 QR(https://www.ashrainout.com/r#<표>)이 여는 화면이 부른다. 로그인 없이, 주소의 표(token, 16자 · 80비트)로만 연다.
//   · 표가 보고서 표(tt_reports.options.share.token)와 같고, 닫히지 않았을(off 아님) 때만 게시본을 돌려준다.
//   · 게시본은 비공개 저장 공간 teacher-tool/<강사 uid>/tt/reportpub/<보고서 id>/ 의 doc.json + 그림들 — 그림은 잠깐 쓰는 주소(서명 URL)로 준다.
//   · 채점 기록 · 다른 표는 읽지 않는다(강사가 게시한 것만). AI 를 부르지 않는다.
// 약속(표 · 폴더 · 그림 이름): src/apps/seirocco/tt/reportpub.js · 화면: src/pages/report/ReportView.jsx · 시험: tests/reportpub.test.mjs
import { normToken, pubDir, imgRefs } from "../../src/apps/seirocco/tt/reportpub.js";

const BUCKET = "teacher-tool";
export const SIGN_TTL = 6 * 3600;      // 그림 주소가 사는 시간(초)

export class PubError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function reportPubCore({ svc, body }) {
  const token = normToken(body?.token);
  if (!token) throw new PubError(400, "주소가 올바르지 않아요 — QR을 다시 비춰 주세요");
  const { data, error } = await svc.from("tt_reports").select("id,owner,options").eq("options->share->>token", token).limit(2);
  if (error) throw new PubError(500, "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요");
  const row = (data || []).length === 1 ? data[0] : null;
  const sh = row?.options?.share;
  if (!row || !sh || sh.off || sh.token !== token) throw new PubError(404, "이 주소의 상세 보고서를 찾지 못했어요");
  const dir = `${row.owner}/tt/${pubDir(row.id)}`;
  const dl = await svc.storage.from(BUCKET).download(`${dir}/doc.json`);
  if (dl.error || !dl.data) throw new PubError(404, "상세 보고서를 준비하고 있어요 — 조금 뒤에 다시 열어 주세요");
  let doc;
  try { doc = JSON.parse(await dl.data.text()); } catch { throw new PubError(500, "보고서를 읽지 못했어요"); }
  const names = imgRefs(doc), img = {};
  if (names.length) {
    const paths = names.map((n) => `${dir}/${n}.jpg`), byPath = new Map(paths.map((p, i) => [p, names[i]]));
    const { data: signed } = await svc.storage.from(BUCKET).createSignedUrls(paths, SIGN_TTL);
    (signed || []).forEach((s, i) => { const n = (s?.path && byPath.get(s.path)) || (s?.path ? null : names[i]); if (n && s?.signedUrl) img[n] = s.signedUrl; });   // 경로가 오면 경로로, 없으면 차례로 맞춘다
  }
  return { doc, img, at: sh.at || null, ttl: SIGN_TTL };
}

/** api/photo.js 가 task:"report" 를 넘긴다(Vercel 함수 개수를 늘리지 않으려고 그 함수에 얹음) */
export async function reportPubHandler(req, res, { svc }) {
  res.setHeader?.("Cache-Control", "private, no-store");
  if (!svc) return res.status(500).json({ error: "서버 설정(서비스 키)이 없어요" });
  try { return res.status(200).json(await reportPubCore({ svc, body: req.body || {} })); }
  catch (e) {
    if (e instanceof PubError) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: "서버 오류가 났어요 — 잠시 뒤 다시 시도해 주세요" });
  }
}
