# printav — 만든 프린트 해설들의 머리 정보 → src/features/display/prints/sig2.js (손으로 고치지 말 것)
#   python3 printav/export.py      (build.py 가 성공한 프린트마다 printav/built.json 에 남긴 것을 모은다)
import os, sys, json, importlib, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lib.pdfx import meta
from lib.origin import refuse
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(ROOT, "src", "features", "display", "prints", "sig2.js")
BUILT = os.path.join(HERE, "built.json")
GRADES = ["초1", "초2", "초3", "초4", "초5", "초6", "중1", "중2", "중3"]

FRAMES = {
    "eprint": {"title": "초등 프린트 해설",
               "desc": "수업에서 나눠 준 초등 프린트(초2 ~ 초6)를 한 장씩 — 달력 · 시계 · 길이 · 들이와 무게 · 분수 · 큰 수 · 도형 · 둘레와 넓이 · 그래프. "
                       "프린트 번호 그대로, 문제 → 방침 → 한 줄씩 → 답, 그림은 프린트 그림을 옮겨 풀이에 맞춰 움직여요."},
    "mprint": {"title": "중등 프린트 해설",
               "desc": "수업에서 나눠 준 중1 범위 프린트를 한 장씩 — 최대공약수 · 정수와 유리수 · 문자와 식 · 좌표평면 · 정비례와 반비례 그래프 · "
                       "원뿔대 · 색칠한 부분의 둘레와 넓이. 프린트 번호 그대로, 그림은 프린트 그림을 옮겨 풀이에 맞춰 움직여요."},
}

def basics_order():
    p = os.path.join(ROOT, "src", "features", "display", "basics", "index.js")
    s = open(p, encoding="utf-8").read()
    return [m for m in re.findall(r'\{"id":"([a-z0-9-]+)"', s)]

def main():
    built = json.load(open(BUILT, encoding="utf-8")) if os.path.exists(BUILT) else {}
    order = basics_order()
    sets = {k: [] for k in FRAMES}
    thumbs = {}
    loaders = []
    for code, b in sorted(built.items()):
        why = refuse(code)                 # 매쓰플랫에서 온 프린트는 학생앱 목록에 싣지 않는다
        if why:
            print("   ✗ 뺌 —", why)
            continue
        M = importlib.import_module(f"p.{code}")
        fr = M.FRAME
        if fr not in FRAMES:
            continue
        sets[fr].append({
            "key": code, "code": f"{code[:3]}-{code[3:]}", "icon": M.ICON, "n": b["n"], "title": M.TITLE, "short": M.SHORT,
            "desc": M.DESC, "grade": M.GRADE, "level": M.LEVEL, "unit": M.UNIT, "after": M.AFTER,
            "stage": {str(k): v for k, v in M.STAGES.items()},
            **({"orig": 0} if (meta(code).get("for") or []) else {}),    # 학생 한 명을 위해 만든 프린트 — 원본(이름이 적힘)은 내놓지 않는다
        })
        loaders.append((fr, code))
        if b.get("thumb") and fr not in thumbs or getattr(M, "THUMB_FRAME", False):
            thumbs[fr] = b["thumb"]
    for fr in sets:
        sets[fr].sort(key=lambda x: (GRADES.index(x["grade"].split("~")[0]) if x["grade"].split("~")[0] in GRADES else 99,
                                     order.index(x["after"]) if x["after"] in order else 999, x["key"]))
    head = ("// ashrain.out — 초등 · 중등 프린트 해설 머리 정보 · 들여오기 (prints/sig2.js) — 생성기가 만든 파일(손으로 고치지 말 것 — printav/export.py)\n"
            "// 세트 = 수업에서 나눠 준 프린트 한 장(key = 프린트 코드). n 해설 문항 수 · after 학생앱 유형별 문제 세트에서 이 기본기 단원 뒤 · stage 단계 이름.\n"
            "// 문항은 고를 때 들여온다(public/av-prints/eprint-<코드>.json · mprint-<코드>.json — 앱 번들 밖). SIG2_THUMBS 는 액자 목록 그림용 한 문항씩.\n")
    body = "export const SIG2 = " + json.dumps({fr: dict(FRAMES[fr], sets=sets[fr]) for fr in FRAMES}, ensure_ascii=False, indent=1) + ";\n\n"
    body += ("/** 문항 파일 하나 → { ITEMS } (예전 모듈 들여오기와 같은 꼴) */\n"
             "const avPrint = (f) => fetch(`/av-prints/${f}.json`, { cache: \"no-cache\" })\n"
             "  .then((r) => { if (!r.ok) throw new Error(`프린트 해설을 불러오지 못했어요 (${r.status})`); return r.json(); })\n"
             "  .then((j) => ({ ITEMS: j.items }));\n")
    body += "export const SIG2_LOADERS = {\n" + "".join(f'  "{fr}:{c}": () => avPrint("{fr}-{c}"),\n' for fr, c in loaders) + "};\n\n"
    body += "export const SIG2_THUMBS = " + json.dumps(thumbs, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(head + body)
    print(f"sig2.js — " + " · ".join(f"{fr} {len(v)}장" for fr, v in sets.items()))

if __name__ == "__main__":
    main()
