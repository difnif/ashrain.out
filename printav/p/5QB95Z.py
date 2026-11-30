# 3학년 대분수를 가분수로 200문제 (5QB-95Z · 초3) — 1부: 대분수 → 가분수 100 · 2부: 가분수 → 대분수 100
from p._mixed import *

FRAME = "eprint"
TITLE = "대분수를 가분수로 200문제"
SHORT = "대분수 ↔ 가분수"
ICON = "🍰"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:분수", "e-fsize"
DESC = "자연수 1 = 분모만큼의 칸 — 대분수는 칸을 모두 세어 가분수로, 가분수는 분모만큼씩 묶어 대분수로(200문항)."
STAGES = {1: "대분수 → 가분수 (분모 2 ~ 5)", 2: "대분수 → 가분수 (분모 6 ~ 12)", 3: "가분수 → 대분수 (분모 2 ~ 5)", 4: "가분수 → 대분수 (분모 6 ~ 12)"}
THUMB = "1-30"

def solve(c):
    part = c.no.split("-")[0]
    if part == "1":
        r = to_improper(c, 1)
        r["st"] = 1 if int(r["ans"].split("/")[1].rstrip("}")) <= 5 else 2
    else:
        r = to_mixed(c, 3)
        r["st"] = 3 if int(r["ans"].split("/")[1].rstrip("}")) <= 5 else 4
    return r
