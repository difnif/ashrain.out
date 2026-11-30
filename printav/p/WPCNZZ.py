# 둘레와 넓이 100 — 삼각형 · 직사각형 (WPC-NZZ · 초5 · 박러비) — 풀이는 p/_perim.py
from p._perim import solve as _solve

FRAME = "eprint"
TITLE = "둘레와 넓이 100 — 삼각형 · 직사각형"
SHORT = "둘레와 넓이 · 평면"
ICON = "📐"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-1:다각형의 둘레와 넓이", "e-poly5"
DESC = "직사각형 · 삼각형의 둘레와 넓이 — 어떤 길이를 쓰고 어떤 길이를 빼는지(높이 · 옆변), 그리고 낱말의 뜻(100문항)."
STAGES = {1: "직사각형의 둘레 · 넓이", 2: "삼각형의 둘레", 3: "삼각형의 넓이", 4: "낱말 — 둘레 · 넓이 · 변 · 높이"}

def st_of(t):
    return 4 if t == "낱말" else 1 if "직사각형" in t else 2 if "둘레" in t else 3

def solve(c):
    return _solve(c, st_of)
