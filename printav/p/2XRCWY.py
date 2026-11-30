# 3학년 길이·들이·무게 단위 바꿔 가로셈 160문제 (2XR-CWY · 초3)
from p._unitcalc import *

FRAME = "eprint"
TITLE = "길이 · 들이 · 무게 단위 바꿔 가로셈 160문제"
SHORT = "단위 바꿔 가로셈"
ICON = "📏"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:들이와 무게", "e-unit"
DESC = "km와 m · L와 mL · kg과 g — 큰 단위를 작은 단위로 바꿔 자리를 맞춰 더하고 빼요(160문항)."
STAGES = {1: "받아올림 없는 덧셈", 2: "받아올림 있는 덧셈", 3: "받아내림 없는 뺄셈", 4: "받아내림 있는 뺄셈", 5: "큰 수"}

def st_of(c, op, carry, borrow):
    n = int(c.no)
    if n > 120:
        return 5
    if op == "+":
        return 2 if carry else 1
    return 4 if borrow else 3

def solve(c):
    return solve_units(c, False, st_of)
