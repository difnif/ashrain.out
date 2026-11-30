# 가분수를 대분수로 200문제 (R3S-X45 · 초3)
from p._mixed import *

FRAME = "eprint"
TITLE = "가분수를 대분수로 200문제"
SHORT = "가분수 → 대분수"
ICON = "🍰"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:분수", "e-fsize"
DESC = "분자 ÷ 분모 — 몫은 자연수, 나머지는 분자. 분수 막대를 분모만큼씩 묶어 세요(200문항)."
STAGES = {1: "분모 2 · 3", 2: "분모 4 · 5", 3: "분모 6 · 7", 4: "분모 8 · 9", 5: "분모 10 ~ 12"}

def solve(c):
    r = to_mixed(c, 1)
    b = int(r["ans"].split("/")[1].rstrip("}"))
    r["st"] = 1 if b <= 3 else 2 if b <= 5 else 3 if b <= 7 else 4 if b <= 9 else 5
    return r
