// 시록고 · 격언 녹음 창고 — 목소리 학습용 내려받기 묶음(zip) 만들기 · AI 목소리 생성 스크립트
// 묶음 안:
//   wavs/<격언>_<컷>.wav   녹음(모노 16비트 WAV)
//   train.list             GPT-SoVITS 학습 목록 「wavs/파일.wav|park|ko|읽은 글」
//   script_all.tsv         격언 1,009개 모든 컷의 읽기용 글(「격언\t컷\t글」) — AI 목소리로 만들 대본
//   have_rec.txt           이미 직접 녹음한 컷(만들 때 건너뜀 — 모니터는 녹음을 먼저 튼다)
//   check_hanja.tsv        읽기용 글에 한자가 남은 컷(사람이 확인)
//   gen_all.py             GPT-SoVITS api_v2로 대본 전체를 읽혀 out/<격언>__<컷>.mp3로 저장(이어 하기 됨)
//   README.txt             집 컴퓨터에서 할 일
import { zipStore } from "../../../lib/zipstore";
import { buildScripts, genScript, readme } from "./voiceScripts.js";
import { downloadClip } from "./voiceStore";

/** AudioBuffer → 모노 16비트 WAV(Uint8Array) */
export function encodeWav(buf) {
  const n = buf.length, ch = buf.numberOfChannels, sr = buf.sampleRate;
  const mono = new Float32Array(n);
  for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / ch; }
  const out = new Uint8Array(44 + n * 2), v = new DataView(out.buffer);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, mono[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return out;
}

const enc = (s) => new TextEncoder().encode(s);
const clean = (s) => String(s || "").replace(/[\t\r\n|]+/g, " ").trim();

/**
 * recRows: gy_voice_clips 중 source 'rec' 줄들, entries: 격언 1,009개 → Uint8Array(zip)
 * onProgress(done, total)
 */
export async function buildTrainZip(recRows, entries, onProgress) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  const files = [], list = [];
  let ref = null;
  try {
    let k = 0;
    for (const r of recRows) {
      onProgress?.(k++, recRows.length);
      const blob = await downloadClip(r.path);
      const buf = await ac.decodeAudioData(await blob.arrayBuffer());
      const name = `wavs/${r.entry_id}_${r.seg_key}.wav`;
      files.push({ name, data: encodeWav(buf) });
      list.push(`${name}|park|ko|${clean(r.text)}`);
      // 참고 목소리: 3~10초 사이에서 10초에 가장 가까운 것(GPT-SoVITS 참고 음성 길이)
      const d = buf.duration;
      if (d >= 3 && d <= 10 && (!ref || Math.abs(10 - d) < Math.abs(10 - ref.d))) ref = { d, name, text: clean(r.text) };
    }
    onProgress?.(recRows.length, recRows.length);
  } finally { try { ac.close(); } catch { /* 무시 */ } }
  const recKeys = new Set(recRows.map((r) => `${r.entry_id}|${r.seg_key}`));
  const sc = buildScripts(entries, recKeys);
  files.push({ name: "train.list", data: enc(list.join("\n") + "\n") });
  files.push({ name: "script_all.tsv", data: enc(sc.script) });
  files.push({ name: "have_rec.txt", data: enc(sc.have) });
  files.push({ name: "check_hanja.tsv", data: enc(sc.hanja) });
  files.push({ name: "gen_all.py", data: enc(genScript(ref)) });
  files.push({ name: "README.txt", data: enc(readme(ref, recRows.length)) });
  return zipStore(files);
}

