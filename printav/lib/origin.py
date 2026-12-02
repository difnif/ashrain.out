# printav — 학생앱에 내놓아도 되는 프린트인지(어디서 온 프린트인지) 확인
#   매쓰플랫에서 받아 변환한 프린트는 학생앱(해설 영상 · 문제 · 파일)에 절대 내놓지 않는다 — 강사도구 채점용으로만 쓴다.
#   학생앱에 내놓는 프린트 = 프린트 저장소 library/ 의 우리가 만든 프린트(kind "ashrain.library")뿐.
import os, re, json
from lib.pdfx import LIB

MF = re.compile(r"매쓰\s*플랫|매스\s*플랫|math\s*flat", re.I)

def refuse(code):
    """내놓으면 안 되는 까닭(문장) · 괜찮으면 None"""
    f = os.path.join(LIB, code, "print.json")
    if not os.path.exists(f):
        return f"{code}: 프린트 저장소 library/ 에 없는 프린트예요 — 우리가 만든 프린트만 학생앱에 내놓아요"
    try:
        m = json.load(open(f, encoding="utf-8"))
    except Exception as e:                  # noqa: BLE001
        return f"{code}: print.json 을 읽지 못했어요 ({e})"
    if m.get("kind") != "ashrain.library":
        return f"{code}: kind 가 {m.get('kind')!r} — 우리가 만든 프린트(ashrain.library)만 학생앱에 내놓아요"
    words = " ".join(str(m.get(k) or "") for k in ("title", "sub", "source", "note", "template", "topic"))
    if MF.search(words):
        return f"{code}: 매쓰플랫에서 온 프린트예요 — 학생앱에 내놓지 않아요"
    return None
