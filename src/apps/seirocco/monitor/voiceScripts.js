// 시록고 · 격언 목소리 — 내려받기 묶음에 넣는 글(순수 함수 · 시험: tests/gymonitor.test.mjs)
//   buildScripts: 대본(script_all.tsv) · 이미 녹음한 컷(have_rec.txt) · 한자 확인(check_hanja.tsv)
//   genScript: GPT-SoVITS api_v2로 대본 전체를 읽히는 gen_all.py · readme: 집 컴퓨터에서 할 일
import { voiceCuts, hanjaLeft } from "./gyVoice.js";

const clean = (s) => String(s || "").replace(/[\t\r\n|]+/g, " ").trim();

/** 대본 · 한자 확인 목록(순수 — 시험에서도 씀) */
export function buildScripts(entries, recKeys = new Set()) {
  const script = [], hanja = [], have = [];
  for (const e of entries) for (const c of voiceCuts(e)) {
    if (!c.text) continue;
    script.push(`${e.id}\t${c.key}\t${clean(c.text)}`);
    const h = hanjaLeft(c.text);
    if (h.length) hanja.push(`${e.id}\t${c.key}\t${h.join(" ")}\t${clean(c.text)}`);
    if (recKeys.has(`${e.id}|${c.key}`)) have.push(`${e.id}|${c.key}`);
  }
  return { script: script.join("\n") + "\n", hanja: "격언\t컷\t남은 한자\t글\n" + hanja.join("\n") + "\n", have: have.join("\n") + "\n" };
}

export function genScript(ref) {
  return `# 격언 목소리 전체 만들기 — GPT-SoVITS api_v2 를 켠 뒤:  python gen_all.py --gpt <GPT 가중치.ckpt> --sovits <SoVITS 가중치.pth>
# 대본(script_all.tsv)의 컷마다 /tts 를 불러 out/<격언>__<컷>.mp3 로 저장한다. 이미 있는 파일 · 직접 녹음한 컷(have_rec.txt)은 건너뛴다(끊겨도 다시 돌리면 이어 감).
# mp3 로 바꾸는 데 ffmpeg 이 필요하다(GPT-SoVITS 윈도우 통합 패키지에 들어 있음 — 없으면 --ffmpeg 로 경로를 준다).
import argparse, json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request

p = argparse.ArgumentParser()
p.add_argument("--api", default="http://127.0.0.1:9880")
p.add_argument("--gpt", required=True, help="학습한 GPT 가중치(.ckpt)")
p.add_argument("--sovits", required=True, help="학습한 SoVITS 가중치(.pth)")
p.add_argument("--ref", default=${JSON.stringify(ref ? ref.name : "")}, help="참고 목소리(3~10초 wav)")
p.add_argument("--ref-text", default=${JSON.stringify(ref ? ref.text : "")}, help="참고 목소리에서 읽은 글")
p.add_argument("--script", default="script_all.tsv")
p.add_argument("--out", default="out")
p.add_argument("--speed", type=float, default=1.0)
p.add_argument("--ffmpeg", default="ffmpeg")
p.add_argument("--all", action="store_true", help="직접 녹음한 컷도 만든다")
p.add_argument("--only", default="", help="이 격언 번호들만(쉼표로) — 처음 50개 들어 볼 때 등")
p.add_argument("--limit", type=int, default=0, help="앞에서 몇 컷만")
a = p.parse_args()
if not a.ref or not os.path.exists(a.ref):
    sys.exit("참고 목소리 wav 가 없어요: --ref wavs/파일.wav --ref-text '그 파일에서 읽은 글'")

def get(path, **q):
    with urllib.request.urlopen(a.api + path + "?" + urllib.parse.urlencode(q), timeout=600) as r:
        return r.read()

get("/set_gpt_weights", weights_path=os.path.abspath(a.gpt))
get("/set_sovits_weights", weights_path=os.path.abspath(a.sovits))
skip = set()
if not a.all and os.path.exists("have_rec.txt"):
    skip = {l.strip() for l in open("have_rec.txt", encoding="utf-8") if l.strip()}
only = {x.strip() for x in a.only.split(",") if x.strip()}
os.makedirs(a.out, exist_ok=True)
rows = [l.rstrip("\\n").split("\\t") for l in open(a.script, encoding="utf-8") if l.strip()]
rows = [r for r in rows if len(r) == 3 and (not only or r[0] in only) and f"{r[0]}|{r[1]}" not in skip]
if a.limit: rows = rows[: a.limit]
t0, made = time.time(), 0
for i, (eid, key, text) in enumerate(rows, 1):
    dst = os.path.join(a.out, f"{eid}__{key}.mp3")
    if os.path.exists(dst) and os.path.getsize(dst) > 1000:
        continue
    body = json.dumps({"text": text, "text_lang": "ko", "ref_audio_path": os.path.abspath(a.ref), "prompt_text": a.ref_text,
                       "prompt_lang": "ko", "text_split_method": "cut5", "batch_size": 1, "speed_factor": a.speed,
                       "media_type": "wav", "streaming_mode": False}).encode("utf-8")
    req = urllib.request.Request(a.api + "/tts", data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            wav = r.read()
    except Exception as e:
        print(f"[{i}/{len(rows)}] {eid} {key} 실패: {e}"); continue
    tmp = os.path.join(tempfile.gettempdir(), f"gy_{eid}_{key}.wav")
    open(tmp, "wb").write(wav)
    subprocess.run([a.ffmpeg, "-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-b:a", "48k", dst], check=True)
    os.remove(tmp)
    made += 1
    if made % 20 == 0:
        el = time.time() - t0
        print(f"[{i}/{len(rows)}] {made}개 — 한 개 {el / made:.1f}초, 남은 시간 약 {(len(rows) - i) * el / made / 60:.0f}분")
print(f"끝: 새로 {made}개 → {a.out}/  (시록고 › 격언 녹음 창고 › AI 목소리 올리기에 폴더째 끌어다 놓기)")
`;
}

export function readme(ref, n) {
  return `격언 목소리 — 집 컴퓨터에서 할 일 (GPT-SoVITS, 무료 · 내 컴퓨터에서만)

이 묶음: 직접 녹음한 컷 ${n}개(wavs/), 학습 목록(train.list), 격언 1,009개 대본(script_all.tsv), 전체 만들기 스크립트(gen_all.py).
참고 목소리(자동으로 고름): ${ref ? `${ref.name} (${ref.d.toFixed(1)}초)\n  읽은 글: ${ref.text}` : "없음 — 3~10초짜리 녹음이 필요해요"}

1. GPT-SoVITS 윈도우 통합 패키지를 받아 풀고 go-webui.bat 을 실행한다(NVIDIA 그래픽카드). 처음 한 번은 몇 GB를 받는다.
2. 웹 화면 「1-GPT-SoVITS-TTS」 → 「1A-학습 데이터 준비」:
   - 텍스트 라벨 파일 = 이 폴더의 train.list (안의 wavs/ 경로가 맞도록 이 폴더를 작업 폴더로 두거나, 「오디오 폴더」 칸에 이 폴더 경로)
   - 실험 이름 예: park_gy → 「한 번에 전처리」
3. 「1B-미세 조정 학습」: SoVITS 학습 → GPT 학습 (기본값 그대로, 녹음이 적으면 몇십 분 안팎).
4. 학습이 끝나면 api_v2 를 켠다(패키지 폴더에서):  runtime\\python.exe api_v2.py -a 127.0.0.1 -p 9880
   (버전에 따라 파일 · 메뉴 이름이 조금 다를 수 있어요)
5. 이 폴더에서 먼저 몇 개만 들어 본다:
   runtime 의 python 으로  gen_all.py --gpt <GPT_weights 의 .ckpt> --sovits <SoVITS_weights 의 .pth> --limit 50
   괜찮으면 --limit 없이 전체(이어 하기 됨). 결과는 out/<격언>__<컷>.mp3
6. 시록고 › 격언 녹음 창고 › 「AI 목소리 올리기」에 out 폴더를 통째로 올린다. 모니터는 직접 녹음한 컷을 먼저, 없으면 AI 목소리를 튼다.

읽기 원칙: 「계발(啓發)」 · 「啓發(계발)」은 「계발」로 한 번만, 『』「」 괄호는 소리 내지 않음. check_hanja.tsv 의 줄은 한자가 남아 있으니 들어 보고 고칠 것.
녹음이 어색하면 녹음 모드에서 10~20컷 더 녹음하고 다시 내려받아 2~3을 다시 하면 된다.
`;
}
