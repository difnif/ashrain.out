# 3학년 길이·들이·무게 단위 바꿔 세로셈 6·7자리 30 (A2RTHS · 초3)
from p._unitcalc import *

FRAME = "eprint"
TITLE = "길이 · 들이 · 무게 단위 바꿔 세로셈 6·7자리"
SHORT = "단위 바꿔 세로셈 6·7자리"
ICON = "📐"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:들이와 무게", "e-unit"
DESC = "작은 단위로 바꾸어 자리표에 세로로 쓰고, 받아올림 · 받아내림을 하며 계산한 뒤 다시 큰 단위로 읽어요(30문항)."
STAGES = {1: "길이(km · m)", 2: "들이(L · mL)", 3: "무게(kg · g)"}

def st_of(c, op, carry, borrow):
    t = c.q
    return 1 if "km" in t else 2 if "mL" in t else 3

def solve(c):
    return solve_units(c, True, st_of)
