# 김세은 6-2 까다로운 유형 연습 ①②③ (GEC-NZU · Q8N-WJP · 43U-3SW) — 문항 · 답 · 풀이는 프린트를 만든 생성 코드(인쇄 저장소의 src1.py)를
#   그대로 다시 돌려 얻는다(문항마다 씨앗이 정해져 같은 문항이 나옴) — 풀이 줄은 정답과 풀이 PDF의 줄과 같다. 그림은 문제지 PDF에서.
import os, re, json, subprocess, sys, html
from lib.kit import *


from lib.pdfx import LIB
CACHE = os.path.join(os.environ.get("PRINTAV_SCRATCH") or "/tmp/printav", "s62")
STAGES = {1: "분수의 나눗셈", 2: "소수의 나눗셈", 3: "공간과 입체", 4: "비례식과 비례배분", 5: "원의 넓이", 6: "원기둥, 원뿔, 구"}
LV = {"B": "징검다리", "S": "실전", "H": "심화"}
_S = None

def items():
    global _S
    if _S is not None:
        return _S
    js = os.path.join(CACHE, "items.json")
    if not os.path.exists(js):
        os.makedirs(CACHE, exist_ok=True)
        src = os.path.join(LIB, "GECNZU", "src1.py")
        subprocess.run([sys.executable, "-I", src, os.path.join(CACHE, "mod")], check=True, capture_output=True)
        code = ("import sys, json; sys.path.insert(0, '.'); import sets; S = sets.build(); "
                "json.dump({sn: [{k: v for k, v in i.items() if k != 'fig'} for i in its] for sn, its in S.items()}, open(sys.argv[1], 'w'), ensure_ascii=False)")
        subprocess.run([sys.executable, "-I", "-c", code, js], cwd=os.path.join(CACHE, "mod"), check=True, capture_output=True)
    _S = json.load(open(js, encoding="utf-8"))
    return _S

def mt(s):
    """생성 코드의 HTML 글 → 무대 수식 글"""
    s = s.replace('<span class="sq"></span>', "□")
    for _ in range(3):
        s = re.sub(r'<span class="fr"><span class="n">(.*?)</span><span class="d">(.*?)</span></span>', r"{\1/\2}", s)
    s = re.sub(r'</?span[^>]*>', "", s)
    s = re.sub(r"<sup>(.*?)</sup>", lambda m: "²" if m.group(1) == "2" else "³" if m.group(1) == "3" else "^{" + m.group(1) + "}", s)
    s = re.sub(r'<div class="ch"><b>(.*?)</b>\s*(.*?)</div>', r"\1 \2 · ", s)
    s = re.sub(r'<div class="ebox[^"]*">', " [ ", s)
    s = s.replace("</div>", " ] ")
    s = re.sub(r"</?b>", "", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s).replace("　", " ")
    s = re.sub(r"\s*·\s*\]", " ]", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

def solve(c, sn):
    S = items()[str(sn)]
    k = int(c.no)
    it = S[k - 1]
    need(it["no"] == k, "문항 차례")
    a = mt(it["ans_html"]) if it.get("ans_html") else it["ans_txt"]
    lines = [L(c.text(mt(s)), None, nc=bool(re.search(r"\d\.\d+ ÷ [^=]*= [^…]*…", mt(s)))) for s in it["sol"]]
    q = c.text(mt(it["text"]))
    fig = c.fig()
    if fig:
        fig["must"] = 1
    return dict(st=it["unit"], q=q, plan=f"{it['tname']} — {LV.get(it['lv'], '')}", lines=lines, ans=c.text(a), fig=fig, chk=it["ans_txt"])
